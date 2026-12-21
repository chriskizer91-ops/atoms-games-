/* One Trip, Guaranteed — simulation, rules and input.
   Physics is planck.js (Box2D). Units are metres, kilograms, seconds; y is up. */
(function () {
  'use strict';
  const OT = window.OT;
  const pl = window.planck;
  const V = (x, y) => new pl.Vec2(x, y);
  const G = 10;
  const STEP = 1 / 120;
  const CAT = { GROUND: 1, TRUCK: 2, WHEEL: 4, CARGO: 8, DEBRIS: 16 };
  const WHEEL_R = 0.36;
  const VMAX = 15;
  const SAVE_KEY = 'one-trip-guaranteed-v1';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const $ = (id) => document.getElementById(id);
  const money = (n) => (n < 0 ? '−$' + Math.abs(Math.round(n)) : '$' + Math.round(n));

  const g = (OT.g = {
    phase: 'boot', t: 0, save: null, cargo: [], straps: [], parts: [], floats: [], queue: [],
    cam: { x: -1.9, y: 3.5, s: 50 }, keys: {}, pedal: { gas: false, brake: false },
    mouse: { x: 0, y: 0 }, hold: null, strapFrom: null, sel: null, roll: 0, turn: 0, flash: 0,
  });
  OT.CAT = CAT;

  /* ------------------------------------------------------------ save */
  function newSave() { return { v: 1, job: 0, cash: 0, ups: {}, log: [] }; }
  function readSave() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && s.v === 1) return s;
    } catch (e) { /* storage unavailable */ }
    return null;
  }
  function persist() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(g.save)); } catch (e) { /* ignore */ }
  }
  const up = (id) => (g.save.ups[id] || 0);

  /* ------------------------------------------------------------ route */
  function rng(seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  function buildRoute(spec, seed) {
    const DX = 0.2, X0 = -30;
    const hs = [];
    const R = rng(seed * 7919 + 17);
    const events = [], props = [], zones = [], paint = [], zonesRough = [];
    let y = 0;
    const X = () => X0 + hs.length * DX;
    const run = (len, f) => {
      const n = Math.max(1, Math.round(len / DX));
      for (let i = 0; i < n; i++) hs.push(y + (f ? f(i * DX, i / n) : 0));
    };
    run(50); // loading zone, x = -30 .. 20
    let lightN = 0;
    for (const tok of spec.trim().split(/\s+/)) {
      const c = tok[0];
      const [a, b] = tok.slice(1).split(':').map(Number);
      const x = X();
      if (c === 'f') run(a);
      else if (c === 'p' || c === 'P') {
        const big = c === 'P', w = big ? 2.8 : 1.8, d = big ? 0.24 : 0.14;
        run(0.6);
        events.push({ t: big ? 'crater' : 'pothole', x: X() + w / 2 });
        paint.push({ x0: X() - 0.2, x1: X() + w + 0.2, k: 'hole' });
        run(w, (lx, u) => -d * (u < 0.45 ? (1 - Math.cos(Math.PI * u / 0.45)) / 2 : u < 0.86 ? 1 : (1 - u) / 0.14));
        run(0.6);
      } else if (c === 'b') {
        run(0.4);
        events.push({ t: 'bump', x: X() + 1 });
        props.push({ t: 'sign', x: X() - 14, txt: 'BUMP' });
        paint.push({ x0: X(), x1: X() + 2, k: 'bump' });
        run(2, (lx, u) => 0.16 * Math.pow(Math.sin(Math.PI * u), 1.5));
        run(0.4);
      } else if (c === 'r') {
        events.push({ t: 'rail', x: x + 3 });
        props.push({ t: 'sign', x: x - 16, txt: 'R×R', round: true });
        props.push({ t: 'crossbuck', x: x + 0.6 });
        paint.push({ x0: x + 1.2, x1: x + 5.2, k: 'rail' });
        zonesRough.push({ x0: x + 1.2, x1: x + 5.2, gain: 0.5 });
        run(1.2);
        run(4, (lx, u) => {
          const ramp = Math.min(1, lx / 0.6, (4 - lx) / 0.6);
          const rail = Math.abs(lx - 1.2) < 0.15 || Math.abs(lx - 2.8) < 0.15;
          return 0.1 * ramp + (rail ? 0.05 : 0);
        });
        run(1.2);
      } else if (c === 'u' || c === 'd') {
        const H = (c === 'u' ? 1 : -1) * b;
        if (c === 'u') events.push({ t: 'hill', x: x + a / 2 });
        run(a, (lx, u) => (H * (1 - Math.cos(Math.PI * u))) / 2);
        y += H;
      } else if (c === 'c') {
        events.push({ t: 'cobble', x: x + 2, len: a });
        props.push({ t: 'sign', x: x - 12, txt: 'ROUGH' });
        paint.push({ x0: x, x1: x + a, k: 'cobble' });
        zonesRough.push({ x0: x, x1: x + a, gain: 0.55 });
        run(a, (lx) => 0.02 * Math.sin(lx * 3.9) + (R() - 0.5) * 0.03);
      } else if (c === 'w') {
        events.push({ t: 'work', x: x + 2, len: a });
        props.push({ t: 'sign', x: x - 12, txt: 'ROAD WORK', orange: true });
        paint.push({ x0: x, x1: x + a, k: 'plate' });
        for (let cx = x + 1.5; cx < x + a; cx += 6) props.push({ t: 'cone', x: cx });
        zonesRough.push({ x0: x, x1: x + a, gain: 0.4 });
        run(a, (lx) => (Math.floor(lx / 3) % 2 ? 0.07 : 0) + (R() - 0.5) * 0.025);
      } else if (c === 's') {
        events.push({ t: 'dip', x: x + 3 });
        props.push({ t: 'sign', x: x - 14, txt: 'DIP' });
        run(6, (lx, u) => -0.42 * Math.pow(Math.sin(Math.PI * u), 2));
      } else if (c === 'k') {
        events.push({ t: 'kerb', x: x + 1 });
        run(1);
        y -= 0.15;
        run(1);
      } else if (c === 'L') {
        lightN++;
        const stop = seed === 0 && lightN === 1 ? true : R() < 0.72;
        const ev = { t: 'light', x: x + 7, state: 'idle', timer: 0, stop };
        events.push(ev);
        props.push({ t: 'light', x: x + 7.6, ev });
        paint.push({ x0: x + 6.7, x1: x + 7, k: 'line' });
        run(13);
      } else if (c === 'q') {
        const ev = { t: 'ducks', x: x + 7, state: 'idle', timer: 0, stop: true };
        events.push(ev);
        props.push({ t: 'sign', x: x - 12, txt: 'DUCKS' });
        props.push({ t: 'ducks', x: x + 8.5, ev });
        run(13);
      } else if (c === 't') {
        const dir = tok[1] === '<' ? -1 : 1;
        zones.push({ x0: x + 4, x1: x + 30, dir });
        events.push({ t: 'turn', x: x + 6, dir });
        props.push({ t: 'sign', x: x - 16, txt: '15', turn: dir });
        for (let cx = x + 6; cx < x + 30; cx += 6) props.push({ t: 'chevron', x: cx, dir });
        run(34);
      }
    }
    const endX = X();
    run(60);
    const route = {
      DX, X0, hs, endX, destX0: endX + 8, destX1: endX + 30, wallX: endX + 44,
      events, props, zones, paint, rough: zonesRough, len: endX - 20,
    };
    route.h = (x) => {
      const f = (x - X0) / DX;
      const i = clamp(Math.floor(f), 0, hs.length - 2);
      const u = clamp(f - i, 0, 1);
      return hs[i] * (1 - u) + hs[i + 1] * u;
    };
    // street furniture
    for (let x = 24; x < endX + 4; x += 11 + R() * 9) {
      const r = R();
      props.push({ t: r < 0.5 ? 'tree' : r < 0.8 ? 'lamp' : r < 0.9 ? 'hydrant' : 'bin', x, v: R() });
    }
    props.sort((p, q) => p.x - q.x);
    const stops = events.filter((e) => e.t === 'light' || e.t === 'ducks').length;
    route.eta = Math.round(route.len / 6.3 + stops * 6 + zones.length * 4 + 12);
    return route;
  }

  /* ------------------------------------------------------------ world */
  function anchorList() {
    const a = [
      { x: -0.13, y: -0.2 }, { x: 0.08, y: 0.04 }, { x: 0.92, y: 0.04 }, { x: 1.8, y: 0.04 },
      { x: 2.6, y: 0.04 }, { x: 2.76, y: 1.12 }, { x: 3.9, y: 1.12 }, { x: 5.56, y: -0.14 },
    ];
    if (up('rack')) a[5] = { x: 2.75, y: 1.72 };
    return a;
  }

  function setupJob(idx, demo) {
    const job = OT.JOBS[idx];
    const world = new pl.World({ gravity: V(0, -G) });
    Object.assign(g, {
      world, job, jobIdx: idx, cargo: [], straps: [], parts: [], floats: [], queue: [],
      hold: null, strapFrom: null, sel: null, roll: 0, turn: 0, driveT: 0, fines: [], panX: null, panFrom: null,
      gasT: 0, brakeT: 0, revT: 0, speed: 0, stopT: 0, tick: 0, gateUp: true, said: null,
      shown: job.items.length, snapCam: true,
    });
    const route = (g.route = buildRoute(job.route, idx));
    const ground = (g.ground = world.createBody());
    ground.setUserData({ ground: true });
    const verts = route.hs.map((h, i) => V(route.X0 + i * route.DX, h));
    ground.createFixture({ shape: new pl.Chain(verts, false), friction: 0.95, filterCategoryBits: CAT.GROUND });
    ground.createFixture({ shape: new pl.Box(0.4, 12, V(-9.9, 12), 0), friction: 0.3, filterCategoryBits: CAT.GROUND });
    ground.createFixture({ shape: new pl.Box(0.4, 12, V(route.wallX, route.h(route.wallX) + 12), 0), friction: 0.3,
      filterCategoryBits: CAT.GROUND });
    buildTruck();
    g.anchors = anchorList();
    g.strapsLeft = job.straps + up('strap');
    g.breakT = up('hd') ? 7000 : 3500;
    world.on('post-solve', onImpulse);
    for (const k of job.items) g.queue.push({ k });
    for (const [k, line] of job.extras) g.queue.push({ k, line });
    g.nextIn = 0.5;
    if (demo) {
      g.queue = [];
      const put = (k, x, y, a) => { const it = spawnItem(k, x, y, a); it.state = 'aboard'; return it; };
      put('mattress', 1.25, 0.95);
      put('box_m', 0.5, 1.4); put('box_books', 1.2, 1.36); put('tv', 2.0, 1.5, 0.03);
      put('box_s', 0.55, 1.9); put('plant', 1.25, 2.15); put('lamp', 2.45, 2.0, 0.12);
      put('chair', -3.4, 0.5); put('box_m', -4.8, 0.3); put('box_s', -4.7, 0.8); put('fridge', -6.4, 0.9);
      for (let i = 0; i < 240; i++) world.step(STEP, 8, 3);
      addOverStrap(g.anchors[1], g.anchors[4]);
      g.strapsLeft = 1;
    } else {
      for (let i = 0; i < 90; i++) world.step(STEP, 8, 3);
    }
  }

  function buildTruck() {
    const world = g.world;
    const c = (g.truck = world.createBody({ type: 'dynamic', position: V(0, 0.8) }));
    c.setUserData({ truck: true });
    const fx = (pts, density, friction) =>
      c.createFixture({
        shape: new pl.Polygon(pts.map(([x, y]) => V(x, y))), density, friction, restitution: 0.02,
        filterCategoryBits: CAT.TRUCK, filterMaskBits: CAT.GROUND | CAT.CARGO,
      });
    g.fx = fx;
    fx([[-0.1, -0.3], [2.7, -0.3], [2.7, 0], [-0.1, 0]], 150, up('liner') ? 1.0 : 0.5);
    fx([[2.7, -0.3], [4.4, -0.3], [4.4, 0.45], [3.95, 1.1], [2.7, 1.1]], 190, 0.45);
    fx([[4.4, -0.3], [5.6, -0.3], [5.6, 0.2], [5.45, 0.45], [4.4, 0.45]], 340, 0.4);
    if (up('rack')) fx([[2.7, 1.1], [2.8, 1.1], [2.8, 1.7], [2.7, 1.7]], 60, 0.5);
    g.gateFx = null;
    setGate(true);
    const kS = up('susp') ? 78000 : 50000;
    const zeta = up('susp') ? 0.7 : 0.24;
    g.wheels = []; g.axles = [];
    for (const ax of [0.9, 4.6]) {
      const w = world.createBody({ type: 'dynamic', position: V(ax, WHEEL_R) });
      w.createFixture({
        shape: new pl.Circle(WHEEL_R), density: 30 / (Math.PI * WHEEL_R * WHEEL_R), friction: 1.5, restitution: 0.05,
        filterCategoryBits: CAT.WHEEL, filterMaskBits: CAT.GROUND,
      });
      w.setUserData({ wheel: true });
      const j = world.createJoint(new pl.WheelJoint({
        motorSpeed: 0, maxMotorTorque: 3000, enableMotor: true,
        // the engine sits over the front axle, so its springs are stiffer
        frequencyHz: Math.sqrt((ax > 2 ? kS * 1.7 : kS) / 30) / (2 * Math.PI), dampingRatio: zeta,
      }, c, w, w.getPosition(), V(0, 1)));
      g.wheels.push(w); g.axles.push(j);
    }
  }

  function setGate(upright) {
    const c = g.truck;
    if (g.gateFx) c.destroyFixture(g.gateFx);
    const hgt = up('gate') ? 0.9 : 0.45;
    g.gateUp = upright;
    g.gateH = hgt;
    g.gateFx = upright
      ? g.fx([[-0.1, 0], [0, 0], [0, hgt], [-0.1, hgt]], 80, 0.5)
      : g.fx([[-0.1 - hgt, -0.1], [-0.1, -0.1], [-0.1, 0], [-0.1 - hgt, 0]], 80, 0.5);
    // outline that straps can wrap over
    g.truckHull = [[-0.1, 0], [2.7, 0], [2.7, 1.1], [3.95, 1.1], [4.4, 0.45], [5.45, 0.45], [5.6, 0.2], [5.6, -0.3], [-0.1, -0.3]];
    if (upright) g.truckHull.push([-0.1, hgt], [0, hgt]); else g.truckHull.push([-0.1 - hgt, 0]);
    if (up('rack')) g.truckHull.push([2.7, 1.7], [2.8, 1.7]);
  }

  function spawnItem(kind, x, y, angle) {
    const def = OT.ITEMS[kind];
    const b = g.world.createBody({
      type: 'dynamic', position: V(x, y), angle: angle || 0, angularDamping: 0.5, linearDamping: 0.02,
    });
    const hy = def.h / 2, hull = [];
    for (const p of def.parts) {
      let shape;
      if (p.b) {
        const [cx, cy, w, h] = p.b;
        shape = new pl.Box(w / 2, h / 2, V(cx, cy - hy), 0);
        hull.push([cx - w / 2, cy - hy - h / 2], [cx + w / 2, cy - hy - h / 2], [cx + w / 2, cy - hy + h / 2],
          [cx - w / 2, cy - hy + h / 2]);
      } else if (p.c) {
        const [cx, cy, r] = p.c;
        shape = new pl.Circle(V(cx, cy - hy), r);
        for (let i = 0; i < 12; i++) hull.push([cx + Math.cos(i * Math.PI / 6) * r, cy - hy + Math.sin(i * Math.PI / 6) * r]);
      } else {
        shape = new pl.Polygon(p.p.map(([px, py]) => V(px, py - hy)));
        for (const [px, py] of p.p) hull.push([px, py - hy]);
      }
      b.createFixture({
        shape, density: 1, friction: def.fric || 0.55, restitution: def.rest || 0.04,
        filterCategoryBits: CAT.CARGO, filterMaskBits: CAT.GROUND | CAT.TRUCK | CAT.CARGO,
      });
    }
    const k = def.mass / b.getMass();
    for (let f = b.getFixtureList(); f; f = f.getNext()) f.setDensity(k);
    b.resetMassData();
    const it = {
      kind, def, body: b, hull, dmg: 0, state: 'curb', press: 0, stepJ: 0, stepRaw: 0, strapKg: 0,
      aboard: false, offT: 0, pend: 0, lastFloat: -9, seed: Math.random(), born: g.t, tied: 0, scrapeT: -9,
      label: def.labels ? def.labels[Math.floor(Math.random() * def.labels.length)] : '',
    };
    b.setUserData(it);
    g.cargo.push(it);
    return it;
  }

  function makeDebris(it) {
    for (let f = it.body.getFixtureList(); f; f = f.getNext())
      f.setFilterData({ groupIndex: 0, categoryBits: CAT.DEBRIS, maskBits: CAT.GROUND });
  }

  /* ------------------------------------------------------------ contacts and damage */
  function onImpulse(contact, impulse) {
    const A = contact.getFixtureA().getBody().getUserData();
    const B = contact.getFixtureB().getBody().getUserData();
    const n = contact.getManifold().pointCount;
    let j = 0;
    for (let i = 0; i < n; i++) j += impulse.normalImpulses[i];
    if (A && A.def) touch(A, B, j);
    if (B && B.def) touch(B, A, j);
  }
  function touch(it, other, j) {
    if (other && other.ground) it.scrapeT = g.t;
    if (j > it.stepRaw) it.stepRaw = j;
    let e = j;
    if (other && other.def && other.def.soft) e *= 0.35;
    if (it.def.soft) e *= 0.5;
    if (e > it.stepJ) it.stepJ = e;
  }

  function processDamage(dt) {
    const live = g.phase === 'drive' || g.phase === 'arrive';
    let loud = 0;
    for (const it of g.cargo) {
      const m = it.def.mass, J = it.stepJ, raw = it.stepRaw;
      it.stepJ = 0; it.stepRaw = 0;
      if (it.state === 'lost' || it.state === 'left') continue;
      const kg = raw / (G * dt) + it.strapKg;
      it.press += (kg - it.press) * Math.min(1, dt * 5);
      const over = it.press / (m + it.def.cap);
      it.crush = over > 2.4 && it.def.frag > 0;
      const allow = (m + it.def.cap) * G * dt * 1.5;
      const shock = (J - allow) / m;
      if (shock > loud) loud = shock;
      if (live && shock > (it.peak || 0)) it.peak = shock;
      if (!live || it.dmg >= 1 || g.t - it.born < 0.5) continue;
      let d = 0;
      if (shock > it.def.tough) d += (shock - it.def.tough) * it.def.frag;
      if (it.crush) d += dt * 0.08 * Math.min(4, over - 1.9);
      if (g.t - it.scrapeT < 0.05 && Math.abs(g.speed) > 2 && it.state === 'aboard') d += dt * it.def.frag;
      if (d > 0) hurt(it, d);
    }
    if (loud > 0.9 && g.phase !== 'title') OT.audio.thud(loud / 6);
  }

  function hurt(it, d) {
    const before = it.dmg;
    it.dmg = Math.min(1, it.dmg + d);
    it.pend += it.dmg - before;
    const p = it.body.getPosition();
    if (it.dmg >= 1 && before < 1) {
      floatText(p.x, p.y + it.def.h / 2 + 0.3, it.def.name + ' wrecked', '#ffd7cf');
      it.pend = 0;
      OT.audio.smash();
      burst(p.x, p.y, 14, 'shard');
    } else if (it.pend >= 0.05 && g.t - it.lastFloat > 0.7) {
      floatText(p.x, p.y + it.def.h / 2 + 0.3, it.def.name + ' −' + Math.round(it.pend * 100) + '%', '#fff1c9');
      it.pend = 0; it.lastFloat = g.t;
      burst(p.x, p.y, 4, 'shard');
    }
  }

  function computeAboard() {
    const truck = g.truck, q = [];
    for (const it of g.cargo) {
      it._g = false; it._on = false;
      if (it.state === 'lost' || it.state === 'left') continue;
      let onTruck = it.tied > 0;
      for (let ce = it.body.getContactList(); ce; ce = ce.next) {
        if (!ce.contact.isTouching()) continue;
        const ud = ce.other.getUserData();
        if (ud && ud.ground) it._g = true;
        if (ce.other === truck) onTruck = true;
      }
      if (onTruck && !it._g && !(g.hold && g.hold.it === it)) { it._on = true; q.push(it); }
    }
    while (q.length) {
      const a = q.pop();
      for (let ce = a.body.getContactList(); ce; ce = ce.next) {
        if (!ce.contact.isTouching()) continue;
        const ud = ce.other.getUserData();
        if (ud && ud.def && !ud._on && !ud._g && ud.state !== 'lost' && ud.state !== 'left' &&
            !(g.hold && g.hold.it === ud)) { ud._on = true; q.push(ud); }
      }
    }
    for (const it of g.cargo) it.aboard = it._on;
  }

  function lose(it) {
    it.state = 'lost';
    makeDebris(it);
    for (const s of g.straps.slice()) if (s.it === it) removeStrap(s, false);
    const p = it.body.getPosition();
    floatText(p.x, p.y + 1, 'Lost: ' + it.def.name, '#ffb3a6');
    OT.audio.bad();
    updateDriveHud(true);
  }

  /* ------------------------------------------------------------ straps */
  // An over-the-top strap is the taut band from hook A to hook B around everything above the line between them:
  // the convex hull of the load's corners, minus the edge that runs straight from A to B.
  function strapPath(s) {
    const truck = g.truck;
    const A = truck.getWorldPoint(V(s.a.x, s.a.y)), B = truck.getWorldPoint(V(s.b.x, s.b.y));
    let ux = B.x - A.x, uy = B.y - A.y;
    const D = Math.hypot(ux, uy);
    ux /= D; uy /= D;
    const nx = -uy, ny = ux;
    const REACH = 1.6;
    const pts = [];
    const consider = (body, hull, rigid) => {
      const p = body.getPosition(), a = body.getAngle(), c = Math.cos(a), sn = Math.sin(a);
      for (let i = 0; i < hull.length; i++) {
        const wx = p.x + hull[i][0] * c - hull[i][1] * sn, wy = p.y + hull[i][0] * sn + hull[i][1] * c;
        const ss = (wx - A.x) * ux + (wy - A.y) * uy;
        let tt = (wx - A.x) * nx + (wy - A.y) * ny;
        if (tt <= 0.015) continue;
        if (rigid) { if (ss < 0.03 || ss > D - 0.03) continue; }
        else {
          // corners that overhang a hook still count; they fade out with distance so nothing pops in or out
          const over = ss < 0 ? -ss : ss > D ? ss - D : 0;
          if (over >= REACH) continue;
          if (over > REACH - 0.6) tt *= (REACH - over) / 0.6;
        }
        pts.push({ s: ss, t: tt, x: wx, y: wy, body });
      }
    };
    consider(truck, g.truckHull, true);
    for (const it of g.cargo) {
      if (it.state === 'lost' || it.state === 'left') continue;
      const p = it.body.getPosition();
      if (Math.abs(p.x - A.x) + Math.abs(p.x - B.x) > D + 9) continue;
      consider(it.body, it.hull, false);
    }
    const pa = { s: 0, t: 0, x: A.x, y: A.y, body: truck }, pb = { s: D, t: 0, x: B.x, y: B.y, body: truck };
    pts.push(pa, pb);
    pts.sort((p, q) => p.s - q.s || p.t - q.t);
    const cross = (o, a, b) => (a.s - o.s) * (b.t - o.t) - (a.t - o.t) * (b.s - o.s);
    const lower = [], upper = [];
    for (const p of pts) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
      lower.push(p);
    }
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
      upper.push(p);
    }
    // counter-clockwise ring; A and B are its two lowest corners, so walking it backwards from A reaches B over the top
    const ring = lower.slice(0, -1).concat(upper.slice(0, -1));
    const n = ring.length, ia = ring.indexOf(pa);
    const path = [];
    for (let k = 0; k < n; k++) {
      const p = ring[((ia - k) % n + n) % n];
      path.push(p);
      if (p === pb) break;
    }
    if (ia < 0 || path[path.length - 1] !== pb) { path.length = 0; path.push(pa, pb); }
    let P = 0;
    for (let i = 1; i < path.length; i++) P += Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y);
    s.path = path; s.P = P;
    return P;
  }

  function strapForces(dt) {
    for (const it of g.cargo) it.strapKg = 0;
    const truck = g.truck;
    for (const s of g.straps.slice()) {
      if (s.type === 'tie') {
        if (s.L !== s.Lt) { s.L += clamp(s.Lt - s.L, -dt * 0.25, dt * 0.25); s.joint.setMaxLength(s.L); }
        // the joint has no reaction to report until the solver has seen it once
        if (s.live) { const f = s.joint.getReactionForce(1 / dt); s.T = Math.hypot(f.x, f.y); }
        const a = truck.getWorldPoint(V(s.a.x, s.a.y)), b = s.it.body.getWorldPoint(V(s.lp.x, s.lp.y));
        s.path = [{ x: a.x, y: a.y }, { x: b.x, y: b.y }];
        s.P = Math.hypot(a.x - b.x, a.y - b.y);
      } else {
        const prev = s.P;
        s.L += clamp(s.Lt - s.L, -dt * 0.25, dt * 0.25);
        const P = strapPath(s);
        const stretch = P - s.L;
        let T = 0;
        if (stretch > 0) T = 9000 * stretch + 260 * Math.max(0, (P - prev) / dt);
        T = clamp(T, 0, g.breakT * 1.25);
        s.T = T;
        if (T > 0) {
          const h = s.path, n = h.length;
          for (let i = 1; i < n - 1; i++) {
            const p = h[i], a = h[i - 1], b = h[i + 1];
            let d1x = a.x - p.x, d1y = a.y - p.y, d2x = b.x - p.x, d2y = b.y - p.y;
            const l1 = Math.hypot(d1x, d1y) || 1, l2 = Math.hypot(d2x, d2y) || 1;
            let fx = T * (d1x / l1 + d2x / l2), fy = T * (d1y / l1 + d2y / l2);
            const ud = p.body.getUserData();
            const fm = Math.hypot(fx, fy);
            const pt = V(p.x, p.y);
            if (ud && ud.def) {
              // light items cannot take the full pull in one step; whatever they do not take, the bed does,
              // so the strap never adds or removes momentum from truck plus load
              const cap = ud.def.mass * 140;
              if (fm > cap) {
                truck.applyForce(V(fx * (1 - cap / fm), fy * (1 - cap / fm)), pt, true);
                fx *= cap / fm; fy *= cap / fm;
              }
              ud.strapKg += Math.min(fm, cap) / G * 0.4;
            }
            p.body.applyForce(V(fx, fy), pt, true);
            if (p.body !== truck) {
              // webbing grips what it wraps: resist sliding along the strap
              let tx = b.x - a.x, ty = b.y - a.y;
              const tl = Math.hypot(tx, ty) || 1;
              tx /= tl; ty /= tl;
              const v1 = p.body.getLinearVelocityFromWorldPoint(pt), v2 = truck.getLinearVelocityFromWorldPoint(pt);
              const vt = (v1.x - v2.x) * tx + (v1.y - v2.y) * ty;
              const lim = 0.6 * Math.min(fm, ud && ud.def ? ud.def.mass * 140 : fm);
              const ff = clamp(-vt * Math.min(600, (ud && ud.def ? ud.def.mass : 10) * 50), -lim, lim);
              p.body.applyForce(V(tx * ff, ty * ff), pt, true);
              truck.applyForce(V(-tx * ff, -ty * ff), pt, true);
            }
          }
          const a0 = h[0], a1 = h[1], b0 = h[n - 1], b1 = h[n - 2];
          const la = Math.hypot(a1.x - a0.x, a1.y - a0.y) || 1, lb = Math.hypot(b1.x - b0.x, b1.y - b0.y) || 1;
          truck.applyForce(V(T * (a1.x - a0.x) / la, T * (a1.y - a0.y) / la), V(a0.x, a0.y), true);
          truck.applyForce(V(T * (b1.x - b0.x) / lb, T * (b1.y - b0.y) / lb), V(b0.x, b0.y), true);
        }
      }
      s.hot = s.T >= g.breakT ? s.hot + 1 : 0;
      if (s.hot > 18 && g.phase !== 'title') snapStrap(s);
    }
  }

  function addOverStrap(a, b) {
    if (a.x > b.x) { const t = a; a = b; b = t; }
    const s = { type: 'over', a, b, L: 0, T: 0, hot: 0, P: 0, path: [] };
    s.L = s.Lt = strapPath(s) * 0.997;
    g.straps.push(s);
    return s;
  }
  function addTie(a, it, wp) {
    const truck = g.truck;
    const lp = it.body.getLocalPoint(V(wp.x, wp.y));
    const aw = truck.getWorldPoint(V(a.x, a.y));
    const L = Math.max(0.15, Math.hypot(aw.x - wp.x, aw.y - wp.y));
    const joint = g.world.createJoint(new pl.RopeJoint({
      maxLength: L, localAnchorA: V(a.x, a.y), localAnchorB: lp, collideConnected: true,
    }, truck, it.body));
    const s = { type: 'tie', a, it, lp: { x: lp.x, y: lp.y }, joint, L, Lt: L, T: 0, hot: 0, P: L, path: [] };
    it.tied++;
    g.straps.push(s);
    return s;
  }
  function removeStrap(s, refund) {
    const i = g.straps.indexOf(s);
    if (i < 0) return;
    g.straps.splice(i, 1);
    if (s.type === 'tie') { g.world.destroyJoint(s.joint); s.it.tied--; }
    if (refund) g.strapsLeft++;
    if (g.sel === s) g.sel = null;
  }
  function snapStrap(s) {
    const mid = s.path[Math.floor(s.path.length / 2)] || s.path[0];
    removeStrap(s, false);
    OT.audio.snap();
    burst(mid.x, mid.y, 10, 'web');
    floatText(mid.x, mid.y + 0.5, 'Strap snapped!', '#ffcf9e');
    toast('A strap snapped. It held ' + Math.round(g.breakT / 10) + ' kg of pull, then it did not.');
    updateLoadHud();
  }
  function ratchet(s, dir) {
    s.Lt = Math.max(0.15, s.Lt - dir * 0.035);
    OT.audio.click();
    for (const it of g.cargo) it.body.setAwake(true);
  }

  /* ------------------------------------------------------------ effects */
  function burst(x, y, n, type) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = 1 + Math.random() * 3;
      g.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.5, life: 0.5 + Math.random() * 0.5, age: 0,
        type, r: 0.03 + Math.random() * 0.05, rot: Math.random() * 6 });
    }
    if (g.parts.length > 260) g.parts.splice(0, g.parts.length - 260);
  }
  function puff(x, y, vx, vy, r, type) {
    g.parts.push({ x, y, vx, vy, life: 0.7 + Math.random() * 0.5, age: 0, type: type || 'dust', r, rot: 0 });
  }
  function floatText(x, y, text, color) {
    g.floats.push({ x, y, text, color, age: 0 });
    if (g.floats.length > 8) g.floats.shift();
  }
  let toastTimer = 0;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 3800);
  }
  function say(line) {
    g.said = { line, until: g.t + 5 };
    const el = $('bubble');
    el.textContent = line;
    el.hidden = false;
  }

  /* ------------------------------------------------------------ loading phase */
  function findCurbSlot(def) {
    let best = null;
    for (let cx = -8.9 + def.w / 2; cx <= -1.1 - def.w / 2 + 0.001; cx += 0.3) {
      let top = 0;
      g.world.queryAABB(new pl.AABB(V(cx - def.w / 2 - 0.06, 0.03), V(cx + def.w / 2 + 0.06, 14)), (f) => {
        const ud = f.getBody().getUserData();
        if (ud && ud.def) top = Math.max(top, f.getAABB(0).upperBound.y);
        return true;
      });
      if (!best || top < best.top - 0.02) best = { cx, top };
    }
    return best || { cx: -5, top: 3 };
  }

  function bringNext() {
    if (!g.queue.length) return;
    const q = g.queue.shift();
    const def = OT.ITEMS[q.k];
    const slot = findCurbSlot(def);
    spawnItem(q.k, slot.cx, slot.top + def.h / 2 + 0.1);
    g.nextIn = g.cargo.length < 3 ? 0.45 : 7.5;
    OT.audio.pop();
    if (q.line) {
      say(q.line);
      g.shown++;
      toast('Not on the quote: ' + def.name.toLowerCase() + '.');
    } else if (g.cargo.length === 1) say('Morning! It is honestly not that much.');
    else if (Math.random() < 0.3) say(g.job.lines[Math.floor(Math.random() * g.job.lines.length)]);
    if (!g.queue.length) toast('That is everything. Strap it down, then hit the road.');
    updateLoadHud();
  }

  function cargoAt(p) {
    let found = null;
    const probe = (x, y) => {
      if (found) return;
      const pt = V(x, y);
      g.world.queryAABB(new pl.AABB(V(x - 0.01, y - 0.01), V(x + 0.01, y + 0.01)), (f) => {
        const ud = f.getBody().getUserData();
        if (ud && ud.def && ud.state !== 'lost' && ud.state !== 'left' && f.testPoint(pt)) { found = ud; return false; }
        return true;
      });
    };
    probe(p.x, p.y);
    for (let i = 0; i < 8 && !found; i++) probe(p.x + Math.cos(i * 0.785) * 0.11, p.y + Math.sin(i * 0.785) * 0.11);
    return found;
  }
  function anchorAt(p, r) {
    let best = null, bd = r || 0.24;
    for (const a of g.anchors) {
      const w = g.truck.getWorldPoint(V(a.x, a.y));
      const d = Math.hypot(w.x - p.x, w.y - p.y);
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  function strapAt(p) {
    for (const s of g.straps) {
      const h = s.path;
      for (let i = 1; i < h.length; i++) {
        const ax = h[i - 1].x, ay = h[i - 1].y, bx = h[i].x, by = h[i].y;
        const l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
        const u = clamp(((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / l2, 0, 1);
        if (Math.hypot(p.x - ax - u * (bx - ax), p.y - ay - u * (by - ay)) < 0.13) return s;
      }
    }
    return null;
  }

  function grab(it, p) {
    const m = it.def.mass;
    const joint = g.world.createJoint(new pl.MouseJoint({
      maxForce: m * G * (1.35 + 42 / (m + 8)), frequencyHz: 4.5, dampingRatio: 1, target: V(p.x, p.y),
    }, g.ground, it.body));
    it.body.setAwake(true);
    it.body.setBullet(true);
    g.hold = { it, joint, angle: it.body.getAngle() };
  }
  function drop() {
    if (!g.hold) return;
    g.world.destroyJoint(g.hold.joint);
    g.hold.it.body.setBullet(false);
    g.hold = null;
  }

  function finishStrap(p) {
    const from = g.strapFrom;
    g.strapFrom = null;
    const an = anchorAt(p, 0.34);
    let s = null;
    if (an && an !== from) s = addOverStrap(from, an);
    else if (!an) {
      const it = cargoAt(p);
      if (it) s = addTie(from, it, p);
    }
    if (s) {
      g.strapsLeft--;
      g.sel = s;
      OT.audio.click();
      setTimeout(() => OT.audio.click(), 70);
      updateLoadHud();
    }
  }

  /* ------------------------------------------------------------ driving phase */
  function motor(speed, torque) {
    for (const j of g.axles) { j.setMotorSpeed(speed); j.setMaxMotorTorque(torque); }
  }

  function driveControls(dt) {
    const sp = g.speed;
    const gas = g.keys.gas || g.pedal.gas, brake = g.keys.brake || g.pedal.brake;
    g.braking = false;
    if (g.phase !== 'drive') { motor(0, 3200); return; }
    if (gas && !brake) {
      g.gasT = Math.min(1, g.gasT + dt * 1.8);
      g.brakeT = 0; g.revT = 0;
      motor(-VMAX / WHEEL_R, 380 + 420 * g.gasT);
    } else if (brake) {
      g.gasT = 0;
      if (sp > 0.5) {
        g.brakeT = Math.min(1, g.brakeT + dt * 0.85);
        g.braking = true;
        motor(0, 380 + 2500 * g.brakeT * g.brakeT);
      } else {
        g.revT += dt;
        if (g.revT > 0.35) motor(3 / WHEEL_R, 800); else motor(0, 2400);
      }
    } else {
      g.gasT = 0; g.brakeT = 0; g.revT = 0;
      motor(0, 70);
    }
  }

  function suspension() {
    // bump stops: the wheel joint has no travel limit of its own
    for (let i = 0; i < 2; i++) {
      const j = g.axles[i], t = j.getJointTranslation();
      const lim = 0.17;
      if (Math.abs(t) > lim) {
        const f = (Math.abs(t) - lim) * 450000 * Math.sign(t);
        const axis = g.truck.getWorldVector(V(0, 1));
        const at = g.wheels[i].getPosition();
        g.truck.applyForce(V(axis.x * f, axis.y * f), at, true);
        g.wheels[i].applyForce(V(-axis.x * f, -axis.y * f), at, true);
        if (Math.abs(t) > lim + 0.03 && g.phase === 'drive' && g.t - (g.clunkT || 0) > 0.4) {
          g.clunkT = g.t;
          OT.audio.thud(0.5);
        }
      }
    }
  }

  function turnForces() {
    g.turn = 0;
    if (g.phase !== 'drive') return;
    const x = g.truck.getPosition().x + 2.7;
    for (const z of g.route.zones) {
      if (x > z.x0 && x < z.x1) {
        const env = Math.sin(Math.PI * (x - z.x0) / (z.x1 - z.x0));
        g.turn = Math.min(9, (g.speed * g.speed) / 15) * env * z.dir;
      }
    }
    if (Math.abs(g.turn) > 0.05) {
      const ax = g.truck.getWorldVector(V(1, 0));
      for (const it of g.cargo) {
        if (it.state !== 'aboard') continue;
        const f = it.def.mass * g.turn;
        it.body.applyForce(V(ax.x * f, ax.y * f), it.body.getWorldCenter(), true);
      }
    }
  }

  // Cobbles, steel plates and rails shake the whole bed. The faster you cross them, the harder they shake.
  function roadNoise(dt) {
    if (g.phase !== 'drive') return;
    const x = g.truck.getPosition().x + 2.7;
    let gain = 0;
    for (const z of g.route.rough) if (x > z.x0 - 2.5 && x < z.x1 + 2.5) gain = Math.max(gain, z.gain);
    g.rough = gain;
    if (!gain) return;
    g.noiseT = (g.noiseT || 0) - dt;
    if (g.noiseT <= 0) { g.noiseT = 0.04 + Math.random() * 0.04; g.noiseA = (Math.random() * 2 - 1) * Math.min(7.5, Math.abs(g.speed) * gain); }
    let m = g.truck.getMass();
    for (const it of g.cargo) if (it.state === 'aboard' && it.aboard) m += it.def.mass;
    const up2 = g.truck.getWorldVector(V(0, 1));
    const at = g.truck.getWorldPoint(V(1.6 + Math.sin(g.t * 31) * 1.4, 0));
    g.truck.applyForce(V(up2.x * m * g.noiseA, up2.y * m * g.noiseA), at, true);
  }

  function fine(amount, why, x) {
    g.fines.push({ amount, why });
    g.flash = 1;
    floatText(x, g.route.h(x) + 3.6, why + ' −$' + amount, '#ffb3a6');
    OT.audio.bad();
  }

  function stopEvents(dt) {
    const front = g.truck.getWorldPoint(V(5.6, 0)).x;
    for (const ev of g.route.events) {
      if (ev.t !== 'light' && ev.t !== 'ducks') continue;
      const d = ev.x - front;
      const duck = ev.t === 'ducks';
      if (ev.state === 'idle' && d > 0 && d < clamp(g.speed * (duck ? 2.3 : 2.7), 15, duck ? 34 : 42)) {
        if (ev.stop) {
          ev.state = 'warn'; ev.timer = duck ? 0.9 : 1.25;
          if (duck) OT.audio.quack();
        } else ev.state = 'pass';
      } else if (ev.state === 'warn') {
        ev.timer -= dt;
        if (ev.timer <= 0) { ev.state = 'stop'; ev.timer = duck ? 4.2 : 3.4; }
      } else if (ev.state === 'stop') {
        ev.timer -= dt;
        if (ev.timer <= 0) ev.state = 'done';
        else if (ev.prevD > 0 && d <= 0 && !ev.fined) {
          ev.fined = true;
          if (duck) { fine(30, 'Ducks scattered', ev.x); OT.audio.quack(); ev.scatter = g.t; }
          else fine(45, 'Ran the red', ev.x);
        }
      }
      ev.prevD = d;
    }
    // delivery
    const r = g.route;
    if (front > r.destX0 && front < r.destX1 + 6 && Math.abs(g.speed) < 0.3) {
      g.stopT += dt;
      if (g.stopT > 0.9) arrive();
    } else g.stopT = 0;
  }

  /* ------------------------------------------------------------ step */
  function step(dt) {
    g.t += dt;
    g.tick++;
    const truck = g.truck;
    const v = truck.getLinearVelocity(), fw = truck.getWorldVector(V(1, 0));
    g.speed = v.x * fw.x + v.y * fw.y;

    if (g.phase === 'load') {
      if (g.queue.length) { g.nextIn -= dt; if (g.nextIn <= 0) bringNext(); }
      if (g.hold) {
        const k = g.keys;
        if (k.rotL) g.hold.angle += dt * 2.4;
        if (k.rotR) g.hold.angle -= dt * 2.4;
        const b = g.hold.it.body;
        let da = g.hold.angle - b.getAngle();
        b.setAngularVelocity(clamp(da * 14, -9, 9));
        g.hold.joint.setTarget(V(g.mouse.x, g.mouse.y));
      }
    }
    driveControls(dt);
    suspension();
    strapForces(dt);
    turnForces();
    roadNoise(dt);
    g.world.step(dt, 8, 3);
    for (const s of g.straps) s.live = true;
    processDamage(dt);

    if (g.phase === 'drive') {
      g.driveT += dt;
      stopEvents(dt);
    } else if (g.phase === 'arrive') {
      g.arriveT -= dt;
      if (g.arriveT <= 0) { g.phase = 'done'; showInvoice(); }
    }
    if (g.tick % 24 === 0) {
      computeAboard();
      if (g.phase === 'drive' || g.phase === 'arrive') {
        for (const it of g.cargo) {
          if (it.state !== 'aboard') continue;
          it.offT = it.aboard ? 0 : it.offT + 24 * dt;
          if (it.offT > 1.3) lose(it);
        }
      }
    }
  }

  function arrive() {
    g.phase = 'arrive';
    g.arriveT = 1.4;
    OT.audio.engineOff();
    OT.audio.honk();
    $('driveUI').hidden = true;
  }

  /* ------------------------------------------------------------ frame loop */
  let last = 0, acc = 0, hudT = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts;
    if (g.world && !g.paused) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) { step(STEP); acc -= STEP; n++; }
      if (n === 5) acc = 0;
      ambient(dt);
    }
    camera(dt);
    OT.render(g);
    hudT -= dt;
    if (hudT <= 0) { hudT = 0.15; if (g.phase === 'load') updateLoadHud(); if (g.phase === 'drive') updateDriveHud(); }
    if (g.said) placeBubble();
    requestAnimationFrame(frame);
  }

  function ambient(dt) {
    for (const p of g.parts) {
      p.age += dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.type === 'dust' || p.type === 'smoke') { p.vx *= 0.96; p.vy += dt * 0.6; p.r += dt * 0.25; }
      else { p.vy -= 9 * dt; p.rot += dt * 9; }
    }
    g.parts = g.parts.filter((p) => p.age < p.life);
    for (const f of g.floats) { f.age += dt; f.y += dt * 0.7; }
    g.floats = g.floats.filter((f) => f.age < 2.2);
    g.flash = Math.max(0, g.flash - dt * 2.5);
    g.roll += (-g.turn * 0.0035 - g.roll) * Math.min(1, dt * 4);
    if (g.said && g.t > g.said.until) { g.said = null; $('bubble').hidden = true; }
    if (g.phase === 'drive') {
      const gas = g.keys.gas || g.pedal.gas;
      OT.audio.engine(g.speed, gas ? g.gasT : 0);
      const tp = g.truck.getWorldPoint(V(0.3, -0.42));
      if (gas && Math.random() < dt * 22) puff(tp.x - 0.3, tp.y, -1 - Math.random(), 0.3, 0.07, 'smoke');
      for (const w of g.wheels) {
        const slip = Math.abs(Math.abs(w.getAngularVelocity() * WHEEL_R) - Math.abs(g.speed));
        if ((slip > 2.5 || (g.braking && g.brakeT > 0.8 && g.speed > 4)) && Math.random() < dt * 30) {
          const p = w.getPosition();
          puff(p.x, p.y - WHEEL_R + 0.05, -g.speed * 0.2, 0.4, 0.1);
        }
      }
    }
  }

  function camera(dt) {
    const c = g.cam, W = g.W, H = g.H;
    let tx, ty, ts;
    if (g.phase === 'drive' || g.phase === 'arrive' || g.phase === 'done') {
      const p = g.truck.getPosition();
      ts = Math.max(Math.min(W / (19 + Math.max(0, g.speed) * 0.55), H / 8.2), Math.min(W / 12.5, H / 14));
      tx = p.x + 2.8 + (W / ts) * 0.2 + g.speed * 0.2;
      ty = p.y - 0.8 + ((H < 520 || W < 640 ? 0.2 : 0.29) * H) / ts;
    } else {
      // wide screens see the whole lot; narrow ones zoom in and pan along it
      ts = Math.max(Math.min(W / 16.2, H / 9.0), Math.min(W / 9.5, H / 11));
      const half = W / 2 / ts, lo = -9.8 + half, hi = 6.3 - half;
      if (lo >= hi) { tx = -1.9 + (g.phase === 'title' && W > 900 ? -0.4 : 0); g.canPan = false; }
      else {
        g.canPan = true;
        if (g.panX == null) g.panX = g.phase === 'title' ? hi : -1.2;
        if (g.hold && g.ptr) {
          const edge = g.ptr.x / W;
          if (edge < 0.14) g.panX -= dt * 5; else if (edge > 0.86) g.panX += dt * 5;
        }
        g.panX = clamp(g.panX, lo, hi);
        tx = g.panX;
      }
      // keep the kerb clear of the dock
      const dockTop = g.phase === 'load' && g.dockTop ? g.dockTop : H * 0.9;
      ty = (clamp(dockTop - 34, H * 0.5, H * 0.84) - H / 2) / ts;
    }
    const k = g.snapCam ? 1 : Math.min(1, dt * 3.2);
    g.snapCam = false;
    const kx = g.canPan && (g.phase === 'load') ? Math.min(1, dt * 14) : k;
    c.x += (tx - c.x) * Math.max(k, kx); c.y += (ty - c.y) * k; c.s += (ts - c.s) * Math.min(1, k * 0.8 + (k === 1 ? 1 : 0));
    if (g.ptr && (g.hold || g.strapFrom)) g.mouse = ptrWorld();
  }

  function toWorld(e) {
    const r = g.canvas.getBoundingClientRect();
    g.ptr = { x: e.clientX - r.left, y: e.clientY - r.top };
    return ptrWorld();
  }
  function ptrWorld() {
    return { x: g.cam.x + (g.ptr.x - g.W / 2) / g.cam.s, y: g.cam.y - (g.ptr.y - g.H / 2) / g.cam.s };
  }
  OT.toScreen = (x, y) => ({ x: g.W / 2 + (x - g.cam.x) * g.cam.s, y: g.H / 2 - (y - g.cam.y) * g.cam.s });

  /* ------------------------------------------------------------ HUD */
  function setHud(mode) {
    $('hud').hidden = mode === 'none';
    $('loadUI').hidden = mode !== 'load';
    $('driveUI').hidden = mode !== 'drive';
    $('bRedo').hidden = mode === 'none';
    $('jobName').textContent = g.job ? 'Job ' + (g.jobIdx + 1) + ' of ' + OT.JOBS.length + ' · ' + g.job.title : '';
    $('cash').textContent = money(g.save.cash);
  }

  function updateLoadHud() {
    if (g.phase !== 'load') return;
    g.dockTop = $('dockwrap').getBoundingClientRect().top;
    const alive = g.cargo.length;
    const aboard = g.cargo.filter((it) => it.aboard).length;
    const crushing = g.cargo.filter((it) => it.crush && it.aboard);
    $('mAboard').textContent = aboard;
    $('mTotal').textContent = g.shown;
    $('mCurb').textContent = alive - aboard;
    $('mInside').textContent = g.queue.length;
    $('mQuote').textContent = g.shown > g.job.items.length
      ? 'The quote said ' + g.job.items.length + ' items. It is now ' + g.shown + '.'
      : 'Quoted: ' + g.job.items.length + ' items.';
    $('mWarn').textContent = crushing.length ? 'Being crushed: ' + crushing.map((it) => it.def.name.toLowerCase()).join(', ') : '';
    const sc = $('strapCount');
    let html = '';
    for (let i = 0; i < g.strapsLeft; i++) html += '<i></i>';
    for (let i = 0; i < g.straps.length; i++) html += '<i class="used"></i>';
    sc.innerHTML = html;
    $('strapTxt').textContent = g.strapsLeft + ' strap' + (g.strapsLeft === 1 ? '' : 's') + ' left';
    $('bNext').disabled = !g.queue.length;
    $('bNext').textContent = g.queue.length ? 'Bring the next item (' + g.queue.length + ')' : 'Apartment is empty';
    $('bGo').disabled = g.queue.length > 0;
    $('bGate').textContent = 'Tailgate: ' + (g.gateUp ? 'up' : 'down');
    const sp = $('strapPanel');
    if (g.sel && g.straps.indexOf(g.sel) >= 0) {
      sp.hidden = false;
      const pct = clamp(g.sel.T / g.breakT, 0, 1);
      $('tensionFill').style.width = Math.round(pct * 100) + '%';
      $('tensionFill').className = pct > 0.75 ? 'hot' : pct > 0.4 ? 'warm' : '';
      $('tensionTxt').textContent = Math.round(g.sel.T / 10) + ' kg of pull · snaps at ' + Math.round(g.breakT / 10);
    } else sp.hidden = true;
    const hint = $('hint');
    if (g.strapFrom) hint.textContent = 'Now click another hook to throw the strap over the load, or click an item to tie it down. Esc cancels.';
    else if (g.hold) hint.textContent = 'Q / E or the mouse wheel turn it. R squares it up.';
    else hint.textContent = 'Drag furniture into the truck. Click an orange hook to start a strap.' + (g.canPan ? ' Drag the street to look around.' : '');
  }

  const NAMES = {
    pothole: 'POTHOLE', crater: 'CRATER', bump: 'SPEED BUMP', rail: 'RAILROAD', hill: 'HILL', cobble: 'COBBLES',
    work: 'ROAD WORK', dip: 'DIP', kerb: 'KERB DROP', light: 'SIGNAL', ducks: 'DUCK XING', turn: 'SHARP TURN · 15 MPH',
  };
  function updateDriveHud(force) {
    if (g.phase !== 'drive' && !force) return;
    const r = g.route;
    const front = g.truck.getWorldPoint(V(5.6, 0)).x;
    const total = r.destX0 + 4 - 5.6;
    const u = clamp((front - 5.6) / total, 0, 1);
    $('routeTruck').style.left = u * 100 + '%';
    $('routeFill').style.width = u * 100 + '%';
    $('speed').textContent = Math.round(Math.abs(g.speed) * 2.237);
    const left = g.eta - g.driveT;
    const m = Math.floor(Math.abs(left) / 60), s = Math.floor(Math.abs(left) % 60);
    $('clock').textContent = (left < 0 ? '+' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    $('clock').parentElement.classList.toggle('late', left < 0);
    $('clockLbl').textContent = left < 0 ? 'Late' : 'Due in';
    let ab = 0, lost = 0, cond = 0;
    for (const it of g.cargo) {
      if (it.state === 'aboard') { ab++; cond += 1 - it.dmg; } else if (it.state === 'lost') lost++;
    }
    $('load').textContent = ab + (lost ? ' · ' + lost + ' lost' : '');
    $('cond').textContent = ab ? Math.round((cond / ab) * 100) + '%' : '—';
    let next = null;
    for (const ev of r.events) if (ev.x > front + 1 && ev.x < front + 95) { next = ev; break; }
    const ns = $('nextSign');
    if (front > r.destX0 - 60) {
      ns.hidden = false; ns.className = 'nextsign dest';
      ns.innerHTML = front > r.destX0
        ? '<b>STOP HERE</b><span>Park in the driveway</span>'
        : '<b>' + g.job.dest.toUpperCase() + '</b><span>' + Math.max(0, Math.round(r.destX0 - front)) + ' m</span>';
    } else if (next) {
      ns.hidden = false;
      ns.className = 'nextsign' + (next.t === 'light' || next.t === 'ducks' ? ' stop' : '');
      ns.innerHTML = '<b>' + NAMES[next.t] + '</b><span>' + Math.round(next.x - front) + ' m</span>';
    } else ns.hidden = true;
  }

  function buildRouteBar() {
    const r = g.route, total = r.destX0 + 4 - 5.6;
    let html = '<div id="routeFill"></div>';
    for (const ev of r.events) {
      const stop = ev.t === 'light' || ev.t === 'ducks';
      html += '<i class="mk ' + (stop ? 'stop' : ev.t === 'turn' ? 'turn' : 'haz') + '" style="left:' +
        (clamp((ev.x - 5.6) / total, 0, 1) * 100).toFixed(2) + '%" title="' + NAMES[ev.t] + '"></i>';
    }
    html += '<i id="routeTruck"></i><i class="flag"></i>';
    $('routebar').innerHTML = html;
  }

  function placeBubble() {
    const p = OT.toScreen(-7.3, 2.45);
    const el = $('bubble');
    el.style.left = Math.max(8, p.x) + 'px';
    el.style.top = p.y + 'px';
  }

  /* ------------------------------------------------------------ paperwork */
  function sheet(cls, html) {
    const o = $('overlay'), s = $('sheet');
    s.className = 'sheet ' + cls;
    s.innerHTML = html;
    o.hidden = false;
    o.className = cls === 'title' ? 'titlemode' : '';
    s.scrollTop = 0;
    const b = s.querySelector('[data-auto]');
    if (b) b.focus({ preventScroll: true });
  }
  function closeSheet() { $('overlay').hidden = true; }

  function showTitle() {
    setupJob(Math.min(g.save.job, OT.JOBS.length - 1), true);
    g.phase = 'title';
    g.snapCam = true;
    setHud('none');
    const s = g.save;
    const cont = s.job > 0 || s.cash !== 0 || s.log.length;
    const done = s.job >= OT.JOBS.length;
    sheet('title',
      '<p class="eyebrow">Licensed · Bonded · Optimistic</p>' +
      '<h1>One Trip,<br><em>Guaranteed</em><sup>*</sup></h1>' +
      '<p class="lede">You own one pickup, a few ratchet straps and a promise you keep making. Stack the whole apartment, ' +
      'tie it down, and drive it across town. You get paid for what survives.</p>' +
      '<div class="row">' +
      (cont && !done ? '<button class="btn go" data-act="continue" data-auto>Continue · job ' + (s.job + 1) + ' of 5 · ' + money(s.cash) + '</button>' +
        '<button class="btn ghost" data-act="new">Start over</button>'
        : done ? '<button class="btn go" data-act="finale" data-auto>See how the week ended</button><button class="btn ghost" data-act="new">Start a new week</button>'
        : '<button class="btn go" data-act="new" data-auto>Start the week</button>') +
      '<button class="btn ghost" data-act="help">How to play</button></div>' +
      '<p class="fine">*Five jobs, about twenty minutes. Rent of ' + money(OT.RENT) + ' is due Friday.</p>');
  }

  function countItems(list) {
    const m = new Map();
    for (const k of list) m.set(k, (m.get(k) || 0) + 1);
    return [...m].map(([k, n]) => '<li><span>' + (n > 1 ? n + ' × ' : '') + OT.ITEMS[k].name + '</span><span>' +
      money(OT.ITEMS[k].fee * n) + '</span></li>').join('');
  }

  function showBrief() {
    const idx = g.save.job;
    setupJob(idx, false);
    g.phase = 'brief';
    setHud('none');
    const job = g.job, sky = OT.SKIES[job.sky];
    const straps = job.straps + up('strap');
    const m = Math.floor(g.route.eta / 60), s = g.route.eta % 60;
    sheet('order',
      '<header><div><p class="eyebrow">Work order</p><h2>' + job.title + '</h2></div>' +
      '<div class="no">No. <b>' + String(1041 + idx * 7).padStart(5, '0') + '</b><br>' + sky.name + '</div></header>' +
      '<dl><div><dt>Client</dt><dd>' + job.client + '</dd></div><div><dt>Deliver to</dt><dd>' + job.dest + ', ' +
      Math.round(g.route.len) + ' m away</dd></div>' +
      '<div><dt>Due</dt><dd>' + m + ':' + String(s).padStart(2, '0') + ' after you pull out</dd></div>' +
      '<div><dt>Toolbox</dt><dd>' + straps + ' ratchet straps</dd></div></dl>' +
      '<p class="quote">' + job.quote + '</p>' +
      '<h3>Quoted items <span>fee if it arrives intact</span></h3><ul class="items">' + countItems(job.items) + '</ul>' +
      '<ul class="items tot"><li><span>Call-out fee</span><span>' + money(job.callout) + '</span></li></ul>' +
      '<p class="fine">Pay scales with condition. Wrecked or lost items cost you half their fee. Items left on the curb cost $25 each. ' +
      'Deliver every item and the client adds 20%.</p>' +
      '<div class="row"><button class="btn go" data-act="load" data-auto>Start loading</button>' +
      (idx > 0 ? '<button class="btn ghost" data-act="shop">Parts counter</button>' : '') + '</div>');
  }

  function startLoad() {
    closeSheet();
    g.phase = 'load';
    setHud('load');
    $('pedals').hidden = true;
    updateLoadHud();
    OT.audio.init();
  }

  function leftBehind() {
    computeAboard();
    return g.cargo.filter((it) => !it.aboard);
  }

  function tryGo() {
    if (g.queue.length) return;
    drop();
    const left = leftBehind();
    if (!left.length) return startDrive();
    const names = left.slice(0, 6).map((it) => it.def.name.toLowerCase()).join(', ') + (left.length > 6 ? '…' : '');
    g.paused = true;
    sheet('note',
      '<h2>' + left.length + ' item' + (left.length > 1 ? 's are' : ' is') + ' not on the truck</h2>' +
      '<p>Still on the curb: ' + names + '.</p><p>Leave ' + (left.length > 1 ? 'them' : 'it') +
      ' and the one-trip guarantee is void: $25 off per item, no fee for ' + (left.length > 1 ? 'them' : 'it') +
      ', no 20% bonus.</p>' +
      '<div class="row"><button class="btn go" data-act="resume" data-auto>Keep loading</button>' +
      '<button class="btn ghost" data-act="drive">Leave without ' + (left.length > 1 ? 'them' : 'it') + '</button></div>');
  }

  function startDrive() {
    closeSheet();
    g.paused = false;
    drop();
    g.strapFrom = null; g.sel = null;
    computeAboard();
    for (const it of g.cargo) {
      if (it.aboard) it.state = 'aboard';
      else {
        it.state = 'left';
        makeDebris(it);
        for (const s of g.straps.slice()) if (s.it === it) removeStrap(s, false);
      }
      it.offT = 0;
    }
    g.eta = g.route.eta;
    g.phase = 'drive';
    g.said = null; $('bubble').hidden = true;
    setHud('drive');
    $('pedals').hidden = false;
    buildRouteBar();
    updateDriveHud();
    OT.audio.honk();
  }

  function condWord(d) { return d < 0.2 ? 'Scuffed' : d < 0.45 ? 'Dented' : d < 0.7 ? 'Cracked' : 'Barely standing'; }

  function showInvoice() {
    const job = g.job;
    const rows = [];
    let fees = 0, all = true, got = 0;
    for (const it of g.cargo) {
      const fee = it.def.fee;
      fees += fee;
      let status, amt, cls = '';
      if (it.state === 'left') { status = 'Left on the curb'; amt = -25; all = false; cls = 'bad'; }
      else if (it.state === 'lost') { status = 'Fell off on the way'; amt = -Math.round(fee * 0.5); all = false; cls = 'bad'; }
      else if (it.dmg >= 0.85) { status = 'Wrecked'; amt = -Math.round(fee * 0.5); cls = 'bad'; }
      else if (it.dmg < 0.05) { status = 'Intact'; amt = fee; }
      else { status = condWord(it.dmg) + ', ' + Math.round((1 - it.dmg) * 100) + '%'; amt = Math.round(fee * (1 - it.dmg)); cls = 'meh'; }
      got += amt;
      rows.push({ name: it.def.name, status, amt, cls });
    }
    const late = g.driveT - g.eta;
    const extras = [{ name: 'Call-out fee', amt: job.callout }];
    if (late <= 0) extras.push({ name: 'On time, ' + Math.round(-late) + ' s to spare', amt: 40 });
    else extras.push({ name: 'Late by ' + Math.round(late) + ' s', amt: -Math.min(90, Math.round(late * 3)), cls: 'bad' });
    for (const f of g.fines) extras.push({ name: f.why, amt: -f.amount, cls: 'bad' });
    if (all) extras.push({ name: 'One trip, every item delivered (+20%)', amt: Math.round(fees * 0.2) });
    const total = got + extras.reduce((a, e) => a + e.amt, 0);
    g.result = { total, all };
    const line = (r) => '<li class="' + (r.cls || '') + '"><span>' + r.name + '</span>' +
      (r.status ? '<i>' + r.status + '</i>' : '') + '<b>' + money(r.amt) + '</b></li>';
    setHud('none');
    sheet('invoice',
      '<header><div><p class="eyebrow">Invoice · ' + job.dest + '</p><h2>' + job.title + '</h2></div>' +
      '<div class="stamp ' + (all ? 'ok' : 'void') + '">' + (all ? 'One trip ✓' : 'Guarantee void') + '</div></header>' +
      '<ul class="lines">' + rows.map(line).join('') + '</ul>' +
      '<ul class="lines extra">' + extras.map(line).join('') + '</ul>' +
      '<div class="total"><span>Paycheck</span><b>' + money(total) + '</b></div>' +
      '<div class="row"><button class="btn go" data-act="collect" data-auto>Collect ' + money(total) + '</button>' +
      '<button class="btn ghost" data-act="redo">Redo this job</button></div>');
    OT.audio.stamp();
    setTimeout(() => OT.audio.cash(), 350);
  }

  function collect() {
    const s = g.save;
    s.cash += g.result.total;
    s.log.push({ job: g.jobIdx, pay: g.result.total, all: g.result.all });
    s.job = g.jobIdx + 1;
    persist();
    if (s.job >= OT.JOBS.length) showFinale(); else showShop();
  }

  function showShop() {
    const s = g.save;
    const rows = OT.UPGRADES.map((u) => {
      const n = up(u.id), full = n >= u.max, poor = s.cash < u.cost;
      return '<li><div><b>' + u.name + '</b>' + (u.max > 1 ? ' <i>' + n + ' of ' + u.max + '</i>' : '') + '<p>' + u.desc + '</p></div>' +
        '<button class="btn small" data-buy="' + u.id + '"' + (full || poor ? ' disabled' : '') + '>' +
        (full ? 'Fitted' : money(u.cost)) + '</button></li>';
    }).join('');
    g.phase = 'shop';
    setHud('none');
    sheet('shop',
      '<header><div><p class="eyebrow">Gus’s Truck Parts · cash only</p><h2>Parts counter</h2></div>' +
      '<div class="no">In your pocket<br><b>' + money(s.cash) + '</b></div></header>' +
      '<ul class="parts">' + rows + '</ul>' +
      '<p class="fine">Rent of ' + money(OT.RENT) + ' is due after job 5. Whatever you spend here comes out of it.</p>' +
      '<div class="row"><button class="btn go" data-act="brief" data-auto>Next job</button></div>');
  }

  function buy(id) {
    const u = OT.UPGRADES.find((x) => x.id === id), s = g.save;
    if (!u || up(id) >= u.max || s.cash < u.cost) return;
    s.cash -= u.cost;
    s.ups[id] = up(id) + 1;
    persist();
    OT.audio.cash();
    showShop();
  }

  function showFinale() {
    const s = g.save;
    g.phase = 'finale';
    setHud('none');
    const after = s.cash - OT.RENT;
    const trips = s.log.filter((l) => l.all).length;
    let verdict, text;
    if (after < 0) {
      verdict = 'Short by ' + money(-after);
      text = 'The landlord accepts what you have and a promise for the rest. You know a guy with a truck who can move you out in one trip.';
    } else if (after < 800) {
      verdict = 'Rent paid';
      text = 'Rent is paid with ' + money(after) + ' left over. The truck smells like someone else’s couch, and the phone is already ringing.';
    } else {
      verdict = 'Rent paid, and then some';
      text = money(after) + ' clear after rent. Enough for a second truck. You paint the same promise on its door.';
    }
    const rows = s.log.map((l) => '<li class="' + (l.pay < 0 ? 'bad' : '') + '"><span>' + OT.JOBS[l.job].title + '</span><i>' +
      (l.all ? 'One trip ✓' : 'Guarantee void') + '</i><b>' + money(l.pay) + '</b></li>').join('');
    sheet('invoice finale',
      '<header><div><p class="eyebrow">Friday · the week in full</p><h2>' + verdict + '</h2></div>' +
      '<div class="stamp ' + (after >= 0 ? 'ok' : 'void') + '">' + trips + ' of 5 in one trip</div></header>' +
      '<p class="quote">' + text + '</p><ul class="lines">' + rows + '</ul>' +
      '<ul class="lines extra"><li><span>Cash on hand</span><b>' + money(s.cash) + '</b></li><li class="bad"><span>Rent</span><b>' +
      money(-OT.RENT) + '</b></li></ul>' +
      '<div class="total"><span>After rent</span><b>' + money(after) + '</b></div>' +
      '<div class="row"><button class="btn go" data-act="new" data-auto>Start a new week</button></div>');
    OT.audio.stamp();
  }

  function showHelp() {
    g.helpBack = { html: $('sheet').innerHTML, cls: $('sheet').className, hidden: $('overlay').hidden, ocls: $('overlay').className };
    g.paused = true;
    sheet('note help',
      '<h2>How it works</h2>' +
      '<h3>Loading</h3><ul><li>Drag furniture with the mouse or a finger. <kbd>Q</kbd> <kbd>E</kbd> or the wheel turn what you hold, <kbd>R</kbd> squares it up.</li>' +
      '<li>Click an orange hook, then a second hook: the strap goes over everything between them. Click a hook, then an item, to tie that item down.</li>' +
      '<li>Click a strap to tighten, loosen or remove it. Tight straps hold more, and crush what is under them.</li>' +
      '<li>Nothing breaks while you load. Soft things (mattress, couch, rug) cushion what touches them.</li></ul>' +
      '<h3>Driving</h3><ul><li><kbd>→</kbd> or <kbd>D</kbd> is gas. <kbd>←</kbd> or <kbd>A</kbd> brakes: tap for gentle, hold for hard, hold at a standstill to reverse.</li>' +
      '<li>Sharp turns throw the load along the bed. The harder you take them, the harder it goes.</li>' +
      '<li>Red lights and ducks mean stop. Park in the driveway at the far end to get paid.</li></ul>' +
      '<div class="row"><button class="btn go" data-act="closehelp" data-auto>Got it</button></div>');
  }
  function closeHelp() {
    const b = g.helpBack;
    g.paused = false;
    if (!b) return closeSheet();
    $('sheet').innerHTML = b.html; $('sheet').className = b.cls; $('overlay').hidden = b.hidden; $('overlay').className = b.ocls;
    g.helpBack = null;
  }

  /* ------------------------------------------------------------ input */
  function act(a) {
    OT.audio.init();
    if (a === 'new') { g.save = newSave(); persist(); showBrief(); }
    else if (a === 'continue' || a === 'brief') showBrief();
    else if (a === 'load') startLoad();
    else if (a === 'drive') startDrive();
    else if (a === 'resume') { g.paused = false; closeSheet(); }
    else if (a === 'collect') collect();
    else if (a === 'redo') showBrief();
    else if (a === 'shop') showShop();
    else if (a === 'finale') showFinale();
    else if (a === 'help') showHelp();
    else if (a === 'closehelp') closeHelp();
  }

  function bind() {
    const cv = g.canvas;
    $('overlay').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.act) act(b.dataset.act);
      else if (b.dataset.buy) buy(b.dataset.buy);
    });
    cv.addEventListener('pointerdown', (e) => {
      if (g.phase !== 'load' || g.paused) return;
      OT.audio.init();
      const p = toWorld(e);
      g.mouse = p;
      g.downAt = p;
      if (g.strapFrom) { finishStrap(p); return; }
      const an = anchorAt(p);
      if (an) {
        if (g.strapsLeft > 0) { g.strapFrom = an; g.sel = null; OT.audio.click(); }
        else toast('No straps left in the toolbox. Remove one to move it.');
        updateLoadHud();
        return;
      }
      const s = strapAt(p);
      if (s) { g.sel = s; updateLoadHud(); return; }
      g.sel = null;
      const it = cargoAt(p);
      if (it) grab(it, p);
      else if (g.canPan) g.panFrom = { px: g.ptr.x, cam: g.panX };
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      updateLoadHud();
    });
    cv.addEventListener('pointermove', (e) => {
      g.mouse = toWorld(e);
      if (g.panFrom && g.phase === 'load') g.panX = g.panFrom.cam - (g.ptr.x - g.panFrom.px) / g.cam.s;
    });
    const upFn = (e) => {
      g.panFrom = null;
      if (g.hold) { drop(); updateLoadHud(); }
      if (g.strapFrom && g.downAt) {
        const p = toWorld(e);
        if (Math.hypot(p.x - g.downAt.x, p.y - g.downAt.y) > 0.5) finishStrap(p);
      }
    };
    cv.addEventListener('pointerup', upFn);
    cv.addEventListener('pointercancel', upFn);
    cv.addEventListener('wheel', (e) => {
      if (g.hold) { g.hold.angle += (e.deltaY > 0 ? -1 : 1) * Math.PI / 12; e.preventDefault(); }
    }, { passive: false });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());

    const keymap = { ArrowRight: 'gas', KeyD: 'gas', ArrowUp: 'gas', KeyW: 'gas', ArrowLeft: 'brake', KeyA: 'brake',
      ArrowDown: 'brake', KeyS: 'brake', Space: 'brake', KeyQ: 'rotL', KeyE: 'rotR' };
    addEventListener('keydown', (e) => {
      if (e.target.closest && e.target.closest('button') && (e.code === 'Space' || e.code === 'Enter')) return;
      const k = keymap[e.code];
      if (k) { g.keys[k] = true; if (g.phase === 'drive' || g.phase === 'load') e.preventDefault(); }
      if (e.repeat) return;
      if (e.code === 'Escape') { g.strapFrom = null; g.sel = null; updateLoadHud(); }
      if (g.phase !== 'load') return;
      if (e.code === 'KeyR' && g.hold) g.hold.angle = Math.round(g.hold.angle / (Math.PI / 2)) * (Math.PI / 2);
      if (g.sel) {
        if (e.code === 'KeyT') ratchet(g.sel, 1);
        if (e.code === 'KeyL') ratchet(g.sel, -1);
        if (e.code === 'KeyX' || e.code === 'Delete' || e.code === 'Backspace') { removeStrap(g.sel, true); OT.audio.click(); }
        updateLoadHud();
      }
    });
    addEventListener('keyup', (e) => { const k = keymap[e.code]; if (k) g.keys[k] = false; });
    addEventListener('blur', () => { g.keys = {}; g.pedal.gas = g.pedal.brake = false; });

    const holdBtn = (id, on, off) => {
      const b = $(id);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); on(); try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, off);
    };
    holdBtn('pedalGas', () => { g.pedal.gas = true; }, () => { g.pedal.gas = false; });
    holdBtn('pedalBrake', () => { g.pedal.brake = true; }, () => { g.pedal.brake = false; });
    holdBtn('bRotL', () => { g.keys.rotL = true; }, () => { g.keys.rotL = false; });
    holdBtn('bRotR', () => { g.keys.rotR = true; }, () => { g.keys.rotR = false; });

    $('bNext').addEventListener('click', () => { if (g.phase === 'load' && g.queue.length) { g.nextIn = 0; } });
    $('bGo').addEventListener('click', tryGo);
    $('bGate').addEventListener('click', () => {
      if (g.phase !== 'load') return;
      setGate(!g.gateUp);
      for (const it of g.cargo) it.body.setAwake(true);
      OT.audio.thud(0.4);
      updateLoadHud();
    });
    $('bTight').addEventListener('click', () => { if (g.sel) { ratchet(g.sel, 1); updateLoadHud(); } });
    $('bLoose').addEventListener('click', () => { if (g.sel) { ratchet(g.sel, -1); updateLoadHud(); } });
    $('bRemove').addEventListener('click', () => { if (g.sel) { removeStrap(g.sel, true); OT.audio.click(); updateLoadHud(); } });
    $('bHelp').addEventListener('click', () => { OT.audio.init(); if (g.helpBack) closeHelp(); else showHelp(); });
    $('bMute').addEventListener('click', () => {
      OT.audio.init();
      OT.audio.setMuted(!OT.audio.muted);
      $('bMute').textContent = OT.audio.muted ? 'Sound: off' : 'Sound: on';
      $('bMute').setAttribute('aria-pressed', OT.audio.muted ? 'false' : 'true');
    });
    $('bRedo').addEventListener('click', () => { OT.audio.engineOff(); showBrief(); });
    addEventListener('resize', resize);
  }

  function resize() {
    const cv = g.canvas;
    g.dpr = Math.min(2, window.devicePixelRatio || 1);
    g.W = cv.clientWidth; g.H = cv.clientHeight;
    cv.width = Math.round(g.W * g.dpr); cv.height = Math.round(g.H * g.dpr);
    g.snapCam = true;
  }

  /* ------------------------------------------------------------ boot */
  function start(data) {
    g.canvas = $('c');
    g.ctx = g.canvas.getContext('2d');
    g.save = (data && data.v === 1 ? data : null) || readSave() || newSave();
    if (!g.save.ups) g.save.ups = {};
    if (!g.save.log) g.save.log = [];
    resize();
    bind();
    showTitle();
    requestAnimationFrame(frame);
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => g.save);
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data ? hot.data : {});

  // test hooks
  OT.api = { step, act, setupJob, spawnItem, addOverStrap, addTie, startDrive, startLoad, bringNext, computeAboard, ratchet, removeStrap, grab, drop, toast };
})();
