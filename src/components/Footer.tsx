import { EMAIL, GITHUB, LINKEDIN } from '../i18n/content';
import { useLang } from '../i18n/lang';
import { CLOSE } from '../stage/chapters';
import { groundOf } from '../stage/ground';

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="end" id="contact" style={groundOf(CLOSE)}>
      <div className="wrap">
        <h2>{t.contact.title}</h2>
        <p>{t.contact.text}</p>
        <a className="mail" href={`mailto:${EMAIL}`}>
          {EMAIL}
        </a>
        <div className="end-line">
          <span>{t.footer.copy}</span>
          <a href={GITHUB} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
          <a href={LINKEDIN} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
          <a href="https://instagram.com/ridzkygn" target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
        </div>
      </div>
    </footer>
  );
}
