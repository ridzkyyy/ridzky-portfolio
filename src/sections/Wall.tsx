import { useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { useLang } from '../i18n/lang';
import { carry, morph } from '../lib';
import { TALL, WORK, workIds, type Group, type WorkId } from '../work';
import { CaseLink } from './CaseLink';
import { Picture } from './Picture';
import { Viewer } from './Viewer';

const groups: ('all' | Group)[] = ['all', 'road', 'site', 'ai', 'daily', 'engine'];
const FIRST = 10;
const count = (g: 'all' | Group) => (g === 'all' ? workIds.length : workIds.filter((id) => WORK[id].group === g).length);

export function Wall({ slot, onFocus }: { slot: RefObject<HTMLDivElement | null>; onFocus: () => void }) {
  const { t } = useLang();
  const [group, setGroup] = useState<'all' | Group>('all');
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<WorkId | null>(null);
  /** Tiles only carry a name while they are being sorted, so other transitions do not lift all of them. */
  const [sorting, setSorting] = useState(false);
  const shown = workIds.filter((id) => group === 'all' || WORK[id].group === group), n = shown.length;

  const large = (i: number) => n === 4 || (n !== 6 && i % 8 < 2);
  const tall = shown.filter((id) => TALL.has(WORK[id].phone ?? WORK[id].picture));
  if (tall.length % 2) tall.pop();

  const sort = (g: 'all' | Group) => {
    if (g === group) return;
    flushSync(() => setSorting(true));
    void morph(() => setGroup(g)).then(() => setSorting(false));
  };
  const tile = (id: WorkId) => document.querySelector<HTMLElement>(`[data-work="${id}"] .tile-shot`);

  return (
    <div className={`wall${all || group !== 'all' ? ' all' : ''}`} onFocus={onFocus}>
      <header className="wall-side" data-tile>
        <div>
          <h2>{t.wall.title}</h2>
          <p>{t.wall.text}</p>
        </div>
        <div className="chips" role="group" aria-label={t.wall.kinds}>
          {groups.map((g) => <button key={g} aria-pressed={g === group} onClick={() => sort(g)}>{t.wall.filters[g]}<i>{count(g)}</i></button>)}
        </div>
      </header>
      <div className="wall-slot" ref={slot} />
      {shown.map((id, i) => {
        const w = WORK[id], text = t.work[id], up = tall.includes(id);
        const inner = (
          <>
            <span className="tile-shot"><Picture name={w.picture} alt="" sizes={`(max-width: 700px) 92vw, (max-width: 1100px) 46vw, ${large(i) ? 47 : 31}vw`} phoneSizes={up ? '45vw' : undefined} phone={w.phone} /></span>
            <span className="tile-text"><b>{text.name}</b><span>{text.kind}</span></span>
          </>
        );
        const props = {
          className: `tile${large(i) ? ' large' : ''}${up ? ' tall' : ''}${n % 2 && !i ? ' lead' : ''}${i < FIRST ? '' : ' later'}`,
          'data-tile': true, 'data-work': id, style: { viewTransitionName: sorting ? `tile-${id}` : undefined },
        };
        return w.story
          ? <CaseLink key={id} {...props} id={w.story} pictureSelector=".tile-shot">{inner}</CaseLink>
          : <button key={id} {...props} onClick={() => void carry(tile(id), () => setOpen(id))}>{inner}</button>;
      })}
      <button className="button wall-more" onClick={() => setAll(true)}>{t.wall.more(n - FIRST)}</button>
      {open && (
        <Viewer
          shots={[WORK[open].picture, ...(WORK[open].more ?? [])].map((picture) => ({ picture, name: t.shots[picture] ?? t.work[open].name, what: '' }))}
          about={{ ...t.work[open], href: WORK[open].href }}
          onClose={() => void carry(null, () => setOpen(null), () => tile(open))}
        />
      )}
    </div>
  );
}
