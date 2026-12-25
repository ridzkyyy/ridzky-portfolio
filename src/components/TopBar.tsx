import { EMAIL } from '../i18n/content';
import { useLang } from '../i18n/lang';

const SECTIONS = ['work', 'projects', 'about', 'contact'] as const;

export function TopBar() {
  const { t, lang, toggle } = useLang();
  return (
    <div className="bar">
      <a className="brand" href="#top">
        Ridzky Guntur
      </a>
      <nav aria-label="Main">
        {SECTIONS.map((id) => (
          <a key={id} href={`#${id}`}>
            {t.nav[id]}
          </a>
        ))}
      </nav>
      <button type="button" className="lang" onClick={toggle} aria-label={t.nav.switchTo}>
        <span data-on={lang === 'en' || undefined}>EN</span>
        <span data-on={lang === 'id' || undefined}>ID</span>
      </button>
      <a className="bar-mail" href={`mailto:${EMAIL}`}>
        {t.nav.cta}
      </a>
    </div>
  );
}
