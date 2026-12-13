import type { ReactNode } from 'react';
import styles from './StickyLayout.module.css';

export interface StickyLayoutProps {
  /** The scrolling article column. */
  children: ReactNode;
  /** The graphic that stays in view beside the article on wide screens. */
  aside: ReactNode;
  /** Accessible name for the aside landmark, e.g. "Decision tree". */
  asideLabel: string;
  /** Where the graphic goes when the layout stacks (< 1024px). Default `after`. */
  mobileAside?: 'before' | 'after';
  /** `wide` gives the graphic more room (result map). Default `standard`. */
  asideWidth?: 'standard' | 'wide';
  className?: string;
}

/**
 * Article column with a reserved provenance rail on the left and a sticky
 * graphic on the right. Stacks below 1024px.
 */
export function StickyLayout({
  children,
  aside,
  asideLabel,
  mobileAside = 'after',
  asideWidth = 'standard',
  className,
}: StickyLayoutProps) {
  return (
    <div
      className={[styles.layout, styles[asideWidth], mobileAside === 'before' ? styles.asideFirst : '', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={styles.article} data-rail="">
        {children}
      </div>
      <aside className={styles.aside} aria-label={asideLabel}>
        <div className={styles.sticky}>{aside}</div>
      </aside>
    </div>
  );
}
