require('../src/rapier.iife.js'); const fs = require('fs'), vm = require('vm');
const base = fs.readFileSync(__dirname+'/../index.html','utf8').split('\n').find(l=>l.startsWith('var CANNON=')); vm.runInThisContext(base.replace(/^var CANNON=/, 'globalThis.CANNON='));
globalThis.C = CANNON; globalThis.SOFT = { sofa: 1 };
vm.runInThisContext(fs.readFileSync(__dirname+'/../src/phys.js', 'utf8') + ';globalThis.BedWorld=BedWorld;globalThis.BedBody=BedBody;');
(async () => {
  await RAPIER.init();
  const walls = [[0, .88, 1.46, 2.18, .3, 2.9, 'floor'], [-1.05, 1.21, 1.46, .1, .5, 2.86], [1.05, 1.21, 1.46, .1, .5, 2.86], [0, 1.21, 2.85, 2, .5, .1], [0, 1.19, .07, 2, .46, .1]];
  const mk = (w, m, h, x, z, o = {}) => { const b = new BedBody({ mass: m, half: h, boxes: o.boxes || [[0, 0, 0, ...h]], com: o.com, friction: o.f || .5 }); const y = w.rest(b, x, z, b.quaternion); b.position.set(x, y, z); w.addBody(b); return b; };
  const run = (w, s) => { for (let i = 0; i < s * 90; i++) w.step(1 / 90); };
  let w = new BedWorld(walls, .5); const a = mk(w, 43, [.58, .42, .32], 0, .6), b = mk(w, 13, [.62, .13, .4], 0, .6), c = mk(w, 131, [.345, .4, .32], 0, .6); run(w, 3);
  console.log('stack y', [a, b, c].map(q => q.position.y.toFixed(3)).join(' '), 'expect 1.450 2.000 2.530', 'sleep', c.sleepState);
  // Incline test: a box on mu=.5 (avg .5) must hold at .45 g and slide at .55 g
  for (const g of [.45, .55]) { w = new BedWorld(walls, .5); const d = mk(w, 40, [.3, .2, .3], 0, .6); run(w, 1); const z0 = d.position.z; w.gravity.set(0, -9.81, 9.81 * g); run(w, .8); console.log(`push ${g} g: moved ${(d.position.z - z0).toFixed(3)} m (free slide would be ${(.5 * 9.81 * (g - .5) * .64).toFixed(3)})`); }
  // Tip test: 0.4 x 1.6 box tips above b/h = .25 g if friction holds
  for (const g of [.22, .3]) { w = new BedWorld(walls, 1.2); const d = mk(w, 40, [.4, .8, .2], 0, 1.4, { f: 1.2 }); run(w, 1); w.gravity.set(0, -9.81, 9.81 * g); run(w, 1.5); console.log(`tall box ${g} g: up.y ${d.quaternion.vmult(new C.Vec3(0, 1, 0)).y.toFixed(2)}`); }
  // Drop test: 0.3 m drop -> 2.43 m/s
  w = new BedWorld(walls, .5); const d = mk(w, 20, [.3, .3, .3], 0, 1.4); run(w, 1); d.peak = 0; d.position.y += .3; run(w, 1); console.log('0.3 m drop, measured knock', d.peak.toFixed(2), 'm/s (expect ~2.43)');
  // Rotating bed: at omega about y, box at r slides out when w²r > mu g
  w = new BedWorld(walls, .5); w.moving = true; w.omega.set(0, 1.5, 0); const e = mk(w, 20, [.2, .2, .2], 0, 2); run(w, 1); console.log('spin 1.5 rad/s at z=2 (0.46 g < 0.5): z', e.position.z.toFixed(3)); w.omega.set(0, 1.8, 0); run(w, .6); console.log('spin 1.8 (0.66 g): z', e.position.z.toFixed(3));
  const t = performance.now(); w = new BedWorld(walls, .5); for (let i = 0; i < 14; i++) mk(w, 30, [.25, .2, .25], -.6 + (i % 3) * .6, .4 + (Math.floor(i / 3) % 4) * .6); w.moving = true; run(w, 5); console.log('14 bodies, ms per 1/90 step', ((performance.now() - t) / 450).toFixed(3));
})();
