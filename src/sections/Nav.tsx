import { useLang } from '../i18n/lang';

export function Nav() {
  const { t, toggle } = useLang();
  return (
    <nav className="nav">
      <a className="nav-name" href="#top">Ridzky<span> Guntur</span></a>
      <div className="nav-pill">
        <a className="nav-link" href="#work">{t.nav.work}</a>
        <a className="nav-link" href="#ai">{t.nav.ai}</a>
        <a className="nav-link nav-wide" href="#about">{t.nav.about}</a>
        <button className="nav-link" onClick={toggle} aria-label={t.nav.otherLabel}>{t.nav.other}</button>
        <a className="nav-cta" href="#contact">{t.nav.contact}</a>
      </div>
    </nav>
  );
}
