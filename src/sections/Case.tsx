import { useRef, useState } from 'react';
import { useLang } from '../i18n/lang';
import type { Content, Feature } from '../i18n/types';
import { carry } from '../lib';
import { goHome } from '../routing/useHashRoute';
import { TALL, WORK, type WorkId } from '../work';
import { CaseLink } from './CaseLink';
import { Picture } from './Picture';
import { Reel } from './Reel';
import { Viewer } from './Viewer';
import './case.css';

const featuresOf = (id: WorkId, t: Content): Feature[] => ({ erp: [...t.erp.steps, ...t.erp.features], video: t.video.features, hub: t.hub.features, rekap: t.own.kitchen.features } as Partial<Record<WorkId, Feature[]>>)[id] ?? [];

export function Case({ id }: { id: WorkId }) {
  const { t } = useLang(), p = t.page;
  const at = t.cases.findIndex((x) => x.id === id), c = t.cases[at], next = t.cases[(at + 1) % t.cases.length];
  const shot = useRef<HTMLButtonElement>(null), [open, setOpen] = useState(false);
  const picture = WORK[id].picture, features = featuresOf(id, t);

  return (
    <article className="case" data-case={id}>
      <header className="part case-top">
        <button className="case-back" onClick={() => void carry(shot.current, goHome, () => document.querySelector<HTMLElement>(`[data-work="${id}"] .tile-shot`))}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 5.5 4.5 12l6.5 6.5" /></svg>{p.back}
        </button>
        <div className="case-head">
          <h1 tabIndex={-1}>{c.title}</h1>
          <div><p className="case-hook">{c.hook}</p><p>{c.tag}</p></div>
        </div>
        <button className={`reel-shot case-shot${TALL.has(picture) ? ' tall' : ''}`} ref={shot} aria-label={t.wall.large} onClick={() => void carry(shot.current, () => setOpen(true))}>
          <Picture name={picture} alt={c.summary} sizes="94vw" phoneSizes="72vw" eager />
        </button>
      </header>

      <section className="part light case-body">
        <p className="case-lead">{c.summary}</p>
        <dl className="case-numbers">
          <div><dt>{c.outcome.label}</dt><dd>{c.outcome.value} <small>{c.outcome.unit}</small></dd></div>
          <div><dt>{c.scale.label}</dt><dd>{c.scale.value}</dd></div>
        </dl>
        {c.before && <div className="case-change"><div><h2>{p.problem}</h2><p>{c.before}</p></div><div><h2>{p.result}</h2><p>{c.after}</p></div></div>}
        <div className="case-did">
          <h2>{p.did}</h2>
          <ul>{c.points.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
        <div className="case-did">
          <h2>{p.stack}</h2>
          <div><p>{c.stack.join(', ')}</p>{c.link ? <a className="button dark" href={c.link.href} target="_blank" rel="noopener noreferrer">{c.link.label}</a> : <p className="case-closed">{p.closed}</p>}</div>
        </div>
      </section>

      {c.stages && (
        <section className="part case-how">
          <h2>{p.approach}</h2>
          {c.stages.map((s) => (
            <div className="lane" key={s.name}>
              <h3>{s.name}</h3>
              <ol>{s.steps.map((x) => <li key={x.label}><b>{x.label}</b><p>{x.detail}</p></li>)}</ol>
            </div>
          ))}
        </section>
      )}

      {features.length > 0 && <section className="part light case-features"><Reel title={p.features} items={features} /></section>}

      <CaseLink className="part case-next" id={next.id} pictureSelector=".tile-shot">
        <span><span>{p.next}</span><b>{next.title}</b><span>{next.hook}</span></span>
        <span className="tile-shot"><Picture name={WORK[next.id].picture} alt="" sizes="(max-width: 900px) 92vw, 50vw" /></span>
      </CaseLink>
      {open && <Viewer shots={[{ picture, name: c.title, what: c.summary }]} onClose={() => void carry(null, () => setOpen(false), () => shot.current)} />}
    </article>
  );
}
