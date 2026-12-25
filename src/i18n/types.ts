import type { Clip } from '../demos/clips';
import type { Look } from '../demos/face';
import type { Kind, Line, Version } from '../demos/history';
import type { Key, Report } from '../demos/report';
import type { Fact, Slide } from '../live/slides';
import type { ToolGroup } from '../tools';
import type { Group, WorkId } from '../work';

export type Lang = 'en' | 'id';

export type Thing = 'farm' | 'kitchen' | 'fleet' | 'office' | 'mine' | 'shop' | 'event';

export interface Step { label: string; detail: string }
export interface Link { label: string; href: string }
export interface Stage { name: string; steps: Step[] }

export interface CaseStudy {
  id: WorkId;
  tag: string;
  title: string;
  hook: string;
  summary: string;
  outcome: { value: string; unit: string; label: string };
  scale: { value: string; label: string };
  before?: string;
  after?: string;
  points: string[];
  stack: string[];
  link?: Link;
  stages?: Stage[];
}

export interface WorkText { name: string; kind: string; what: string }

export interface Feature { picture: string; name: string; what: string }

export interface Content {
  title: string;
  description: string;
  nav: { work: string; ai: string; about: string; contact: string; other: string; otherLabel: string };
  open: {
    hello: string;
    words: Record<Slide, string>;
    joins: [string, string, string, string, string, string];
    blurb: Record<Slide, string>;
    hint: Record<Slide, string>;
    alt: Record<Slide, string>;
    look: string; profit: string; harvest: string; clock: string;
    pause: string; play: string;
    say: (f: Fact) => [string, string];
  };
  wall: { title: string; text: string; kinds: string; filters: Record<'all' | Group, string>; close: string; visit: string; more: (n: number) => string; swipe: string; large: string };
  shots: Record<string, string>;
  work: Record<WorkId, WorkText>;
  erp: { title: string; text: string; list: string; deck: string; steps: Feature[]; more: string; features: Feature[]; story: string };
  bot: {
    title: string; text: string; group: string; members: string; name: string; hello: string; typing: string; write: string; send: string; again: string;
    form: string; empty: string; saved: string; held: string; none: string;
    keys: Record<Key | 'title', string>;
    samples: { name: string; text: string }[];
    km: (v: string) => string;
    units: (n: number) => string;
    reply: (r: Report) => string;
  };
  video: {
    title: string; text: string; alt: string; scrub: string; speed: string; alarm: string; start: string; brake: string; braked: string; again: string; hint: string; missed: string;
    verdict: (late: number) => string;
    flagAlarm: string; flagYou: string; story: string; reel: string; features: Feature[];
  };
  hub: {
    title: string; text: string; speed: string; heading: string; satellites: string; raw: string; result: string; hint: string;
    points: string[];
    fields: Record<string, string>; protocols: string; more: string; story: string; features: Feature[];
  };
  models: {
    title: string; text: string; numbers: { value: string; label: string }[]; credit: string;
    face: {
      title: string; text: string; shut: string; yawn: string; eye: string; mouth: string; limit: string; last: string; states: Record<Look, string>;
      camera: string; cameraOff: string; cameraNote: string; cameraWait: string; cameraNone: string; cameraFail: string; alt: string;
    };
    clip: {
      title: string; text: string; tabs: Record<Clip, string>; clips: Record<Clip, { verdict: string; what: string; model: string }>;
      guess: string; picks: string; second: (n: string) => string; play: string; pause: string; steps: Step[];
    };
    history: {
      title: string; text: string; lines: Record<Line, string>; old: string; kinds: Record<Kind, string>; of: (clips: string) => string; best: string; held: string;
      versions: Record<Version, { name: string; when: string; what: string } & Record<Line, string>>;
    };
    othersTitle: string; others: { id: string; name: string; facts: string; what: string; next: string }[];
  };
  own: {
    title: string; text: string;
    kitchen: { title: string; text: string; unit: string; of: (need: string, stock: string) => string; enough: string; buy: (n: string) => string; visit: string; story: string; items: Record<string, [string, string]>; features: Feature[] };
    guest: { title: string; text: string; label: string; placeholder: string; someone: string; samples: string[]; screens: string[]; greeting: (n: string) => string };
  };
  story: { title: string; parts: [string, string, string, string]; text: string[]; facts: { k: string; v: string }[]; tools: string; pick: string; groups: Record<ToolGroup, string> };
  contact: { title: string; have: string; want: string; end: string; things: Record<Thing, string>; wants: string[]; example: string; send: string; copy: string; copied: string; subject: string; body: (a: string, b: string) => string; or: string };
  page: { before: string; after: string; back: string; problem: string; result: string; did: string; approach: string; stack: string; next: string; closed: string; features: string };
  cases: CaseStudy[];
  footer: { credits: string; copy: string };
}
