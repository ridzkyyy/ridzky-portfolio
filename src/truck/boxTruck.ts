import { BoxGeometry, CylinderGeometry, ExtrudeGeometry, Group, PlaneGeometry, Shape, TorusGeometry } from 'three';
import { add, fuse, lettering, slab, type Materials } from './kit';

/** The delivery truck for school meals. It faces +x and stands on y = 0. */
export interface BoxTruck {
  root: Group;
  roof: Group;
  /** Hinged along its bottom edge. */
  sideWall: Group;
}

const BOX = { x0: -3.75, x1: 1.05, y0: 1.05, y1: 3.6, half: 1.18 };
const CAB_HALF = 1.08;

export function buildBoxTruck(m: Materials): BoxTruck {
  const { white: body, white: panel, inner, dark, rubber, metal, glass, accent, lamp } = m;
  const root = new Group();
  const groups: Group[] = [];
  const part = () => {
    const node = new Group();
    root.add(node);
    return node;
  };

  // Chassis: rails, tank, underrun bar, mudguards.
  const chassis = part();
  for (const z of [-0.45, 0.45]) add(chassis, slab(6.7, 0.24, 0.16), dark, -0.35, 0.86, z);
  for (const x of [-3.2, -1.2, 0.6]) add(chassis, new BoxGeometry(0.16, 0.18, 0.9), dark, x, 0.86, 0);
  for (const z of [-0.85, 0.85]) add(chassis, slab(1.15, 0.5, 0.44, 0.14), metal, -0.1, 0.72, z);
  add(chassis, slab(0.14, 0.2, 2.1), dark, -3.72, 0.62, 0);
  for (const z of [-0.88, 0.88]) add(chassis, slab(0.1, 0.16, 0.34, 0.03), accent, -3.8, 0.84, z);

  // Wheels: single in front, double at the back.
  const tyre = new CylinderGeometry(0.52, 0.52, 0.3, 40).rotateX(Math.PI / 2);
  const shoulder = new TorusGeometry(0.45, 0.075, 12, 40);
  const rim = new CylinderGeometry(0.3, 0.3, 0.32, 28).rotateX(Math.PI / 2);
  const hub = new CylinderGeometry(0.1, 0.12, 0.38, 16).rotateX(Math.PI / 2);
  const nut = new CylinderGeometry(0.028, 0.028, 0.35, 8).rotateX(Math.PI / 2);
  const axle = (x: number, zs: number[]) => {
    const node = part();
    for (const z of zs) {
      const wheel = new Group();
      wheel.position.set(x, 0.52, z);
      add(wheel, tyre, rubber, 0, 0, 0);
      add(wheel, shoulder, rubber, 0, 0, Math.sign(z) * 0.11);
      add(wheel, rim, metal, 0, 0, 0);
      add(wheel, hub, accent, 0, 0, 0);
      for (let i = 0; i < 6; i++) add(wheel, nut, dark, Math.cos((i * Math.PI) / 3) * 0.2, Math.sin((i * Math.PI) / 3) * 0.2, 0, false);
      node.add(wheel);
    }
  };
  axle(2.3, [0.92]);
  axle(2.3, [-0.92]);
  axle(-2.35, [0.95, 0.6]);
  axle(-2.35, [-0.95, -0.6]);

  // Cab: a side profile pushed across the width, rounded on every edge.
  const cab = part();
  const side = new Shape();
  side.moveTo(1.34, 0.78);
  side.lineTo(3.12, 0.78);
  side.quadraticCurveTo(3.3, 0.8, 3.3, 1.0);
  side.lineTo(3.28, 1.72);
  side.lineTo(3.0, 2.82);
  side.quadraticCurveTo(2.94, 3.0, 2.72, 3.0);
  side.lineTo(1.34, 3.0);
  side.closePath();
  const bevel = 0.08;
  const shell = new ExtrudeGeometry(side, { depth: (CAB_HALF - bevel) * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 10 });
  add(cab, shell, body, 0, 0, -(CAB_HALF - bevel));
  const lean = Math.atan2(3.28 - 3.0, 2.82 - 1.72);
  add(cab, slab(0.06, 0.98, 1.86, 0.03), glass, 3.225, 2.28, 0).rotation.z = lean;
  for (const z of [-0.45, 0.35]) {
    const wiper = add(cab, new BoxGeometry(0.02, 0.5, 0.03), dark, 3.33, 2.02, z, false);
    wiper.rotation.set(0.5, 0, lean);
  }
  const pane = new Shape();
  pane.moveTo(1.72, 1.86);
  pane.lineTo(2.98, 1.86);
  pane.lineTo(2.78, 2.7);
  pane.lineTo(1.72, 2.7);
  pane.closePath();
  const window = new ExtrudeGeometry(pane, { depth: 0.02, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.012, bevelSegments: 2 });
  for (const s of [-1, 1]) {
    add(cab, window, glass, 0, 0, s * CAB_HALF - 0.005 - (s < 0 ? 0.02 : 0));
    add(cab, new BoxGeometry(0.02, 1.95, 0.012), dark, 1.62, 1.8, s * (CAB_HALF + 0.004), false);
    add(cab, slab(0.24, 0.06, 0.05, 0.02), dark, 1.86, 1.66, s * (CAB_HALF + 0.02));
    add(cab, slab(1.75, 0.13, 0.03, 0.01), accent, 2.36, 1.42, s * (CAB_HALF + 0.006));
    add(cab, slab(0.08, 0.56, 0.3, 0.04), dark, 3.2, 2.32, s * (CAB_HALF + 0.3));
    add(cab, slab(0.05, 0.05, 0.3, 0.02), dark, 3.14, 2.58, s * (CAB_HALF + 0.12));
    add(cab, slab(0.08, 0.24, 0.42, 0.05), lamp, 3.35, 1.06, s * 0.74);
    add(cab, slab(0.5, 0.1, 0.28), dark, 1.75, 0.68, s * 0.94);
  }
  add(cab, slab(0.06, 0.44, 0.98, 0.03), dark, 3.36, 1.24, 0);
  for (const y of [1.12, 1.24, 1.36]) add(cab, slab(0.05, 0.035, 0.92, 0.015), metal, 3.39, y, 0, false);
  add(cab, slab(0.26, 0.32, 2.2, 0.08), accent, 3.26, 0.68, 0);
  add(cab, slab(0.05, 0.13, 0.46, 0.02), panel, 3.4, 0.68, 0, false);
  // Dashcam behind the windscreen, and the deflector that carries the cab line up to the box.
  add(cab, slab(0.1, 0.14, 0.22, 0.03), accent, 3.16, 2.68, 0);
  const wedge = new Shape();
  wedge.moveTo(1.4, 3.02);
  wedge.lineTo(2.62, 3.02);
  wedge.quadraticCurveTo(2.0, 3.12, 1.4, 3.56);
  wedge.closePath();
  add(cab, new ExtrudeGeometry(wedge, { depth: 1.7, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }), body, 0, 0, -0.85);

  // Cargo box, one panel per side so it can open.
  const length = BOX.x1 - BOX.x0;
  const height = BOX.y1 - BOX.y0;
  const midX = (BOX.x0 + BOX.x1) / 2;
  const midY = (BOX.y0 + BOX.y1) / 2;
  const cargo = part();
  add(cargo, slab(length, 0.12, BOX.half * 2, 0.03), inner, midX, BOX.y0 + 0.06, 0);
  add(cargo, slab(0.08, height, BOX.half * 2, 0.03), panel, BOX.x1 - 0.04, midY, 0);
  for (const s of [-1, 1]) {
    add(cargo, slab(0.08, height - 0.06, BOX.half - 0.03, 0.03), panel, BOX.x0 + 0.02, midY, (s * BOX.half) / 2);
    add(cargo, slab(0.05, height - 0.3, 0.05, 0.02), metal, BOX.x0 - 0.04, midY, s * 0.2);
  }

  const letters = lettering('rekapmbg', 4, 1.4);
  const wall = (to: Group, s: number, y: number, z: number) => {
    add(to, slab(length, height, 0.07, 0.03), body, midX, y, z);
    add(to, slab(length, 0.24, 0.03, 0.01), accent, midX, y - height / 2 + 0.28, z + s * 0.035);
    for (const e of [-1, 1]) {
      add(to, slab(0.09, height, 0.05, 0.02), metal, midX + (e * (length - 0.09)) / 2, y, z + s * 0.035);
      add(to, slab(length, 0.09, 0.05, 0.02), metal, midX, y + (e * (height - 0.09)) / 2, z + s * 0.035);
    }
    const sign = add(to, new PlaneGeometry(4, 1.4), letters, midX, y + 0.2, z + s * 0.045, false);
    if (s < 0) sign.rotation.y = Math.PI;
  };
  wall(cargo, -1, midY, -BOX.half + 0.035);
  // The near wall hinges along its bottom edge.
  const sideWall = new Group();
  sideWall.position.set(0, BOX.y0, BOX.half - 0.035);
  wall(sideWall, 1, height / 2, 0);
  const sidePart = part();
  sidePart.add(sideWall);

  const roof = part();
  add(roof, slab(length, 0.08, BOX.half * 2, 0.03), body, midX, BOX.y1 + 0.02, 0);
  for (let i = 1; i < 6; i++) add(roof, slab(0.05, 0.04, BOX.half * 2 - 0.15, 0.015), panel, BOX.x0 + (i * length) / 6, BOX.y1 + 0.07, 0, false);

  // Meal boxes, stacked and strapped, seen when the wall comes down.
  const meals = new Group();
  const tray = slab(0.5, 0.2, 0.42, 0.05);
  const lid = slab(0.5, 0.06, 0.42, 0.03);
  const lids = [accent, accent, metal];
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row < 3; row++) {
      const stack = 3 + ((col * 2 + row) % 4);
      for (let level = 0; level < stack; level++) {
        const x = BOX.x0 + 0.55 + col * 0.6;
        const y = BOX.y0 + 0.23 + level * 0.28;
        const z = 0.74 - row * 0.52;
        add(meals, tray, inner, x, y, z);
        add(meals, lid, lids[(col + row + level) % 3], x, y + 0.12, z);
      }
    }
  }
  cargo.add(meals);

  root.traverse((node) => {
    if (node instanceof Group) groups.push(node);
  });
  groups.forEach(fuse);
  return { root, roof, sideWall };
}
