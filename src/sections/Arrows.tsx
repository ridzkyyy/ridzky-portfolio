import { useLang } from '../i18n/lang';

export function Arrows({ onStep }: { onStep: (by: 1 | -1) => void }) {
  const { t } = useLang();
  return (
    <div className="arrows">
      <button onClick={() => onStep(-1)} aria-label={t.page.before}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg></button>
      <button onClick={() => onStep(1)} aria-label={t.page.after}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5" /></svg></button>
    </div>
  );
}
