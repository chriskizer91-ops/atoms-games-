
window.PILOT = {
  styles: { easy: { top: 14, glat: 2.6, gb: 2.4 }, brisk: { top: 19, glat: 4.2, gb: 3.8 }, wild: { top: 28, glat: 7, gb: 8 } },
  pack(j, strap, up = {}, traction = 1) {
    stats.up = { ...up }; stats.traction = traction; stats.guide = false; enterPack(j); unpause(); clientExtra = 9;
    const step = n => { for (let i = 0; i < n * 120; i++) stepPieces(1 / 120); }, frag = id => CRUSH[id] ? 1 : 0; let w = [0, 0];
    // heavy and sturdy first, fragile last, like anyone would
    for (const id of [...job.ids].sort((a, c) => frag(a) - frag(c) || items[c][4] - items[a][4])) { if (job.tow) deck = w[1] < w[0] * 1.1; addPiece(id, true); w[deck ? 1 : 0] += items[id][4]; step(.25); }
    step(.6);
    if (strap) for (const p of [...parts].sort((a, c) => bounds(c).upperBound.y - bounds(a).upperBound.y)) {
      if (secured() >= capacity()) break; if (parts.some(o => o.fixed && o.tow === p.tow && Math.abs(o.tie.z - p.b.position.z) < .45)) continue;
      anchor(p, true); tieLevel(p, 1); step(.3); loadStep(); if (parts.some(crushed)) { tieLevel(p, -1); step(.3); loadStep(); if (parts.some(crushed)) anchor(p, false); }
    }
    step(.4); return job.ids.length - parts.length;
  },
  drive(st) {
    const { top, glat, gb } = this.styles[st]; let vt = top; const v = Math.max(D.v, 2);
    for (let a = 0; a < 70; a += 5) { const m = Math.sqrt(1 + slope(D.s + a) ** 2), k = Math.abs(curve(D.s + a)) / m ** 3; vt = Math.min(vt, Math.sqrt(glat / Math.max(k, 1e-4) + 1.4 * gb * a)); }
    const stopAt = d => { vt = Math.min(vt, Math.sqrt(Math.max(0, 2 * gb * (d - 1.5)))); }, block = [];
    for (const e of roadEvents) { const g = e.d - D.s; if (g < -4 || g > 110) continue;
      if (e.type === 'bump') vt = Math.min(vt, Math.sqrt((top > 25 ? 90 : 28) + 1.4 * gb * Math.max(0, g - 2)));
      if (e.type === 'light' && !e.done && (e.state === 'yellow' || e.state === 'red')) stopAt(g - 3); if (e.type === 'stop' && !e.done && e.min > 1.5) stopAt(g - 2.6);
      if (['pit', 'gate', 'ramp'].includes(e.type) && g < 22 + v * 2 && !(e.type === 'gate' && !e.obj.visible)) block.push([e.lane, g, e.type]); }
    for (const c of traffic) { const g = c.d - D.s; if (!c.gone && g > -9 && g < 14 + v * 1.6 && c.v < vt) block.push([c.lane, g, 'car', c.v]); }
    const cost = l => block.reduce((a, [x, g, k]) => a + (Math.abs(x - l) < 2.4 ? (k === 'pit' ? 3 : 9) + (g < 12 ? 6 : 0) : 0), Math.abs(l - D.lane) * .35), lane = [-3.6, 0, 3.6].sort((a, c) => cost(a) - cost(c))[0];
    for (const [x, g, k, cv] of block) if (k === 'car' && Math.abs(x - D.lane) < 2.3 && g > 0) vt = Math.min(vt, cv + Math.max(0, g - 8) * .35);
    const V = rigSim.truck, k = curve(D.s + v * .3) / RF.m ** 3, lim = Math.min(V.c.lock, V.tyre.aPk * 1.6 + V.c.wb * 9 / (v * v)), want = Math.max(-1, Math.min(1, (lane - D.lane) * .45)) * Math.min(2.6, v * .16);
    const ang = V.c.wb * k * (1 + .0024 * v * v) + (Math.atan2(want, v) - D.turn) * .9 - (-V.w[1] - k * v) * .12; const hand = Math.max(-1, Math.min(1, ang / lim)); let press = null;
    if (this.hands === 'keys') { D.slide = 0; if (hand > D.steer + .13) press = 'right'; else if (hand < D.steer - .13) press = 'left'; }
    else if (this.hands === 'guide') { D.slide = 0; stats.guide = true; const e = lane - D.lane - D.vx * .5; if (e > .5) press = 'right'; else if (e < -.5) press = 'left'; }
    else D.slide = hand || 1e-9;
    keys = {}; if (D.v < vt - .4) { keys.gas = true; D.floor = top > 15; } else if (D.v > vt + .5) keys.brake = true; if (press) keys[press] = true; return vt;
  }
};