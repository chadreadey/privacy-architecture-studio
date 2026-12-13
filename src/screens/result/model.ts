// Derived view-model for the result screen. Pure functions over engine output: no rule logic lives
// here, only grouping and the plain-language headlines written around engine data.
import {
  CONF,
  Q,
  RULES,
  XING,
  isVisible,
  ruleById,
  shown,
  type Answers,
  type CrossingId,
  type JourneyStep,
  type OpenQuestion,
  type QuestionId,
  type Result,
  type TechId,
} from '../../engine';

/** Tooltip / accessible text for a rule or conflict ID, verbatim from the rulebook. */
export function ruleText(id: string): string | undefined {
  const r = ruleById(id);
  if (r) return `${r.if}. ${r.then}`;
  const c = CONF.find((x) => x.id === id);
  return c ? c.t : undefined;
}

/** Non-note rule IDs behind a technology's status. */
export const statusRuleIds = (R: Result, id: TechId): string[] =>
  R.tech[id].rs.filter((r) => r.st !== 'note').map((r) => r.id);

/** The question an open question points at, so "Answer" can jump to it. */
export function questionForOpen(oq: OpenQuestion, a: Answers): QuestionId | undefined {
  const byText = Q.find((q) => q.q === oq.q);
  if (byText) return byText.id;
  // Rule-level ask: why is "<rule id>, <tech name>".
  const rid = oq.why.split(',')[0];
  const rule = RULES.find((r) => r.id === rid);
  if (!rule) return undefined;
  const vis = rule.keys.filter((k) => {
    const q = Q.find((x) => x.id === k);
    return q ? isVisible(q, a) : false;
  });
  return vis.find((k) => a[k] === 'unknown') ?? vis[0];
}

export type HandoffKey = CrossingId;

export interface Handoff {
  key: HandoffKey;
  /** Step number on the journey (1-based) or null for vendor and governance. */
  n: number | null;
  /** Short stage name for the graphic and stepper. */
  stage: string;
  /** Engine step title (journey()). */
  title: string;
  /** Written headline: what happens to the data here. */
  headline: string;
  /** Engine caption and its rule IDs. */
  caption: string;
  captionIds: string[];
  /** Technologies in the plan at this hand-off (shown statuses), in XING order. */
  active: TechId[];
  /** Technologies assessed here but not in the plan (excluded, not recommended, not relevant). */
  inactive: TechId[];
}

const STAGE: Record<HandoffKey, string> = {
  match: 'Matching',
  prep: 'Local preparation',
  comp: 'Joint computation',
  rel: 'Release',
  vend: 'Vendor',
  gov: 'Governance',
};

/** Stage label for the computation step depends on the shape of the project. */
function compStage(a: Answers): string {
  if (a.orgs === 'multi' && a.pool === 'prohibited') return 'Joint computation';
  if (a.curator === 'no') return 'Collection';
  return 'Analysis';
}

function headline(k: HandoffKey, a: Answers, R: Result, recipient: string): string {
  const on = (id: TechId) => shown(R.tech[id].st);
  switch (k) {
    case 'match':
      return on('psi')
        ? 'Each holder finds the patients it shares with the others, and only the overlap is revealed'
        : 'Records are matched across holders';
    case 'prep':
      if (a.curator === 'no') return 'Each person’s answer is randomized on their own device before it is sent';
      if (on('deid')) return 'Rows are tokenized and coarsened inside each holder before anything leaves';
      if (on('pseudo')) return 'Names and record numbers are replaced by keyed tokens before anything leaves';
      return 'Data leaves its holder without extra preparation';
    case 'comp':
      if (a.orgs === 'multi' && a.pool === 'prohibited')
        return a.goal === 'model'
          ? 'Each site trains locally, and only protected model updates leave'
          : 'The holders compute together without pooling their records';
      if (a.curator === 'no') return 'Only randomized answers reach the collector';
      if (a.orgs === 'one') return 'The work runs inside one organization';
      return 'Records come together in one environment under agreement';
    case 'rel':
      return ['cdp', 'sdc', 'dpsgd', 'synth'].some((id) => on(id as TechId))
        ? `Results are protected before they reach ${recipient}`
        : `Results go to ${recipient} under governance controls`;
    case 'vend':
      return R.tech.ext.st === 'excl'
        ? 'The outside service may not receive patient-level data'
        : 'An outside service receives only what its agreement allows';
    case 'gov':
      return 'Governance and legal review apply at every hand-off';
  }
}

/**
 * The hand-off sections, in journey order, then vendor (when a third party is involved) and
 * governance. Technologies of a crossing the journey skips are folded into the next section's
 * "also assessed" list so every technology still appears somewhere in the story.
 */
export function handoffs(a: Answers, R: Result, steps: JourneyStep[], recipient: string): Handoff[] {
  const out: Handoff[] = [];
  let carry: TechId[] = [];
  for (const k of ['match', 'prep', 'comp', 'rel'] as const) {
    const ids = XING[k];
    const step = steps.find((s) => s.key === k);
    if (!step) {
      carry = carry.concat(ids);
      continue;
    }
    const all = [...carry, ...ids];
    carry = [];
    out.push({
      key: k,
      n: step.n,
      stage: k === 'comp' ? compStage(a) : STAGE[k],
      title: step.title,
      headline: headline(k, a, R, recipient),
      caption: step.text,
      captionIds: step.ids,
      active: all.filter((id) => shown(R.tech[id].st)),
      inactive: all.filter((id) => !shown(R.tech[id].st)),
    });
  }
  const vendIds = XING.vend;
  if (a.extp !== 'none' || vendIds.some((id) => R.tech[id].st !== 'notrel')) {
    out.push(extra('vend', a, R, recipient));
  }
  out.push(extra('gov', a, R, recipient));
  return out;
}

function extra(k: 'vend' | 'gov', a: Answers, R: Result, recipient: string): Handoff {
  const ids = XING[k];
  const on = ids.filter((id) => shown(R.tech[id].st) || R.tech[id].st === 'excl');
  return {
    key: k,
    n: null,
    stage: STAGE[k],
    title: k === 'vend' ? 'Third-party service' : 'On every hand-off',
    headline: headline(k, a, R, recipient),
    caption: '',
    captionIds: on.flatMap((id) => statusRuleIds(R, id)),
    active: ids.filter((id) => shown(R.tech[id].st)),
    inactive: ids.filter((id) => !shown(R.tech[id].st)),
  };
}
