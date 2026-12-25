import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../i18n/lang';
import type { Feature } from '../i18n/types';
import { clamp, glide } from '../lib';
import { TALL } from '../work';
import { Arrows } from './Arrows';
import { Picture } from './Picture';
import './viewer.css';

interface Props {
  shots: Feature[];
  start?: number;
  about?: { kind: string; name: string; what: string; href?: string };
  onClose: (at: number) => void;
}

export function Viewer({ shots, start = 0, about, onClose }: Props) {
  const { t } = useLang();
  const box = useRef<HTMLDialogElement>(null), strip = useRef<HTMLDivElement>(null), tabs = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(start), aimed = useRef({ at: start, until: 0 }), leaving = useRef(false);
  const text = about ?? shots[at];

  const show = (i: number, behavior: ScrollBehavior) => strip.current!.children[i].scrollIntoView({ behavior, inline: 'start', block: 'nearest' });
  const go = (i: number) => { const to = clamp(i, 0, shots.length - 1); aimed.current = { at: to, until: performance.now() + 700 }; show(to, glide()); };
  const step = (by: number) => go((performance.now() < aimed.current.until ? aimed.current.at : at) + by);
  const close = () => { if (!leaving.current) { leaving.current = true; history.back(); } };
  useLayoutEffect(() => {
    const el = box.current!; el.showModal(); el.focus(); show(start, 'instant');
    document.documentElement.classList.add('locked');
    history.scrollRestoration = 'manual';
    if (!history.state?.viewer) history.pushState({ viewer: true }, '');
    return () => { el.close(); document.documentElement.classList.remove('locked'); setTimeout(() => { history.scrollRestoration = 'auto'; }, 400); };
  }, []);
  useEffect(() => { const back = () => onClose(at); addEventListener('popstate', back); return () => removeEventListener('popstate', back); });

  useEffect(() => { const el = tabs.current; if (el) { const on = el.children[at] as HTMLElement; el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: glide() }); } }, [at]);

  const read = () => {
    const el = strip.current!, middle = el.scrollLeft + el.clientWidth / 2;
    setAt(Math.max([...el.children].findIndex((c) => (c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth > middle), 0));
  };
  const key = (e: KeyboardEvent) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); step(by); } };

  return createPortal(
    <dialog className="viewer" ref={box} tabIndex={-1} aria-label={text.name} onKeyDown={key} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (e.target === box.current) close(); }}>
      <div className="viewer-in">
        <div className="viewer-strip" ref={strip} tabIndex={-1} onScroll={read}>
          {shots.map((s, i) => (
            <div key={s.picture} className={TALL.has(s.picture) ? 'tall' : ''} style={{ viewTransitionName: i === at ? 'shot' : undefined }}>
              <Picture name={s.picture} alt={s.what || s.name} sizes="(max-width: 700px) 200vw, min(94vw, 1340px)" phoneSizes="86vw" eager={i === start} />
            </div>
          ))}
        </div>
        {!TALL.has(shots[at].picture) && <p className="viewer-swipe">{t.wall.swipe}</p>}
        {shots.length > 1 && (
          <div className="viewer-bar">
            {about
              ? <div className="viewer-tabs" ref={tabs} role="group" aria-label={text.name}>{shots.map((s, i) => <button key={s.picture} aria-pressed={i === at} onClick={() => go(i)}>{s.name}</button>)}</div>
              : <p>{at + 1} / {shots.length}</p>}
            <Arrows onStep={step} />
          </div>
        )}
        <div className="viewer-text" key={text.name}>
          <div>
            {about && <p className="viewer-kind">{about.kind}</p>}
            <h3>{text.name}</h3>
          </div>
          <div>
            <p>{text.what}</p>
            {about?.href && <a className="button" href={about.href} target="_blank" rel="noopener noreferrer">{t.wall.visit}</a>}
          </div>
        </div>
        <button className="viewer-close" onClick={close} aria-label={t.wall.close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
      </div>
    </dialog>,
    document.body,
  );
}
