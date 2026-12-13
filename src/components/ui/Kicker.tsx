import type { ReactNode } from 'react';
import styles from './Kicker.module.css';

export interface KickerProps {
  children: ReactNode;
  /** Short mono marker before the text, e.g. a chapter letter "C" or hand-off number "3". */
  marker?: string;
  as?: 'p' | 'span' | 'div';
  className?: string;
}

/** Small sentence-case line that places a headline: chapter, hand-off, part. Never all caps. */
export function Kicker({ children, marker, as: Tag = 'p', className }: KickerProps) {
  return (
    <Tag className={[styles.kicker, className].filter(Boolean).join(' ')}>
      {marker ? (
        <span className={styles.marker} aria-hidden="true">
          {marker}
        </span>
      ) : null}
      <span>{children}</span>
    </Tag>
  );
}
