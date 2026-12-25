import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, LinearFilter, Mesh, NoColorSpace, PlaneGeometry, Raycaster, Scene, ShaderMaterial,
  ShapeUtils, Vector2, Vector3, type Texture, type WebGLRenderer,
} from 'three';
import data from './data/farm.json';
import { HAZE, Rig, Spring, aim, clamp, damp, dots, hazeGlsl, ink, mix, picture, project, smooth } from './kit';
import type { LiveScene, Spot } from './scene';
import type { Fact } from './slides';

type FarmView = 'profit' | 'harvest';

const [W, D] = data.size;
const COUNT = data.blocks.length;
const GOOD = ink('#3fd07e'), FAIR = ink('#f2b63c'), LOSS = ink('#ff4b3e'), WORK = ink('#35c3e6'), IDLE = ink('#c9d3cf');

function profitLook(p: number) {
  if (p < 0) return { height: 0.03, tint: LOSS, paint: 0.92 };
  return { height: 0.05 + 0.3 * smooth(26, 54, p), tint: p < 38 ? FAIR : GOOD, paint: 0.54 };
}
function harvestLook(ton: number, state: string) {
  if (!ton) return { height: 0.012, tint: IDLE, paint: state ? 0.18 : 0.05 };
  return { height: 0.05 + 0.024 * ton, tint: state === 'selesai' ? GOOD : WORK, paint: 0.6 };
}

function outline(shape: number[][]): Vector2[] {
  const p = shape.map(([x, y]) => new Vector2(x, y));
  if (p[0].distanceTo(p[p.length - 1]) < 1e-3) p.pop();
  if (ShapeUtils.isClockWise(p)) p.reverse();
  const out: Vector2[] = [];
  p.forEach((c, i) => {
    const prev = p[(i + p.length - 1) % p.length], next = p[(i + 1) % p.length];
    const from = prev.clone().sub(c), to = next.clone().sub(c), r = Math.min(0.045, from.length() / 3, to.length() / 3);
    const a = c.clone().addScaledVector(from.normalize(), r), b = c.clone().addScaledVector(to.normalize(), r);
    for (let k = 0; k <= 5; k++) { const t = k / 5, u = 1 - t; out.push(new Vector2(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y)); }
  });
  return out;
}
function inset(p: Vector2[], by: number) {
  return p.map((c, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
    const d = b.clone().sub(a).normalize();
    return new Vector2(c.x - d.y * by, c.y + d.x * by);
  });
}
const inside = (p: Vector2[], x: number, y: number) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i].y > y !== p[j].y > y && x < ((p[j].x - p[i].x) * (y - p[i].y)) / (p[j].y - p[i].y) + p[i].x) hit = !hit;
  return hit;
};

const shapes = data.blocks.map((b) => outline(b.shape));
const centers = shapes.map((s) => s.reduce((m, p) => m.add(p), new Vector2()).divideScalar(s.length));

function slabs(): BufferGeometry {
  const pos: number[] = [], up: number[] = [], kind: number[] = [], block: number[] = [], face: number[] = [], uv: number[] = [], index: number[] = [];
  const put = (p: Vector2, u: number, k: number, b: number, f: Vector2 | null, tx = 0, ty = 0) => {
    pos.push(p.x, 0, p.y); up.push(u); kind.push(k); block.push(b); face.push(f ? f.x : 0, f ? f.y : 0); uv.push(tx, ty); return up.length - 1;
  };
  shapes.forEach((edge, b) => {
    const inner = inset(edge, 0.011), n = edge.length;
    const top = inner.map((p) => put(p, 1, 0, b, null));
    for (const t of ShapeUtils.triangulateShape(inner, [])) index.push(top[t[0]], top[t[2]], top[t[1]]);
    const o = edge.map((p) => put(p, 1, 1, b, null)), q = inner.map((p) => put(p, 1, 1, b, null));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; index.push(o[i], q[j], o[j], o[i], q[i], q[j]); }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, d = edge[j].clone().sub(edge[i]).normalize(), out = new Vector2(d.y, -d.x);
      const a = put(edge[i], 0, 2, b, out), c = put(edge[j], 0, 2, b, out), e = put(edge[j], 1, 2, b, out), f = put(edge[i], 1, 2, b, out);
      index.push(a, e, c, a, f, e);
    }
    const c = centers[b], w = 0.105, h = 0.0525, col = b % 4, row = Math.floor(b / 4);
    const L = [[-w, h, 0, 1], [w, h, 1, 1], [w, -h, 1, 0], [-w, -h, 0, 0]].map(([x, y, s, t]) => put(new Vector2(c.x + x, c.y + y), 1, 3, b, null, (col + s) / 4, 1 - (row + t) / 6));
    index.push(L[0], L[1], L[2], L[0], L[2], L[3]);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('up', new Float32BufferAttribute(up, 1));
  g.setAttribute('kind', new Float32BufferAttribute(kind, 1));
  g.setAttribute('block', new Float32BufferAttribute(block, 1));
  g.setAttribute('face', new Float32BufferAttribute(face, 2));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

function names(): Texture {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 768;
  const x = c.getContext('2d')!;
  x.font = '600 84px "General Sans", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  data.blocks.forEach((b, i) => x.fillText(b.id, (i % 4) * 256 + 128, Math.floor(i / 4) * 128 + 68));
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.anisotropy = 8; return t;
}

function footprint(): Texture {
  const w = 1024, h = Math.round((w * D) / W), c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  x.shadowColor = '#fff'; x.shadowBlur = 16; x.shadowOffsetX = 3000; x.fillStyle = '#fff';
  for (const s of shapes) { x.beginPath(); s.forEach((p, i) => x[i ? 'lineTo' : 'moveTo']((p.x / W + 0.5) * w - 3000, (p.y / D + 0.5) * h)); x.closePath(); x.fill(); }
  const t = new CanvasTexture(c); t.colorSpace = NoColorSpace; t.minFilter = LinearFilter; t.generateMipmaps = false; return t;
}

const TRUCKS = 7;

export class Farm implements LiveScene {
  readonly scene = new Scene();
  private rig = new Rig(27);
  readonly camera = this.rig.camera;
  private view: FarmView = 'profit';
  private lift = data.blocks.map(() => new Spring(0, 90, 13));
  private tint = data.blocks.map(() => new Color(0.4, 0.5, 0.45));
  private paint = new Float32Array(COUNT);
  private glow = new Float32Array(COUNT);
  private hover = -1;
  private at: Vector2 | null = null;
  private turn = new Spring(0, 40, 11);
  private tip = new Spring(0, 40, 11);
  private age = 0; private clock = 7.4 * 60;
  private slab!: ShaderMaterial; private ground!: ShaderMaterial;
  private trucks = dots(TRUCKS + 1);
  private ray = new Raycaster();
  private portrait = false; private fade = new Vector2();

  async load(renderer: WebGLRenderer, small: boolean) {
    const [map] = await Promise.all([picture(`/live/farm${small ? '-s' : ''}.webp`, renderer, 16), document.fonts.load('600 84px "General Sans"').catch(() => [])]), haze = ink(HAZE);
    const shared = { uMap: { value: map }, uHaze: { value: haze }, uSize: { value: new Vector2(W, D) }, uFade: { value: this.fade } };
    this.ground = new ShaderMaterial({
      uniforms: { ...shared, uFoot: { value: footprint() }, uRise: { value: 0 } },
      vertexShader: 'varying vec3 vWorld; void main(){ vWorld = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D uMap, uFoot; uniform float uRise; varying vec3 vWorld; ${hazeGlsl}
        void main() {
          vec2 uv = vec2(vWorld.x / uSize.x + 0.5, 0.5 - vWorld.z / uSize.y); vec3 c = texture2D(uMap, uv).rgb;
          float under = texture2D(uFoot, uv).r, shade = 0.0;
          for (int i = 1; i <= 4; i++) shade = max(shade, texture2D(uFoot, uv + vec2(-0.0105, -0.0088) * float(i) * uRise).r * (1.0 - float(i) * 0.12));
          c *= 1.0 - 0.62 * max(under * 0.8, shade) * min(uRise * 1.6, 1.0);
          gl_FragColor = vec4(haze(c, vWorld, cameraPosition), 1.0);
        }`,
    });
    const plane = new PlaneGeometry(W, D); plane.rotateX(-Math.PI / 2);
    this.scene.add(new Mesh(plane, this.ground));
    this.slab = new ShaderMaterial({
      side: DoubleSide, transparent: true,
      uniforms: { ...shared, uNames: { value: names() }, uLift: { value: new Float32Array(COUNT) }, uTint: { value: this.tint }, uPaint: { value: this.paint }, uGlow: { value: this.glow }, uText: { value: 0 } },
      vertexShader: `
        attribute float up, kind, block; attribute vec2 face; uniform float uLift[${COUNT}], uPaint[${COUNT}], uGlow[${COUNT}]; uniform vec3 uTint[${COUNT}];
        varying vec3 vWorld, vTint; varying vec2 vUv, vFace; varying float vUp, vKind, vPaint, vGlow, vLift;
        void main() {
          int i = int(block + 0.5); vec3 p = position; vLift = uLift[i]; p.y = up * vLift + (kind > 2.5 ? 0.0045 : 0.002);
          vWorld = p; vTint = uTint[i]; vPaint = uPaint[i]; vGlow = uGlow[i]; vUv = uv; vFace = face; vUp = up; vKind = kind;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        uniform sampler2D uMap, uNames; uniform float uText; varying vec3 vWorld, vTint; varying vec2 vUv, vFace; varying float vUp, vKind, vPaint, vGlow, vLift; ${hazeGlsl}
        void main() {
          vec3 land = texture2D(uMap, vec2(vWorld.x / uSize.x + 0.5, 0.5 - vWorld.z / uSize.y)).rgb; float l = dot(land, vec3(0.3, 0.6, 0.1)), a = 1.0; vec3 c;
          if (vKind < 0.5) { c = mix(land * 1.25, vTint * (0.34 + 1.9 * l), vPaint); c += vTint * vGlow * 0.16 + vGlow * 0.05; }
          else if (vKind < 1.5) { c = mix(vTint * 1.05, vec3(1.0), 0.18 + vGlow * 0.7); a = 0.35 + 0.65 * max(vPaint, vGlow); }
          else if (vKind < 2.5) {
            float light = 0.42 + 0.58 * max(dot(normalize(vFace), normalize(vec2(-0.75, 0.55))), 0.0);
            vec3 soil = mix(vec3(0.055, 0.06, 0.05), vec3(0.21, 0.16, 0.11), vUp) * (0.75 + 1.1 * l);
            c = mix(soil, vTint * 0.62, 0.28 + 0.5 * vUp * vUp) * light + vTint * smoothstep(0.86, 1.0, vUp) * 0.22;
          } else { a = texture2D(uNames, vUv).a * uText * (0.72 + 0.28 * vGlow) * smoothstep(0.012, 0.03, vLift); c = vec3(1.0); if (a < 0.02) discard; }
          gl_FragColor = vec4(haze(c, vWorld, cameraPosition), a);
        }`,
    });
    const block = new Mesh(slabs(), this.slab); block.frustumCulled = false; block.renderOrder = 1; this.scene.add(block);
    this.trucks.points.renderOrder = 3; this.scene.add(this.trucks.points);
    this.retune();
  }
  resize(width: number, height: number, dpr: number) {
    this.portrait = width < height;
    aim(this.camera, width, height, this.portrait ? 0.5 : 0.56, this.portrait ? 0.36 : 0.43);
    if (this.portrait) this.fade.set(7.8, 12.6); else this.fade.set(5.2, 9.2);
    this.trucks.uniforms.uDpr.value = dpr;
  }
  enter() { this.age = 0; this.hover = -1; for (const s of this.lift) { s.value = 0; s.velocity = 0; } }
  point(at: { x: number; y: number } | null) {
    this.at = at ? new Vector2(at.x, at.y) : null;
    this.turn.target = at ? at.x * 0.16 : 0; this.tip.target = at ? at.y * 0.05 : 0;
    this.pick();
  }
  drag(dx: number, dy: number) { this.spin -= dx * 2.4; this.lean = clamp(this.lean + dy * 0.9, -0.22, 0.4); }
  private spin = 0; private lean = 0;
  set(view: number | string) { this.view = view as FarmView; this.retune(); }
  private look(i: number) { const b = data.blocks[i]; return this.view === 'profit' ? profitLook(b.profit) : harvestLook(b.ton, b.state); }
  private goal: ReturnType<typeof profitLook>[] = [];
  private retune() { this.goal = data.blocks.map((_, i) => this.look(i)); }

  private pick() {
    this.hover = -1;
    if (!this.at || !this.slab) return;
    this.ray.setFromCamera(this.at, this.camera);
    const { origin: o, direction: d } = this.ray.ray; let near = Infinity;
    shapes.forEach((s, i) => {
      for (let k = 0; k < 4; k++) {
        const t = ((this.lift[i].value * (3 - k)) / 3 - o.y) / d.y;
        if (t > 0 && t < near && inside(s, o.x + d.x * t, o.z + d.z * t)) { near = t; this.hover = i; }
      }
    });
  }
  fact(): Fact | null {
    const b = data.blocks[this.hover];
    return b ? { on: 'kebun', block: b.id, hectares: b.ha, profit: b.profit, tons: b.ton, view: this.view } : null;
  }
  private centre = new Vector3();
  spot(): Spot | null {
    if (this.hover < 0) return null;
    const c = centers[this.hover]; this.centre.set(c.x, this.lift[this.hover].value, c.y);
    const [x, y] = project(this.centre, this.camera);
    return { id: data.blocks[this.hover].id, x, y };
  }
  frame(dt: number) {
    this.age += dt;
    let rise = 0;
    this.lift.forEach((s, i) => {
      const started = this.age > 0.15 + (centers[i].x + 2.2) * 0.17 + (centers[i].y + 1.2) * 0.12, g = this.goal[i];
      s.target = started ? g.height + (i === this.hover ? 0.075 : 0) : 0;
      rise += s.step(dt);
      this.tint[i].lerp(g.tint, 1 - Math.exp(-5 * dt));
      this.paint[i] = damp(this.paint[i], started ? g.paint : 0, 4, dt);
      this.glow[i] = damp(this.glow[i], i === this.hover ? 1 : 0, 12, dt);
      this.slab.uniforms.uLift.value[i] = Math.max(s.value, 0);
    });
    this.ground.uniforms.uRise.value = clamp((rise / COUNT) * 5.2);
    this.slab.uniforms.uText.value = smooth(1, 2.2, this.age);
    this.spin = damp(this.spin, clamp(this.spin, -0.9, 0.9), 6, dt);
    const r = this.rig, wide = r.camera.aspect, open = 1 - smooth(0, 2.6, this.age);
    r.azimuth = (this.portrait ? -0.98 : -0.42) + Math.sin(this.age * 0.11) * 0.07 + this.turn.step(dt) + this.spin;
    r.elevation = mix(this.portrait ? 0.66 : 0.62, 1.25, open * open) - this.tip.step(dt) + this.lean;
    r.distance = (this.portrait ? 7.4 : mix(5.2, 4.35, smooth(1.2, 1.9, wide))) + open * 1.1;
    r.target.set(this.portrait ? -0.3 : -0.35, 0.05, this.portrait ? 0.02 : -0.06);
    r.apply();
    this.drive(dt);
    this.pick();
  }
  private truck = new Vector3();
  private amber = ink('#ffc24b');
  private drive(dt: number) {
    this.clock += dt * 9; if (this.clock > 17.6 * 60) this.clock = 7.4 * 60;
    this.trucks.uniforms.uTime.value += dt;
    let n = 0;
    const show = this.view === 'harvest' ? 1 : 0.55;
    for (const p of data.trips) {
      const from = p[0][2], to = p[p.length - 1][2];
      if (this.clock < from || this.clock > to || n >= TRUCKS) continue;
      let i = 1; while (i < p.length - 1 && p[i][2] < this.clock) i++;
      const a = p[i - 1], b = p[i], k = clamp((this.clock - a[2]) / Math.max(b[2] - a[2], 1e-3));
      this.truck.set(mix(a[0], b[0], k), 0.012, mix(a[1], b[1], k));
      const fade = Math.min(smooth(from, from + 6, this.clock), 1 - smooth(to - 6, to, this.clock)) * smooth(1.6, 2.6, this.age);
      this.trucks.put(n++, this.truck, 7.5, this.amber, { alpha: fade * show, pulse: this.view === 'harvest' ? n * 0.17 : -1 });
    }
    for (; n < TRUCKS + 1; n++) this.trucks.put(n, this.truck, 1, this.amber, { alpha: 0 });
  }
}
