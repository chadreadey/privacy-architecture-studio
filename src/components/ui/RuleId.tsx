import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import styles from './RuleId.module.css';

/* ---- Cross-highlight: hover or focus one "C4", every "C4" on the page lights up. ---- */

interface RuleHighlightValue {
  active: string | null;
  setActive: (id: string | null) => void;
}

const RuleHighlightContext = createContext<RuleHighlightValue | null>(null);

/** Wrap a page (once) so RuleId and Provenance cross-highlight matching rule IDs. */
export function RuleHighlightProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  const value = useMemo(() => ({ active, setActive }), [active]);
  return <RuleHighlightContext.Provider value={value}>{children}</RuleHighlightContext.Provider>;
}

export function useRuleHighlight(): RuleHighlightValue {
  return useContext(RuleHighlightContext) ?? { active: null, setActive: () => {} };
}

/* ---- RuleId ---- */

export interface RuleIdProps {
  /** Rule ID exactly as in the rulebook, e.g. "C4", "LW6". */
  id: string;
  /** Rule text, shown as a native tooltip and read as the accessible description. */
  text?: string;
  /** Makes the chip a button (e.g. open the rule in the rulebook). */
  onSelect?: (id: string) => void;
  /** Mark the rule as one that fires for the current answers (solid accent outline). */
  fired?: boolean;
  className?: string;
}

export function RuleId({ id, text, onSelect, fired, className }: RuleIdProps) {
  const { active, setActive } = useRuleHighlight();
  const cls = [styles.rule, fired ? styles.fired : '', active === id ? styles.active : '', className]
    .filter(Boolean)
    .join(' ');
  const handlers = {
    onPointerEnter: () => setActive(id),
    onPointerLeave: () => setActive(null),
    onFocus: () => setActive(id),
    onBlur: () => setActive(null),
  };
  if (onSelect) {
    return (
      <button
        type="button"
        className={cls}
        title={text}
        aria-label={text ? `Rule ${id}: ${text}` : `Rule ${id}`}
        onClick={() => onSelect(id)}
        {...handlers}
      >
        {id}
      </button>
    );
  }
  return (
    <span className={cls} title={text} {...handlers}>
      <span className="visually-hidden">Rule </span>
      {id}
    </span>
  );
}

export interface RuleIdsProps {
  ids: readonly string[];
  /** Passed to each chip. */
  onSelect?: (id: string) => void;
  /** Lookup for tooltip text. */
  textOf?: (id: string) => string | undefined;
  /** Stack vertically (used inside the provenance rail). */
  vertical?: boolean;
  className?: string;
}

/** A run of rule chips. Renders nothing for an empty list. */
export function RuleIds({ ids, onSelect, textOf, vertical, className }: RuleIdsProps) {
  if (ids.length === 0) return null;
  return (
    <span className={[styles.list, vertical ? styles.vertical : '', className].filter(Boolean).join(' ')}>
      {ids.map((id) => (
        <RuleId key={id} id={id} onSelect={onSelect} text={textOf?.(id)} />
      ))}
    </span>
  );
}
