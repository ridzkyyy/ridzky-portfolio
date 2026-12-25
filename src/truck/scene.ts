import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  Color,
  ConeGeometry,
  DirectionalLight,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  OctahedronGeometry,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildBoxTruck } from './boxTruck';
import { buildHaulTruck, WHEEL } from './haulTruck';
import { makeMaterials } from './kit';
import { CHAPTER_AT, HERO, mixPose, type Chapter, type Pose } from './chapters';

export interface TruckScene {
  /** Draws the truck `t` of the way from one chapter to the next. */
  show(from: Chapter, to: Chapter, t: number): void;
  lean(x: number): void;
  /** `band` is the phone layout, where the truck has the stage to itself. */
  resize(band: boolean): void;
  setRunning(on: boolean): void;
  dispose(): void;
}

const FOV = 26;
/** Height in pixels the copy takes at the foot of the first screen. */
const HERO_COPY = 230;
const HALF_TAN = Math.tan((FOV * Math.PI) / 360);
const LANE_CUBES = 9;
/** Length of road drawn beside the truck; short enough to stay clear of the copy. */
const ROAD = 12;

/** Eases a part of the loop in and out so nothing pops at its ends. */
const pulse = (u: number) => Math.sin(Math.PI * u);

export function createTruckScene(canvas: HTMLCanvasElement, still: boolean): TruckScene {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 120);

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const sky = new HemisphereLight('#ffffff', '#b9b2a4', 0.9);
  const sun = new DirectionalLight('#fff7ea', 2.6);
  sun.position.set(5, 11, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  scene.add(sky, sun);

  const paint = makeMaterials();
  const truck = buildHaulTruck(paint);
  const van = buildBoxTruck(paint);
  const stage = new Group();
  stage.add(truck.root, van.root);
  scene.add(stage);
  const floor = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.26 }));
  floor.receiveShadow = true;
  scene.add(floor);

  // Effects. They share two flat materials so a chapter only has to set two colours.
  const mark = new MeshBasicMaterial({ color: '#ffffff', transparent: true });
  const hot = new MeshStandardMaterial({ color: '#f0441f', roughness: 0.5 });
  const [tx, ty, tz] = truck.tracker;

  // A haul road has a bank of loose rock along its edge instead of painted lines.
  const berm = new Group();
  for (let i = 0; i < 26; i++) {
    const stone = new Mesh(new DodecahedronGeometry(0.1 + ((i * 7) % 5) * 0.035), paint.coal);
    stone.position.set(0, 0.08, -3 - ((i * 3) % 4) * 0.13);
    stone.rotation.set(i, i * 2, 0);
    stone.castShadow = true;
    berm.add(stone);
  }

  const rings = new Group();
  rings.position.set(tx, ty + 0.35, tz);
  for (let i = 0; i < 3; i++) {
    const ring = new Mesh(new TorusGeometry(1, 0.022, 8, 72).rotateX(Math.PI / 2), mark.clone());
    rings.add(ring);
  }

  const lanes = new Group();
  const cube = new BoxGeometry(0.34, 0.34, 0.34);
  for (const lane of [0, 1]) {
    for (let i = 0; i < LANE_CUBES; i++) lanes.add(new Mesh(cube, lane ? mark : hot));
  }

  const intake = new Group();
  const shapes = [new IcosahedronGeometry(0.17, 0), new ConeGeometry(0.17, 0.3, 4), new OctahedronGeometry(0.19), new BoxGeometry(0.24, 0.24, 0.24), new TorusGeometry(0.13, 0.055, 8, 18)];
  const tints = ['#f0441f', '#1d4ed8', '#ffc629', '#ffffff', '#16130d'].map((color) => new MeshStandardMaterial({ color, roughness: 0.5 }));
  for (let i = 0; i < 15; i++) intake.add(new Mesh(shapes[i % shapes.length], tints[(i * 2) % tints.length]));
  const clean = new Group();
  for (let i = 0; i < 5; i++) clean.add(new Mesh(new BoxGeometry(0.24, 0.24, 0.24), tints[2]));

  // Bright at the lens, gone at the far end: additive black is invisible.
  const beamMaterial = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  const beam = new Group();
  for (const [r, l] of [[1.9, 6], [1, 6]]) {
    const cone = new ConeGeometry(r, l, 64, 12, true).translate(0, -l / 2, 0);
    const at = cone.getAttribute('position');
    const glow = new Float32Array(at.count * 3);
    for (let i = 0; i < at.count; i++) {
      const near = (1 + at.getY(i) / l) ** 2.6;
      glow.set([near, near * 0.72, near * 0.42], i * 3);
    }
    cone.setAttribute('color', new BufferAttribute(glow, 3));
    beam.add(new Mesh(cone.rotateZ(Math.PI / 2), beamMaterial));
  }
  beam.position.set(...truck.camera);
  beam.rotation.z = -0.24;

  stage.add(berm, rings, lanes, intake, clean, beam);
  stage.traverse((node) => {
    if (node instanceof Mesh && (node.parent === lanes || node.parent === intake || node.parent === clean)) node.castShadow = true;
  });

  let pose: Pose | null = null;
  const next = new Color();
  let leanTo = 0;
  let leanNow = 0;
  let band = false;
  let running = false;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let road = 0;
  let entered = still ? 1 : 0;
  const from = new Vector3();

  function animate(p: Pose, t: number, dt: number) {
    road += dt * 2.6 * p.drive;
    truck.wheels.forEach((w) => (w.rotation.z = -road / WHEEL));
    truck.root.position.y = p.drive * Math.sin(t * 9) * 0.008;

    for (const { node, away } of truck.parts) node.position.set(away[0] * p.explode, away[1] * p.explode, away[2] * p.explode);
    // Between chapters the haul truck shrinks away before the delivery truck grows in.
    const haulSize = Math.max(0, 1 - p.van * 2);
    const vanSize = Math.max(0, p.van * 2 - 1);
    truck.root.visible = haulSize > 0;
    truck.root.scale.setScalar(haulSize || 1);
    van.root.visible = vanSize > 0;
    van.root.scale.setScalar(vanSize || 1);
    van.roof.position.y = p.van * 1.2;
    van.roof.rotation.x = -p.van * 0.12;
    van.sideWall.rotation.x = p.van * 1.92;
    paint.lamp.emissiveIntensity = 0.5 + p.beam * 3;

    berm.visible = p.drive > 0.02;
    berm.children.forEach((stone, i) => {
      const u = (((i * ROAD) / berm.children.length - road) % ROAD + ROAD) % ROAD;
      stone.position.x = u - ROAD / 2;
      stone.scale.setScalar(Math.min(1, u / 2, (ROAD - u) / 2) * Math.min(1, p.drive * 2));
    });

    rings.visible = p.pings > 0.02;
    rings.children.forEach((ring, i) => {
      const u = (t * 0.32 + i / 3) % 1;
      ring.scale.set(0.3 + u * 3.2, 1, 0.3 + u * 3.2);
      ((ring as Mesh).material as MeshBasicMaterial).opacity = (1 - u) * p.pings;
    });

    lanes.visible = p.lanes > 0.02;
    lanes.children.forEach((c, i) => {
      const lane = i < LANE_CUBES ? 0 : 1;
      const u = (t * 0.11 + (i % LANE_CUBES) / LANE_CUBES) % 1;
      // Both lanes leave the tracker together, split, and stay level: the same data twice.
      const split = Math.min(1, u * 5);
      c.position.set(tx - u * 5.6, ty + 0.35 + split * 0.55, tz + (lane ? -1 : 1) * 0.55 * split);
      c.scale.setScalar(p.lanes * Math.min(1, pulse(u) * 2.4));
    });

    intake.visible = clean.visible = p.intake > 0.02;
    intake.children.forEach((s, i) => {
      const u = (t * 0.16 + i / intake.children.length) % 1;
      const angle = i * 2.4;
      const reach = (1 - u) ** 1.4 * 2.7;
      s.position.set(tx + Math.cos(angle) * reach, ty + 0.2 + (1 - u) * (0.35 + (i % 4) * 0.3), tz + Math.sin(angle) * reach);
      s.rotation.set(t + i, t * 0.7 + i, 0);
      s.scale.setScalar(p.intake * Math.min(1, pulse(u) * 2.6));
    });
    clean.children.forEach((c, i) => {
      const u = (t * 0.16 + i / clean.children.length) % 1;
      c.position.set(tx, ty + 0.35 + u * 2.1, tz);
      c.scale.setScalar(p.intake * Math.min(1, pulse(u) * 2.6));
    });

    beam.visible = p.beam > 0.02;
    beamMaterial.opacity = p.beam * 0.5;
    beam.rotation.y = Math.sin(t * 0.5) * 0.09;
  }

  function draw(t: number, dt: number) {
    if (!pose) return;
    const p = pose;
    sun.intensity = 2.6 - p.beam * 1.5;
    sky.intensity = 0.9 - p.beam * 0.45;
    scene.environmentIntensity = 0.55 - p.beam * 0.25;
    animate(p, t, dt);

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    // 1 on the first screen, 0 in the chapters, and in between while scrolling, so the framing never jumps.
    const opening = band ? 0 : (p.at - CHAPTER_AT) / (HERO.pose.at - CHAPTER_AT);
    const mix = (chapter: number, first: number) => chapter + (first - chapter) * opening;
    // Fit the span into the truck's share of the screen, both ways.
    const shareX = band ? 1 : mix(0.6, 0.8);
    const shareY = mix(0.86, Math.min(0.7, h * 0.00075));
    const distance = Math.max(p.span / (shareX * (w / h)), (p.span * 0.6) / shareY) / (2 * HALF_TAN);
    stage.rotation.y = -p.yaw + leanNow;
    // The truck drives in from the left once, on the first view.
    truck.root.position.x = (entered - 1) * 12;
    from.set(p.lookX, p.lookY, 0).applyAxisAngle(new Vector3(0, 1, 0), stage.rotation.y);
    camera.position.set(from.x, from.y + Math.sin(p.pitch) * distance, from.z + Math.cos(p.pitch) * distance);
    camera.lookAt(from);
    const cx = band ? 0.5 : p.at;
    const cy = band ? 0.58 : mix(0.54, Math.min(0.47, (h - HERO_COPY + 100) / 2 / h));
    camera.aspect = w / h;
    camera.setViewOffset(w, h, (0.5 - cx) * w, (0.5 - cy) * h, w, h);
    renderer.render(scene, camera);
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    entered += (1 - entered) * Math.min(1, dt * 2.6);
    leanNow += (leanTo - leanNow) * Math.min(1, dt * 5);
    draw(clock, dt);
  }

  function resize(isBand: boolean) {
    band = isBand;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    if (still) draw(2.2, 0);
  }

  return {
    show(a, b, t) {
      pose = mixPose(a.pose, b.pose, t);
      paint.accent.color.set(a.accent).lerp(next.set(b.accent), t);
      hot.color.copy(paint.accent.color);
      // The marks around the truck take the ink, which is chosen to read on the ground.
      mark.color.set(a.ink).lerp(next.set(b.ink), t);
      rings.children.forEach((r) => ((r as Mesh).material as MeshBasicMaterial).color.copy(mark.color));
      if (still) draw(2.2, 0);
    },
    lean(x) {
      leanTo = x * 0.22;
    },
    resize,
    setRunning(on) {
      if (still || on === running) return;
      running = on;
      cancelAnimationFrame(frame);
      if (on) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      scene.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        node.geometry.dispose();
        for (const m of [node.material].flat()) {
          m.map?.dispose();
          m.dispose();
        }
      });
      scene.environment?.dispose();
      room.dispose();
      renderer.dispose();
    },
  };
}
