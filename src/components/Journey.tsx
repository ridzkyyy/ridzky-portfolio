import { CONTENT, EMAIL, type CaseStudy } from '../i18n/content';
import { useLang } from '../i18n/lang';
import { caseHref } from '../routing/useHashRoute';
import { HERO, chapterOf } from '../truck/chapters';
import { groundOf } from '../truck/ground';
import { TruckStage } from '../truck/TruckStage';

// The order of cases is the same in both languages, so the stage never rebuilds on a language switch.
const STOPS = [HERO, ...CONTENT.en.work.items.map((item) => chapterOf(item.id))];

function Hero() {
  const { t } = useLang();
  return (
    <header className="hero" id="top" data-chapter style={groundOf(HERO)}>
      <p className="hero-word" aria-hidden="true">
        {t.hero.word}
      </p>
      <div className="hero-copy wrap">
        <div>
          <h1>
            {t.hero.name}
            <span>{t.hero.role}</span>
          </h1>
          <p>{t.hero.intro}</p>
        </div>
        <div className="hero-end">
          <p className="hero-statement">
            {t.hero.statement[0]}
            <mark>{t.hero.statement[1]}</mark>
            {t.hero.statement[2]}
            <small>{t.hero.estimate}</small>
          </p>
          <div className="actions">
            <a className="button" href={`mailto:${EMAIL}`}>
              {t.hero.primary}
            </a>
            <a className="button button-line" href="#work">
              {t.hero.secondary}
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}

function Stop({ item }: { item: CaseStudy }) {
  const { t } = useLang();
  return (
    <section className="stop" data-chapter style={groundOf(chapterOf(item.id))} aria-labelledby={`stop-${item.id}`}>
      <div className="wrap">
        <div className="stop-copy">
          <p className="tag">
            {item.title}
            <span>{item.tag}</span>
          </p>
          <h2 id={`stop-${item.id}`}>{item.hook}</h2>
          <p className="stop-summary">{item.summary}</p>
          <p className="figure">
            <mark>{item.outcome.value}</mark> {item.outcome.unit}
            <span>{item.outcome.label}</span>
          </p>
          <a className="button" href={caseHref(item.id)} aria-describedby={`stop-${item.id}`}>
            {t.work.view}
          </a>
        </div>
      </div>
    </section>
  );
}

/** One truck, followed through every system I built. */
export function Journey() {
  const { t } = useLang();
  return (
    <div className="journey">
      <TruckStage chapters={STOPS} />
      <Hero />
      <main id="work">
        {t.work.items.map((item) => (
          <Stop key={item.id} item={item} />
        ))}
      </main>
    </div>
  );
}
