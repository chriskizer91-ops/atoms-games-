// Loading phase: orbit camera, pick up / rotate / place furniture, run straps
// between tie-down anchors, and a client who keeps finding more things.
import { THREE } from './lib.js';
import { makeStrapMesh, updateStrapMesh } from './cargo.js';
import { ITEMS, itemLayout } from './items.js';
import { FLOOR_H } from './truck.js';
import { clamp, damp } from './util.js';

const _ray = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _p = new THREE.Vector3();
const _inv = new THREE.Matrix4();
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
const _qr = new THREE.Quaternion();
const NUDGE = [0, -0.06, 0.06, -0.12, 0.12];

export class LoadPhase {
  constructor(game) {
    this.g = game;
    this.active = false;
    this.cam = { az: 2.05, pol: 1.0, dist: 10.5, target: new THREE.Vector3(-0.2, 0.3, 1.7) };
    this.pointers = new Map();
    this.anchorMeshes = [];
    const cv = game.renderer.domElement;
    cv.addEventListener('pointerdown', (e) => this.onDown(e));
    cv.addEventListener('pointermove', (e) => this.onMove(e));
    cv.addEventListener('pointerup', (e) => this.onUp(e));
    cv.addEventListener('pointercancel', (e) => this.onUp(e));
    cv.addEventListener('wheel', (e) => { if (this.active) { e.preventDefault(); this.cam.dist = clamp(this.cam.dist * (1 + Math.sign(e.deltaY) * 0.1), 4, 22); } }, { passive: false });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  begin(job) {
    const g = this.g;
    this.active = true;
    this.job = job;
    this.waveIdx = -1; this.waveTimer = 0; this.surpriseGiven = !job.surprise;
    this.mode = 'move'; this.held = null; this.selStrap = null; this.anchorSel = -1;
    this.gesture = null; this.hover = null; this.uiTimer = 0;
    this.cam.az = 2.05; this.cam.pol = 1.0; this.cam.dist = 10.5;
    g.cargo.loading = true;
    g.cargo.setGround(true);
    this.refreshAnchors();
    this.nextWave();
    this.refreshUI(true);
  }

  end() {
    this.active = false;
    if (this.held) this.drop();
    this.setMode('move');
    for (const m of this.anchorMeshes) m.visible = false;
    this.g.ui.tooltip(null);
  }

  // ------------------------------------------------------------- waves

  nextWave() {
    this.waveIdx++;
    this.waveTimer = 0;
    const keys = this.job.waves[this.waveIdx];
    for (const k of keys) this.spawn(k, this.waveIdx);
    const line = this.job.lines[this.waveIdx];
    if (line) this.g.ui.say(this.job.client, line);
    if (this.waveIdx > 0) this.g.audio.play('pop');
  }

  spawn(key, wave) {
    const cargo = this.g.cargo, L = itemLayout(key);
    const lay = !!ITEMS[key].lay;
    const hy = lay ? L.half[2] : L.half[1], hz = lay ? L.half[1] : L.half[2];
    const rad = Math.hypot(L.half[0], hz);
    let spot = null;
    outer: for (let z = 2.1 + hz; z < 11; z += 0.45) {
      for (let x = 3.6 - L.half[0]; x > -7.5 + L.half[0]; x -= 0.45) {
        let ok = true;
        for (const it of cargo.items) {
          const t = it.body.translation();
          if (t.z < 1.2) continue;
          if (Math.hypot(t.x - x, t.z - z) < rad + it.spawnRad + 0.12) { ok = false; break; }
        }
        if (ok) { spot = { x, z }; break outer; }
      }
    }
    if (!spot) spot = { x: -6 + Math.random() * 8, z: 9 + Math.random() * 2 };
    const q = lay ? { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } : null;
    const item = cargo.addItem(key, { x: spot.x, y: -FLOOR_H + hy + 0.01, z: spot.z }, q, this.g.rng);
    item.spawnRad = rad; item.wave = wave;
    item.mesh.userData.item = item;
    this.g.truck.cargoGroup.add(item.mesh);
    this.g.allItems.push(item);
    return item;
  }

  update(dt) {
    const g = this.g, cargo = g.cargo;
    this.waveTimer += dt;
    const total = cargo.items.length, loaded = cargo.items.filter((i) => i.onTruck).length;
    if (this.waveIdx < this.job.waves.length - 1 && !this.held && (loaded >= total * 0.6 || this.waveTimer > 80)) this.nextWave();

    if (this.held) {
      const h = this.held, m = h.mesh;
      m.position.x = damp(m.position.x, h.gx, 28, dt);
      m.position.y = damp(m.position.y, h.gy, 28, dt);
      m.position.z = damp(m.position.z, h.gz, 28, dt);
      m.quaternion.slerp(h.gq, 1 - Math.exp(-22 * dt));
    }
    for (const st of cargo.straps) {
      if (!st.mesh) { st.mesh = makeStrapMesh(); g.truck.cargoGroup.add(st.mesh); }
      updateStrapMesh(st, cargo.strapMax, st === this.selStrap);
    }
    // Sleeping stacks report no contact forces, so stir them now and then:
    // anything being crushed shows up while you can still fix it.
    this.wakeTimer = (this.wakeTimer || 0) + dt;
    if (this.wakeTimer > 2.5 && !this.held) { this.wakeTimer = 0; cargo.wakeAll(); }
    this.uiTimer -= dt;
    if (this.uiTimer <= 0) { this.uiTimer = 0.25; this.refreshUI(); }
  }

  updateCamera(camera, dt) {
    const c = this.cam, root = this.g.truck.root;
    const sp = Math.sin(c.pol);
    _p.set(c.target.x + c.dist * sp * Math.cos(c.az), c.target.y + c.dist * Math.cos(c.pol), c.target.z + c.dist * sp * Math.sin(c.az));
    root.localToWorld(_p);
    camera.position.copy(_p);
    _o.copy(c.target); root.localToWorld(_o);
    camera.lookAt(_o);
  }

  // ------------------------------------------------------------ picking

  setRay(e) {
    const r = this.g.renderer.domElement.getBoundingClientRect();
    _ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    _ray.setFromCamera(_ndc, this.g.camera);
  }
  pickItem(e) {
    this.setRay(e);
    const hits = _ray.intersectObjects(this.g.cargo.items.map((i) => i.mesh), true);
    for (const h of hits) {
      if (!h.object.isMesh) continue;
      let o = h.object;
      while (o && !o.userData.item) o = o.parent;
      if (o) return o.userData.item;
    }
    return null;
  }
  screenPos(v) {
    const r = this.g.renderer.domElement.getBoundingClientRect();
    _p.copy(v); this.g.truck.cargoGroup.localToWorld(_p); _p.project(this.g.camera);
    return { x: r.left + (_p.x * 0.5 + 0.5) * r.width, y: r.top + (-_p.y * 0.5 + 0.5) * r.height, behind: _p.z > 1 };
  }
  pickAnchor(e) {
    let best = -1, bd = 38;
    this.g.cargo.anchors.forEach((a, i) => {
      const s = this.screenPos(a); if (s.behind) return;
      const d = Math.hypot(s.x - e.clientX, s.y - e.clientY);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  pickStrap(e) {
    let best = null, bd = 16;
    for (const st of this.g.cargo.straps) {
      let prev = null;
      for (const p of st.pts) {
        const s = this.screenPos(p);
        if (prev) {
          const vx = s.x - prev.x, vy = s.y - prev.y, l2 = vx * vx + vy * vy || 1;
          const t = clamp(((e.clientX - prev.x) * vx + (e.clientY - prev.y) * vy) / l2, 0, 1);
          const d = Math.hypot(prev.x + vx * t - e.clientX, prev.y + vy * t - e.clientY);
          if (d < bd) { bd = d; best = st; }
        }
        prev = s;
      }
    }
    return best;
  }

  // --------------------------------------------------------- carrying

  pickUp(item) {
    const cargo = this.g.cargo;
    this.held = item;
    item.held = true;
    const t = item.body.translation(), r = item.body.rotation();
    item.home = { t: { x: t.x, y: t.y, z: t.z }, r: { x: r.x, y: r.y, z: r.z, w: r.w } };
    item.body.setEnabled(false);
    cargo.heldBody = item.body;
    cargo.wakeAll();
    item.gq = new THREE.Quaternion(r.x, r.y, r.z, r.w);
    this.snapQuat(item.gq);
    item.gx = item.cx = t.x; item.gy = t.y + 0.25; item.gz = item.cz = t.z;
    item.mesh.userData.outline.visible = true;
    this.g.audio.play('pick');
    this.refreshUI(true);
  }

  // Snap an orientation to the nearest of the 24 axis-aligned ones (keeps yaw free in 15 degree steps).
  snapQuat(q) {
    const m = new THREE.Matrix4().makeRotationFromQuaternion(q).elements;
    // Find which local axis points most nearly up, make it exactly up, then snap the yaw.
    let best = 0, bv = 0;
    for (let c = 0; c < 3; c++) { const v = m[c * 4 + 1]; if (Math.abs(v) > Math.abs(bv)) { bv = v; best = c; } }
    const up = new THREE.Vector3(m[best * 4], m[best * 4 + 1], m[best * 4 + 2]).multiplyScalar(Math.sign(bv));
    _qr.setFromUnitVectors(up, AY);
    q.premultiply(_qr);
    const e = new THREE.Euler().setFromQuaternion(q, 'YXZ');
    const yaw = Math.round(e.y / (Math.PI / 12)) * (Math.PI / 12);
    _qr.setFromAxisAngle(AY, yaw - e.y);
    q.premultiply(_qr).normalize();
  }

  moveGhost(e) {
    const h = this.held, cargo = this.g.cargo;
    this.setRay(e);
    _inv.copy(this.g.truck.cargoGroup.matrixWorld).invert();
    _o.copy(_ray.ray.origin).applyMatrix4(_inv);
    _d.copy(_ray.ray.direction).transformDirection(_inv);
    const hit = cargo.castRay({ x: _o.x, y: _o.y, z: _o.z }, { x: _d.x, y: _d.y, z: _d.z }, 80, h.body);
    let toi = hit ? hit.toi : null;
    if (toi == null) { if (_d.y > -0.02) return; toi = (-FLOOR_H - _o.y) / _d.y; }
    h.cx = clamp(_o.x + _d.x * toi, -8, 5.5);
    h.cz = clamp(_o.z + _d.z * toi, -5, 11.5);
    this.settleGhost();
  }
  // Rest the carried item under the cursor. If a nudge of a few centimetres
  // lets it drop noticeably lower (into a gap, off a wall edge), take it.
  settleGhost() {
    const h = this.held, cargo = this.g.cargo;
    let best = null;
    for (const dx of NUDGE) for (const dz of NUDGE) {
      const y = cargo.restHeight(h, h.cx + dx, h.cz + dz, h.gq);
      if (y == null) continue;
      const score = y + 0.9 * Math.hypot(dx, dz);
      if (!best || score < best.score - 1e-4) best = { score, x: h.cx + dx, y, z: h.cz + dz };
    }
    if (best) { h.gx = best.x; h.gy = best.y; h.gz = best.z; }
  }

  rotate(kind) {
    const h = this.held; if (!h) return;
    if (kind === 'yawL') _qr.setFromAxisAngle(AY, Math.PI / 2);
    else if (kind === 'yawR') _qr.setFromAxisAngle(AY, -Math.PI / 2);
    else if (kind === 'yawFine') _qr.setFromAxisAngle(AY, Math.PI / 12);
    else if (kind === 'tip') _qr.setFromAxisAngle(AX, Math.PI / 2);
    else _qr.setFromAxisAngle(AZ, Math.PI / 2);
    h.gq.premultiply(_qr).normalize();
    this.settleGhost();
    this.g.audio.play('tick');
  }

  drop(cancel) {
    const h = this.held; if (!h) return;
    const b = h.body;
    b.setEnabled(true);
    if (cancel) { b.setTranslation(h.home.t, true); b.setRotation(h.home.r, true); }
    else { b.setTranslation({ x: h.gx, y: h.gy, z: h.gz }, true); b.setRotation({ x: h.gq.x, y: h.gq.y, z: h.gq.z, w: h.gq.w }, true); }
    b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    h.held = false; h.grace = 0.35;
    h.mesh.userData.outline.visible = false;
    this.g.cargo.heldBody = null;
    this.g.cargo.wakeAll();
    this.held = null;
    this.g.audio.play('thud', 0.35);
    this.refreshUI(true);
  }

  // ------------------------------------------------------------ straps

  setMode(m) {
    this.mode = m;
    this.anchorSel = -1;
    if (m !== 'strap') this.selStrap = null;
    if (m === 'strap' && this.held) this.drop();
    this.refreshAnchors();
    this.refreshUI(true);
  }
  strapsLeft() { return this.g.strapTotal() - this.g.cargo.straps.length; }

  refreshAnchors() {
    const grp = this.g.truck.anchorGroup, anchors = this.g.cargo.anchors;
    while (this.anchorMeshes.length < anchors.length) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
      grp.add(m); this.anchorMeshes.push(m);
    }
    anchors.forEach((a, i) => {
      const m = this.anchorMeshes[i];
      m.position.copy(a);
      m.visible = true;
      const strap = this.mode === 'strap';
      m.scale.setScalar(strap ? (i === this.anchorSel ? 2.1 : 1.5) : 0.6);
      m.material.color.set(i === this.anchorSel ? 0xffffff : strap ? 0xffd23f : 0x9a9488);
    });
  }

  strapClick(e) {
    const g = this.g, a = this.pickAnchor(e);
    if (a >= 0) {
      if (this.anchorSel < 0) { this.anchorSel = a; this.selStrap = null; g.audio.play('tick'); }
      else if (a === this.anchorSel) this.anchorSel = -1;
      else if (this.strapsLeft() <= 0) { g.ui.toast('No straps left. Remove one or buy more after this job.'); this.anchorSel = -1; }
      else {
        const st = g.cargo.addStrap(this.anchorSel, a);
        this.anchorSel = -1; this.selStrap = st;
        g.audio.play('ratchet');
        if (!st.pts.some((p) => p.item)) g.ui.toast('That strap is not touching any cargo yet.');
      }
    } else {
      const st = this.pickStrap(e);
      this.selStrap = st; this.anchorSel = -1;
      if (st) g.audio.play('tick');
    }
    this.refreshAnchors();
    this.refreshUI(true);
  }
  strapAction(kind) {
    const st = this.selStrap, g = this.g; if (!st) return;
    if (kind === 'remove') { this.removeStrap(st); this.selStrap = null; g.audio.play('pick'); }
    else { g.cargo.ratchet(st, kind === 'tight' ? 1 : -1); g.audio.play('ratchet'); }
    this.refreshUI(true);
  }
  removeStrap(st) {
    this.g.cargo.removeStrap(st);
    if (st.mesh) { st.mesh.parent.remove(st.mesh); st.mesh.geometry.dispose(); st.mesh = null; }
  }

  toggleTailgate() {
    const g = this.g, down = !g.cargo.cfg.tailgateDown;
    g.cargo.setTruck({ tailgateDown: down });
    g.truck.gateUp.visible = !down; g.truck.gateDown.visible = down;
    this.refreshAnchors();
    g.audio.play('thud', 0.5);
    this.refreshUI(true);
  }

  // ------------------------------------------------------------- input

  onDown(e) {
    if (!this.active) return;
    this.g.renderer.domElement.setPointerCapture?.(e.pointerId);
    this.g.ui.tooltip(null);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size === 2) { this.gesture = 'pinch'; this.pinch = null; return; }
    this.down = { x: e.clientX, y: e.clientY, moved: false, fresh: false };
    if (e.button === 2 || e.button === 1) { this.gesture = 'orbit'; return; }
    if (this.mode === 'strap') { this.gesture = 'strapclick'; return; }
    if (this.held) { this.gesture = 'hold'; this.moveGhost(e); return; }
    const item = this.pickItem(e);
    if (item) { this.pickUp(item); this.gesture = 'hold'; this.down.fresh = true; }
    else this.gesture = 'orbit';
  }

  onMove(e) {
    if (!this.active) return;
    const p = this.pointers.get(e.pointerId);
    const dx = p ? e.clientX - p.x : 0, dy = p ? e.clientY - p.y : 0;
    if (p) { p.x = e.clientX; p.y = e.clientY; }
    if (this.down && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 6) this.down.moved = true;
    if (this.gesture === 'pinch' && this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (this.pinch) {
        this.cam.dist = clamp(this.cam.dist * (this.pinch.dist / Math.max(20, dist)), 4, 22);
        this.orbit(cx - this.pinch.cx, cy - this.pinch.cy);
      }
      this.pinch = { dist, cx, cy };
      return;
    }
    if (this.gesture === 'strapclick' && this.down.moved) this.gesture = 'orbit';
    if (this.gesture === 'orbit') { this.orbit(dx, dy); return; }
    if (this.held && (this.gesture === 'hold' || (e.pointerType === 'mouse' && e.buttons === 0))) {
      if (this.gesture !== 'hold' || this.down.moved || !this.down.fresh) this.moveGhost(e);
      return;
    }
    if (e.pointerType === 'mouse' && !this.gesture && this.mode === 'move') {
      const it = this.pickItem(e);
      this.g.ui.tooltip(it, e.clientX, e.clientY);
    }
  }

  onUp(e) {
    if (!this.active) return;
    this.pointers.delete(e.pointerId);
    const ges = this.gesture;
    if (ges === 'pinch') { if (this.pointers.size === 0) this.gesture = null; return; }
    this.gesture = null;
    if (ges === 'hold' && this.held) {
      const d = this.down;
      if (d.fresh && !d.moved) { /* clicked without dragging: keep carrying */ }
      else if (e.pointerType === 'mouse' || !d.moved) this.drop();
      this.refreshUI(true);
    } else if (ges === 'strapclick' && !this.down.moved) this.strapClick(e);
  }

  orbit(dx, dy) {
    this.cam.az += dx * 0.006;
    this.cam.pol = clamp(this.cam.pol - dy * 0.005, 0.15, 1.5);
  }

  key(code, shift) {
    if (!this.active) return;
    if (code === 'KeyQ') this.rotate(shift ? 'yawFine' : 'yawL');
    else if (code === 'KeyE') this.rotate('yawR');
    else if (code === 'KeyR') this.rotate('tip');
    else if (code === 'KeyF') this.rotate('roll');
    else if (code === 'Escape') { if (this.held) this.drop(true); else if (this.mode === 'strap') this.setMode('move'); }
    else if (code === 'Space' || code === 'Enter') { if (this.held) this.drop(); }
    else if (code === 'KeyT') this.setMode(this.mode === 'strap' ? 'move' : 'strap');
    else if (code === 'KeyG') this.toggleTailgate();
  }

  // ------------------------------------------------------------- depart

  // Returns true when the truck may leave.
  tryDepart() {
    const g = this.g;
    if (this.held) this.drop();
    if (this.waveIdx < this.job.waves.length - 1) { this.nextWave(); g.ui.toast('The client is not finished yet…'); return false; }
    if (!this.surpriseGiven) {
      this.surpriseGiven = true;
      this.spawn(this.job.surprise, 9);
      g.ui.say(this.job.client, this.job.surpriseLine);
      g.audio.play('pop');
      this.refreshUI(true);
      return false;
    }
    return true;
  }

  leftBehind() { return this.g.cargo.items.filter((i) => !i.onTruck); }

  refreshUI(force) {
    const g = this.g, cargo = g.cargo;
    g.ui.loadHud({
      mode: this.mode, held: this.held, strapsLeft: this.strapsLeft(), strapTotal: g.strapTotal(),
      selStrap: this.selStrap, strapMax: cargo.strapMax, tailgateDown: cargo.cfg.tailgateDown,
      items: cargo.items, mass: cargo.mass, anchorSel: this.anchorSel, force,
    });
  }
}
