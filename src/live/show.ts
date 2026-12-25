import { slides, type Fact, type Slide } from './slides';
import type { Spot } from './scene';

export interface Snapshot { active: Slide; playing: boolean; live: boolean }
export interface Box { x: number; y: number; w: number; h: number }
export interface Frame { progress: number; spot: Spot | null; value: number | null }

export interface Show {
  snapshot(): Snapshot;
  subscribe(f: () => void): () => void;
  go(id: Slide, from?: Box): void;
  step(by: 1 | -1): void;
  play(on: boolean): void;
  point(x: number | null, y?: number): void;
  drag(dx: number, dy: number): void;
  set(value: number | string): void;
  visible(on: boolean): void;
  scale(share: number): void;
  fact(): Fact | null;
}

export class Stills implements Show {
  private state: Snapshot = { active: 'kebun', playing: false, live: false };
  private listeners = new Set<() => void>();
  snapshot = () => this.state;
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  go(id: Slide) { this.state = { ...this.state, active: id }; this.listeners.forEach((f) => f()); }
  step(by: 1 | -1) { this.go(slides[(slides.indexOf(this.state.active) + by + slides.length) % slides.length]); }
  play() {} point() {} drag() {} set() {} visible() {} scale() {}
  fact() { return null; }
}
