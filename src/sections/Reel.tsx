import { useRef, useState, type PointerEvent } from 'react';
import { useLang } from '../i18n/lang';
import type { Feature } from '../i18n/types';
import { carry, glide } from '../lib';
import { TALL } from '../work';
import { Arrows } from './Arrows';
import { Picture } from './Picture';
import { Viewer } from './Viewer';

export function Reel({ title, items }: { title: string; items: Feature[] }) {
  const { t } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const row = useRef<HTMLUListElement>(null), grab = useRef<{ x: number; left: number; far: boolean } | null>(null), dragged = useRef(false);
  const tall = items.every((f) => TALL.has(f.picture));
  const shot = (i: number) => row.current!.children[i].querySelector<HTMLElement>('.reel-shot')!;

  const down = (e: PointerEvent) => { dragged.current = false; if (e.pointerType === 'mouse') grab.current = { x: e.clientX, left: row.current!.scrollLeft, far: false }; };
  const move = (e: PointerEvent) => {
    const g = grab.current; if (!g) return;
    const by = g.x - e.clientX;
    if (Math.abs(by) > 4) { g.far = true; row.current!.classList.add('held'); }
    if (g.far) row.current!.scrollLeft = g.left + by;
  };
  const drop = () => { dragged.current = !!grab.current?.far; grab.current = null; row.current!.classList.remove('held'); };
  const close = (at: number) => void carry(null, () => setOpen(null), () => { shot(at).scrollIntoView({ behavior: 'instant', block: 'nearest', inline: 'nearest' }); return shot(at); });

  return (
    <div className={`reel${tall ? ' tall' : ''}`}>
      <header>
        <h3>{title}</h3>
        <Arrows onStep={(by) => row.current!.scrollBy({ left: by * (row.current!.firstElementChild as HTMLElement).offsetWidth, behavior: glide() })} />
      </header>
      <ul ref={row} onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerLeave={drop}>
        {items.map((f, i) => (
          <li key={f.picture}>
            <button className="reel-shot" aria-label={`${t.wall.large}: ${f.name}`} onClick={() => { if (!dragged.current) void carry(shot(i), () => setOpen(i)); }}>
              <Picture name={f.picture} alt="" sizes="(max-width: 700px) 84vw, 620px" phoneSizes={tall ? '62vw' : undefined} />
            </button>
            <b>{f.name}</b>
            <p>{f.what}</p>
          </li>
        ))}
      </ul>
      {open !== null && <Viewer shots={items} start={open} onClose={close} />}
    </div>
  );
}
