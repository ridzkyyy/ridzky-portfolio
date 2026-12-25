import { Color, Mesh, PlaneGeometry, Scene, ShaderMaterial, Vector2, Vector3, type WebGLRenderer } from 'three';
import data from './data/route.json';
import { HAZE, Rig, Spring, aim, clamp, damp, dots, hazeGlsl, ink, mix, picture, project, ribbon, smooth } from './kit';
import type { LiveScene, Spot } from './scene';
import type { Fact } from './slides';

const HOURS = 24;
export const drives = data.trips.map((t) => t.t);
const [START_HOUR, START_MINUTE] = data.start.split(':').map(Number);

const W = 8.4, D = W / data.aspect, HILLS = 0.3;
const at = (x: number, y: number, h = 0.012) => new Vector3((x - 0.5) * W, h, (y - 0.5) * D);

const legs = data.trips.map((t) => {
  const p = t.path.map(([x, y]) => at(x, y)), step = p.map((q, i) => (i ? q.distanceTo(p[i - 1]) : 0)), all = step.reduce((a, b) => a + b, 0) || 1;
  let run = 0;
  return { points: p, at: step.map((s) => { run += s; return mix(t.t[0], t.t[1], run / all); }) };
});
const stops = data.trips.slice(0, -1).map((t, i) => ({ from: t.t[1], to: data.trips[i + 1].t[0], place: legs[i].points[legs[i].points.length - 1] })).filter((s) => s.to - s.from > 0.4);

const pace = (h: number) => (data.trips.some((t) => h >= t.t[0] && h < t.t[1]) ? 0.72 : 5.5);

const kmAt = (h: number) => data.trips.reduce((km, t) => km + t.km * clamp((h - t.t[0]) / (t.t[1] - t.t[0])), 0);
const clockAt = (h: number) => { const m = Math.floor(START_HOUR * 60 + START_MINUTE + h * 60) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`; };

export class Route implements LiveScene {
  readonly scene = new Scene();
  private rig = new Rig(26);
  readonly camera = this.rig.camera;
  private hour = 0; private age = 0; private held = 0;
  private turn = new Spring(0, 36, 11); private tip = new Spring(0, 36, 11); private spin = 0; private lean = 0;
  private core!: ReturnType<typeof ribbon>; private halo!: ReturnType<typeof ribbon>; private plan!: ReturnType<typeof ribbon>; private under!: ReturnType<typeof ribbon>;
  private marks = dots(stops.length + 2);
  private truck = new Vector3(); private look = new Vector3();
  private portrait = false;
  private amber = ink('#ffb21e'); private white = new Color(1, 1, 1); private quiet = ink('#ffe2a6');

  async load(renderer: WebGLRenderer, small: boolean) {
    const [map, relief] = await Promise.all([picture(`/live/sumatra${small ? '-s' : ''}.webp`, renderer, 12), picture('/live/relief.webp', renderer, 1)]);
    const land = new ShaderMaterial({
      uniforms: { uMap: { value: map }, uRelief: { value: relief }, uHaze: { value: ink(HAZE) }, uSize: { value: new Vector2(W, D) }, uFade: { value: new Vector2(6.2, 11.5) }, uHills: { value: HILLS } },
      vertexShader: `uniform sampler2D uRelief; uniform float uHills; varying vec3 vWorld; varying vec2 vMap;
        void main() { vMap = uv; float h = texture2D(uRelief, uv).r; vec3 p = position; p.y = h * h * uHills; vWorld = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `uniform sampler2D uMap, uRelief; varying vec3 vWorld; varying vec2 vMap; ${hazeGlsl}
        float high(vec2 p) { float h = texture2D(uRelief, p).r; return h * h; }
        void main() {
          vec3 c = texture2D(uMap, vMap).rgb; vec2 e = vec2(1.0 / 512.0, 0.0);
          vec2 slope = vec2(high(vMap + e) - high(vMap - e), high(vMap + e.yx) - high(vMap - e.yx));
          c *= clamp(1.0 + dot(slope, vec2(2.6, -2.2)), 0.55, 1.6);
          gl_FragColor = vec4(haze(c, vWorld, cameraPosition), 1.0);
        }`,
    });
    const plane = new PlaneGeometry(W, D, small ? 160 : 300, small ? 156 : 294); plane.rotateX(-Math.PI / 2);
    this.scene.add(new Mesh(plane, land));
    const line = (tint: Color) => legs.map((l) => ({ ...l, tint }));
    this.plan = ribbon(line(this.white), 1.6, false); this.plan.uniforms.uAlpha.value = 0.34;
    this.under = ribbon(line(ink('#05090a')), 7, false); this.under.uniforms.uAlpha.value = 0.4;
    this.halo = ribbon(line(this.amber), 30, true); this.halo.uniforms.uAlpha.value = 0.85;
    this.core = ribbon(line(ink('#ffcf6b')), 3.6, false);
    [this.plan, this.under, this.halo, this.core].forEach((r, i) => { r.mesh.renderOrder = 2 + i; this.scene.add(r.mesh); });
    this.marks.points.renderOrder = 8; this.scene.add(this.marks.points);
  }
  resize(width: number, height: number, dpr: number) {
    this.portrait = width < height;
    aim(this.camera, width, height, this.portrait ? 0.5 : 0.6, this.portrait ? 0.38 : 0.44);
    for (const r of [this.plan, this.under, this.halo, this.core]) r.uniforms.uView.value.set(width, height);
    this.marks.uniforms.uDpr.value = dpr;
  }
  enter() { this.age = 0; this.hour = 0; this.held = 0; }
  point(p: { x: number; y: number } | null) { this.turn.target = p ? p.x * 0.14 : 0; this.tip.target = p ? p.y * 0.06 : 0; }
  drag(dx: number, dy: number) { this.spin = clamp(this.spin - dx * 1.8, -1.1, 1.1); this.lean = clamp(this.lean + dy * 0.8, -0.3, 0.45); }
  set(hour: number | string) { this.hour = clamp(+hour, 0, HOURS - 1e-3); this.held = 1.4; }
  value() { return this.hour; }
  fact(): Fact {
    const stop = stops.find((s) => this.hour >= s.from && this.hour < s.to);
    return { on: 'truk', clock: clockAt(this.hour), km: Math.round(kmAt(this.hour)), parked: stop ? Math.round((stop.to - stop.from) * 60) : null };
  }
  spot(): Spot | null { if (this.age < 1.4) return null; const [x, y] = project(this.truck, this.camera); return { id: 'truck', x, y }; }

  private place(h: number, out: Vector3) {
    let last = legs[0].points[0];
    for (const l of legs) {
      if (h < l.at[0]) break;
      if (h <= l.at[l.at.length - 1]) {
        let i = 1; while (i < l.at.length - 1 && l.at[i] < h) i++;
        return out.lerpVectors(l.points[i - 1], l.points[i], clamp((h - l.at[i - 1]) / Math.max(l.at[i] - l.at[i - 1], 1e-4)));
      }
      last = l.points[l.points.length - 1];
    }
    return out.copy(last);
  }
  frame(dt: number) {
    this.age += dt;
    if (this.held > 0) this.held -= dt;
    else if (this.age > 1.2) this.hour += dt * pace(this.hour);
    if (this.hour >= HOURS - 0.02) this.hour = 0;
    this.place(this.hour, this.truck);
    this.core.uniforms.uNow.value = this.halo.uniforms.uNow.value = this.under.uniforms.uNow.value = this.hour;
    this.halo.uniforms.uFrom.value = this.hour - 3.2;
    this.marks.uniforms.uTime.value += dt;
    stops.forEach((s, i) => { const on = this.hour >= s.from; this.marks.put(i, s.place, on ? 6.5 : 4.5, this.quiet, { ring: 1, alpha: on ? 1 : 0.5, pulse: this.hour >= s.from && this.hour < s.to ? 0 : -1 }); });
    this.marks.put(stops.length, this.truck, 11, this.amber, { pulse: 0 }); this.marks.put(stops.length + 1, this.truck, 11, this.amber, { pulse: 0.5, alpha: 0.9 });
    const r = this.rig, open = 1 - smooth(0, 3, this.age), wide = r.camera.aspect;
    const goalX = mix(this.truck.x, 0.05, this.portrait ? 0.45 : 0.4), goalZ = mix(this.truck.z, 0.05, 0.46);
    if (this.age <= dt) this.look.set(goalX, 0, goalZ);
    this.look.x = damp(this.look.x, goalX, 1.6, dt); this.look.z = damp(this.look.z, goalZ, 1.6, dt);
    r.target.set(this.look.x, 0, this.look.z);
    r.azimuth = (this.portrait ? -0.2 : -0.5) + Math.sin(this.age * 0.09) * 0.06 + this.turn.step(dt) + this.spin;
    r.elevation = mix(this.portrait ? 0.8 : 0.74, 1.32, open * open) - this.tip.step(dt) + this.lean;
    r.distance = (this.portrait ? 6.2 : mix(5.4, 4.2, smooth(1.2, 1.9, wide))) + open * 3.2;
    r.apply();
  }
}
