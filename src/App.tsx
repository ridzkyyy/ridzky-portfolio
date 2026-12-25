import { useEffect, useLayoutEffect, useRef } from 'react';
import { guestFromHash } from './demos/guest';
import { useLang } from './i18n/lang';
import { leftAt, refocus, useHashRoute } from './routing/useHashRoute';
import { Case } from './sections/Case';
import { Contact } from './sections/Contact';
import { Erp } from './sections/Erp';
import { Hub } from './sections/Hub';
import { Models } from './sections/Models';
import { Nav } from './sections/Nav';
import { Opening } from './sections/Opening';
import { Own } from './sections/Own';
import { Story } from './sections/Story';
import { Video } from './sections/Video';

export default function App() {
  const { t } = useLang(), { hash, caseId } = useHashRoute(), guest = guestFromHash(hash);
  const story = t.cases.find((c) => c.id === caseId);
  const id = story?.id, shown = useRef(id);
  const home = useRef(!id); if (!id) home.current = true;

  // On the first visit the browser finds the place itself, except for a section named in the address.
  const first = useRef(true);
  useLayoutEffect(() => {
    const start = first.current, from = shown.current, y = leftAt(); first.current = false; shown.current = id;
    if (!start && y !== undefined) {
      if (from !== id) { scrollTo({ top: y, behavior: 'instant' }); if (!id) refocus(); }
      return;
    }
    if (id || guest) {
      if (!start) scrollTo({ top: 0, behavior: 'instant' });
      document.querySelector<HTMLElement>('.case h1')?.focus({ preventScroll: true });
      return;
    }
    const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
    if (target) requestAnimationFrame(() => target.scrollIntoView({ behavior: from ? 'instant' : 'auto' }));
  }, [hash, id, guest]);
  useEffect(() => {
    document.title = story ? `${story.title} | Ridzky Guntur` : t.title;
    document.querySelector('meta[name=description]')?.setAttribute('content', story?.summary ?? t.description);
  }, [t, story]);

  return (
    <>
      <Nav />
      <main>
        {home.current && (
          <div hidden={!!id}>
            <Opening guest={guest} />
            <Erp />
            <Video />
            <Models />
            <Hub />
            <Own />
            <Story />
          </div>
        )}
        {id && <Case key={id} id={id} />}
        <Contact />
      </main>
    </>
  );
}
