/**
 * App: one shell, three views (landing, questions, result) driven by the studio store.
 * The design specimen stays reachable at #specimen.
 */
import { useEffect, useState } from 'react';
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

  // Each view change starts at the top of the page.
  useEffect(() => {
    window.scrollTo({ top: 0 });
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
        />
      )}
    </AppShell>
  );
}
