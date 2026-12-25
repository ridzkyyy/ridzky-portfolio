import { CapsuleGeometry, Group, Mesh, SphereGeometry, SRGBColorSpace, TextureLoader, TorusGeometry, Vector3 } from 'three';
import { dashcam, laptop, mealTray, monitor, phone, rings, server, sim, tablet, tracker, trackerShapes } from './devices';
import { buildHaulTruck, lump, WHEEL } from './haulTruck';
import { slab, type Materials } from './kit';
import { tallScreen, wideScreen, type WideScreen } from './screens';

/** One arrangement of objects, centred on x = 0 and about 8 units wide. */
export interface Set {
  root: Group;
  /** Moves the parts that move, at `t` seconds. */
  move?: (t: number) => void;
}

type Builder = (m: Materials, ready: () => void) => Set;

const put = (g: Group, x: number, z: number, turn = 0, scale = 1, y = 0) => {
  g.position.set(x, y, z);
  g.rotation.y = turn;
  g.scale.setScalar(scale);
  return g;
};
const group = (...parts: Group[]) => {
  const root = new Group();
  root.add(...parts);
  return root;
};
const pulse = (u: number) => Math.min(1, Math.sin(Math.PI * u) * 2.6);

const truckSet: Builder = (m) => {
  const truck = buildHaulTruck(m);
  const berm = new Group();
  const pebble = lump(3, 2, 0.16);
  for (let i = 0; i < 26; i++) {
    const stone = new Mesh(pebble, m.coal);
    stone.position.set(0, 0.08, -3 - ((i * 3) % 4) * 0.13);
    stone.rotation.set(i, i * 2, 0);
    stone.castShadow = true;
    berm.add(stone);
  }
  return {
    root: group(truck.root, berm),
    move(t) {
      const road = t * 2.6;
      truck.wheels.forEach((w) => (w.rotation.z = -road / WHEEL));
      truck.root.position.y = Math.sin(t * 9) * 0.008;
      berm.children.forEach((stone, i) => {
        const u = ((((i * 12) / 26 - road) % 12) + 12) % 12;
        stone.position.x = u - 6;
        stone.scale.setScalar((0.1 + ((i * 7) % 5) * 0.035) * Math.min(1, u / 2, (12 - u) / 2));
      });
    },
  };
};

const fleet: Builder = (m) => ({
  root: group(put(monitor(m, wideScreen('map')), 0, -1.2), put(tracker(m), -2.3, 2, 0.35, 0.95), put(buildHaulTruck(m).root, 2.3, 1.9, 0.5, 0.36)),
});

const pipeline: Builder = (m) => {
  const cubes = new Group();
  const shape = slab(0.3, 0.3, 0.3, 0.07);
  for (let i = 0; i < 14; i++) {
    const cube = new Mesh(shape, i % 2 ? m.accent : m.paint);
    cube.castShadow = true;
    cubes.add(cube);
  }
  const from = new Vector3(-2.7, 1.4, 1.6);
  const ends = [new Vector3(0.9, 4.3, -0.6), new Vector3(3.5, 4.3, -0.6)];
  return {
    root: group(put(tracker(m), -2.6, 1.6, 0.35), put(server(m, 'accent'), 0.9, -0.6, -0.15), put(server(m, 'go'), 3.5, -0.6, -0.15), cubes),
    // The same message goes to both servers at the same moment.
    move(t) {
      cubes.children.forEach((cube, i) => {
        const u = (t * 0.16 + Math.floor(i / 2) / 7) % 1;
        const end = ends[i % 2];
        cube.position.lerpVectors(from, end, u);
        cube.position.y += Math.sin(Math.PI * u) * 1.5;
        cube.rotation.set(t + i, t * 0.8, 0);
        cube.scale.setScalar(pulse(u));
      });
    },
  };
};

const hub: Builder = (m) => {
  const shapes = trackerShapes(m);
  const spots: [number, number][] = [[-3.3, 1.2], [-2.7, -1.9], [2.7, -1.9], [3.3, 1.2]];
  shapes.forEach((s, i) => put(s, spots[i][0], spots[i][1], -spots[i][0] * 0.12, 1.25));
  const box = put(server(m, 'go', 2), 0, 0, 0, 1.15);
  const incoming = new Group();
  const forms = [new SphereGeometry(0.18, 32, 20), new CapsuleGeometry(0.11, 0.2, 10, 24), new TorusGeometry(0.15, 0.065, 20, 48), slab(0.28, 0.28, 0.28, 0.07)];
  const tints = [m.accent, m.paint, m.white, m.blue];
  for (let i = 0; i < 16; i++) incoming.add(new Mesh(forms[i % 4], tints[i % 4]));
  const clean = new Group();
  for (let i = 0; i < 5; i++) clean.add(new Mesh(slab(0.32, 0.32, 0.32, 0.08), m.paint));
  [...incoming.children, ...clean.children].forEach((c) => (c.castShadow = true));
  const top = new Vector3(0, 2.1, 0);
  const start = new Vector3();
  return {
    root: group(...shapes, box, incoming, clean),
    move(t) {
      incoming.children.forEach((s, i) => {
        const u = (t * 0.18 + Math.floor(i / 4) / 4) % 1;
        const [x, z] = spots[i % 4];
        s.position.lerpVectors(start.set(x, 0.9, z), top, u);
        s.position.y += Math.sin(Math.PI * u) * 1.1;
        s.rotation.set(t + i, t * 0.7, 0);
        s.scale.setScalar(pulse(u));
      });
      clean.children.forEach((c, i) => {
        const u = (t * 0.18 + i / 5) % 1;
        c.position.set(0, 2.2 + u * 2.6, 0);
        c.scale.setScalar(pulse(u));
      });
    },
  };
};

const registry: Builder = (m) => ({
  root: group(put(phone(m, tallScreen('record')), 1.5, 0, -0.18), put(tracker(m), -2, 0.7, 0.4, 1.05), put(sim(m), 0.2, 2.5, 0.4, 1.1), put(sim(m), 1.9, 2.3, -0.3, 1.1)),
});

/** A picture of a real page, for a screen. */
const pageShot = (src: string, ready: () => void) => {
  const page = new TextureLoader().load(src, ready);
  page.colorSpace = SRGBColorSpace;
  page.anisotropy = 8;
  return page;
};

const rekap: Builder = (m, ready) => ({ root: group(put(laptop(m, pageShot('/media/rekapmbg-hero.jpg', ready)), 0.5, -2, -0.08, 1.05), put(mealTray(m), -1.9, 3, 0.25, 0.92)) });

const onMonitor = (id: WideScreen, ...near: ((m: Materials) => Group)[]): Builder => (m) => ({ root: group(put(monitor(m, wideScreen(id)), 0, -1), ...near.map((f) => f(m))) });
const onLaptop = (id: WideScreen, ...near: ((m: Materials) => Group)[]): Builder => (m) => ({ root: group(put(laptop(m, wideScreen(id)), 0, -1), ...near.map((f) => f(m))) });

export const SETS = {
  hero: truckSet,
  fleet,
  pipeline,
  hub,
  video: onMonitor('cams', (m) => put(dashcam(m), -1.9, 2, 0.35, 1.05)),
  registry,
  rekap,
  fatigue: onMonitor('face', (m) => put(dashcam(m), 2.4, 1.7, -0.3, 0.8)),
  safety: onMonitor('safety'),
  control: onMonitor('control', (m) => put(buildHaulTruck(m).root, -2.4, 1.7, 0.4, 0.3)),
  idle: onLaptop('idle'),
  payload: (m) => ({ root: group(put(tablet(m, wideScreen('payload')), 0, 0)) }),
  haul: onLaptop('haul'),
  support: onLaptop('support'),
  console: (m) => ({ root: group(put(monitor(m, wideScreen('cams')), -0.8, -1.2), put(phone(m, tallScreen('phoneCam')), 2.7, 0.9, -0.3, 0.72)) }),
  harvest: onMonitor('harvest'),
  alarm: onLaptop('alarm'),
  canbus: onLaptop('terminal', (m) => put(trackerShapes(m)[0], 3.4, 1.8, -0.5, 1.3)),
  trips: onLaptop('trips'),
  bridges: (m) => ({ root: group(put(monitor(m, wideScreen('bridges')), -1, -0.8), put(server(m, 'go', 4), 3.2, 0.2, -0.3, 1)) }),
  office: onLaptop('office'),
  'mcp-lab': (m, ready) => ({ root: group(put(laptop(m, pageShot('/media/mcp-lab.jpg', ready)), 0, -1)) }),
  'fleet-mcp': (m) => ({ root: group(put(phone(m, tallScreen('ask')), 2, 0, -0.2), put(buildHaulTruck(m).root, -1.6, 0.6, 0.45, 0.55)) }),
  wedding: (m) => ({ root: group(put(phone(m, tallScreen('invite')), 0.6, 0, -0.15), put(rings(m), -2.4, 1.2, 0.3, 1.2)) }),
} satisfies Record<string, Builder>;

export type SetId = keyof typeof SETS;
