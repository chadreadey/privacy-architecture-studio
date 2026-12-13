/**
 * Motion tokens. Mirrors the --dur-* and --ease-* custom properties in
 * src/styles/tokens.css. Use these in Motion `transition` objects; never
 * write a raw duration or bezier in a component.
 */
import { useReducedMotion, type Transition } from 'motion/react';

export type Bezier = [number, number, number, number];

export const duration = {
  /** Press feedback. */
  instant: 0.12,
  /** Hover, selection, colour changes. */
  fast: 0.18,
  /** Question-to-question transition, callout enter. */
  base: 0.32,
  /** Section reveal on scroll. */
  slow: 0.6,
  /** A diagram path drawing itself. */
  draw: 0.9,
  /** A Stat number ticking to its new value. */
  tick: 0.7,
} as const;

export const ease = {
  /** Default for anything entering or settling. */
  out: [0.22, 1, 0.36, 1] as Bezier,
  /** Things that move from one place to another (diagram highlight travel). */
  inOut: [0.65, 0, 0.35, 1] as Bezier,
  /** Things leaving. Always shorter than the matching enter. */
  exit: [0.4, 0, 1, 1] as Bezier,
} as const;

export const distance = {
  /** Question transitions (horizontal). */
  step: 24,
  /** Section reveal (vertical). */
  reveal: 16,
  /** Callouts and small inserts. */
  nudge: 8,
} as const;

/** Stagger between siblings in a reveal. Keep at or under 0.08. */
export const stagger = 0.06;

export const transitions = {
  reveal: { duration: duration.slow, ease: ease.out } satisfies Transition,
  enter: { duration: duration.base, ease: ease.out } satisfies Transition,
  exit: { duration: duration.fast, ease: ease.exit } satisfies Transition,
  draw: { duration: duration.draw, ease: ease.inOut } satisfies Transition,
  reduced: { duration: 0 } satisfies Transition,
} as const;

/**
 * True when the user asked for reduced motion. Components must then skip
 * transforms, path drawing and number ticking, and show the end state.
 */
export function usePrefersReducedMotion(): boolean {
  return useReducedMotion() ?? false;
}
