// Furniture catalog. Every item is a handful of simple parts (boxes, cylinders,
// balls). A part can be a collider, a visual, or both. Part coordinates are in
// metres with y = 0 at the bottom of the item as it normally stands; the
// builder recentres everything on the bounding-box centre.
import { THREE } from './lib.js';

const CARD = '#c79f66', TAPE = '#ead9ae', WOOD = '#8a5a35', WOOD_L = '#b07a48', WOOD_D = '#5b3a22';
const WHITE = '#e9e7e1', STEEL = '#aab0b5', BLACK = '#22242a', GLASS = '#7fb7d6';

const box = (sx, sy, sz, x, y, z, color, o = {}) => ({ shape: 'box', size: [sx, sy, sz], pos: [x, y, z], color, ...o });
const cyl = (r, h, x, y, z, color, o = {}) => ({ shape: 'cyl', size: [r, h], pos: [x, y, z], color, ...o });
const ball = (r, x, y, z, color, o = {}) => ({ shape: 'ball', size: [r], pos: [x, y, z], color, ...o });
const V = { c: false }; // visual only
const C = { v: false }; // collider only

function carton(sx, sy, sz, label, color = CARD) {
  return [
    box(sx, sy, sz, 0, sy / 2, 0, color, { label }),
    box(sx + 0.006, 0.008, 0.07, 0, sy + 0.001, 0, TAPE, V),
  ];
}
function legs4(lx, lz, h, t, color) {
  const out = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push(box(t, h, t, sx * lx, h / 2, sz * lz, color));
  return out;
}
function sofa(len, fabric, cushion) {
  const d = 0.85;
  const n = len > 1.2 ? 2 : 1;
  const parts = [
    box(len, 0.42, d, 0, 0.21, 0, fabric, C),
    box(len, 0.34, d, 0, 0.17, 0, fabric, V),
    box(len, 0.4, 0.22, 0, 0.62, -(d / 2 - 0.11), fabric),
    box(0.2, 0.22, d - 0.22, -(len / 2 - 0.1), 0.53, 0.11, fabric),
    box(0.2, 0.22, d - 0.22, len / 2 - 0.1, 0.53, 0.11, fabric),
  ];
  const cw = (len - 0.44) / n;
  for (let i = 0; i < n; i++) {
    parts.push(box(cw - 0.03, 0.09, d - 0.26, -(len - 0.4) / 2 + cw * (i + 0.5) - 0.02, 0.375, 0.1, cushion, V));
  }
  return parts;
}

// cls: 'fragile' | 'normal' | 'sturdy' | 'soft'
export const ITEMS = {
  boxS: { name: 'Small box', mass: 8, value: 40, cls: 'normal', parts: carton(0.4, 0.35, 0.4, 'MISC') },
  boxM: { name: 'Medium box', mass: 12, value: 60, cls: 'normal', parts: carton(0.5, 0.45, 0.5, 'STUFF') },
  boxL: { name: 'Large box', mass: 15, value: 80, cls: 'normal', parts: carton(0.6, 0.5, 0.6, 'BEDROOM') },
  boxBooks: { name: 'Box of books', mass: 24, value: 70, cls: 'sturdy', parts: carton(0.4, 0.35, 0.4, 'BOOKS', '#b98f58') },
  boxFragile: { name: 'Box of dishes', mass: 11, value: 160, cls: 'fragile', parts: carton(0.5, 0.4, 0.5, 'FRAGILE', '#d3b07a') },
  boxWardrobe: { name: 'Wardrobe box', mass: 14, value: 110, cls: 'normal', parts: carton(0.55, 1.15, 0.5, 'CLOTHES') },

  mattressTwin: {
    name: 'Twin mattress', mass: 18, value: 200, cls: 'soft',
    parts: [box(1.9, 0.22, 1.0, 0, 0.11, 0, '#e6e2d6'), box(1.91, 0.03, 1.01, 0, 0.11, 0, '#9fb4c9', V)],
  },
  mattressQueen: {
    name: 'Queen mattress', mass: 27, value: 450, cls: 'soft',
    parts: [box(2.0, 0.26, 1.5, 0, 0.13, 0, '#ece8dc'), box(2.01, 0.03, 1.51, 0, 0.13, 0, '#c9a3a3', V)],
  },
  headboard: {
    name: 'Headboard', mass: 14, value: 180, cls: 'normal',
    parts: [box(1.55, 0.95, 0.07, 0, 0.525, 0, WOOD), box(0.08, 0.1, 0.3, -0.7, 0.05, 0, WOOD_D), box(0.08, 0.1, 0.3, 0.7, 0.05, 0, WOOD_D)],
  },
  couch: { name: 'Couch', mass: 42, value: 600, cls: 'soft', parts: sofa(1.9, '#6f8f7a', '#87a892') },
  loveseat: { name: 'Loveseat', mass: 30, value: 420, cls: 'soft', parts: sofa(1.4, '#a8705a', '#c08a72') },
  armchair: { name: 'Armchair', mass: 22, value: 250, cls: 'soft', parts: sofa(0.9, '#4f6fa8', '#6a8bc4') },
  dresser: {
    name: 'Dresser', mass: 45, value: 350, cls: 'sturdy',
    parts: [
      box(1.1, 0.85, 0.5, 0, 0.425, 0, WOOD),
      ...[0.16, 0.43, 0.7].map((y) => box(1.0, 0.22, 0.02, 0, y, 0.25, WOOD_L, V)),
      ...[0.16, 0.43, 0.7].flatMap((y) => [box(0.06, 0.03, 0.03, -0.25, y, 0.265, STEEL, V), box(0.06, 0.03, 0.03, 0.25, y, 0.265, STEEL, V)]),
    ],
  },
  bookshelf: {
    name: 'Bookshelf', mass: 28, value: 180, cls: 'normal',
    parts: [
      box(0.8, 1.8, 0.3, 0, 0.9, 0, WOOD_L, C),
      box(0.8, 1.8, 0.02, 0, 0.9, -0.14, WOOD_D, V),
      box(0.03, 1.8, 0.3, -0.385, 0.9, 0, WOOD_L, V), box(0.03, 1.8, 0.3, 0.385, 0.9, 0, WOOD_L, V),
      ...[0.015, 0.45, 0.9, 1.35, 1.785].map((y) => box(0.8, 0.03, 0.3, 0, y, 0, WOOD_L, V)),
    ],
  },
  table: {
    name: 'Dining table', mass: 26, value: 300, cls: 'normal',
    parts: [box(1.4, 0.05, 0.85, 0, 0.735, 0, WOOD_L), ...legs4(0.62, 0.36, 0.71, 0.07, WOOD)],
  },
  chair: {
    name: 'Dining chair', mass: 5, value: 60, cls: 'normal',
    parts: [box(0.42, 0.04, 0.42, 0, 0.45, 0, WOOD_L), box(0.42, 0.46, 0.04, 0, 0.7, -0.19, WOOD), ...legs4(0.18, 0.18, 0.43, 0.05, WOOD)],
  },
  desk: {
    name: 'Desk', mass: 24, value: 220, cls: 'normal',
    parts: [
      box(1.2, 0.04, 0.6, 0, 0.74, 0, '#d9d2c3'),
      box(0.04, 0.72, 0.56, -0.56, 0.36, 0, '#bfb7a6'), box(0.04, 0.72, 0.56, 0.56, 0.36, 0, '#bfb7a6'),
      box(1.08, 0.3, 0.03, 0, 0.55, -0.26, '#bfb7a6'),
    ],
  },
  fridge: {
    name: 'Refrigerator', mass: 85, value: 900, cls: 'sturdy',
    parts: [
      box(0.7, 1.7, 0.7, 0, 0.85, 0, WHITE),
      box(0.66, 0.012, 0.012, 0, 1.15, 0.352, STEEL, V),
      box(0.03, 0.35, 0.03, -0.27, 0.9, 0.365, STEEL, V), box(0.03, 0.25, 0.03, -0.27, 1.36, 0.365, STEEL, V),
    ],
  },
  miniFridge: {
    name: 'Mini fridge', mass: 24, value: 150, cls: 'sturdy',
    parts: [box(0.5, 0.8, 0.5, 0, 0.4, 0, '#2f3238'), box(0.03, 0.3, 0.03, -0.19, 0.5, 0.262, STEEL, V)],
  },
  washer: {
    name: 'Washing machine', mass: 70, value: 500, cls: 'sturdy',
    parts: [
      box(0.6, 0.85, 0.6, 0, 0.425, 0, WHITE),
      cyl(0.19, 0.02, 0, 0.42, 0.3, '#3a4a5c', { ...V, axis: 'z' }),
      box(0.56, 0.08, 0.012, 0, 0.78, 0.302, '#c9ccd0', V),
    ],
  },
  microwave: {
    name: 'Microwave', mass: 13, value: 100, cls: 'normal',
    parts: [box(0.5, 0.3, 0.38, 0, 0.15, 0, '#d8d8d4'), box(0.32, 0.22, 0.012, -0.06, 0.15, 0.192, '#2a2d33', V)],
  },
  tv: {
    name: 'Flat-screen TV', mass: 11, value: 700, cls: 'fragile',
    parts: [
      box(1.1, 0.64, 0.06, 0, 0.4, 0, BLACK),
      box(1.04, 0.58, 0.012, 0, 0.4, 0.03, '#3b5d7a', V),
      box(0.1, 0.08, 0.05, 0, 0.05, 0, BLACK, V),
      box(0.46, 0.03, 0.24, 0, 0.015, 0, BLACK),
    ],
  },
  lamp: {
    name: 'Floor lamp', mass: 4, value: 80, cls: 'fragile',
    parts: [
      cyl(0.15, 0.04, 0, 0.02, 0, '#5c5148'),
      box(0.04, 1.34, 0.04, 0, 0.71, 0, '#5c5148', C), cyl(0.018, 1.34, 0, 0.71, 0, '#5c5148', V),
      cyl(0.17, 0.26, 0, 1.5, 0, '#f1dfae'),
    ],
  },
  plant: {
    name: 'Ferdinand the ficus', mass: 9, value: 60, cls: 'fragile',
    parts: [
      cyl(0.17, 0.3, 0, 0.15, 0, '#b5613c'),
      cyl(0.025, 0.3, 0, 0.42, 0, '#6b4a2b', V),
      ball(0.27, 0, 0.72, 0, '#4f9a4a'),
      ball(0.17, 0.16, 0.9, 0.05, '#5fae56', V), ball(0.15, -0.14, 0.86, -0.08, '#458c42', V),
    ],
  },
  aquarium: {
    name: 'Fish tank (occupied)', mass: 32, value: 520, cls: 'fragile',
    parts: [
      box(0.8, 0.45, 0.35, 0, 0.225, 0, GLASS, { opacity: 0.45 }),
      box(0.82, 0.03, 0.37, 0, 0.015, 0, BLACK, V), box(0.82, 0.03, 0.37, 0, 0.44, 0, BLACK, V),
      box(0.76, 0.05, 0.31, 0, 0.055, 0, '#d9c58f', V),
      box(0.09, 0.04, 0.02, -0.15, 0.25, 0.02, '#f08030', V), box(0.07, 0.035, 0.02, 0.2, 0.18, -0.05, '#f0c030', V),
    ],
  },
  mirror: {
    name: 'Antique mirror', mass: 9, value: 240, cls: 'fragile', lay: true,
    parts: [box(0.6, 1.5, 0.04, 0, 0.75, 0, '#b8963e'), box(0.5, 1.4, 0.012, 0, 0.75, 0.02, '#cfe4ec', V)],
  },
  clock: {
    name: 'Grandfather clock', mass: 40, value: 1200, cls: 'fragile',
    parts: [
      box(0.5, 0.2, 0.34, 0, 0.1, 0, WOOD_D),
      box(0.42, 1.3, 0.28, 0, 0.85, 0, WOOD_D),
      box(0.5, 0.4, 0.34, 0, 1.7, 0, WOOD_D),
      cyl(0.15, 0.02, 0, 1.7, 0.17, '#efe6cf', { ...V, axis: 'z' }),
      box(0.2, 0.8, 0.012, 0, 0.9, 0.142, '#d7c27a', V),
    ],
  },
  vase: {
    name: 'Ming vase (allegedly)', mass: 4, value: 1500, cls: 'fragile',
    parts: [
      cyl(0.14, 0.5, 0, 0.25, 0, '#e9eef5', C),
      cyl(0.09, 0.08, 0, 0.04, 0, '#e9eef5', V), cyl(0.14, 0.26, 0, 0.21, 0, '#dfe8f4', V),
      cyl(0.07, 0.12, 0, 0.4, 0, '#e9eef5', V), cyl(0.1, 0.04, 0, 0.48, 0, '#3d62a8', V),
      cyl(0.142, 0.05, 0, 0.2, 0, '#3d62a8', V),
    ],
  },
  piano: {
    name: 'Upright piano', mass: 170, value: 3200, cls: 'normal',
    parts: [
      box(1.45, 1.15, 0.38, 0, 0.575, -0.14, '#1d1b1c'),
      box(1.45, 0.14, 0.28, 0, 0.72, 0.19, '#1d1b1c'),
      box(1.3, 0.02, 0.16, 0, 0.8, 0.22, '#f3efe4', V),
      box(0.08, 0.65, 0.08, -0.68, 0.325, 0.27, '#1d1b1c'), box(0.08, 0.65, 0.08, 0.68, 0.325, 0.27, '#1d1b1c'),
    ],
  },
  rug: {
    name: 'Rolled-up rug', mass: 10, value: 140, cls: 'soft',
    parts: [cyl(0.13, 2.0, 0, 0.13, 0, '#8d3b3b', { axis: 'x' }), cyl(0.132, 0.06, -0.5, 0.13, 0, '#e2cf9c', { ...V, axis: 'x' }), cyl(0.132, 0.06, 0.5, 0.13, 0, '#e2cf9c', { ...V, axis: 'x' })],
  },
  guitar: {
    name: 'Guitar case', mass: 5, value: 420, cls: 'fragile',
    parts: [box(1.05, 0.13, 0.38, 0, 0.065, 0, '#2b2622'), box(0.2, 0.02, 0.03, 0, 0.065, 0.2, STEEL, V)],
  },
  bike: {
    name: 'Bicycle', mass: 12, value: 350, cls: 'normal',
    parts: [
      box(1.65, 0.68, 0.08, 0, 0.34, 0, '#c33', C), box(0.1, 0.3, 0.52, 0.5, 0.86, 0, '#333', C),
      { shape: 'torus', size: [0.31, 0.025], pos: [-0.5, 0.335, 0], color: '#222', c: false },
      { shape: 'torus', size: [0.31, 0.025], pos: [0.5, 0.335, 0], color: '#222', c: false },
      box(0.62, 0.04, 0.04, 0, 0.62, 0, '#c8362e', V),
      box(0.04, 0.42, 0.04, -0.18, 0.5, 0, '#c8362e', { ...V, rot: [0, 0, 0.35] }),
      box(0.04, 0.5, 0.04, 0.34, 0.5, 0, '#c8362e', { ...V, rot: [0, 0, -0.35] }),
      box(0.04, 0.04, 0.5, 0.5, 0.98, 0, '#333', V), box(0.2, 0.04, 0.1, -0.28, 0.74, 0, '#222', V),
    ],
  },
  grill: {
    name: 'Charcoal grill', mass: 14, value: 130, cls: 'normal',
    parts: [
      ball(0.27, 0, 0.78, 0, '#23262b'),
      box(0.46, 0.55, 0.46, 0, 0.275, 0, '#888', C),
      ...[[-0.2, -0.18], [0.2, -0.18], [0, 0.22]].map(([x, z]) => cyl(0.015, 0.6, x, 0.3, z, STEEL, V)),
    ],
  },
  filing: {
    name: 'Filing cabinet', mass: 38, value: 160, cls: 'sturdy',
    parts: [box(0.45, 1.3, 0.6, 0, 0.65, 0, '#7d8790'), ...[0.22, 0.65, 1.08].map((y) => box(0.39, 0.36, 0.012, 0, y, 0.302, '#929ca6', V))],
  },
  speaker: {
    name: 'Tower speaker', mass: 13, value: 220, cls: 'normal',
    parts: [box(0.26, 0.95, 0.3, 0, 0.475, 0, '#2a2a2e'), cyl(0.09, 0.012, 0, 0.3, 0.151, '#55585e', { ...V, axis: 'z' }), cyl(0.06, 0.012, 0, 0.66, 0.151, '#55585e', { ...V, axis: 'z' })],
  },
  gnome: {
    name: 'Gary the gnome', mass: 3, value: 95, cls: 'fragile',
    parts: [
      cyl(0.1, 0.38, 0, 0.19, 0, '#3f6fb5', C),
      cyl(0.1, 0.22, 0, 0.11, 0, '#3f6fb5', V), ball(0.075, 0, 0.27, 0, '#e8b796', V),
      { shape: 'cone', size: [0.08, 0.16], pos: [0, 0.4, 0], color: '#c8362e', c: false },
      box(0.1, 0.07, 0.03, 0, 0.21, 0.085, '#f2f2f2', V),
    ],
  },
  kayak: {
    name: 'Kayak', mass: 22, value: 480, cls: 'normal',
    parts: [box(3.0, 0.3, 0.62, 0, 0.15, 0, '#e8842c'), box(0.7, 0.02, 0.36, 0, 0.3, 0, '#2b2622', V), box(0.5, 0.26, 0.4, -1.55, 0.17, 0, '#e8842c', V), box(0.5, 0.26, 0.4, 1.55, 0.17, 0, '#e8842c', V)],
  },
};

// v0: impact speed (m/s) an item shrugs off. vb: extra impact speed that destroys it.
const CLS = {
  fragile: { toughMin: 380, toughG: 3.4, v0: 0.6, vb: 2.8, tag: 'FRAGILE' },
  normal: { toughMin: 1200, toughG: 5, v0: 1.8, vb: 6, tag: '' },
  sturdy: { toughMin: 3000, toughG: 7, v0: 2.6, vb: 12, tag: 'STURDY' },
  soft: { toughMin: Infinity, toughG: 0, v0: 99, vb: 1, tag: 'SOFT' },
};

export function itemStats(key) {
  const def = ITEMS[key];
  const c = CLS[def.cls];
  return {
    tough: Math.max(c.toughMin, c.toughG * def.mass * 9.81),
    v0: c.v0, vb: c.vb,
    // What the client charges you if it does not survive (half the sticker price).
    value: Math.round((def.value * 0.5) / 5) * 5,
    soft: def.cls === 'soft',
    tag: c.tag,
  };
}

// ---------------------------------------------------------------- geometry

const geoCache = new Map();
function geometryFor(p) {
  const key = p.shape + ':' + p.size.join(',') + ':' + (p.axis || '');
  let g = geoCache.get(key);
  if (g) return g;
  if (p.shape === 'box') g = new THREE.BoxGeometry(p.size[0], p.size[1], p.size[2]);
  else if (p.shape === 'cyl') g = new THREE.CylinderGeometry(p.size[0], p.size[0], p.size[1], 14);
  else if (p.shape === 'ball') g = new THREE.IcosahedronGeometry(p.size[0], 1);
  else if (p.shape === 'cone') g = new THREE.ConeGeometry(p.size[0], p.size[1], 10);
  else if (p.shape === 'torus') g = new THREE.TorusGeometry(p.size[0], p.size[1], 6, 18);
  if (p.shape === 'cyl' && p.axis === 'x') g.rotateZ(Math.PI / 2);
  if (p.shape === 'cyl' && p.axis === 'z') g.rotateX(Math.PI / 2);
  geoCache.set(key, g);
  return g;
}

const labelCache = new Map();
function labelTexture(text) {
  let t = labelCache.get(text);
  if (t) return t;
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, 256, 128);
  g.fillStyle = text === 'FRAGILE' ? '#b3261e' : '#4a3520';
  g.font = '900 44px "Arial Black", Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 60, 236);
  if (text === 'FRAGILE') { g.lineWidth = 6; g.strokeStyle = '#b3261e'; g.strokeRect(8, 20, 240, 80); }
  t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  labelCache.set(text, t);
  return t;
}

// Extent of a part along each axis (ignores per-part rotation; only used to recentre).
function partHalf(p) {
  if (p.shape === 'box') return [p.size[0] / 2, p.size[1] / 2, p.size[2] / 2];
  if (p.shape === 'cyl') {
    const r = p.size[0], h = p.size[1] / 2;
    return p.axis === 'x' ? [h, r, r] : p.axis === 'z' ? [r, r, h] : [r, h, r];
  }
  if (p.shape === 'ball') return [p.size[0], p.size[0], p.size[0]];
  if (p.shape === 'cone') return [p.size[0], p.size[1] / 2, p.size[0]];
  return [p.size[0], p.size[0], 0.05];
}
function partVolume(p) {
  if (p.shape === 'box') return p.size[0] * p.size[1] * p.size[2];
  if (p.shape === 'cyl') return Math.PI * p.size[0] * p.size[0] * p.size[1];
  return (4 / 3) * Math.PI * p.size[0] ** 3;
}

const layoutCache = new Map();
// Collider layout of an item: parts recentred on the bounding box of the colliders.
export function itemLayout(key) {
  let L = layoutCache.get(key);
  if (L) return L;
  const def = ITEMS[key];
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of def.parts) {
    if (p.c === false) continue;
    const h = partHalf(p);
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], p.pos[i] - h[i]);
      max[i] = Math.max(max[i], p.pos[i] + h[i]);
    }
  }
  const center = [0, 1, 2].map((i) => (min[i] + max[i]) / 2);
  const half = [0, 1, 2].map((i) => (max[i] - min[i]) / 2);
  const cols = def.parts.filter((p) => p.c !== false);
  const totalVol = cols.reduce((s, p) => s + partVolume(p) * (p.w || 1), 0);
  L = {
    center, half,
    radius: Math.hypot(half[0], half[2]),
    colliders: cols.map((p) => ({
      shape: p.shape, size: p.size, axis: p.axis,
      pos: [p.pos[0] - center[0], p.pos[1] - center[1], p.pos[2] - center[2]],
      mass: (def.mass * partVolume(p) * (p.w || 1)) / totalVol,
    })),
  };
  layoutCache.set(key, L);
  return L;
}

export function buildItemMesh(key, rng = Math.random) {
  const def = ITEMS[key];
  const L = itemLayout(key);
  const group = new THREE.Group();
  const tint = 1 + (rng() - 0.5) * 0.1;
  const mats = [];
  for (const p of def.parts) {
    if (p.v === false) continue;
    const color = new THREE.Color(p.color).multiplyScalar(tint);
    const mat = new THREE.MeshLambertMaterial({ color });
    if (p.opacity) { mat.transparent = true; mat.opacity = p.opacity; }
    mat.userData.base = color.clone();
    mats.push(mat);
    const m = new THREE.Mesh(geometryFor(p), mat);
    m.position.set(p.pos[0] - L.center[0], p.pos[1] - L.center[1], p.pos[2] - L.center[2]);
    if (p.rot) m.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    m.castShadow = !p.opacity;
    m.receiveShadow = true;
    group.add(m);
    if (p.label) {
      const tex = labelTexture(p.label);
      const lm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
      const w = Math.min(p.size[0], p.size[2]) * 0.86, h = w * 0.5;
      for (const [dz, ry] of [[p.size[2] / 2 + 0.003, 0], [-p.size[2] / 2 - 0.003, Math.PI]]) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lm);
        pl.position.set(m.position.x, m.position.y, m.position.z + dz);
        pl.rotation.y = ry;
        group.add(pl);
      }
    }
  }
  group.userData.mats = mats;
  // Wireframe box shown while the item is being carried.
  const hb = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(L.half[0] * 2 + 0.04, L.half[1] * 2 + 0.04, L.half[2] * 2 + 0.04)),
    new THREE.LineBasicMaterial({ color: 0xffe066 }),
  );
  hb.visible = false;
  group.add(hb);
  group.userData.outline = hb;
  return group;
}

const DARK = new THREE.Color('#3a3432');
export function tintItemDamage(group, hp) {
  const t = (1 - Math.max(0, hp)) * 0.62;
  for (const m of group.userData.mats) m.color.copy(m.userData.base).lerp(DARK, t);
}
