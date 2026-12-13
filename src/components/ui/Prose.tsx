import type { ElementType, ReactNode } from 'react';
import styles from './Prose.module.css';

export interface ProseProps {
  children: ReactNode;
  /** `lede`: serif standfirst under a headline. `body`: reading text. `small`: captions, notes. */
  size?: 'lede' | 'body' | 'small';
  /** Secondary colour (ink-2). */
  muted?: boolean;
  as?: ElementType;
  className?: string;
}

/** Wraps paragraphs and lists with the reading measure and vertical rhythm. */
export function Prose({ children, size = 'body', muted, as: Tag = 'div', className }: ProseProps) {
  return (
    <Tag className={[styles.prose, styles[size], muted ? styles.muted : '', className].filter(Boolean).join(' ')}>
      {children}
    </Tag>
  );
}
