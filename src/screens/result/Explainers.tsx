// Inline explainers, one per technology. Numbers come from the engine's fixed formulas
// (src/engine/explain.ts); prose is the legacy XOUT copy, verbatim except where noted.
import { useState, type ReactNode } from 'react';
import {
  LAPLACE_TICKS,
  PTS,
  SDC_COLUMNS,
  SDC_TABLE,
  VOF,
  WHO,
  XC,
  XS_DEFAULTS,
  explainBudget,
  explainDpsgd,
  explainLdp,
  f2,
  fmt,
  kAnon,
  lapCurve,
  lapNow,
  laplaceInputs,
  suppress,
  type ExplainerId,
  type LaplaceState,
  type SuppressedRow,
  type TechId,
} from '../../engine';
import { DataTable, Slider, Stat, type Column } from '../../components/ui';
import styles from './Explainers.module.css';

const isExplainer = (id: TechId): id is ExplainerId => id in XC;

/** True when the technology has an explainer (interactive or "who sees what"). */
export const hasExplainer = (id: TechId): boolean => isExplainer(id) || !!WHO[id];

/** The explainer plate for a technology, or null. */
export function Explainer({ id }: { id: TechId }) {
  if (isExplainer(id)) {
    return (
      <div className={styles.plate}>
        <p className={styles.plateHead}>See how it works</p>
        {id === 'ldp' ? <Ldp /> : id === 'deid' ? <Deid /> : id === 'sdc' ? <Sdc /> : id === 'budget' ? <Budget /> : <Dpsgd />}
      </div>
    );
  }
  const rows = WHO[id];
  if (!rows) return null;
  return (
    <div className={styles.plate}>
      <p className={styles.plateHead}>Who sees what</p>
      <dl className={styles.who}>
        {rows.map(([k, v]) => (
          <div key={k} className={styles.whoRow}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Slider bound to one legacy XC definition. */
function XSlider({ id, k, value, onChange }: { id: ExplainerId; k: string; value: number; onChange: (v: number) => void }) {
  const def = XC[id].find((d) => d.key === k)!;
  return <Slider label={def.label} value={value} min={def.min} max={def.max} step={1} format={def.format} onChange={onChange} />;
}

/** A horizontal meter: share of a fixed scale. Decorative; the number beside it carries the value. */
function Meter({ pct, tone = 'accent' }: { pct: number; tone?: 'accent' | 'strong' }) {
  return (
    <span className={styles.meter} aria-hidden="true">
      <span className={[styles.meterFill, tone === 'strong' ? styles.meterStrong : ''].join(' ')} style={{ transform: `scaleX(${Math.max(0, Math.min(100, pct)) / 100})` }} />
    </span>
  );
}

function Ldp() {
  const [s, set] = useState({ ...XS_DEFAULTS.ldp });
  const r = explainLdp(s);
  return (
    <>
      <div className={styles.controls}>
        <XSlider id="ldp" k="e" value={s.e} onChange={(e) => set({ ...s, e })} />
        <XSlider id="ldp" k="n" value={s.n} onChange={(n) => set({ ...s, n })} />
      </div>
      <div className={styles.stats}>
        <Stat value={r.halfWidth * 100} format={(v) => '±' + PTS(v / 100)} unit="points" label="Accuracy on a yes/no rate (95%)" tone="accent" />
        <Stat value={r.need5} label="People needed for ±5 points" />
      </div>
      <Meter pct={r.bar} />
      <div className={styles.out}>
        <p>
          Each person reports their true answer with probability <b>{(r.p * 100).toFixed(0)}%</b> and the opposite otherwise, so no single answer proves anything: any one answer is at most <b>{f2(r.odds)} to 1</b> likely to be true.
        </p>
        <p>
          With {r.n.toLocaleString('en-US')} people, a yes/no rate is accurate to about <b>±{PTS(r.halfWidth)} points</b> (95%).
        </p>
        <p>
          People needed for ±5 points: <b>{r.need5.toLocaleString('en-US')}</b>. For ±1 point: <b>{r.need1.toLocaleString('en-US')}</b>.
        </p>
      </div>
    </>
  );
}

function Deid() {
  const [k, setK] = useState(XS_DEFAULTS.deid.k);
  const r = kAnon(k);
  return (
    <>
      <div className={styles.controls}>
        <XSlider id="deid" k="k" value={k} onChange={setK} />
      </div>
      <div className={styles.dots} aria-hidden="true">
        {Array.from({ length: r.dots }, (_, i) => (
          <span key={i} className={i === 0 ? styles.dotOn : styles.dot} />
        ))}
      </div>
      <div className={styles.out}>
        <p>
          Every released row matches at least <b>{k}</b> people on the quasi-identifiers. If an attacker knows only these attributes and treats every row in the target’s group as equally likely, a guess is right{' '}
          <b>
            1 time in {k} ({r.pct}%)
          </b>{' '}
          when the group has exactly {k} rows, and less often in larger groups. Outside knowledge can do better. If all {k} rows share a diagnosis, the attacker learns it without picking a row.
        </p>
        <p className={styles.note}>It does not protect a rare diagnosis inside the group (l-diversity, D4). Proposed default: k = 5 under an agreement, 11 for anything public.</p>
      </div>
    </>
  );
}

type SdcRow = SuppressedRow;
function Sdc() {
  const [t, setT] = useState(XS_DEFAULTS.sdc.t);
  const rows = suppress(SDC_TABLE, t);
  const columns: Column<SdcRow>[] = [
    { key: 'name', header: 'Clinic', rowHeader: true, cell: (r) => r.name },
    ...SDC_COLUMNS.map(
      (c, i): Column<SdcRow> => ({
        key: c,
        header: c,
        kind: 'num',
        cell: (r) => {
          const cell = r.cells[i];
          if (cell.state === 'shown') return cell.value;
          return (
            <span className={cell.state === 'complementary' ? styles.cellComp : styles.cellHidden}>
              hidden
              {cell.state === 'complementary' ? <span className="visually-hidden"> (complementary)</span> : null}
            </span>
          );
        },
      }),
    ),
    { key: 'total', header: 'Total', kind: 'num', cell: (r) => r.total },
  ];
  return (
    <>
      <div className={styles.controls}>
        <XSlider id="sdc" k="t" value={t} onChange={setT} />
      </div>
      <DataTable caption={`Example table with counts under ${t} hidden`} captionHidden columns={columns} rows={rows} rowKey={(r) => r.name} />
      <div className={styles.out}>
        {/* Legacy says "(amber)"; amber is reserved for unknown answers here, so the second cell is drawn dashed. */}
        <p className={styles.note}>
          Counts under {t} are hidden. When a row has only one hidden cell, a second cell is hidden too (dashed), otherwise the total would give it away. This is the method without DP; with DP noise, cells are withheld on the noisy count instead. Proposed default: show 11 or more, a team choice borrowed from the CMS cell-size policy, which binds only CMS data files.
        </p>
      </div>
    </>
  );
}

function Budget() {
  const [s, set] = useState({ ...XS_DEFAULTS.budget });
  const r = explainBudget(s);
  return (
    <>
      <div className={styles.controls}>
        <XSlider id="budget" k="e" value={s.e} onChange={(e) => set({ ...s, e })} />
        <XSlider id="budget" k="r" value={s.r} onChange={(r2) => set({ ...s, r: r2 })} />
      </div>
      <div className={styles.stats}>
        <Stat value={r.perRelease} format={f2} label="Epsilon per release" tone="accent" />
        <Stat value={r.noise} format={(v) => '±' + f2(v)} label="Noise on each count (95%)" tone="accent" />
      </div>
      <Meter pct={r.bar} />
      <div className={styles.out}>
        <p>
          A total budget of ε = <b>{f2(r.total)}</b> split over {r.releases} release{r.releases > 1 ? 's' : ''} gives each release ε = <b>{f2(r.perRelease)}</b>. Each count then carries about <b>±{f2(r.noise)}</b> of noise (95%), against ±{f2(r.noiseOnce)} if everything were released once.
        </p>
        <p className={styles.note}>A patient’s privacy loss adds up across every release they appear in, so the total is fixed before the first release and never reset automatically (B1, B2).</p>
      </div>
    </>
  );
}

function Dpsgd() {
  const [e, setE] = useState(XS_DEFAULTS.dpsgd.e);
  const r = explainDpsgd({ e });
  return (
    <>
      <div className={styles.controls}>
        <XSlider id="dpsgd" k="e" value={e} onChange={setE} />
      </div>
      <div className={styles.stats}>
        <Stat value={r.tp} format={(v) => (v >= 100 ? '100' : f2(v))} unit="%" label="Most patients an attack can identify at a 1% false-positive rate" tone="accent" />
      </div>
      <Meter pct={r.bar} tone={r.vacuous ? 'strong' : 'accent'} />
      <div className={styles.out}>
        <p>
          At ε = <b>{f2(r.eps)}</b> (δ tiny), any membership-inference attack is bounded: its true-positive rate is at most e<sup>ε</sup> times its false-positive rate. At a 1% false-positive rate it can identify at most <b>{r.vacuous ? '100' : f2(r.tp)}%</b> of the patients the model was trained on.
        </p>
        <p className={styles.note}>
          {r.vacuous
            ? 'At this ε the formal bound says almost nothing, which is why the team also requires an empirical membership test (AUC at most 0.55, M1).'
            : 'Proposed default: ε up to 8 with a membership test (AUC at most 0.55, M1) as the practical check.'}
        </p>
      </div>
    </>
  );
}

/* ---- Central DP: the Laplace privacy-level slider (legacy lapHTML / lapCalc) ---- */

export interface LaplaceProps {
  lp: LaplaceState;
  onChange: (lp: LaplaceState) => void;
  /** Whether the answers call for differential privacy (dpCalledFor). */
  called: boolean;
}

export function LaplaceExplainer({ lp, onChange, called }: LaplaceProps) {
  const s = lapNow(lp);
  const c = lapCurve(s.b, lp.d);
  const H = c.height;
  const set = (patch: Partial<LaplaceState>) => onChange({ ...lp, ...patch, moved: true });
  return (
    <div className={styles.plate}>
      <p className={styles.plateHead}>Privacy level</p>
      <p className={styles.lapTitle}>Slide to choose how much noise protects each patient</p>
      <p className={styles.note}>
        {called
          ? 'Your answers call for differential privacy. Epsilon (ε) sets the trade: a smaller ε adds more noise and protects each patient more. This is your team’s choice to record, not a recommendation.'
          : 'Differential privacy is not recommended for these answers. The slider still shows what each level would cost if you used it.'}
      </p>
      <div className={styles.controls}>
        <div>
          <Slider
            label="Epsilon, the privacy level"
            symbol="ε ="
            value={lp.v}
            min={0}
            max={100}
            step={0.1}
            format={(v) => fmt(lapNow({ ...lp, v }).eps)}
            ends={['More privacy, more noise', 'Less privacy, less noise']}
            onChange={(v) => set({ v })}
          />
          <div className={styles.ticks} aria-hidden="true">
            {LAPLACE_TICKS.map(([e, l, def]) => {
              const p = VOF(e);
              return (
                <span key={l} className={[def ? styles.tickDef : styles.tick, def || e === 0.05 || e === 10 ? '' : styles.tickMinor].join(' ')} style={{ left: `${p}%`, transform: `translateX(${p < 4 ? '0' : p > 96 ? '-100%' : '-50%'})` }}>
                  {l}
                  {def ? (
                    <>
                      <br />
                      proposed
                    </>
                  ) : null}
                </span>
              );
            })}
          </div>
        </div>
        <div className={styles.inputs}>
          <NumberField
            label="How much can one patient change the result?"
            hint="Sensitivity per unit: 1 for a count"
            value={lp.d}
            min={0.001}
            step="any"
            onCommit={(d) => set(laplaceInputs(d, lp.n))}
          />
          <NumberField
            label="Patients in the smallest reported group"
            hint="Used for the noise on a rate"
            value={lp.n}
            min={1}
            step="1"
            onCommit={(n) => set(laplaceInputs(lp.d, n))}
          />
        </div>
      </div>
      <figure className={styles.curve}>
        <svg viewBox={`0 0 ${c.width} ${H + 18}`} role="img" aria-label={`Laplace noise distribution: 95 percent of noise falls within plus or minus ${fmt(s.ci)}`}>
          <rect x={c.x0} y={10} width={c.x1 - c.x0} height={H - 18} className={styles.band} />
          <path d={`${c.line}L${c.width} ${H - 8}L0 ${H - 8}Z`} className={styles.area} />
          <path d={c.line} className={styles.line} />
          <line x1={0} x2={c.width} y1={H - 8} y2={H - 8} className={styles.axis} />
          <line x1={c.width / 2} x2={c.width / 2} y1={8} y2={H - 8} className={styles.truth} />
          <text x={0} y={H + 8} className={styles.axisText}>
            −{c.label}
          </text>
          <text x={c.width / 2} y={H + 8} textAnchor="middle" className={styles.axisTextInk}>
            true value
          </text>
          <text x={c.width} y={H + 8} textAnchor="end" className={styles.axisText}>
            +{c.label}
          </text>
        </svg>
        <figcaption className={styles.note}>
          ε = {fmt(s.eps)}, Laplace scale b = {fmt(s.b)}. The shaded band holds 95% of released values.
        </figcaption>
      </figure>
      <div className={styles.stats3} aria-live="polite">
        <Stat value={s.ci} format={(v) => '±' + fmt(v)} label="95% of released values land this close to the true value (shaded band)." tone="accent" />
        <Stat value={s.rate} format={(v) => '±' + fmt(v)} unit="points" label={`Typical noise on a rate for a group of ${lp.n.toLocaleString()} patients.`} tone="accent" />
        <Stat value={s.odds} format={(v) => '×' + fmt(v)} label="The most that adding or removing any one patient can change the odds of any output (e^ε)." />
      </div>
      <p className={styles.note}>
        Proposed default ε = 1 in total (team to confirm; see Proposed parameters). Laplace mechanism: noise of scale b = sensitivity ÷ ε (Dwork and Roth, 2014, §3.3).
      </p>
    </div>
  );
}

/** Native number input that commits on change and keeps the user's text while typing. */
function NumberField({ label, hint, value, min, step, onCommit }: { label: string; hint: ReactNode; value: number; min: number; step: string; onCommit: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    if (Number(text) !== value) setText(String(value));
  }
  return (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <span className={styles.fieldHint}>{hint}</span>
      <input
        type="number"
        inputMode="decimal"
        min={min}
        step={step}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          if (e.target.value.trim() !== '') onCommit(Number(e.target.value));
        }}
        onBlur={() => setText(String(value))}
        className={styles.number}
      />
    </label>
  );
}
