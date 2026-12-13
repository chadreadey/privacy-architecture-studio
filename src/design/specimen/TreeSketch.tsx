/**
 * SAMPLE GRAPHIC for the design specimen: a cut-down decision tree whose lit
 * path redraws when the curator answer changes. The real tree (TN/TE
 * coordinates from legacy) is built by the questionnaire screen.
 */
import { DrawnPath } from '../../components/ui';
import styles from './TreeSketch.module.css';

export type Curator = 'yes' | 'no' | 'unknown' | undefined;

const X = 18;
const Q = [
  { id: 'Q14', label: 'Curator may see raw records?', y: 28 },
  { id: 'Q1', label: 'What is the data for?', y: 112 },
  { id: 'Q10', label: 'One organization or several?', y: 196 },
  { id: 'Q11', label: 'May raw records be pooled?', y: 280 },
  { id: 'Q2', label: 'Who sees the results?', y: 364 },
];
const EXITS = [
  { from: 0, edge: 'No', leaf: 'Local DP at the source', rules: 'C1 L1' },
  { from: 1, edge: 'Share, build, care', leaf: 'Other architectures', rules: 'D1 Y1 E2' },
  { from: 2, edge: 'One', leaf: 'Central analysis', rules: 'G1' },
  { from: 3, edge: 'Allowed', leaf: 'Central analysis', rules: 'G1' },
];
const END = { y: 448, leaf: 'Suppression, DP if results could be combined', rules: 'S1 C4' };

const EXIT_DY = 42;
const exitPath = (y: number) => `M${X} ${y} V${y + EXIT_DY} H236`;

export function TreeSketch({ curator }: { curator: Curator }) {
  // Lit spine depth: how many spine segments are on the path.
  const deep = curator === 'yes';
  const stopAtFirst = curator === 'unknown' || curator === undefined;
  return (
    <figure className={styles.figure}>
      <svg viewBox="0 0 420 470" className={styles.svg} role="img" aria-labelledby="tree-desc">
        {/* Unlit structure */}
        <path d={`M${X} ${Q[0].y} V${END.y}`} className={styles.base} />
        {EXITS.map((e) => (
          <path key={e.from} d={exitPath(Q[e.from].y)} className={styles.base} />
        ))}

        {/* Lit path, drawn in sequence */}
        {Q.slice(1).map((q, i) => (
          <DrawnPath key={q.id} d={`M${X} ${Q[i].y} V${q.y}`} drawn={deep} delay={i * 0.18} className={styles.lit} />
        ))}
        <DrawnPath d={`M${X} ${Q[4].y} V${END.y}`} drawn={deep} delay={0.72} className={styles.lit} />
        <DrawnPath d={exitPath(Q[0].y)} drawn={curator === 'no'} className={styles.lit} />

        {/* Question nodes */}
        {Q.map((q, i) => {
          const on = (i === 0 && !stopAtFirst) || deep;
          const amber = i === 0 && curator === 'unknown';
          return (
            <g key={q.id}>
              <rect
                x={X - 6}
                y={q.y - 6}
                width="12"
                height="12"
                className={amber ? styles.nodeAsk : on ? styles.nodeOn : styles.node}
              />
              <text x={X + 16} y={q.y + 4.5} className={styles.qid}>
                {q.id}
              </text>
              <text x={X + 50} y={q.y + 5} className={on || amber ? styles.qOn : styles.q}>
                {q.label}
              </text>
            </g>
          );
        })}

        {/* Exits (leaves) */}
        {EXITS.map((e) => {
          const on = e.from === 0 ? curator === 'no' : false;
          const y = Q[e.from].y + EXIT_DY;
          return (
            <g key={e.from}>
              <text x={228} y={y - 6} textAnchor="end" className={styles.edge}>
                {e.edge}
              </text>
              <circle cx="240" cy={y} r="4" className={on ? styles.leafDotOn : styles.leafDot} />
              <text x={250} y={y + 4} className={on ? styles.leafOn : styles.leaf}>
                {e.leaf}
              </text>
            </g>
          );
        })}

        {/* Terminal */}
        <circle cx={X} cy={END.y} r="6" className={deep ? styles.leafDotOn : styles.leafDot} />
        <text x={X + 16} y={END.y + 5} className={deep ? styles.leafOn : styles.leaf}>
          {END.leaf}
        </text>

        {curator === 'unknown' ? (
          <text x={X + 50} y={Q[0].y + 24} className={styles.stop}>
            Stops here until Q14 is answered
          </text>
        ) : null}
      </svg>
      <figcaption id="tree-desc" className={styles.caption}>
        {curator === 'yes'
          ? 'Your path: a curator may see records, so the tree continues to purpose, parties and pooling, and ends at suppression with conditional DP.'
          : curator === 'no'
            ? 'Your path: no one may see raw records, so the tree ends at local DP at the source. Central DP is excluded (C1).'
            : curator === 'unknown'
              ? 'The tree stops at Q14: an unknown answer never becomes a permission.'
              : 'Answer Q14 to start the path.'}
      </figcaption>
    </figure>
  );
}
