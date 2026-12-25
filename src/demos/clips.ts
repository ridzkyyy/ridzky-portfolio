export type Clip = 'closed' | 'blink' | 'yawn' | 'smoke';

interface Entry {
  part: 'eye' | 'mouth';
  real: boolean;
  hidden: [number, number][];
}
export const CLIPS: Record<Clip, Entry> = {
  closed: { part: 'eye', real: true, hidden: [] },
  blink: { part: 'eye', real: false, hidden: [] },
  yawn: { part: 'mouth', real: true, hidden: [[87, 112]] },
  smoke: { part: 'mouth', real: false, hidden: [[0, 31], [73, 114], [170, 181], [195, 201]] },
};
export const clipIds = Object.keys(CLIPS) as Clip[];
export const FPS = 20;

export interface Reading {
  values: number[];
  points: number[][];
}
const kept = new Map<Clip, Promise<Reading>>();
export function reading(id: Clip) {
  if (!kept.has(id)) kept.set(id, fetch(`/ai/${id}.json`).then((r) => r.json() as Promise<Reading>).catch((e) => { kept.delete(id); throw e; }));
  return kept.get(id)!;
}

export function pointsAt({ points }: Reading, at: number) {
  const a = points[at >> 1], b = points[Math.min((at + 1) >> 1, points.length - 1)];
  return a.map((v, i) => (v + b[i]) / 2);
}

export function ring(p: number[], from: number, to: number) {
  const n = to - from, at = (i: number, k: number) => p[(from + ((i + n) % n)) * 2 + k];
  const near = (i: number, by: number) => [0, 1].map((k) => (at(i, k) + (at(i + by, k) - at(i - by, k)) / 6).toFixed(1)).join(' ');
  return `M${at(0, 0)} ${at(0, 1)}${Array.from({ length: n }, (_, i) => `C${near(i, 1)} ${near(i + 1, -1)} ${at(i + 1, 0)} ${at(i + 1, 1)}`).join('')}Z`;
}
