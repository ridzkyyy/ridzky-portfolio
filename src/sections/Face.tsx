import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { Watcher } from '../demos/camera';
import { EYE_CLOSED_BELOW, MOUTH_OPEN_ABOVE, eyeOpen, eyes, lips, look, mouthOpen, pose, triangles, type Look, type Points } from '../demos/face';
import { useLang } from '../i18n/lang';
import { calm, clamp, mix, near } from '../lib';

const TONES = Array.from({ length: 32 }, (_, i) => {
  const v = i / 31, [a, b, k] = v < 0.5 ? [[13, 30, 34], [86, 134, 122], v * 2] : [[86, 134, 122], [252, 240, 212], v * 2 - 1];
  return `rgb(${(a as number[]).map((c, j) => Math.round(mix(c, (b as number[])[j], k as number))).join()})`;
});
const edges = (() => {
  const seen = new Set<number>();
  for (let i = 0; i < triangles.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = triangles[i + a], q = triangles[i + b]; seen.add(Math.min(p, q) * 1000 + Math.max(p, q)); }
  return [...seen].map((e) => [Math.floor(e / 1000), e % 1000]);
})();
const order = Array.from({ length: triangles.length / 3 }, (_, i) => i);
const at = new Float32Array(468 * 3), depth = new Float32Array(order.length);

function draw(x: CanvasRenderingContext2D, p: Points, w: number, h: number, yaw: number, pitch: number, hot: { eye: boolean; mouth: boolean }, gaze: [number, number], mirror: boolean) {
  const s = Math.min(w / 19, h / 22), cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch), m = mirror ? -1 : 1;
  for (let i = 0; i < 468; i++) {
    const X = p[i * 3] * cy + p[i * 3 + 2] * sy, Z = p[i * 3 + 2] * cy - p[i * 3] * sy, Y = p[i * 3 + 1] * cx - Z * sx, D = Z * cx + p[i * 3 + 1] * sx, f = 40 / (40 - D);
    at[i * 3] = w / 2 + m * X * f * s; at[i * 3 + 1] = h / 2 - (Y + 0.5) * f * s; at[i * 3 + 2] = D;
  }
  const path = (ring: number[]) => { x.beginPath(); ring.forEach((i, k) => (k ? x.lineTo(at[i * 3], at[i * 3 + 1]) : x.moveTo(at[i * 3], at[i * 3 + 1]))); x.closePath(); };
  x.clearRect(0, 0, w, h); x.lineJoin = 'round';
  for (const t of order) depth[t] = at[triangles[t * 3] * 3 + 2] + at[triangles[t * 3 + 1] * 3 + 2] + at[triangles[t * 3 + 2] * 3 + 2];
  order.sort((a, b) => depth[a] - depth[b]);
  x.lineWidth = 0.8;
  for (const t of order) {
    const a = triangles[t * 3] * 3, b = triangles[t * 3 + 1] * 3, c = triangles[t * 3 + 2] * 3;
    const ux = (at[b] - at[a]) / s, uy = (at[a + 1] - at[b + 1]) / s, uz = at[b + 2] - at[a + 2], vx = (at[c] - at[a]) / s, vy = (at[a + 1] - at[c + 1]) / s, vz = at[c + 2] - at[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    if (nz * m <= 0) continue;
    nx /= l * m; ny /= l * m; nz /= l * m;
    const light = clamp(nx * -0.42 + ny * 0.5 + nz * 0.62) ** 1.25 * 0.94 + clamp(nx * 0.95 - 0.35) * 0.35;
    x.fillStyle = x.strokeStyle = TONES[Math.round(clamp(light) * 31)];
    x.beginPath(); x.moveTo(at[a], at[a + 1]); x.lineTo(at[b], at[b + 1]); x.lineTo(at[c], at[c + 1]); x.closePath(); x.fill(); x.stroke();
  }
  x.lineWidth = Math.max(0.5, s * 0.02); x.strokeStyle = 'rgba(8,20,22,.2)'; x.beginPath();
  for (const [a, b] of edges) if (at[a * 3 + 2] + at[b * 3 + 2] > 1) { x.moveTo(at[a * 3], at[a * 3 + 1]); x.lineTo(at[b * 3], at[b * 3 + 1]); }
  x.stroke();
  for (const ring of eyes) {
    const a = ring[0] * 3, b = ring[8] * 3, ex = (at[a] + at[b]) / 2 + gaze[0] * s * 0.34, ey = (at[a + 1] + at[b + 1]) / 2 + gaze[1] * s * 0.16 - s * 0.05;
    x.save(); path(ring); x.fillStyle = '#eef0e6'; x.fill(); x.clip();
    x.fillStyle = '#23403f'; x.beginPath(); x.arc(ex, ey, s * 0.62, 0, 7); x.fill();
    x.fillStyle = '#071012'; x.beginPath(); x.arc(ex, ey, s * 0.31, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - s * 0.2, ey - s * 0.22, s * 0.12, 0, 7); x.fill();
    x.strokeStyle = 'rgba(4,12,14,.5)'; x.lineWidth = s * 0.3; path(ring); x.stroke(); x.restore();
    x.strokeStyle = hot.eye ? '#ff5340' : '#ffc24b'; x.lineWidth = Math.max(1.6, s * 0.09); path(ring); x.stroke();
  }
  path(lips); x.fillStyle = '#1b0c0d'; x.fill(); x.strokeStyle = hot.mouth ? '#ff5340' : '#ffc24b'; x.lineWidth = Math.max(1.6, s * 0.09); x.stroke();
}

export function Face() {
  const { t, num } = useLang(), f = t.models.face;
  const canvas = useRef<HTMLCanvasElement>(null), film = useRef<HTMLVideoElement>(null), watch = useRef<Watcher | null>(null);
  const hold = useRef({ shut: false, wide: false }), seen = useRef(false);
  const [now, setNow] = useState<{ eye: number; mouth: number; look: Look; last: number[]; lost: boolean; tried: boolean }>({ eye: 0.31, mouth: 0.13, look: 'calm', last: Array(16).fill(0.31), lost: false, tried: false });
  const [camera, setCamera] = useState<'off' | 'wait' | 'on' | 'fail'>('off');

  const stopCamera = () => { watch.current?.stop(); watch.current = null; setCamera((c) => (c === 'fail' ? c : 'off')); };
  useEffect(() => {
    const el = canvas.current!, x = el.getContext('2d')!, own = new Float32Array(468 * 3), aim = { x: 0, y: 0 }, last = Array<number>(16).fill(0.31);
    let raf = 0, then = 0, shut = 0, wide = 0, yaw = 0, pitch = 0, closed = 0, blink = 2.2, tick = 0;
    const loop = (ms: number) => {
      const dt = Math.min((ms - (then || ms)) / 1000, 0.05), w = el.offsetWidth, h = el.offsetHeight, dpr = Math.min(devicePixelRatio || 1, 2); then = ms;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      blink -= dt; if (blink < -0.13) blink = 2.6 + Math.random() * 2.4;
      const busy = hold.current; let live: Points | undefined;
      try { live = watch.current?.points(ms); } catch { stopCamera(); setCamera('fail'); }
      shut += ((busy.shut || (blink < 0 && !busy.wide && !calm()) ? 1 : busy.wide ? 0.42 : 0) - shut) * (1 - Math.exp(-(busy.shut ? 13 : 30) * dt));
      wide += ((busy.wide ? 1 : 0) - wide) * (1 - Math.exp(-7 * dt));
      const drift = calm() ? 0 : Math.sin(ms / 1900) * 0.07; yaw += ((live ? 0 : aim.x * 0.5 + drift) - yaw) * (1 - Math.exp(-5 * dt)); pitch += ((live ? 0 : aim.y * 0.24) - pitch) * (1 - Math.exp(-5 * dt));
      const p = live || pose(own, shut, wide), eye = eyeOpen(p), mouth = mouthOpen(p);
      closed = eye < EYE_CLOSED_BELOW ? closed + dt : 0;
      draw(x, p, w, h, yaw, pitch, { eye: eye < EYE_CLOSED_BELOW, mouth: mouth > MOUTH_OPEN_ABOVE }, live ? [0, 0] : [aim.x, aim.y], !!live);
      if (ms - tick > 125) { tick = ms; last.push(eye); last.shift(); setNow({ eye, mouth, look: look(eye, mouth, closed), last: [...last], lost: watch.current?.lost ?? false, tried: busy.shut || busy.wide || !!watch.current }); }
      raf = seen.current ? requestAnimationFrame(loop) : 0;
    };
    const move = (e: PointerEvent) => { const b = el.getBoundingClientRect(); if (e.pointerType === 'mouse' && seen.current) { aim.x = clamp((e.clientX - b.left - b.width / 2) / innerWidth * 1.7, -1, 1); aim.y = clamp((e.clientY - b.top - b.height / 2) / innerHeight * 1.7, -1, 1); } };
    addEventListener('pointermove', move, { passive: true });
    const hide = () => { if (document.hidden && watch.current) stopCamera(); };
    document.addEventListener('visibilitychange', hide);
    const off = near(el, (on) => { seen.current = on; if (on && !raf) { then = 0; raf = requestAnimationFrame(loop); } if (!on && watch.current) stopCamera(); });
    return () => { off(); seen.current = false; cancelAnimationFrame(raf); removeEventListener('pointermove', move); document.removeEventListener('visibilitychange', hide); watch.current?.stop(); };
  }, []);

  const open = async () => {
    if (camera === 'on') return stopCamera();
    setCamera('wait');
    const wanted = () => seen.current && !document.hidden;
    try {
      const watcher = await (await import('../demos/camera')).watch(film.current!, wanted);
      if (watcher && wanted()) { watch.current = watcher; setCamera('on'); } else { watcher?.stop(); setCamera('off'); }
    } catch { setCamera('fail'); }
  };
  const press = (part: 'shut' | 'wide') => {
    const set = (on: boolean) => { hold.current[part] = on; };
    const key = (on: boolean) => (e: KeyboardEvent) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(on); } };
    return { onPointerDown: (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); set(true); }, onPointerUp: () => set(false), onPointerCancel: () => set(false), onKeyDown: key(true), onKeyUp: key(false), onBlur: () => set(false), onContextMenu: (e: React.MouseEvent) => e.preventDefault() };
  };
  const lost = camera === 'on' && now.lost;
  const meter = (name: string, value: number, limit: number, top: number, hot: boolean) => (
    <div className={`meter${hot ? ' hot' : ''}`}>
      <span>{name}</span><b>{num(value, 2)}</b>
      <div style={{ '--v': clamp(value / top), '--l': limit / top } as CSSProperties}><i /><em>{f.limit} {num(limit, 2)}</em></div>
    </div>
  );
  return (
    <div className="face">
      <div className="face-stage">
        <canvas ref={canvas} role="img" aria-label={f.alt} />
        <video ref={film} muted playsInline aria-hidden="true" />
        <div className="face-hold">
          <button {...press('shut')} disabled={camera === 'on'}>{f.shut}</button>
          <button {...press('wide')} disabled={camera === 'on'}>{f.yawn}</button>
        </div>
      </div>
      <div className="face-side">
        <h3>{f.title}</h3>
        <p>{f.text}</p>
        <p className={`face-look ${lost ? 'none' : now.look}`} aria-live={now.tried ? 'polite' : 'off'}>{lost ? f.cameraNone : f.states[now.look]}</p>
        {meter(f.eye, now.eye, EYE_CLOSED_BELOW, 0.45, now.eye < EYE_CLOSED_BELOW)}
        {meter(f.mouth, now.mouth, MOUTH_OPEN_ABOVE, 1, now.mouth > MOUTH_OPEN_ABOVE)}
        <div className="last">
          <span>{f.last}</span>
          <div aria-hidden="true">{now.last.map((v, i) => <i key={i} className={v < EYE_CLOSED_BELOW ? 'hot' : ''} style={{ '--v': clamp(v / 0.45) } as CSSProperties} />)}</div>
        </div>
        <div className="face-camera">
          <button className="button line" onClick={open} disabled={camera === 'wait'}>{camera === 'on' ? f.cameraOff : camera === 'wait' ? f.cameraWait : f.camera}</button>
          <p>{camera === 'fail' ? f.cameraFail : f.cameraNote}</p>
        </div>
      </div>
    </div>
  );
}
