import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n/lang';
import { EMAIL, LINKS } from '../i18n/shared';
import type { Thing } from '../i18n/types';
import { calm, carry, near } from '../lib';
import { WORK, type WorkId } from '../work';
import { Choice } from './Choice';
import type { Lit } from './listbox';
import { Picture } from './Picture';
import { Viewer } from './Viewer';
import './contact.css';

const EXAMPLES: Record<Thing, { id: WorkId; picture?: string }> = { farm: { id: 'harvest' }, kitchen: { id: 'rekap' }, fleet: { id: 'fleet' }, office: { id: 'erp' }, mine: { id: 'control' }, shop: { id: 'rekap', picture: 'rekap-inventory' }, event: { id: 'wedding' } };
const things = Object.keys(EXAMPLES) as Thing[];

export function Contact() {
  const { t } = useLang(), c = t.contact, pairs = c.wants.length;
  const box = useRef<HTMLElement>(null), shot = useRef<HTMLButtonElement>(null);
  const [thing, setThing] = useState(0), [want, setWant] = useState(0), [own, setOwn] = useState(false), [open, setOpen] = useState(false), [copied, setCopied] = useState(false), [look, setLook] = useState<Lit>(null);
  const seen = look ?? thing;

  useEffect(() => {
    if (own || calm()) return;
    let timer = 0;
    const off = near(box.current!, (on) => { clearInterval(timer); if (on) timer = window.setInterval(() => { setThing((v) => (v + 1) % pairs); setWant((v) => (v + 1) % pairs); }, 3200); });
    return () => { off(); clearInterval(timer); };
  }, [own, pairs]);
  useEffect(() => { if (!copied) return; const timer = setTimeout(() => setCopied(false), 2400); return () => clearTimeout(timer); }, [copied]);

  const examples = things.map((k) => { const { id, picture = WORK[id].picture } = EXAMPLES[k]; return { picture, name: t.work[id].name, what: t.work[id].what }; });
  const mail = `mailto:${EMAIL}?subject=${encodeURIComponent(c.subject)}&body=${encodeURIComponent(c.body(c.things[things[thing]], c.wants[want]).replace(/\n/g, '\r\n'))}`;
  return (
    <section className="part contact" id="contact" ref={box}>
      <h2>{c.title}</h2>
      <div className="contact-line" onPointerDown={() => setOwn(true)} onFocus={() => setOwn(true)}>
        <Choice label={c.have} list={things.map((k) => c.things[k])} at={thing} onPick={setThing} onLight={setLook} />
        <Choice label={c.want} list={c.wants} at={want} end={c.end} onPick={setWant} />
      </div>
      <div className="contact-in">
        <div className="contact-ways">
          <a className="button" href={mail}>{c.send}</a>
          <button className="contact-copy" onClick={() => void navigator.clipboard.writeText(EMAIL).then(() => setCopied(true), () => {})}><b>{EMAIL}</b><span role="status">{copied ? c.copied : c.copy}</span></button>
          <p>{c.or} {LINKS.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>)}</p>
        </div>
        <div className="contact-example">
          <button className="reel-shot" ref={shot} aria-label={`${t.wall.large}: ${examples[seen].name}`} onClick={() => { setOwn(true); void carry(shot.current, () => setOpen(true)); }}>
            {examples.map((e, i) => <span key={e.picture} className={i === seen ? 'on' : ''}><Picture name={e.picture} alt="" sizes="(max-width: 900px) 92vw, 46vw" /></span>)}
          </button>
          <p><span>{c.example}</span><b key={seen}>{examples[seen].name}</b></p>
        </div>
      </div>
      <footer className="foot"><p>{t.footer.copy}</p><p>{t.footer.credits}</p></footer>
      {open && <Viewer shots={[examples[seen]]} onClose={() => void carry(null, () => setOpen(false), () => shot.current)} />}
    </section>
  );
}
