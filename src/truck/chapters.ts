/** What the stage shows in one chapter. Every field is a number so two poses can be mixed while scrolling. */
export interface Pose {
  yaw: number;
  /** Camera elevation in radians. */
  pitch: number;
  /** World units that must fit across the truck's part of the screen. Smaller is closer. */
  span: number;
  lookX: number;
  lookY: number;
  /** Where the truck sits across a wide screen, 0 to 1. */
  at: number;
  drive: number;
  pings: number;
  lanes: number;
  intake: number;
  beam: number;
  explode: number;
  /** 0 shows the mining truck, 1 the delivery truck with its side open. */
  van: number;
}

export interface Chapter {
  ground: string;
  ink: string;
  accent: string;
  pose: Pose;
}

/** Every chapter keeps the truck here, clear of the copy on the right. */
export const CHAPTER_AT = 0.3;

const REST: Pose = { yaw: 0.6, pitch: 0.2, span: 11.5, lookX: -0.3, lookY: 2.5, at: CHAPTER_AT, drive: 0, pings: 0, lanes: 0, intake: 0, beam: 0, explode: 0, van: 0 };
const INK = '#16130d';
const LIGHT = '#ffffff';

export const HERO: Chapter = { ground: '#1d4ed8', ink: LIGHT, accent: '#f0441f', pose: { ...REST, yaw: 0.66, pitch: 0.1, span: 10.6, lookY: 2.4, at: 0.5, drive: 1 } };
export const CLOSE = { ground: '#ffc629', ink: INK };

export const CHAPTERS: Record<string, Chapter> = {
  fleet: { ground: '#c93a1e', ink: LIGHT, accent: LIGHT, pose: { ...REST, yaw: 0.28, pitch: 0.26, span: 12, lookY: 2.7, drive: 1, pings: 1 } },
  pipeline: { ground: '#b9dcff', ink: INK, accent: '#f0441f', pose: { ...REST, yaw: -0.62, pitch: 0.24, span: 12.5, lookY: 3.2, drive: 0.6, lanes: 1 } },
  hub: { ground: '#0f6b63', ink: LIGHT, accent: '#f0441f', pose: { ...REST, yaw: 0.95, pitch: 0.36, span: 8, lookX: 1.6, lookY: 5, intake: 1 } },
  video: { ground: '#14171a', ink: '#f5f4ef', accent: '#ff5c35', pose: { ...REST, yaw: 0.98, pitch: 0.16, span: 12.5, lookX: 1.2, lookY: 2.3, beam: 1 } },
  registry: { ground: '#f6b8c4', ink: INK, accent: '#f0441f', pose: { ...REST, yaw: 0.45, pitch: 0.26, span: 16, lookX: 0.2, lookY: 3.6, explode: 1 } },
  rekap: { ground: '#12694a', ink: LIGHT, accent: '#ffc629', pose: { ...REST, yaw: 0.5, pitch: 0.4, span: 10.5, lookX: -0.8, lookY: 2, van: 1 } },
};

export const chapterOf = (id: string): Chapter => CHAPTERS[id] ?? HERO;

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  const out = { ...a };
  for (const key of Object.keys(a) as (keyof Pose)[]) out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}
