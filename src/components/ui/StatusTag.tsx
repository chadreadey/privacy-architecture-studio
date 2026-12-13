import type { ReactNode } from 'react';
import { STATUS, type Status } from '../../design/status';
import styles from './StatusTag.module.css';

export interface StatusTagProps {
  status: Status;
  /** Override the label. Rarely needed; labels come from design/status.ts. */
  children?: ReactNode;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Status label with a shape glyph, so status never relies on colour alone.
 * Shapes: Required ■, Recommended ●, Conditional ◐, Alternative ◌, Not recommended ⊖,
 * Not relevant ·, Needs an answer ◇?, Excluded ⊘, Conflict ✕.
 */
export function StatusTag({ status, children, size = 'sm', className }: StatusTagProps) {
  return (
    <span className={[styles.tag, styles[status], styles[size], className].filter(Boolean).join(' ')}>
      <StatusGlyph status={status} />
      <span>{children ?? STATUS[status].label}</span>
    </span>
  );
}

export function StatusGlyph({ status, className }: { status: Status; className?: string }) {
  return (
    <svg className={[styles.glyph, className].filter(Boolean).join(' ')} viewBox="0 0 12 12" aria-hidden="true">
      {GLYPHS[status]}
    </svg>
  );
}

const GLYPHS: Record<Status, ReactNode> = {
  req: <rect x="1.5" y="1.5" width="9" height="9" fill="currentColor" />,
  rec: <circle cx="6" cy="6" r="4.75" fill="currentColor" />,
  cond: (
    <>
      <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 1.75a4.25 4.25 0 0 1 0 8.5z" fill="currentColor" />
    </>
  ),
  alt: <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 1.6" />,
  notrec: (
    <>
      <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.5 6h5" stroke="currentColor" strokeWidth="1.5" />
    </>
  ),
  notrel: <circle cx="6" cy="6" r="1.75" fill="currentColor" />,
  ask: (
    <>
      <path d="M6 .9 11.1 6 6 11.1.9 6z" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="6" cy="6" r="1.4" fill="currentColor" />
    </>
  ),
  excl: (
    <>
      <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3 9 9 3" stroke="currentColor" strokeWidth="1.5" />
    </>
  ),
  conflict: <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />,
};
