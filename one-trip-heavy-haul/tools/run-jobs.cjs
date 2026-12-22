// Drive jobs headlessly with an autopilot that steers for itself. usage: file jobs styles up tractionJSON
const { chromium } = require('playwright');
const file = process.argv[2], jobs = (process.argv[3] || '0,5,8,11').split(',').map(Number), styles = (process.argv[4] || 'easy1').split(','), opt = JSON.parse(process.argv[5] || '{}');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = new Set(), out = {};
  const q = jobs.flatMap(j => styles.map(s => [j, s])).sort((a, c) => c[0] - a[0]);
  await Promise.all([0, 1, 2, 3].slice(0, Math.min(4, q.length)).map(async () => {
    const pg = await (await b.newContext({ viewport: { width: 480, height: 300 }, offline: true })).newPage();
    pg.on('pageerror', e => errs.add('PAGEERR ' + e.message.slice(0, 300) + (e.stack || '').split('\n').slice(1, 4).join('|')));
    pg.on('console', m => { if (m.type() === 'error') errs.add(m.text().slice(0, 400)); });
    await pg.goto('file://' + file);
    await pg.waitForFunction(() => typeof mode !== 'undefined' && mode === 'menu', null, { timeout: 60000 }).catch(async () => errs.add('BOOT ' + await pg.evaluate(() => document.body.innerText.slice(0, 300))));
    await pg.addScriptTag({ path: __dirname + '/pilot.js' });
    await pg.evaluate(() => { drawScene = () => {}; drawTraffic = () => {}; updateRoadFx = () => {}; window.requestAnimationFrame = () => 0; });
    while (q.length) {
      const [j, s] = q.shift();
      out[j + ' ' + s] = await pg.evaluate(({ j, s, opt }) => {
        const st = s.slice(0, -1); PILOT.hands = opt.hands; let maxLane = 0; stats.results = {}; stats.stars = {}; stats.bank = 0; const dropped = PILOT.pack(j, !s.endsWith('0'), opt.up, opt.traction); savedLoad = savePack(); startDrive();
        let t = 0, pk = { x: 0, y: 0, z: 0 }, fold = 0, bad = '', T = 0, vsum = 0; const t0 = performance.now();
        let still = 0; while (!dialog && t < 420) { still = D.v < .5 && D.s > 2 ? still + 1 / 60 : 0; if (still > 14) { bad = 'STUCK s=' + D.s.toFixed(0) + ' lane ' + D.lane.toFixed(1) + ' turn ' + D.turn.toFixed(2) + ' near ' + JSON.stringify(roadEvents.filter(e => Math.abs(e.d - D.s) < 30 && e.type !== 'coin').map(e => [e.type, +(e.d - D.s).toFixed(1), e.lane, e.state, e.min && +e.min.toFixed(1), e.hit, e.done])) + ' cars ' + JSON.stringify(traffic.filter(c => Math.abs(c.d - D.s) < 60).map(c => [c.kind, +(c.d - D.s).toFixed(1), +c.lane.toFixed(1), c.want, +c.v.toFixed(1)])) + ' in ' + JSON.stringify(keys) + ' vt ' + (window.__vt || 0).toFixed(2); break; }
          window.__vt = PILOT.drive(st);
          gameStep(1 / 60); maxLane = Math.max(maxLane, Math.abs(D.lane)); t += 1 / 60; vsum += D.v / 60; for (const p of parts) if (p.tie) T = Math.max(T, p.tie.T);
          pk.x = Math.max(pk.x, Math.abs(D.felt.x)); pk.y = Math.max(pk.y, Math.abs(D.felt.y)); pk.z = Math.max(pk.z, Math.abs(D.felt.z)); fold = Math.max(fold, Math.abs(D.towAngle));
          if (!Number.isFinite(D.s + D.lane + D.v)) { bad = 'NaN'; break; }
        }
        keys = {}; D.slide = 0; const iv = invoice(), sc = score(), r = `${dialog || 'TIMEOUT s=' + D.s.toFixed(0)} $${iv.total} ★${sc.stars} t=${D.seconds.toFixed(0)}/${parTime()} v${(vsum / t * 2.24).toFixed(0)}mph fees ${D.fees} tips ${tipCash} (ride ${D.steadyPay || 0}) kept ${liveParts().length}/${job.ids.length}${dropped ? ' UNPACKED ' + dropped : ''} lost[${parts.filter(p => p.lost).map(p => p.id)}] dmg[${parts.filter(p => p.damage && !p.lost).map(p => p.id + p.damage)}] peak x${pk.x.toFixed(1)} y${pk.y.toFixed(1)} z${pk.z.toFixed(1)} fold ${(fold * 57).toFixed(0)}° strapT ${T.toFixed(0)}N widest ${maxLane.toFixed(1)}m ${bad}\n      log: ${D.log.map(e => e.t.toFixed(0) + 's ' + e.text).slice(0, opt.log || 9).join('; ')}\n      [${((performance.now() - t0) / t).toFixed(0)} ms per game second]`;
        unpause(); clearTraffic(); return r;
      }, { j, s, opt }).catch(e => 'ERR ' + e.message.slice(0, 500));
    }
  }));
  for (const j of jobs) for (const s of styles) console.log(String(j).padStart(2), s.padEnd(7), out[j + ' ' + s]);
  console.log([...errs].join('\n') || 'no errors'); await b.close();
})();
