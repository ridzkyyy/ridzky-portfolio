import { flushSync } from 'react-dom';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const glide = (): ScrollBehavior => (calm() ? 'instant' : 'smooth');

export function morph(update: () => void) {
  const doc = document as Document & { startViewTransition?: (f: () => void) => { ready: Promise<void>; finished: Promise<void> } };
  if (!doc.startViewTransition || calm()) { update(); return Promise.resolve(); }
  const move = doc.startViewTransition(() => flushSync(update));
  move.ready.catch(() => {}); // the browser may skip the movement, for example when the window changes size
  return move.finished.catch(() => {});
}

export function carry(from: HTMLElement | null, update: () => void, to?: () => HTMLElement | null | undefined) {
  let end: HTMLElement | null | undefined;
  if (from) from.style.viewTransitionName = 'shot';
  return morph(() => {
    if (from) from.style.viewTransitionName = '';
    update(); end = to?.();
    const box = end?.getBoundingClientRect();
    if (box && (box.bottom < 0 || box.top > innerHeight)) end = null;
    if (end) end.style.viewTransitionName = 'shot';
  }).then(() => { if (end) end.style.viewTransitionName = ''; });
}

export function near(el: Element, on: (visible: boolean) => void, margin = '0px') {
  const io = new IntersectionObserver((list) => on(list[list.length - 1].isIntersecting), { rootMargin: margin });
  io.observe(el);
  return () => io.disconnect();
}
