import { FramebufferTexture, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector4, WebGLRenderer } from 'three';
import { Farm } from './farm';
import { HAZE, clamp } from './kit';
import { Rings } from './rings';
import { Route, drives } from './route';
import type { LiveScene } from './scene';
import { SheetScene, letters, stock } from './sheet';
import type { Box, Frame, Show, Snapshot } from './show';
import { slides, type Fact, type Slide } from './slides';

const make: Record<Slide, () => LiveScene> = {
  kebun: () => new Farm(), dapur: () => new SheetScene(stock), nikahan: () => new Rings(), kantor: () => new SheetScene(letters), truk: () => new Route(),
};

const STAY_SECONDS: Record<Slide, number> = { kebun: 9, dapur: 8, nikahan: 7, kantor: 7, truk: 13 };
const REVEAL = 1.05;
const REST = 2.5, OPENING = -2;

export class Stage implements Show {
  private renderer: WebGLRenderer;
  private scenes = new Map<Slide, { scene: LiveScene; ready: boolean; loading: Promise<void> }>();
  private state: Snapshot = { active: slides[0], playing: true, live: false };
  private listeners = new Set<() => void>();
  private raf = 0; private last = 0; private shown = true; private width = 1; private height = 1; private roof = 1; private dpr = 1; private small: boolean;
  private stay = 0; private cover = 1; private slow = 0; private frames = 0; private gone = false; private wish: Slide | null = null;
  private frozen: FramebufferTexture | null = null;
  private veil: ShaderMaterial; private veilScene = new Scene(); private flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  onFrame: (f: Frame) => void = () => {};
  boxOf: (id: Slide) => Box | undefined = () => undefined;
  readonly drives = drives;
  private idle = OPENING; private share = 1;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.autoClear = true; this.renderer.setClearColor(HAZE, 1);
    this.small = Math.min(innerWidth, innerHeight) < 700;
    this.veil = new ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uOld: { value: null }, uView: { value: new Vector2(1, 1) }, uBox: { value: new Vector4() }, uRound: { value: 0 }, uT: { value: 0 } },
      vertexShader: 'varying vec2 vAt; void main(){ vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D uOld; uniform vec2 uView; uniform vec4 uBox; uniform float uRound, uT; varying vec2 vAt;
        void main() {
          vec2 p = vAt * uView, c = uBox.xy + uBox.zw * 0.5, q = abs(p - c) - uBox.zw * 0.5 + uRound;
          float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRound;
          vec3 old = texture2D(uOld, (vAt - 0.5) * (1.0 - 0.05 * uT) + 0.5).rgb * (1.0 - 0.45 * uT) * (1.0 - 0.5 * exp(-max(d, 0.0) / 26.0) * (1.0 - uT));
          float edge = smoothstep(-2.2, 0.0, d) * (1.0 - uT) * 0.5;
          gl_FragColor = d > 0.0 ? vec4(old, 1.0) : vec4(vec3(1.0), edge);
        }`,
    });
    const quad = new Mesh(new PlaneGeometry(2, 2), this.veil); quad.frustumCulled = false; this.veilScene.add(quad);
    document.addEventListener('visibilitychange', this.wake);
    canvas.addEventListener('webglcontextrestored', () => { this.idle = 0; });
  }

  snapshot = () => this.state;
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  private change(p: Partial<Snapshot>) { this.state = { ...this.state, ...p }; this.listeners.forEach((f) => f()); }

  private open(id: Slide) {
    let s = this.scenes.get(id);
    if (!s) {
      const scene = make[id](), entry = { scene, ready: false, loading: Promise.resolve() };
      entry.loading = scene.load(this.renderer, this.small).then(async () => {
        if (this.gone) return;
        scene.resize(this.width, this.height, this.dpr * this.share, this.roof); scene.enter(); scene.frame(1 / 60);
        await this.renderer.compileAsync(scene.scene, scene.camera); entry.ready = true;
      }).catch(() => { this.scenes.delete(id); });
      this.scenes.set(id, (s = entry));
    }
    return s;
  }
  private get current() { return this.scenes.get(this.state.active)!; }

  async start(chosen: () => Slide): Promise<void> {
    const id = chosen(), first = this.open(id); await first.loading;
    if (this.gone) return;
    if (!first.ready) throw new Error('the first picture did not load');
    if (chosen() !== id) return this.start(chosen);
    first.scene.enter(); this.change({ active: id, live: true }); this.wake();
    this.open(this.next());
  }
  private next(step = 1): Slide { return slides[(slides.indexOf(this.state.active) + step + slides.length) % slides.length]; }

  async go(id: Slide, from?: Box) {
    this.stay = 0; this.wish = id; if (id === this.state.active) return;
    const entry = this.open(id); await entry.loading;
    if (this.gone || !entry.ready || this.wish !== id || this.state.active === id) return;
    this.draw(0); this.freeze();
    const b = from ?? this.boxOf(id) ?? { x: this.width * 0.5, y: this.height * 0.45, w: 0, h: 0 };
    this.veil.uniforms.uBox.value.set(b.x, this.height - b.y - b.h, b.w, b.h); this.from = b; this.cover = 0;
    this.idle = OPENING; entry.scene.enter(); this.change({ active: id }); this.open(this.next()); this.wake();
  }
  private from: Box = { x: 0, y: 0, w: 0, h: 0 };
  step(by: 1 | -1) { void this.go(this.next(by)); }
  play(on: boolean) { this.change({ playing: on }); if (on) this.stay = 0; }

  private freeze() {
    const { width: w, height: h } = this.canvas;
    if (!this.frozen || this.frozen.image.width !== w || this.frozen.image.height !== h) { this.frozen?.dispose(); this.frozen = new FramebufferTexture(w, h); this.veil.uniforms.uOld.value = this.frozen; }
    this.renderer.copyFramebufferToTexture(this.frozen);
  }

  resize(width: number, height: number, roof: number) {
    if (!width || !height || (width === this.width && height === this.height && roof === this.roof)) return;
    this.width = width; this.height = height; this.roof = roof;
    this.dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt((this.small ? 1.7e6 : 4.2e6) / (width * height)));
    this.fit();
  }
  private fit() {
    const dpr = this.dpr * this.share;
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(this.width, this.height, false); this.cover = 1;
    this.veil.uniforms.uView.value.set(this.width, this.height);
    for (const s of this.scenes.values()) if (s.ready) s.scene.resize(this.width, this.height, dpr, this.roof);
    if (this.state.live) this.draw(0);
  }
  scale(share: number) { if (share === this.share) return; this.share = share; this.fit(); }
  fact(): Fact | null {
    const s = this.scenes.get(this.state.active)?.scene, id = s?.spot()?.id; if (!s || !id) return null;
    if (s instanceof Farm) return s.fact();
    if (s instanceof Route) return s.fact();
    return { on: this.state.active as 'dapur' | 'kantor', row: id };
  }

  visible(on: boolean) { this.shown = on; this.wake(); }
  private wake = () => {
    const run = this.state.live && this.shown && !document.hidden && !this.gone;
    if (run && !this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.tick); }
    if (!run && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
  };
  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const real = this.last ? (now - this.last) / 1000 : 1 / 60, dt = Math.min(real, 0.05); this.last = now;
    this.idle += dt;
    const still = !this.state.playing && this.idle > REST && this.cover >= 1;
    if (!still) { this.draw(dt); this.watch(real); }
    if (this.state.playing && this.cover >= 1) { this.stay += dt; if (this.stay > STAY_SECONDS[this.state.active]) { this.stay = 0; this.step(1); } }
    const s = this.current.scene;
    this.onFrame({ progress: clamp(this.stay / STAY_SECONDS[this.state.active]), spot: this.cover < 1 ? null : s.spot(), value: s.value?.() ?? null });
  };
  private draw(dt: number) {
    const s = this.current.scene; if (dt) s.frame(dt);
    s.camera.updateMatrixWorld(); this.renderer.render(s.scene, s.camera);
    if (this.cover < 1) {
      this.cover = Math.min(1, this.cover + dt / REVEAL);
      const t = this.cover, e = t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2, b = this.from, w = this.width, h = this.height, pad = 60 * e;
      const x = b.x + (-pad - b.x) * e, y = b.y + (-pad - b.y) * e, r = b.x + b.w + (w + pad - b.x - b.w) * e, z = b.y + b.h + (h + pad - b.y - b.h) * e;
      this.veil.uniforms.uBox.value.set(x, h - z, r - x, z - y); this.veil.uniforms.uRound.value = Math.min(28 + 40 * e, (r - x) / 2, (z - y) / 2); this.veil.uniforms.uT.value = e;
      this.renderer.autoClear = false; this.renderer.render(this.veilScene, this.flat); this.renderer.autoClear = true;
    }
  }
  private watch(real: number) {
    if (this.cover < 1 || real > 0.25) return;
    this.slow = this.slow * 0.94 + real * 0.06; this.frames++;
    if (this.frames > 90 && this.slow > 0.0235 && this.dpr > 0.85) { this.dpr = Math.max(0.8, this.dpr * 0.8); this.frames = 0; this.fit(); }
  }

  point(x: number | null, y = 0) { this.idle = 0; if (this.current?.ready) this.current.scene.point(x === null ? null : { x: (x / this.width) * 2 - 1, y: 1 - (y / this.height) * 2 }); }
  drag(dx: number, dy: number) { this.idle = 0; this.stay = Math.min(this.stay, STAY_SECONDS[this.state.active] * 0.35); if (this.current?.ready) this.current.scene.drag(dx / this.width, dy / this.height); }
  set(value: number | string) { this.idle = this.stay = 0; if (this.current?.ready) this.current.scene.set(value); }

  dispose() {
    this.gone = true; this.wake(); cancelAnimationFrame(this.raf); this.raf = 0;
    document.removeEventListener('visibilitychange', this.wake); this.renderer.dispose(); this.renderer.forceContextLoss(); this.listeners.clear();
  }
}
