/**
 * Status vocabulary. The codes match the engine's technology statuses
 * (docs/handoff.md §3), plus `conflict`, which the UI uses for a pair of
 * answers that contradict each other. Labels are the user-facing words and
 * must not be reworded per screen.
 */
export type TechStatus = 'req' | 'rec' | 'cond' | 'alt' | 'ask' | 'excl' | 'notrec' | 'notrel';
export type Status = TechStatus | 'conflict';

export interface StatusMeta {
  label: string;
  /** One-line meaning, for keys/legends and tooltips. */
  meaning: string;
  /** Colour family. Amber and red are reserved; see docs/design-system.md. */
  tone: 'ink' | 'accent' | 'muted' | 'amber' | 'red';
}

export const STATUS: Record<Status, StatusMeta> = {
  req: { label: 'Required', meaning: 'A rule makes this mandatory for these answers.', tone: 'ink' },
  rec: { label: 'Recommended', meaning: 'A rule recommends this for these answers.', tone: 'accent' },
  cond: { label: 'Conditional', meaning: 'Use it if the stated condition holds.', tone: 'accent' },
  alt: { label: 'Alternative', meaning: 'A workable substitute for a recommended technology.', tone: 'muted' },
  notrec: { label: 'Not recommended', meaning: 'A rule advises against it here.', tone: 'muted' },
  notrel: { label: 'Not relevant', meaning: 'No rule fired for it.', tone: 'muted' },
  ask: { label: 'Needs an answer', meaning: 'An unknown answer blocks this decision.', tone: 'amber' },
  excl: { label: 'Excluded', meaning: 'A rule rules it out for these answers.', tone: 'red' },
  conflict: { label: 'Conflict', meaning: 'Two answers cannot both hold.', tone: 'red' },
};

/** Engine priority, highest first (handoff §3). Useful for sorting lists. */
export const STATUS_ORDER: TechStatus[] = ['excl', 'ask', 'req', 'rec', 'cond', 'alt', 'notrec', 'notrel'];
