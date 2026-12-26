import mesh from './face.json';

export type Points = ArrayLike<number>;
export const EYE_CLOSED_BELOW = 0.2;
export const MOUTH_OPEN_ABOVE = 0.55;

export const triangles = mesh.t;
const rest = Float32Array.from(mesh.v, (v) => v / 100);

const LIDS = [
  { up: [246, 161, 160, 159, 158, 157, 173], down: [7, 163, 144, 145, 153, 154, 155], fold: [247, 30, 29, 27, 28, 56, 190], corners: [33, 133] },
  { up: [466, 388, 387, 386, 385, 384, 398], down: [249, 390, 373, 374, 380, 381, 382], fold: [467, 260, 259, 257, 258, 286, 414], corners: [263, 362] },
];
export const eyes = LIDS.map((l) => [l.corners[0], ...l.up, l.corners[1], ...[...l.down].reverse()]);
export const lips = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
const upper = new Set([191, 80, 81, 82, 13, 312, 311, 310, 415]);
const lower = new Set([95, 88, 178, 87, 14, 317, 402, 318, 324, 146, 91, 181, 84, 17, 314, 405, 321, 375, 96, 89, 179, 86, 15, 316, 403, 319, 325, 77, 90, 180, 85, 16, 315, 404, 320, 307, 62, 292, 76, 306, 61, 291]);
const LINE = -4.28;

const far = (p: Points, a: number, b: number) => Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
const ratio = (p: Points, [a, b, c, d, e, f]: number[]) => (far(p, b, f) + far(p, c, e)) / (2 * far(p, a, d));
export const eyeOpen = (p: Points) => (ratio(p, [33, 160, 158, 133, 153, 144]) + ratio(p, [362, 385, 387, 263, 373, 380])) / 2;
export const mouthOpen = (p: Points) => far(p, 13, 14) / far(p, 78, 308);

const smooth = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x * x * (3 - 2 * x); };

export function pose(out: Float32Array, shut: number, wide: number) {
  out.set(rest);
  const lid = shut * 1.32 - 0.34;
  for (const l of LIDS) l.up.forEach((u, i) => {
    const d = l.down[i];
    for (let k = 0; k < 3; k++) {
      const gap = rest[d * 3 + k] - rest[u * 3 + k];
      out[u * 3 + k] += gap * Math.min(lid, 0.96);
      out[d * 3 + k] -= gap * 0.05 * shut;
      out[l.fold[i] * 3 + k] += gap * lid * 0.5;
    }
  });
  for (let i = 0; i < rest.length / 3; i++) {
    const x = rest[i * 3], y = rest[i * 3 + 1];
    if (lower.has(i)) { const c = 1 - Math.min(1, Math.abs(x) / 2.7) ** 2.4; out[i * 3 + 1] -= wide * 3.1 * c; out[i * 3 + 2] -= wide * 0.5 * c; out[i * 3] *= 1 - 0.13 * wide; continue; }
    if (upper.has(i)) out[i * 3 + 1] += wide * 0.32 * (1 - (x / 2.4) ** 2);
    if (y > LINE && y < LINE + 1 && Math.abs(x) < 2.45) continue;
    if (y < LINE + 1) { const w = smooth((LINE + 0.6 - y) / (1 + Math.abs(x) * 0.75)) * (1 - 0.35 * smooth((Math.abs(x) - 3.5) / 4)); out[i * 3 + 1] -= wide * 3.1 * w; out[i * 3 + 2] -= wide * 0.9 * w; }
    else if (y > 3.4) out[i * 3 + 1] += wide * 0.35 * smooth((y - 3.4) / 1.4) * smooth((7.5 - y) / 2);
  }
  return out;
}

const find = (goal: number, top: number, measure: (k: number) => number) => { let low = 0, high = top; for (let i = 0; i < 12; i++) { const k = (low + high) / 2; if (measure(k) < goal) low = k; else high = k; } return high; };
export function fit(out: Float32Array, eye: number, mouth: number) {
  const wide = find(mouth, 1.25, (k) => mouthOpen(pose(out, 0, k))), open = find(eye, 1.35, (k) => eyeOpen(pose(out, 1 - k, wide)));
  return pose(out, 1 - open, wide);
}

export type Look = 'calm' | 'blink' | 'asleep' | 'yawn';
export function look(eye: number, mouth: number, closedFor: number): Look {
  if (mouth > MOUTH_OPEN_ABOVE) return 'yawn';
  if (eye < EYE_CLOSED_BELOW) return closedFor > 1.2 ? 'asleep' : 'blink';
  return 'calm';
}
