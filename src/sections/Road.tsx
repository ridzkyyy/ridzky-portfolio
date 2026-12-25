import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/lang';
import { clamp, near } from '../lib';

const SPEED: [number, number][] = [[0, 81], [0.6, 80], [1.6, 79], [2.6, 78], [3.4, 79], [4.4, 80], [6.6, 81], [7.6, 82], [8.6, 83], [9.6, 84]];
const LENGTH = 10.6, START = 1.2, ALARM = 5.56, END = 9.2;
const speedAt = (s: number) => SPEED.reduce((v, [at, kmh]) => (s >= at ? kmh : v), SPEED[0][1]);
const share = (s: number) => (s / LENGTH) * 100;
const line = (() => {
  const y = (v: number) => 34 - ((v - 77) / 8) * 30; let d = `M0 ${y(SPEED[0][1])}`;
  SPEED.slice(1).forEach(([at, v]) => { d += ` L${share(at)} ${y(v)}`; });
  return `${d} L100 ${y(SPEED[SPEED.length - 1][1])}`;
})();

export function Road() {
  const { t } = useLang();
  const box = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  const [stage, setStage] = useState<'ready' | 'drive' | 'done'>('ready');
  const [brake, setBrake] = useState<number | null>(null);
  const [now, setNow] = useState(4.2);

  useEffect(() => near(box.current!, (on) => { if (on) setLoad(true); else film.current?.pause(); }, '600px'), []);
  useEffect(() => {
    if (stage !== 'drive') return;
    let raf = 0; const v = film.current!;
    const tick = () => {
      setNow(v.currentTime);
      if (v.currentTime >= END || v.ended) { v.pause(); setStage('done'); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage]);

  const drive = () => { const v = film.current!; v.currentTime = START; setNow(START); setBrake(null); setStage('drive'); void v.play().catch(() => setStage('ready')); };
  /** The film also stops by itself, when it is scrolled away or the tab changes. */
  const stopped = () => setStage((s) => (s === 'drive' ? 'ready' : s));
  const press = () => { if (stage !== 'drive') drive(); else if (brake === null) setBrake(film.current!.currentTime); };
  const scrub = (s: number) => { const v = film.current!; v.pause(); v.currentTime = s; setNow(s); if (stage === 'drive') setStage(brake === null ? 'ready' : 'done'); };

  const alarm = now >= ALARM;
  return (
    <div className={`road${alarm ? ' alarm' : ''}`} ref={box}>
      <video ref={film} muted playsInline preload="auto" poster="/clips/road.webp" src={load ? '/clips/road.mp4' : undefined} onClick={press} onPause={stopped} aria-label={t.video.alt} />
      <div className="road-top"><b>{speedAt(now)}</b> {t.video.speed}<span className="road-alarm">{t.video.alarm}</span></div>
      <div className="road-bottom">
        <button className="brake" onClick={press} data-stage={stage} data-used={brake !== null || undefined}>
          {stage === 'ready' ? t.video.start : stage === 'done' ? t.video.again : brake === null ? t.video.brake : t.video.braked}
        </button>
        <div className="track">
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
            <path d={line} /><path d={line} className="hot" style={{ clipPath: `inset(0 0 0 ${share(ALARM)}%)`, opacity: stage === 'done' || alarm ? 1 : 0 }} />
          </svg>
          {(stage === 'done' || alarm) && <span className="flag at-alarm" style={{ left: `${share(ALARM)}%` }}>{t.video.flagAlarm}</span>}
          {brake !== null && <span className="flag at-you" style={{ left: `${share(brake)}%` }}>{t.video.flagYou}</span>}
          <i style={{ left: `${share(now)}%` }} />
          <input type="range" min={0} max={LENGTH - 0.05} step={0.04} value={now} aria-label={t.video.scrub} onChange={(e) => scrub(clamp(+e.target.value, 0, LENGTH - 0.05))} />
        </div>
        <p className="road-say" aria-live="polite">{stage === 'done' ? (brake === null ? t.video.missed : t.video.verdict(brake - ALARM)) : t.video.hint}</p>
      </div>
    </div>
  );
}
