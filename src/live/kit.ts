import {
  Color, CustomBlending, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, BufferGeometry, LinearFilter,
  LinearMipmapLinearFilter, MaxEquation, Mesh, NoColorSpace, NormalBlending, OneFactor, PerspectiveCamera, Points, ShaderMaterial, Texture, Vector2, Vector3, type WebGLRenderer,
} from 'three';
import { clamp, mix } from '../lib';

export const HAZE = '#0a1214';

export { clamp, mix };
export const damp = (a: number, b: number, speed: number, dt: number) => mix(a, b, 1 - Math.exp(-speed * dt));
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

export class Spring {
  velocity = 0;
  target: number;
  constructor(public value = 0, private stiffness = 120, private damping = 18) { this.target = value; }
  step(dt: number) {
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
}

export async function picture(url: string, renderer: WebGLRenderer, sharp = 8): Promise<Texture> {
  const blob = await (await fetch(url)).blob();
  const t = new Texture(await createImageBitmap(blob, { imageOrientation: 'flipY' }));
  t.flipY = false;
  t.colorSpace = NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = Math.min(sharp, renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  renderer.initTexture(t);
  return t;
}

export const aim = (camera: PerspectiveCamera, width: number, height: number, x: number, y: number) => camera.setViewOffset(width, height, (0.5 - x) * width, (0.5 - y) * height, width, height);

export class Rig {
  readonly camera: PerspectiveCamera;
  readonly target = new Vector3();
  azimuth = 0; elevation = 0.8; distance = 4;
  constructor(fov: number) { this.camera = new PerspectiveCamera(fov, 1, 0.02, 60); }
  apply() {
    const flat = Math.cos(this.elevation) * this.distance;
    this.camera.position.set(this.target.x + Math.sin(this.azimuth) * flat, this.target.y + Math.sin(this.elevation) * this.distance, this.target.z + Math.cos(this.azimuth) * flat);
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
  }
}

export const hazeGlsl = `
  uniform vec3 uHaze; uniform vec2 uSize; uniform vec2 uFade;
  vec3 haze(vec3 c, vec3 world, vec3 eye) {
    vec2 e = 0.5 - abs(world.xz / uSize);
    float edge = smoothstep(0.0, 0.11, min(e.x, e.y));
    float far = smoothstep(uFade.x, uFade.y, distance(world, eye));
    return mix(uHaze, c, edge * (1.0 - far));
  }`;

export interface Line { points: Vector3[]; at: number[]; tint: Color }

export function ribbon(lines: Line[], width: number, glow: boolean) {
  const a: number[] = [], b: number[] = [], ab: number[] = [], tint: number[] = [];
  for (const l of lines) for (let i = 1; i < l.points.length; i++) {
    a.push(...l.points[i - 1].toArray()); b.push(...l.points[i].toArray()); ab.push(l.at[i - 1], l.at[i]); tint.push(l.tint.r, l.tint.g, l.tint.b);
  }
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('a', new InstancedBufferAttribute(new Float32Array(a), 3));
  g.setAttribute('b', new InstancedBufferAttribute(new Float32Array(b), 3));
  g.setAttribute('ab', new InstancedBufferAttribute(new Float32Array(ab), 2));
  g.setAttribute('tint', new InstancedBufferAttribute(new Float32Array(tint), 3));
  g.instanceCount = ab.length / 2;
  const material = new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    ...(glow ? { blending: CustomBlending, blendEquation: MaxEquation, blendSrc: OneFactor, blendDst: OneFactor } : { blending: NormalBlending }),
    uniforms: { uView: { value: new Vector2(1, 1) }, uWidth: { value: width }, uFrom: { value: -1e3 }, uNow: { value: 1e3 }, uAlpha: { value: 1 } },
    vertexShader: `
      attribute vec3 a, b, tint; attribute vec2 ab; uniform vec2 uView; uniform float uWidth;
      varying float vAt, vSide; varying vec3 vTint;
      void main() {
        vec4 p = projectionMatrix * modelViewMatrix * vec4(a, 1.0), q = projectionMatrix * modelViewMatrix * vec4(b, 1.0);
        vec2 d = (q.xy / q.w - p.xy / p.w) * uView; d = length(d) < 1e-4 ? vec2(1.0, 0.0) : normalize(d);
        vec4 v = position.x < 0.5 ? p : q; float end = position.x < 0.5 ? -1.0 : 1.0;
        v.xy += (vec2(-d.y, d.x) * position.y + d * end * ${glow ? '0.0' : '0.35'}) * uWidth / uView * v.w;
        vAt = mix(ab.x, ab.y, position.x); vSide = position.y; vTint = tint; gl_Position = v;
      }`,
    fragmentShader: `
      uniform float uFrom, uNow, uAlpha; varying float vAt, vSide; varying vec3 vTint;
      void main() {
        if (vAt > uNow || vAt < uFrom) discard;
        float s = abs(vSide), across = ${glow ? 'pow(1.0 - s, 2.2)' : '1.0 - smoothstep(0.72, 1.0, s)'};
        float tail = uFrom < -100.0 ? 1.0 : smoothstep(uFrom, uNow, vAt);
        ${glow ? 'gl_FragColor = vec4(vTint * across * uAlpha * tail, 1.0);' : 'gl_FragColor = vec4(vTint, across * uAlpha * tail);'}
      }`,
  });
  const mesh = new Mesh(g, material);
  mesh.frustumCulled = false;
  return { mesh, uniforms: material.uniforms };
}

export function dots(count: number) {
  const g = new BufferGeometry();
  const position = new Float32Array(count * 3), look = new Float32Array(count * 4), tint = new Float32Array(count * 3);
  g.setAttribute('position', new Float32BufferAttribute(position, 3));
  g.setAttribute('look', new Float32BufferAttribute(look, 4));
  g.setAttribute('tint', new Float32BufferAttribute(tint, 3));
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uDpr: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `
      attribute vec4 look; attribute vec3 tint; uniform float uDpr; varying vec4 vLook; varying vec3 vTint;
      void main() { vLook = look; vTint = tint; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = look.x * 4.0 * uDpr; }`,
    fragmentShader: `
      uniform float uTime, uDpr; varying vec4 vLook; varying vec3 vTint;
      void main() {
        if (vLook.w < 0.01) discard;
        float px = vLook.x * 4.0 * uDpr, r = length(gl_PointCoord - 0.5) * 2.0, edge = 2.5 / px;
        float core = 1.0 - smoothstep(0.25 - edge, 0.25 + edge, r);
        float hole = vLook.y * (1.0 - smoothstep(0.15 - edge, 0.15 + edge, r));
        float rim = smoothstep(0.17 - edge, 0.17 + edge, r) * core;
        float w = fract(uTime * 0.55 + vLook.z), wave = vLook.z < 0.0 ? 0.0 : (1.0 - w) * (1.0 - w) * (1.0 - smoothstep(0.0, 0.09, abs(r - 0.25 - w * 0.7)));
        vec3 c = mix(vTint, vec3(1.0), rim * (1.0 - vLook.y));
        gl_FragColor = vec4(mix(c, vec3(0.04, 0.06, 0.07), hole), max(core, wave * 0.7) * vLook.w);
      }`,
  });
  const points = new Points(g, material);
  points.frustumCulled = false;
  return {
    points, uniforms: material.uniforms,
    put(i: number, at: Vector3, size: number, color: Color, o: { ring?: number; pulse?: number; alpha?: number } = {}) {
      g.attributes.position.setXYZ(i, at.x, at.y, at.z);
      g.attributes.look.setXYZW(i, size, o.ring ?? 0, o.pulse ?? -1, o.alpha ?? 1);
      g.attributes.tint.setXYZ(i, color.r, color.g, color.b);
      g.attributes.position.needsUpdate = g.attributes.look.needsUpdate = g.attributes.tint.needsUpdate = true;
    },
  };
}

export const ink = (hex: string) => { const c = new Color(); const n = parseInt(hex.slice(1), 16); return c.setRGB((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, NoColorSpace); };

const v = new Vector3();
export function project(at: Vector3, camera: PerspectiveCamera): [number, number] {
  v.copy(at).project(camera);
  return [(v.x + 1) / 2, (1 - v.y) / 2];
}
