import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { encode } from 'uqr';
import { LONGEST, guestHref, tidy } from '../demos/guest';
import { ITEMS, order } from '../demos/kitchen';
import { useLang } from '../i18n/lang';
import { REKAP_URL } from '../i18n/shared';
import { calm, carry, near } from '../lib';
import { CaseLink } from './CaseLink';
import { Picture } from './Picture';
import { Viewer } from './Viewer';
import './own.css';

export function Own() {
  const { lang } = useLang();
  return <section className="own"><Kitchen /><Guest key={lang} /></section>;
}

function Kitchen() {
  const { t, num } = useLang(), k = t.own.kitchen;
  const [meals, setMeals] = useState(1200), [open, setOpen] = useState(false), shot = useRef<HTMLButtonElement>(null);
  return (
    <div className="part kitchen">
      <div className="part-head"><h2>{t.own.title}</h2><p>{t.own.text}</p></div>
      <div className="kitchen-in">
        <div className="kitchen-try">
          <h3>{k.title}</h3>
          <label className="meals">
            <span><b>{num(meals)}</b> {k.unit}</span>
            <input type="range" min={100} max={3000} step={50} value={meals} style={{ '--at': (meals - 100) / 2900 } as CSSProperties} onChange={(e) => setMeals(+e.target.value)} />
          </label>
          <ul>
            {ITEMS.map((i) => {
              const { need, buy } = order(i, meals), [name, unit] = k.items[i.id];
              return (
                <li key={i.id} className={buy ? 'short' : ''} style={{ '--w': Math.min(need / i.stock, 1) } as CSSProperties}>
                  <b>{name}</b><span>{k.of(num(need), `${num(i.stock)} ${unit}`)}</span><i /><em>{buy ? k.buy(`${num(buy)} ${unit}`) : k.enough}</em>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="kitchen-real">
          <button className="reel-shot" ref={shot} aria-label={`${t.wall.large}: rekapmbg.id`} onClick={() => void carry(shot.current, () => setOpen(true))}>
            <Picture name="rekap-menu" alt="" sizes="(max-width: 900px) 92vw, 50vw" />
          </button>
          <p>{k.text}</p>
          <div className="kitchen-links">
            <a className="button" href={REKAP_URL} target="_blank" rel="noopener noreferrer">{k.visit}</a>
            <CaseLink className="more" id="rekap">{k.story}</CaseLink>
          </div>
        </div>
      </div>
      {open && <Viewer shots={k.features} onClose={() => void carry(null, () => setOpen(false), () => shot.current)} />}
    </div>
  );
}

function Guest() {
  const { t } = useLang(), g = t.own.guest;
  const box = useRef<HTMLDivElement>(null);
  const [name, setName] = useState<string | null>(null), [sample, setSample] = useState(calm() ? g.samples[0] : '');

  useEffect(() => near(box.current!, (on) => {
    if (on && !document.getElementById('invite-type')) document.head.append(Object.assign(document.createElement('link'), { id: 'invite-type', rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital@0;1&family=Jost:wght@300&display=swap' }));
  }, '800px'), []);

  const waiting = name === null;
  useEffect(() => {
    if (!waiting || calm()) return;
    let timer = 0, who = 0, n = 0, back = false;
    const tick = () => {
      const full = g.samples[who]; let wait = back ? 34 : 84;
      n += back ? -1 : 1; setSample(full.slice(0, n));
      if (n === full.length) { back = true; wait = 2600; }
      if (!n) { back = false; who = (who + 1) % g.samples.length; wait = 260; }
      timer = window.setTimeout(tick, wait);
    };
    const off = near(box.current!, (on) => { clearTimeout(timer); if (on) tick(); });
    return () => { off(); clearTimeout(timer); };
  }, [waiting]);

  const who = waiting ? sample : tidy(name) || g.someone;
  const code = useMemo(() => {
    const { size, data } = encode(`${location.origin}${location.pathname}${guestHref(who)}`, { ecc: 'M', border: 3 });
    return { size, path: data.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ''))).join('') };
  }, [who]);
  const written = <b style={{ '--n': Math.max(who.length, 10) } as CSSProperties}>{who}</b>;
  const screen = (id: string) => <img src={`/work/invite-${id}.webp`} alt="" width={780} height={1560} loading="lazy" decoding="async" draggable={false} />;

  return (
    <div className="part guest" ref={box}>
      <div className="guest-side">
        <h3>{g.title}</h3>
        <p>{g.text}</p>
        <label><span>{g.label}</span><input value={name ?? ''} placeholder={waiting ? sample || ' ' : g.placeholder} maxLength={LONGEST} autoComplete="off" enterKeyHint="done" onFocus={() => setName((v) => v ?? '')} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></label>
      </div>
      <ol className="phones">
        <li><div className="phone opened" aria-hidden="true">{screen('open')}{written}</div><p>{g.screens[0]}</p></li>
        <li>
          <div className="phone pass">
            {screen('qr')}{written}
            <a href={guestHref(who)} aria-label={`${g.screens[1]}, ${who}`}><svg viewBox={`0 0 ${code.size} ${code.size}`} shapeRendering="crispEdges" aria-hidden="true"><path d={code.path} /></svg></a>
          </div>
          <p>{g.screens[1]}</p>
        </li>
        <li><div className="phone inside" aria-hidden="true">{screen('in')}{written}<span>2 orang · tercatat hadir</span></div><p>{g.screens[2]}</p></li>
      </ol>
    </div>
  );
}
