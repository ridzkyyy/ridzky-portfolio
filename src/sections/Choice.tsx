import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { clamp, glide } from '../lib';
import { find, press, type Lit } from './listbox';
import './choice.css';

const UNDER_MENU = 84, EDGE = 20;

interface Props { label: string; list: string[]; at: number; end?: string; onPick: (i: number) => void; onLight?: (lit: Lit) => void }

export function Choice({ label, list, at, end = '', onPick, onLight }: Props) {
  const id = useId();
  const line = useRef<HTMLDivElement>(null), text = useRef<HTMLSpanElement>(null), word = useRef<HTMLSpanElement>(null), menu = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', time: 0 });
  const [lit, setLit] = useState<Lit>(null), open = lit !== null, shown = lit ?? at;
  const now = list[at], cut = now.lastIndexOf(' ') + 1;
  const light = (to: Lit) => { setLit(to); onLight?.(to); };

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!text.current!.contains(e.target as Node) && !menu.current!.contains(e.target as Node)) light(null); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const ul = menu.current!, box = line.current!.getBoundingClientRect(), lastLine = [...word.current!.getClientRects()].at(-1)!;
    ul.style.setProperty('--left', `${clamp(lastLine.left - box.left, 0, box.width - ul.offsetWidth)}px`);
    ul.style.setProperty('--room', `${innerHeight - UNDER_MENU - ul.offsetTop - EDGE}px`);
    const over = box.top + ul.offsetTop + ul.offsetHeight + EDGE - innerHeight;
    if (over > 0) scrollBy({ top: Math.min(over, box.top - UNDER_MENU), behavior: glide() });
  }, [open]);

  useLayoutEffect(() => {
    const ul = menu.current!, row = ul.children[shown] as HTMLElement, edge = (ul.firstElementChild as HTMLElement).offsetTop;
    ul.style.setProperty('--y', `${row.offsetTop}px`);
    ul.style.setProperty('--h', `${row.offsetHeight}px`);
    if (open) ul.scrollTop = clamp(ul.scrollTop, row.offsetTop + row.offsetHeight + edge - ul.clientHeight, row.offsetTop - edge);
  }, [lit, at, now]);

  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length === 1 && e.key !== ' ') {
      e.preventDefault();
      typed.current = { text: (e.timeStamp - typed.current.time < 600 ? typed.current.text : '') + e.key, time: e.timeStamp };
      light(find(list, typed.current.text, shown));
      return;
    }
    const move = press(e.key, lit, at, list.length);
    if (!move) return;
    if (e.key !== 'Tab') e.preventDefault();
    light(move.lit);
    if (move.pick !== undefined) onPick(move.pick);
  };

  return (
    <div className="choice" ref={line} data-open={open || undefined}>
      <span className="choice-text" ref={text} onMouseDown={(e) => { if (!word.current!.contains(e.target as Node)) e.preventDefault(); }} onClick={() => { word.current!.focus(); light(open ? null : at); }}>
        {label} <span className="choice-word" ref={word} role="combobox" tabIndex={0} aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-activedescendant={open ? `${id}-${lit}` : undefined} onKeyDown={key} onBlur={() => light(null)}><Fragment key={at}><b>{now.slice(0, cut)}</b><span className="choice-end"><b>{now.slice(cut)}</b>{end}</span></Fragment></span>
      </span>
      <ul className="choice-list" id={id} ref={menu} role="listbox" aria-label={label} tabIndex={-1} onMouseDown={(e) => e.preventDefault()}>
        {list.map((v, i) => (
          <li key={v} id={`${id}-${i}`} role="option" aria-selected={i === at} data-bar={i === shown || undefined} style={{ '--i': i } as CSSProperties}
            onPointerMove={(e) => { if (open && i !== lit && e.pointerType === 'mouse') light(i); }} onClick={() => { light(null); onPick(i); }}>
            {v}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.6l4.6 4.6L19 7.4" /></svg>
          </li>
        ))}
      </ul>
    </div>
  );
}
