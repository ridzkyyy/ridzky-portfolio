import { useLang } from '../i18n/lang';

export function About() {
  const { t } = useLang();
  const a = t.about;
  return (
    <section className="about" id="about" aria-labelledby="about-heading">
      <div className="wrap">
        <h2 id="about-heading">{a.title}</h2>
        <div className="about-text">
          {a.text.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <dl className="pairs">
          {[...a.facts, ...a.toolbox].map((f) => (
            <div key={f.k}>
              <dt>{f.k}</dt>
              <dd>{f.v}</dd>
            </div>
          ))}
        </dl>
        <h3>{t.impact.title}</h3>
        <ul className="results">
          {t.impact.items.map((m) => (
            <li key={m.k}>
              <b>{m.v}</b>
              <span>{m.k}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
