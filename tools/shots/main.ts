import { Color, DefaultLoadingManager, DirectionalLight, HemisphereLight } from 'three';
import { CASES, HERO, OTHERS, type Chapter } from '../../src/stage/chapters';
import { createStage } from '../../src/stage/scene';

/** Lighting passes per picture. Each one moves the lights a little, and the average has soft shadows and smooth edges. */
const PASSES = 64;

const all: Record<string, Chapter | undefined> = { hero: HERO, ...CASES, ...OTHERS };
const chapter = all[new URLSearchParams(location.search).get('set') ?? 'fleet'];
if (!chapter) throw new Error(`No such set. Use one of: ${Object.keys(all).join(', ')}`);
await Promise.all(['40px Tanker', '600 40px Switzer'].map((font) => document.fonts.load(font)));

// Only some sets load a picture, so give up waiting after a while.
const loaded = new Promise<void>((done) => {
  DefaultLoadingManager.onLoad = done;
  setTimeout(done, 5000);
});

const canvas = document.querySelector('canvas')!;
const stage = createStage(canvas, true);
// The phone layout without a menu: the objects fill the picture.
stage.resize(true, 0);
stage.show(chapter, chapter, 0);
await loaded;
stage.show(chapter, chapter, 0);

const { renderer, scene, camera, sun } = stage.studio;
scene.background = new Color(chapter.ground);
scene.traverse((node) => node instanceof HemisphereLight && (node.intensity = 0.35));
const sky = new DirectionalLight('#ffffff', 1.5);
sky.castShadow = true;
sky.shadow.copy(sun.shadow);
scene.add(sky);
const home = sun.position.clone();
const { width, height } = canvas;
const gl = renderer.getContext();
const sum = new Float32Array(width * height * 4);
const bytes = new Uint8Array(width * height * 4);
const linear = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
const { offsetX, offsetY } = camera.view!;
for (let i = 0; i < PASSES; i++) {
  const turn = i * 2.39996;
  const out = Math.sqrt((i + 0.5) / PASSES);
  sun.position.set(home.x + Math.cos(turn) * out * 2.6, home.y, home.z + Math.sin(turn) * out * 2.6);
  // Spread over the whole sky, which darkens the places where objects meet.
  sky.position.set(Math.cos(turn) * out * 12, Math.sqrt(1 - out * out * 0.96) * 12, Math.sin(turn) * out * 12);
  camera.setViewOffset(canvas.clientWidth, canvas.clientHeight, offsetX + ((i * 0.618) % 1) - 0.5, offsetY + ((i * 0.382) % 1) - 0.5, canvas.clientWidth, canvas.clientHeight);
  renderer.render(scene, camera);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
  for (let k = 0; k < sum.length; k++) sum[k] += linear[bytes[k]];
}

const picture = document.createElement('canvas');
Object.assign(picture, { width, height, id: 'picture' });
picture.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh';
const image = new ImageData(width, height);
for (let y = 0; y < height; y++)
  for (let x = 0; x < width; x++)
    for (let k = 0; k < 4; k++) image.data[(y * width + x) * 4 + k] = k === 3 ? 255 : (sum[((height - 1 - y) * width + x) * 4 + k] / PASSES) ** (1 / 2.2) * 255;
picture.getContext('2d')!.putImageData(image, 0, 0);
document.body.append(picture);
