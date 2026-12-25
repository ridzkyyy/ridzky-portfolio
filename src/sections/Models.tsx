import { useLang } from '../i18n/lang';
import { Clip } from './Clip';
import { Face } from './Face';
import { History } from './History';
import './models.css';

export function Models() {
  const { t } = useLang(), m = t.models;
  return (
    <section className="part ai" id="ai">
      <div className="part-head">
        <h2>{m.title}</h2>
        <p>{m.text}</p>
      </div>
      <ul className="ai-numbers">{m.numbers.map((n) => <li key={n.label}><b>{n.value}</b><span>{n.label}</span></li>)}</ul>
      <Face />
      <Clip />
      <History />
      <h3 className="others-title">{m.othersTitle}</h3>
      <ul className="others">
        {m.others.map((o) => (
          <li key={o.id}>
            <img src={`/ai/other-${o.id}.webp`} alt="" width={960} height={720} loading="lazy" decoding="async" />
            <h4>{o.name}</h4>
            <p className="others-facts">{o.facts}</p>
            <p>{o.what}</p>
            <p className="others-next">{o.next}</p>
          </li>
        ))}
      </ul>
      <p className="ai-credit">{m.credit}</p>
    </section>
  );
}
