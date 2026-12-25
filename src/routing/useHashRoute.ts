import { useEffect, useState } from 'react';

const CASE = /^#\/case\/([a-z0-9-]+)$/;

/** The case id in `#/case/<id>`, or null on the home page. Section anchors like `#work` stay home. */
export function caseFromHash(hash: string): string | null {
  return CASE.exec(hash)?.[1] ?? null;
}

export const caseHref = (id: string) => `#/case/${id}`;

const listeners = new Set<() => void>();
let home: { hash: string; y?: number; link?: Element | null } = { hash: '#work' };

/** Changes the page at once, so a view transition can see both states. */
function push(hash: string, y?: number) {
  history.replaceState({ y: scrollY }, '');
  history.pushState(y === undefined ? null : { y }, '', hash || location.pathname + location.search);
  listeners.forEach((f) => f());
}
export function openCase(id: string) {
  if (!caseFromHash(location.hash)) home = { hash: location.hash, y: scrollY, link: document.activeElement };
  push(caseHref(id));
}
export function goHome() { push(home.hash, home.y); }
export function refocus() { if (home.link instanceof HTMLElement) home.link.focus({ preventScroll: true }); }

export const leftAt = (): number | undefined => (history.state as { y?: number } | null)?.y;

export function useHashRoute() {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    listeners.add(update);
    addEventListener('hashchange', update);
    addEventListener('popstate', update);
    return () => { listeners.delete(update); removeEventListener('hashchange', update); removeEventListener('popstate', update); };
  }, []);
  return { hash, caseId: caseFromHash(hash) };
}
