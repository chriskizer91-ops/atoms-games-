// Driving phase. The truck follows the road; the player controls speed and
// lane position. Everything the truck does is converted into the gravity
// vector the cargo feels in the bed (see cargo.js).
import { THREE, RAPIER } from './lib.js';
import { makeColliderDesc, makeStrapMesh, updateStrapMesh } from './cargo.js';
import { AXLE_FRONT, AXLE_REAR, TRACK, FLOOR_H } from './truck.js';
import { ROAD_HALF } from './route.js';
import { SHOCKS } from './jobs.js';
import { clamp, damp, smoothstep } from './util.js';

export const START_S = 12, START_O = 3.3;
const NOSE = 4.1, TAIL = -1.45, HALF_W = 0.97;
const VMAX = 21;
const G = 9.81;

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
const _P = { x: 0, y: 0, z: 0 };

export class DrivePhase {
  constructor(game) {
    this.g = game;
    this.active = false;
    this.gOut = { x: 0, y: -G, z: 0 };
    this.camMode = 0;
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3();
  }

  // Put the truck at the curb, parked.
  park() {
    this.s = START_S; this.o = START_O; this.v = 0; this.od = 0;
    this.y = 0; this.vy = 0; this.roll = 0; this.vroll = 0; this.pitch = 0; this.vpitch = 0;
    this.aLong = 0; this.aLat = 0;
    this.placeTruck(0);
  }

  begin() {
    const g = this.g;
    this.active = true;
    this.route = g.route;
    this.park();
    this.thr = 0; this.brk = 0; this.steer = 0;
    this.time = 0; this.fines = []; this.done = false; this.doneT = 0; this.rolled = false; this.rollT = 0;
    this.kicks = []; this.impY = 0; this.impR = 0; this.impZ = 0; this.impP = 0;
    this.crashT = 0; this.crashDec = 0; this.shake = 0; this.stopT = 0;
    this.shock = SHOCKS[g.save.up.shocks || 0];
    for (const f of this.route.feats) {
      f.doneF = false; f.doneR = false; f.hit = false; f.fined = false;
      if (f.type === 'light') { f.state = 'green'; f.t = 0; g.town.setLight(f, 'green'); }
      if (f.type === 'cart') { f.o = 7; f.moving = false; f.gone = false; f.fly = null; }
      if (f.type === 'rail' && f.train) { f.state = 'idle'; f.t = 0; f.gate = 0; }
    }
    g.cargo.loading = false;
    g.cargo.setGround(false);
    // A second, ordinary physics world for things that have left the truck.
    this.roadWorld = new RAPIER.World({ x: 0, y: -G, z: 0 });
    this.roadWorld.timestep = 1 / 60;
    const fixed = this.roadWorld.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    for (const m of [g.town.ribbon, g.town.terrain]) {
      this.roadWorld.createCollider(RAPIER.ColliderDesc.trimesh(m.verts, m.idx).setFriction(0.8), fixed);
    }
    this.lost = [];
    this.camInit = false;
    this.tiers = new Map();
  }

  end() {
    this.active = false;
    if (this.roadWorld) { this.roadWorld.free(); this.roadWorld = null; }
    this.lost = [];
  }

  fine(amount, why) {
    this.fines.push({ amount, why });
    this.g.ui.feed(`${why}: −$${amount}`, 'bad');
    this.g.audio.play('buzz');
  }

  kick(y, r = 0, z = 0, delay = 0, p = 0) { this.kicks.push({ t: delay, y, r, z, p }); }

  // ---------------------------------------------------------- one substep

  step(dt) {
    const g = this.g, route = this.route, cargo = g.cargo, sh = this.shock;
    const keys = g.keys, touch = g.touch;
    const sm = route.sample(this.s);
    const vOld = this.v;

    // Inputs
    let thrIn = keys.has('KeyW') || keys.has('ArrowUp') || touch.gas ? 1 : 0;
    let brkIn = keys.has('KeyS') || keys.has('ArrowDown') || touch.brake ? 1 : 0;
    const panic = keys.has('Space');
    let stIn = (keys.has('KeyD') || keys.has('ArrowRight') || touch.right ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') || touch.left ? 1 : 0);
    if (this.done || this.rolled) { thrIn = 0; brkIn = 1; stIn = 0; }
    this.thr = clamp(this.thr + clamp(thrIn - this.thr, -6 * dt, 2.5 * dt), 0, 1);
    // The brake pedal is progressive: the longer it is held, the harder it bites.
    this.brk = panic ? Math.min(1, this.brk + 9 * dt) : clamp(this.brk + (brkIn ? 1.5 * dt : -5 * dt), 0, 1);
    this.steer = clamp(this.steer + clamp(stIn - this.steer, -1.15 * dt, 1.15 * dt), -1, 1);

    // Longitudinal
    const massF = 1900 / (1900 + cargo.mass);
    let acc = this.thr * 3.1 * massF * Math.max(0, 1 - this.v / VMAX)
      - this.brk * 8.6 * (0.6 + 0.4 * massF)
      - (this.v > 0.05 ? 0.25 + 0.012 * this.v * this.v : 0)
      - (G * sm.dh) / Math.sqrt(1 + sm.dh * sm.dh);
    if (this.crashT > 0) { this.crashT -= dt; acc -= this.crashDec; }
    if (this.rolled) acc -= 9;
    this.v += acc * dt;
    if (this.v < 0) this.v = 0;
    this.s += this.v * dt;

    // Lateral
    const odT = this.steer * 0.27 * clamp(this.v, 0, 13);
    const odOld = this.od;
    this.od = odT;
    this.o += this.od * dt;
    const lim = ROAD_HALF - HALF_W - 0.05;
    if (Math.abs(this.o) > lim) {
      const side = Math.sign(this.o);
      this.o = side * lim;
      if (this.od * side > 0.4 && this.v > 2) {
        this.kick(0.5, side * 0.7, 0);
        this.shake = 0.5;
        this.crash(this.v * 0.05);
      }
      this.od = 0; this.steer *= 0.5;
    }
    let aLat = -this.v * this.v * sm.kappa + clamp((this.od - odOld) / dt, -90, 90);

    this.hazards(dt);

    // Suspension kicks that are due
    let impY = this.impY, impR = this.impR, impZ = this.impZ, impP = this.impP;
    this.impY = this.impR = this.impZ = this.impP = 0;
    for (let i = this.kicks.length - 1; i >= 0; i--) {
      const k = this.kicks[i];
      k.t -= dt;
      if (k.t <= 0) { impY += k.y; impR += k.r; impZ += k.z; impP += k.p; this.kicks.splice(i, 1); }
    }
    const aLong = (this.v - vOld) / dt;
    aLat += impZ / dt;

    // Body on its springs
    const wn = 13.5, wr = 9, wp = 8, z = sh.zeta;
    const sag = -cargo.mass * 0.00011;
    let ay = -wn * wn * (this.y - sag) - 2 * z * wn * this.vy + impY / dt;
    this.vy += ay * dt; this.y += this.vy * dt;
    if (this.y < -0.13) {
      this.y = -0.13;
      if (this.vy < 0) { const dv = -this.vy * 1.3; this.vy += dv; ay += dv / dt; if (dv > 0.4) { this.shake = Math.max(this.shake, 0.6); g.audio.play('thud', 1); } }
    }
    const load = 1 + (cargo.mass * Math.max(0.25, cargo.comY)) / 330;
    let rollT = -(aLat - impZ / dt) * 0.016 * sh.roll * load;
    if (this.rolled) rollT = this.rollDir * 1.5;
    this.vroll += (-wr * wr * (this.roll - rollT) - 2 * (z + 0.25) * wr * this.vroll) * dt + impR;
    this.roll += this.vroll * dt;
    this.vpitch += (-wp * wp * (this.pitch - aLong * 0.011) - 2 * (z + 0.25) * wp * this.vpitch) * dt + impP;
    this.pitch += this.vpitch * dt;
    if (!this.rolled && Math.abs(this.roll) > 0.36) {
      this.rolled = true; this.rollDir = Math.sign(this.roll);
      g.ui.feed('YOU ROLLED THE TRUCK', 'bad'); g.audio.play('crash');
      this.shake = 1.5;
    }
    this.aLong = aLong; this.aLat = aLat - impZ / dt;

    // What the cargo feels, expressed in the bed's own axes.
    const slope = Math.atan(sm.dh);
    _e.set(this.roll, 0, slope + this.pitch, 'YZX');
    _q.setFromEuler(_e).invert();
    _v.set(0, -G - clamp(ay, -60, 160), 0).applyQuaternion(_q);
    this.gOut.x = _v.x - clamp(aLong, -40, 40);
    this.gOut.y = _v.y;
    this.gOut.z = _v.z - clamp(aLat, -40, 40);
    return this.gOut;
  }

  // ------------------------------------------------------------ hazards

  hazards(dt) {
    const g = this.g, sh = this.shock, v = this.v;
    const front = this.s + AXLE_FRONT, rear = this.s + AXLE_REAR, nose = this.s + NOSE;
    const sf = smoothstep(1.5, 11, v) * sh.kick;
    const wheelHit = (f) => {
      const l = Math.abs(this.o - TRACK - f.o) < f.r + 0.16, r = Math.abs(this.o + TRACK - f.o) < f.r + 0.16;
      return l && r ? 0 : l ? -1 : r ? 1 : null;
    };
    for (const f of this.route.feats) {
      if (f.s > nose + 70) break;
      if (f.s < this.s - 30 && f.type !== 'cart' && f.type !== 'cobble') continue;
      switch (f.type) {
        case 'pothole': {
          for (const [axle, key, scale] of [[front, 'doneF', 0.3], [rear, 'doneR', 1]]) {
            if (f[key] || axle < f.s) continue;
            f[key] = true;
            const side = wheelHit(f);
            if (side === null) continue;
            const K = f.K * sf * scale, gap = clamp((2 * f.r) / Math.max(v, 1), 0.03, 0.12);
            this.kick(-0.45 * K, side * 0.4 * K, 0, 0);
            this.kick(1.05 * K, side * 0.5 * K, -side * 0.35 * K, gap, scale < 1 ? 0.35 * K : -0.2 * K);
            this.shake = Math.max(this.shake, K * 0.7);
            if (K > 0.12) g.audio.play('thud', clamp(K, 0.2, 1));
          }
          break;
        }
        case 'bump': case 'plate': case 'rail': {
          const s2 = smoothstep(1, 9, v) * sh.kick;
          for (const [axle, key, scale] of [[front, 'doneF', 0.3], [rear, 'doneR', 1]]) {
            if (f[key] || axle < f.s) continue;
            f[key] = true;
            if (f.type === 'plate' && Math.abs(this.o - 2.6) > 2.2) continue;
            const K = f.K * s2 * scale;
            this.kick(K, 0, 0, 0, scale < 1 ? 0.4 * K : -0.25 * K);
            if (f.type === 'rail') this.kick(K, 0, 0, 1.44 / Math.max(v, 1));
            else this.kick(-0.45 * K, 0, 0, 0.09);
            this.shake = Math.max(this.shake, K * 0.6);
            if (K > 0.1) g.audio.play('thud', clamp(K, 0.2, 1));
          }
          if (f.type === 'rail' && f.train) this.train(f, dt, nose);
          break;
        }
        case 'cobble': {
          if (rear > f.s && rear < f.s1 && v > 0.8) {
            const a = Math.min(v, 14) / 10 * sh.kick;
            this.impY += (Math.random() - 0.5) * 0.085 * a;
            this.impR += (Math.random() - 0.5) * 0.03 * a;
            this.impZ += (Math.random() - 0.5) * 0.03 * a;
            this.shake = Math.max(this.shake, 0.12 * a);
          }
          break;
        }
        case 'light': {
          if (f.state === 'green' && !f.doneF && f.s - nose < 48 && f.s - nose > 0 && v > 1) { f.state = 'yellow'; f.t = 0; g.town.setLight(f, 'yellow'); }
          else if (f.state === 'yellow') { f.t += dt; if (f.t > 1.7) { f.state = 'red'; f.t = 0; g.town.setLight(f, 'red'); } }
          else if (f.state === 'red') { f.t += dt; if (f.t > 6) { f.state = 'go'; g.town.setLight(f, 'green'); } }
          if (!f.doneF && nose > f.s) {
            f.doneF = true;
            if (f.state === 'red') this.fine(120, 'Ran a red light');
            if (f.state !== 'red') { f.state = 'go'; g.town.setLight(f, 'green'); }
          }
          break;
        }
        case 'cart': {
          if (f.gone) break;
          if (!f.moving && f.s - nose < 33 && v > 2) { f.moving = true; g.audio.play('rattle'); }
          if (f.moving && !f.fly) {
            f.o -= 1.75 * dt;
            if (f.o < -8) f.gone = true;
            if (Math.abs(f.s - (this.s + 1.3)) < 3.2 && Math.abs(f.o - this.o) < HALF_W + 0.45 && !f.hit) {
              f.hit = true;
              f.fly = { vs: v * 0.9 + 2, vo: (f.o - this.o) * 3, vy: 3.5, y: 0, spin: 0 };
              if (v > 1.5) { this.crash(v * 0.4); this.fine(60, 'Flattened a shopping cart'); }
            }
          }
          if (f.fly) {
            const c = f.fly; f.s += c.vs * dt; f.o += c.vo * dt; c.y += c.vy * dt; c.vy -= G * dt; c.spin += 9 * dt;
            if (c.y < 0) { c.y = 0; c.vy = 0; c.vs *= 0.9; c.vo *= 0.9; if (c.vs < 0.3) f.gone = 'rest'; }
          }
          break;
        }
        case 'van': {
          const overS = nose > f.s - 2.9 && this.s + TAIL < f.s + 3.7;
          const overO = Math.abs(this.o - f.o) < 1.05 + HALF_W;
          if (overS && overO) {
            if (this.s + TAIL > f.s - 2.9 || nose - (f.s - 2.9) > 1.2) {
              // Side-swipe: get shoved back into the open lane.
              this.o = f.o - (1.05 + HALF_W); this.steer = Math.min(this.steer, 0);
              if (!f.hit) { f.hit = true; this.kick(0.3, 0.5, 0.8); this.fine(90, 'Scraped a delivery van'); this.shake = 0.8; g.audio.play('crash'); }
            } else {
              this.s = f.s - 2.9 - NOSE;
              if (v > 1.2) { if (!f.hit) { f.hit = true; this.fine(90, 'Rear-ended a delivery van'); } this.crash(v); }
              this.v = 0;
            }
          }
          break;
        }
      }
    }
    // End of the road
    const end = this.route.len - 3;
    if (nose > end) {
      this.s = end - NOSE;
      if (v > 2) { this.crash(v); this.fine(40, 'Took out the client’s mailbox'); }
      this.v = 0;
    }
    if (!this.done && this.s + TAIL > this.route.len - 31) {
      if (v < 0.25) { this.stopT += dt; if (this.stopT > 0.7) this.done = true; } else this.stopT = 0;
    }
  }

  crash(dv) {
    this.crashT = 0.1; this.crashDec = dv / 0.1;
    this.shake = Math.max(this.shake, 1);
    this.g.audio.play('crash');
  }

  train(f, dt, nose) {
    const viz = this.g.town.viz.get(f);
    if (f.state === 'idle' && f.s - nose < 58 && f.s - nose > 0) { f.state = 'closing'; f.t = 0; this.g.audio.play('bell'); this.g.ui.feed('Train coming — stop at the gate', 'warn'); }
    if (f.state === 'closing') {
      f.t += dt; f.gate = clamp(f.t / 1.2, 0, 1);
      if (f.t > 9) f.state = 'opening';
    } else if (f.state === 'opening') { f.gate = Math.max(0, f.gate - dt / 1.0); if (f.gate <= 0) f.state = 'open'; }
    if (viz) {
      viz.arm.rotation.x = (1 - f.gate) * Math.PI * 0.475;
      const tz = f.state === 'closing' ? 120 - (f.t - 2.0) * 26 : 999;
      viz.train.visible = f.state === 'closing' && f.t > 2 && tz > -120;
      viz.train.position.z = tz - 60;
    }
    const gateS = f.s - 4.5;
    if (f.gate > 0.5 && nose > gateS - 0.2 && nose < gateS + 2.5) {
      this.s = gateS - 0.2 - NOSE;
      if (this.v > 1.2) { this.crash(this.v); if (!f.hit) { f.hit = true; this.fine(150, 'Broke a crossing gate'); } }
      this.v = 0;
    }
  }

  // -------------------------------------------------------- once per frame

  placeTruck(dt) {
    const g = this.g, t = g.truck, route = g.route;
    const p = route.place(this.s, this.o, _P);
    t.root.position.set(_P.x, _P.y + FLOOR_H, _P.z);
    const slip = Math.atan2(this.od, Math.max(this.v, 4));
    t.root.rotation.set(0, p.psi - slip, Math.atan(p.dh), 'YZX');
    t.body.rotation.set(this.roll, 0, this.pitch, 'YZX');
    t.body.position.y = this.y;
    for (const w of t.wheels) w.rotation.z -= (this.v * dt) / 0.4;
    t.root.updateMatrixWorld(true);
  }

  frame(dt) {
    const g = this.g, cargo = g.cargo, route = this.route;
    if (!this.done || this.doneT < 2) this.time += this.done ? 0 : dt;
    this.placeTruck(dt);
    g.truck.brakeMat.color.set(this.brk > 0.05 ? '#ff2a1f' : '#7a1512');

    // Anything that has left the bed becomes ordinary debris on the road.
    for (let i = cargo.items.length - 1; i >= 0; i--) {
      const it = cargo.items[i], t = it.body.translation();
      if (t.y < -0.4 || Math.abs(t.z) > 2.4 || t.x < -3.4 || t.x > 5.2) this.loseItem(it);
    }
    if (this.lost.length) {
      let awake = false;
      for (const L of this.lost) if (L.body) awake = true;
      if (awake) {
        this.roadWorld.step();
        for (const L of this.lost) {
          if (!L.body) continue;
          const t = L.body.translation(), r = L.body.rotation();
          L.item.mesh.position.set(t.x, t.y, t.z); L.item.mesh.quaternion.set(r.x, r.y, r.z, r.w);
          L.age += dt;
          if (L.age > 10 || t.y < -60) { this.roadWorld.removeRigidBody(L.body); L.body = null; }
        }
      }
    }
    for (const st of cargo.straps) {
      if (!st.mesh) { st.mesh = makeStrapMesh(); g.truck.cargoGroup.add(st.mesh); }
      updateStrapMesh(st, cargo.strapMax, false);
    }
    // Moving hazards
    for (const f of route.feats) {
      if (f.type !== 'cart') continue;
      const viz = g.town.viz.get(f);
      viz.mesh.visible = f.moving && f.gone !== true;
      if (viz.mesh.visible) {
        const p = route.place(f.s, f.o, _P);
        viz.mesh.position.set(_P.x, _P.y + (f.fly ? f.fly.y : 0), _P.z);
        viz.mesh.rotation.set(f.fly ? f.fly.spin : 0, p.psi, 0);
      }
    }
    if (this.done) this.doneT += dt;
    if (this.rolled) this.rollT += dt;
    this.shake = Math.max(0, this.shake - dt * 2.2);
    g.audio.engine(this.v, this.thr);
    this.hud();
  }

  loseItem(it) {
    const g = this.g, route = this.route;
    const wasAboard = it.aboard;
    const lv = it.body.linvel(), av = it.body.angvel();
    const grp = g.truck.cargoGroup;
    grp.updateMatrixWorld(true);
    grp.getWorldQuaternion(_q);
    _v.set(lv.x, lv.y, lv.z).applyQuaternion(_q);
    const p = route.sample(this.s);
    _v.x += Math.cos(p.psi) * this.v + Math.sin(p.psi) * this.od;
    _v.z += -Math.sin(p.psi) * this.v + Math.cos(p.psi) * this.od;
    _v2.set(av.x, av.y, av.z).applyQuaternion(_q);
    g.cargo.detachItem(it);
    g.scene.attach(it.mesh);
    const m = it.mesh;
    const body = this.roadWorld.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(m.position.x, m.position.y, m.position.z)
      .setRotation({ x: m.quaternion.x, y: m.quaternion.y, z: m.quaternion.z, w: m.quaternion.w })
      .setLinvel(_v.x, _v.y, _v.z).setAngvel({ x: _v2.x, y: _v2.y, z: _v2.z })
      .setLinearDamping(0.15).setAngularDamping(0.4).setCcdEnabled(true));
    for (const part of it.layout.colliders) this.roadWorld.createCollider(makeColliderDesc(part).setFriction(0.8).setRestitution(0.15), body);
    this.lost.push({ item: it, body, age: 0 });
    it.state = 'lost';
    g.lostItems.push(it);
    if (wasAboard) {
      g.ui.feed(`${it.def.name} fell off the truck`, 'bad');
      g.audio.play('crash', 0.7);
    }
  }

  onDamage(it, dmg) {
    const tier = Math.floor((1 - it.hp) * 4 + 1e-6);
    const prev = this.tiers.get(it) || 0;
    if (tier > prev) {
      this.tiers.set(it, tier);
      const word = it.hp <= 0 ? 'is destroyed' : tier === 1 ? 'got dinged' : tier === 2 ? 'is damaged' : 'is badly damaged';
      this.g.ui.feed(`${it.def.name} ${word}`, it.hp <= 0 ? 'bad' : 'warn');
    }
    if (dmg > 0.02) this.g.audio.play(it.stats.tag === 'FRAGILE' ? 'glass' : 'thud', clamp(dmg * 4, 0.3, 1));
  }

  updateCamera(camera, dt) {
    const route = this.route, p = route.sample(this.s);
    const fx = Math.cos(p.psi), fz = -Math.sin(p.psi), rx = Math.sin(p.psi), rz = Math.cos(p.psi);
    const cx = p.x + rx * this.o, cz = p.z + rz * this.o, cy = p.h + FLOOR_H;
    const m = this.camMode === 0 ? [8.6, 4.9, 0.6] : this.camMode === 1 ? [5.6, 3.5, 0.9] : [1.5, 10, 0.2];
    _v.set(cx - fx * m[0] + rx * m[2], cy + m[1], cz - fz * m[0] + rz * m[2]);
    _v2.set(cx + fx * 1.4, cy + 0.9, cz + fz * 1.4);
    if (!this.camInit) { this.camPos.copy(_v); this.camLook.copy(_v2); this.camInit = true; }
    const k = 1 - Math.exp(-5.5 * dt);
    this.camPos.lerp(_v, k); this.camLook.lerp(_v2, 1 - Math.exp(-9 * dt));
    camera.position.copy(this.camPos);
    if (this.shake > 0) {
      camera.position.x += (Math.random() - 0.5) * 0.12 * this.shake;
      camera.position.y += (Math.random() - 0.5) * 0.12 * this.shake;
    }
    camera.lookAt(this.camLook);
  }

  hud() {
    const g = this.g, route = this.route, nose = this.s + NOSE;
    let next = null;
    for (const f of route.feats) {
      const d = f.s - nose;
      if (d < 2 || d > 120) continue;
      if (f.type === 'pothole' || f.type === 'cart' || f.type === 'plate') continue;
      if (f.type === 'hill' && !f.up) continue;
      next = { f, d };
      break;
    }
    let label = '';
    if (next) {
      const f = next.f;
      label = f.type === 'turn' ? `${f.r <= 12 && f.deg > 50 ? 'Sharp ' : ''}${f.dir} turn`
        : f.type === 'bump' ? 'Speed bump' : f.type === 'light' ? (f.state === 'red' ? 'RED LIGHT — stop' : f.state === 'yellow' ? 'Light is changing' : 'Traffic light')
          : f.type === 'rail' ? (f.state === 'closing' ? 'TRAIN — stop at the gate' : 'Railroad crossing')
          : f.type === 'van' ? 'Lane blocked' : f.type === 'cobble' ? 'Cobblestones' : f.type === 'hill' ? 'Steep hill' : '';
      label = label.charAt(0).toUpperCase() + label.slice(1);
    }
    const toGo = route.len - 16 - this.s;
    g.ui.driveHud({
      mph: this.v * 2.237, progress: clamp((this.s - START_S) / (route.len - 30 - START_S), 0, 1),
      next: label, dist: next ? next.d : 0, aLong: this.aLong / G, aLat: this.aLat / G,
      time: this.time, par: route.par, toGo, inZone: this.s + TAIL > route.len - 31,
    });
  }
}
