import { eyes, lips, triangles, type Points } from './face';
import { clamp, mix } from '../lib';

type Rgb = [number, number, number];
const ramp = (dark: Rgb, mid: Rgb, light: Rgb) => Array.from({ length: 32 }, (_, i) => {
  const v = i / 31, [a, b, k] = v < 0.5 ? [dark, mid, v * 2] : [mid, light, v * 2 - 1];
  return `rgb(${a.map((c, j) => Math.round(mix(c, b[j], k))).join()})`;
});
export const LAMP = ramp([13, 30, 34], [86, 134, 122], [252, 240, 212]);
export const NIGHT = ramp([20, 24, 26], [98, 105, 108], [232, 236, 238]);

const edges = (() => {
  const seen = new Set<number>();
  for (let i = 0; i < triangles.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = triangles[i + a], q = triangles[i + b]; seen.add(Math.min(p, q) * 1000 + Math.max(p, q)); }
  return [...seen].map((e) => [Math.floor(e / 1000), e % 1000]);
})();
const order = Array.from({ length: triangles.length / 3 }, (_, i) => i);
const at = new Float32Array(468 * 3), depth = new Float32Array(order.length);

export interface View {
  yaw: number;
  pitch: number;
  roll?: number;
  shift?: [number, number];
  zoom?: number;
  gaze: [number, number];
  hot: { eye: boolean; mouth: boolean };
  mirror?: boolean;
  tones?: string[];
}

export function draw(x: CanvasRenderingContext2D, p: Points, w: number, h: number, { yaw, pitch, roll = 0, shift = [0, 0], zoom = 1, gaze, hot, mirror, tones = LAMP }: View) {
  const s = Math.min(w / 19, h / 22) * zoom, cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll), m = mirror ? -1 : 1;
  for (let i = 0; i < 468; i++) {
    const X = p[i * 3] * cy + p[i * 3 + 2] * sy, Z = p[i * 3 + 2] * cy - p[i * 3] * sy, Y = p[i * 3 + 1] * cx - Z * sx, D = Z * cx + p[i * 3 + 1] * sx, f = 40 / (40 - D);
    at[i * 3] = w / 2 + shift[0] * s + m * (X * cr + Y * sr) * f * s; at[i * 3 + 1] = h / 2 + shift[1] * s - (Y * cr - X * sr + 0.5) * f * s; at[i * 3 + 2] = D;
  }
  const path = (ring: number[]) => { x.beginPath(); ring.forEach((i, k) => (k ? x.lineTo(at[i * 3], at[i * 3 + 1]) : x.moveTo(at[i * 3], at[i * 3 + 1]))); x.closePath(); };
  x.clearRect(0, 0, w, h); x.lineJoin = 'round';
  for (const t of order) depth[t] = at[triangles[t * 3] * 3 + 2] + at[triangles[t * 3 + 1] * 3 + 2] + at[triangles[t * 3 + 2] * 3 + 2];
  order.sort((a, b) => depth[a] - depth[b]);
  x.lineWidth = 0.8;
  for (const t of order) {
    const a = triangles[t * 3] * 3, b = triangles[t * 3 + 1] * 3, c = triangles[t * 3 + 2] * 3;
    const ux = (at[b] - at[a]) / s, uy = (at[a + 1] - at[b + 1]) / s, uz = at[b + 2] - at[a + 2], vx = (at[c] - at[a]) / s, vy = (at[a + 1] - at[c + 1]) / s, vz = at[c + 2] - at[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    if (nz * m <= 0) continue;
    nx /= l * m; ny /= l * m; nz /= l * m;
    const light = clamp(nx * -0.42 + ny * 0.5 + nz * 0.62) ** 1.25 * 0.94 + clamp(nx * 0.95 - 0.35) * 0.35;
    x.fillStyle = x.strokeStyle = tones[Math.round(clamp(light) * 31)];
    x.beginPath(); x.moveTo(at[a], at[a + 1]); x.lineTo(at[b], at[b + 1]); x.lineTo(at[c], at[c + 1]); x.closePath(); x.fill(); x.stroke();
  }
  x.lineWidth = Math.max(0.5, s * 0.02); x.strokeStyle = 'rgba(8,20,22,.2)'; x.beginPath();
  for (const [a, b] of edges) if (at[a * 3 + 2] + at[b * 3 + 2] > 1) { x.moveTo(at[a * 3], at[a * 3 + 1]); x.lineTo(at[b * 3], at[b * 3 + 1]); }
  x.stroke();
  for (const ring of eyes) {
    const a = ring[0] * 3, b = ring[8] * 3, ex = (at[a] + at[b]) / 2 + gaze[0] * s * 0.34, ey = (at[a + 1] + at[b + 1]) / 2 + gaze[1] * s * 0.16 - s * 0.05;
    x.save(); path(ring); x.fillStyle = '#eef0e6'; x.fill(); x.clip();
    x.fillStyle = '#23403f'; x.beginPath(); x.arc(ex, ey, s * 0.62, 0, 7); x.fill();
    x.fillStyle = '#071012'; x.beginPath(); x.arc(ex, ey, s * 0.31, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - s * 0.2, ey - s * 0.22, s * 0.12, 0, 7); x.fill();
    x.strokeStyle = 'rgba(4,12,14,.5)'; x.lineWidth = s * 0.3; path(ring); x.stroke(); x.restore();
    x.strokeStyle = hot.eye ? '#ff5340' : '#ffc24b'; x.lineWidth = Math.max(1.6, s * 0.09); path(ring); x.stroke();
  }
  path(lips); x.fillStyle = '#1b0c0d'; x.fill(); x.strokeStyle = hot.mouth ? '#ff5340' : '#ffc24b'; x.lineWidth = Math.max(1.6, s * 0.09); x.stroke();
}
