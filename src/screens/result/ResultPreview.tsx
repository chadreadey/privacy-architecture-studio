// Development-only preview of ResultScreen for each worked example plus the professor's conflict
// case. Served by Vite at /src/screens/result/preview.html; not linked from the app.
import { useState } from 'react';
import { PRESETS, type Answers, type LaplaceState, type QuestionId } from '../../engine';
import { AppShell, RuleHighlightProvider } from '../../components/ui';
import { ResultScreen } from './ResultScreen';

/** Professor's conflict case (T1, T2), completed from the public dashboard example. */
export const CONFLICT_CASE: Answers = { ...PRESETS[1][2], goal: 'stats', curator: 'no', acc: 'high', small: 'small', recip: 'public', orgs: 'one' };

const OPTIONS: { label: string; answers: Answers; cast: number }[] = [
  ...PRESETS.map((p, i) => ({ label: p[0], answers: { ...p[2] }, cast: i })),
  { label: 'Conflict case (custom)', answers: CONFLICT_CASE, cast: -1 },
];

export function ResultPreview() {
  const initial = Number(new URLSearchParams(location.search).get('p') ?? 0);
  const [i, setI] = useState(Number.isInteger(initial) && OPTIONS[initial] ? initial : 0);
  const [answers, setAnswers] = useState<Answers>(OPTIONS[i].answers);
  const [cast, setCast] = useState(OPTIONS[i].cast);
  const [log, setLog] = useState('');
  const [lp, setLp] = useState<LaplaceState | null>(null);
  const load = (k: number) => {
    setI(k);
    setLp(null);
    setAnswers({ ...OPTIONS[k].answers });
    setCast(OPTIONS[k].cast);
    window.scrollTo({ top: 0 });
  };
  return (
    <RuleHighlightProvider>
      <AppShell
        mastheadSlot={
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13 }}>
            Preview
            <select value={i} onChange={(e) => load(Number(e.target.value))}>
              {OPTIONS.map((o, k) => (
                <option key={o.label} value={k}>
                  {o.label}
                </option>
              ))}
            </select>
            <span aria-live="polite">{log}</span>
          </label>
        }
      >
        <ResultScreen
          answers={answers}
          cast={cast}
          onEdit={(q: QuestionId) => setLog(`onEdit(${q})`)}
          onRestart={() => setLog('onRestart()')}
          lp={lp}
          onLaplace={setLp}
          onLoadPreset={(k) => {
            setLog(`onLoadPreset(${k})`);
            load(k);
          }}
        />
      </AppShell>
    </RuleHighlightProvider>
  );
}
