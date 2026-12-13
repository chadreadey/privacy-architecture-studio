import type { ReactNode } from 'react';
import styles from './AppShell.module.css';

export interface AppShellProps {
  /** Right side of the masthead: chapter progress, Undo, presets menu. */
  mastheadSlot?: ReactNode;
  /** Wordmark text. */
  title?: string;
  /** Called when the wordmark is clicked (go to opening screen). Omit to render plain text. */
  onHome?: () => void;
  children: ReactNode;
  /** Footer content. Defaults to the advisory notice. */
  colophon?: ReactNode;
}

/** Page frame: skip link, sticky masthead, main landmark, colophon. */
export function AppShell({ mastheadSlot, title = 'Privacy Architecture Studio', onHome, children, colophon }: AppShellProps) {
  return (
    <div className={styles.shell}>
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <header className={styles.masthead}>
        <div className={styles.frame}>
          {onHome ? (
            <button type="button" className={styles.wordmark} onClick={onHome}>
              <Mark />
              {title}
            </button>
          ) : (
            <span className={styles.wordmark}>
              <Mark />
              {title}
            </span>
          )}
          {mastheadSlot ? <div className={styles.slot}>{mastheadSlot}</div> : null}
        </div>
      </header>
      <main id="main" tabIndex={-1} className={styles.main}>
        {children}
      </main>
      <footer className={styles.colophon}>
        <div className={styles.frame}>{colophon ?? <DefaultColophon />}</div>
      </footer>
    </div>
  );
}

/** Wordmark glyph: four hand-offs as four ticks on one line. */
function Mark() {
  return (
    <svg className={styles.mark} viewBox="0 0 28 12" aria-hidden="true">
      <path d="M1 6h26" stroke="currentColor" strokeWidth="1.5" />
      {[4, 10.5, 17, 23.5].map((x) => (
        <rect key={x} x={x - 1.5} y="2.5" width="3" height="7" fill="currentColor" />
      ))}
    </svg>
  );
}

function DefaultColophon() {
  return (
    <p className={styles.notice}>
      Advisory only. This tool does not certify compliance and is not legal advice. Every output comes from a fixed rulebook
      and decision tree; no AI model made or worded any recommendation. Case data is fictional. Legal facts as of
      December 2026.
    </p>
  );
}

/** Centered page frame with the standard side padding. Use for full-width sections outside StickyLayout. */
export function PageFrame({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={[styles.frame, className].filter(Boolean).join(' ')}>{children}</div>;
}
