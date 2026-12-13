/**
 * App: one shell, three views (landing, questions, result) driven by the studio store.
 * The design specimen stays reachable at #specimen.
 */
import { useEffect, useRef, useState } from 'react';
import { AppShell, RuleHighlightProvider } from './components/ui';
import { StudioProvider, useStudio } from './state';
import { Landing } from './screens/landing/Landing';
import { SpecimenPage } from './screens/landing/SpecimenPage';
import { Questionnaire } from './screens/questionnaire/Questionnaire';
import { ResultScreen } from './screens/result/ResultScreen';

function useHash(): string {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return hash;
}

export default function App() {
  const hash = useHash();
  if (hash === '#specimen') return <SpecimenPage />;
  return (
    <StudioProvider>
      <RuleHighlightProvider>
        <Studio />
      </RuleHighlightProvider>
    </StudioProvider>
  );
}

function Studio() {
  const { state, actions } = useStudio();

  // Each view change starts at the top of the page, with focus on the new view's h1 (not on first
  // load). Runs after the view's own effects, so focus a view already placed (a question) is kept.
  const firstView = useRef(true);
  useEffect(() => {
    window.scrollTo({ top: 0 });
    if (firstView.current) {
      firstView.current = false;
      return;
    }
    const f = document.activeElement;
    if (f && f !== document.body && f.isConnected) return;
    document.querySelector<HTMLElement>('#main h1')?.focus({ preventScroll: true });
  }, [state.view]);

  return (
    <AppShell onHome={state.view === 'landing' ? undefined : actions.home}>
      {state.view === 'landing' ? (
        <Landing />
      ) : state.view === 'questions' ? (
        <Questionnaire />
      ) : (
        <ResultScreen
          answers={state.answers}
          cast={state.cast}
          onEdit={actions.edit}
          onRestart={actions.startFresh}
          onLoadPreset={actions.loadPreset}
          lp={state.lp}
          onLaplace={actions.setLaplace}
          before={state.before}
        />
      )}
    </AppShell>
  );
}
