// Result screen: the data's journey as a scrolled story. Everything here is computed from the
// engine for the given answers; no text states a conclusion that a rule did not produce.
import { useEffect, useMemo, useRef, useState, type JSX } from 'react';
import { DecisionTree } from '../tree/DecisionTree';
import {
  CAST,
  CSTL,
  GROUPS,
  PRESETS,
  PRI,
  Q,
  QN,
  RULES,
  SECS,
  SRC,
  STL,
  TECH,
  caseFile,
  copyText,
  diffSnapshots,
  dpCalledFor,
  evaluate,
  hubName,
  holders as holdersOf,
  isVisible,
  journey,
  lab,
  laplaceDefaultN,
  laplaceInitial,
  lapText,
  mapLead,
  presetOf,
  record,
  ruleQuestionNumbers,
  snapshot,
  tname,
  treeNote,
  type Answers,
  type Candidate,
  type CandidateStatus,
  type Change,
  type LaplaceState,
  type ParamRow,
  type QuestionId,
  type Rule,
  type Snapshot,
  type Who,
} from '../../engine';
import {
  Button,
  Callout,
  DataTable,
  Headline,
  Kicker,
  PageFrame,
  Prose,
  Provenance,
  RuleId,
  Section,
  Stat,
  StatusTag,
  StickyLayout,
  type Column,
} from '../../components/ui';
import type { Status as UiStatus } from '../../design/status';
import { JourneyGraphic, JourneyStepper } from './Journey';
import { LaplaceExplainer } from './Explainers';
import { TechCollapsed, TechEntry } from './TechEntry';
import { handoffs as buildHandoffs, questionForOpen, ruleText, type Handoff, type HandoffKey } from './model';
import styles from './ResultScreen.module.css';

export interface ResultScreenProps {
  answers: Answers;
  cast: number;
  onEdit: (questionId: QuestionId) => void;
  onRestart: () => void;
  onLoadPreset: (i: number) => void;
}


const safe = <T,>(f: () => T): T | null => {
  try {
    return f();
  } catch {
    return null;
  }
};

const CAND_STATUS: Record<CandidateStatus, UiStatus> = { viable: 'cond', needs: 'ask', excl: 'excl', notneeded: 'notrel' };

export function ResultScreen({ answers, cast, onEdit, onRestart, onLoadPreset }: ResultScreenProps): JSX.Element {
  const R = useMemo(() => evaluate(answers), [answers]);
  const lead = useMemo(() => safe(() => mapLead(answers, cast)), [answers, cast]);
  const J = useMemo(() => journey(answers, R.tech, cast), [answers, R, cast]);
  const recipient: Who = lead?.recipient ?? ['Recipient'];
  // Mid-sentence in a headline: "reach the public", not "reach The public".
  const recipientName = recipient[0].charAt(0).toLowerCase() + recipient[0].slice(1);
  const H = useMemo(() => buildHandoffs(answers, R, J.steps, recipientName), [answers, R, J, recipientName]);
  const holders = holdersOf(answers, cast);
  const hub = hubName(answers, cast);
  const orig = cast >= 0 ? PRESETS[cast]?.[2] : undefined;
  const vendor = cast >= 0 && orig && answers.extp === orig.extp && CAST[cast]?.v ? CAST[cast].v! : 'Vendor';

  /* Laplace slider state. Lives here because the copied record includes it once moved. Reset when
     a different worked example (or custom run) is opened, as legacy did on preset load. */
  const [lp, setLp] = useState<LaplaceState>(() => laplaceInitial(laplaceDefaultN(answers)));
  const [lpCast, setLpCast] = useState(cast);
  if (lpCast !== cast) {
    setLpCast(cast);
    setLp(laplaceInitial(laplaceDefaultN(answers)));
  }

  /* "What changed": diff against the previous answers while the same example stays open. */
  const prev = useRef<{ a: Answers; cast: number; s: Snapshot | null } | null>(null);
  const [changes, setChanges] = useState<Change[] | null>(null);
  useEffect(() => {
    const s = safe(() => snapshot(answers));
    const p = prev.current;
    if (p && p.a !== answers) {
      setChanges(p.cast === cast && p.s && s ? diffSnapshots(p.s, s) : null);
    }
    prev.current = { a: answers, cast, s };
  }, [answers, cast]);

  const [active, setActive] = useState<HandoffKey>(H[0]?.key ?? 'prep');
  const goTo = (k: HandoffKey) => {
    setActive(k);
    document.getElementById(`handoff-${k}`)?.scrollIntoView({ block: 'start' });
  };

  const firstQuestion = Q.find((q) => isVisible(q, answers))?.id ?? 'goal';

  return (
    <div className={styles.screen}>
      <Verdict R={R} answers={answers} cast={cast} lead={lead} changes={changes} onEdit={onEdit} copy={<CopyButton answers={answers} cast={cast} lp={lp} variant="primary" />} onEditAll={() => onEdit(firstQuestion)} onRestart={onRestart} />

      <PageFrame>
        <StickyLayout
          asideWidth="wide"
          asideLabel="The data’s journey"
          className={styles.journeyLayout}
          aside={<JourneyGraphic R={R} handoffs={H} holders={holders} hub={hub} recipient={recipient} vendor={vendor} active={active} onSelect={goTo} />}
        >
          <JourneyStepper handoffs={H} active={active} onSelect={goTo} />
          <Section labelledBy="journey-h" spacing="lg" divider>
            <Kicker>Follow the data</Kicker>
            <Headline level={2} id="journey-h">
              {H.filter((h) => h.n !== null).length} hand-offs, each with its own protections
            </Headline>
            <Prose muted>
              <p>
                Each section below is one place the data changes hands. It names the protections the rulebook puts there, with the rule behind each one. Technologies a rule recommends show their explainer; the rest are folded away with their reason.
              </p>
            </Prose>
          </Section>
          {H.map((h) => (
            <HandoffSection key={h.key} h={h} R={R} answers={answers} lp={lp} setLp={setLp} onEnter={() => setActive(h.key)} />
          ))}
        </StickyLayout>
      </PageFrame>

      <PageFrame>
        <Section labelledBy="tree-h" spacing="lg" divider>
          <Kicker>Decision path</Kicker>
          <Headline level={2} id="tree-h">
            The five-question decision tree, with your path lit
          </Headline>
          <DecisionTree answers={answers} mode="result" />
          <p className={styles.treeNote}>
            {treeNote(answers).map((p, i) => (p.b ? <b key={i}>{p.t}</b> : <span key={i}>{p.t}</span>))}
          </p>
        </Section>

        {R.candidates ? <Candidates C={R.candidates} /> : null}
        <Params P={R.params} />

        <DecisionRecord
          answers={answers}
          cast={cast}
          lp={lp}
          onEdit={onEdit}
          onEditAll={() => onEdit(firstQuestion)}
          onRestart={onRestart}
          onLoadPreset={onLoadPreset}
        />

        <Reference R={R} answers={answers} cast={cast} />
      </PageFrame>
    </div>
  );
}

/* ---------------- Verdict ---------------- */

function Verdict({
  R,
  answers,
  cast,
  lead,
  changes,
  onEdit,
  copy,
  onEditAll,
  onRestart,
}: {
  R: ReturnType<typeof evaluate>;
  answers: Answers;
  cast: number;
  lead: ReturnType<typeof mapLead> | null;
  changes: Change[] | null;
  onEdit: (q: QuestionId) => void;
  copy: JSX.Element;
  onEditAll: () => void;
  onRestart: () => void;
}) {
  const ex = cast >= 0;
  const caseKicker = ex ? (cast === 0 ? 'Worked example (fictional): the paper’s case study' : 'Worked example (fictional)') : 'Your project';
  const nC = R.conflicts.length;
  return (
    <PageFrame>
      <Section labelledBy="verdict-h" spacing="lg" className={styles.verdict}>
        <div className={styles.verdictHead}>
          <div className={styles.kickRow}>
            <Kicker as="div">Recommended architecture</Kicker>
            {R.provisional ? (
              <StatusTag status="conflict">
                Provisional: {nC} conflict{nC > 1 ? 's' : ''} between answers to resolve
              </StatusTag>
            ) : null}
          </div>
          <Headline level={1} size="display" id="verdict-h" focusable>
            {R.architecture}
          </Headline>
        </div>
        {lead ? (
          <div className={styles.lead}>
            <p className={styles.caseKicker}>{caseKicker}</p>
            <Prose size="lede">
              <p>{lead.lead}</p>
            </Prose>
            {lead.why ? (
              <Prose muted>
                <p>{lead.why}</p>
              </Prose>
            ) : null}
            {lead.edited ? (
              <Prose muted size="small">
                <p>
                  <b>You have changed the example’s answers</b>, so the map shows your version.
                </p>
              </Prose>
            ) : null}
          </div>
        ) : null}

        <div className={styles.actions}>
          {copy}
          <Button variant="secondary" onClick={onEditAll}>
            Change answers
          </Button>
          <Button variant="quiet" onClick={onRestart}>
            {ex ? 'Start your own' : 'Start over'}
          </Button>
        </div>

        <div className={styles.stats}>
          <Stat value={R.openQuestions.length} label="Open questions" note="Nothing is assumed until they are answered" tone={R.openQuestions.length ? 'amber' : 'ink'} />
          {nC ? <Stat value={nC} label={`Conflict${nC > 1 ? 's' : ''} between answers`} note="Resolve before relying on this" tone="red" /> : null}
          <Stat value={R.tally.n} label="Rules that apply" note={`Of ${RULES.length} in the rulebook`} />
          <Stat value={TECH.filter((t) => ['req', 'rec', 'cond', 'alt', 'ask'].includes(R.tech[t.id].st)).length} label="Technologies in the plan" note={`Of ${TECH.length} assessed`} />
        </div>

        {nC ? (
          <div className={styles.callouts} aria-label="Conflicts between answers" role="group">
            <p className={styles.groupHead}>
              {nC} conflict{nC > 1 ? 's' : ''} between your answers
            </p>
            {R.conflicts.map((c) => (
              <Callout
                key={c.id}
                variant="conflict"
                rules={[c.id]}
                title={c.t}
                actions={c.rv.map((k, i) => (
                  <Button key={k} variant={i === 0 ? 'secondary' : 'quiet'} onClick={() => onEdit(k as QuestionId)}>
                    Revisit Q{QN[k as QuestionId]}
                  </Button>
                ))}
              >
                <p>{c.why}</p>
                <p>{c.keep}</p>
              </Callout>
            ))}
          </div>
        ) : null}

        {R.openQuestions.length ? (
          <div className={styles.callouts} role="group" aria-label="Open questions">
            <p className={styles.groupHead}>
              {R.openQuestions.length} open question{R.openQuestions.length > 1 ? 's' : ''}. Nothing is assumed until they are answered:
            </p>
            {R.openQuestions.map((o) => {
              const qid = questionForOpen(o, answers);
              const rid = o.s ? undefined : o.why.split(',')[0];
              return (
                <Callout
                  key={o.q + o.why}
                  variant="open"
                  rules={rid ? [rid] : []}
                  title={o.q}
                  actions={
                    qid ? (
                      <Button variant="secondary" onClick={() => onEdit(qid)}>
                        Answer Q{QN[qid]}
                      </Button>
                    ) : undefined
                  }
                >
                  <p>{o.why}</p>
                </Callout>
              );
            })}
          </div>
        ) : (
          <Prose muted size="small">
            <p>
              <b>No open questions.</b> Every decisive answer is confirmed.
            </p>
          </Prose>
        )}

        {changes ? (
          <div className={styles.changes} aria-live="polite">
            <p className={styles.groupHead}>What changed after your last edit</p>
            <ul>
              {(changes.length ? changes : null)?.map((c, i) => (
                <li key={i}>
                  {c.text}
                  {'b' in c ? <b>{c.b}</b> : null}
                </li>
              )) ?? <li>No recommendation moved.</li>}
            </ul>
          </div>
        ) : null}
      </Section>
    </PageFrame>
  );
}

/* ---------------- Hand-off sections ---------------- */

function HandoffSection({
  h,
  R,
  answers,
  lp,
  setLp,
  onEnter,
}: {
  h: Handoff;
  R: ReturnType<typeof evaluate>;
  answers: Answers;
  lp: LaplaceState;
  setLp: (lp: LaplaceState) => void;
  onEnter: () => void;
}) {
  const hid = `handoff-${h.key}-h`;
  return (
    <Section id={`handoff-${h.key}`} labelledBy={hid} onEnter={onEnter} divider className={styles.handoff}>
      <Kicker marker={h.n ? String(h.n) : h.key === 'vend' ? 'V' : 'G'}>{h.n ? `${h.stage}: ${h.title}` : h.title}</Kicker>
      <Headline level={2} id={hid}>
        {h.headline}
      </Headline>
      {h.caption ? (
        h.captionIds.length ? (
          <Provenance rules={h.captionIds} textOf={ruleText}>
            <Prose>
              <p>{h.caption}</p>
            </Prose>
          </Provenance>
        ) : (
          <Prose muted>
            <p>{h.caption}</p>
          </Prose>
        )
      ) : null}
      {h.key === 'rel' ? <LaplaceExplainer lp={lp} onChange={setLp} called={dpCalledFor(R.tech)} /> : null}
      {h.active.length ? (
        <div className={styles.techs}>
          {h.active.map((id) => (
            <TechEntry key={id} id={id} R={R} answers={answers} level={3} extraNote={id === 'cdp' ? 'The privacy level slider at the top of this section shows the noise for any epsilon.' : undefined} />
          ))}
        </div>
      ) : (
        <Prose muted size="small">
          <p>No technology is in the plan at this hand-off.</p>
        </Prose>
      )}
      {h.inactive.length ? (
        <div className={styles.inactive}>
          <p className={styles.groupHead}>Also assessed here, not in the plan</p>
          {h.inactive
            .slice()
            .sort((x, y) => PRI[R.tech[y].st] - PRI[R.tech[x].st])
            .map((id) => (
              <TechCollapsed key={id} id={id} R={R} answers={answers} />
            ))}
        </div>
      ) : null}
    </Section>
  );
}

/* ---------------- Candidates and parameters ---------------- */

const List = ({ items, empty }: { items: string[]; empty: string }) =>
  items.length ? (
    <ul className={styles.cellList}>
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  ) : (
    <span className={styles.muted}>{empty}</span>
  );

const CAND_COLUMNS: Column<Candidate>[] = [
  {
    key: 'nm',
    header: 'Architecture',
    rowHeader: true,
    width: '22%',
    cell: (c) => (
      <span className={styles.candName}>
        <b>{c.nm}</b>
        <span>{c.what}</span>
      </span>
    ),
  },
  { key: 'st', header: 'Status', cell: (c) => <StatusTag status={CAND_STATUS[c.st]}>{CSTL[c.st]}</StatusTag> },
  { key: 'met', header: 'Conditions met', cell: (c) => <List items={c.met} empty="None yet" /> },
  { key: 'un', header: 'Still needed or ruled out by', cell: (c) => <List items={c.un} empty="Nothing blocking" /> },
  { key: 'tech', header: 'Technologies', cell: (c) => c.tech.join(', ') || 'none' },
  { key: 'risk', header: 'Residual risk', cell: (c) => c.risk },
];

function Candidates({ C }: { C: Candidate[] }) {
  return (
    <Section labelledBy="cand-h" divider>
      <Kicker>Options compared</Kicker>
      <Headline level={2} id="cand-h">
        Every architecture that could fit, and what rules each in or out
      </Headline>
      <Prose muted size="small">
        <p>Every architecture that could apply, side by side. Excluded means a known constraint rules it out; needs information means an unknown answer blocks it.</p>
      </Prose>
      <DataTable caption="Candidate architectures" captionHidden columns={CAND_COLUMNS} rows={C} rowKey={(c) => c.nm} />
    </Section>
  );
}

const PARAM_COLUMNS: Column<ParamRow>[] = [
  { key: 'area', header: 'Area', rowHeader: true, cell: (p) => p[0] },
  { key: 'param', header: 'Parameter', cell: (p) => p[1] },
  { key: 'def', header: 'Proposed default', cell: (p) => p[2] },
  { key: 'why', header: 'Why', cell: (p) => p[3] },
];

function Params({ P }: { P: ParamRow[] }) {
  return (
    <Section labelledBy="params-h" divider>
      <Kicker>Proposed parameters</Kicker>
      <Headline level={2} id="params-h">
        Starting values such as epsilon and k, for the team to confirm
      </Headline>
      <Callout variant="note" label="Proposed default" title="Starting values for the technologies recommended by your answers.">
        <p>They follow fixed rules, but they are proposals for the accountable people to confirm, not decisions.</p>
      </Callout>
      {P.length ? (
        <DataTable caption="Proposed default parameters" captionHidden columns={PARAM_COLUMNS} rows={P} rowKey={(p) => p[0] + p[1]} />
      ) : (
        <Prose>
          <p>No technology with tunable parameters is recommended for these answers.</p>
        </Prose>
      )}
    </Section>
  );
}

/* ---------------- Decision record ---------------- */

function CopyButton({ answers, cast, lp, variant }: { answers: Answers; cast: number; lp: LaplaceState; variant: 'primary' | 'secondary' }) {
  const [msg, setMsg] = useState('');
  const copy = async () => {
    let text: string;
    try {
      text = copyText(answers, cast, lp);
    } catch {
      setMsg('The record needs every question answered first.');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setMsg('Copied to clipboard');
    } catch {
      setMsg('Copy blocked; open the Decision record below and select the text');
    }
  };
  return (
    <span className={styles.copy}>
      <Button variant={variant} onClick={copy}>
        Copy decision record
      </Button>
      <span className={styles.copyMsg} role="status" aria-live="polite">
        {msg}
      </span>
    </span>
  );
}

function DecisionRecord({
  answers,
  cast,
  lp,
  onEdit,
  onEditAll,
  onRestart,
  onLoadPreset,
}: {
  answers: Answers;
  cast: number;
  lp: LaplaceState;
  onEdit: (q: QuestionId) => void;
  onEditAll: () => void;
  onRestart: () => void;
  onLoadPreset: (i: number) => void;
}) {
  const rec = useMemo(() => safe(() => record(answers, cast)), [answers, cast]);
  const current = presetOf(answers);
  return (
    <Section labelledBy="record-h" spacing="lg" divider>
      <Kicker>Decision record</Kicker>
      <Headline level={2} id="record-h">
        A record to paste into a review ticket or report
      </Headline>
      <div className={styles.actions}>
        <CopyButton answers={answers} cast={cast} lp={lp} variant="secondary" />
        <Button variant="secondary" onClick={onEditAll}>
          Change answers
        </Button>
        <Button variant="quiet" onClick={onRestart}>
          {cast >= 0 ? 'Start your own' : 'Start over'}
        </Button>
      </div>
      {rec ? (
        <article className={styles.record} aria-labelledby="record-arch">
          <p className={styles.recKicker}>Privacy architecture decision record. Draft for expert review, produced by the written rulebook; no AI made or worded it.</p>
          <h3 id="record-arch" className={styles.recArch}>
            {rec.arch}
          </h3>
          <p className={styles.muted}>{rec.uc}</p>
          {rec.sections.map((s) => (
            <div key={s.key} className={styles.recSec}>
              <h4>{s.title}</h4>
              <ul>
                {s.items.length ? (
                  s.items.map((x, i) =>
                    s.key === 'layers' ? (
                      <li key={i}>
                        <b>{x.slice(0, x.indexOf(':') + 1)}</b>
                        {x.slice(x.indexOf(':') + 1)}
                      </li>
                    ) : (
                      <li key={i}>{x}</li>
                    ),
                  )
                ) : (
                  <li>None</li>
                )}
              </ul>
            </div>
          ))}
          {lp.moved ? (
            <div className={styles.recSec}>
              <h4>Privacy level chosen with the slider</h4>
              <ul>
                <li>{lapText(lp).replace(/^Privacy level chosen with the slider: /, '')}</li>
              </ul>
            </div>
          ) : null}
          <p className={styles.muted}>Reviewers: privacy officer, security architect, legal counsel, domain specialist.</p>
        </article>
      ) : (
        <Prose muted>
          <p>The record appears once every question is answered.</p>
        </Prose>
      )}

      <details className={styles.fold}>
        <summary>Your answers. Change any answer; the result updates.</summary>
        <div className={styles.answers}>
          {SECS.map(([s, nm]) => {
            const qs = Q.filter((q) => q.s === s && isVisible(q, answers));
            if (!qs.length) return null;
            return (
              <div key={s}>
                <h3 className={styles.ansHead}>{nm}</h3>
                <ul role="list" className={styles.ansList}>
                  {qs.map((q) => {
                    const v = answers[q.id];
                    return (
                      <li key={q.id}>
                        <span>
                          <span className={styles.qnum}>Q{QN[q.id]}</span> {q.q}
                          <br />
                          <b className={v === 'unknown' ? styles.unknown : undefined}>{v === undefined ? 'Not answered' : v === 'unknown' ? 'Unknown' : lab(q.id, v)}</b>
                        </span>
                        <Button variant="quiet" onClick={() => onEdit(q.id)} aria-label={`Change answer to question ${QN[q.id]}`}>
                          Change
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </details>

      <div className={styles.examples}>
        <p className={styles.groupHead}>Other worked examples (fictional)</p>
        <ul role="list" className={styles.exList}>
          {PRESETS.map((p, i) =>
            i === current ? null : (
              <li key={p[0]}>
                <button type="button" className={styles.exBtn} onClick={() => onLoadPreset(i)}>
                  <b>{p[0]}</b>
                  <span>{p[1]}</span>
                </button>
              </li>
            ),
          )}
        </ul>
      </div>
    </Section>
  );
}

/* ---------------- Reference ---------------- */

const RULE_COLUMNS = (fired: Set<string>): Column<Rule>[] => [
  { key: 'id', header: 'Rule', kind: 'mono', rowHeader: true, cell: (r) => <RuleId id={r.id} fired={fired.has(r.id)} text={ruleText(r.id)} /> },
  { key: 't', header: 'Technology', cell: (r) => tname(r.t) },
  { key: 'if', header: 'If', cell: (r) => r.if },
  { key: 'then', header: 'Then', cell: (r) => r.then },
  { key: 'st', header: 'Status', cell: (r) => (r.st === 'note' ? 'Note' : STL[r.st]) },
  { key: 'q', header: 'Questions', kind: 'mono', cell: (r) => ruleQuestionNumbers(r) },
  {
    key: 'src',
    header: 'Source',
    cell: (r) =>
      r.src.map((s, i) => (
        <span key={s}>
          {i ? ', ' : ''}
          {SRC[s]?.[1] ? (
            <a href={SRC[s][1]} title={SRC[s][0]}>
              {s}
            </a>
          ) : (
            <span title={SRC[s]?.[0]}>{s}</span>
          )}
        </span>
      )),
  },
];

function Reference({ R, answers, cast }: { R: ReturnType<typeof evaluate>; answers: Answers; cast: number }) {
  const fired = useMemo(() => new Set(R.firedIds), [R]);
  const cols = useMemo(() => RULE_COLUMNS(fired), [fired]);
  return (
    <Section labelledBy="ref-h" spacing="lg" divider>
      <Kicker>Reference</Kicker>
      <Headline level={2} id="ref-h">
        Every technology, and the whole rulebook
      </Headline>
      <details className={styles.fold}>
        <summary>Every technology, and why. All 17 protections with the rules that set them, guarantees and accuracy cost.</summary>
        <div className={styles.refTech}>
          {GROUPS.map(([g, sts]) => {
            const ts = TECH.filter((t) => sts.includes(R.tech[t.id].st)).sort((x, y) => PRI[R.tech[y.id].st] - PRI[R.tech[x.id].st]);
            if (!ts.length) return null;
            return (
              <div key={g}>
                <p className={styles.groupHead}>
                  {g} ({ts.length})
                </p>
                {ts.map((t) => (
                  <TechCollapsed key={t.id} id={t.id} R={R} answers={answers} />
                ))}
              </div>
            );
          })}
        </div>
      </details>
      <details className={styles.fold}>
        <summary>Rulebook ({RULES.length} rules). The full rule table, with the rules that fire for you highlighted.</summary>
        <Prose muted size="small">
          <p>The whole decision logic, written by the team. Highlighted rules fire for your answers. "Note" adds guidance without changing a status.</p>
        </Prose>
        <DataTable caption={`Rulebook, ${RULES.length} rules`} captionHidden columns={cols} rows={RULES} rowKey={(r) => r.id} isHighlighted={(r) => fired.has(r.id)} />
      </details>
      <details className={styles.fold}>
        <summary>Sources</summary>
        <ul className={styles.sources}>
          {Object.entries(SRC).map(([k, v]) => (
            <li key={k}>
              <span className={styles.qnum}>{k}</span> {v[1] ? <a href={v[1]}>{v[0]}</a> : v[0]}
            </li>
          ))}
        </ul>
      </details>
      {cast === 0 ? <CaseFile /> : null}
    </Section>
  );
}

const WALK_COLUMNS: Column<ReturnType<typeof caseFile>['walk'][number]>[] = [
  { key: 'n', header: '#', kind: 'num', cell: (w) => w.n },
  { key: 'q', header: 'Question', cell: (w) => w.q },
  { key: 'a', header: 'Answer', cell: (w) => <b>{w.answer}</b> },
  {
    key: 'r',
    header: 'Rules it feeds',
    cell: (w) =>
      w.rules.length ? (
        <span className={styles.ruleRun}>
          {w.rules.map((id) => (
            <RuleId key={id} id={id} text={ruleText(id)} />
          ))}
        </span>
      ) : (
        <span className={styles.muted}>none on this answer alone</span>
      ),
  },
];

function CaseFile() {
  const cf = useMemo(() => caseFile(), []);
  return (
    <details className={styles.fold}>
      <summary>Open the case file: cohort, fields, all 22 answers and proposed parameters</summary>
      <Prose>
        <p>
          <b>Cohort:</b> adults 18 and over, discharged in 2025 with heart failure, type 2 diabetes or hypertension, on at least one maintenance medication. After matching, 9,300 are insurer members with 12 months of claims (5,800 from Hospital A, 3,500 from Hospital B); 6,240 are adherent (proportion of days covered at least 0.8) and 3,060 are not.
        </p>
        <p>
          <b>Outputs:</b> two planned releases to the partner: readmission rates by adherence group and age group, then mean 12-month cost. The smallest reported groups are about 100 patients (ages 18 to 34), after the team widened an 18 to 24 band that the tool flagged (G7).
        </p>
        <p>
          <b>Fields used:</b> record number, name and date of birth (matching only, then replaced by tokens); age, sex, 3-digit ZIP; index admission and discharge dates; diagnosis group; fills and days of supply; 30-day readmission flag; 12-month allowed amount from the insurer.
        </p>
      </Prose>
      <DataTable caption="All 22 answers and the rules they feed" columns={WALK_COLUMNS} rows={cf.walk} rowKey={(w) => w.n} />
      <Callout variant="note" label="Proposed default" title="Proposed design parameters for this case">
        <p>A starting point for the team to accept or change. The tool never chooses these values; the privacy officer signs off.</p>
      </Callout>
      <DataTable caption="Proposed design parameters for this case" captionHidden columns={PARAM_COLUMNS} rows={cf.params} rowKey={(p) => p[0] + p[1]} />
    </details>
  );
}
