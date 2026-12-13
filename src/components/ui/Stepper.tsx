import styles from './Stepper.module.css';

export interface Chapter {
  id: string;
  /** Short mono marker: "A" to "E", or "R" for Review. */
  marker: string;
  label: string;
  /** Questions answered / shown in this chapter. Drives the fill bar. */
  answered?: number;
  total?: number;
  /** Count of Unknown answers in this chapter. Shows an amber badge when > 0. */
  open?: number;
  /** Count of conflicts touching this chapter. Shows a red badge when > 0. */
  conflicts?: number;
}

export interface StepperProps {
  chapters: readonly Chapter[];
  currentId: string;
  /** Makes chapters clickable. Omit for a read-only progress display. */
  onSelect?: (id: string) => void;
  label?: string;
  className?: string;
}

/** Chapter progress: one segment per chapter, filled by answered/total. */
export function Stepper({ chapters, currentId, onSelect, label = 'Chapters', className }: StepperProps) {
  const currentIndex = chapters.findIndex((c) => c.id === currentId);
  return (
    <nav aria-label={label} className={[styles.stepper, className].filter(Boolean).join(' ')}>
      <ol role="list" className={styles.list}>
        {chapters.map((c, i) => {
          const fill = c.total ? Math.min(1, (c.answered ?? 0) / c.total) : i < currentIndex ? 1 : 0;
          const state = c.id === currentId ? 'current' : fill >= 1 ? 'done' : 'todo';
          const summary = [
            c.total !== undefined ? `${c.answered ?? 0} of ${c.total} answered` : null,
            c.open ? `${c.open} open` : null,
            c.conflicts ? `${c.conflicts} conflict${c.conflicts > 1 ? 's' : ''}` : null,
          ]
            .filter(Boolean)
            .join(', ');
          const inner = (
            <>
              <span className={styles.track} aria-hidden="true">
                <span className={styles.fill} style={{ transform: `scaleX(${fill})` }} />
              </span>
              <span className={styles.row}>
                <span className={styles.marker} aria-hidden="true">
                  {c.marker}
                </span>
                <span className={styles.label}>{c.label}</span>
                {c.open ? (
                  <span className={styles.open} aria-hidden="true">
                    {c.open}
                  </span>
                ) : null}
                {c.conflicts ? (
                  <span className={styles.conflict} aria-hidden="true">
                    {c.conflicts}
                  </span>
                ) : null}
              </span>
              {summary ? <span className="visually-hidden">, {summary}</span> : null}
            </>
          );
          return (
            <li key={c.id} className={[styles.item, styles[state]].join(' ')}>
              {onSelect ? (
                <button
                  type="button"
                  className={styles.button}
                  aria-current={state === 'current' ? 'step' : undefined}
                  onClick={() => onSelect(c.id)}
                >
                  {inner}
                </button>
              ) : (
                <span className={styles.button} aria-current={state === 'current' ? 'step' : undefined}>
                  {inner}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
