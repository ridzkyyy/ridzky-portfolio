import { useLang } from '../i18n/lang';
import { CaseLink } from './CaseLink';
import { Reel } from './Reel';
import { Road } from './Road';
import './video.css';

export function Video() {
  const { t } = useLang();
  return (
    <section className="part video">
      <div className="part-head">
        <h2>{t.video.title}</h2>
        <p>{t.video.text}</p>
      </div>
      <Road />
      <Reel title={t.video.reel} items={t.video.features} />
      <CaseLink className="button" id="video">{t.video.story}</CaseLink>
    </section>
  );
}
