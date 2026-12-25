import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { read, type Key, type Report } from '../demos/report';
import { useLang } from '../i18n/lang';
import { glide } from '../lib';

const FIELDS: Key[] = ['plate', 'imei', 'sim', 'odometer', 'status', 'technician', 'recorder'];

export function Bot() {
  const { t } = useLang(), b = t.bot;
  const [draft, setDraft] = useState(b.samples[0].text), [writing, setWriting] = useState(true);
  const [thread, setThread] = useState<{ me: boolean; text: string }[]>([{ me: false, text: b.hello }]);
  const [busy, setBusy] = useState(false), [form, setForm] = useState<{ report: Report; n: number } | null>(null);
  const log = useRef<HTMLDivElement>(null), wait = useRef(0);
  const live = useMemo(() => read(draft), [draft]);
  const saved = !!form && !form.report.missing.length && !form.report.doubt;

  useEffect(() => { log.current!.scrollTo({ top: log.current!.scrollHeight, behavior: glide() }); }, [thread, busy, writing]);
  useEffect(() => () => clearTimeout(wait.current), []);

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (busy || !draft.trim()) return;
    setThread((l) => [...l.slice(-5), { me: true, text: draft.trim() }]); setWriting(false); setBusy(true);
    wait.current = window.setTimeout(() => {
      setBusy(false); setThread((l) => [...l, { me: false, text: b.reply(live) }]); setForm((f) => ({ report: live, n: (f?.n ?? 0) + 1 }));
    }, 1100);
  };
  const write = (text: string) => { setDraft(text); setWriting(true); };
  const show = (key: Key) => { const v = form?.report.found[key]; return v === undefined ? undefined : key === 'odometer' ? b.km(v) : v; };

  return (
    <div className="bot">
      <div className="bot-head"><h3>{b.title}</h3><p>{b.text}</p></div>
      <div className="chat">
        <header><b>{b.group}</b><span>{b.members}</span></header>
        <div className="log" ref={log} role="log" aria-label={b.group} tabIndex={0}>
          {thread.map((m, i) => <p key={i} className={m.me ? 'me' : ''}>{!m.me && <b>{b.name}</b>}{m.text}</p>)}
          {busy && <p className="dots" aria-label={b.typing}><i /><i /><i /></p>}
        </div>
        <div className="samples">{b.samples.map((s) => <button key={s.name} type="button" aria-pressed={writing && draft === s.text} onClick={() => write(s.text)}>{s.name}</button>)}</div>
        {writing ? (
          <form onSubmit={send}>
            <div className="report">
              <textarea value={draft} rows={Math.max(8, live.lines.length)} wrap="off" spellCheck={false} aria-label={b.write} onChange={(e) => setDraft(e.target.value)} />
              <ol aria-hidden="true">{live.lines.map((key, i) => <li key={i} className={key && (key === live.doubt || (key === 'imei' && live.imeiAsTyped)) ? 'odd' : ''}>{key ? b.keys[key] : ''}</li>)}</ol>
            </div>
            <button className="send">{b.send}</button>
          </form>
        ) : <button className="again" onClick={() => setWriting(true)}>{b.again}</button>}
      </div>
      <div className={`form${saved ? ' saved' : ''}`} aria-live="polite">
        <header><b>{b.form}</b><span className="pill">{!form ? b.empty : saved ? b.saved : b.held}</span></header>
        <dl key={form?.n ?? 0}>
          {FIELDS.map((key, i) => { const v = show(key), bad = !!form && (form.report.missing.includes(key) || form.report.doubt === key); return <div key={key} className={bad ? 'bad' : ''} style={{ '--i': i } as CSSProperties}><dt>{b.keys[key]}</dt><dd>{v ?? (form && bad ? b.none : '')}</dd></div>; })}
        </dl>
        <div className="units"><span>{b.units(saved ? 12 : 11)}</span><p aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} className={i < 11 || saved ? 'on' : ''} />)}</p></div>
      </div>
    </div>
  );
}
