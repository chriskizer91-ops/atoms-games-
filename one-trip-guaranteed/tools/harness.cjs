// Shared test helpers (Playwright). Boots the game, loads items by script and
// drives the route with a simple autopilot, stepping the simulation directly
// so a whole job runs in a few seconds. Needs tools/serve.mjs running.
const { chromium } = require('playwright');
exports.boot = async function (opts = {}) {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage({ viewport: opts.viewport || { width: 1280, height: 760 } });
  const errs = [];
  pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('pageerror', e => errs.push('PAGEERR: ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 6).join('\n')));
  await pg.goto(opts.url || 'http://localhost:8765/index.html');
  await pg.waitForFunction(() => window.__otg && window.__otg.state === 'title', null, { timeout: 60000 });
  await pg.evaluate((o) => {
    const g = window.__otg;
    if (o.up) Object.assign(g.save.up, o.up);
    g.setupJob(o.job || 0); g.showBrief(); g.startLoad();
    // helpers
    window.T = {
      sim(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) g.update(1 / 60); },
      place(idx, x, z, rots = []) {
        const it = typeof idx === 'number' ? g.cargo.items[idx] : g.cargo.items.find(i => i.key === idx && !i.onTruck && !i._placed);
        if (!it) return 'no item ' + idx;
        it._placed = true;
        g.load.pickUp(it); for (const r of rots) g.load.rotate(r);
        it.cx = x; it.cz = z; g.load.settleGhost(); g.load.drop();
        T.sim(0.5);
        return it.key + ' y=' + it.body.translation().y.toFixed(2);
      },
      // Greedy packer: stands in for an average player. For each item, try a
      // few orientations over a grid and take the spot whose top ends up lowest.
      autopack(keys, opts = {}) {
        const c = g.cargo, V3 = g.truck.root.position.constructor, out = [];
        const xmin = c.cfg.tailgateDown ? -1.7 : -1.2;
        const ROTS = [[], ['yawL'], ['tip'], ['roll'], ['tip', 'yawL'], ['roll', 'yawL']];
        for (const key of keys) {
          const it = c.items.find(i => i.key === key && !i._placed);
          if (!it) { out.push('missing ' + key); continue; }
          it._placed = true;
          let cands = [];
          for (const rots of ROTS) {
            g.load.pickUp(it);
            for (const r of rots) g.load.rotate(r);
            const q = it.gq.clone();
            // rotated half extents
            const h = it.layout.half, ax = [new V3(h[0], 0, 0), new V3(0, h[1], 0), new V3(0, 0, h[2])].map(v => v.applyQuaternion(q));
            const hx = Math.abs(ax[0].x) + Math.abs(ax[1].x) + Math.abs(ax[2].x), hy = Math.abs(ax[0].y) + Math.abs(ax[1].y) + Math.abs(ax[2].y), hz = Math.abs(ax[0].z) + Math.abs(ax[1].z) + Math.abs(ax[2].z);
            for (let x = xmin; x <= 1.21; x += 0.1) for (let z = -0.8; z <= 0.81; z += 0.1) {
              const y = c.restHeight(it, x, z, q);
              if (y == null) continue;
              const out2 = Math.max(0, Math.abs(z) + hz - 0.86) + Math.max(0, x + hx - 1.26) + Math.max(0, xmin - 0.05 - (x - hx));
              cands.push({ score: y + hy + out2 * 3 - x * 0.03, x, z, y, rots });
            }
            g.load.drop(true);
          }
          cands.sort((a, b) => a.score - b.score);
          let done = false;
          for (const cand of cands.slice(0, 4)) {
            g.load.pickUp(it); for (const r of cand.rots) g.load.rotate(r);
            it.cx = cand.x; it.cz = cand.z; g.load.settleGhost(); g.load.drop();
            T.sim(0.8); c.frame();
            const t = it.body.translation();
            if (it.onTruck && Math.hypot(t.x - it.gx, t.z - it.gz) < 0.25) { out.push(`${key}@${t.x.toFixed(1)},${t.y.toFixed(2)},${t.z.toFixed(1)}[${cand.rots.join('+')}]`); done = true; break; }
          }
          if (!done) out.push(key + ' FAILED');
        }
        T.sim(1.5); c.frame();
        let top = 0; for (const i of c.items) if (i.onTruck) top = Math.max(top, i.body.translation().y + i.layout.half[1] * 0);
        return out.join(' ') + ` | onTruck ${c.items.filter(i => i.onTruck).length}/${c.items.length} topCentre ${top.toFixed(2)} mass ${c.mass.toFixed(0)}`;
      },
      autostrap(n) {
        const pairs = window.STRAPS || [[1, 5], [8, 11], [2, 6], [3, 7], [0, 4], [9, 5], [10, 1]];
        for (let i = 0; i < n && i < pairs.length; i++) { const st = g.cargo.addStrap(pairs[i][0], pairs[i][1]); if (window.CLICKS) g.cargo.ratchet(st, window.CLICKS); }
        T.sim(4);
        return g.cargo.straps.map(s => `T${s.T.toFixed(0)}c${s.contacts}`).join(' ');
      },
      status() { return g.cargo.items.map(i => { const t = i.body.translation(); return `${i.key}[${t.x.toFixed(2)},${t.y.toFixed(2)},${t.z.toFixed(2)}]${i.onTruck ? '' : '(off)'} hp${i.hp.toFixed(2)}`; }).join('\n'); },
      // autopilot: returns after arrival or timeout; style: {vmax, corner (lat accel), bumpV}
      ap(style) {
        const d = g.drive, r = g.route;
        const nose = d.s + 4.1; let vt = style.vmax;
        for (let a = 0; a < 40; a += 2) { const k = Math.abs(r.sample(nose + a).kappa); if (k > 1e-4) vt = Math.min(vt, Math.sqrt(style.corner / k) + a * 0.12); }
        let avoid = null;
        for (const f of r.feats) {
          const dist = f.s - nose; if (dist < -6 || dist > 70) continue;
          if (['bump', 'rail', 'plate'].includes(f.type) && dist > -1) vt = Math.min(vt, style.bumpV + Math.max(0, dist - 4) * 0.35);
          if (f.type === 'cobble') vt = Math.min(vt, style.cobbleV || 6);
          if (f.type === 'light' && (f.state === 'yellow' || f.state === 'red') && dist > 0) vt = Math.min(vt, Math.max(0, dist - 5) * 0.45);
          if (f.type === 'rail' && f.train && f.state === 'closing' && dist > 0) vt = Math.min(vt, Math.max(0, dist - 9) * 0.45);
          if (f.type === 'cart' && f.moving && !f.gone && dist > 0 && f.o > d.o - 2) vt = Math.min(vt, Math.max(0, dist - 8) * 0.4);
          if (f.type === 'van' && dist < 45 && dist > -8) avoid = -1.2;
          if (f.type === 'pothole' && style.dodge && dist < 25 && dist > -3 && (Math.abs(d.o - 0.82 - f.o) < f.r + 0.3 || Math.abs(d.o + 0.82 - f.o) < f.r + 0.3)) avoid = f.o > d.o ? d.o - 0.6 : d.o + 0.6;
        }
        const endDist = r.len - 16 - d.s; if (endDist < 60) vt = Math.min(vt, Math.max(0, endDist) * 0.35);
        const targetO = avoid != null ? Math.max(-3.2, Math.min(3.3, avoid)) : 2.6;
        g.keys.clear();
        if (d.v < vt - 0.3) g.keys.add('KeyW'); else if (d.v > vt + 0.4) g.keys.add('KeyS');
        if (d.o < targetO - 0.25) g.keys.add('KeyD'); else if (d.o > targetO + 0.25) g.keys.add('KeyA');
      },
      realtime(style) { const orig = g.update.bind(g); g.update = (dt) => { if (g.state === 'drive') T.ap(style); orig(dt); }; },
      drive(style, maxSec = 400) {
        const d = g.drive, r = g.route, log = [];
        const feed = g.ui.feed.bind(g.ui); g.ui.feed = (t, c) => { log.push(d.time.toFixed(1) + 's ' + t); feed(t, c); };
        let t = 0, maxLat = 0, maxLong = 0, spikes = [], gmax = 0;
        while (t < maxSec && g.state === 'drive') {
          T.ap(style);
          g.update(1 / 60); t += 1 / 60;
          maxLat = Math.max(maxLat, Math.abs(d.aLat)); maxLong = Math.max(maxLong, Math.abs(d.aLong));
          if (Math.abs(d.aLong) > 12 && spikes.length < 8) spikes.push(`t${t.toFixed(1)} s${d.s.toFixed(0)} a${d.aLong.toFixed(0)} v${d.v.toFixed(1)}`);
        }
        g.keys.clear(); g.ui.feed = feed;
        return { t: t.toFixed(1), state: g.state, s: d.s.toFixed(0), len: r.len.toFixed(0), par: r.par, maxLat: maxLat.toFixed(1), maxLong: maxLong.toFixed(1), spikes, log, result: g.result && { net: g.result.net, stars: g.result.stars, rows: g.result.rows.map(r => r[0].replace(/<[^>]+>/g, '') + ' ' + r[1]) } };
      },
    };
  }, opts);
  return { b, pg, errs };
};
