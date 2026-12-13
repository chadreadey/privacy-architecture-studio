/**
 * The decision tree, drawn from the engine's layout (TN, TE) and paths. Replaces legacy treeSVG.
 *   mode 'live'   : livePath — lit path, dashed edges that depend on a later answer, waiting nodes,
 *                   stop node; caption liveNote; key underneath. Used beside each question.
 *   mode 'result' : treePath and treeNote. For the result screen.
 * Newly lit edges draw themselves in sequence (DrawnPath); reduced motion shows the end state.
 * The viewBox is cropped to the nodes visible for the current goal so the text stays legible.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { DrawnPath } from '../../components/ui';
import { duration, ease, usePrefersReducedMotion } from '../../design/motion';
import {
  TN,
  TREE_TEXT,
  livePath,
  liveNote,
  nodeForQuestion,
  pathKeys,
  prohibitedOnPath,
  showPendingBranches,
  treeNote,
  treePath,
  visibleEdges,
  visibleNodes,
  type Answers,
  type NotePart,
  type QuestionId,
} from '../../engine';
import styles from './DecisionTree.module.css';

export interface DecisionTreeProps {
  answers: Answers;
  mode: 'live' | 'result';
  /** Question on screen: its branch node gets a cobalt outline. */
  focusQuestion?: QuestionId;
  className?: string;
}

const PAD = 16;
const STEP_DELAY = 0.18;

export function NoteText({ parts }: { parts: readonly NotePart[] }) {
  return (
    <>
      {parts.map((x, i) => (x.b ? <b key={i}>{x.t}</b> : <span key={i}>{x.t}</span>))}
    </>
  );
}

function TreeFigure({ answers, mode, focusQuestion, className }: DecisionTreeProps) {
  const uid = useId().replace(/:/g, '');
  const reduce = usePrefersReducedMotion();

  const live = mode === 'live' ? livePath(answers) : null;
  const path = live ?? treePath(answers);
  const { p, stop } = path;
  const dash = new Set(live?.dash ?? []);
  const wait = new Set(live?.wait ?? []);
  const keys = pathKeys(p);
  const lit = new Set(keys);
  const end = p.at(-1)!;
  const cur = focusQuestion ? nodeForQuestion(focusQuestion, answers) : null;
  const note = live ? liveNote(answers, live) : treeNote(answers);

  // Edges lit since the last render draw in order; edges already lit stay put.
  const prev = useRef<Set<string> | null>(null);
  const grow = prev.current ? keys.filter((k) => !prev.current!.has(k)) : [];
  const keyStr = keys.join(' ');
  useEffect(() => {
    prev.current = new Set(keyStr ? keyStr.split(' ') : []);
  }, [keyStr]);

  const nodes = visibleNodes(answers);
  const edges = visibleEdges(answers);
  const pending = showPendingBranches(answers);

  // Crop to what is drawn.
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const id of nodes) {
    const [x, y, w, h] = TN[id];
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + w); y1 = Math.max(y1, y + h);
  }
  for (const e of edges) if (e[3] && e[4] !== undefined) x1 = Math.max(x1, e[4] + 4);
  if (pending) for (const t of TREE_TEXT.pendingBranches) x1 = Math.max(x1, t.x + 130);
  const vb = `${x0 - PAD} ${y0 - PAD} ${x1 - x0 + 2 * PAD} ${y1 - y0 + 2 * PAD}`;

  const capId = `tree-cap-${uid}`;
  const arrow = `ta-${uid}`;
  const arrowOn = `ta-on-${uid}`;

  return (
    <figure className={[styles.figure, className].filter(Boolean).join(' ')}>
      <div className={styles.scroller}>
        <svg viewBox={vb} className={styles.svg} role="img" aria-label="Decision tree with the path for the current answers highlighted" aria-describedby={capId}>
          <defs>
            <marker id={arrow} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" className={styles.arrow} />
            </marker>
            <marker id={arrowOn} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0 0L10 5L0 10z" className={styles.arrowOn} />
            </marker>
          </defs>

          {/* Structure */}
          {edges.map((e) => {
            const k = e[0] + '>' + e[1];
            return <path key={'b' + k} d={e[2]} className={styles.edge} markerEnd={`url(#${lit.has(k) ? arrowOn : arrow})`} />;
          })}

          {/* Lit path: solid edges draw themselves; edges that depend on a later answer are dashed */}
          {edges.map((e) => {
            const k = e[0] + '>' + e[1];
            if (dash.has(k)) return null;
            const g = grow.indexOf(k);
            return <DrawnPath key={'l' + k} d={e[2]} drawn={lit.has(k)} delay={g > 0 ? g * STEP_DELAY : 0} className={styles.lit} />;
          })}
          {edges.map((e) => {
            const k = e[0] + '>' + e[1];
            if (!dash.has(k)) return null;
            return (
              <motion.path
                key={'d' + k}
                d={e[2]}
                className={styles.litDash}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: duration.base, ease: ease.out }}
              />
            );
          })}

          {/* Edge labels */}
          {edges.map((e) =>
            e[3] ? (
              <text key={'t' + e[0] + e[1]} x={e[4]} y={e[5]} textAnchor={e[6]} className={lit.has(e[0] + '>' + e[1]) ? styles.labelOn : styles.label}>
                {e[3]}
              </text>
            ) : null,
          )}
          <text x={TREE_TEXT.prohibited.x} y={TREE_TEXT.prohibited.y} className={prohibitedOnPath(p) ? styles.labelOn : styles.label}>
            {TREE_TEXT.prohibited.t}
          </text>
          {pending
            ? TREE_TEXT.pendingBranches.map((t) => (
                <text key={t.y} x={t.x} y={t.y} textAnchor="middle" className={styles.aside}>
                  {t.t}
                </text>
              ))
            : null}

          {/* Nodes */}
          {nodes.map((id) => {
            const [x, y, w, h, isQ, lines] = TN[id];
            const on = p.includes(id);
            const isEnd = id === end;
            const ask = id === stop || (isEnd && /^Needs an answer/.test(lines[0]));
            const cls = ask
              ? styles.nodeAsk
              : wait.has(id)
                ? styles.nodeWait
                : on && isEnd
                  ? styles.nodeEnd
                  : on && isQ
                    ? styles.nodeOnQ
                    : on
                      ? styles.nodeOn
                      : styles.node;
            const ty = lines.length === 1 ? y + h / 2 + 4.5 : lines.length === 2 && isQ ? y + 23 : y + 24;
            return (
              <g key={id} className={on || id === cur ? styles.gOn : styles.gOff}>
                {id === cur ? (
                  <motion.rect
                    key={'cur' + focusQuestion}
                    x={x - 5}
                    y={y - 5}
                    width={w + 10}
                    height={h + 10}
                    rx={9}
                    className={styles.cur}
                    initial={reduce ? false : { opacity: 0.2 }}
                    animate={{ opacity: [0.2, 1, 0.45, 1] }}
                    transition={reduce ? { duration: 0 } : { duration: 1.4, ease: ease.inOut }}
                  />
                ) : null}
                <rect x={x} y={y} width={w} height={h} rx={6} className={cls} />
                {lines.map((t, i) => (
                  <text key={i} x={x + w / 2} y={ty + i * (isQ ? 17 : 16)} textAnchor="middle" className={isQ || i === 0 ? styles.nodeTitle : styles.nodeText}>
                    {t}
                  </text>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
      <figcaption id={capId} className={styles.caption}>
        <p className={styles.note}>
          <NoteText parts={note} />
        </p>
        {mode === 'live' ? (
          <ul role="list" className={styles.key} aria-label="Key">
            <li><i className={styles.kSettled} aria-hidden="true" />Settled by your answers</li>
            <li><i className={styles.kDash} aria-hidden="true" />Depends on a later answer</li>
            <li><i className={styles.kWait} aria-hidden="true" />Waiting for an answer</li>
          </ul>
        ) : null}
        <p className={styles.footer}>{TREE_TEXT.footer.map((t) => t.t).join(' ')}</p>
      </figcaption>
    </figure>
  );
}

/** The tree plus a full-size view: in the side panel its text is too small to read comfortably. */
export function DecisionTree(props: DecisionTreeProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <div className={styles.wrap}>
      <TreeFigure {...props} />
      <button type="button" className={styles.enlarge} onClick={() => { setOpen(true); ref.current?.showModal(); }}>
        View the tree full size
      </button>
      <dialog ref={ref} className={styles.dialog} aria-label="Decision tree, full size" onClose={() => setOpen(false)}>
        <div className={styles.dialogBar}>
          <p className={styles.dialogTitle}>Decision tree</p>
          <button type="button" className={styles.enlarge} onClick={() => ref.current?.close()} autoFocus>
            Close
          </button>
        </div>
        {open && <TreeFigure {...props} className={styles.big} />}
      </dialog>
    </div>
  );
}
