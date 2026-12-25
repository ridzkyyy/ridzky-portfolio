import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { CLIPS, FPS, clipIds, pointsAt, reading, ring, type Clip as ClipId, type Reading } from '../demos/clips';
import { EYE_CLOSED_BELOW, MOUTH_OPEN_ABOVE } from '../demos/face';
import { useLang } from '../i18n/lang';
import { calm, clamp, near } from '../lib';

const LIMIT = { eye: EYE_CLOSED_BELOW, mouth: MOUTH_OPEN_ABOVE }, TOP = { eye: 0.5, mouth: 1.7 };

export function Clip() {
  const { t, num } = useLang(), c = t.models.clip;
  const box = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null), held = useRef(false);
  const [id, setId] = useState<ClipId>('closed'), [seen, setSeen] = useState(false), [run, setRun] = useState(() => !calm()), [at, setAt] = useState(0);
  const [read, setRead] = useState<{ id: ClipId; data: Reading } | null>(null), data = read?.id === id ? read.data : null;
  const { part, real, hidden } = CLIPS[id], limit = LIMIT[part], top = TOP[part], last = data ? data.values.length - 1 : 10 * FPS;

  useEffect(() => near(box.current!, setSeen), []);
  useEffect(() => {
    if (!seen) return;
    let here = true;
    reading(id).then((d) => { if (here) setRead({ id, data: d }); }, () => {});
    return () => { here = false; };
  }, [id, seen]);
  useEffect(() => {
    const el = film.current!;
    if (!seen || !run) return el.pause();
    el.play().catch((e: DOMException) => { if (e.name === 'NotAllowedError') setRun(false); });
    let raf = requestAnimationFrame(function tick() { if (!held.current) setAt(Math.round(el.currentTime * FPS)); raf = requestAnimationFrame(tick); });
    return () => cancelAnimationFrame(raf);
  }, [id, seen, run]);

  const chart = useMemo(() => {
    if (!data) return null;
    const y = (v: number) => (100 - clamp(v / 100 / top) * 100).toFixed(1), line = data.values.map((v, i) => `${i} ${y(v)}`).join('L');
    return { line: `M${line}`, area: `M0 ${y(limit * 100)}L${line}L${last} ${y(limit * 100)}Z`, picks: Array.from({ length: 16 }, (_, i) => Math.round((i * last) / 15)) };
  }, [data]);

  const go = (f: number) => { const to = clamp(Math.round(f), 0, last); film.current!.currentTime = to / FPS; setAt(to); };
  const seek = (e: PointerEvent) => { const b = e.currentTarget.getBoundingClientRect(); go(((e.clientX - b.left) / b.width) * last); };
  const down = (e: PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); held.current = true; film.current!.pause(); seek(e); };
  const drop = () => { if (!held.current) return; held.current = false; if (run) film.current!.play().catch(() => {}); };
  const key = (e: KeyboardEvent) => {
    const by = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10 }[e.key];
    if (by) { e.preventDefault(); go(at + by); }
    if (e.key === ' ') { e.preventDefault(); setRun(!run); }
  };

  const now = Math.min(at, last), value = (data?.values[now] ?? 0) / 100, hot = !!data && (part === 'eye' ? value < limit : value > limit), guess = hidden.some(([a, b]) => now >= a && now <= b);
  const points = data && pointsAt(data, now);
  const name = t.models.face[part], text = c.clips[id], mark = (p: typeof part) => (p !== part ? 'side' : hot ? 'hot' : 'on');
  const box100 = `0 0 ${last} 100`;

  return (
    <div className="clip" ref={box}>
      <div className="ai-head"><h3>{c.title}</h3><p>{c.text}</p></div>
      <div className="clip-in">
        <div className="clip-stage">
          <video key={id} ref={film} src={`/ai/${id}.mp4`} poster={`/ai/${id}.webp`} preload={seen ? 'auto' : 'none'} width={480} height={480} muted playsInline loop aria-label={`${c.tabs[id]}. ${text.what}`} />
          {points && (
            <svg viewBox="0 0 999 999" className={guess ? 'guess' : ''} aria-hidden="true">
              <path className="edge" d={ring(points, 24, 42)} />
              <path className={mark('eye')} d={ring(points, 0, 8) + ring(points, 8, 16)} />
              <path className={mark('mouth')} d={ring(points, 16, 24)} />
            </svg>
          )}
          {guess && <p>{c.guess}</p>}
          <button onClick={() => setRun(!run)} aria-label={run ? c.pause : c.play}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={run ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5l11 7-11 7z'} /></svg></button>
        </div>
        <div className="clip-side">
          <div className="tabs" role="group" aria-label={c.title}>
            {clipIds.map((k) => <button key={k} aria-pressed={k === id} onClick={() => { setId(k); setAt(0); }}>{c.tabs[k]}</button>)}
          </div>
          <div className="clip-text" key={id}>
            <p className={`face-look ${real ? 'asleep' : 'calm'}`}>{text.verdict}</p>
            <p>{text.what}</p>
          </div>
          <div className={`meter${hot ? ' hot' : ''}`}><span>{name}</span><b>{data ? num(value, 2) : ''}</b></div>
          <div
            className={`curve ${part}`} role="slider" tabIndex={0} aria-label={name} aria-valuemin={0} aria-valuemax={last / FPS} aria-valuenow={now / FPS} aria-valuetext={`${c.second(num(now / FPS, 1))}, ${num(value, 2)}`}
            style={{ '--t': now / last, '--v': clamp(value / top), '--l': limit / top } as CSSProperties}
            onPointerDown={down} onPointerMove={(e) => { if (held.current) seek(e); }} onPointerUp={drop} onPointerCancel={drop} onKeyDown={key}
          >
            {chart && (
              <>
                <svg viewBox={box100} preserveAspectRatio="none" aria-hidden="true"><path d={chart.line} /></svg>
                <div className="curve-past" aria-hidden="true">
                  <svg viewBox={box100} preserveAspectRatio="none"><path d={chart.line} /></svg>
                  <svg className="beyond" viewBox={box100} preserveAspectRatio="none"><path className="area" d={chart.area} /><path d={chart.line} /></svg>
                </div>
                {chart.picks.map((f) => <i key={f} className={f <= now ? 'past' : ''} style={{ left: `${(f / last) * 100}%`, bottom: `${clamp(data!.values[f] / 100 / top) * 100}%` }} />)}
                <em>{t.models.face.limit} {num(limit, 2)}</em>
                <span className="curve-now" />
              </>
            )}
          </div>
          <div className="curve-axis"><span>{c.second('0')}</span><span className="curve-key">{c.picks}</span><span>{c.second(num(last / FPS, 0))}</span></div>
          <p className="clip-model">{text.model}</p>
        </div>
      </div>
      <ol className="clip-steps">{c.steps.map((s) => <li key={s.label}><b>{s.label}</b><p>{s.detail}</p></li>)}</ol>
    </div>
  );
}
