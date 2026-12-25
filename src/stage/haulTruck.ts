import { CapsuleGeometry, Group, IcosahedronGeometry, LatheGeometry, Vector2, type BufferGeometry } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { add, barrel, fuse, outline, round, slab, solid, type Materials } from './kit';

/** An off-highway mining truck. It faces +x, stands on y = 0, and is about 8 units long. */
export interface HaulTruck {
  root: Group;
  wheels: Group[];
}

export const WHEEL = 1.02;
const HALF = 2;

/** Fixed pseudo-random numbers, so the load looks the same on every visit. */
const rough = (i: number) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

/** A worn lump: a sphere pushed in and out, then shaded as one smooth skin. */
export function lump(detail: number, seed: number, depth: number): BufferGeometry {
  const ball = new IcosahedronGeometry(1, detail);
  ball.deleteAttribute('uv');
  ball.deleteAttribute('normal');
  const skin = mergeVertices(ball, 1e-4);
  const at = skin.getAttribute('position');
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const push = 1 + depth * (Math.sin(x * 2.7 + seed) * Math.cos(z * 3.1 - seed) + 0.6 * Math.sin(y * 4.3 + z * 2 + seed * 2));
    at.setXYZ(i, x * push, y * push, z * push);
  }
  skin.computeVertexNormals();
  return skin;
}

/** The tyre in section: flat tread, wide round shoulders, a bulging side, and the bead at the rim. */
function tyreSkin(width: number) {
  const w = width / 2;
  const side = [[0.56, w * 0.8], [0.66, w * 0.96], [0.78, w], [0.89, w * 0.93], [0.955, w * 0.78], [0.98, w * 0.6]];
  const line = [...side.map(([r, z]) => new Vector2(r * WHEEL, -z * 1)), ...side.reverse().map(([r, z]) => new Vector2(r * WHEEL, z))];
  return new LatheGeometry(line, 96).rotateX(Math.PI / 2);
}

export function buildHaulTruck(m: Materials): HaulTruck {
  const root = new Group();
  const part = () => {
    const node = new Group();
    root.add(node);
    return node;
  };
  const bar = (to: Group, length: number, r: number, k: Materials[keyof Materials], x: number, y: number, z: number, axis: 'x' | 'y' | 'z') => {
    const rod = add(to, new CapsuleGeometry(r, length, 4, 12), k, x, y, z);
    if (axis === 'x') rod.rotation.z = Math.PI / 2;
    if (axis === 'z') rod.rotation.x = Math.PI / 2;
    return rod;
  };

  // Frame, axles, tanks, and the cylinders that lift the body.
  const frame = part();
  for (const z of [-0.6, 0.6]) add(frame, slab(6.2, 0.46, 0.3, 0.12), m.dark, 0, 1.45, z);
  for (const x of [-1.75, 2.15]) add(frame, barrel(0.34, 0.34, 2.6, 0.08), m.dark, x, WHEEL, 0);
  for (const s of [-1, 1]) {
    add(frame, barrel(0.42, 0.42, 0.62, 0.14), m.paint, 0.02, 1.32, s * 1.25);
    add(frame, slab(0.75, 0.84, 0.62, 0.2), m.paint, 0.72, 1.32, s * 1.25);
    bar(frame, 1.4, 0.12, m.metal, -0.45, 1.95, s * 0.85, 'y').rotation.z = 0.5;
  }

  // Wheels: one each side in front, two each side at the back.
  const wheels: Group[] = [];
  const tyre = tyreSkin(0.68);
  const lug = slab(0.2, 0.09, 0.3, 0.035, 1);
  const rim = barrel(0.6, 0.6, 0.5, 0.06);
  const dish = barrel(0.47, 0.47, 0.54, 0.05);
  const cap = barrel(0.24, 0.24, 0.66, 0.1);
  const nut = barrel(0.035, 0.035, 0.57, 0.015, 8);
  const axle = (x: number, zs: number[]) => {
    const node = part();
    for (const z of zs) {
      const wheel = new Group();
      wheel.position.set(x, WHEEL, z);
      add(wheel, tyre, m.rubber, 0, 0, 0);
      // Tread blocks in two staggered rows.
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const block = add(wheel, lug, m.rubber, Math.cos(a) * WHEEL * 0.975, Math.sin(a) * WHEEL * 0.975, i % 2 ? 0.16 : -0.16, false);
        block.rotation.z = a + Math.PI / 2;
      }
      add(wheel, rim, m.paint, 0, 0, 0);
      add(wheel, dish, m.dark, 0, 0, 0);
      add(wheel, cap, m.paint, 0, 0, 0);
      for (let i = 0; i < 12; i++) add(wheel, nut, m.metal, Math.cos((i * Math.PI) / 6) * 0.37, Math.sin((i * Math.PI) / 6) * 0.37, 0, false);
      fuse(wheel);
      node.add(wheel);
      wheels.push(wheel);
    }
  };
  axle(2.15, [1.6]);
  axle(2.15, [-1.6]);
  axle(-1.75, [1.72, 0.98]);
  axle(-1.75, [-1.72, -0.98]);

  // Nose: hood, grille, bumper, lamps, and the stairs a driver climbs.
  const nose = part();
  add(nose, slab(1.5, 1.6, 1.8, 0.26, 8), m.paint, 2.78, 1.88, 0);
  add(nose, slab(0.12, 1.12, 1.36, 0.06), m.dark, 3.5, 1.95, 0);
  for (let i = 0; i < 6; i++) bar(nose, 1.12, 0.025, m.metal, 3.57, 1.52 + i * 0.17, 0, 'z');
  add(nose, slab(0.56, 0.46, 3.9, 0.2, 8), m.paint, 3.48, 1.02, 0);
  for (const z of [-1.62, -1.28, 1.28, 1.62]) {
    const ring = add(nose, round(0.15, 0.15, 0.08, 0.03, 32), m.dark, 3.75, 1.04, z);
    const lamp = add(nose, round(0.115, 0.115, 0.1, 0.04, 32), m.lamp, 3.765, 1.04, z);
    ring.rotation.z = lamp.rotation.z = Math.PI / 2;
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) add(nose, slab(0.28, 0.06, 0.5, 0.025), m.dark, 3.66 - i * 0.05, 1.36 + i * 0.21, s * 1.25, false);
    for (const e of [-0.28, 0.28]) bar(nose, 1.35, 0.028, m.metal, 3.7, 1.98, s * 1.25 + e, 'y').rotation.z = 0.2;
  }

  // Deck, handrails, electrical cabinet, cab.
  const deck = part();
  add(deck, slab(2.3, 0.16, 4.1, 0.07), m.dark, 2.45, 2.7, 0);
  for (const y of [3.02, 3.32]) {
    bar(deck, 3.9, 0.028, m.white, 3.5, y, 0, 'z');
    for (const s of [-1, 1]) bar(deck, 0.85, 0.028, m.white, 3.07, y, s * 1.96, 'x');
  }
  for (const z of [-1.96, -0.98, 0, 0.98, 1.96]) bar(deck, 0.54, 0.028, m.white, 3.5, 3.04, z, 'y');
  add(deck, slab(1.2, 0.95, 1.2, 0.2, 8), m.paint, 2.1, 3.25, -1.2);
  for (const y of [3.05, 3.2, 3.35, 3.5]) bar(deck, 0.66, 0.02, m.dark, 2.71, y, -1.2, 'z');

  const cabZ = 1.05;
  add(deck, solid(outline([[1.5, 2.74], [3.08, 2.74], [3.14, 3.25], [2.9, 4.2], [1.5, 4.2]], 0.2), 1.62, 0.14), m.paint, 0, 0, cabZ);
  const screen = add(deck, slab(0.06, 0.72, 1.24, 0.03, 6), m.glass, 3.035, 3.68, cabZ);
  screen.rotation.z = Math.atan2(0.24, 0.95);
  const pane = solid(outline([[1.75, 3.3], [2.9, 3.3], [2.74, 4.02], [1.75, 4.02]], 0.12), 0.05, 0.02);
  for (const s of [-1, 1]) {
    add(deck, pane, m.glass, 0, 0, cabZ + s * 0.81);
    add(deck, slab(0.1, 0.52, 0.28, 0.05), m.dark, 3.46, 3.74, s * 2.16);
    bar(deck, 0.8, 0.028, m.dark, 3.48, 3.32, s * 2.02, 'y');
  }

  // Dump body: sides, sloped floor, front wall, and the canopy that shields the cab.
  const body = part();
  const profile = outline([[-4.35, 3.5], [-4.0, 2.62], [0.45, 2.12], [1.16, 2.62], [1.28, 4.56], [-4.2, 4.14]], 0.16);
  const wall = solid(profile, 0.16, 0.07);
  for (const s of [-1, 1]) {
    add(body, wall, m.paint, 0, 0, s * HALF);
    for (const x of [-3.5, -2.55, -1.6, -0.65, 0.3]) {
      const low = 2.62 - (x + 4) * 0.112;
      const high = 4.14 + (x + 4.2) * 0.077;
      add(body, slab(0.17, high - low - 0.24, 0.17, 0.08), m.paint, x, (low + high) / 2, s * (HALF + 0.09));
    }
    bar(body, 5.2, 0.12, m.paint, -1.46, 4.34, s * HALF, 'x').rotation.z = Math.PI / 2 + 0.0765;
  }
  const plate = (x0: number, y0: number, x1: number, y1: number, thick = 0.16) => {
    const mesh = add(body, slab(Math.hypot(x1 - x0, y1 - y0) + 0.12, thick, HALF * 2, 0.07), m.paint, (x0 + x1) / 2, (y0 + y1) / 2, 0);
    mesh.rotation.z = Math.atan2(y1 - y0, x1 - x0);
  };
  plate(-4.0, 2.7, 0.45, 2.2);
  plate(0.45, 2.2, 1.1, 2.68);
  plate(1.12, 2.66, 1.22, 4.5);
  add(body, slab(2.6, 0.2, HALF * 2 + 0.2, 0.09, 8), m.paint, 2.36, 4.56, 0).rotation.z = 0.05;
  for (const z of [-1.2, -0.4, 0.4, 1.2]) bar(body, 2.1, 0.05, m.paint, 2.36, 4.67, z, 'x').rotation.z = Math.PI / 2 + 0.05;

  // Coal, heaped above the sides.
  const load = part();
  add(load, lump(5, 1, 0.05), m.coal, -1.5, 3.62, 0).scale.set(2.5, 1.2, 1.84);
  const stones = [1, 2, 3, 4, 5].map((seed) => lump(2, seed * 3.7, 0.16));
  for (let i = 0; i < 150; i++) {
    const a = i * 2.39996;
    const d = Math.sqrt((i + 0.5) / 150) * 0.94;
    const stone = add(load, stones[i % 5], m.coal, -1.5 + Math.cos(a) * d * 2.46, 3.6 + Math.sqrt(1 - d * d) * 1.18, Math.sin(a) * d * 1.8);
    const size = 0.15 + rough(i) * 0.14;
    stone.scale.set(size * 1.25, size * 0.9, size);
    stone.rotation.set(rough(i + 9) * 6, rough(i + 20) * 6, 0);
  }

  // The GPS antenna.
  const unit = part();
  add(unit, round(0.24, 0.3, 0.2, 0.09), m.dark, 2.55, 4.76, 0);

  root.children.forEach((node) => fuse(node as Group));
  return { root, wheels };
}
