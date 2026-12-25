import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShadowMaterial,
  Vector3,
  VSMShadowMap,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CHAPTER_AT, HERO, mixView, type Chapter, type View } from './chapters';
import { makeMaterials } from './kit';
import { SETS, type Set, type SetId } from './sets';

export interface Stage3D {
  /** Shows the screen `t` of the way from one chapter to the next. */
  show(from: Chapter, to: Chapter, t: number): void;
  /** Builds a chapter's objects ahead of time. */
  warm(chapter: Chapter): void;
  lean(x: number): void;
  /** `band` is the phone layout, where the objects have the stage to themselves below a menu `inset` pixels tall. */
  resize(band: boolean, inset: number): void;
  setRunning(on: boolean): void;
  /** For tools/shots, which lights the same scene many times over to make a still picture. */
  studio: { renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera; sun: DirectionalLight };
  dispose(): void;
}

const FOV = 24;
const UP = new Vector3(0, 1, 0);
/** Height in pixels the copy takes at the foot of the first screen. */
const HERO_COPY = 230;
const HALF_TAN = Math.tan((FOV * Math.PI) / 360);
/** The moment a still picture shows. */
const STILL_AT = 2.2;

export function createStage(canvas: HTMLCanvasElement, still: boolean): Stage3D {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: still });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 120);

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose();

  const sun = new DirectionalLight('#fff7ea', 2.6);
  sun.position.set(5, 11, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 9;
  sun.shadow.blurSamples = 20;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
  scene.add(new HemisphereLight('#ffffff', '#b9b2a4', 0.9), sun);

  const floor = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.26 }));
  floor.receiveShadow = true;
  const turntable = new Group();
  scene.add(floor, turntable);

  const materials = makeMaterials();
  const sets = new Map<SetId, Set>();
  // Sets are built when first needed, so opening one case page does not build all of them.
  const setOf = (id: SetId) => {
    let set = sets.get(id);
    if (!set) {
      set = SETS[id](materials, () => still && draw(STILL_AT));
      sets.set(id, set);
      turntable.add(set.root);
    }
    return set;
  };

  let view: View | null = null;
  let chapterNow = HERO;
  let size = 1;
  let leanTo = 0;
  let leanNow = 0;
  let band = false;
  let inset = 0;
  let running = false;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let entered = still ? 1 : 0;
  const next = new Color();

  /** Points on every object, taken at several moments so moving parts are counted too. */
  const outlines = new Map<SetId, Vector3[]>();
  function outlineOf(id: SetId, set: Set) {
    let points = outlines.get(id);
    if (!points) {
      points = [];
      const scale = set.root.scale.x;
      set.root.scale.setScalar(1);
      for (const t of set.move ? [0, 1.3, 2.6, 3.9] : [0]) {
        set.move?.(t);
        set.root.updateMatrixWorld(true);
        const home = turntable.matrixWorld.clone().invert();
        set.root.traverse((node) => {
          if (!(node instanceof Mesh)) return;
          const at = node.geometry.getAttribute('position');
          const toSet = home.clone().multiply(node.matrixWorld);
          for (let i = 0; i < at.count; i += Math.ceil(at.count / 400)) points!.push(new Vector3().fromBufferAttribute(at, i).applyMatrix4(toSet));
        });
      }
      set.root.scale.setScalar(scale);
      outlines.set(id, points);
    }
    return points;
  }

  /** The distance and aim that make a set fill `x` by `y` of the picture, in units of depth. */
  let framed = { key: '', distance: 1, aim: new Vector3() };
  function frameOf(chapter: Chapter, x: number, y: number) {
    const key = [chapter.set, x, y].join();
    if (framed.key === key) return framed;
    const { yaw, pitch } = chapter.view;
    const points = outlineOf(chapter.set, setOf(chapter.set)).map((p) => p.clone().applyAxisAngle(UP, yaw));
    const up = new Vector3(0, Math.cos(pitch), -Math.sin(pitch));
    const back = new Vector3(0, Math.sin(pitch), Math.cos(pitch));
    const aim = new Vector3(0, 2, 0);
    let distance = 24;
    const q = new Vector3();
    for (let pass = 0; pass < 8; pass++) {
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (const p of points) {
        q.copy(p).sub(aim);
        const depth = distance - q.dot(back);
        x0 = Math.min(x0, q.x / depth);
        x1 = Math.max(x1, q.x / depth);
        const v = q.dot(up) / depth;
        y0 = Math.min(y0, v);
        y1 = Math.max(y1, v);
      }
      aim.x += ((x0 + x1) / 2) * distance;
      aim.addScaledVector(up, ((y0 + y1) / 2) * distance);
      distance *= Math.max((x1 - x0) / x, (y1 - y0) / y);
    }
    framed = { key, distance, aim };
    return framed;
  }

  function draw(t: number) {
    if (!view) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const set = setOf(chapterNow.set);
    sets.forEach((s) => (s.root.visible = s === set));
    set.root.scale.setScalar(size);
    set.move?.(t);

    // 1 on the first screen, 0 in the chapters, and in between while scrolling, so the framing never jumps.
    const opening = band ? 0 : (view.at - CHAPTER_AT) / (HERO.view.at - CHAPTER_AT);
    const mix = (chapter: number, first: number) => chapter + (first - chapter) * opening;
    const shareX = band ? 0.96 : mix(0.54, 0.8);
    const shareY = band ? (0.96 * (h - inset)) / h : mix(0.8, Math.min(0.7, h * 0.00075));
    const { distance, aim } = frameOf(chapterNow, shareX * (w / h) * 2 * HALF_TAN, shareY * 2 * HALF_TAN);
    turntable.rotation.y = view.yaw + leanNow;
    turntable.position.x = (entered - 1) * 12;
    camera.position.set(aim.x, aim.y + Math.sin(chapterNow.view.pitch) * distance, aim.z + Math.cos(chapterNow.view.pitch) * distance);
    camera.lookAt(aim);
    const cx = band ? 0.5 : view.at;
    const cy = band ? (inset + (h - inset) / 2) / h : mix(0.54, Math.min(0.47, (h - HERO_COPY + 100) / 2 / h));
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
    draw(clock);
  }

  return {
    show(a, b, t) {
      view = mixView(a.view, b.view, t);
      // The old objects shrink and turn away, then the new ones grow and turn in.
      const second = t > 0.5;
      const chapter = second ? b : a;
      chapterNow = chapter;
      const edge = a === b ? 1 : Math.abs(t - 0.5) * 2;
      size = Math.max(0.001, 1 - (1 - edge) ** 3);
      view.yaw += (second ? -1 : 1) * (1 - edge) ** 2 * 1.4;
      materials.accent.color.copy(next.set(chapter.accent));
      if (still) draw(STILL_AT);
    },
    warm(chapter) {
      if (sets.has(chapter.set) || still) return;
      // Draw it once and draw the current chapter over it in the same turn, so nobody sees it.
      // That sends its shapes, pictures and shaders to the graphics card before the scroll needs them.
      const [shown, was] = [chapterNow, size];
      [chapterNow, size] = [chapter, 1];
      draw(clock);
      [chapterNow, size] = [shown, was];
      draw(clock);
    },
    lean(x) {
      leanTo = x * 0.18;
    },
    resize(isBand, top) {
      band = isBand;
      inset = top;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      if (still) draw(STILL_AT);
    },
    setRunning(on) {
      if (still || on === running) return;
      running = on;
      cancelAnimationFrame(frame);
      if (on) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    },
    studio: { renderer, scene, camera, sun },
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
