/**
 * Privacy Architecture Studio — decision engine (public API).
 *
 * A faithful port of the engine in legacy/index.html. Deterministic, no LLM, no module state: every
 * function takes the answers explicitly. tests/parity.test.ts runs the legacy page code side by side
 * and fails on any difference. Rule ids, question ids, option values, question order and all
 * user-facing copy are byte-identical to legacy. "unknown" is never treated as a permission; the
 * engine never declares compliance; parameter rows are proposed defaults for the team to confirm.
 *
 * Answers
 *   type Answers = Partial<Record<QuestionId, string>>   missing key = unanswered
 *
 * Data
 *   QUESTIONS (legacy Q), PARTS (legacy SECS: [id, name]), STEPS, QN (id -> number), SRC (sources)
 *   RULES (id, t, st, src, if, then, test, keys), DPK, TECH, STL, PRI, GROUPS, CSTL, ACCL, SHORT,
 *   LAYERS, XING (hand-offs), WHO ("who sees what"), PRESETS ([title, description, answers]), CASE,
 *   CAST, CASE_STEPS, RECIPL, RECIPS, CONF, RSEC
 *
 * Questions and flow
 *   isVisible(q, a), visibleQuestions(a), firstOpen(a), isComplete(a), nextQuestion(a, id),
 *   previousQuestion(a, id), currentQuestion(a, qi), questionPosition(a, id) -> {index, total, part, …},
 *   lab(id, value), optLabel(option), presetOf(a), sanitizeAnswers(x)
 *
 * Evaluation
 *   evaluate(a): Result                     fired rules, per-tech status + rules, architecture,
 *                                           provisional flag, layers, candidates, open questions,
 *                                           conflicts (why rendered), proposed params, tally
 *   evalWith(a): TechResults, firedRules(a), archName(a), candidates(a, R), openQuestions(a, R),
 *   params(a, R), layers(R), guide(techId, a), dpOn(a), conflicts(a) (CONF entries, why() lazy)
 *   Result map: holders(a, cast), hubName(a, cast), journey(a, R, cast), crossingTechs(R, k),
 *   mapLead(a, cast); "What changed": snapshot(a), diffSnapshots(prev, now), changeHTML(change)
 *   caseFile(), calcDefaultN(a), laplaceDefaultN(a), dpCalledFor(R), ruleQuestionNumbers(rule)
 *   `cast` = index of the worked example the user opened, or -1 for custom answers.
 *
 * Decision tree (tree namespace and flat exports)
 *   TN nodes, TE edges, TG goal visibility, TREE_VIEWBOX, TREE_TEXT
 *   visibleNodes(a), visibleEdges(a), tVis(a, key), eVis(a, edge)
 *   treePath(a) -> {p, stop?}             result path
 *   livePath(a) -> {p, dash[], wait[], stop?}
 *   treeNote(a), liveNote(a, L?)          -> NotePart[]
 *   tqOf(a, id) / nodeForQuestion(id, a), treeRole(a, qid, L?), pathKeys(p),
 *   showPendingBranches(a), prohibitedOnPath(p)
 *
 * Ledger ("Your plan so far")
 *   ledger(a, lastAnswered) -> {tally {n, ask, ex, conflicts}, conflicts[] (with `fresh`),
 *                               last: {added, otherwise, kept, off, architecture, archChanged, …} | null}
 *   earlierAnswers(a, lastAnswered), addsFor(a, id)
 *
 * Decision record
 *   recordData(a, cast) -> RecordData (sections keyed as legacy), record(a, cast) -> {uc, arch, sections[]}
 *   recordText(data) -> exactly the legacy copied text. Legacy appends "\n\n" + lapText(lp) when the
 *   Laplace slider was moved; copyText(a, cast, lp?) does that.
 *   Like legacy, recordData throws if a visible question is unanswered (the result view needs a
 *   complete answer set).
 *
 * Explainers (pure numbers / structured data; formatters provided)
 *   randomizedResponse(eps, n), explainLdp(sliders), kAnon(k), suppress(table, threshold), SDC_TABLE,
 *   SDC_COLUMNS, budget(total, releases), explainBudget(sliders), dpsgd(eps), explainDpsgd(sliders),
 *   laplace(eps, sensitivity, n), lapNow(lp), lapText(lp), lapCurve(b, D), laplaceInputs(d, n),
 *   laplaceInitial(n), LAPLACE_TICKS, dpCalc(slider, n), calcEps, EPS, VOF, LG, f2, fmt, calcFmt,
 *   barPct, RRW, PTS, XS_DEFAULTS, explainerSliders(), XC (slider defs)
 *
 * Inline bold in notes
 *   Tree and live notes are returned as NotePart[] ({t, b?: true}); `b` marks text legacy wrapped in
 *   <b>. noteHTML(parts) rebuilds the legacy string, noteText(parts) gives plain text. Change lines
 *   ("What changed") carry the bold tail in `b`. Everything else is plain text with no markup.
 */
import type { Answers } from './types';
import { recordData, recordText } from './record';
import { lapText } from './explain';
import type { LaplaceState } from './explain';

export type * from './types';

export { Q as QUESTIONS, Q, SECS as PARTS, SECS, STEPS, QN, SRC, isVisible, visibleQuestions, firstOpen, isComplete, nextQuestion, previousQuestion, currentQuestion, questionPosition, questionById, lab, optLabel, sanitizeAnswers } from './questions';
export { RULES, DPK, dpOn, firedRules, ruleById, ruleQuestionNumbers } from './rules';
export { TECH, STL, PRI, GROUPS, CSTL, ACCL, LAYERS, SHORT, XING, WHO, tname, shown, statusLabel, guide } from './tech';
export type { CrossingId } from './tech';
export { CASE, PRESETS, CAST, CASE_STEPS, RECIPL, RECIPS, presetOf } from './presets';
export type { Cast, Who } from './presets';
export { CONF, conflicts } from './conflicts';
export type { Conflict } from './conflicts';
export { evaluate, evalWith, archName, candidates, openQuestions, params, layers, holders, hubName, journey, crossingTechs, mapLead, snapshot, diffSnapshots, changeHTML, caseFile, calcDefaultN, laplaceDefaultN, dpCalledFor } from './evaluate';
export type { Result, LayerRow, ConflictResult, JourneyStep, Snapshot, Change } from './evaluate';
export * as tree from './tree';
export { TN, TE, TG, TREE_VIEWBOX, TREE_TEXT, tVis, eVis, visibleNodes, visibleEdges, tqOf, nodeForQuestion, treePath, livePath, pathKeys, treeNote, liveNote, noteHTML, noteText, treeRole, showPendingBranches, prohibitedOnPath } from './tree';
export type { TreeNode, TreeEdge, TreePath, LivePath } from './tree';
export { ledger, earlierAnswers, addsFor } from './ledger';
export type { Ledger, LedgerConflict, LastAnswer, EarlierAnswer } from './ledger';
export { RSEC, recordData, recordText, record } from './record';
export type { RecordData, RecordKey } from './record';
export * from './explain';

/** Text placed on the clipboard by "Copy decision record" (legacy click handler 'copy'). */
export function copyText(a: Answers, cast = -1, lp?: LaplaceState): string {
  return recordText(recordData(a,cast))+(lp&&lp.moved?'\n\n'+lapText(lp):'');
}
