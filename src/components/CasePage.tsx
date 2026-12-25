import { useMemo, useState } from 'react';
import type { CaseStudy } from '../i18n/content';
import { useLang } from '../i18n/lang';
import { caseHref } from '../routing/useHashRoute';
import { chapterOf } from '../truck/chapters';
import { groundOf } from '../truck/ground';
import { TruckStage } from '../truck/TruckStage';
import { Flow } from './flow/Flow';
import './flow/flow.css';

function Stages({ item }: { item: CaseStudy }) {
  const { t } = useLang();
  const [open, setOpen] = useState(0);
  if (!item.stages) return null;
  const stage = item.stages[open];
  return (
    <section aria-labelledby="cs-approach">
      <h2 id="cs-approach">{t.work.approach}</h2>
      <div>
        {item.stages.length > 1 ? (
          <div className="filters" role="group" aria-label={t.work.stageHint}>
            {item.stages.map((s, i) => (
              <button key={s.name} type="button" aria-pressed={i === open} onClick={() => setOpen(i)}>
                {s.name}
              </button>
            ))}
          </div>
        ) : null}
        <Flow key={stage.name} title={stage.name} steps={stage.steps} />
      </div>
    </section>
  );
}

/** The full story of one case: problem, what changed, what I did, and how it works. */
export function CasePage({ id }: { id: string }) {
  const { t } = useLang();
  const items = t.work.items;
  const index = items.findIndex((item) => item.id === id);
  const item = items[index];
  const stops = useMemo(() => [chapterOf(id)], [id]);
  if (!item) {
    return (
      <main className="cs-missing wrap">
        <a className="button" href="#work">
          {t.work.back}
        </a>
      </main>
    );
  }
  const next = items[(index + 1) % items.length];
  return (
    <main className="cs" aria-labelledby="cs-title">
      <div className="journey">
        <TruckStage key={id} chapters={stops} />
        <header className="stop" data-chapter style={groundOf(stops[0])}>
          <div className="wrap">
            <div className="stop-copy">
              <p className="tag">
                {item.title}
                <span>{item.tag}</span>
              </p>
              <h1 id="cs-title">{item.hook}</h1>
              <p className="stop-summary">{item.summary}</p>
              <a className="text-link" href="#work">
                {t.work.back}
              </a>
            </div>
          </div>
        </header>
      </div>
      <div className="wrap cs-body">
        <dl className="cs-figures">
          <div>
            <dt>
              {item.outcome.value} <small>{item.outcome.unit}</small>
            </dt>
            <dd>{item.outcome.label}</dd>
          </div>
          <div>
            <dt>{item.scale.value}</dt>
            <dd>{item.scale.label}</dd>
          </div>
        </dl>
        {item.before ? (
          <section aria-labelledby="cs-problem">
            <h2 id="cs-problem">{t.work.problem}</h2>
            <p className="cs-lead">{item.before}</p>
          </section>
        ) : null}
        {item.after ? (
          <section aria-labelledby="cs-result">
            <h2 id="cs-result">{t.work.result}</h2>
            <p className="cs-lead">{item.after}</p>
          </section>
        ) : null}
        <section aria-labelledby="cs-did">
          <h2 id="cs-did">{t.work.did}</h2>
          <div>
            <ul className="cs-points">
              {item.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p className="cs-stack">{item.stack.join(', ')}</p>
            {item.links.length > 0 ? (
              <div className="actions">
                {item.links.map((l) => (
                  <a key={l.href} className="button" href={l.href} target="_blank" rel="noopener noreferrer">
                    {l.label}
                  </a>
                ))}
              </div>
            ) : (
              <p className="muted">{t.work.private}</p>
            )}
          </div>
        </section>
        <Stages item={item} />
        {item.shots?.map((shot) => (
          <img key={shot.src} className="cs-shot" src={shot.src} alt={shot.alt} width={1200} height={750} loading="lazy" />
        ))}
      </div>
      <a className="cs-next" href={caseHref(next.id)} style={groundOf(chapterOf(next.id))}>
        <span className="wrap">
          <span className="tag">{t.work.next}</span>
          <b>{next.hook}</b>
        </span>
      </a>
    </main>
  );
}
