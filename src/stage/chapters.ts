import type { SetId } from './sets';

/** How a set is seen. The camera distance comes from the size of the set, in scene.ts. */
export interface View {
  /** How far the objects are turned, in radians. */
  yaw: number;
  /** Camera elevation in radians. */
  pitch: number;
  /** Where the objects sit across a wide screen, 0 to 1. */
  at: number;
}

export interface Chapter {
  set: SetId;
  ground: string;
  ink: string;
  accent: string;
  view: View;
}

/** Every chapter keeps its objects here, clear of the copy on the right. */
export const CHAPTER_AT = 0.3;

const DESK: View = { yaw: 0.32, pitch: 0.24, at: CHAPTER_AT };
const INK = '#16130d';
const LIGHT = '#ffffff';
const RED = '#f0441f';
const YELLOW = '#ffc629';

export const HERO: Chapter = { set: 'hero', ground: '#1d4ed8', ink: LIGHT, accent: RED, view: { yaw: -0.66, pitch: 0.1, at: 0.5 } };
export const CLOSE = { ground: YELLOW, ink: INK };

const chapter = (set: SetId, ground: string, ink: string, view: Partial<View> = {}, accent = RED): Chapter => ({ set, ground, ink, accent, view: { ...DESK, ...view } });

export const CASES: Record<string, Chapter> = {
  fleet: chapter('fleet', '#c93a1e', LIGHT),
  pipeline: chapter('pipeline', '#b9dcff', INK, { yaw: 0.2, pitch: 0.28 }),
  hub: chapter('hub', '#0f6b63', LIGHT, { yaw: 0.25, pitch: 0.42 }),
  video: chapter('video', '#14171a', '#f5f4ef'),
  registry: chapter('registry', '#f6b8c4', INK, { yaw: 0.28, pitch: 0.3 }),
  rekap: chapter('rekap', '#12694a', LIGHT, { yaw: 0.3, pitch: 0.42 }),
};

/** The other projects, which appear as still pictures made with tools/shots. */
export const OTHERS: Partial<Record<SetId, Chapter>> = {
  'mcp-lab': chapter('mcp-lab', '#6b4fd8', LIGHT),
  'fleet-mcp': chapter('fleet-mcp', '#f0441f', LIGHT),
  fatigue: chapter('fatigue', '#ff8a5c', INK),
  safety: chapter('safety', '#ffc629', INK, { yaw: -0.3 }),
  control: chapter('control', '#1d4ed8', LIGHT),
  idle: chapter('idle', '#cfe3b4', INK, { yaw: -0.3 }),
  payload: chapter('payload', '#3a4149', LIGHT, { yaw: 0.35 }),
  haul: chapter('haul', '#b9dcff', INK),
  support: chapter('support', '#0f6b63', LIGHT, { yaw: -0.3 }),
  console: chapter('console', '#c93a1e', LIGHT),
  harvest: chapter('harvest', '#e9d9a6', INK, { yaw: -0.3 }),
  alarm: chapter('alarm', '#f6b8c4', INK),
  canbus: chapter('canbus', '#ffc629', INK, { yaw: 0.3 }),
  trips: chapter('trips', '#a8e6c5', INK, { yaw: -0.3 }),
  bridges: chapter('bridges', '#1d4ed8', LIGHT),
  office: chapter('office', '#e9e4d6', INK),
  wedding: chapter('wedding', '#7a2636', LIGHT),
};

export const chapterOf = (id: string): Chapter => CASES[id] ?? HERO;

export function mixView(a: View, b: View, t: number): View {
  const out = { ...a };
  for (const key of Object.keys(a) as (keyof View)[]) out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}
