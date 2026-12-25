import { useState } from 'react';
import type { ProjectGroup } from '../i18n/content';
import { useLang } from '../i18n/lang';

type Filter = 'all' | ProjectGroup;
const FILTERS: Filter[] = ['all', 'fleet', 'ai', 'platform', 'web'];

export function Projects() {
  const { t } = useLang();
  const [filter, setFilter] = useState<Filter>('all');
  const open = t.projects.items.filter((p) => p.image);
  const rows = t.projects.items.filter((p) => !p.image);
  const shown = filter === 'all' ? rows : rows.filter((p) => p.group === filter);
  return (
    <section className="projects" id="projects" aria-labelledby="projects-heading">
      <div className="wrap">
        <h2 id="projects-heading">{t.projects.title}</h2>
        <ul className="open">
          {open.map((p) => (
            <li key={p.name}>
              <a href={p.href} target="_blank" rel="noopener noreferrer">
                <span className="open-shot">
                  <img src={p.image!.src} alt={p.image!.alt} loading="lazy" width={1100} height={700} />
                </span>
                <span className="tag">{p.kind}</span>
                <b>{p.name}</b>
                <span>{p.what}</span>
              </a>
            </li>
          ))}
        </ul>
        <div className="filters" role="group" aria-label={t.projects.title}>
          {FILTERS.map((f) => (
            <button key={f} type="button" aria-pressed={f === filter} onClick={() => setFilter(f)}>
              {t.projects.filters[f]}
            </button>
          ))}
        </div>
        <ul className="rows">
          {shown.map((p) => (
            <li key={p.name}>
              <h3>{p.name}</h3>
              <p className="tag">{p.kind}</p>
              <p>{p.what}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
