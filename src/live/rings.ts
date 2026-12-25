import {
  ACESFilmicToneMapping, AmbientLight, BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, PMREMGenerator, PerspectiveCamera,
  PlaneGeometry, PointLight, Points, Scene, ShaderMaterial, SpotLight, TorusGeometry, Vector2, type WebGLRenderer,
} from 'three';
import { Spring, aim, clamp, damp, ink, mix, picture, smooth } from './kit';
import type { LiveScene, Spot } from './scene';

export class Rings implements LiveScene {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(34, 1, 0.1, 40);
  private pair = new Group(); private left!: Mesh; private right!: Mesh;
  private back!: ShaderMaterial; private dust!: ShaderMaterial;
  private px = new Spring(0, 24, 9); private py = new Spring(0, 24, 9);
  private spin = 0; private push = 0; private tilt = 0; private age = 0; private scale = 1;

  async load(renderer: WebGLRenderer, small: boolean) {
    renderer.toneMapping = ACESFilmicToneMapping;
    const dome = await picture(`/live/dome${small ? '-s' : ''}.webp`, renderer, 4);
    this.back = new ShaderMaterial({
      depthWrite: false, depthTest: false,
      uniforms: { uMap: { value: dome }, uView: { value: new Vector2(1, 1) }, uShift: { value: new Vector2() }, uZoom: { value: 1 }, uTint: { value: ink('#2a1210') } },
      vertexShader: 'varying vec2 vAt; void main(){ vAt = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D uMap; uniform vec2 uView, uShift; uniform float uZoom; uniform vec3 uTint; varying vec2 vAt;
        void main() {
          float view = uView.x / uView.y, img = 2.0 / 3.0; vec2 s = view > img ? vec2(1.0, img / view) : vec2(view / img, 1.0);
          vec2 uv = vec2(0.5, view > img ? 0.63 : 0.52) + (vAt - 0.5) * s * uZoom + uShift; vec3 c = texture2D(uMap, uv).rgb;
          float l = dot(c, vec3(0.3, 0.6, 0.1)); c = mix(vec3(l), c, 0.8) * 0.62; c = c * 0.86 + uTint * (0.5 + 0.5 * l);
          vec2 d = (vAt - vec2(0.52, 0.62)) * vec2(1.05, 1.0); c *= 1.0 - smoothstep(0.24, 0.95, length(d)) * 0.7;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const quad = new Mesh(new PlaneGeometry(2, 2), this.back); quad.frustumCulled = false; quad.renderOrder = -1; this.scene.add(quad);

    const gold = new MeshPhysicalMaterial({ color: '#d9ab5a', metalness: 1, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.7, emissive: '#9C7A3A', emissiveIntensity: 0.06 });
    const ring = new TorusGeometry(1.15, 0.09, small ? 36 : 56, small ? 140 : 220);
    this.left = new Mesh(ring, gold); this.right = new Mesh(ring, gold);
    const second = new Group(); second.position.x = 1.05; second.add(this.right);
    const both = new Group(); both.position.x = -0.5; both.add(this.left, second); this.pair.add(both);
    this.scene.add(this.pair, new AmbientLight('#ffffff', 0.35));
    const key = new SpotLight('#fff0d0', 60, 0, 0.4, 1); key.position.set(4, 6, 6); this.scene.add(key, key.target);
    const fill = new PointLight('#d9c7a0', 14); fill.position.set(-5, -2, 3); this.scene.add(fill);

    const room = new Scene();
    const panel = (color: string, power: number, w: number, h: number, x: number, y: number, z: number) => {
      const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
    };
    panel('#fff1d6', 4.5, 10, 10, 0, 5, -9); panel('#f3d9a4', 3, 1.4, 20, -5, 1, -1); panel('#d98a52', 1.3, 1.2, 20, 5, -1, -1); panel('#4a3a2a', 1.5, 10, 10, 0, -5, 0.01); panel('#ffe9c4', 2.2, 5, 1.6, 1.5, 3.5, 7); panel('#9fc4e8', 0.9, 3, 5, -6, 2, 5);
    const light = () => { const pmrem = new PMREMGenerator(renderer); this.scene.environment = pmrem.fromScene(room, 0.02).texture; pmrem.dispose(); };
    light(); renderer.domElement.addEventListener('webglcontextrestored', light);

    const n = small ? 70 : 130, at = new Float32Array(n * 3), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) { at.set([(Math.random() - 0.5) * 9, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4], i * 3); seed[i] = Math.random(); }
    const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(at, 3)); g.setAttribute('seed', new Float32BufferAttribute(seed, 1));
    this.dust = new ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uDpr: { value: 1 } },
      vertexShader: 'attribute float seed; uniform float uTime, uDpr; varying float vA; void main(){ vec3 p = position; p.y += sin(uTime * 0.25 + seed * 40.0) * 0.25; p.x += cos(uTime * 0.18 + seed * 60.0) * 0.2; vA = (0.35 + 0.65 * sin(uTime * (0.6 + seed) + seed * 30.0)) * 0.7; vec4 v = modelViewMatrix * vec4(p, 1.0); gl_PointSize = (1.4 + seed * 3.2) * uDpr * 6.0 / -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(1.0, 0.86, 0.6, max(vA, 0.0) * pow(max(1.0 - r, 0.0), 1.6)); }',
    });
    const dust = new Points(g, this.dust); dust.frustumCulled = false; this.scene.add(dust);
  }
  resize(width: number, height: number, dpr: number) {
    const portrait = width < height, c = this.camera;
    aim(c, width, height, portrait ? 0.5 : 0.56, portrait ? 0.37 : 0.425);
    const wide = 2 * 6 * Math.tan((17 * Math.PI) / 180) * c.aspect;
    this.scale = Math.min(portrait ? 1 : 1.12, (wide / 3.4) * (portrait ? 0.8 : 0.62));
    this.back.uniforms.uView.value.set(width, height); this.dust.uniforms.uDpr.value = dpr;
  }
  enter() { this.age = 0; this.push = 2.6; this.spin = -1.2; }
  point(p: { x: number; y: number } | null) { this.px.target = p?.x ?? 0; this.py.target = p?.y ?? 0; }
  drag(dx: number, dy: number) { this.push += dx * 16; this.tilt = clamp(this.tilt + dy * 2.4, -0.9, 0.9); }
  set() {}
  spot(): Spot | null { return null; }
  frame(dt: number) {
    this.age += dt;
    this.push = damp(this.push, 0, 1.5, dt); this.tilt = damp(this.tilt, 0, 0.8, dt); this.spin += (0.1 + this.push) * dt;
    const t = this.age, x = this.px.step(dt), y = this.py.step(dt), open = smooth(0, 1.8, t);
    const turn = (m: Mesh, rx: number, ry: number, rz: number, o: number, s: number) => { const q = t * s + o; m.rotation.set(rx + Math.sin(q * 0.6) * 0.18 + this.tilt * 0.5, ry + this.spin * (o ? 0.9 : 1) + o * 0.1, rz + Math.cos(q * 0.4) * 0.1); };
    turn(this.left, 0.55, 0.35, 0.1, 0, 0.45); turn(this.right, 0.7, -0.45, 0.4, 2.1, 0.4);
    this.pair.scale.setScalar(this.scale * mix(0.8, 1, open));
    this.pair.rotation.set(-y * 0.12 + this.tilt * 0.4, x * 0.22, Math.sin(t * 0.35) * 0.04); this.pair.position.y = Math.sin(t * 0.7) * 0.06;
    this.camera.position.set(x * 0.6, 0.2 + y * 0.35, 6); this.camera.lookAt(0, 0, 0); this.camera.updateMatrixWorld();
    this.back.uniforms.uShift.value.set(x * 0.012, y * 0.01); this.back.uniforms.uZoom.value = mix(0.86, 0.94, open);
    this.dust.uniforms.uTime.value += dt;
  }
}
