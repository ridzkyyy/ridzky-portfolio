import { CapsuleGeometry, CatmullRomCurve3, Group, Mesh, MeshBasicMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3, type Texture } from 'three';
import { add, barrel, face, fuse, label, panel, round, slab, type Materials } from './kit';

/** Hardware the projects run on. Every device stands on y = 0 and faces +z. */

const screen = (to: Group, texture: Texture, w: number, h: number, corner: number, x: number, y: number, z: number) => {
  const mesh = new Mesh(face(w, h, corner), new MeshBasicMaterial({ map: texture, toneMapped: false }));
  mesh.position.set(x, y, z);
  to.add(mesh);
};
/** A flat body lying down, `h` tall. */
const lying = (w: number, h: number, d: number, corner: number, edge = 0.05) => panel(w, d, h, corner, edge).rotateX(-Math.PI / 2);

export function monitor(m: Materials, texture: Texture): Group {
  const g = new Group();
  add(g, panel(6.4, 4.08, 0.2, 0.2, 0.08), m.dark, 0, 3.1, 0);
  add(g, panel(3.4, 2.2, 0.3, 0.4, 0.14), m.dark, 0, 3, -0.18);
  add(g, round(0.2, 0.24, 2.4, 0.06), m.metal, 0, 1.3, -0.34);
  add(g, round(1.3, 1.34, 0.12, 0.05, 96), m.metal, 0, 0.06, -0.3);
  fuse(g);
  screen(g, texture, 6.14, 3.82, 0.1, 0, 3.1, 0.102);
  return g;
}

export function laptop(m: Materials, texture: Texture): Group {
  const g = new Group();
  add(g, lying(5.7, 0.17, 3.8, 0.28, 0.06), m.metal, 0, 0.12, 1.55);
  add(g, lying(5.0, 0.02, 1.86, 0.1, 0.008), m.dark, 0, 0.202, 1.2, false);
  const key = slab(0.3, 0.05, 0.28, 0.024, 1);
  for (let r = 0; r < 5; r++) for (let k = 0; k < 14; k++) add(g, key, m.rubber, -2.28 + k * 0.351, 0.225, 0.5 + r * 0.35, false);
  add(g, lying(1.9, 0.012, 1.02, 0.1, 0.005), m.inner, 0, 0.206, 2.78, false);
  add(g, new CapsuleGeometry(0.09, 4.6, 8, 24).rotateZ(Math.PI / 2), m.dark, 0, 0.19, -0.33);
  const lid = new Group();
  lid.position.set(0, 0.16, -0.34);
  lid.rotation.x = -0.26;
  add(lid, panel(5.7, 3.74, 0.11, 0.26, 0.05), m.dark, 0, 1.87, 0);
  fuse(lid);
  screen(lid, texture, 5.46, 3.41, 0.14, 0, 1.9, 0.058);
  fuse(g);
  g.add(lid);
  return g;
}

export function phone(m: Materials, texture: Texture): Group {
  const g = new Group();
  add(g, panel(2.66, 5.2, 0.27, 0.46, 0.11), m.metal, 0, 2.6, -0.01);
  add(g, panel(2.58, 5.12, 0.05, 0.43, 0.02), m.dark, 0, 2.6, 0.118);
  add(g, new CapsuleGeometry(0.035, 0.5, 6, 16), m.metal, 1.33, 3.5, 0);
  screen(g, texture, 2.46, 4.8, 0.36, 0, 2.6, 0.146);
  fuse(g);
  add(g, new CapsuleGeometry(0.075, 0.3, 8, 24).rotateZ(Math.PI / 2).scale(1, 1, 0.1), m.rubber, 0, 4.83, 0.15, false);
  return g;
}

/** A cab tablet in a rubber case. */
export function tablet(m: Materials, texture: Texture): Group {
  const g = new Group();
  add(g, panel(5.9, 4, 0.44, 0.5, 0.16), m.paint, 0, 2.25, 0);
  add(g, panel(5.4, 3.5, 0.1, 0.24, 0.04), m.dark, 0, 2.25, 0.2);
  add(g, lying(2, 0.18, 1.6, 0.4, 0.07), m.metal, 0, 0.1, -0.3);
  add(g, round(0.2, 0.2, 0.7, 0.05), m.metal, 0, 0.4, -0.3);
  fuse(g);
  screen(g, texture, 5.12, 3.2, 0.12, 0, 2.25, 0.254);
  return g;
}

const cable = (points: [number, number, number][], r = 0.05) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), 64, r, 16);

/** A vehicle GPS tracker: sealed box, status lights, harness, and its roof antenna. */
export function tracker(m: Materials): Group {
  const g = new Group();
  add(g, lying(3, 0.16, 1.1, 0.3, 0.07), m.dark, 0, 0.1, 0);
  add(g, lying(2.4, 0.78, 1.8, 0.34, 0.16), m.dark, 0, 0.42, 0);
  for (const s of [-1, 1]) add(g, round(0.12, 0.12, 0.06, 0.02, 32), m.metal, s * 1.34, 0.2, 0);
  add(g, face(1.28, 0.8, 0.07).rotateX(-Math.PI / 2), label(), -0.22, 0.814, 0.05, false);
  [m.go, m.lamp, m.accent].forEach((k, i) => add(g, round(0.06, 0.06, 0.05, 0.02, 24), k, 0.82, 0.815, -0.25 + i * 0.27, false));
  add(g, slab(0.95, 0.38, 0.32, 0.09), m.inner, -0.35, 0.4, 0.95);
  for (let i = 0; i < 4; i++) add(g, cable([[-0.65 + i * 0.2, 0.4, 1.06], [-0.7 + i * 0.18, 0.34, 1.45], [-1.15 + i * 0.12, 0.08, 1.72], [-1.9, 0.06, 1.6 + i * 0.1]]), [m.accent, m.rubber, m.paint, m.white][i], 0, 0, 0);
  add(g, round(0.4, 0.48, 0.26, 0.1), m.dark, 2.15, 0.13, 0.7);
  add(g, cable([[1.1, 0.35, 0.5], [1.4, 0.12, 0.95], [1.7, 0.05, 1.05], [2, 0.08, 0.9]]), m.rubber, 0, 0, 0);
  fuse(g);
  return g;
}

/** Other tracker shapes: a plug, a battery puck, a finned heavy-duty box, and one with a whip antenna. */
export function trackerShapes(m: Materials): Group[] {
  const plug = new Group();
  add(plug, slab(1.05, 0.72, 0.95, 0.22, 8), m.white, 0, 0.38, 0);
  add(plug, slab(0.8, 0.46, 0.42, 0.1), m.dark, 0, 0.36, 0.6);
  add(plug, round(0.07, 0.07, 0.05, 0.02, 24), m.go, 0.25, 0.745, 0, false);
  const puck = new Group();
  add(puck, round(0.66, 0.76, 0.52, 0.2, 80), m.paint, 0, 0.26, 0);
  add(puck, round(0.34, 0.34, 0.06, 0.025), m.dark, 0, 0.53, 0);
  const finned = new Group();
  add(finned, slab(1.36, 0.56, 1.04, 0.14), m.metal, 0, 0.3, 0);
  for (let i = 0; i < 6; i++) add(finned, slab(0.1, 0.3, 0.94, 0.045), m.metal, -0.5 + i * 0.2, 0.62, 0);
  const small = new Group();
  add(small, slab(1.1, 0.46, 0.82, 0.18, 8), m.dark, 0, 0.24, 0);
  add(small, new CapsuleGeometry(0.045, 0.9, 6, 16), m.dark, 0.38, 0.9, -0.2);
  add(small, lying(0.56, 0.02, 0.36, 0.06, 0.008), m.accent, -0.1, 0.475, 0, false);
  return [plug, puck, finned, small].map((g) => {
    fuse(g);
    return g;
  });
}

/** A two-way dashcam on its bracket. One lens watches the road, the other the driver. */
export function dashcam(m: Materials): Group {
  const g = new Group();
  add(g, new CapsuleGeometry(0.68, 2.2, 24, 64).rotateZ(Math.PI / 2).scale(1, 1, 0.86), m.dark, 0, 1.5, 0);
  const lens = (x: number, r: number) => {
    add(g, barrel(r, r * 1.1, 0.4, 0.07, 96), m.metal, x, 1.5, 0.52);
    add(g, barrel(r * 0.86, r * 0.86, 0.42, 0.03, 96), m.rubber, x, 1.5, 0.535);
    add(g, new SphereGeometry(r * 0.7, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1).rotateX(Math.PI / 2), m.glass, x, 1.5, 0.735);
    add(g, new TorusGeometry(r * 0.76, r * 0.035, 12, 80), m.accent, x, 1.5, 0.75, false);
  };
  lens(-0.75, 0.5);
  lens(0.7, 0.36);
  add(g, barrel(0.05, 0.05, 0.06, 0.02, 24), m.go, 1.3, 1.62, 0.5, false);
  add(g, round(0.22, 0.26, 0.8, 0.06), m.metal, 0, 0.5, -0.05);
  add(g, round(0.95, 1, 0.14, 0.06, 96), m.metal, 0, 0.07, -0.05);
  fuse(g);
  return g;
}

export function server(m: Materials, light: 'go' | 'accent', units = 5): Group {
  const g = new Group();
  const tall = units * 0.72 + 0.34;
  add(g, slab(2.4, tall, 2.1, 0.2, 8), m.dark, 0, tall / 2, 0);
  for (let i = 0; i < units; i++) {
    const y = 0.53 + i * 0.72;
    add(g, panel(2.06, 0.58, 0.16, 0.12, 0.05), m.metal, 0, y, 1.04);
    for (let k = 0; k < 8; k++) add(g, new CapsuleGeometry(0.026, 0.24, 4, 10), m.dark, -0.16 + k * 0.13, y, 1.12, false);
    for (let k = 0; k < 2; k++) add(g, barrel(0.06, 0.06, 0.05, 0.02, 24), k ? m.lamp : m[light], -0.78 + k * 0.22, y, 1.12, false);
  }
  fuse(g);
  return g;
}

export function sim(m: Materials): Group {
  const g = new Group();
  add(g, lying(1.3, 0.05, 0.85, 0.12, 0.018), m.white, 0, 0.03, 0);
  add(g, lying(0.42, 0.03, 0.36, 0.08, 0.01), m.paint, -0.28, 0.05, 0, false);
  fuse(g);
  return g;
}

/** A steel school-meal tray: rice, an egg, vegetables, chicken and fruit, with a carton of milk. */
export function mealTray(m: Materials): Group {
  const g = new Group();
  add(g, lying(3.8, 0.12, 2.7, 0.4, 0.05), m.metal, 0, 0.08, 0);
  const wall = (w: number, d: number, x: number, z: number) => add(g, slab(w, 0.32, d, 0.05), m.metal, x, 0.24, z);
  wall(3.5, 0.11, 0, -1.25);
  wall(3.5, 0.11, 0, 1.25);
  wall(0.11, 2.4, -1.8, 0);
  wall(0.11, 2.4, 1.8, 0);
  wall(3.55, 0.1, 0, 0);
  wall(0.1, 1.2, -0.55, -0.62);
  wall(0.1, 1.2, 0.6, -0.62);
  wall(0.1, 1.2, 0.3, 0.62);
  add(g, new SphereGeometry(0.72, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.05, 0.75, 0.66), m.white, -0.75, 0.16, 0.62);
  add(g, new SphereGeometry(0.36, 40, 20).scale(1.2, 0.28, 1), m.white, -1.17, 0.24, -0.62);
  add(g, new SphereGeometry(0.17, 32, 16).scale(1, 0.7, 1), m.paint, -1.17, 0.33, -0.62);
  for (let i = 0; i < 20; i++) add(g, new SphereGeometry(0.12, 18, 12), i % 4 ? m.leaf : m.orange, -0.36 + (i % 5) * 0.19, 0.25 + ((i * 7) % 3) * 0.05, -0.95 + Math.floor(i / 5) * 0.22);
  add(g, new SphereGeometry(0.4, 48, 24).scale(1, 0.94, 1), m.orange, 1.18, 0.48, -0.62);
  add(g, round(0.03, 0.04, 0.1, 0.01, 12), m.leaf, 1.18, 0.87, -0.62);
  add(g, new CapsuleGeometry(0.28, 0.5, 16, 40).rotateZ(Math.PI / 2).scale(1, 0.8, 1), m.crust, 1.05, 0.36, 0.6).rotation.y = 0.35;
  add(g, slab(0.72, 1.2, 0.72, 0.09), m.white, 2.55, 0.6, -0.4);
  add(g, slab(0.735, 0.44, 0.735, 0.09), m.blue, 2.55, 0.5, -0.4);
  fuse(g);
  return g;
}

/** Wedding rings, for the one project that is not work. */
export function rings(m: Materials): Group {
  const g = new Group();
  add(g, new TorusGeometry(0.62, 0.1, 32, 120), m.gold, 0, 0.72, 0);
  add(g, new TorusGeometry(0.52, 0.085, 32, 120).rotateY(0.9), m.gold, 0.8, 0.6, 0.2);
  fuse(g);
  return g;
}
