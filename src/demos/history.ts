export type Line = 'yawn' | 'eyes';
export type Version = 'v1' | 'v2' | 'v3' | 'v4' | 'v3b' | 'v5' | 'v6';
export type Kind = 'score' | 'missed' | 'wrong';
export interface Pair {
  kind: Kind;
  was: number;
  now: number;
  than: Version;
}
interface Entry { id: Version; mark?: Partial<Record<Line, 'best' | 'held'>>; yawn: Pair[]; eyes: Pair[] }

export const HISTORY: Entry[] = [
  { id: 'v1', yawn: [], eyes: [] },
  { id: 'v2', yawn: [], eyes: [] },
  { id: 'v3', yawn: [{ kind: 'score', was: 0.59, now: 0.98, than: 'v1' }], eyes: [{ kind: 'score', was: 0.63, now: 0.93, than: 'v1' }] },
  { id: 'v4', yawn: [{ kind: 'missed', was: 100, now: 79, than: 'v3' }], eyes: [] },
  { id: 'v3b', yawn: [{ kind: 'missed', was: 100, now: 24, than: 'v3' }], eyes: [] },
  { id: 'v5', mark: { yawn: 'held', eyes: 'held' }, yawn: [{ kind: 'wrong', was: 100, now: 53, than: 'v4' }, { kind: 'missed', was: 100, now: 68, than: 'v4' }], eyes: [{ kind: 'wrong', was: 100, now: 125, than: 'v4' }] },
  { id: 'v6', mark: { yawn: 'best' }, yawn: [{ kind: 'wrong', was: 100, now: 47, than: 'v4' }, { kind: 'missed', was: 100, now: 55, than: 'v4' }], eyes: [{ kind: 'wrong', was: 100, now: 17, than: 'v4' }] },
];

export const reach = (p: Pair) => (p.kind === 'score' ? 1 : Math.max(p.was, p.now));
