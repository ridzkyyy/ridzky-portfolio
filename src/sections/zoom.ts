import { clamp, mix } from '../lib';

interface Parts {
  root: HTMLElement;
  pin: HTMLElement;
  picture: HTMLElement;
  slot: HTMLElement;
  onStep: (p: number) => void;
}

export function zoom({ root, pin, picture, slot, onStep }: Parts) {
  let vw = 1, vh = 1, room = 1, now = -1, goal = 0, raf = 0, last = 0;
  let to = { cx: 0, cy: 0, w: 1, h: 1, round: 0 };
  let tiles: { el: HTMLElement; cx: number; cy: number }[] = [];

  const paint = (p: number) => {
    const e = p * p * (3 - 2 * p), w = mix(vw, to.w, e), h = mix(vh, to.h, e), cx = mix(vw / 2, to.cx, e), cy = mix(vh / 2, to.cy, e);
    const s = mix(1, Math.max(to.w / vw, to.h / vh), e), kx = w / to.w, ky = h / to.h, k = Math.min(kx, ky);
    picture.style.transform = e ? `translate3d(${cx - vw / 2}px,${cy - vh / 2}px,0) scale(${s})` : '';
    picture.style.clipPath = e ? `inset(${(vh - h / s) / 2}px ${(vw - w / s) / 2}px round ${(to.round * Math.min(e * 3, 1)) / s}px)` : '';
    for (const t of tiles) t.el.style.transform = e < 1 ? `translate3d(${cx - to.cx + (t.cx - to.cx) * (kx - 1)}px,${cy - to.cy + (t.cy - to.cy) * (ky - 1)}px,0) scale(${k})` : '';
    onStep(p);
  };
  const tick = (t: number) => {
    const dt = Math.min((t - last) / 1000, 0.05); last = t;
    now = Math.abs(goal - now) < 0.0004 ? goal : mix(now, goal, 1 - Math.exp(-14 * dt));
    paint(now);
    raf = now === goal ? 0 : requestAnimationFrame(tick);
  };
  const read = () => {
    if (!pin.offsetHeight) return;
    goal = clamp((root.getBoundingClientRect().top * -1) / room);
    if (goal !== now && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  const measure = () => {
    if (!pin.offsetHeight) return;
    for (const t of tiles) t.el.style.transform = '';
    vw = document.documentElement.clientWidth; vh = picture.offsetHeight; room = Math.max(root.offsetHeight - pin.offsetHeight, 1);
    to = { cx: slot.offsetLeft + slot.offsetWidth / 2, cy: slot.offsetTop + slot.offsetHeight / 2, w: slot.offsetWidth, h: slot.offsetHeight, round: parseFloat(getComputedStyle(slot).borderTopLeftRadius) || 0 };
    tiles = [...pin.querySelectorAll<HTMLElement>('[data-tile]')].filter((el) => el.offsetTop < vh * 1.4).map((el) => ({ el, cx: el.offsetLeft + el.offsetWidth / 2, cy: el.offsetTop + el.offsetHeight / 2 }));
    goal = clamp((root.getBoundingClientRect().top * -1) / room); now = goal; paint(now);
  };
  const watch = new ResizeObserver(measure);
  watch.observe(pin); watch.observe(picture);
  addEventListener('scroll', read, { passive: true });
  measure();
  return () => { watch.disconnect(); removeEventListener('scroll', read); cancelAnimationFrame(raf); };
}
