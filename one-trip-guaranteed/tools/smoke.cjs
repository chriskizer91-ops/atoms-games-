// Plays every job start to finish with a crude auto-packer and autopilot and
// reports the invoice. It is a crash test, not a skill test: the packer is
// sloppy on purpose. Usage: node tools/serve.mjs &  then  node tools/smoke.cjs
const { boot } = require('./harness.cjs');

(async () => {
  let failed = false;
  for (const job of [0, 1, 2, 3, 4]) {
    const { b, pg, errs } = await boot({ job });
    const packed = await pg.evaluate(() => {
      const g = window.__otg, I = window.__ITEMS;
      const rank = (k) => { const d = I[k]; return (d.cls === 'fragile' ? 1000 : 0) + (d.cls === 'soft' ? 500 : 0) - d.mass; };
      T.sim(0.5);
      for (let w = 0; w < g.job.waves.length; w++) {
        if (g.load.waveIdx < w) g.load.nextWave();
        T.autopack([...g.job.waves[w]].sort((a, c) => rank(a) - rank(c)));
      }
      g.load.tryDepart(); T.sim(0.3);
      T.autopack([g.job.surprise]);
      T.autostrap(g.strapTotal());
      return `${g.cargo.items.filter((i) => i.onTruck).length}/${g.cargo.items.length} loaded, ${Math.round(g.cargo.mass)} kg`;
    });
    const res = await pg.evaluate(() => {
      const g = window.__otg; g.depart(); const go = document.querySelector('#b-go'); if (go) go.click();
      return T.drive({ vmax: 10, corner: 2.4, bumpV: 3.5, dodge: true }, 900);
    });
    const ok = res.state === 'results' && !errs.length;
    if (!ok) failed = true;
    console.log(`${ok ? 'ok  ' : 'FAIL'} job ${job + 1}: ${packed}; drove ${res.t}s (due ${res.par}s); paycheck ${res.result ? res.result.net : '-'}; ${res.result ? res.result.stars : 0} stars`);
    if (errs.length) console.log(errs.join('\n'));
    await b.close();
  }
  process.exit(failed ? 1 : 0);
})();
