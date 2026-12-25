import type { Points } from './face';

const VERSION = '0.10.17';
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
const BETWEEN_EYES = 168, ONE_SIDE = 234, OTHER_SIDE = 454, POINTS = 468;

export interface Watcher { points(now: number): Points | undefined; stop(): void; lost: boolean }

export async function watch(film: HTMLVideoElement, wanted: () => boolean): Promise<Watcher | null> {
  const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const files = await FilesetResolver.forVisionTasks(`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}/wasm`);
  const reader = await FaceLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate: 'GPU' }, runningMode: 'VIDEO', numFaces: 1 });
  let stream: MediaStream | undefined;
  const stop = () => { stream?.getTracks().forEach((track) => track.stop()); film.srcObject = null; reader.close(); };
  try {
    if (!wanted()) { stop(); return null; }
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false });
    film.srcObject = stream; await film.play();
    const out = new Float32Array(POINTS * 3); let seen = -1, ready = false;
    const watcher: Watcher = {
      lost: true,
      points(now) {
        if (film.currentTime !== seen && film.videoWidth) {
          seen = film.currentTime;
          const face = reader.detectForVideo(film, now).faceLandmarks[0], w = film.videoWidth, h = film.videoHeight;
          watcher.lost = !face;
          if (face) {
            const one = face[ONE_SIDE], other = face[OTHER_SIDE], mid = face[BETWEEN_EYES], size = 15.3 / (Math.hypot((other.x - one.x) * w, (other.y - one.y) * h, (other.z - one.z) * w) || 1);
            for (let i = 0; i < POINTS; i++) { out[i * 3] = (face[i].x - mid.x) * w * size; out[i * 3 + 1] = (mid.y - face[i].y) * h * size + 3.4; out[i * 3 + 2] = (mid.z - face[i].z) * w * size + 5; }
            ready = true;
          }
        }
        return ready ? out : undefined;
      },
      stop,
    };
    return watcher;
  } catch (e) { stop(); throw e; }
}
