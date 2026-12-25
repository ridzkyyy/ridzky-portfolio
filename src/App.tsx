import { useEffect } from 'react';
import { About } from './components/About';
import { CasePage } from './components/CasePage';
import { Footer } from './components/Footer';
import { Journey } from './components/Journey';
import { Projects } from './components/Projects';
import { TopBar } from './components/TopBar';
import { useHashRoute } from './routing/useHashRoute';

export default function App() {
  const { hash, caseId } = useHashRoute();

  // A case opens at its top; a section anchor scrolls once the home page has rendered.
  useEffect(() => {
    if (caseId) {
      scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) requestAnimationFrame(() => target.scrollIntoView());
  }, [hash, caseId]);

  return (
    <>
      <TopBar />
      {caseId ? (
        <CasePage id={caseId} />
      ) : (
        <>
          <Journey />
          <Projects />
          <About />
        </>
      )}
      <Footer />
    </>
  );
}
