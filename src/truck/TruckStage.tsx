import { useEffect, useRef } from 'react';
import type { Chapter } from './chapters';

/** Same query as the portrait block in global.css. */
const PORTRAIT = '(max-aspect-ratio: 9/10)';

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * One canvas that stays on screen while its sibling `[data-chapter]` sections scroll past.
 * The truck moves from one chapter's pose to the next as that chapter's ground comes up.
 */
export function TruckStage({ chapters }: { chapters: Chapter[] }) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = stageRef.current!;
    const journey = host.closest<HTMLElement>('.journey')!;
    const canvas = host.querySelector('canvas')!;
    const sections = [...journey.querySelectorAll<HTMLElement>('[data-chapter]')];
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const portrait = matchMedia(PORTRAIT);
    const cleanup: (() => void)[] = [];
    let gone = false;

    (async () => {
      const [{ createTruckScene }] = await Promise.all([import('./scene'), document.fonts.load('40px Tanker').catch(() => null)]);
      if (gone) return;
      let truck: ReturnType<typeof createTruckScene>;
      try {
        truck = createTruckScene(canvas, still);
      } catch {
        return; // No WebGL: the coloured chapters and their copy stand on their own.
      }

      const update = () => {
        const height = host.clientHeight;
        let at = 0;
        sections.forEach((s, i) => {
          if (i === 0) return;
          const entered = 1 - s.getBoundingClientRect().top / height;
          if (entered > 0) at = i - 1 + Math.min(1, entered);
        });
        const i = Math.min(Math.floor(at), chapters.length - 1);
        const j = Math.min(i + 1, chapters.length - 1);
        const raw = at - i;
        // On a phone the band is painted with the grounds behind it, so copy slides under it and not over the truck.
        const edge = (1 - raw) * height;
        const above = i === 0 ? 'transparent' : chapters[i].ground;
        host.style.background = portrait.matches ? `linear-gradient(${above} ${edge}px, ${chapters[j].ground} ${edge}px)` : '';
        journey.style.setProperty('--shown', String(Math.max(0, 1 - scrollY / (height * 0.25))));
        truck.show(chapters[i], chapters[j], still ? Math.round(raw) : smooth(raw));
      };
      const resize = () => {
        truck.resize(portrait.matches);
        update();
      };
      const lean = (e: PointerEvent) => truck.lean((e.clientX / innerWidth) * 2 - 1);
      const ro = new ResizeObserver(resize);
      const io = new IntersectionObserver(([entry]) => truck.setRunning(entry.isIntersecting));
      ro.observe(canvas);
      io.observe(host);
      addEventListener('scroll', update, { passive: true });
      if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', lean, { passive: true });
      resize();
      host.dataset.ready = '';
      cleanup.push(() => {
        ro.disconnect();
        io.disconnect();
        removeEventListener('scroll', update);
        removeEventListener('pointermove', lean);
        truck.dispose();
      });
    })();

    return () => {
      gone = true;
      cleanup.forEach((f) => f());
    };
  }, [chapters]);

  return (
    <div className="stage-track" aria-hidden="true">
      <div className="stage" ref={stageRef}>
        <canvas />
      </div>
    </div>
  );
}
