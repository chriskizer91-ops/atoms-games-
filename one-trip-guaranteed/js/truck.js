// The pickup: dimensions, collision boxes, tie-down anchors and the mesh.
// Truck coordinates: +x forward, +y up, +z right. Origin = centre of the bed
// floor (top surface). The ground is FLOOR_H below that.
import { THREE } from './lib.js';

export const FLOOR_H = 0.9;
export const BED = { len: 2.5, wid: 1.7, wall: 0.5 };
export const AXLE_REAR = -0.1, AXLE_FRONT = 3.2, TRACK = 0.82;
const CAB = { x0: 1.31, x1: 3.0, top: 1.02, hw: 0.95 };
const HOOD = { x1: 4.05, top: 0.14 };

// Each box: [cx, cy, cz, hx, hy, hz, tag]
export function truckBoxes({ wallExtra = 0, tailgateDown = false }) {
  const hl = BED.len / 2 + 0.06, hw = BED.wid / 2, wh = BED.wall + wallExtra;
  const b = [
    [0, -0.05, 0, hl, 0.05, hw + 0.06, 'floor'],
    [0, wh / 2, -(hw + 0.03), hl, wh / 2, 0.03, 'wall'],
    [0, wh / 2, hw + 0.03, hl, wh / 2, 0.03, 'wall'],
    [BED.len / 2 + 0.03, BED.wall / 2, 0, 0.03, BED.wall / 2, hw, 'wall'],
    [-0.1, 0.09, -(hw - 0.07), 0.4, 0.09, 0.07, 'well'],
    [-0.1, 0.09, hw - 0.07, 0.4, 0.09, 0.07, 'well'],
    [(CAB.x0 + CAB.x1) / 2, (CAB.top - 0.45) / 2, 0, (CAB.x1 - CAB.x0) / 2, (CAB.top + 0.45) / 2, CAB.hw, 'cab'],
    [(CAB.x1 + HOOD.x1) / 2, (HOOD.top - 0.45) / 2, 0, (HOOD.x1 - CAB.x1) / 2, (HOOD.top + 0.45) / 2, CAB.hw - 0.02, 'cab'],
    [0, -0.3, 0, hl, 0.2, hw + 0.06, 'chassis'],
  ];
  if (tailgateDown) b.push([-(BED.len / 2 + 0.31), -0.03, 0, 0.25, 0.03, hw, 'floor']);
  else b.push([-(BED.len / 2 + 0.03), BED.wall / 2, 0, 0.03, BED.wall / 2, hw, 'wall']);
  return b;
}

export function truckAnchors({ wallExtra = 0, tailgateDown = false }) {
  const y = BED.wall + wallExtra + 0.02, z = BED.wid / 2 + 0.03;
  const a = [];
  for (const sz of [-1, 1]) for (const x of [-1.05, -0.35, 0.35, 1.05]) a.push([x, y, sz * z]);
  a.push([BED.len / 2 + 0.03, BED.wall + 0.02, 0]);
  a.push([CAB.x0 + 0.06, CAB.top + 0.03, -0.72]);
  a.push([CAB.x0 + 0.06, CAB.top + 0.03, 0.72]);
  a.push(tailgateDown ? [-(BED.len / 2 + 0.6), -0.1, 0] : [-(BED.len / 2 + 0.14), -0.22, 0]);
  return a.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
}

function doorSignTexture() {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#f3ead2'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#7a2b1c'; g.lineWidth = 10; g.strokeRect(10, 10, 492, 236);
  g.fillStyle = '#7a2b1c'; g.textAlign = 'center';
  g.font = '900 78px "Arial Black", Impact, sans-serif';
  g.fillText('ONE TRIP', 256, 96);
  g.font = '900 52px "Arial Black", Impact, sans-serif';
  g.fillText('GUARANTEED*', 256, 160);
  g.font = 'italic 24px Arial, sans-serif';
  g.fillStyle = '#4b3a2c';
  g.fillText('*not a guarantee', 256, 212);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildTruckMesh() {
  const root = new THREE.Group(); // follows the road
  const body = new THREE.Group(); // leans on the suspension
  root.add(body);
  const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const PAINT = mat('#3f8f8c'), PAINT2 = mat('#357a78'), PRIMER = mat('#8c8f8a'), RUST = mat('#8a4a2a');
  const DARK = mat('#26282c'), LINER = mat('#3a3d42'), CHROME = mat('#b9bec4'), WINDOW = mat('#243746');
  const add = (parent, m, sx, sy, sz, x, y, z, shadow = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const hl = BED.len / 2 + 0.06, hw = BED.wid / 2;
  // Bed
  add(body, LINER, hl * 2, 0.08, BED.wid + 0.12, 0, -0.04, 0);
  add(body, PAINT, hl * 2, BED.wall + 0.42, 0.06, 0, (BED.wall - 0.42) / 2, -(hw + 0.03));
  add(body, PAINT, hl * 2, BED.wall + 0.42, 0.06, 0, (BED.wall - 0.42) / 2, hw + 0.03);
  add(body, PAINT2, 0.06, BED.wall, BED.wid, BED.len / 2 + 0.03, BED.wall / 2, 0);
  add(body, LINER, 0.8, 0.18, 0.14, -0.1, 0.09, -(hw - 0.07));
  add(body, LINER, 0.8, 0.18, 0.14, -0.1, 0.09, hw - 0.07);
  add(body, DARK, hl * 2 - 0.1, 0.34, BED.wid, 0, -0.25, 0);
  // Fender flares and rust
  for (const sz of [-1, 1]) {
    add(body, PAINT2, 1.0, 0.1, 0.05, -0.1, -0.02, sz * (hw + 0.075));
    add(body, RUST, 0.34, 0.16, 0.012, -0.85, -0.28, sz * (hw + 0.062), false);
    add(body, RUST, 0.2, 0.1, 0.012, 0.75, -0.33, sz * (hw + 0.062), false);
  }
  // Tailgate (two poses)
  const gateUp = add(body, PAINT2, 0.06, BED.wall, BED.wid, -(BED.len / 2 + 0.03), BED.wall / 2, 0);
  const gateDown = add(body, PAINT2, 0.5, 0.06, BED.wid, -(BED.len / 2 + 0.31), -0.03, 0);
  gateDown.visible = false;
  // Cab
  const cabL = CAB.x1 - CAB.x0;
  add(body, PAINT, cabL, 0.78, CAB.hw * 2, CAB.x0 + cabL / 2, -0.06, 0);
  add(body, PAINT, cabL - 0.3, CAB.top - 0.33, CAB.hw * 2 - 0.1, CAB.x0 + cabL / 2 - 0.1, (CAB.top + 0.33) / 2, 0);
  add(body, WINDOW, 0.02, 0.42, 1.4, CAB.x0 + 0.04, 0.68, 0, false);
  add(body, WINDOW, 0.02, 0.46, 1.6, CAB.x1 - 0.24, 0.66, 0, false);
  for (const sz of [-1, 1]) {
    add(body, WINDOW, cabL - 0.62, 0.4, 0.02, CAB.x0 + cabL / 2 - 0.1, 0.68, sz * (CAB.hw - 0.045), false);
    add(body, DARK, 0.1, 0.14, 0.2, CAB.x1 - 0.3, 0.42, sz * (CAB.hw + 0.1));
  }
  // Mismatched primer door with the company sign
  add(body, PRIMER, 1.0, 0.7, 0.012, CAB.x0 + cabL / 2 - 0.05, -0.06, CAB.hw + 0.007, false);
  add(body, RUST, 0.3, 0.12, 0.012, CAB.x0 + 0.3, -0.36, -(CAB.hw + 0.007), false);
  const signMat = new THREE.MeshLambertMaterial({ map: doorSignTexture() });
  for (const sz of [-1, 1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.4), signMat);
    sign.position.set(CAB.x0 + cabL / 2 - 0.05, -0.04, sz * (CAB.hw + 0.016));
    sign.rotation.y = sz > 0 ? 0 : Math.PI;
    body.add(sign);
  }
  // Hood, grille, bumpers, lights
  const hoodL = HOOD.x1 - CAB.x1;
  add(body, PAINT, hoodL, HOOD.top + 0.45, CAB.hw * 2 - 0.04, CAB.x1 + hoodL / 2, (HOOD.top - 0.45) / 2, 0);
  add(body, DARK, 0.03, 0.26, 1.2, HOOD.x1 + 0.01, -0.1, 0, false);
  add(body, CHROME, 0.14, 0.16, CAB.hw * 2 + 0.06, HOOD.x1 + 0.06, -0.4, 0);
  add(body, CHROME, 0.14, 0.14, BED.wid + 0.2, -(BED.len / 2 + 0.14), -0.36, 0);
  const lampOn = new THREE.MeshBasicMaterial({ color: '#fff3c4' });
  const brakeMat = new THREE.MeshBasicMaterial({ color: '#7a1512' });
  for (const sz of [-1, 1]) {
    add(body, lampOn, 0.03, 0.14, 0.26, HOOD.x1 + 0.012, -0.08, sz * 0.72, false);
    add(body, brakeMat, 0.03, 0.2, 0.1, -(BED.len / 2 + 0.065), 0.05, sz * (hw + 0.01), false);
  }
  // Stake sides (upgrade)
  const stakes = new THREE.Group();
  const WOODM = mat('#9a6b3f');
  for (const sz of [-1, 1]) {
    for (const x of [-1.2, -0.4, 0.4, 1.2]) add(stakes, WOODM, 0.07, 0.42, 0.05, x, BED.wall + 0.2, sz * (hw + 0.03));
    add(stakes, WOODM, hl * 2, 0.1, 0.03, 0, BED.wall + 0.14, sz * (hw + 0.035));
    add(stakes, WOODM, hl * 2, 0.1, 0.03, 0, BED.wall + 0.34, sz * (hw + 0.035));
  }
  stakes.visible = false;
  body.add(stakes);
  // Wheels stay with the road, not the body.
  const wheelGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.28, 18); wheelGeo.rotateX(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.3, 10); hubGeo.rotateX(Math.PI / 2);
  const wheels = [];
  for (const x of [AXLE_REAR, AXLE_FRONT]) for (const sz of [-1, 1]) {
    const w = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, DARK); tire.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, CHROME);
    const nut = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.31), DARK);
    w.add(tire, hub, nut);
    w.position.set(x, -FLOOR_H + 0.4, sz * TRACK);
    root.add(w);
    wheels.push(w);
  }
  const cargoGroup = new THREE.Group();
  body.add(cargoGroup);
  const anchorGroup = new THREE.Group();
  body.add(anchorGroup);
  return { root, body, cargoGroup, anchorGroup, gateUp, gateDown, stakes, wheels, brakeMat };
}
