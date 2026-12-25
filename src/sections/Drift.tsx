import { useEffect, useRef } from 'react';
import { calm, clamp, mix, near } from '../lib';

const ZOOM = 0.62, PACE = 0.9, FADE = 0.7;

export function Drift({ speed, course }: { speed: number; course: number }) {
  const canvas = useRef<HTMLCanvasElement>(null), goal = useRef({ speed, course });
  goal.current = { speed, course };
  useEffect(() => {
    const el = canvas.current!, x = el.getContext('2d')!, ground = new Image(), here = { x: 0, y: 0 }, left = { x: 0, y: 0, for: 0 };
    let raf = 0, last = 0, seen = false, ready = false, pace = goal.current.speed, turn = (goal.current.course * Math.PI) / 180;
    const land = (at: { x: number; y: number }, w: number, h: number) => x.drawImage(ground, w / 2 - at.x, h / 2 - at.y, ground.naturalWidth * ZOOM, ground.naturalHeight * ZOOM);
    const draw = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = el.offsetWidth, h = el.offsetHeight;
      if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); }
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (ready) {
        land(here, w, h);
        if (left.for > 0) { x.globalAlpha = left.for / FADE; land(left, w, h); x.globalAlpha = 1; }
      }
      x.translate(w / 2, h / 2); x.rotate(turn);
      x.beginPath(); x.moveTo(0, -26); x.lineTo(19, 21); x.lineTo(0, 11); x.lineTo(-19, 21); x.closePath();
      x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 18; x.fillStyle = '#ffc24b'; x.fill(); x.shadowBlur = 0; x.lineWidth = 3; x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.stroke();
    };
    const move = (dt: number) => {
      const w = el.offsetWidth / 2, h = el.offsetHeight / 2, W = ground.naturalWidth * ZOOM - w, H = ground.naturalHeight * ZOOM - h;
      const dx = Math.sin(turn) * pace * PACE * dt, dy = -Math.cos(turn) * pace * PACE * dt;
      here.x += dx; here.y += dy;
      if (left.for > 0) { left.for -= dt; left.x = clamp(left.x + dx, w, W); left.y = clamp(left.y + dy, h, H); }
      const over = here.x < w || here.x > W || here.y < h || here.y > H;
      if (over) { Object.assign(left, { x: clamp(here.x, w, W), y: clamp(here.y, h, H), for: FADE }); if (here.x < w) here.x = W; else if (here.x > W) here.x = w; if (here.y < h) here.y = H; else if (here.y > H) here.y = h; }
    };
    const tick = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.05), aim = (goal.current.course * Math.PI) / 180, k = 1 - Math.exp(-7 * dt); last = now;
      turn += Math.atan2(Math.sin(aim - turn), Math.cos(aim - turn)) * k; pace = mix(pace, goal.current.speed, k);
      if (ready && !calm()) move(dt);
      draw(); raf = seen ? requestAnimationFrame(tick) : 0;
    };
    ground.onload = () => { here.x = ground.naturalWidth * ZOOM * 0.45; here.y = ground.naturalHeight * ZOOM * 0.5; ready = true; draw(); };
    const stop = near(el, (on) => { seen = on; if (on && !ground.src) ground.src = '/live/farm-s.webp'; if (on && !raf) { last = 0; raf = requestAnimationFrame(tick); } }, '200px');
    return () => { stop(); seen = false; cancelAnimationFrame(raf); };
  }, []);
  return <canvas className="drift" ref={canvas} aria-hidden="true" />;
}
