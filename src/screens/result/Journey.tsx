// The data's journey: the sticky graphic beside the hand-off sections (>= 1024px) and the compact
// sticky stepper that replaces it on phones and tablets. Everything drawn comes from engine data.
import { SHORT, STL, crossingTechs, type Result, type Who } from '../../engine';
import { DrawnPath, StatusGlyph } from '../../components/ui';
import type { Handoff, HandoffKey } from './model';
import styles from './Journey.module.css';

export interface JourneyProps {
  R: Result;
  handoffs: Handoff[];
  holders: Who[];
  hub: string;
  recipient: Who;
  vendor: string;
  active: HandoffKey;
  onSelect: (k: HandoffKey) => void;
}

function TechMarks({ R, k }: { R: Result; k: HandoffKey }) {
  const ts = crossingTechs(R.tech, k);
  if (!ts.length) return null;
  return (
    <ul role="list" className={styles.techs}>
      {ts.map((t) => (
        <li key={t.id} className={styles[`t_${t.st}`]}>
          <StatusGlyph status={t.st} />
          <span>{SHORT[t.id]}</span>
          <span className="visually-hidden">, {STL[t.st]}</span>
        </li>
      ))}
    </ul>
  );
}

const whoText = (w: Who) => (w[1] ? `${w[0]}, ${w[1]}` : w[0]);

export function JourneyGraphic({ R, handoffs, holders, hub, recipient, vendor, active, onSelect }: JourneyProps) {
  const numbered = handoffs.filter((h) => h.n !== null);
  const side = handoffs.filter((h) => h.n === null);
  const activeIdx = numbered.findIndex((h) => h.key === active);
  // Spine progress: index of the last reached node in [holders, ...numbered, recipient].
  const reached = activeIdx >= 0 ? activeIdx + 1 : numbered.length + 1;
  const cur = handoffs.find((h) => h.key === active);
  return (
    <figure className={styles.figure}>
      <p className={styles.head}>The data’s journey</p>
      <ol role="list" className={styles.list}>
        <li className={[styles.item, styles.end, styles.past].join(' ')}>
          <span className={styles.rail} aria-hidden="true">
            <span className={styles.dotEnd} />
            <Connector drawn={reached >= 1} />
          </span>
          <div className={styles.text}>
            <p className={styles.role}>{holders.length > 1 ? 'Data holders' : 'Data holder'}</p>
            <ul role="list" className={styles.who}>
              {holders.map((h) => (
                <li key={h[0]}>
                  <b>{h[0]}</b>
                  {h[1] ? <small>{h[1]}</small> : null}
                </li>
              ))}
            </ul>
          </div>
        </li>
        {numbered.map((h, i) => {
          const state = h.key === active ? 'current' : i < reached - 1 || activeIdx < 0 ? 'past' : 'future';
          return (
            <li key={h.key} className={[styles.item, styles[state]].join(' ')} aria-current={state === 'current' ? 'step' : undefined}>
              <span className={styles.rail} aria-hidden="true">
                <span className={styles.node}>{h.n}</span>
                <Connector drawn={reached >= i + 2} delay={0} />
              </span>
              <div className={styles.text}>
                <button type="button" className={styles.stageBtn} onClick={() => onSelect(h.key)}>
                  <span className="visually-hidden">Hand-off {h.n}: </span>
                  {h.stage}
                </button>
                <p className={styles.sub}>{h.title}</p>
                {h.key === 'comp' ? <p className={styles.place}>{hub}</p> : null}
                <TechMarks R={R} k={h.key} />
              </div>
            </li>
          );
        })}
        <li className={[styles.item, styles.end, activeIdx < 0 ? styles.past : styles.future].join(' ')}>
          <span className={styles.rail} aria-hidden="true">
            <span className={styles.dotEnd} />
          </span>
          <div className={styles.text}>
            <p className={styles.role}>Receives results</p>
            <ul role="list" className={styles.who}>
              <li>
                <b>{recipient[0]}</b>
                {recipient[1] ? <small>{recipient[1]}</small> : null}
              </li>
            </ul>
          </div>
        </li>
      </ol>
      <div className={styles.band}>
        {side.map((h) => (
          <div key={h.key} className={[styles.bandItem, h.key === active ? styles.bandCurrent : ''].join(' ')}>
            <button type="button" className={styles.stageBtnSm} onClick={() => onSelect(h.key)} aria-current={h.key === active ? 'step' : undefined}>
              {h.key === 'vend' ? `Vendor: ${vendor}` : 'On every hand-off'}
            </button>
            <TechMarks R={R} k={h.key} />
          </div>
        ))}
      </div>
      <figcaption className={styles.caption}>
        {cur ? `${cur.n ? `Hand-off ${cur.n} of ${numbered.length}` : cur.stage}: ${cur.title}. ` : ''}
        From {holders.map(whoText).join(' and ')} to {whoText(recipient)}, through {hub.toLowerCase()}.
      </figcaption>
    </figure>
  );
}

function Connector({ drawn, delay = 0 }: { drawn: boolean; delay?: number }) {
  return (
    <svg className={styles.connector} viewBox="0 0 2 100" preserveAspectRatio="none" aria-hidden="true">
      <path d="M1 0V100" className={styles.track} vectorEffect="non-scaling-stroke" />
      <DrawnPath d="M1 0V100" drawn={drawn} delay={delay} className={styles.lit} />
    </svg>
  );
}

/** Compact sticky stepper for screens under 1024px. */
export function JourneyStepper({ handoffs, active, onSelect }: { handoffs: Handoff[]; active: HandoffKey; onSelect: (k: HandoffKey) => void }) {
  const cur = handoffs.find((h) => h.key === active);
  return (
    <nav className={styles.stepper} aria-label="Hand-offs">
      <ol role="list" className={styles.stepList}>
        {handoffs.map((h) => (
          <li key={h.key}>
            <button
              type="button"
              className={[styles.stepBtn, h.key === active ? styles.stepCurrent : ''].join(' ')}
              aria-current={h.key === active ? 'step' : undefined}
              aria-label={h.n ? `Hand-off ${h.n}: ${h.stage}` : h.stage}
              onClick={() => onSelect(h.key)}
            >
              {h.n ?? (h.key === 'vend' ? 'V' : 'G')}
            </button>
          </li>
        ))}
      </ol>
      <p className={styles.stepLabel} aria-hidden="true">
        {cur?.stage}
      </p>
    </nav>
  );
}
