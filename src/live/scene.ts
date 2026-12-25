import type { Camera, Scene, WebGLRenderer } from 'three';

export interface Spot { id: string; x: number; y: number; below?: boolean }

export interface LiveScene {
  readonly scene: Scene;
  readonly camera: Camera;
  load(renderer: WebGLRenderer, small: boolean): Promise<void>;
  resize(width: number, height: number, dpr: number, roof: number): void;
  enter(): void;
  point(at: { x: number; y: number } | null): void;
  drag(dx: number, dy: number): void;
  set(value: number | string): void;
  frame(dt: number): void;
  spot(): Spot | null;
  value?(): number;
}
