import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { useLang } from '../i18n/lang';
import { calm, carry, clamp, glide, near } from '../lib';
import { Bot } from './Bot';
import { CaseLink } from './CaseLink';
import { Picture } from './Picture';
import { Reel } from './Reel';
import { Viewer } from './Viewer';
import './erp.css';

export function Erp() {
  const { lang, t } = useLang(), e = t.erp, last = e.steps.length - 1;
  const box = useRef<HTMLDivElement>(null), row = useRef<HTMLOListElement>(null), deck = useRef<HTMLDivElement>(null), grab = useRef<number | null>(null);
  const [at, setAt] = useState(0), [seen, setSeen] = useState(false), [own, setOwn] = useState(false), [open, setOpen] = useState(false);
  useEffect(() => near(box.current!, setSeen, '-20%'), []);

  useEffect(() => { const el = row.current!, li = el.children[at] as HTMLElement; el.scrollTo({ left: li.offsetLeft - (el.clientWidth - li.offsetWidth) / 2, behavior: glide() }); }, [at]);

  const go = (to: number) => { setOwn(true); setAt(clamp(to, 0, last)); };
  const down = (ev: PointerEvent) => { if (ev.button === 0) { grab.current = ev.clientX; ev.currentTarget.setPointerCapture(ev.pointerId); deck.current!.classList.add('held'); } };
  const move = (ev: PointerEvent) => { if (grab.current !== null) deck.current!.style.setProperty('--drag', `${ev.clientX - grab.current}px`); };
  const drop = (ev: PointerEvent) => {
    if (grab.current === null) return;
    const by = ev.clientX - grab.current; grab.current = null;
    deck.current!.classList.remove('held'); deck.current!.style.setProperty('--drag', '0px');
    if (ev.type !== 'pointercancel') { if (Math.abs(by) > 50) go(at + (by < 0 ? 1 : -1)); else if (Math.abs(by) < 6) go(at === last ? 0 : at + 1); }
  };
  const key = (ev: KeyboardEvent) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (by) { ev.preventDefault(); go(at + by); } };

  return (
    <section className="part light erp">
      <div className="part-head">
        <h2>{e.title}</h2>
        <p>{e.text}</p>
      </div>
      <div className={`order${seen && !own && !calm() ? ' running' : ''}`} ref={box}>
        <ol className="desks" ref={row} aria-label={e.list}>
          {e.steps.map((s, i) => (
            <li key={s.picture} className={i === at ? 'on' : i < at ? 'done' : ''}>
              <button onClick={() => go(i)} aria-expanded={i === at}><i aria-hidden="true" />{s.name}</button>
              <div className="desk-more"><p>{s.what}</p></div>
              {i === at && <span className="desk-time" aria-hidden="true" onAnimationEnd={() => setAt(at === last ? 0 : at + 1)} />}
            </li>
          ))}
        </ol>
        <p className="desk-now" key={at} aria-hidden="true">{e.steps[at].what}</p>
        <div className="deck" ref={deck} role="group" tabIndex={0} aria-label={e.deck} onKeyDown={key} onPointerDown={down} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
          {e.steps.map((s, i) => (
            <figure key={s.picture} data-o={clamp(i - at, -1, 3)} style={{ zIndex: 20 - i } as CSSProperties} aria-hidden={i !== at}>
              <Picture name={s.picture} alt={s.what} sizes="(max-width: 900px) 92vw, 58vw" phoneSizes="66vw" />
            </figure>
          ))}
          <button className="grow" aria-label={t.wall.large} onPointerDown={(ev) => ev.stopPropagation()} onClick={() => { setOwn(true); void carry(deck.current!.children[at] as HTMLElement, () => setOpen(true)); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6" /></svg>
          </button>
        </div>
      </div>
      {open && <Viewer shots={e.steps} start={at} onClose={(i) => void carry(null, () => { setOpen(false); setAt(i); }, () => deck.current!.children[i] as HTMLElement)} />}
      <Bot key={lang} />
      <Reel title={e.more} items={e.features} />
      <CaseLink className="button dark" id="erp">{e.story}</CaseLink>
    </section>
  );
}
