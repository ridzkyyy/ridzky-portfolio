import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { Watcher } from '../demos/camera';
import { EYE_CLOSED_BELOW, MOUTH_OPEN_ABOVE, eyeOpen, look, mouthOpen, pose, type Look, type Points } from '../demos/face';
import { draw } from '../demos/mesh';
import { useLang } from '../i18n/lang';
import { calm, clamp, near } from '../lib';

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
      draw(x, p, w, h, { yaw, pitch, gaze: live ? [0, 0] : [aim.x, aim.y], hot: { eye: eye < EYE_CLOSED_BELOW, mouth: mouth > MOUTH_OPEN_ABOVE }, mirror: !!live });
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
