export type Line = 'yawn' | 'eyes';
export type Version = 'v1' | 'v2' | 'v3' | 'v4' | 'v3b' | 'v5' | 'v6';
export type Kind = 'score' | 'caught' | 'missed' | 'wrong';
export interface Pair {
  kind: Kind;
  was: number;
  now: number;
  of: number;
  than: Version | 'old';
}
interface Entry { id: Version; mark?: Partial<Record<Line, 'best' | 'held'>>; yawn: Pair[]; eyes: Pair[] }

export const HISTORY: Entry[] = [
  { id: 'v1', yawn: [{ kind: 'score', was: 0.446, now: 0.592, of: 1, than: 'old' }], eyes: [{ kind: 'score', was: 0.692, now: 0.628, of: 1, than: 'old' }] },
  { id: 'v2', yawn: [], eyes: [] },
  { id: 'v3', yawn: [{ kind: 'score', was: 0.592, now: 0.979, of: 1, than: 'v1' }], eyes: [{ kind: 'score', was: 0.692, now: 0.925, of: 1, than: 'old' }] },
  { id: 'v4', yawn: [{ kind: 'caught', was: 0.916, now: 0.934, of: 1, than: 'v3' }], eyes: [] },
  { id: 'v3b', yawn: [{ kind: 'missed', was: 59, now: 14, of: 829, than: 'v3' }], eyes: [] },
  { id: 'v5', mark: { yawn: 'held', eyes: 'held' }, yawn: [{ kind: 'wrong', was: 361, now: 193, of: 1168, than: 'v4' }, { kind: 'caught', was: 420, now: 433, of: 461, than: 'v4' }], eyes: [{ kind: 'wrong', was: 114, now: 142, of: 1796, than: 'v4' }] },
  { id: 'v6', mark: { yawn: 'best' }, yawn: [{ kind: 'wrong', was: 394, now: 184, of: 762, than: 'v4' }, { kind: 'caught', was: 401, now: 418, of: 439, than: 'v4' }], eyes: [{ kind: 'wrong', was: 624, now: 109, of: 7610, than: 'v4' }] },
];

export const reach = (p: Pair) => (p.kind === 'wrong' || p.kind === 'missed' ? Math.max(p.was, p.now) : p.of);
