import { mix } from '../lib';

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
  eye: number[];
  mouth: number[];
  pose: [yaw: number, pitch: number, roll: number, right: number, down: number][];
}
const kept = new Map<Clip, Promise<Reading>>();
export function reading(id: Clip) {
  if (!kept.has(id)) kept.set(id, fetch(`/ai/${id}.json`).then((r) => r.json() as Promise<Reading>).catch((e) => { kept.delete(id); throw e; }));
  return kept.get(id)!;
}

export function between(list: number[], at: number) {
  const i = Math.min(Math.floor(at), list.length - 1);
  return mix(list[i], list[Math.min(i + 1, list.length - 1)], at - i) / 100;
}
export function poseAt({ pose }: Reading, at: number) {
  const i = Math.min(Math.floor(at / 2), pose.length - 1), a = pose[i], b = pose[Math.min(i + 1, pose.length - 1)];
  return a.map((v, k) => mix(v, b[k], at / 2 - i) / 100);
}
