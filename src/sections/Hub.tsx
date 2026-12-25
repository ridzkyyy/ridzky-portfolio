import { useMemo, useState } from 'react';
import { bytesOf, languages, type LanguageId, type Reading } from '../demos/packet';
import { useLang } from '../i18n/lang';
import { CaseLink } from './CaseLink';
import { Drift } from './Drift';
import { Reel } from './Reel';
import './hub.css';

const TABS: [LanguageId, string][] = [['gt06', 'GT06'], ['codec8', 'Codec 8'], ['jt808', 'JT/T 808']];
const first: Reading = { time: Date.UTC(2026, 11, 25, 3, 0, 0) / 1000, lat: -6.2088, lng: 106.8456, speed: 42, course: 143, satellites: 11 };
const hex = (b: number) => b.toString(16).padStart(2, '0').toUpperCase();

export function Hub() {
  const { t, locale } = useLang(), h = t.hub;
  const [id, setId] = useState<LanguageId>('gt06');
  const [sent, setSent] = useState(first);
  const [field, setField] = useState<string | null>(null);
  const parts = useMemo(() => languages[id].write(sent), [id, sent]);
  const got = useMemo(() => languages[id].read(bytesOf(parts)), [id, parts]);
  const knob = (key: 'speed' | 'course' | 'satellites', max: number, name: string) => (
    <label className="knob" onPointerEnter={() => setField(key)} onPointerLeave={() => setField(null)}>
      <span>{name}</span>
      <input type="range" min={0} max={max} value={sent[key]} onFocus={() => setField(key)} onBlur={() => setField(null)} onChange={(e) => setSent({ ...sent, [key]: +e.target.value })} style={{ '--at': `${(sent[key] / max) * 100}%` } as React.CSSProperties} />
    </label>
  );
  const rows: [string, string, string][] = [
    ['speed', h.speed, `${got.speed} ${t.video.speed}`], ['course', h.heading, `${got.course}°, ${h.points[Math.round(got.course / 45) % 8]}`], ['satellites', h.satellites, String(got.satellites)],
    ['lat', h.fields.lat, got.lat.toFixed(4)], ['lng', h.fields.lng, got.lng.toFixed(4)], ['time', h.fields.time, new Date(got.time * 1000).toLocaleString(locale, { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })],
  ];
  let n = 0;
  return (
    <section className="part light hub">
      <div className="part-head">
        <h2>{h.title}</h2>
        <p>{h.text}</p>
      </div>
      <div className="bench">
        <div className="wire">
          <div className="tabs" role="group" aria-label={h.protocols}>
            {TABS.map(([key, name]) => <button key={key} aria-pressed={key === id} onClick={() => setId(key)}>{name}</button>)}
          </div>
          <h3>{h.raw}</h3>
          <p className="bytes" onPointerLeave={() => setField(null)}>
            {parts.map((p, i) => (
              <span key={i} className={p.field === field ? 'on' : ''} onPointerEnter={() => setField(p.field)} onClick={() => setField(p.field)}>
                {p.bytes.map((b) => { const key = `${id}${n++}-${b}`; return <b key={key}>{hex(b)}</b>; })}
              </span>
            ))}
          </p>
          <p className="meaning" aria-live="polite">{field ? <><b>{h.fields[field]}</b> {parts.filter((p) => p.field === field).flatMap((p) => p.bytes).map(hex).join(' ')}</> : h.hint}</p>
          <div className="knobs">{knob('speed', 120, h.speed)}{knob('course', 359, h.heading)}{knob('satellites', 15, h.satellites)}</div>
        </div>
        <div className="reads">
          <Drift speed={got.speed} course={got.course} />
          <h3>{h.result}</h3>
          <dl>{rows.map(([key, name, value]) => <div key={key} className={key === field ? 'on' : ''} onPointerEnter={() => setField(key)} onPointerLeave={() => setField(null)}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        </div>
      </div>
      <Reel title={h.more} items={h.features} />
      <CaseLink className="button dark" id="hub">{h.story}</CaseLink>
    </section>
  );
}
