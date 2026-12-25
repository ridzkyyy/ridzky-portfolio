import { useState } from 'react';
import type { Project, ProjectGroup } from '../i18n/content';
import { useLang } from '../i18n/lang';

type Filter = 'all' | ProjectGroup;
const FILTERS: Filter[] = ['all', 'fleet', 'ai', 'platform', 'web'];

function Card({ p }: { p: Project }) {
  const body = (
    <>
      <span className="card-shot">
        <img src={`/media/shots/${p.shot}.webp`} alt="" loading="lazy" width={1200} height={800} />
      </span>
      <h3>{p.name}</h3>
      <span className="tag">{p.kind}</span>
      <span>{p.what}</span>
    </>
  );
  return (
    <li>
      {p.href ? (
        <a className="card" href={p.href} target="_blank" rel="noopener noreferrer">
          {body}
        </a>
      ) : (
        <div className="card">{body}</div>
      )}
    </li>
  );
}

export function Projects() {
  const { t } = useLang();
  const [filter, setFilter] = useState<Filter>('all');
  const shown = t.projects.items.filter((p) => filter === 'all' || p.group === filter);
  return (
    <section className="projects" id="projects" aria-labelledby="projects-heading">
      <div className="wrap">
        <h2 id="projects-heading">{t.projects.title}</h2>
        <div className="filters" role="group" aria-label={t.projects.title}>
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)}>
              {t.projects.filters[f]}
            </button>
          ))}
        </div>
        <ul className="cards">
          {shown.map((p) => (
            <Card key={p.name} p={p} />
          ))}
        </ul>
      </div>
    </section>
  );
}
