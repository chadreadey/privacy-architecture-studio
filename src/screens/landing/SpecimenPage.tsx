/**
 * DESIGN SPECIMEN, reachable at #specimen. Moved verbatim from the old src/App.tsx. Renders every primitive in src/components/ui
 * with realistic copy so the direction can be judged. Screen builders replace
 * this file; nothing here is wired to src/engine. Sample graphics live in
 * src/design/specimen/.
 */
import { useEffect, useRef, useState } from 'react';
import {
  AppShell,
  Button,
  Callout,
  ChoiceGroup,
  DataTable,
  Headline,
  Kicker,
  PageFrame,
  Prose,
  Provenance,
  RuleHighlightProvider,
  RuleId,
  RuleIds,
  Section,
  Slider,
  Stat,
  StatusTag,
  StepTransition,
  Stepper,
  StickyLayout,
  type ChoiceOption,
  type Column,
} from '../../components/ui';
import { STATUS, type Status, type TechStatus } from '../../design/status';
import { JourneySketch } from '../../design/specimen/JourneySketch';
import { TreeSketch, type Curator } from '../../design/specimen/TreeSketch';
import s from '../../design/specimen/Specimen.module.css';

/* ---- Sample data (rule text from the rulebook (src/engine/rules.ts); X1, S1, C1, L1 follow the corrected wording) ---- */

const RULE_TEXT: Record<string, string> = {
  X1: 'Match with a PSI protocol so non-matching patients stay hidden. Keyed-hash linkage works only if both sides use one shared key held by a party everyone trusts, and that party can then test guesses against it.',
  P1: 'Replace identifiers with keyed tokens before data leaves its holder.',
  P2: 'Analysis copies carry study tokens, not names or record numbers.',
  D2: 'Generalize quasi-identifiers and check k-anonymity before analysts see rows.',
  G1: 'Minimization, access control, audit logging and retention limits apply to every use.',
  K1: "Compute jointly on secret shares. Needed when the analysis joins one organization's values to another's patients, or when too few parties take part to hide one party's contribution; depends on the adversary model.",
  F2: 'Federated analytics: each site computes its own aggregates, combined centrally or with MPC.',
  F5: "Federated analytics alone cannot join one organization's values to another's patients; the join needs PSI plus MPC.",
  K3: 'Choose honest-but-curious or malicious security before choosing a protocol: could a partner cheat the protocol?',
  S1: 'Without DP, suppress small true counts, with complementary suppression. With DP noise, apply a pre-declared minimum to the noisy counts instead, because a suppression decision based on true counts leaks information about them that DP does not cover. Log every release.',
  C4: 'DP is advisable if the partner could combine results with outside data; decide with the privacy officer.',
  B1: 'Set a total epsilon, split it across planned releases, and record each release.',
  C1: 'Central DP with a curator who sees raw records is not available. Local DP needs no further trust. If a secure computation or secure aggregation is authorized, noise can be added inside it instead, at better accuracy.',
  G2: 'Nothing moves until authorization, a waiver, a limited data set agreement or a de-identification route is established.',
  L1: 'Each person randomizes their own answer before it is sent. The alternative, noise added inside a secure computation, needs an authorized protocol.',
  L2: 'Local noise costs far more accuracy than central DP for no added protection here.',
  C8: 'Central or local DP depends on this answer.',
  LW6: 'A limited data set keeps dates, city, state and ZIP, so it is still PHI: it may go only to a recipient bound by a data use agreement, never to the public.',
};
const textOf = (id: string) => RULE_TEXT[id];

interface RuleRow {
  id: string;
  tech: string;
  status: TechStatus | 'note';
  fired: boolean;
}

const RULE_ROWS: RuleRow[] = [
  { id: 'X1', tech: 'Private set intersection', status: 'rec', fired: true },
  { id: 'D2', tech: 'De-identification', status: 'rec', fired: true },
  { id: 'K1', tech: 'Secure computation', status: 'cond', fired: true },
  { id: 'K3', tech: 'Secure computation', status: 'ask', fired: true },
  { id: 'C1', tech: 'Differential privacy (central)', status: 'excl', fired: false },
  { id: 'C4', tech: 'Differential privacy (central)', status: 'cond', fired: true },
  { id: 'LW6', tech: 'Legal pathway review', status: 'note', fired: false },
];

const RULE_COLUMNS: Column<RuleRow>[] = [
  { key: 'id', header: 'Rule', kind: 'mono', width: '5rem', rowHeader: true, cell: (r) => <RuleId id={r.id} fired={r.fired} text={textOf(r.id)} /> },
  { key: 'tech', header: 'Technology', cell: (r) => r.tech, width: '12rem' },
  {
    key: 'status',
    header: 'Sets status',
    width: '10rem',
    cell: (r) => (r.status === 'note' ? <span className={s.noteWord}>Guidance only</span> : <StatusTag status={r.status} />),
  },
  { key: 'text', header: 'Rule text', cell: (r) => textOf(r.id) },
];

const STATUS_ROWS: { status: Status; use: string }[] = [
  { status: 'req', use: 'Mandatory control. Ink plate: the heaviest mark on the page.' },
  { status: 'rec', use: 'The tool’s recommendation. The only filled accent mark.' },
  { status: 'cond', use: 'Recommended if a stated condition holds. Accent tint.' },
  { status: 'alt', use: 'A substitute. Dashed outline, muted.' },
  { status: 'notrec', use: 'Advised against. Outlined, muted.' },
  { status: 'notrel', use: 'No rule fired. Text only; never shown on the map.' },
  { status: 'ask', use: 'Blocked by an Unknown answer. Amber only.' },
  { status: 'excl', use: 'Ruled out. Red outline only.' },
  { status: 'conflict', use: 'Two answers contradict. Red plate; reserved for conflicts.' },
];

const STATUS_COLUMNS: Column<(typeof STATUS_ROWS)[number]>[] = [
  { key: 'tag', header: 'Status', label: 'Status', width: '11rem', rowHeader: true, cell: (r) => <StatusTag status={r.status} /> },
  { key: 'meaning', header: 'Meaning', cell: (r) => STATUS[r.status].meaning },
  { key: 'use', header: 'How it is drawn', cell: (r) => r.use },
];

type Acc = 'high' | 'moderate' | 'explore';

const CURATOR_OPTIONS: ChoiceOption<'yes' | 'no' | 'unknown'>[] = [
  { value: 'yes', label: 'Yes', hint: 'A trusted curator, such as an honest broker or the hospital’s analytics team.' },
  { value: 'no', label: 'No', hint: 'No one may see raw records, not even inside the hospital.' },
  { value: 'unknown', label: 'Unknown', tone: 'unknown' },
];

const ACC_OPTIONS: ChoiceOption<Acc>[] = [
  { value: 'high', label: 'High: decisions hinge on small differences' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'explore', label: 'Exploratory' },
];

/* ---- Page ---- */

export function SpecimenPage() {
  return (
    <RuleHighlightProvider>
      <AppShell mastheadSlot={<span className={s.mastNote}>Design specimen</span>}>
        <Opening />
        <Questionnaire />
        <ResultStory />
        <Reference />
        <SystemSheet />
      </AppShell>
    </RuleHighlightProvider>
  );
}

function Opening() {
  const [drawn, setDrawn] = useState(0);
  useEffect(() => {
    const t = window.setTimeout(() => setDrawn(4), 250);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <PageFrame className={s.opening}>
      <div className={s.openingText}>
        <Kicker>A rule-based guide for health-data projects</Kicker>
        <Headline level={1} size="display">
          Where patient data goes, and what protects it at each hand-off
        </Headline>
        <Prose size="lede">
          <p>
            Answer 22 multiple-choice questions about your project. A fixed rulebook of 67 rules names the privacy
            technologies each hand-off needs, and shows the rule behind every one.
          </p>
        </Prose>
        <div className={s.actions}>
          <Button size="lg">Start the questions</Button>
          <Button size="lg" variant="secondary">
            Open the hospital case
          </Button>
        </div>
        <p className={s.small}>No AI model makes or words any recommendation. Answers stay in this browser.</p>
      </div>
      <div className={s.openingGraphic}>
        <JourneySketch active={drawn} orientation="column" />
      </div>
    </PageFrame>
  );
}

function Questionnaire() {
  const [step, setStep] = useState<0 | 1>(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [curator, setCurator] = useState<Curator>('yes');
  const [acc, setAcc] = useState<Acc | undefined>('high');
  const headRef = useRef<HTMLDivElement>(null);

  const go = (to: 0 | 1) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
    window.requestAnimationFrame(() => headRef.current?.querySelector<HTMLElement>('h2')?.focus());
  };

  const conflict = curator === 'no' && acc === 'high';
  const added =
    curator === 'yes' ? ['C4', 'L2'] : curator === 'no' ? ['C1', 'L1'] : curator === 'unknown' ? ['C8'] : [];

  return (
    <PageFrame className={s.chapter}>
      <StickyLayout
        asideLabel="Decision tree"
        aside={
          <div className={s.panel}>
            <p className={s.panelHead}>Decision tree</p>
            <TreeSketch curator={curator} />
            <div className={s.added}>
              <p className={s.panelHead}>What your last answer added</p>
              {added.length ? <RuleIds ids={added} textOf={textOf} /> : <p className={s.small}>Nothing yet.</p>}
              {conflict ? (
                <Callout
                  variant="conflict"
                  rules={['T1']}
                  animateIn
                  title="Nobody may see raw records, yet results must be highly precise"
                >
                  <p>
                    With no curator the tool recommends local DP. At ε = 1 a yes/no rate from 1,000 people is accurate only
                    to about ±6.7 points.
                  </p>
                </Callout>
              ) : null}
              {curator === 'unknown' ? (
                <Callout variant="open" animateIn rules={['C8']} title="Unknown whether a curator may see the raw records">
                  <p>Central or local DP depends on this answer.</p>
                </Callout>
              ) : null}
            </div>
          </div>
        }
      >
        <Stepper
          currentId="C"
          onSelect={() => {}}
          chapters={[
            { id: 'A', marker: 'A', label: 'Purpose and output', answered: 4, total: 4 },
            { id: 'B', marker: 'B', label: 'The data', answered: 5, total: 5, open: 1 },
            { id: 'C', marker: 'C', label: 'Parties and trust', answered: 3, total: 5, open: curator === 'unknown' ? 1 : 0, conflicts: conflict ? 1 : 0 },
            { id: 'D', marker: 'D', label: 'Legal setting and vendors', answered: 0, total: 4 },
            { id: 'E', marker: 'E', label: 'Legal basis and social', answered: 0, total: 4 },
            { id: 'R', marker: 'R', label: 'Review' },
          ]}
        />
        <div ref={headRef} className={s.question}>
          <StepTransition stepKey={String(step)} direction={dir}>
            {step === 0 ? (
              <div className={s.qBody}>
                <Kicker marker="C">Parties and trust, question 14 of 22</Kicker>
                <Headline level={2} id="q-curator" focusable>
                  Is there a curator allowed to see the raw records?
                </Headline>
                <Prose muted>
                  <p>
                    A curator is a person or team trusted to see identifiable rows and run the analysis. If there is none,
                    noise has to be added before anyone collects the data.
                  </p>
                </Prose>
                <ChoiceGroup labelledBy="q-curator" options={CURATOR_OPTIONS} value={curator} onChange={setCurator} globalShortcuts />
              </div>
            ) : (
              <div className={s.qBody}>
                <Kicker marker="A">Purpose and output, question 4 of 22</Kicker>
                <Headline level={2} id="q-acc" focusable>
                  How precise must the results be?
                </Headline>
                <Prose muted>
                  <p>Noise that is harmless for a county-wide rate can swamp a difference between two small clinics.</p>
                </Prose>
                <ChoiceGroup labelledBy="q-acc" options={ACC_OPTIONS} value={acc} onChange={setAcc} globalShortcuts />
              </div>
            )}
          </StepTransition>
        </div>
        <div className={s.nav}>
          <Button variant="quiet" disabled={step === 0} onClick={() => go(0)}>
            Previous question
          </Button>
          <Button shortcut="Enter" disabled={step === 1} onClick={() => go(1)}>
            Next question
          </Button>
        </div>
      </StickyLayout>
    </PageFrame>
  );
}

function ResultStory() {
  const [stage, setStage] = useState(1);
  const [eps, setEps] = useState(1);
  const [n, setN] = useState(100);
  const sd = Math.SQRT2 / eps;
  const pp = (100 * Math.SQRT2) / (eps * n);

  return (
    <PageFrame className={s.chapter}>
      <Section spacing="lg" labelledBy="verdict" className={s.verdict}>
        <Kicker>Recommended architecture</Kicker>
        <Headline level={2} size="h1" id="verdict">
          Federated or secure computation, protected at release
        </Headline>
        <Prose size="lede">
          <p>
            Two hospitals and an insurer compute jointly without pooling records. Results reach the biotech partner only as
            aggregates, with cells whose noisy count is small withheld.
          </p>
        </Prose>
        <div className={s.stats}>
          <Stat value={3} label="Open questions" note="Unknown answers block these" tone="amber" />
          <Stat value={4} label="Hand-offs of data" note="Each with its own protections" />
          <Stat value={67} label="Rules checked" note="Every one deterministic" />
          <Stat value={17} label="Technologies assessed" note="One status each" />
        </div>
        <div className={s.callouts}>
          <Callout
            variant="open"
            rules={['K3']}
            title="Could a partner cheat the protocol?"
            actions={<Button variant="secondary">Answer question 13</Button>}
          >
            <p>{RULE_TEXT.K3}</p>
          </Callout>
          <Callout
            variant="conflict"
            rules={['T1']}
            title="Nobody may see raw records, yet results must be highly precise"
            actions={
              <>
                <Button variant="secondary">Change question 14</Button>
                <Button variant="quiet">Change question 4</Button>
              </>
            }
          >
            <p>
              Sample conflict, not part of the hospital case. With no trusted curator the tool recommends local DP. At ε = 1
              a yes/no rate from 1,000 people is accurate only to about ±6.7 points, and from 100,000 people to about ±0.7.
            </p>
            <p>The tool keeps question 14: who may see the data is a hard constraint, precision is a requirement.</p>
          </Callout>
        </div>
      </Section>

      <StickyLayout
        asideWidth="wide"
        asideLabel="The data’s journey"
        aside={
          <div className={s.panel}>
            <p className={s.panelHead}>The data’s journey</p>
            <JourneySketch active={stage} orientation="column" />
          </div>
        }
      >
        <Section onEnter={() => setStage(1)} labelledBy="h-1" divider>
          <Kicker marker="1">Matching</Kicker>
          <Headline level={3} size="h2" id="h-1">
            Each hospital finds its patients in the insurer’s files, and neither learns about anyone else
          </Headline>
          <Provenance rules={['X1', 'P1']} textOf={textOf}>
            <Prose>
              <p>
                Names, dates of birth and member IDs are matched inside a PSI protocol. Study tokens are assigned by each
                holder and are never used to match. {RULE_TEXT.X1}
              </p>
            </Prose>
          </Provenance>
          <TechLine items={[['Private set intersection', 'rec'], ['Pseudonymization (keyed tokens)', 'rec']]} />
        </Section>

        <Section onEnter={() => setStage(2)} labelledBy="h-2" divider>
          <Kicker marker="2">Local preparation</Kicker>
          <Headline level={3} size="h2" id="h-2">
            Rows are coarsened inside each hospital before an analyst sees them
          </Headline>
          <Provenance rules={['D2', 'P2']} textOf={textOf}>
            <Prose>
              <p>{RULE_TEXT.D2} Ages fall into bands, ZIP codes keep three digits, and every row carries a study token.</p>
            </Prose>
          </Provenance>
          <Provenance rules={['G1']} textOf={textOf}>
            <Prose>
              <p>{RULE_TEXT.G1}</p>
            </Prose>
          </Provenance>
          <TechLine items={[['De-identification and k-anonymity', 'rec'], ['Governance baseline', 'req']]} />
        </Section>

        <Section onEnter={() => setStage(3)} labelledBy="h-3" divider>
          <Kicker marker="3">Joint computation</Kicker>
          <Headline level={3} size="h2" id="h-3">
            Three parties compute on secret shares, because no one may hold the pooled records
          </Headline>
          <Provenance rules={['K1', 'F5']} textOf={textOf}>
            <Prose>
              <p>
                The data is split by patient across the hospitals and by column with the insurer. {RULE_TEXT.F5}
              </p>
            </Prose>
          </Provenance>
          <TechLine items={[['Secure multi-party computation', 'cond'], ['Federated learning and analytics', 'cond'], ['Homomorphic encryption', 'notrec']]} />
        </Section>

        <Section onEnter={() => setStage(4)} labelledBy="h-4" divider>
          <Kicker marker="4">Release</Kicker>
          <Headline level={3} size="h2" id="h-4">
            Noise goes in before results are opened; cells with small noisy counts are withheld
          </Headline>
          <Provenance rules={['C4', 'B1', 'S1']} textOf={textOf}>
            <Prose>
              <p>
                {RULE_TEXT.C4} The noise is set by epsilon. Smaller epsilon means stronger privacy and wider error. Move the
                slider to see what that costs on a rate.
              </p>
            </Prose>
          </Provenance>
          <div className={s.explainer}>
            <Slider
              label="Privacy loss per release"
              symbol="ε ="
              value={eps}
              onChange={setEps}
              min={0.1}
              max={10}
              scale="log"
              format={(v) => v.toFixed(2)}
              ends={['More private', 'More precise']}
              hint="Log scale from 0.1 to 10. Proposed default: ε = 1.0 in total, 0.5 for each of two releases."
            />
            <Slider
              label="Smallest group reported"
              value={n}
              onChange={setN}
              min={20}
              max={2000}
              step={10}
              format={(v) => `${v.toLocaleString('en-US')} patients`}
            />
            <div className={s.explainerStats}>
              <Stat value={sd} format={(v) => v.toFixed(1)} unit="patients" label="Noise on a count" note="Standard deviation √2/ε" tone="accent" />
              <Stat value={pp} format={(v) => v.toFixed(1)} unit="points" label="Noise on a rate" note="100·√2/(ε·n), Dwork and Roth 2014, §3.3" tone="accent" />
            </div>
          </div>
          <Callout variant="note" label="Proposed default" title="Total ε = 1.0, split 0.5 × 2 releases; Laplace mechanism, δ = 0">
            <p>The team and privacy officer confirm every parameter. The tool proposes; it does not decide.</p>
          </Callout>
          <TechLine items={[['Differential privacy (central)', 'cond'], ['Cell suppression', 'rec'], ['Privacy budget and composition', 'rec']]} />
        </Section>
      </StickyLayout>
    </PageFrame>
  );
}

function TechLine({ items }: { items: [string, TechStatus][] }) {
  return (
    <ul role="list" className={s.techLine}>
      {items.map(([name, st]) => (
        <li key={name}>
          <span>{name}</span>
          <StatusTag status={st} />
        </li>
      ))}
    </ul>
  );
}

function Reference() {
  return (
    <PageFrame className={s.chapter}>
      <Section labelledBy="ref" spacing="lg" divider>
        <Kicker>Reference</Kicker>
        <Headline level={2} id="ref">
          How to read a status
        </Headline>
        <DataTable caption="Status key" captionHidden columns={STATUS_COLUMNS} rows={STATUS_ROWS} rowKey={(r) => r.status} />
      </Section>
      <Section labelledBy="rules">
        <Headline level={3} id="rules">
          Rules behind this result
        </Headline>
        <Prose muted size="small">
          <p>Highlighted rows fire for the current answers. Hover a rule ID anywhere on the page to find it everywhere else.</p>
        </Prose>
        <DataTable
          caption="Rulebook excerpt"
          captionHidden
          columns={RULE_COLUMNS}
          rows={RULE_ROWS}
          rowKey={(r) => r.id}
          isHighlighted={(r) => r.fired}
        />
      </Section>
    </PageFrame>
  );
}

const SWATCHES: [string, string, string][] = [
  ['Paper', '--paper', '#f4f2ec  ground'],
  ['Ink', '--ink', '#1a1f2b  14.7:1'],
  ['Ink 2', '--ink-2', '#4f5563  6.7:1'],
  ['Cobalt', '--accent', '#2340c4  7.2:1'],
  ['Amber', '--amber-mark', '#b87400 / text #875200  5.8:1'],
  ['Red', '--red', '#b42318  5.9:1'],
];

function SystemSheet() {
  return (
    <PageFrame className={s.chapter}>
      <Section labelledBy="sys" divider>
        <Kicker>Design system</Kicker>
        <Headline level={2} id="sys">
          Literata, Plex Sans and JetBrains Mono on paper, with one cobalt accent
        </Headline>
        <ul role="list" className={s.swatches}>
          {SWATCHES.map(([name, v, note]) => (
            <li key={v}>
              <span className={s.chip} style={{ background: `var(${v})` }} />
              <span className={s.swName}>{name}</span>
              <code className={s.swNote}>{note}</code>
            </li>
          ))}
        </ul>
        <div className={s.typeScale}>
          <p className={s.tsDisplay}>Display 104</p>
          <p className={s.tsH2}>Headline two, 30 to 44</p>
          <p className={s.tsLede}>Lede in Literata for the standfirst, 20 to 24</p>
          <p className={s.tsBody}>Body in IBM Plex Sans at 17 on 1.62, kept under 64 characters a line for long reading.</p>
          <p className={s.tsMono}>
            <RuleId id="C4" /> <RuleId id="LW6" /> ε = 1.00, k = 5, cell ≥ 11
          </p>
        </div>
      </Section>
    </PageFrame>
  );
}
