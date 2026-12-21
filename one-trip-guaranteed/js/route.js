// Route geometry. A route is a list of straights and arcs; it is integrated
// into evenly spaced samples of position, heading, curvature and elevation.
// Heading psi: tangent = (cos psi, 0, -sin psi); a left turn increases psi.
import { clamp, mulberry32 } from './util.js';

export const DS = 0.5;
export const ROAD_HALF = 4.5;

export const S = (len, f = {}) => ({ t: 'S', len, f });
export const L = (r = 14, deg = 90, f = {}) => ({ t: 'L', r, deg, f });
export const R = (r = 14, deg = 90, f = {}) => ({ t: 'R', r, deg, f });

function boxBlur(a, rad) {
  const n = a.length, out = new Float32Array(n);
  let sum = 0;
  for (let i = -rad; i <= rad; i++) sum += a[clamp(i, 0, n - 1)];
  for (let i = 0; i < n; i++) {
    out[i] = sum / (2 * rad + 1);
    sum += a[clamp(i + rad + 1, 0, n - 1)] - a[clamp(i - rad, 0, n - 1)];
  }
  return out;
}

export function buildRoute(spec, seed = 1, rough = 1) {
  const rng = mulberry32(seed);
  const segs = [];
  let s = 0;
  for (const g of spec) {
    const len = g.t === 'S' ? g.len : (g.r * g.deg * Math.PI) / 180;
    const kappa = g.t === 'L' ? 1 / g.r : g.t === 'R' ? -1 / g.r : 0;
    segs.push({ ...g, s0: s, s1: s + len, len, kappa });
    s += len;
  }
  const len = s, n = Math.ceil(len / DS) + 2;
  let kap = new Float32Array(n), h = new Float32Array(n);
  let base = 0;
  for (const g of segs) {
    const i0 = Math.round(g.s0 / DS), i1 = Math.min(n - 1, Math.round(g.s1 / DS));
    for (let i = i0; i <= i1; i++) {
      kap[i] = g.kappa;
      const t = clamp((i * DS - g.s0) / g.len, 0, 1);
      let y = base;
      if (g.f.rise) y += g.f.rise * t * t * (3 - 2 * t);
      if (g.f.hump) y += g.f.hump * Math.sin(Math.PI * t) ** 2;
      h[i] = y;
    }
    if (g.f.rise) base += g.f.rise;
    for (let i = i1; i < n; i++) h[i] = base;
  }
  kap = boxBlur(boxBlur(kap, 8), 6);
  h = boxBlur(h, 8);
  const x = new Float32Array(n), z = new Float32Array(n), psi = new Float32Array(n), dh = new Float32Array(n);
  for (let i = 1; i < n; i++) {
    psi[i] = psi[i - 1] + kap[i - 1] * DS;
    const pm = (psi[i] + psi[i - 1]) / 2;
    x[i] = x[i - 1] + Math.cos(pm) * DS;
    z[i] = z[i - 1] - Math.sin(pm) * DS;
  }
  for (let i = 0; i < n; i++) dh[i] = (h[Math.min(n - 1, i + 1)] - h[Math.max(0, i - 1)]) / (2 * DS);

  // Features: hazards and furniture of the road, at absolute distances.
  const feats = [];
  let par = 0;
  for (const g of segs) {
    const f = g.f;
    const at = (v) => g.s0 + (v <= 1 ? v * g.len : v);
    const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
    if (g.t !== 'S') {
      feats.push({ type: 'turn', s: g.s0, dir: g.t === 'L' ? 'left' : 'right', r: g.r, deg: g.deg });
      par += g.len / Math.min(10, Math.sqrt(2.6 * g.r));
    } else par += g.len / 10.5;
    for (let i = 0; i < (f.potholes || 0); i++) {
      const lanes = [1.8, 3.4, 2.6, 2.6, 0.8, -1.6, 3.0];
      feats.push({
        type: 'pothole', s: g.s0 + 8 + rng() * Math.max(1, g.len - 16),
        o: lanes[Math.floor(rng() * lanes.length)] + (rng() - 0.5) * 0.5,
        r: 0.42 + rng() * 0.25, K: (0.8 + rng() * 0.6) * rough,
      });
    }
    for (const v of list(f.bump)) { feats.push({ type: 'bump', s: at(v), K: 1.5 }); par += 2.5; }
    for (const v of list(f.plate)) feats.push({ type: 'plate', s: at(v), K: 0.7 });
    for (const v of list(f.light)) { feats.push({ type: 'light', s: at(v), state: 'green', t: 0 }); par += 5; }
    for (const v of list(f.cart)) { feats.push({ type: 'cart', s: at(v), o: 7, moving: false }); par += 2; }
    for (const v of list(f.van)) { feats.push({ type: 'van', s: at(v), o: 2.7 }); par += 2; }
    for (const v of list(f.rail)) { feats.push({ type: 'rail', s: at(v), train: false, K: 0.8 }); par += 2; }
    for (const v of list(f.train)) { feats.push({ type: 'rail', s: at(v), train: true, K: 0.8, gate: 0, state: 'idle', t: 0 }); par += 9; }
    if (f.cobble) { feats.push({ type: 'cobble', s: g.s0 + 4, s1: g.s1 - 4 }); par += g.len / 14; }
    if (f.rise && Math.abs(f.rise) > 5) feats.push({ type: 'hill', s: g.s0, up: f.rise > 0 });
  }
  feats.sort((a, b) => a.s - b.s);

  const out = { x: 0, z: 0, psi: 0, kappa: 0, h: 0, dh: 0 };
  function sample(sv, o = out) {
    const f = clamp(sv / DS, 0, n - 1.001), i = Math.floor(f), t = f - i;
    o.x = x[i] + (x[i + 1] - x[i]) * t;
    o.z = z[i] + (z[i + 1] - z[i]) * t;
    o.psi = psi[i] + (psi[i + 1] - psi[i]) * t;
    o.kappa = kap[i] + (kap[i + 1] - kap[i]) * t;
    o.h = h[i] + (h[i + 1] - h[i]) * t;
    o.dh = dh[i] + (dh[i + 1] - dh[i]) * t;
    return o;
  }
  // World position of a point at distance s along the road and o metres to the right.
  function place(sv, o, target) {
    const p = sample(sv);
    target.x = p.x + Math.sin(p.psi) * o;
    target.z = p.z + Math.cos(p.psi) * o;
    target.y = p.h;
    return p;
  }
  return { len, n, x, z, psi, kap, h, dh, feats, sample, place, par: Math.round(par * 1.3 + 12) };
}
