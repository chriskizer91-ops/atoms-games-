// Cargo physics. Everything here is simulated in the truck's own frame of
// reference: the bed never moves, and driving is felt as a changing gravity
// vector (braking pulls forward, turns pull sideways, bumps spike up/down).
// That keeps tall stacks stable while parked and makes the ride tunable.
import { THREE, RAPIER } from './lib.js';
import { ITEMS, itemLayout, itemStats, buildItemMesh, tintItemDamage } from './items.js';
import { truckBoxes, truckAnchors, FLOOR_H } from './truck.js';
import { clamp } from './util.js';

export const SUBSTEP = 1 / 120;
// Strap tension vs stretch: a soft first 10 cm (webbing taking up slack, so
// a strap keeps some hold when the load settles), then stiff.
const K1 = 2000, X1 = 0.1, K2 = 12000;
const tensionAt = (x) => (x <= 0 ? 0 : x < X1 ? K1 * x : K1 * X1 + K2 * (x - X1));
const stretchFor = (T) => (T <= K1 * X1 ? T / K1 : X1 + (T - K1 * X1) / K2);
const STRAP_SAMPLES = 22;
const STRAP_MU = 0.7;
const QX = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 }; // cylinder lying along x
const QZ = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }; // cylinder lying along z
const partQuat = (p) => (p.shape === 'cyl' && p.axis === 'x' ? QX : p.shape === 'cyl' && p.axis === 'z' ? QZ : null);

const _X = new THREE.Vector3(1, 0, 0);
const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();

// Shapes used for placement casts are a hair smaller than the real colliders,
// so an item can be set down flush against a wall or a neighbour.
const SKIN = 0.004;
export function makeShape(p) {
  if (p.shape === 'box') return new RAPIER.Cuboid(p.size[0] / 2 - SKIN, p.size[1] / 2 - SKIN, p.size[2] / 2 - SKIN);
  if (p.shape === 'cyl') return new RAPIER.Cylinder(p.size[1] / 2 - SKIN, p.size[0] - SKIN);
  return new RAPIER.Ball(p.size[0] - SKIN);
}
export function makeColliderDesc(p) {
  let d;
  if (p.shape === 'box') d = RAPIER.ColliderDesc.cuboid(p.size[0] / 2, p.size[1] / 2, p.size[2] / 2);
  else if (p.shape === 'cyl') d = RAPIER.ColliderDesc.cylinder(p.size[1] / 2, p.size[0]);
  else d = RAPIER.ColliderDesc.ball(p.size[0]);
  d.setTranslation(p.pos[0], p.pos[1], p.pos[2]);
  const q = partQuat(p);
  if (q) d.setRotation(q);
  d.setMass(p.mass);
  return d;
}

export class Cargo {
  constructor() {
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = SUBSTEP;
    this.world.numSolverIterations = 6;
    this.queue = new RAPIER.EventQueue(true);
    this.fixed = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.truckColliders = [];
    this.ground = null;
    this.items = [];
    this.byCollider = new Map();
    this.straps = [];
    this.anchors = [];
    this.cfg = { wallExtra: 0, tailgateDown: false, floorFriction: 0.55 };
    this.strapMax = 2400;
    this.padding = 1; // moving blankets lower this
    this.loading = true;
    this.uid = 1;
    this.ray = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 });
    this.onDamage = null; this.onImpact = null; this.onSnap = null;
    this.mass = 0; this.comY = 0;
    this.heldBody = null;
    this.setTruck({});
  }

  dispose() { this.world.free(); this.queue.free(); }

  setTruck(cfg) {
    Object.assign(this.cfg, cfg);
    for (const c of this.truckColliders) this.world.removeCollider(c, true);
    this.truckColliders = [];
    for (const b of truckBoxes(this.cfg)) {
      const d = RAPIER.ColliderDesc.cuboid(b[3], b[4], b[5]).setTranslation(b[0], b[1], b[2])
        .setFriction(b[6] === 'floor' ? this.cfg.floorFriction : 0.45);
      this.truckColliders.push(this.world.createCollider(d, this.fixed));
    }
    this.anchors = truckAnchors(this.cfg);
    for (const it of this.items) it.body.wakeUp();
  }

  setGround(on) {
    if (on && !this.ground) {
      this.ground = this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(60, 0.5, 60).setTranslation(0, -FLOOR_H - 0.5, 0).setFriction(0.8), this.fixed);
    } else if (!on && this.ground) {
      this.world.removeCollider(this.ground, true);
      this.ground = null;
    }
  }

  addItem(key, pos, quat, rng) {
    const def = ITEMS[key], layout = itemLayout(key), stats = itemStats(key);
    const bd = RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x, pos.y, pos.z)
      .setLinearDamping(0.03).setAngularDamping(0.6);
    if (quat) bd.setRotation(quat);
    const body = this.world.createRigidBody(bd);
    const item = {
      uid: this.uid++, key, def, layout, stats, body, colliders: [], shapes: [],
      hp: 1, mass: def.mass, value: stats.value, state: 'cargo', held: false, grace: 0.3,
      onTruck: false, mesh: buildItemMesh(key, rng), forces: null, wave: 0, fSlow: 0, fCrush: 0,
    };
    const evThresh = Number.isFinite(stats.tough) ? stats.tough * 0.2 : 1e9;
    for (const p of layout.colliders) {
      const d = makeColliderDesc(p).setFriction(stats.soft ? 0.9 : 0.5).setRestitution(0.03)
        .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(evThresh);
      const c = this.world.createCollider(d, body);
      item.colliders.push(c);
      item.shapes.push(makeShape(p));
      this.byCollider.set(c.handle, item);
    }
    this.items.push(item);
    this.syncMesh(item);
    return item;
  }

  // Take an item out of this world (it fell off, or was left behind). The mesh is kept.
  detachItem(item) {
    for (const c of item.colliders) this.byCollider.delete(c.handle);
    this.world.removeRigidBody(item.body);
    item.body = null; item.colliders = [];
    const i = this.items.indexOf(item);
    if (i >= 0) this.items.splice(i, 1);
  }

  syncMesh(item) {
    const t = item.body.translation(), r = item.body.rotation();
    item.mesh.position.set(t.x, t.y, t.z);
    item.mesh.quaternion.set(r.x, r.y, r.z, r.w);
  }

  // Where would this item come to rest if lowered straight down at (x, z)?
  restHeight(item, x, z, quat) {
    const Y0 = 7;
    let minToi = Infinity;
    const dir = { x: 0, y: -1, z: 0 };
    _q.set(quat.x, quat.y, quat.z, quat.w);
    item.layout.colliders.forEach((p, i) => {
      _v.set(p.pos[0], p.pos[1], p.pos[2]).applyQuaternion(_q);
      const pq = partQuat(p);
      let rot = quat;
      if (pq) { _q2.set(pq.x, pq.y, pq.z, pq.w).premultiply(_q); rot = { x: _q2.x, y: _q2.y, z: _q2.z, w: _q2.w }; }
      const hit = this.world.castShape({ x: x + _v.x, y: Y0 + _v.y, z: z + _v.z }, rot, dir, item.shapes[i],
        0, 20, true, undefined, undefined, undefined, item.body);
      if (hit) minToi = Math.min(minToi, hit.time_of_impact);
    });
    if (!Number.isFinite(minToi)) return null;
    return Y0 - minToi + 0.006;
  }

  castRay(origin, dir, maxToi, excludeBody) {
    this.ray.origin = origin; this.ray.dir = dir;
    const hit = this.world.castRay(this.ray, maxToi, true, undefined, undefined, undefined, excludeBody || undefined);
    if (!hit) return null;
    const toi = hit.timeOfImpact ?? hit.toi;
    return { toi, collider: hit.collider, item: this.byCollider.get(hit.collider.handle) || null };
  }

  // ------------------------------------------------------------- straps

  addStrap(a, b) {
    const st = { a, b, rest: 0, T: 0, Tslow: 0, len: 0, prevLen: 0, pts: [], contacts: 0, snapped: false, mesh: null };
    this.computeStrapPath(st);
    st.rest = st.len - stretchFor(260);
    this.straps.push(st);
    this.wakeAll();
    return st;
  }
  removeStrap(st) {
    const i = this.straps.indexOf(st);
    if (i >= 0) this.straps.splice(i, 1);
    this.wakeAll();
  }
  ratchet(st, clicks) {
    st.rest = Math.min(st.len + 0.02, st.rest - clicks * 0.02);
    this.wakeAll();
  }
  wakeAll() { for (const it of this.items) if (it.body) it.body.wakeUp(); }

  // The strap is a taut string from anchor A to anchor B lying in a vertical
  // plane: sample the cargo's height profile under it and take the upper hull.
  computeStrapPath(st) {
    const A = this.anchors[st.a], B = this.anchors[st.b];
    const dx = B.x - A.x, dz = B.z - A.z, S = Math.hypot(dx, dz) || 1e-6;
    const ux = dx / S, uz = dz / S;
    const TOP = 6;
    const hull = [{ s: 0, y: A.y, item: null }];
    const push = (pt) => {
      while (hull.length >= 2) {
        const o = hull[hull.length - 2], a = hull[hull.length - 1];
        if ((a.s - o.s) * (pt.y - o.y) - (a.y - o.y) * (pt.s - o.s) >= 0) hull.pop(); else break;
      }
      hull.push(pt);
    };
    const origin = { x: 0, y: TOP, z: 0 }, dir = { x: 0, y: -1, z: 0 };
    for (let i = 1; i <= STRAP_SAMPLES; i++) {
      const s = (S * i) / (STRAP_SAMPLES + 1);
      const yLine = A.y + ((B.y - A.y) * s) / S;
      origin.x = A.x + ux * s; origin.z = A.z + uz * s;
      const hit = this.castRay(origin, dir, TOP - yLine, this.heldBody);
      if (hit) push({ s, y: TOP - hit.toi + 0.012, item: hit.item });
    }
    push({ s: S, y: B.y, item: null });
    let len = 0;
    st.pts.length = 0;
    for (let i = 0; i < hull.length; i++) {
      const h = hull[i];
      st.pts.push({ x: A.x + ux * h.s, y: h.y, z: A.z + uz * h.s, item: h.item });
      if (i) len += Math.hypot(h.s - hull[i - 1].s, h.y - hull[i - 1].y);
    }
    st.len = len; st.nx = -uz; st.nz = ux;
  }

  // Tension from stretch. Returns false if the strap just snapped.
  strapTension(st, dt) {
    this.computeStrapPath(st);
    // If something slides in under the strap from the side, the path jumps.
    // A real strap rides up over the newcomer rather than stretching half a
    // metre in an instant, so let the slack out for sudden jumps.
    const jump = st.len - st.prevLen;
    let fresh = false;
    const ids = new Set();
    for (const p of st.pts) if (p.item) { ids.add(p.item.uid); if (st.ids && !st.ids.has(p.item.uid)) fresh = true; }
    if (st.prevLen > 0 && jump > (fresh ? 0.04 : 0.15)) st.rest += jump - 0.02;
    st.prevLen = st.len; st.ids = ids;
    st.T = tensionAt(st.len - st.rest);
    if (this.loading && st.T > this.strapMax * 0.7) {
      // While parked the ratchet slips before anything breaks.
      st.T = this.strapMax * 0.5;
      st.rest = st.len - stretchFor(st.T);
    }
    // Snapping looks at a short average, so a lamp flicking up under the
    // strap does not break it but a load leaning on it does.
    st.Tslow += (st.T - st.Tslow) * (dt / 0.2);
    if (!this.loading && st.Tslow > this.strapMax) { st.snapped = true; return false; }
    st.contacts = 0;
    for (const p of st.pts) if (p.item) { st.contacts++; p.item.strapN++; }
    return true;
  }

  // Pass 1: the force each bend of the strap wants to put on the item under it.
  strapForces(st) {
    const T = Math.min(st.T, this.strapMax * 1.15), P = st.pts;
    for (let i = 1; i < P.length - 1; i++) {
      const p = P[i], it = p.item;
      p.N = 0;
      if (T < 1 || !it || !it.body || it.held || it.body.isSleeping()) continue;
      const a = P[i - 1], b = P[i + 1];
      let ax = a.x - p.x, ay = a.y - p.y, az = a.z - p.z, bx = b.x - p.x, by = b.y - p.y, bz = b.z - p.z;
      const la = Math.hypot(ax, ay, az) || 1, lb = Math.hypot(bx, by, bz) || 1;
      ax /= la; ay /= la; az /= la; bx /= lb; by /= lb; bz /= lb;
      p.fx = T * (ax + bx); p.fy = T * (ay + by); p.fz = T * (az + bz);
      p.N = Math.hypot(p.fx, p.fy, p.fz);
      let tx = bx - ax, ty = by - ay, tz = bz - az;
      const lt = Math.hypot(tx, ty, tz) || 1;
      p.tx = tx / lt; p.ty = ty / lt; p.tz = tz / lt;
      it.strapSum += p.N;
    }
  }

  // Pass 2: apply them. A strap can only clamp a light object so hard, which
  // also keeps the explicit spring stable, so the total per item is capped.
  applyStrap(st, dt) {
    const P = st.pts;
    for (let i = 1; i < P.length - 1; i++) {
      const p = P[i], it = p.item;
      if (!p.N) continue;
      const k = Math.min(1, (55 * it.mass) / it.strapSum);
      let fx = p.fx * k, fy = p.fy * k, fz = p.fz * k;
      const N = p.N * k;
      // Strap friction resists the item sliding out from under it. It is
      // capped so that all bends together can at most stop the motion.
      const lv = it.body.linvel(), av = it.body.angvel(), c = it.body.translation();
      const rx = p.x - c.x, ry = p.y - c.y, rz = p.z - c.z;
      const vx = lv.x + av.y * rz - av.z * ry, vy = lv.y + av.z * rx - av.x * rz, vz = lv.z + av.x * ry - av.y * rx;
      const stop = (0.22 * it.mass) / (dt * (it.strapN || 1));
      const vn = vx * st.nx + vz * st.nz;
      const fn = -Math.sign(vn) * Math.min(STRAP_MU * N, stop * Math.abs(vn));
      fx += fn * st.nx; fz += fn * st.nz;
      const vt = vx * p.tx + vy * p.ty + vz * p.tz;
      const ft = -Math.sign(vt) * Math.min(STRAP_MU * N, stop * Math.abs(vt));
      fx += ft * p.tx; fy += ft * p.ty; fz += ft * p.tz;
      it.body.addForceAtPoint({ x: fx, y: fy, z: fz }, { x: p.x, y: p.y, z: p.z }, false);
    }
  }

  // ---------------------------------------------------------------- step

  step(g) {
    const dt = SUBSTEP;
    this.world.gravity = g;
    for (const it of this.items) {
      it.body.resetForces(false); it.body.resetTorques(false);
      it.strapN = 0; it.strapSum = 0;
      if (it.grace > 0) it.grace -= dt;
      if (!this.loading) it.body.wakeUp();
    }
    for (let i = this.straps.length - 1; i >= 0; i--) {
      const st = this.straps[i];
      if (!this.strapTension(st, dt)) {
        this.straps.splice(i, 1);
        if (this.onSnap) this.onSnap(st);
      }
    }
    for (const st of this.straps) this.strapForces(st);
    for (const st of this.straps) this.applyStrap(st, dt);
    this.world.step(this.queue);
    let hardest = 0;
    this.queue.drainContactForceEvents((ev) => {
      const F = ev.totalForceMagnitude();
      const i1 = this.byCollider.get(ev.collider1()), i2 = this.byCollider.get(ev.collider2());
      if (i1) this.accForce(i1, i2, F);
      if (i2) this.accForce(i2, i1, F);
    });
    // Damage has two sources: sharp impacts (a one-step spike in contact
    // force, measured as the speed change it would give the item) and slow
    // crushing (sustained load above what the item can bear). Soft neighbours
    // (mattress, couch, rug) cushion impacts a lot and static load a little.
    for (const it of this.items) {
      let hard = 0, soft = 0;
      if (it.forces) {
        for (const k in it.forces) { const f = it.forces[k]; if (k[0] === 's') { if (f > soft) soft = f; } else if (f > hard) hard = f; }
        it.forces = null;
      }
      if (it.stats.soft) continue;
      const Fi = Math.max(hard, soft * 0.15) * this.padding, Fs = Math.max(hard, soft * 0.6);
      const spike = Fi - it.fSlow;
      it.fSlow += spike * (dt / 0.15);
      it.fCrush += (Fs - it.fCrush) * (dt / 0.3);
      if (it.grace > 0 || it.hp <= 0) continue;
      let dmg = 0;
      const dv = (spike * dt) / it.mass;
      if (dv > it.stats.v0) dmg += (dv - it.stats.v0) / it.stats.vb;
      const over = it.fCrush / (it.stats.tough * 1.4) - 1;
      if (over > 0) dmg += over * 0.2 * dt;
      if (dmg <= 0) continue;
      dmg = Math.min(0.6, dmg);
      hardest = Math.max(hardest, dmg);
      it.hp = Math.max(0, it.hp - dmg);
      it.dmgPending = (it.dmgPending || 0) + dmg;
    }
    if (hardest > 0 && this.onImpact) this.onImpact(hardest);
  }

  accForce(item, other, F) {
    if (item.stats.soft) return;
    const k = other ? (other.stats.soft ? 's' : 'h') + other.uid : 'h0';
    if (!item.forces) item.forces = {};
    item.forces[k] = (item.forces[k] || 0) + F;
  }

  // Once per rendered frame: sync meshes, flush damage, refresh load stats.
  frame() {
    let m = 0, my = 0;
    for (const it of this.items) {
      if (!it.held) this.syncMesh(it);
      const t = it.body.translation();
      it.onTruck = !it.held && t.y > -0.3 && Math.abs(t.z) < 1.7 && t.x > -2.7 && t.x < 4.4;
      if (it.onTruck) { m += it.mass; my += it.mass * t.y; }
      if (it.dmgPending) {
        tintItemDamage(it.mesh, it.hp);
        if (this.onDamage) this.onDamage(it, it.dmgPending);
        it.dmgPending = 0;
      }
    }
    this.mass = m; this.comY = m ? my / m : 0;
  }
}

// ------------------------------------------------------------ strap mesh

const strapMat = new THREE.MeshBasicMaterial({ color: 0xf2b21b, side: THREE.DoubleSide });
export function makeStrapMesh() {
  const max = STRAP_SAMPLES + 2;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 2 * 3), 3));
  const idx = [];
  for (let i = 0; i < max - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, strapMat.clone());
  mesh.frustumCulled = false;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.09), new THREE.MeshLambertMaterial({ color: 0x55595f }));
  mesh.add(buckle);
  mesh.userData.buckle = buckle;
  return mesh;
}
const cLo = new THREE.Color(0xf2b21b), cHi = new THREE.Color(0xe2371f), cSel = new THREE.Color(0xffffff);
export function updateStrapMesh(st, strapMax, selected) {
  const pos = st.mesh.geometry.attributes.position;
  const w = 0.045, P = st.pts, n = P.length;
  for (let i = 0; i < n; i++) {
    const p = P[i];
    pos.setXYZ(i * 2, p.x + st.nx * w, p.y, p.z + st.nz * w);
    pos.setXYZ(i * 2 + 1, p.x - st.nx * w, p.y, p.z - st.nz * w);
  }
  pos.needsUpdate = true;
  st.mesh.geometry.setDrawRange(0, (n - 1) * 6);
  st.mesh.material.color.copy(cLo).lerp(cHi, clamp(st.T / strapMax, 0, 1));
  if (selected) st.mesh.material.color.lerp(cSel, 0.45);
  const a = P[0], b = P[1], bk = st.mesh.userData.buckle;
  const t = Math.min(0.5, 0.22 / (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1));
  bk.position.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
  _v.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
  bk.quaternion.setFromUnitVectors(_X, _v);
}
