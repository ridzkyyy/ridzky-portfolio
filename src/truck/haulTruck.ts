import { BoxGeometry, CylinderGeometry, DodecahedronGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, PlaneGeometry, Shape, TorusGeometry } from 'three';
import { add, fuse, lettering, slab, type Materials } from './kit';

/** An off-highway mining truck. It faces +x, stands on y = 0, and is about 8 units long. */
export interface HaulTruck {
  root: Group;
  wheels: Group[];
  /** Parts that pull away from the frame when the truck is taken apart. */
  parts: { node: Group; away: [number, number, number] }[];
  tracker: [number, number, number];
  /** Where the dashcam looks out of the cab. */
  camera: [number, number, number];
}

export const WHEEL = 1.02;
const HALF = 2.05;

/** Fixed pseudo-random numbers, so the load looks the same on every visit. */
const rough = (i: number) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

export function buildHaulTruck(m: Materials): HaulTruck {
  const root = new Group();
  const parts: HaulTruck['parts'] = [];
  const part = (away: [number, number, number]) => {
    const node = new Group();
    root.add(node);
    parts.push({ node, away });
    return node;
  };

  // Frame, axles, tanks.
  const frame = part([0, 0, 0]);
  for (const z of [-0.6, 0.6]) add(frame, slab(6.2, 0.42, 0.26), m.dark, 0, 1.45, z);
  for (const x of [-2.7, -0.4, 1.2]) add(frame, slab(0.3, 0.34, 1.3), m.dark, x, 1.45, 0);
  for (const x of [-1.75, 2.15]) add(frame, new CylinderGeometry(0.3, 0.3, 2.6, 24).rotateX(Math.PI / 2), m.dark, x, WHEEL, 0);
  for (const s of [-1, 1]) {
    add(frame, slab(1.25, 0.8, 0.6, 0.2), m.paint, 0.35, 1.3, s * 1.2);
    // Hoist cylinders that lift the body.
    const ram = add(frame, new CylinderGeometry(0.1, 0.13, 1.5, 16), m.metal, -0.1, 1.95, s * 0.85);
    ram.rotation.z = 0.5;
  }

  // Wheels: one each side in front, two each side at the back.
  const wheels: Group[] = [];
  const tyre = new CylinderGeometry(WHEEL - 0.03, WHEEL - 0.03, 0.62, 48).rotateX(Math.PI / 2);
  const shoulder = new TorusGeometry(WHEEL - 0.15, 0.15, 12, 48);
  const lug = slab(0.13, 0.1, 0.6, 0.02);
  const rim = new CylinderGeometry(0.56, 0.56, 0.66, 32).rotateX(Math.PI / 2);
  const dish = new CylinderGeometry(0.42, 0.42, 0.69, 32).rotateX(Math.PI / 2);
  const cap = new CylinderGeometry(0.2, 0.24, 0.8, 20).rotateX(Math.PI / 2);
  const nut = new CylinderGeometry(0.035, 0.035, 0.7, 8).rotateX(Math.PI / 2);
  const axle = (x: number, zs: number[], away: [number, number, number]) => {
    const node = part(away);
    for (const z of zs) {
      const wheel = new Group();
      wheel.position.set(x, WHEEL, z);
      add(wheel, tyre, m.rubber, 0, 0, 0);
      add(wheel, shoulder, m.rubber, 0, 0, Math.sign(z) * 0.2);
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        add(wheel, lug, m.rubber, Math.cos(a) * (WHEEL - 0.03), Math.sin(a) * (WHEEL - 0.03), 0, false).rotation.z = a + Math.PI / 2;
      }
      add(wheel, rim, m.paint, 0, 0, 0);
      add(wheel, dish, m.dark, 0, 0, 0);
      add(wheel, cap, m.accent, 0, 0, 0);
      for (let i = 0; i < 10; i++) add(wheel, nut, m.metal, Math.cos((i * Math.PI) / 5) * 0.49, Math.sin((i * Math.PI) / 5) * 0.49, 0, false);
      fuse(wheel);
      node.add(wheel);
      wheels.push(wheel);
    }
  };
  axle(2.15, [1.62], [0.3, 0, 1.9]);
  axle(2.15, [-1.62], [0.3, 0, -1.9]);
  axle(-1.75, [1.72, 1.02], [-0.6, 0, 1.9]);
  axle(-1.75, [-1.72, -1.02], [-0.6, 0, -1.9]);

  // Nose: radiator, bumper, lamps, and the stairs a driver climbs.
  const nose = part([1.7, 0, 0]);
  add(nose, slab(1.5, 1.5, 1.75, 0.1), m.paint, 2.75, 1.85, 0);
  add(nose, slab(0.08, 1.15, 1.4, 0.03), m.dark, 3.5, 1.95, 0);
  for (let i = 0; i < 6; i++) add(nose, slab(0.05, 0.04, 1.3, 0.015), m.metal, 3.55, 1.5 + i * 0.18, 0, false);
  add(nose, slab(0.5, 0.42, 3.9, 0.1), m.paint, 3.5, 1.02, 0);
  for (const z of [-1.65, -1.3, 1.3, 1.65]) add(nose, slab(0.08, 0.2, 0.26, 0.04), m.lamp, 3.76, 1.04, z);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) add(nose, slab(0.3, 0.05, 0.5, 0.015), m.dark, 3.68 - i * 0.05, 1.3 + i * 0.22, s * 1.25, false);
    for (const e of [-0.27, 0.27]) add(nose, slab(0.05, 1.5, 0.05, 0.02), m.metal, 3.7, 1.95, s * 1.25 + e, false).rotation.z = 0.2;
  }

  // Deck, handrails, electrical cabinet, cab.
  const deck = part([1.7, 0.75, 0]);
  add(deck, slab(2.3, 0.13, 4.1, 0.04), m.dark, 2.45, 2.7, 0);
  const rail = (x: number, z: number, w: number, d: number) => {
    for (const y of [3.0, 3.28]) add(deck, slab(w, 0.045, d, 0.02), m.white, x, y, z, false);
  };
  rail(3.55, 0, 0.045, 4);
  for (const s of [-1, 1]) rail(3.1, s * 2, 0.9, 0.045);
  for (const z of [-2, -1, 0, 1, 2]) add(deck, slab(0.045, 0.58, 0.045, 0.02), m.white, 3.55, 3.0, z, false);
  add(deck, slab(1.2, 0.95, 1.2, 0.06), m.paint, 2.1, 3.25, -1.2);
  for (const y of [3.05, 3.2, 3.35, 3.5]) add(deck, slab(0.03, 0.05, 0.9, 0.01), m.dark, 2.71, y, -1.2, false);

  const cabZ = 1.05;
  const side = new Shape();
  side.moveTo(1.55, 2.78);
  side.lineTo(3.0, 2.78);
  side.lineTo(3.08, 3.25);
  side.lineTo(2.86, 4.12);
  side.lineTo(1.55, 4.12);
  side.closePath();
  add(deck, new ExtrudeGeometry(side, { depth: 1.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 4 }), m.paint, 0, 0, cabZ - 0.75);
  const lean = Math.atan2(0.22, 0.87);
  add(deck, slab(0.05, 0.74, 1.34, 0.03), m.glass, 3.045, 3.68, cabZ).rotation.z = lean;
  const pane = new Shape();
  pane.moveTo(1.75, 3.32);
  pane.lineTo(2.88, 3.32);
  pane.lineTo(2.72, 3.98);
  pane.lineTo(1.75, 3.98);
  pane.closePath();
  const window = new ExtrudeGeometry(pane, { depth: 0.02, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.01, bevelSegments: 2 });
  add(deck, window, m.glass, 0, 0, cabZ + 0.81);
  add(deck, window, m.glass, 0, 0, cabZ - 0.83);
  for (const s of [-1, 1]) {
    add(deck, slab(0.07, 0.5, 0.26, 0.03), m.dark, 3.5, 3.72, s * 2.15);
    add(deck, slab(0.05, 0.9, 0.05, 0.02), m.dark, 3.52, 3.3, s * 2.02);
  }
  add(deck, slab(0.12, 0.13, 0.24, 0.03), m.accent, 2.98, 4.0, cabZ);

  // Dump body: sloped floor, front wall, and the canopy that shields the cab.
  const body = part([-0.7, 1.55, 0]);
  const profile = new Shape();
  profile.moveTo(-4.35, 3.5);
  profile.lineTo(-4.0, 2.62);
  profile.lineTo(0.45, 2.12);
  profile.lineTo(1.12, 2.62);
  profile.lineTo(1.25, 4.5);
  profile.lineTo(-4.2, 4.12);
  profile.closePath();
  for (const s of [-1, 1]) {
    add(body, new ExtrudeGeometry(profile, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), m.paint, 0, 0, s * HALF - 0.04);
    for (const x of [-3.75, -3.15, 0.35, 0.9]) add(body, slab(0.16, 1.45 + (x + 4) * 0.08, 0.14, 0.04), m.paint, x, 3.3 + (x + 4) * 0.02, s * (HALF + 0.1));
    const top = add(body, slab(5.5, 0.17, 0.22, 0.05), m.paint, -1.48, 4.3, s * (HALF + 0.04));
    top.rotation.z = 0.0696;
  }
  const plate = (x0: number, y0: number, x1: number, y1: number, thick = 0.14) => {
    const mesh = add(body, slab(Math.hypot(x1 - x0, y1 - y0) + 0.06, thick, HALF * 2, 0.04), m.paint, (x0 + x1) / 2, (y0 + y1) / 2, 0);
    mesh.rotation.z = Math.atan2(y1 - y0, x1 - x0);
  };
  plate(-4.05, 2.66, 0.45, 2.16);
  plate(0.45, 2.16, 1.12, 2.66);
  plate(1.12, 2.66, 1.25, 4.5);
  plate(1.2, 4.5, 3.55, 4.62);
  for (const x of [1.8, 2.5, 3.2]) add(body, slab(0.12, 0.12, HALF * 2, 0.03), m.paint, x, 4.62 + (x - 1.2) * 0.05, 0);
  const number = lettering('RG 01', 2.7, 0.95);
  for (const s of [-1, 1]) {
    const sign = add(body, new PlaneGeometry(2.7, 0.95), number, -1.4, 3.35, s * (HALF + 0.085), false);
    if (s < 0) sign.rotation.y = Math.PI;
  }

  // Coal, heaped above the sides.
  const load = part([-0.7, 2.7, 0]);
  const heap = add(load, new IcosahedronGeometry(1, 5), m.coal, -1.55, 3.75, 0);
  const at = heap.geometry.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    // The same point is stored once per face, so the bump has to come from its position.
    const bump = 1 + 0.07 * Math.sin(x * 9 + z * 5) * Math.cos(z * 11 - y * 7);
    at.setXYZ(i, x * 2.55 * bump, y * 1.3 * bump, z * 1.88 * bump);
  }
  heap.geometry.computeVertexNormals();
  for (let i = 0; i < 46; i++) {
    const a = rough(i) * Math.PI * 2;
    const d = Math.sqrt(rough(i + 50)) * 0.82;
    const rock = add(load, new DodecahedronGeometry(0.13 + rough(i + 100) * 0.17), m.coal, -1.55 + Math.cos(a) * d * 2.5, 3.72 + Math.sqrt(1 - d * d) * 1.28, Math.sin(a) * d * 1.8);
    rock.rotation.set(i, i * 2, i * 3);
  }

  // The tracker every fleet system on the page starts from.
  const unit = part([0.6, 2.5, 0]);
  const [tx, ty] = [2.5, 4.72];
  add(unit, slab(0.72, 0.28, 0.54, 0.08), m.dark, tx, ty + 0.14, 0);
  add(unit, slab(0.46, 0.05, 0.32, 0.015), m.accent, tx, ty + 0.29, 0);
  add(unit, new CylinderGeometry(0.026, 0.035, 0.75, 10), m.dark, tx - 0.24, ty + 0.6, 0.14);
  add(unit, new BoxGeometry(0.9, 0.04, 0.7), m.metal, tx, ty, 0, false);

  parts.forEach(({ node }) => fuse(node));
  return { root, wheels, parts, tracker: [tx, ty + 0.3, 0], camera: [3.1, 4.0, cabZ] };
}
