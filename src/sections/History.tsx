import { useState, type CSSProperties } from 'react';
import { HISTORY, reach, type Line, type Pair } from '../demos/history';
import { useLang } from '../i18n/lang';

export function History() {
  const { t, num } = useLang(), h = t.models.history;
  const [line, setLine] = useState<Line>('yawn'), [at, setAt] = useState(HISTORY.length - 1);
  const v = HISTORY[at], text = h.versions[v.id], mark = v.mark?.[line];
  const show = (p: Pair, n: number) => (p.kind === 'score' ? num(n) : p.of === 1 ? `${Math.round(n * 100)}%` : num(n));
  const names = (p: Pair) => [p.than === 'old' ? h.old : h.versions[p.than].name, text.name];
  return (
    <div className="history">
      <div className="ai-head"><h3>{h.title}</h3><p>{h.text}</p></div>
      <div className="tabs" role="group" aria-label={h.title}>
        {(['yawn', 'eyes'] as Line[]).map((l) => <button key={l} aria-pressed={l === line} onClick={() => setLine(l)}>{h.lines[l]}</button>)}
      </div>
      <ol className="versions" style={{ '--at': at } as CSSProperties}>
        {HISTORY.map((e, i) => (
          <li key={e.id} className={i <= at ? 'past' : ''}>
            <button aria-pressed={i === at} onClick={() => setAt(i)}><i aria-hidden="true" /><b>{h.versions[e.id].name}</b><span>{h.versions[e.id].when}</span></button>
          </li>
        ))}
      </ol>
      <div className="version" key={`${v.id}-${line}`} aria-live="polite">
        <div className="version-text">
          <p className="version-name">{text.name}{mark && <span className={mark}>{h[mark]}</span>}</p>
          <p>{text.what}</p>
          <p className="version-did">{text[line]}</p>
        </div>
        <div className="pairs">
          {v[line].map((p) => (
            <figure key={p.kind}>
              <figcaption>{h.kinds[p.kind]}{p.of > 1 && `, ${h.of(num(p.of))}`}</figcaption>
              {[p.was, p.now].map((n, i) => (
                <div key={i} className={i ? 'now' : 'was'}>
                  <span>{names(p)[i]}</span>
                  <div><i style={{ '--w': n / reach(p) } as CSSProperties} /><b>{show(p, n)}</b></div>
                </div>
              ))}
            </figure>
          ))}
        </div>
      </div>
    </div>
  );
}
