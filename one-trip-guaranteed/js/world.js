// The town: road ribbon, terrain, buildings, trees and the visible parts of
// every road hazard. Static scenery is merged into a few big meshes.
import { THREE } from './lib.js';
import { ROAD_HALF, DS } from './route.js';
import { clamp, smoothstep, mulberry32 } from './util.js';

const _c = new THREE.Color();

// Accumulates flat-shaded coloured primitives into one geometry.
class GeoBuilder {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; }
  quad(a, b, c, d, color) {
    const i = this.pos.length / 3;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    _c.set(color);
    for (const p of [a, b, c, d]) { this.pos.push(p[0], p[1], p[2]); this.nor.push(nx, ny, nz); this.col.push(_c.r, _c.g, _c.b); }
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  tri(a, b, c, color) {
    const i = this.pos.length / 3;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    _c.set(color);
    for (const p of [a, b, c]) { this.pos.push(p[0], p[1], p[2]); this.nor.push(nx, ny, nz); this.col.push(_c.r, _c.g, _c.b); }
    this.idx.push(i, i + 1, i + 2);
  }
  // Box centred at (cx, cy, cz), rotated by yaw about the vertical axis.
  box(cx, cy, cz, sx, sy, sz, color, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const P = (x, y, z) => [cx + x * c + z * s, cy + y, cz - x * s + z * c];
    const v = [P(-hx, -hy, -hz), P(hx, -hy, -hz), P(hx, hy, -hz), P(-hx, hy, -hz), P(-hx, -hy, hz), P(hx, -hy, hz), P(hx, hy, hz), P(-hx, hy, hz)];
    this.quad(v[4], v[5], v[6], v[7], color); this.quad(v[1], v[0], v[3], v[2], color);
    this.quad(v[5], v[1], v[2], v[6], color); this.quad(v[0], v[4], v[7], v[3], color);
    this.quad(v[7], v[6], v[2], v[3], color); this.quad(v[0], v[1], v[5], v[4], color);
  }
  // Tapered n-gon column: radius r0 at the bottom, r1 at the top (0 = cone).
  column(cx, cy, cz, r0, r1, h, n, color, yaw = 0) {
    for (let i = 0; i < n; i++) {
      const a0 = yaw + (i / n) * Math.PI * 2, a1 = yaw + ((i + 1) / n) * Math.PI * 2;
      const b0 = [cx + Math.cos(a0) * r0, cy, cz + Math.sin(a0) * r0], b1 = [cx + Math.cos(a1) * r0, cy, cz + Math.sin(a1) * r0];
      const t0 = [cx + Math.cos(a0) * r1, cy + h, cz + Math.sin(a0) * r1], t1 = [cx + Math.cos(a1) * r1, cy + h, cz + Math.sin(a1) * r1];
      if (r1 > 0.001) { this.quad(b1, b0, t0, t1, color); this.tri([cx, cy + h, cz], t1, t0, color); }
      else this.tri(b1, b0, [cx, cy + h, cz], color);
    }
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return new THREE.Mesh(g, material);
  }
}

export const THEMES = {
  morning: { top: '#6fb3e8', horizon: '#dfeaf0', sun: '#fff1d6', sunI: 2.2, amb: 1.25, grass: '#7fae5a', dir: [0.5, 1, 0.35], lit: 0.05 },
  noon: { top: '#4a9be0', horizon: '#cfe6f5', sun: '#ffffff', sunI: 2.5, amb: 1.3, grass: '#76a850', dir: [0.25, 1, 0.2], lit: 0.02 },
  overcast: { top: '#8d9aa6', horizon: '#c9cfd3', sun: '#e8eef2', sunI: 1.4, amb: 1.7, grass: '#6f9a58', dir: [0.3, 1, 0.3], lit: 0.2 },
  golden: { top: '#5d8fd0', horizon: '#ffd9a8', sun: '#ffcf8a', sunI: 2.4, amb: 1.1, grass: '#8aa850', dir: [0.8, 0.55, 0.3], lit: 0.25 },
  dusk: { top: '#2f3f78', horizon: '#f0a070', sun: '#ff9d6a', sunI: 1.7, amb: 1.05, grass: '#5f8450', dir: [0.9, 0.4, -0.25], lit: 0.7 },
};

const WALLS = ['#d9c9a8', '#c9d4d8', '#e0b89a', '#b9c7a6', '#d8d2c4', '#c4a98f', '#a9b8c9', '#e3d7b5', '#bfa5a0'];
const ROOFS = ['#8a4b3a', '#5b6470', '#74523a', '#3f5d6b', '#7d6a55'];

export class Town {
  constructor(route, themeKey, seed) {
    this.route = route;
    this.theme = THEMES[themeKey] || THEMES.noon;
    this.group = new THREE.Group();
    this.rng = mulberry32(seed * 7919 + 13);
    this.viz = new Map(); // feature -> its moving parts
    this.buildRibbon();
    this.buildTerrain();
    this.buildScenery();
  }

  dispose() {
    this.group.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
    });
  }

  // Nearest route sample to a world point (coarse scan, then refine).
  nearest(x, z) {
    const r = this.route;
    let best = 0, bd = Infinity;
    for (let i = 0; i < r.n; i += 6) {
      const d = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    for (let i = Math.max(0, best - 6); i < Math.min(r.n, best + 7); i++) {
      const d = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return { i: best, d: Math.sqrt(bd), h: r.h[best] };
  }

  buildRibbon() {
    const r = this.route, step = 4; // 2 m rows
    const offs = [-14, -12, -7, -7, -ROAD_HALF, -ROAD_HALF, ROAD_HALF, ROAD_HALF, 7, 7, 12, 14];
    const grass = new THREE.Color(this.theme.grass).multiplyScalar(0.96);
    const walk = new THREE.Color('#b9b6ae'), road = new THREE.Color('#4b4d52'), cob = new THREE.Color('#7d6a5c');
    const pos = [], col = [], idx = [];
    const cobbles = r.feats.filter((f) => f.type === 'cobble');
    let rows = 0;
    for (let i = 0; i < r.n; i += step, rows++) {
      const s = i * DS, sn = Math.sin(r.psi[i]), cs = Math.cos(r.psi[i]);
      const isCob = cobbles.some((c) => s >= c.s && s <= c.s1);
      const rc = isCob ? cob.clone().multiplyScalar(rows % 2 ? 1 : 0.9) : road.clone().multiplyScalar(0.97 + (rows % 3) * 0.015);
      const cols = [grass, grass, grass, walk, walk, rc, rc, walk, walk, grass, grass, grass];
      for (let k = 0; k < offs.length; k++) {
        const o = offs[k], y = r.h[i] - (Math.abs(o) > 13 ? 0.7 : 0);
        pos.push(r.x[i] + sn * o, y, r.z[i] + cs * o);
        col.push(cols[k].r, cols[k].g, cols[k].b);
      }
    }
    const W = offs.length;
    for (let j = 0; j < rows - 1; j++) for (let k = 0; k < W - 1; k++) {
      if (k === 2 || k === 4 || k === 6 || k === 8) continue; // zero-width colour seams
      const a = j * W + k, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.receiveShadow = true;
    this.group.add(m);
    this.ribbon = { verts: new Float32Array(pos), idx: new Uint32Array(idx) };
  }

  buildTerrain() {
    const r = this.route, cell = 7, margin = 260;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < r.n; i += 8) { x0 = Math.min(x0, r.x[i]); x1 = Math.max(x1, r.x[i]); z0 = Math.min(z0, r.z[i]); z1 = Math.max(z1, r.z[i]); }
    x0 -= margin; x1 += margin; z0 -= margin; z1 += margin;
    const nx = Math.ceil((x1 - x0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1;
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), idx = [];
    const base = new THREE.Color(this.theme.grass), c = new THREE.Color();
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i * cell, z = z0 + j * cell, k = (j * nx + i) * 3;
      const nr = this.nearest(x, z);
      const far = smoothstep(18, 80, nr.d);
      const noise = Math.sin(x * 0.031) * Math.cos(z * 0.027) * 2.2 + Math.sin(x * 0.011 + z * 0.017) * 3;
      pos[k] = x; pos[k + 1] = nr.h - 0.35 * (1 - smoothstep(10.5, 15, nr.d)) + noise * far; pos[k + 2] = z;
      c.copy(base).multiplyScalar(0.9 + 0.14 * Math.sin(x * 0.21 + z * 0.13) * Math.cos(z * 0.17));
      col[k] = c.r; col[k + 1] = c.g; col[k + 2] = c.b;
    }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, d = a + nx, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    m.receiveShadow = true;
    this.group.add(m);
    this.terrain = { verts: pos, idx: new Uint32Array(idx) };
  }

  buildScenery() {
    const r = this.route, rng = this.rng, T = this.theme;
    const gb = new GeoBuilder(); // casts shadows
    const flat = new GeoBuilder(); // road paint and decals, no shadows
    const P = { x: 0, y: 0, z: 0 };
    const at = (s, o) => { const p = r.place(s, o, P); return { x: P.x, y: P.y, z: P.z, psi: p.psi }; };

    // Lane dashes
    for (let s = 6; s < r.len - 4; s += 9) { const p = at(s, 0); flat.box(p.x, p.y + 0.012, p.z, 3, 0.01, 0.16, '#e8e2c8', p.psi); }

    // Buildings
    const placed = [];
    const rails = r.feats.filter((f) => f.type === 'rail');
    const house = (s, side, special) => {
      const w = special ? 11 : 8 + rng() * 7, d = special ? 9 : 8 + rng() * 4;
      const lat = special ? 21 : 13 + d / 2 + rng() * 3;
      const p = at(s, side * lat);
      const nr = this.nearest(p.x, p.z);
      if (!special && nr.d < lat - 1.2) return 0;
      if (!special && rails.some((f) => Math.abs(f.s - s) < w / 2 + 6)) return 0;
      const rad = Math.hypot(w, d) / 2;
      for (const q of placed) if (Math.hypot(q.x - p.x, q.z - p.z) < (q.rad + rad) * 0.82) return 0;
      placed.push({ x: p.x, z: p.z, rad });
      const kind = special ? 0 : rng();
      const wall = special || WALLS[Math.floor(rng() * WALLS.length)];
      const floors = kind < 0.5 ? 1 + (rng() < 0.4 ? 1 : 0) : kind < 0.8 ? 2 : 3 + Math.floor(rng() * 3);
      const hgt = floors * 3 + 0.6, y0 = nr.h - 3;
      gb.box(p.x, y0 + (hgt + 3) / 2, p.z, w, hgt + 3, d, wall, p.psi);
      const fz = -side * (d / 2 + 0.04); // facade that faces the road
      const sn = Math.sin(p.psi), cs = Math.cos(p.psi);
      const L = (lx, ly, lz) => [p.x + lx * cs + lz * sn, nr.h + ly, p.z - lx * sn + lz * cs];
      const cols = Math.max(2, Math.floor(w / 2.6));
      for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
        const lx = -w / 2 + (w / cols) * (k + 0.5);
        if (f === 0 && k === Math.floor(cols / 2)) {
          const q = L(lx, 1.05, fz); gb.box(q[0], q[1], q[2], 1.1, 2.1, 0.12, special ? '#7a2b1c' : '#5a4636', p.psi);
          continue;
        }
        const q = L(lx, f * 3 + 1.75, fz);
        gb.box(q[0], q[1], q[2], 1.15, 1.3, 0.1, rng() < T.lit ? '#ffd98a' : '#33485c', p.psi);
      }
      const roof = ROOFS[Math.floor(rng() * ROOFS.length)];
      if (floors <= 2 && kind < 0.5) {
        const e = 0.35, c4 = [L(-w / 2 - e, hgt, -d / 2 - e), L(w / 2 + e, hgt, -d / 2 - e), L(w / 2 + e, hgt, d / 2 + e), L(-w / 2 - e, hgt, d / 2 + e)];
        const apex = L(0, hgt + 2.5, 0);
        for (let k = 0; k < 4; k++) gb.tri(c4[(k + 1) % 4], c4[k], apex, roof);
      } else {
        gb.box(p.x, nr.h + hgt + 0.2, p.z, w + 0.4, 0.4, d + 0.4, roof, p.psi);
        if (kind >= 0.5 && kind < 0.8) { const q = L(0, 2.75, fz - side * 0.6); gb.box(q[0], q[1], q[2], w * 0.9, 0.18, 1.3, ROOFS[Math.floor(rng() * 5)], p.psi); }
      }
      return w;
    };
    // Client's place at the start, destination at the end (both on the right).
    house(13, 1, '#e8d8b8');
    house(r.len - 16, 1, '#cfd9e6');
    for (const s of [13, r.len - 16]) { const p = at(s, 12.5); flat.box(p.x, p.y + 0.02, p.z, 3.4, 0.02, 11, '#a9a59c', p.psi); }
    for (const side of [-1, 1]) {
      let s = side > 0 ? 34 : 4;
      const end = r.len - (side > 0 ? 36 : 6);
      while (s < end) {
        const w = house(s + 6, side, null);
        s += w ? w + 1.5 + rng() * 5 : 5;
      }
    }

    // Trees and street lamps
    for (const side of [-1, 1]) {
      for (let s = 8 + rng() * 6; s < r.len - 4; s += 8 + rng() * 11) {
        if (side > 0 && (s < 30 || s > r.len - 34)) continue;
        const p = at(s, side * (8.6 + rng() * 2.4));
        const hgt = 2.6 + rng() * 2.2, rad = 1.1 + rng() * 0.8;
        const leaf = _c.set(T.grass).multiplyScalar(0.62 + rng() * 0.22).getStyle();
        gb.column(p.x, p.y - 0.3, p.z, 0.16, 0.12, 1.6, 5, '#6b4a2b');
        gb.column(p.x, p.y + 1.1, p.z, rad, rad * 0.55, hgt * 0.5, 7, leaf, rng() * 3);
        gb.column(p.x, p.y + 1.1 + hgt * 0.5, p.z, rad * 0.75, 0, hgt * 0.6, 7, leaf, rng() * 3);
      }
      for (let s = 20; s < r.len; s += 46) {
        const p = at(s, side * 7.4);
        gb.box(p.x, p.y + 2.6, p.z, 0.12, 5.2, 0.12, '#5a5f66', p.psi);
        const q = at(s, side * 6.6);
        gb.box(q.x, q.y + 5.15, q.z, 0.2, 0.1, 1.8, '#5a5f66', p.psi);
        const l = at(s, side * 5.8);
        gb.box(l.x, l.y + 5.05, l.z, 0.3, 0.1, 0.4, T.lit > 0.3 ? '#fff0b8' : '#d8d8d0', p.psi);
      }
    }

    const sign = (s, side, color, text) => {
      const p = at(s, side * 5.3);
      gb.box(p.x, p.y + 1.1, p.z, 0.08, 2.2, 0.08, '#6a6f75', p.psi);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ map: signTexture(color, text), transparent: true }));
      m.position.set(p.x, p.y + 2.5, p.z);
      m.rotation.y = p.psi - Math.PI / 2;
      this.group.add(m);
    };

    // Hazards
    for (const f of r.feats) {
      if (f.type === 'pothole') {
        const p = at(f.s, f.o);
        flat.column(p.x, p.y + 0.004, p.z, f.r + 0.12, f.r + 0.12, 0.006, 9, '#3b3c40', rng() * 3);
        flat.column(p.x, p.y + 0.008, p.z, f.r, f.r * 0.8, 0.008, 9, '#17171a', rng() * 3);
      } else if (f.type === 'bump') {
        for (let k = 0; k < 9; k++) { const p = at(f.s, -4 + k); gb.box(p.x, p.y + 0.045, p.z, 0.55, 0.09, 1.0, k % 2 ? '#2a2a2c' : '#f2c21b', p.psi); }
        sign(f.s - 22, 1, '#f2c21b', 'BUMP');
      } else if (f.type === 'plate') {
        const p = at(f.s, 2.6); gb.box(p.x, p.y + 0.02, p.z, 2.6, 0.04, 3.2, '#6d7278', p.psi + 0.06);
      } else if (f.type === 'rail') {
        const p = at(f.s, 0);
        flat.box(p.x, p.y + 0.008, p.z, 3.2, 0.012, 60, '#6b5a48', p.psi);
        for (const dx of [-0.72, 0.72]) { const q = at(f.s + dx, 0); gb.box(q.x, q.y + 0.04, q.z, 0.1, 0.08, 60, '#9aa0a6', p.psi); }
        sign(f.s - 24, 1, '#f5f5f0', 'R×R');
        if (f.train) this.viz.set(f, this.makeTrain(f, at));
      } else if (f.type === 'cobble') {
        sign(f.s - 16, 1, '#f2c21b', 'ROUGH');
      } else if (f.type === 'light') {
        const p = at(f.s, 5.6);
        gb.box(p.x, p.y + 2.9, p.z, 0.16, 5.8, 0.16, '#3d4248', p.psi);
        const a = at(f.s, 3.7); gb.box(a.x, a.y + 5.6, a.z, 0.12, 0.12, 3.9, '#3d4248', p.psi);
        const hpos = at(f.s, 2.2);
        const head = new THREE.Group();
        head.position.set(hpos.x, hpos.y + 5.0, hpos.z); head.rotation.y = p.psi;
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.9, 0.66), new THREE.MeshLambertMaterial({ color: '#22252a' }));
        head.add(housing);
        const lamps = ['red', 'yellow', 'green'].map((name, k) => {
          const m = new THREE.Mesh(new THREE.CircleGeometry(0.25, 14), new THREE.MeshBasicMaterial({ color: '#111' }));
          m.position.set(-0.18, 0.6 - k * 0.6, 0); m.rotation.y = -Math.PI / 2;
          head.add(m);
          return m;
        });
        this.group.add(head);
        this.viz.set(f, { lamps });
        const l = at(f.s - 2.5, ROAD_HALF / 2); flat.box(l.x, l.y + 0.012, l.z, 0.45, 0.01, ROAD_HALF - 0.3, '#eeeeea', p.psi);
        for (let k = 0; k < 9; k++) { const q = at(f.s, -4 + k); flat.box(q.x, q.y + 0.011, q.z, 2.2, 0.01, 0.5, '#d9d9d2', p.psi); }
      } else if (f.type === 'cart') {
        this.viz.set(f, this.makeCart());
      } else if (f.type === 'van') {
        const p = at(f.s, f.o);
        gb.box(p.x, p.y + 1.45, p.z, 4.6, 2.3, 2.1, '#e9e3d3', p.psi);
        gb.box(p.x + Math.cos(p.psi) * 2.9, p.y + 1.0, p.z - Math.sin(p.psi) * 2.9, 1.4, 1.4, 2.0, '#d85b3a', p.psi);
        for (const dx of [-1.6, 2.6]) for (const dz of [-1, 1]) { const q = at(f.s + dx, f.o + dz * 0.95); gb.column(q.x, q.y, q.z, 0.38, 0.38, 0.5, 8, '#1c1c1e'); }
        for (let k = 0; k < 4; k++) { const q = at(f.s - 5 - k * 4, f.o - 1.4 + k * 0.75); gb.column(q.x, q.y, q.z, 0.2, 0.04, 0.6, 6, '#ff7a1a'); }
        sign(f.s - 34, 1, '#ff8a2a', 'LANE');
      } else if (f.type === 'hill' && f.up) {
        sign(f.s - 10, 1, '#f2c21b', 'STEEP');
      }
    }

    // Delivery zone
    const z0 = r.len - 30, z1 = r.len - 3;
    for (let s = z0; s < z1; s += 1.5) for (let k = 0; k < 2; k++) {
      if (s > z0 + 3 && s < z1 - 3) continue;
      const p = at(s + (k ? 0.75 : 0), 1.2 + ((Math.round(s / 1.5) + k) % 2) * 0.75 + k * 1.5);
      flat.box(p.x, p.y + 0.013, p.z, 0.75, 0.01, 0.75, '#f5f5f0', p.psi);
    }
    const zm = at((z0 + z1) / 2, 2.6);
    const zone = new THREE.Mesh(new THREE.PlaneGeometry(z1 - z0, 3.6), new THREE.MeshBasicMaterial({ color: '#55e08a', transparent: true, opacity: 0.22, depthWrite: false }));
    zone.rotation.set(-Math.PI / 2, zm.psi, 0, 'YXZ');
    zone.position.set(zm.x, zm.y + 0.03, zm.z);
    this.group.add(zone);
    for (const s of [z0, z1]) { const p = at(s, 5.2); gb.box(p.x, p.y + 1.6, p.z, 0.1, 3.2, 0.1, '#eeeeee'); gb.box(p.x, p.y + 2.9, p.z, 0.05, 0.5, 0.8, '#3fbf6f', p.psi); }

    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const m1 = gb.mesh(mat); m1.castShadow = true; m1.receiveShadow = true;
    const m2 = flat.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
    m2.receiveShadow = true;
    this.group.add(m1, m2);
  }

  makeCart() {
    const g = new THREE.Group();
    const wire = new THREE.MeshLambertMaterial({ color: '#b9bec4' }), red = new THREE.MeshLambertMaterial({ color: '#c8362e' });
    const add = (m, sx, sy, sz, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); };
    add(wire, 0.6, 0.45, 0.95, 0, 0.75, 0); add(wire, 0.5, 0.06, 0.8, 0, 0.25, 0);
    add(red, 0.62, 0.06, 0.06, 0, 1.05, -0.5); add(wire, 0.05, 0.6, 0.05, -0.25, 0.5, -0.4); add(wire, 0.05, 0.6, 0.05, 0.25, 0.5, -0.4);
    g.visible = false;
    this.group.add(g);
    return { mesh: g };
  }

  makeTrain(f, at) {
    const p = at(f.s, 0);
    const pivot = new THREE.Group();
    pivot.position.set(p.x, p.y, p.z); pivot.rotation.y = p.psi;
    const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
    // Gate arm on the right, swinging across the truck's lane.
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.3, 0.25), mat('#d9d9d4')); post.position.set(-4.5, 0.65, 5.2);
    const arm = new THREE.Group(); arm.position.set(-4.5, 1.15, 5.2);
    for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.9), mat(k % 2 ? '#f2f2ee' : '#d8342a')); b.position.set(0, 0, -0.45 - k * 0.9); arm.add(b); }
    arm.rotation.x = Math.PI / 2 * 0.95;
    const train = new THREE.Group();
    const cols = ['#c8362e', '#3f6fb5', '#6b8f4e', '#c9a13a', '#7d5a8f'];
    for (let k = 0; k < 6; k++) {
      const car = new THREE.Mesh(new THREE.BoxGeometry(2.7, 3.2, 12), mat(k ? cols[k % cols.length] : '#2b2e33'));
      car.position.set(0, 1.9, k * 13); car.castShadow = true; train.add(car);
    }
    train.visible = false;
    pivot.add(post, arm, train);
    this.group.add(pivot);
    return { arm, train };
  }

  setLight(f, state) {
    const v = this.viz.get(f); if (!v) return;
    const on = { red: '#ff3b30', yellow: '#ffcc00', green: '#34e06a' };
    ['red', 'yellow', 'green'].forEach((n, k) => v.lamps[k].material.color.set(n === state ? on[n] : '#15171a'));
  }
}

const signCache = new Map();
function signTexture(color, text) {
  const key = color + text;
  let t = signCache.get(key);
  if (t) return t;
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.translate(64, 64); g.rotate(Math.PI / 4);
  g.fillStyle = color; g.fillRect(-42, -42, 84, 84);
  g.strokeStyle = '#1b1b1b'; g.lineWidth = 5; g.strokeRect(-38, -38, 76, 76);
  g.rotate(-Math.PI / 4);
  g.fillStyle = '#1b1b1b'; g.font = '900 24px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 0, 2, 78);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  signCache.set(key, t);
  return t;
}

export function makeSky(theme) {
  const g = new THREE.SphereGeometry(900, 16, 10);
  const top = new THREE.Color(theme.top), hor = new THREE.Color(theme.horizon), c = new THREE.Color();
  const col = [];
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = clamp(p.getY(i) / 500, 0, 1);
    c.copy(hor).lerp(top, Math.pow(t, 0.6));
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -1;
  return m;
}
