import { Mesh, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, ShaderMaterial, Vector2, Vector3, type WebGLRenderer } from 'three';
import { Spring, aim, clamp, damp, ink, picture, project, smooth } from './kit';
import type { LiveScene, Spot } from './scene';

export interface Sheet { file: string; aspect: number; ids: string[]; rows: number[]; read: [number, number]; paper: string; shade: string }

export const stock: Sheet = {
  file: 'stock', aspect: 3160 / 2283, ids: ['beras', 'telur', 'ayam', 'wortel', 'minyak', 'kecap', 'kol'],
  rows: [0.0854, 0.2317, 0.3776, 0.5234, 0.643, 0.7889, 0.9085, 1], read: [0.0, 0.36], paper: '#fffaf0', shade: '#2b2620',
};
export const letters: Sheet = {
  file: 'letters', aspect: 2974 / 2034, ids: ['rapat', 'edaran', 'balasan', 'laporan', 'bmn', 'nota', 'tugas', 'sosialisasi'],
  rows: [0.233, 0.3289, 0.4248, 0.5206, 0.6165, 0.7124, 0.8082, 0.9041, 1], read: [-0.02, 0.46], paper: '#fffdf6', shade: '#1d2036',
};

const WIDE = 10;

export class SheetScene implements LiveScene {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(24, 1, 0.1, 60);
  private material!: ShaderMaterial;
  private row = 1; private since = 0; private quiet = 9; private age = 0;
  private at: Vector2 | null = null; private ray = new Raycaster();
  private side = new Spring(0, 30, 10); private slide = 0;
  private focus = new Vector3(); private depth = 5; private band = new Vector2(0, 1);
  private portrait = false; private seen = new Vector3(); private far = 9.8;
  constructor(private sheet: Sheet) {}

  private middle(i: number) { const { rows } = this.sheet; return (rows[i] + rows[i + 1]) / 2; }
  private y(v: number) { return (0.5 - v) * (WIDE / this.sheet.aspect); }

  async load(renderer: WebGLRenderer, small: boolean) {
    const map = await picture(`/live/${this.sheet.file}${small ? '-s' : ''}.webp`, renderer, 8);
    this.material = new ShaderMaterial({
      uniforms: { uMap: { value: map }, uFocus: { value: 5 }, uBlur: { value: 60 }, uBand: { value: this.band }, uView: { value: new Vector2(1, 1) }, uPaper: { value: ink(this.sheet.paper) }, uShade: { value: ink(this.sheet.shade) } },
      vertexShader: 'varying vec2 vUv; varying float vDepth; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); vDepth = -p.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: `
        uniform sampler2D uMap; uniform float uFocus, uBlur; uniform vec2 uBand, uView; uniform vec3 uPaper, uShade; varying vec2 vUv; varying float vDepth;
        void main() {
          float r = clamp(abs(vDepth - uFocus) / vDepth * uBlur - 1.6, 0.0, uBlur * 0.42);
          vec2 dx = dFdx(vUv), dy = dFdy(vUv); vec3 c;
          if (r < 0.5) c = textureGrad(uMap, vUv, dx, dy).rgb;
          else {
            c = vec3(0.0); float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.283, size = max(1.0, r * 0.42);
            for (int i = 0; i < 20; i++) {
              float a = float(i) * 2.39996 + grain * 0.12, d = sqrt((float(i) + 0.5) / 20.0) * r;
              c += textureGrad(uMap, vUv + (dx * cos(a) + dy * sin(a)) * d, dx * size, dy * size).rgb;
            }
            c /= 20.0;
          }
          vec2 s = gl_FragCoord.xy / uView; float v = 1.0 - vUv.y, on = smoothstep(uBand.x - 0.012, uBand.x + 0.012, v) * (1.0 - smoothstep(uBand.y - 0.012, uBand.y + 0.012, v));
          float light = smoothstep(-0.25, 1.15, s.x * 0.62 + s.y * 0.6);
          c *= mix(uShade, uPaper, 0.36 + 0.64 * light) * mix(0.88, 1.03, on) * (1.0 - 0.62 * smoothstep(0.84, 1.0, s.y));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    this.scene.add(new Mesh(new PlaneGeometry(WIDE * 3, (WIDE / this.sheet.aspect) * 3), this.material));
    const uv = (this.scene.children[0] as Mesh).geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3 - 1, uv.getY(i) * 3 - 1);
    this.home();
  }
  private home() { this.focus.set(this.x(), this.y(this.middle(this.row)), 0); }
  private x() { const seen = 2 * this.far * Math.tan(Math.PI / 15) * this.camera.aspect; return (this.sheet.read[0] + this.slide - 0.5) * WIDE + seen * (this.portrait ? 0.4 : 0.43); }
  resize(width: number, height: number, dpr: number, roof: number) {
    this.portrait = width < height; this.far = this.portrait ? 13.5 : 9.8;
    aim(this.camera, width, height, this.portrait ? 0.5 : 0.48, this.portrait ? roof * 0.52 : 0.42);
    this.material.uniforms.uView.value.set(width * dpr, height * dpr);
    this.material.uniforms.uBlur.value = height * dpr * 0.085;
  }
  enter() { this.age = 0; this.row = 0; this.since = 1.4; this.quiet = 9; }
  point(p: { x: number; y: number } | null) { this.at = p ? new Vector2(p.x, p.y) : null; this.side.target = p ? p.x : 0; if (p) { this.quiet = 0; this.pick(); } }
  drag(dx: number, dy: number) { this.slide = clamp(this.slide - dx * 0.5, -0.12, 0.5); if (Math.abs(dy) > 0.02) this.quiet = 0; }
  set() {}
  private pick() {
    if (!this.at) return;
    this.ray.setFromCamera(this.at, this.camera);
    const { origin: o, direction: d } = this.ray.ray, t = -o.z / d.z, v = 0.5 - ((o.y + d.y * t) * this.sheet.aspect) / WIDE;
    const i = this.sheet.rows.findIndex((_, k) => v >= this.sheet.rows[k] && v < this.sheet.rows[k + 1]);
    if (i >= 0) this.row = i;
  }
  spot(): Spot | null {
    if (this.age < 0.9) return null;
    this.seen.set((this.sheet.read[1] + 0.02 - 0.5) * WIDE, this.y(this.portrait ? this.sheet.rows[this.row + 1] : this.middle(this.row)), 0);
    const [x, y] = project(this.seen, this.camera);
    return { id: this.sheet.ids[this.row], x: clamp(x, 0.3, 0.8), y, below: this.portrait };
  }
  frame(dt: number) {
    this.age += dt; this.quiet += dt; this.since += dt;
    if (this.quiet > 2.4 && this.since > 2.6) { this.row = (this.row + 1) % this.sheet.ids.length; this.since = 0; }
    const rows = this.sheet.rows, k = this.quiet < 2.4 ? 5 : 2.6;
    this.band.x = damp(this.band.x, rows[this.row], 6, dt); this.band.y = damp(this.band.y, rows[this.row + 1], 6, dt);
    const y = this.y(this.middle(this.row)), hold = this.quiet < 2.4 ? 0.35 : 1;
    this.focus.x = damp(this.focus.x, this.x(), 2, dt); this.focus.y = damp(this.focus.y, this.y(0.5) * (1 - hold) + y * hold, this.quiet < 2.4 ? 0.8 : 1.5, dt);
    const c = this.camera, side = this.side.step(dt), far = this.far + (1 - smooth(0, 2.4, this.age)) * 1.6, a = -0.42 + side * 0.07 + Math.sin(this.age * 0.17) * 0.03, e = 0.74;
    c.position.set(this.focus.x + Math.sin(a) * Math.cos(e) * far, this.focus.y - Math.cos(a) * Math.cos(e) * far, Math.sin(e) * far);
    c.up.set(0.1, 1, 0).normalize(); c.lookAt(this.focus); c.updateMatrixWorld();
    this.seen.set(this.focus.x, y, 0);
    const goal = -this.seen.applyMatrix4(c.matrixWorldInverse).z;
    this.depth = damp(this.depth, goal, k, dt);
    this.material.uniforms.uFocus.value = this.depth;
    if (this.quiet < 2.4 && this.at) this.pick();
  }
}
