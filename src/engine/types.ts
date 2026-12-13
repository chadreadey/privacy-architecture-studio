// Shared types for the decision engine. Ported from legacy/index.html; no logic here.

export type QuestionId =
  | 'goal' | 'recip' | 'rel' | 'acc' | 'form' | 'prot' | 'small' | 'multi' | 'subgrp' | 'orgs' | 'pool'
  | 'link' | 'adv' | 'curator' | 'entity' | 'state' | 'extp' | 'ret' | 'basis' | 'notice' | 'reuse' | 'verify';

/** The user's answers: question id -> option value. Missing key = not answered yet. */
export type Answers = Partial<Record<QuestionId, string>>;

/**
 * How the ported rule code reads answers. Values can still be undefined at runtime (unanswered);
 * the type says `string` only so legacy expressions such as `['partner','public'].includes(a.recip)`
 * compile verbatim. Every public function takes `Answers` and narrows internally.
 */
export type AnswerView = Readonly<Record<QuestionId, string>>;

export type PartId = 'A' | 'B' | 'C' | 'D' | 'E';
/** [value, label] */
export type Option = readonly [string, string];

export interface Question {
  id: QuestionId;
  /** Part (chapter) id, see PARTS. */
  s: PartId;
  tag?: 'Legal' | 'Social';
  /** Question text. */
  q: string;
  /** Help text. */
  hp: string;
  /** Options as [value, label]. */
  o: readonly Option[];
  /** Skip logic: the question is shown only when this returns true. */
  when?: (a: AnswerView) => boolean;
  /**
   * Questions `when` reads. Legacy derived this at runtime from `when.toString()` (askHTML `gate`);
   * hard-coded here so it survives minification.
   */
  whenKeys?: readonly QuestionId[];
}

export type TechId =
  | 'gov' | 'law' | 'ext' | 'pseudo' | 'deid' | 'sdc' | 'cdp' | 'ldp' | 'budget' | 'dpsgd'
  | 'psi' | 'mpc' | 'he' | 'zkp' | 'fl' | 'secagg' | 'synth';

/** Technology status. */
export type Status = 'req' | 'rec' | 'cond' | 'alt' | 'ask' | 'excl' | 'notrec' | 'notrel';
/** A rule's effect: a status, or 'note' (guidance that never changes a status). */
export type RuleStatus = Exclude<Status, 'notrel'> | 'note';

export type AccuracyKind = 'none' | 'lossy' | 'indirect';

export interface Tech {
  id: TechId;
  nm: string;
  fam: string;
  acc: readonly [AccuracyKind, string];
  /** What it guarantees. */
  g: string;
  /** What it does not guarantee. */
  ng: string;
}

export interface Rule {
  id: string;
  t: TechId;
  st: RuleStatus;
  src: readonly string[];
  if: string;
  then: string;
  test: (a: AnswerView) => boolean;
  /** Questions the rule reads (legacy computed this from `test.toString()`; hard-coded here). */
  keys: readonly QuestionId[];
}

export interface TechResult {
  st: Status;
  /** Every fired rule for this technology, in RULES order, notes included. */
  rs: Rule[];
}
export type TechResults = Record<TechId, TechResult>;

export type CandidateStatus = 'viable' | 'needs' | 'excl' | 'notneeded';
export interface Candidate {
  nm: string;
  what: string;
  st: CandidateStatus;
  met: string[];
  un: string[];
  /** Technology display names. */
  tech: string[];
  risk: string;
}

export interface OpenQuestion {
  q: string;
  why: string;
  /** Present for questions answered "unknown"; absent for rule-level asks. */
  s?: PartId;
}

/** [area, parameter, proposed default, why] — always a "Proposed default", never a decision. */
export type ParamRow = readonly [string, string, string, string];

/** A run of note text; `b` marks text the legacy page wrapped in <b>. */
export interface NotePart {
  t: string;
  b?: true;
}
