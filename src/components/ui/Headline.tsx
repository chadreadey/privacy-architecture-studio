import type { ReactNode } from 'react';
import styles from './Headline.module.css';

export type HeadlineSize = 'display' | 'h1' | 'h2' | 'h3';

export interface HeadlineProps {
  children: ReactNode;
  /** Semantic level. Keep the document outline correct; pick the look with `size`. */
  level: 1 | 2 | 3 | 4;
  /** Visual size. Defaults to the matching level. `display` is allowed once per page. */
  size?: HeadlineSize;
  id?: string;
  className?: string;
  /** Focus target for route/step changes (adds tabIndex -1). */
  focusable?: boolean;
}

export function Headline({ children, level, size, id, className, focusable }: HeadlineProps) {
  const Tag = `h${level}` as const;
  const look: HeadlineSize = size ?? (level === 1 ? 'h1' : level === 2 ? 'h2' : 'h3');
  return (
    <Tag
      id={id}
      tabIndex={focusable ? -1 : undefined}
      className={[styles.headline, styles[look], className].filter(Boolean).join(' ')}
    >
      {children}
    </Tag>
  );
}
