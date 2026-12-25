import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type RefObject } from 'react';
import { useLang } from '../i18n/lang';
import { calm, clamp, near } from '../lib';
import { Stills, type Box, type Show } from '../live/show';
import { slides, type Slide } from '../live/slides';
import { Wall } from './Wall';
import { zoom } from './zoom';
import './opening.css';

export function Opening({ guest }: { guest: string | null }) {
  const { t } = useLang();
  const root = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null), picture = useRef<HTMLDivElement>(null), slot = useRef<HTMLDivElement>(null), mark = useRef<HTMLSpanElement>(null), step = useRef(0);
  const copy = useRef<HTMLDivElement>(null), label = useRef<HTMLDivElement>(null), clock = useRef<HTMLInputElement>(null);
  const words = useRef<Partial<Record<Slide, HTMLButtonElement>>>({});
  const say = useRef(t.open.say); say.current = t.open.say;
  const [show, setShow] = useState<Show>(() => new Stills());
  const [drives, setDrives] = useState<number[][]>([]);
  const [view, setView] = useState('profit');
  const [small, setSmall] = useState(false);
  const [still, setStill] = useState(calm);
  const { active, playing, live } = useSyncExternalStore(show.subscribe, show.snapshot);

  const boxOf = (id: Slide): Box | undefined => {
    const w = words.current[id]?.getBoundingClientRect(), p = picture.current?.getBoundingClientRect();
    return w && p && w.width ? { x: w.left - p.left, y: w.top - p.top, w: w.width, h: w.height } : undefined;
  };

  useEffect(() => {
    if (calm()) return;
    const el = picture.current!, first = show, canvas = document.createElement('canvas');
    let gone = false; const undo: (() => void)[] = [];
    void (async () => {
      const { Stage } = await import('../live/stage');
      if (gone) return;
      el.querySelector('.stills')!.after(canvas);
      const stage = new Stage(canvas);
      undo.push(() => stage.dispose());
      let roof = 0;
      const fit = () => {
        const w = el.offsetWidth, h = el.offsetHeight; roof = copy.current!.offsetTop;
        el.style.setProperty('--roof', `${(roof / h) * 100}%`); stage.resize(w, h, w < h ? roof / h : 1);
      };
      const size = new ResizeObserver(fit);
      fit(); size.observe(el); size.observe(copy.current!); undo.push(() => size.disconnect(), near(el, (on) => stage.visible(on)));
      stage.boxOf = boxOf;
      let shown = '';
      stage.onFrame = ({ progress, spot, value }) => {
        const bar = words.current[stage.snapshot().active]?.lastElementChild as HTMLElement | null;
        if (bar) bar.style.transform = `scaleX(${stage.snapshot().playing ? progress : 1})`;
        if (clock.current && value !== null && document.activeElement !== clock.current) clock.current.value = String(value);
        const tag = label.current!, fact = spot && stage.fact();
        tag.classList.toggle('on', !!fact); tag.classList.toggle('below', !!spot?.below);
        if (!spot || !fact) return;
        const lines = say.current(fact), key = lines.join('|');
        if (key !== shown) { shown = key; tag.children[0].textContent = lines[0]; tag.children[1].textContent = lines[1]; }
        const w = el.offsetWidth, h = el.offsetHeight, half = tag.offsetWidth / 2, low = spot.below ? roof - tag.offsetHeight - 26 : roof + 10;
        tag.style.transform = `translate3d(${clamp(spot.x * w, half + 14, w - half - 14)}px,${clamp(spot.y * h, spot.below ? 60 : 150, low)}px,0)`;
      };
      await stage.start(() => first.snapshot().active);
      if (gone) return;
      setDrives(stage.drives); setShow(stage); canvas.classList.add('ready');
    })().catch(() => { canvas.remove(); if (!gone) setStill(true); });
    return () => { gone = true; undo.forEach((f) => f()); canvas.remove(); };
  }, []);

  useEffect(() => {
    if (calm()) { root.current!.classList.add('still'); step.current = 1; return; }
    return zoom({
      root: root.current!, pin: pin.current!, picture: picture.current!, slot: slot.current!,
      onStep: (p) => {
        step.current = p;
        const c = copy.current!, seen = clamp(1 - p * 4);
        c.style.opacity = String(seen); c.style.transform = p ? `translate3d(0,${p * -90}px,0)` : ''; c.inert = seen < 0.1;
        label.current!.style.opacity = p ? String(seen) : '';
        setSmall(p > 0.985);
      },
    });
  }, []);
  useEffect(() => { show.scale(small ? 0.62 : 1); }, [show, small]);

  const last = useRef<{ x: number; y: number; id: number } | null>(null), rest = useRef(0);
  const at = (e: PointerEvent) => { const el = picture.current!, r = el.getBoundingClientRect(), s = r.width / el.offsetWidth || 1; return [(e.clientX - r.left) / s, (e.clientY - r.top) / s] as const; };
  const aim = (e: PointerEvent, x: number, y: number) => show.point((e.target as Element).closest('button') ? null : x, y);
  const move = (e: PointerEvent) => {
    const [x, y] = at(e); clearTimeout(rest.current); aim(e, x, y);
    if (last.current?.id === e.pointerId) { show.drag(x - last.current.x, y - last.current.y); last.current = { x, y, id: e.pointerId }; }
  };
  const down = (e: PointerEvent) => { const [x, y] = at(e); last.current = { x, y, id: e.pointerId }; aim(e, x, y); };
  const up = (e: PointerEvent) => { last.current = null; if (e.pointerType !== 'mouse') rest.current = window.setTimeout(() => show.point(null), 2600); };

  return (
    <section className="open" id="top" ref={root}>
      <span className="open-mark" id="work" ref={mark} />
      <div className="open-pin" ref={pin}>
        <div
          className={`picture${small ? ' small' : ''}`} ref={picture}
          onPointerMove={move} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onPointerLeave={(e) => { last.current = null; if (e.pointerType === 'mouse') show.point(null); }}
          onClick={() => small && scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <div className="stills">
            {slides.map((id) => { const file = still && id === 'kebun' ? 'kebun-up' : id; return (
              <picture key={id} className={id === active ? 'on' : ''}>
                <source media="(max-aspect-ratio: 1/1)" srcSet={`/live/still-${file}-p.webp`} />
                <img src={`/live/still-${file}.webp`} alt={t.open.alt[id]} loading={id === 'kebun' ? 'eager' : 'lazy'} fetchPriority={id === 'kebun' ? 'high' : 'low'} />
              </picture>
            ); })}
          </div>
          <div className="shade" />
          <div className="spot" ref={label} aria-hidden="true"><b /><span /></div>
          <div className="copy" ref={copy}>
            <div className="head">
              <p>{guest && <span className="greeting">{t.own.guest.greeting(guest)}</span>}{t.open.hello}</p>
              <h1 onKeyDown={(e) => { const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (by) { e.preventDefault(); show.step(by); } }}>
                {slides.map((id, i) => (
                  <Fragment key={id}>
                    {t.open.joins[i].replace(/^[,.]/, '')}
                    <span className="word">
                      <button ref={(el) => { words.current[id] = el ?? undefined; }} aria-pressed={id === active} onClick={() => show.go(id, boxOf(id))}>
                        {t.open.words[id]}<i />
                      </button>
                      {t.open.joins[i + 1].match(/^[,.]/)?.[0]}
                    </span>
                  </Fragment>
                ))}
              </h1>
            </div>
            <div className="side">
              {active === 'kebun' && live && (
                <div className="switch" role="group" aria-label={t.open.look}>
                  {(['profit', 'harvest'] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => { setView(v); show.set(v); }}>{t.open[v]}</button>)}
                </div>
              )}
              {active === 'truk' && live && <Clock input={clock} drives={drives} label={t.open.clock} onChange={(v, el) => { show.set(v); const fact = show.fact(); if (fact) el.setAttribute('aria-valuetext', t.open.say(fact).join(', ')); }} />}
              <p key={active}>{t.open.blurb[active]}</p>
              {!still && (
                <>
                  <button className={live ? 'pause' : 'pause wait'} onClick={() => show.play(!playing)} aria-label={playing ? t.open.pause : t.open.play}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">{playing ? <path d="M8 6v12M16 6v12" /> : <path d="M8 5.5v13l11-6.5z" />}</svg>
                  </button>
                  <span className={live ? 'hint' : 'hint wait'}>{t.open.hint[active]}</span>
                </>
              )}
            </div>
          </div>
        </div>
        <Wall slot={slot} onFocus={() => { if (step.current < 1) mark.current!.scrollIntoView(); }} />
      </div>
      <div className="open-room" />
    </section>
  );
}

function Clock({ input, drives, label, onChange }: { input: RefObject<HTMLInputElement | null>; drives: number[][]; label: string; onChange: (v: number, el: HTMLInputElement) => void }) {
  const at = (h: number) => `${(h / 24) * 100}%`;
  const track = drives.map(([a, b]) => `transparent ${at(a)}, #ffc24b ${at(a)} ${at(b)}, transparent ${at(b)}`).join(', ');
  return (
    <label className="clock">
      <span className="sr">{label}</span>
      <input ref={input} type="range" min={0} max={23.97} step={0.01} defaultValue={0} style={{ '--drives': `linear-gradient(90deg, ${track || 'transparent, transparent'})` } as React.CSSProperties}
        onInput={(e) => onChange(+e.currentTarget.value, e.currentTarget)} onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()} onPointerUp={(e) => e.currentTarget.blur()} />
    </label>
  );
}
