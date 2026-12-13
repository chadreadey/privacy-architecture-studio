# Privacy Architecture Studio: build spec for Claude Code

This is the handoff file for the Privacy Architecture Studio, the ORCS 4201 final project tool. Give it to Claude Code as the brief. It covers what to build, the hard constraints, the full question set, the 67-rule rulebook, the decision tree, the hospital case and the proposed parameters. The current working implementation is at the end of this file in Appendix G, and the same code is saved as `privacy-architecture-studio.html` beside this file. Claude Code can start from that code instead of rebuilding from scratch.

- Live version: https://claude.ai/artifact/HQcLduTNzaQ6EYSmbCZdg2
- Status as of Dec 9, 2026: working, tested in Chrome on desktop and phone with no console errors. All 6 presets give the results in Appendix F.
- The final paper is due Dec 14, 2026. The paper draft cites rule IDs and question numbers from this file, so do not renumber them.

## 1. What the tool is

It is a rule-based decision tool for US organizations that use patient, clinical, medication and insurance data. The user answers 22 multiple-choice questions in 5 groups. A fixed rulebook and decision tree then produce:

1. A recommended architecture, shown as five layers: Inputs, Linkage, Computation, Outputs, Governance.
2. One status for each of 17 technologies and controls, with the rule IDs that set it.
3. Candidate architectures compared side by side (viable, needs information, excluded, not needed).
4. Legal pathway issues for counsel to review.
5. Implementation guidance for each recommended technology, including a DP noise calculator.
6. Proposed parameter defaults (epsilon, k, l, cell size, MPC setup, and so on), every one labeled "Proposed default".
7. A bullet-point decision record the user can copy as text.
8. Open questions. An "Unknown" answer blocks the decisions that depend on it.
9. A "what changed" panel. After any answer changes, it lists which statuses, candidate architectures and rule IDs moved. This is the sensitivity review.

## 2. Hard constraints (from the professor's feedback; do not break these)

- **No LLM makes or words any recommendation.** Every output comes from the rule table, the decision tree and fixed text templates. Do not add an API call to any model, at runtime or at build time.
- **Input is multiple choice only.** Do not add a free-text "describe your system" box, and do not add LLM extraction.
- **Output is short bullets**, not a long report.
- **Unknown never becomes a permission.** An unknown answer fires a `Needs an answer` rule and shows up as an open question.
- **Determinism.** The same answers always give the same result. No randomness and no time-dependent logic.
- **No AI-agent framing.** The case is a plain multi-site research pipeline. The earlier AG1 to AG7 agent rules and the agent questions were removed on purpose.
- **Never claim compliance.** Legal rules flag issues for review. The footer and the decision record say the tool is advisory, not legal advice.
- **Parameters are proposals.** The tool never chooses epsilon, k or similar values as decisions. It shows proposed defaults labeled as such for the team and privacy officer to confirm.

## 3. How a recommendation is computed

1. `answers` is an object keyed by question id (Appendix A). A question that has a `when` condition is hidden when the condition is false, and its stored value is ignored in the review list.
2. **Fire rules:** each rule has a pure predicate `test(answers)` (Appendix C, "Condition"). Every rule whose test is true fires.
3. **Status per technology:** among the fired rules for that technology, ignoring `note` rules, take the highest-priority status. The priority order is `excl 7 > ask 6 > req 5 > rec 4 > cond 3 > alt 2 > notrec 1 > notrel 0`. If no rule fires, the status is `notrel` (not relevant here).
4. **Shown on the architecture stack:** statuses `req`, `rec`, `cond`, `alt` and `ask`, each placed in its layer (Appendix B).
5. **Open questions:** each visible question answered Unknown, listed with the `ask` rules it blocks, followed by any `ask` rule that is not explained by an unknown answer. Do not list the same thing twice.
6. **Rule "questions read"** is found by scanning each predicate for `a.<id>`. Rules that call `dpOn()` also read `curator, goal, recip, rel`.

```js
function dpOn(a){return a.curator==='no'||(a.goal==='stats'&&(a.recip==='public'||a.recip==='partner'||(a.rel==='ongoing'&&a.recip!=='internal')))||(a.goal==='model'&&a.recip!=='internal')||(a.goal==='share'&&a.recip!=='internal')}
```

### Architecture name (first match wins)

1. `curator==='no'`: Local collection: randomize at the source
2. `goal==='dev'`: Synthetic data for development, real records kept out
3. `goal==='ops'`: Identified operations with access and vendor controls
4. `goal==='share'`: De-identified or synthetic sharing under agreement
5. `orgs==='multi' && pool==='prohibited'`: Federated training with protected updates (if `goal==='model'`), otherwise Federated or secure computation, protected at release
6. `orgs==='multi' && pool==='unknown'`: Undecided: depends on whether records may be pooled
7. Otherwise: Central analysis in a trusted environment, protected at release

### Decision tree (5 questions; draw it with the current path highlighted)

1. Q14 Is a curator allowed to see the raw records? Unknown stops the tree here. No leads to **Local DP at the source** (central DP excluded, C1). Yes continues.
2. Q1 What is the data for? Share records leads to **Share de-identified** (D1, Y2). Build software leads to **Synthetic data** (Y1). Operations leads to **Care operations** (E2, P3). Statistics or a model continues.
3. Q10 One organization or several? One leads to **Central analysis**, then step 5. Several continues.
4. Q11 May raw records be pooled? Allowed leads to **Central analysis**. Unknown leads to **Needs an answer** (K2) and the tree stops. Prohibited leads to **Federated or MPC** for statistics (F2, K1) or **Federated learning** for a model (F1, A1, M1).
5. Q2 Who sees the results? Unknown stops the tree here. If a model is shared outside, the result is **DP-SGD + membership test** (M1). Internal gives **No output noise** (G1). Public, or ongoing releases, give **Central DP with a budget** (C2, C3, B1). A named partner gives **Cell suppression, DP if results could be combined** (S1, C4).

Every path also gets the governance baseline (G1) and legal pathway review (G2 to G4, LW1 to LW12). A vendor adds E1 to E4. The current implementation draws the tree as a hand-placed SVG with a 760 by 856 viewBox. The node coordinates are in `TN` and `TE` in the source.

### Candidate architectures (side-by-side comparison)

- **Central analysis.** Shown for statistics or a model. It is excluded if there is no curator or pooling is prohibited. It needs information if pooling or the curator is unknown. Otherwise it is viable.
- **Federated or secure computation** (or **Federated learning** for a model). Shown when several organizations are involved. It is not needed if pooling is allowed, needs information if pooling or the adversary model is unknown, and is otherwise viable.
- **Local DP at collection.** Shown for statistics, or whenever the curator answer is not yes. It is viable if there is no curator, needs information if the curator is unknown, and is not needed if the curator is yes.
- **De-identified or synthetic sharing** for share, **Synthetic development environment** for dev, and **Identified operations with controls** for ops.
- **Governed external processing**, shown when there is a vendor. It is excluded if E3 fires, needs information if any `ask` rule fires on `ext`, and is otherwise viable.

## 4. User interface (current implementation; keep the behavior)

- **Header:** a one-paragraph explanation that says no AI makes any recommendation, plus 6 preset buttons and Undo. The hospital case loads by default.
- **Left column:** a stepper with one step per question group (A to E) plus Review. Each group step shows its questions as segmented buttons, with an "N unknown" badge on the step and Social or Legal tags on questions 6, 9, 15, 16, 19, 20 and 21. Questions that are skipped are listed by name.
- **Right column tabs:** Recommendation (architecture name, the layer stack with clickable status chips, a key, and counts); Decision tree (SVG with the current path highlighted, plus a sentence describing the path); Candidate architectures; Technologies (cards grouped by status, each with why it fired, implementation decisions, guarantees and non-guarantees, and accuracy cost; the central DP card holds the noise calculator).
- **"What changed" panel:** after each change it lists the architecture change, candidate and technology status changes, and the rules that started or stopped firing. Changed cards briefly flash, except when reduced motion is set.
- **Lower tabs:** Decision record (with a Copy as text button), Hospital case (a static case description plus a live 22-row walkthrough of answer and rules fed), Design parameters (proposed defaults for the current answers, with a "Proposed default" banner), Open questions, and Rulebook (the full table; rules that fire are highlighted; columns for questions read and source links).
- **Footer:** fictional-data notice, a non-certification notice, legal facts dated Dec 2026, and the source list.
- **Persistence:** answers are saved in `localStorage` under the key `pas4`, wrapped in try/catch.
- **Accessibility and layout:** light and dark themes through CSS `light-dark()`, 40px buttons, visible focus, one column below 960px, and tables that stack below 600px.
- **DP calculator:** a slider for epsilon on a log scale from 0.1 to 10 and an input for the size of the smallest group. Noise standard deviation is √2/ε patients, shown on a rate as 100·√2/(ε·n) percentage points, citing Dwork and Roth (2014), §3.3.

## 5. Decision record sections (built from templates, in this order)

Recommended architecture (by layer) · Candidate architectures · Technologies recommended or conditional (with rule IDs and text) · Legal pathway issues for counsel (rules on `law`) · Excluded or not recommended · Implementation decisions still required (from `guide()`) · Proposed parameter defaults (each tagged "proposed default, team to confirm") · Social considerations (fired rules whose text starts with "Social") · Tradeoffs (other notes plus accuracy costs) · Guarantees and non-guarantees · Open questions · Answers. The record opens with "Draft for expert review. Produced by the written decision tree and rulebook; no AI made or worded any recommendation." It closes with the reviewer list: privacy officer, security architect, legal counsel, domain specialist.

## 6. The hospital case (fictional; must match paper §10)

**Question:** do adults with a chronic condition who take their medication as prescribed have fewer 30-day readmissions and lower total cost of care over the following 12 months?

**Parties:**

- Hospital A, an urban academic medical center: 12,400 eligible patients.
- Hospital B, a community hospital: 7,600 eligible patients. Raw data stays on site.
- The insurer: enrollment, claims, allowed and paid amounts. Its members must be matched to hospital patients, and it may not see hospital records.
- The biotech partner: funds the study and receives aggregates only.

Raw records may not be pooled.

**Cohort:** adults 18 and over, discharged in 2025 with heart failure, type 2 diabetes or hypertension, on at least one maintenance medication. After matching, 9,300 are insurer members (5,800 from Hospital A and 3,500 from Hospital B). Of these, 6,240 are adherent (proportion of days covered at least 0.8) and 3,060 are not. There are two releases. The smallest reported groups are about 100 patients, ages 18 to 34; that band was widened from 18 to 24 after G7 flagged it.

**Fields:**

- Record number, name and date of birth: used for matching only, then replaced by tokens.
- Age, sex and 3-digit ZIP.
- Index admission and discharge dates.
- Diagnosis group.
- Fills and days of supply.
- 30-day readmission flag.
- 12-month allowed amount, from the insurer.

**Four boundary crossings:**

1. Each hospital matches with the insurer by PSI on keyed tokens of name, date of birth and member ID (X1, P1, P4).
2. Each hospital prepares data locally on token-keyed rows; any record-level extract that leaves its custodian is coarsened to k-anonymity (P2, D2, G1).
3. Three-party MPC across Hospital A, Hospital B and the insurer. The data is split by patient across the hospitals and by column with the insurer, so federated analytics cannot do the join (K1, F2, F5).
4. DP noise is added inside MPC before results are opened, then cell suppression applies; only aggregates go to the partner, and parties are screened under the DOJ rule (S1, C4, B1, G8, LW10).

**Answers** (Q1 to Q22): stats, partner, few, moderate, record, **unknown**, medium, yes, yes, multi, prohibited, yes, **unknown**, yes, covered, no, approved (cloud host for the compute nodes, under a BAA; proposed), none, **unknown**, no, yes (the insurer could use results for coverage or pricing), no.

**Expected output:** architecture "Federated or secure computation, protected at release". Exactly three open questions:

- Part 2 records? (G4)
- Legal basis? (G2)
- Could a partner cheat the protocol? (K3)

The full regression table is in Appendix F.

## 7. Proposed parameters (deterministic from answers; always labeled "Proposed default")

The source of truth is `params(a,R)` in Appendix G; a row appears only when its technology is shown. Case values:

- **Pseudonymization:** HMAC-SHA-256, a 256-bit key per project, held by each holder's honest broker.
- **De-identification:** k = 5 under an agreement (11 if public); l = 2 for binary attributes, 3 for multi-valued ones.
- **Cell suppression:** minimum cell 11, plus complementary suppression.
- **Differential privacy:** total ε = 1.0, split 0.5 × 2 releases; Laplace mechanism, δ = 0. Ongoing releases switch to Gaussian with zCDP, ε 1.0 per year. Cost is clipped at $50,000, a cap fixed from public benchmarks. Groups under about 100 patients are not reported.
- **PSI:** on keyed tokens; only the overlap is revealed.
- **MPC:** three-party replicated secret sharing, honest majority, semi-honest, no two parties colluding. Switch to the SPDZ family if a partner may be malicious.
- **Other technologies (not used in the case):** secure aggregation needs 3 or more sites. DP-SGD: ε ≤ 8, δ = 1/(10n), clipping norm 1.0. Synthetic data must pass three tests: distance to the closest real record no smaller than a holdout's, membership-inference AUC ≤ 0.55, and key rates within 5 points.

## 8. Suggested tasks for Claude Code

1. Keep it a single static page. No build step is needed, but splitting it into `rules.js`, `questions.js` and `ui.js` is fine.
2. Add a test file (for example Node with `node:test`) that loads the rule data and checks Appendix F for every preset. Add the one-answer tests too:
   - Case with pooling allowed: architecture becomes Central analysis, and MPC becomes Not recommended (K4).
   - Case with results going public: central DP goes from Conditional to Recommended (C2).
   - Case with the curator answer no: central DP becomes Excluded (C1) and local DP Recommended (L1).
   - Case with the state answer yes: LW4, LW11 and LW12 start firing.
3. Add an "Export rulebook as CSV" button that copies the CSV to the clipboard. Downloads are blocked in the claude.ai artifact viewer, so use copy instead.
4. Do not change rule IDs, question order or question ids. The paper cites them.

---

## Appendix A. The 22 questions

| # | Group | id | Question | Options (value: label) | Shown when | Tag |
|---|---|---|---|---|---|---|
| 1 | A. Purpose and output | `goal` | What will the data be used for? | `stats`: Statistics or research tables; `model`: Train a predictive model; `share`: Share records with another party; `dev`: Build or test software; `ops`: Patient care or payment operations | always |  |
| 2 | A. Purpose and output | `recip` | Who will see the results? | `internal`: Internal team only; `partner`: A named partner under agreement; `public`: The public; `unknown`: Unknown | always |  |
| 3 | A. Purpose and output | `rel` | How often will results be released? | `once`: Once; `few`: A few planned releases; `ongoing`: Ongoing or on demand; `unknown`: Unknown | always |  |
| 4 | A. Purpose and output | `acc` | How precise must the results be? | `high`: High: decisions hinge on small differences; `moderate`: Moderate; `explore`: Exploratory | always |  |
| 5 | B. The data | `form` | What form of data does the work need? | `ident`: Records with identifiers; `record`: Records without direct identifiers; `agg`: Aggregates only | always |  |
| 6 | B. The data | `prot` | Does it include specially protected records? | `yes`: Yes; `no`: No; `unknown`: Unknown | always | Legal |
| 7 | B. The data | `small` | How small is the smallest group you must report on? | `large`: Over 1,000 patients; `medium`: 100 to 1,000; `small`: Under 100; `unknown`: Unknown | always |  |
| 8 | B. The data | `multi` | Can one patient appear many times? | `yes`: Yes; `no`: No; `unknown`: Unknown | always |  |
| 9 | B. The data | `subgrp` | Are results needed for small or marginalized subgroups? | `yes`: Yes; `no`: No | always | Social |
| 10 | C. Parties and trust | `orgs` | How many organizations hold the data? | `one`: One; `multi`: Two or more | always |  |
| 11 | C. Parties and trust | `pool` | May raw records be pooled in one place? | `allowed`: Allowed under agreement; `prohibited`: Prohibited; `unknown`: Unknown | `a=>a.orgs==='multi'` |  |
| 12 | C. Parties and trust | `link` | Must records about the same patient be matched across organizations? | `yes`: Yes; `no`: No; `unknown`: Unknown | `a=>a.orgs==='multi'` |  |
| 13 | C. Parties and trust | `adv` | How far do the parties trust each other to follow protocol? | `semi`: Honest but curious; `malicious`: Possibly malicious; `unknown`: Unknown | `a=>a.orgs==='multi'` |  |
| 14 | C. Parties and trust | `curator` | Is there a curator allowed to see the raw records? | `yes`: Yes; `no`: No; `unknown`: Unknown | always |  |
| 15 | D. Legal setting and vendors | `entity` | What kind of organization collects or holds the data? | `covered`: HIPAA covered entity or its business associate; `app`: Health app or company outside HIPAA; `mixed`: Both kinds are involved; `unknown`: Unknown | always | Legal |
| 16 | D. Legal setting and vendors | `state` | Do patients live in states with their own health-data laws? | `yes`: Yes; `no`: No; `unknown`: Unknown | always | Legal |
| 17 | D. Legal setting and vendors | `extp` | Will a third-party service receive the data? | `none`: No; `approved`: Yes, approved under agreement; `unknown`: Yes, authorization unknown | always |  |
| 18 | D. Legal setting and vendors | `ret` | Does that service retain inputs or reuse them? | `none`: No retention or reuse; `retains`: Retains or reuses; `unknown`: Unknown | `a=>a.extp!=='none'` |  |
| 19 | E. Legal basis and social | `basis` | What is the legal basis for this use? | `consent`: Patient authorization; `waiver`: IRB or privacy board waiver; `lds`: Limited data set under a data use agreement; `deid`: De-identified data only; `unknown`: Unknown | always | Legal |
| 20 | E. Legal basis and social | `notice` | Have patients been told about this use? | `yes`: Yes; `no`: No; `unknown`: Unknown | always | Social |
| 21 | E. Legal basis and social | `reuse` | Could any party use the data or results to make decisions about individual patients? | `yes`: Yes, it is possible; `no`: No; `unknown`: Unknown | always | Social |
| 22 | E. Legal basis and social | `verify` | Must outsiders verify results without seeing data? | `yes`: Yes; `no`: No | always |  |

## Appendix B. Technologies (17 status cards)

| id | Name | Family | Layer | Accuracy cost | Guarantees | Does not guarantee |
|---|---|---|---|---|---|---|
| `gov` | Governance baseline | Law and governance | Governance | none: No effect on results, though consent opt-outs can shift who is included. | Accountability: who may do what, for which purpose, with an audit trail. | Does not change what the data itself reveals. |
| `law` | Legal pathway review | Law and governance | Governance | none: No direct effect; a de-identification route can remove dates or ZIP detail the analysis needs. | Names which laws apply and which route makes the use lawful, for counsel to confirm. | Not legal advice and not a compliance finding. |
| `ext` | Vendor controls | Law and governance | Governance | none: No effect on results. | Contractual limits on what a vendor may keep or reuse. | Relies on the vendor honoring the contract. |
| `pseudo` | Pseudonymization (keyed tokens) | Anonymization | Inputs | none: Joins and analysis work unchanged. | Removes direct identifiers from working copies. | Still PHI: re-identifiable with the key or enough quasi-identifiers. |
| `deid` | De-identification and k-anonymity | Anonymization | Inputs | lossy: Generalization and suppression cost detail; keep fine-grained only what the analysis needs. | Each record blends into a group of at least k on its quasi-identifiers. | No formal guarantee against outside data; weakens with every additional release. |
| `sdc` | Cell suppression (disclosure control) | Anonymization | Outputs | lossy: Suppressed cells are lost and merged groups lose detail. | No published cell describes a handful of people. | Rule-based; catches known patterns, not every inference. |
| `cdp` | Differential privacy (central) | Differential privacy | Outputs | lossy: Fixed-size noise: negligible for large groups, severe for small ones. | Each released number changes very little whether or not any one patient is included. | Protects released outputs only, not data inside the trusted environment. |
| `ldp` | Differential privacy (local) | Differential privacy | Inputs | lossy: Very large noise per person; needs huge populations. | The collector never sees any individual's true answer. | Weak accuracy except at very large scale. |
| `budget` | Privacy budget and composition | Differential privacy | Outputs | lossy: Fewer, planned releases leave more budget, and less noise, for each. | Total privacy loss across releases stays under an agreed limit. | Only covers releases the ledger knows about. |
| `dpsgd` | DP model training (DP-SGD) | Differential privacy | Outputs | lossy: Lower model accuracy, worst on rare groups. | The released model cannot depend much on any one patient. | Does not make the training data itself safe to share. |
| `psi` | Private set intersection and linkage | Cryptography | Linkage | none: Exact matching; errors come from the data, not the privacy. | Neither party learns about the other's non-matching records. | Reveals who matched, and the overlap size. |
| `mpc` | Secure multi-party computation | Cryptography | Computation | none: Exact results; the cost is computation and engineering. | Parties compute a joint result without seeing each other's inputs. | The result itself can still disclose; protect outputs separately. |
| `he` | Homomorphic encryption | Cryptography | Computation | none: Exact arithmetic, but only some operations are practical. | Computation on data that stays encrypted. | Whoever decrypts sees the result; heavy computation. |
| `zkp` | Zero-knowledge proofs | Cryptography | Outputs | none: No effect on results. | Outsiders can verify a claim without seeing the data. | Proves correctness, not privacy of the output. |
| `fl` | Federated learning and analytics | Additional technology | Computation | indirect: Exact in principle; different patient mixes by site can bias a pooled model. | Records never leave each site. | Updates and models can still leak without further protection. |
| `secagg` | Secure aggregation | Additional technology | Computation | none: The sum is exact. | The coordinator sees only the sum of updates. | With two sites, the sum minus your own reveals the other. |
| `synth` | Synthetic data | Additional technology | Outputs | lossy: Fidelity loss; fine for building and testing, not final estimates. | Development without real patient records. | Not private by definition: generators can memorize rare patients. |

## Appendix C. The rulebook (67 rules)

Status values: `req` Required, `rec` Recommended, `cond` Conditional, `alt` Alternative, `ask` Needs an answer, `excl` Excluded, `notrec` Not recommended, `note` adds guidance without changing a status. `dpOn(a)` is defined in section 5.

| Rule | Tech | Status | Condition (exact) | If (plain English) | Then (output text) | Questions read | Sources |
|---|---|---|---|---|---|---|---|
| G1 | `gov` | req | `true` | Always | Minimization, access control, audit logging and retention limits apply to every use. | all | S6, C |
| G2 | `law` | ask | `a.basis==='unknown'` | Legal basis is unknown | Nothing moves until authorization, a waiver, a limited data set agreement or a de-identification route is established. | 19 | S13 |
| G3 | `law` | req | `a.prot==='yes'` | Specially protected records are included | Substance use disorder records fall under 42 CFR Part 2 (2024 rule, compliance since Feb 16, 2026): consent or the research exception, and no use in proceedings against the patient without consent or a court order. Check state rules for HIV, mental health and genetic data; the 2024 HIPAA reproductive-health amendments were vacated in June 2025, so state law now carries most of that protection. | 6 | S7, S18 |
| G4 | `law` | ask | `a.prot==='unknown'` | Unknown whether protected records are included | Check before querying; Part 2 and state-protected categories carry stricter rules. | 6 | S7 |
| G5 | `gov` | req | `a.orgs==='multi'` | Two or more organizations hold data | Data use agreements with every party, naming purpose, permitted outputs, no re-identification and no onward sharing. | 10 | S13, S3 |
| G6 | `gov` | note | `a.notice!=='yes'` | Patients have not been told, or it is unknown | Social: publish a plain-language notice of the use; lawful is not the same as expected. | 20 | S6 |
| G7 | `gov` | note | `a.subgrp==='yes'` | Results needed for small or marginalized subgroups | Social: noise and suppression erase small groups first; agree with affected communities how subgroup results are handled before release. | 9 | C |
| G8 | `gov` | req | `a.reuse==='yes'` | A party could use data or results to make decisions about individual patients | Social and legal: agreements forbid individual-level use (coverage, pricing, marketing) and re-identification; that party receives aggregates only. | 21 | S13, C |
| G9 | `gov` | ask | `a.reuse==='unknown'` | Unknown whether results could drive individual decisions | Ask each party how it will use results before deciding what it receives. | 21 | C |
| LW1 | `law` | req | `a.entity==='covered'\|\|a.entity==='mixed'` | A HIPAA covered entity or business associate is involved | HIPAA Privacy Rule applies. Research needs one route: authorization (45 CFR 164.508), IRB or privacy board waiver (164.512(i)), limited data set with a data use agreement (164.514(e)), or de-identification (164.514(b)). Minimum necessary applies except under authorization. | 15 | S13 |
| LW2 | `law` | req | `a.entity==='app'\|\|a.entity==='mixed'` | A health app or other company outside HIPAA is involved | HIPAA likely does not apply; the FTC Act and the FTC Health Breach Notification Rule (16 CFR Part 318, amended 2024) do. Sharing health data without the user's authorization counts as a breach that must be reported. | 15 | S14 |
| LW3 | `law` | ask | `a.entity==='unknown'` | Unknown what kind of organization holds the data | Whether HIPAA or the FTC sets the rules depends on this answer. | 15 | S13, S14 |
| LW4 | `law` | req | `a.state==='yes'` | Patients live in states with their own health-data laws | Check state law: Washington's My Health My Data Act (consent to collect, separate consent to share, private right of action), Nevada SB 370, Connecticut's geofencing ban, California's CMIA. Some exempt HIPAA entities, others only PHI. | 16 | S15, S16 |
| LW5 | `law` | ask | `a.state==='unknown'` | Unknown where patients live | State law may add consent duties; confirm the states before collection or sharing. | 16 | S16 |
| LW6 | `law` | note | `a.basis==='lds'` | Limited data set chosen as the legal basis | A limited data set keeps dates, city, state and ZIP, so it is still PHI: it may go only to a recipient bound by a data use agreement, never to the public. | 19 | S13, S1 |
| LW7 | `law` | note | `a.basis==='deid'` | De-identified data only | De-identified data leaves HIPAA, but Safe Harbor drops dates to the year; if the analysis needs dates or 12-month windows, use Expert Determination. State law and agreements still apply. | 19 | S1 |
| LW8 | `law` | note | `a.basis==='waiver'` | IRB or privacy board waiver | The waiver needs minimal risk, a plan to protect and destroy identifiers, and a finding that the research is impracticable without the waiver and the PHI. | 19 | S13 |
| LW9 | `law` | note | `(a.entity==='covered'\|\|a.entity==='mixed')&&a.form!=='agg'` | A HIPAA entity holds electronic records | The HIPAA Security Rule overhaul proposed in January 2025 (encryption, multi-factor authentication, asset inventory) is not final; designing to it now is good practice. | 5, 15 | S17 |
| LW10 | `law` | req | `a.form!=='agg'&&(a.orgs==='multi'\|\|a.extp!=='none'\|\|a.goal==='share')` | Record-level data reaches another organization, vendor or partner | National security screen: the DOJ bulk sensitive data rule (28 CFR Part 202, in force since April 8, 2025) restricts access to health data on more than 10,000 US persons by countries of concern (China including Hong Kong and Macau, Cuba, Iran, North Korea, Russia, Venezuela) or entities they own or control, even when the data is de-identified or pseudonymized. Screen every vendor, partner and their staff for such links before access. | 1, 5, 10, 17 | S19 |
| LW11 | `law` | req | `a.state==='yes'&&(a.goal==='share'\|\|['partner','public'].includes(a.recip))` | Patients live in states with their own laws, and data or results leave the holders | Re-identification bans: if patients include California residents, contracts that sell, license or disclose de-identified patient data must forbid re-identification and onward disclosure, and the privacy policy must name the de-identification method (Civil Code 1798.146 to 1798.148). Texas also bans re-identification (Health and Safety Code ch. 181). | 1, 2, 16 | S21, S16 |
| LW12 | `law` | req | `a.state==='yes'&&a.form!=='agg'&&(a.extp!=='none'\|\|a.orgs==='multi')` | Patients live in states with their own laws, and records are hosted by a vendor or another organization | Data location: if patients include Texas residents, Texas SB 1188 requires electronic health records to be stored in the United States from January 1, 2026; keep cloud regions, backups and MPC or federated nodes in the US. | 5, 10, 16, 17 | S20 |
| E1 | `ext` | ask | `a.extp==='unknown'` | A third party will receive data and authorization is unknown | Treat as blocked, not allowed, until authorization is confirmed. | 17 | S3 |
| E2 | `ext` | req | `a.extp==='approved'` | An approved third party will receive data | Business associate agreement (45 CFR 164.504(e)) where a HIPAA entity is involved, no-retention and no-reuse terms, minimum necessary content. A cloud host storing encrypted PHI is still a business associate. | 17 | S13, S3 |
| E3 | `ext` | excl | `a.extp!=='none'&&a.ret==='retains'&&a.form!=='agg'` | The service retains or reuses inputs and records are involved | Exclude sending patient-level data to this service; send aggregates or synthetic data, or change vendor. | 5, 17, 18 | S3 |
| E4 | `ext` | ask | `a.extp!=='none'&&a.ret==='unknown'` | Third-party retention terms are unknown | Ask before sending anything; make no privacy claim about the vendor until known. | 17, 18 | S3 |
| P1 | `pseudo` | rec | `a.form!=='agg'&&(a.orgs==='multi'\|\|a.goal==='share'\|\|a.link==='yes')` | Records are used and more than one party or a match is involved | Replace identifiers with keyed tokens before data leaves its holder. | 1, 5, 10, 12 | S1, C |
| P2 | `pseudo` | rec | `a.form!=='agg'&&['stats','model','dev'].includes(a.goal)` | Records are used for statistics, modeling or development | Analysis copies carry study tokens, not names or record numbers. | 1, 5 | C |
| P4 | `pseudo` | rec | `a.form!=='agg'&&(a.orgs==='multi'\|\|a.goal==='share'\|\|a.link==='yes')` | Keyed tokens are used to share or match records | Key custody: the data holders or a contracted honest broker keep the key, never the recipient or the analysis party. An unkeyed hash of identifiers is still an identifier under Safe Harbor, and Expert Determination accepts hash-derived codes only when the key is not disclosed. | 1, 5, 10, 12 | S1 |
| P3 | `pseudo` | cond | `a.goal==='ops'` | Operations need identified records | Keep identifiers in operational systems; pseudonymize any secondary analysis copy. | 1 | C |
| D1 | `deid` | rec | `a.goal==='share'&&a.recip!=='internal'` | Records will be shared with another party | De-identify (HIPAA Safe Harbor or Expert Determination) and check k-anonymity before sharing. | 1, 2 | S1, C |
| D2 | `deid` | rec | `a.form==='record'&&['stats','model'].includes(a.goal)` | Record-level data enters an analysis environment | Generalize quasi-identifiers and check k-anonymity before analysts see rows. | 1, 5 | S1, C |
| D3 | `deid` | note | `a.goal==='stats'&&a.recip==='public'` | Statistics go to the public | k-anonymity alone is not enough for public statistics: it breaks under repeated releases. See differential privacy. | 1, 2 | C |
| D4 | `deid` | note | `a.prot==='yes'` | Protected records are included | Add l-diversity on the protected attribute so no group shares one sensitive value. | 6 | C |
| S1 | `sdc` | rec | `a.goal==='stats'&&['partner','public'].includes(a.recip)` | Tables leave the organization | Suppress small cells, with complementary suppression, and log releases. | 1, 2 | S8, C |
| S2 | `sdc` | note | `a.small==='small'` | Smallest reporting group is under 100 | Expect heavy suppression; widen groups before release. | 7 | S8 |
| C1 | `cdp` | excl | `a.curator==='no'` | No curator is allowed to see the raw records | Central DP needs a trusted curator; use local DP instead. | 14 | C, S4 |
| C2 | `cdp` | rec | `a.curator!=='no'&&a.goal==='stats'&&a.recip==='public'` | Statistics are released to the public | Add calibrated noise to every released number. | 1, 2, 14 | C, S4 |
| C3 | `cdp` | rec | `a.curator!=='no'&&a.goal==='stats'&&a.rel==='ongoing'&&a.recip!=='internal'` | Statistics are released repeatedly outside the organization | Repeated releases need DP and a budget; table-by-table checks do not compose. | 1, 2, 3, 14 | C, S4 |
| C4 | `cdp` | cond | `a.curator!=='no'&&a.goal==='stats'&&a.recip==='partner'&&a.rel!=='ongoing'` | A few releases go to a named partner | DP is advisable if the partner could combine results with outside data; decide with the privacy officer. | 1, 2, 3, 14 | C, S4 |
| C5 | `cdp` | ask | `a.curator!=='no'&&a.goal==='stats'&&a.recip==='unknown'` | The output audience is unknown | Who sees the results decides whether DP is needed. | 1, 2, 14 | C |
| C6 | `cdp` | note | `a.goal==='stats'&&a.small==='small'&&a.acc==='high'` | Small groups and high precision are both required | Tension: DP noise will dominate small groups at any meaningful epsilon. Widen groups or accept less precision. | 1, 4, 7 | C, S4 |
| C7 | `cdp` | cond | `a.goal==='share'&&a.recip!=='internal'` | Records are to be shared externally | Consider releasing DP statistics or DP synthetic data instead of records. | 1, 2 | C |
| C8 | `cdp` | ask | `a.curator==='unknown'` | Unknown whether a curator may see the raw records | Central or local DP depends on this answer. | 14 | C |
| L1 | `ldp` | rec | `a.curator==='no'` | No curator is allowed to see the raw records | Each person randomizes their own answer before it is sent. | 14 | C |
| L2 | `ldp` | notrec | `a.curator==='yes'` | A trusted curator already holds the data | Local noise costs far more accuracy than central DP for no added protection here. | 14 | C |
| B1 | `budget` | rec | `dpOn(a)` | Any DP release is recommended or conditional | Set a total epsilon, split it across planned releases, and record each release. | 1, 2, 3, 14 | C, S4 |
| B2 | `budget` | note | `dpOn(a)&&a.rel==='ongoing'` | Releases are ongoing | No automatic budget resets; a reset needs a documented decision, and losses on the same patients still add up. | 1, 2, 3, 14 | C |
| M1 | `dpsgd` | rec | `a.goal==='model'&&a.recip!=='internal'` | A trained model leaves the organization | Train with DP-SGD and test for membership inference before release. | 1, 2 | C, S3 |
| M2 | `dpsgd` | cond | `a.goal==='model'&&a.recip==='internal'` | A model is trained for internal use | Consider DP-SGD if the model could later be shared or queried by outsiders. | 1, 2 | C |
| X1 | `psi` | rec | `a.orgs==='multi'&&a.link==='yes'` | Records must be matched across organizations | Match with PSI or keyed-hash linkage so non-matching patients stay hidden. | 10, 12 | C, S2 |
| X2 | `psi` | ask | `a.orgs==='multi'&&a.link==='unknown'` | Unknown whether matching is needed | Do not assume linkage; it adds risk. | 10, 12 | C |
| K1 | `mpc` | cond | `a.orgs==='multi'&&a.pool==='prohibited'&&a.goal==='stats'` | Several organizations need joint statistics and pooling is prohibited | Compute jointly on secret shares. Needed when the analysis joins one organization's values to another's patients, or when too few parties take part to hide one party's contribution; depends on the adversary model. | 1, 10, 11 | C, S2 |
| K2 | `mpc` | ask | `a.orgs==='multi'&&a.pool==='unknown'` | Pooling permission is unknown | This answer decides between central analysis and MPC or federation. | 10, 11 | C |
| K3 | `mpc` | ask | `a.orgs==='multi'&&a.pool==='prohibited'&&a.adv==='unknown'&&a.goal==='stats'` | Joint computation is needed and the adversary model is unknown | Choose honest-but-curious or malicious security before choosing a protocol: could a partner cheat the protocol? | 1, 10, 11, 13 | C |
| K4 | `mpc` | notrec | `a.orgs==='multi'&&a.pool==='allowed'` | Pooling into a trusted environment is allowed | MPC adds cost without benefit when one trusted party may hold the data. | 10, 11 | C |
| H1 | `he` | alt | `a.orgs==='multi'&&a.pool==='prohibited'&&a.goal==='stats'` | Joint statistics, pooling prohibited | For simple sums and averages, additively homomorphic encryption is an alternative to MPC. | 1, 10, 11 | C, S2 |
| F1 | `fl` | rec | `a.goal==='model'&&a.orgs==='multi'&&a.pool==='prohibited'` | Several organizations train a model and pooling is prohibited | Train federated: each site trains locally and shares updates. | 1, 10, 11 | C, S3 |
| F2 | `fl` | cond | `a.goal==='stats'&&a.orgs==='multi'&&a.pool==='prohibited'` | Several organizations need statistics and pooling is prohibited | Federated analytics: each site computes its own aggregates, combined centrally or with MPC. | 1, 10, 11 | C |
| F3 | `fl` | alt | `a.goal==='model'&&a.orgs==='multi'&&a.pool==='allowed'` | Several organizations train a model and pooling is allowed | Central training in a trusted environment is simpler; federation stays an option. | 1, 10, 11 | C |
| F4 | `fl` | ask | `a.orgs==='multi'&&a.pool==='unknown'&&['stats','model'].includes(a.goal)` | Pooling permission is unknown | Federation is only needed if pooling is prohibited. | 1, 10, 11 | C |
| F5 | `fl` | note | `a.goal==='stats'&&a.orgs==='multi'&&a.pool==='prohibited'&&a.link==='yes'` | Federated statistics and records must be matched across organizations | Federated analytics alone cannot join one organization's values to another's patients; the join needs PSI plus MPC. | 1, 10, 11, 12 | C |
| A1 | `secagg` | rec | `a.goal==='model'&&a.orgs==='multi'&&a.pool==='prohibited'` | Federated training is recommended | Mask site updates so the coordinator sees only their sum. | 1, 10, 11 | C |
| A2 | `secagg` | ask | `a.goal==='model'&&a.orgs==='multi'&&a.pool==='prohibited'&&a.adv==='unknown'` | Federated training and the adversary model is unknown | Decide whether sites are honest but curious or possibly malicious: malicious sites can poison updates, which secure aggregation alone does not stop. | 1, 10, 11, 13 | C |
| Y1 | `synth` | rec | `a.goal==='dev'` | The goal is building or testing software | Use synthetic data that passes disclosure tests; keep real records out of development. | 1 | C, S3 |
| Y2 | `synth` | alt | `a.goal==='share'&&a.recip!=='internal'` | Records are to be shared externally | Share tested synthetic data instead of real records where the use allows. | 1, 2 | C |
| Y3 | `synth` | notrec | `a.goal==='stats'` | The goal is final statistics | Synthetic data loses fidelity; do not base final estimates on it. | 1 | C |
| Z1 | `zkp` | cond | `a.verify==='yes'` | Outsiders must verify results without seeing data | Zero-knowledge proofs for specific claims; practical for simple statements only. | 22 | C |

## Appendix D. Sources

- **C**: ORCS 4201 course material
- **S1**: HHS, Guidance on de-identification of PHI under HIPAA <https://www.hhs.gov/hipaa/for-professionals/special-topics/de-identification/index.html>
- **S2**: UK Government, PETs Adoption Guide <https://www.gov.uk/data-ethics-guidance/privacy-enhancing-technologies-adoption-guide>
- **S3**: ICO, Privacy-enhancing technologies guidance <https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/privacy-enhancing-technologies>
- **S4**: OpenDP, Typical workflow <https://docs.opendp.org/en/stable/getting-started/typical-workflow.html>
- **S5**: LINDDUN privacy threat modeling <https://linddun.org/>
- **S6**: NIST Privacy Framework <https://www.nist.gov/privacy-framework>
- **S7**: HHS, Fact sheet: 42 CFR Part 2 final rule (compliance date Feb 16, 2026) <https://www.hhs.gov/hipaa/for-professionals/regulatory-initiatives/fact-sheet-42-cfr-part-2-final-rule/>
- **S8**: ResDAC, CMS cell size suppression policy <https://resdac.org/articles/cms-cell-size-suppression-policy>
- **S9**: TNO, PET decision tree <https://www.tno.nl/en/digital/data-sharing/privacy-enhancing-technologies/pet-decision-tree/>
- **S12**: Dwork and Roth, The Algorithmic Foundations of Differential Privacy (2014) <https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf>
- **S13**: HHS, Research and the HIPAA Privacy Rule <https://www.hhs.gov/hipaa/for-professionals/special-topics/research/index.html>
- **S14**: FTC, Complying with the Health Breach Notification Rule (amended 2024) <https://www.ftc.gov/business-guidance/resources/complying-ftcs-health-breach-notification-rule-0>
- **S15**: Future of Privacy Forum, consumer health data laws compared (WA, CT, NY) <https://fpf.org/wp-content/uploads/2025/02/FPF_Health-Comparison-Chart-NY_WA_CT.pdf>
- **S16**: Nixon Peabody, The growing reach of state health privacy laws (Aug 2026) <https://www.nixonpeabody.com/insights/articles/2026/08/31/when-hipaa-compliance-isnt-enough-the-growing-reach-of-state-health-privacy-laws>
- **S17**: HHS, HIPAA regulatory initiatives (Security Rule proposal, Jan 2025) <https://www.hhs.gov/hipaa/for-professionals/regulatory-initiatives>
- **S18**: Holland & Knight, HIPAA reproductive health rule vacated nationally (June 2025) <https://www.hklaw.com/en/insights/publications/2025/06/hipaas-reproductive-health-rule-is-vacated-nationally>
- **S19**: US Department of Justice, Data Security Program (28 CFR Part 202) <https://www.justice.gov/nsd/data-security>
- **S20**: Hall Render, Texas law on EHR data localization (SB 1188) <https://hallrender.com/2025/08/19/new-texas-law-on-ehr-data-localization-and-ai/>
- **S21**: California Civil Code 1798.146 to 1798.148 (de-identified patient information)

## Appendix E. Example presets (answer sets)

| Preset | Description | `goal` | `recip` | `rel` | `acc` | `form` | `prot` | `small` | `multi` | `subgrp` | `orgs` | `pool` | `link` | `adv` | `curator` | `entity` | `state` | `extp` | `ret` | `basis` | `notice` | `reuse` | `verify` |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Multi-site hospital study | Two hospitals and an insurer study whether medication adherence lowers readmissions and cost; aggregate results go to a biotech partner. This is the case study (see the Hospital case tab). | stats | partner | few | moderate | record | unknown | medium | yes | yes | multi | prohibited | yes | unknown | yes | covered | no | approved | none | unknown | no | yes | no |
| Public quality dashboard | One hospital publishes readmission rates by unit and demographic group on its website, refreshed monthly. | stats | public | ongoing | moderate | agg | no | small | yes | yes | one | allowed | no | semi | yes | covered | no | none | none | deid | yes | no | yes |
| Cross-hospital risk model | Three hospitals train a 30-day readmission model together and share it with a partner, without pooling records. | model | partner | once | high | record | no | large | yes | yes | multi | prohibited | no | unknown | yes | covered | no | none | none | waiver | yes | no | no |
| Claims data for a startup | An insurer wants a software startup to build a claims-review prototype using realistic data. | dev | partner | once | explore | record | unknown | large | yes | no | one | allowed | no | semi | yes | covered | unknown | approved | retains | unknown | no | no | no |
| Health app symptom survey | A consumer health app collects symptom reports directly from users in Washington and other states for population trends; users do not want the company to see true answers. | stats | internal | ongoing | moderate | agg | yes | large | yes | no | one | allowed | no | semi | no | app | yes | none | none | consent | yes | unknown | no |
| Transcription vendor | A clinic sends visit recordings to a cloud transcription service that drafts clinical notes for patient care. | ops | internal | ongoing | high | ident | yes | large | yes | no | one | allowed | no | semi | yes | covered | unknown | approved | unknown | consent | no | no | no |

## Appendix F. Expected results for the hospital case (use as a regression test)

Technology statuses:

- Governance baseline (`gov`): **Required**
- Legal pathway review (`law`): **Needs an answer**
- Vendor controls (`ext`): **Required**
- Pseudonymization (keyed tokens) (`pseudo`): **Recommended**
- De-identification and k-anonymity (`deid`): **Recommended**
- Cell suppression (disclosure control) (`sdc`): **Recommended**
- Differential privacy (central) (`cdp`): **Conditional**
- Differential privacy (local) (`ldp`): **Not recommended**
- Privacy budget and composition (`budget`): **Recommended**
- DP model training (DP-SGD) (`dpsgd`): **Not relevant here**
- Private set intersection and linkage (`psi`): **Recommended**
- Secure multi-party computation (`mpc`): **Needs an answer**
- Homomorphic encryption (`he`): **Alternative**
- Zero-knowledge proofs (`zkp`): **Not relevant here**
- Federated learning and analytics (`fl`): **Conditional**
- Secure aggregation (`secagg`): **Not relevant here**
- Synthetic data (`synth`): **Not recommended**

Rules that fire: G1, G2, G4, G5, G6, G7, G8, LW1, LW9, LW10, E2, P1, P2, P4, D2, S1, C4, L2, B1, X1, K1, K3, H1, F2, F5, Y3

Proposed parameter rows for the case:

| Area | Parameter | Proposed default | Why |
|---|---|---|---|
| Pseudonymization | Token scheme and key custody | HMAC-SHA-256 with a 256-bit key per project, held by each data holder's honest broker; never given to the recipient | Keyed, so tokens cannot be brute-forced; per project, so they cannot be joined across projects (P4) |
| De-identification | k (minimum group size on quasi-identifiers) | k = 5 inside the enclave or under an agreement; 11 for anything public | 5 is common under a data use agreement; 11 matches the CMS small-cell threshold |
| De-identification | l (distinct sensitive values per group) | l = 2 for yes/no attributes, l = 3 for multi-valued ones | Stops a whole group sharing one diagnosis |
| Cell suppression | Minimum cell size | Suppress counts of 1 to 10 (report 11 or more), plus complementary suppression | CMS cell-size policy |
| Differential privacy | Total epsilon | ε = 1.0 in total, split 0.5 per release across 2 planned releases | Within the range of published deployments; gives about ±1.4 points on a rate for a group of 100 at ε = 1 (±2.8 at ε = 0.5) |
| Differential privacy | Mechanism and δ | Laplace, δ = 0 (pure DP) | Laplace is simplest for a few releases; Gaussian composes better over many |
| Differential privacy | Contribution caps | Each patient contributes one row; 12-month cost clipped at a cap fixed in advance from public benchmarks (for example $50,000) | Bounds sensitivity; the cap must not be computed from the data |
| Differential privacy | Precision floor | Do not report groups under about 100 patients; widen bands instead | At ε = 0.5, √2 ÷ (ε × 100) ≈ ±2.8 points on a rate; smaller groups exceed a ±3 point target |
| Linkage | Protocol | PSI between each data holder and the other party on keyed tokens of name, date of birth and member ID (labeled PSI if attributes must travel); only the overlap is revealed | Matched patients are found without revealing non-members |
| MPC | Parties and adversary model | Three-party replicated secret sharing (for example the two hospitals and the insurer), honest majority, semi-honest, no two parties colluding; DP noise added inside the protocol before results are opened | Three holders allow an honest majority, the cheapest secure setting; move to malicious security if a partner could cheat |

Statuses for every preset (regression table):

| Tech | Multi-site hospital study | Public quality dashboard | Cross-hospital risk model | Claims data for a startup | Health app symptom survey | Transcription vendor |
|---|---|---|---|---|---|---|
| Governance baseline | Required | Required | Required | Required | Needs an answer | Required |
| Legal pathway review | Needs an answer | Required | Required | Needs an answer | Required | Needs an answer |
| Vendor controls | Required | Not relevant here | Not relevant here | Excluded | Not relevant here | Needs an answer |
| Pseudonymization (keyed tokens) | Recommended | Not relevant here | Recommended | Recommended | Not relevant here | Conditional |
| De-identification and k-anonymity | Recommended | Not relevant here | Recommended | Not relevant here | Not relevant here | Not relevant here |
| Cell suppression (disclosure control) | Recommended | Recommended | Not relevant here | Not relevant here | Not relevant here | Not relevant here |
| Differential privacy (central) | Conditional | Recommended | Not relevant here | Not relevant here | Excluded | Not relevant here |
| Differential privacy (local) | Not recommended | Not recommended | Not recommended | Not recommended | Recommended | Not recommended |
| Privacy budget and composition | Recommended | Recommended | Recommended | Not relevant here | Recommended | Not relevant here |
| DP model training (DP-SGD) | Not relevant here | Not relevant here | Recommended | Not relevant here | Not relevant here | Not relevant here |
| Private set intersection and linkage | Recommended | Not relevant here | Not relevant here | Not relevant here | Not relevant here | Not relevant here |
| Secure multi-party computation | Needs an answer | Not relevant here | Not relevant here | Not relevant here | Not relevant here | Not relevant here |
| Homomorphic encryption | Alternative | Not relevant here | Not relevant here | Not relevant here | Not relevant here | Not relevant here |
| Zero-knowledge proofs | Not relevant here | Conditional | Not relevant here | Not relevant here | Not relevant here | Not relevant here |
| Federated learning and analytics | Conditional | Not relevant here | Recommended | Not relevant here | Not relevant here | Not relevant here |
| Secure aggregation | Not relevant here | Not relevant here | Needs an answer | Not relevant here | Not relevant here | Not relevant here |
| Synthetic data | Not recommended | Not recommended | Not relevant here | Recommended | Not recommended | Not relevant here |

## Appendix G. Current source code

The whole tool is one self-contained HTML file, with inline CSS and JS and no dependencies except Google Fonts. It is the same file as `privacy-architecture-studio.html` in this folder. The `guide()` function holds the implementation-guidance text, and `params()` holds the proposed defaults.

````html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Privacy Architecture Studio</title>
<meta name="claude:search" content="A rule-based decision tool for choosing privacy technologies for patient, clinical, medication and insurance data. Answer 22 multiple-choice questions in five groups and a written rulebook and decision tree recommend an architecture, legal pathway issues and implementation parameters, with a bullet decision record. Includes a preloaded multi-site hospital research case with a full walkthrough.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,600&display=swap" rel="stylesheet">
<style>
/* VOICE work: a privacy review board's decision worksheet, calm and exact
   IDEA an intake form clipped to a recommendation sheet, with the decision tree and rulebook behind it
   PICTURE the drawn architecture stack and the decision tree with the current path lit
   COLOUR white ground, ink, one blue accent for questions and the live path, red for exclusions only
   TYPE Source Serif 4 display + Inter
   LAYOUT laptop: stepper questionnaire left, tabbed results right; record, case, parameters and rulebook below. Phone: stacked */
:root{color-scheme:light dark;--bg:light-dark(#fff,#10191e);--ink:light-dark(#121212,#e8edf0);--mut:light-dark(#5b636a,#9caab2);--panel:light-dark(#eef3f6,#17242c);--card:light-dark(#fff,#131f26);--rule:light-dark(#d3dce1,#2b3a43);--red:light-dark(#c8102e,#ff6a5f);--redbg:light-dark(#fdecee,#3a1a1c);--acc:light-dark(#1f5f9e,#7fb6ec);--accbg:light-dark(#e7f0f9,#16283a);--good:light-dark(#2b8a3e,#69db7c);--warn:light-dark(#b35c00,#ffa94d);--soc:light-dark(#7a3e9d,#d0a2ee);--socbg:light-dark(#f4ecf9,#2a1d33)}
:root[data-theme=light]{color-scheme:light}
:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html,body{margin:0}
body{background:var(--bg);color:var(--ink);font:16px/1.55 Inter,system-ui,sans-serif;overflow-x:clip}
.wrap{max-width:1360px;margin:0 auto;padding:0 max(16px,3vw)}
header{padding:24px 0 6px}
h1{font:600 clamp(30px,4vw,44px)/1.05 "Source Serif 4",Georgia,serif;letter-spacing:-.02em;margin:0 0 8px;text-wrap:balance}
h2{font:600 22px/1.2 "Source Serif 4",Georgia,serif;margin:0 0 8px}
h3{font-size:15px;margin:0 0 6px}
.lede{margin:0 0 4px;color:var(--mut);max-width:92ch}
.lede b{color:var(--ink)}
a{color:var(--acc)}
button{font:inherit;font-size:14px;min-height:40px;padding:6px 12px;border:1px solid var(--rule);background:var(--card);color:var(--ink);border-radius:6px;cursor:pointer}
button:hover{border-color:var(--ink)}
button:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
button:disabled{opacity:.45;cursor:default}
.presets{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 0 4px}
.presets .lbl{font-size:14px;color:var(--mut)}
.presets .sp{flex:1}
.pdesc{font-size:14px;color:var(--mut);margin:2px 0 0;min-height:1.5em}
.main{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.3fr);gap:28px;padding:16px 0 28px;align-items:start;border-top:1px solid var(--rule);margin-top:10px}
@media(max-width:960px){.main{grid-template-columns:minmax(0,1fr)}}
.steps{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 12px}
.steps button{min-height:36px;padding:4px 10px;font-size:13px;display:inline-flex;gap:6px;align-items:center}
.steps .n{font-weight:700}
.steps .u{font-size:11.5px;font-weight:700;color:var(--acc);background:var(--accbg);border-radius:8px;padding:0 6px}
.steps button[aria-pressed=true] .u{background:var(--bg)}
.prog{height:4px;background:var(--rule);border-radius:2px;margin-bottom:14px}
.prog i{display:block;height:4px;background:var(--acc);border-radius:2px}
.qq{border-top:1px solid var(--rule);padding:12px 0 14px}
.qq .top{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.qq .q{font-weight:600;font-size:15.5px}
.qq .qn{color:var(--mut);font-weight:600;margin-right:4px}
.qq .hp{font-size:13px;color:var(--mut);margin:2px 0 8px}
.seg{display:flex;flex-wrap:wrap;gap:6px}
.seg button{min-height:36px;padding:4px 10px;font-size:13.5px}
.chip{display:inline-block;font-size:12px;font-weight:600;padding:0 7px;border-radius:10px;white-space:nowrap;border:1px solid currentColor;color:var(--acc);background:var(--accbg)}
.tag{display:inline-block;font-size:11.5px;font-weight:700;padding:0 6px;border-radius:4px;white-space:nowrap;margin-left:6px;vertical-align:1px}
.tg-Social{color:var(--soc);background:var(--socbg)}
.tg-Legal{color:var(--warn);border:1px solid var(--warn)}
.nav{display:flex;justify-content:space-between;gap:8px;border-top:1px solid var(--rule);padding-top:12px}
.skip{font-size:13px;color:var(--mut);padding:10px 0}
.review li{margin-bottom:6px;font-size:14px}
.rtabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px}
.changes{border-left:4px solid var(--acc);background:var(--panel);border-radius:0 8px 8px 0;padding:10px 14px;font-size:14px;margin-bottom:14px}
.changes ul{margin:4px 0 0;padding-left:18px}
.archname{font:600 24px/1.2 "Source Serif 4",Georgia,serif;margin:2px 0 12px}
.kicker{font-size:13px;color:var(--mut);margin:0}
.stack{display:grid;gap:0;border:1px solid var(--rule);border-radius:10px;overflow:hidden}
.layer{display:grid;grid-template-columns:8.5em minmax(0,1fr);border-top:1px solid var(--rule)}
.layer:first-child{border-top:0}
.layer .ln{background:var(--panel);padding:12px 14px;font-size:13.5px;font-weight:600}
.layer .ln span{display:block;font-weight:400;color:var(--mut);font-size:12.5px}
.layer .chips{display:flex;flex-wrap:wrap;gap:8px;padding:10px 12px;align-items:center}
.tc{font-size:13.5px;padding:5px 10px;border-radius:6px;border:1.5px solid var(--ink);background:var(--card);cursor:pointer;min-height:34px}
.tc.rec,.tc.req{background:var(--ink);color:var(--bg)}
.tc.cond{border-color:var(--acc);color:var(--acc)}
.tc.alt{border-style:dashed;border-color:var(--mut);color:var(--mut)}
.tc.ask{border-color:var(--acc);background:var(--accbg);color:var(--acc)}
.tc.none{border:1px dashed var(--rule);color:var(--mut);cursor:default}
.key{display:flex;flex-wrap:wrap;gap:10px 16px;font-size:12.5px;color:var(--mut);margin:10px 0 0}
.key span{display:inline-flex;gap:6px;align-items:center}
.key i{display:inline-block;width:16px;height:12px;border-radius:3px;border:1.5px solid var(--ink)}
.counts{display:grid;grid-template-columns:repeat(auto-fit,minmax(9em,1fr));gap:10px;margin:14px 0}
.counts div{background:var(--panel);border-radius:8px;padding:10px 12px}
.counts b{display:block;font:600 26px/1.1 "Source Serif 4",Georgia,serif}
.counts span{font-size:13px;color:var(--mut)}
.fig{position:relative;width:100%}
.fig svg{display:block;width:100%;height:auto}
.tree-note{font-size:14px;margin:8px 0 0}
.cands{display:grid;gap:12px}
.cand{border:1px solid var(--rule);border-radius:10px;padding:14px 16px;background:var(--card)}
.cand.excl{border-color:var(--red)}
.cand.needs{border-color:var(--acc)}
.cand.notneeded{opacity:.75}
.cand .hd{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:4px}
.cand .hd b{font-size:16px;flex:1;min-width:12em}
.cand p{margin:4px 0;font-size:14px}
.cand .cols{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:8px;font-size:13.5px}
@media(max-width:560px){.cand .cols{grid-template-columns:1fr}}
.cand ul{margin:2px 0 0;padding-left:18px}
.cand h4{font-size:12.5px;color:var(--mut);margin:0}
.cs{font-size:12px;font-weight:700;padding:1px 8px;border-radius:4px;white-space:nowrap}
.cs-viable{background:var(--ink);color:var(--bg)}
.cs-needs{background:var(--accbg);color:var(--acc);border:1px solid var(--acc)}
.cs-excl{background:var(--red);color:#fff}
.cs-notneeded{border:1px solid var(--rule);color:var(--mut)}
.grp{margin:16px 0 6px;font-size:14px;font-weight:700}
details.tcard{border:1px solid var(--rule);border-radius:8px;margin-bottom:8px;background:var(--card)}
details.tcard.excl{border-color:var(--red)}
details.tcard.ask{border-color:var(--acc)}
details.tcard summary{list-style:none;cursor:pointer;padding:10px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
details.tcard summary::-webkit-details-marker{display:none}
details.tcard summary .nm{font-weight:600;flex:1;min-width:12em}
details.tcard .body{padding:0 14px 14px;font-size:14px}
details.tcard .body h4{font-size:13px;color:var(--mut);margin:12px 0 4px}
details.tcard .body ul{margin:0;padding-left:18px}
details.tcard .body li{margin-bottom:4px}
.flash{animation:fl 1.4s ease-out}
@keyframes fl{from{box-shadow:0 0 0 4px var(--acc)}to{box-shadow:0 0 0 0 transparent}}
@media (prefers-reduced-motion:reduce){.flash{animation:none}}
.st{font-size:12px;font-weight:700;padding:1px 8px;border-radius:4px;white-space:nowrap}
.s-req,.s-rec{background:var(--ink);color:var(--bg)}
.s-cond{border:1px solid var(--acc);color:var(--acc)}
.s-alt{border:1px dashed var(--mut);color:var(--mut)}
.s-ask{background:var(--accbg);color:var(--acc);border:1px solid var(--acc)}
.s-excl{background:var(--red);color:#fff}
.s-notrec{border:1px solid var(--rule);color:var(--mut)}
.s-notrel{color:var(--mut)}
.fam{font-size:12.5px;color:var(--mut)}
.accl{font-size:12px;font-weight:600}
.a-none{color:var(--good)}
.a-lossy{color:var(--warn)}
.a-indirect{color:var(--acc)}
.why li{list-style:none;margin-left:-18px}
.rid{font:600 12px ui-monospace,Menlo,monospace;color:var(--acc);margin-right:6px;white-space:nowrap}
.note{color:var(--mut)}
.calc{background:var(--panel);border-radius:8px;padding:12px 14px;margin-top:8px}
.calc label{display:block;font-weight:600;font-size:13.5px;margin-top:6px}
.calc input[type=range]{width:100%;accent-color:var(--acc);height:28px}
.calc input[type=number]{font:inherit;font-size:16px;width:100%;padding:6px 8px;border:1px solid var(--rule);border-radius:6px;background:var(--card);color:var(--ink)}
.big{font:600 21px/1.2 "Source Serif 4",Georgia,serif;margin:4px 0}
.lower{padding:10px 0 30px;border-top:1px solid var(--rule)}
.tabs{display:flex;flex-wrap:wrap;gap:6px;padding:14px 0 12px}
.rec-doc{border:1px solid var(--rule);border-radius:10px;padding:20px 24px;max-width:900px;background:var(--card)}
.rec-doc h3{font:600 17px/1.3 "Source Serif 4",Georgia,serif;margin:16px 0 6px}
.rec-doc ul{margin:0;padding-left:20px;font-size:14.5px}
.rec-doc li{margin-bottom:4px}
.rec-doc p{margin:4px 0;font-size:14.5px}
.scroll{overflow-x:auto}
table.rc{width:100%;border-collapse:collapse;font-size:13.5px}
.rc th{text-align:left;font-size:13px;color:var(--mut);font-weight:600;padding:6px 8px;border-bottom:1.5px solid var(--ink)}
.rc td{padding:7px 8px;border-bottom:1px solid var(--rule);vertical-align:top}
.rc td.num{text-align:right;white-space:nowrap}
.rc tr.on td{background:var(--accbg)}
.qs{padding-left:22px;max-width:86ch}
.qs li{margin-bottom:8px}
.prop{display:inline-block;font-size:11.5px;font-weight:700;padding:0 6px;border-radius:4px;border:1px dashed var(--warn);color:var(--warn);white-space:nowrap}
.banner{border:1px dashed var(--warn);border-radius:8px;padding:10px 14px;font-size:14px;margin-bottom:14px;max-width:900px}
.case{max-width:1000px}
.case h3{font:600 18px/1.3 "Source Serif 4",Georgia,serif;margin:22px 0 8px}
.case p{max-width:80ch}
.parties{display:grid;grid-template-columns:repeat(auto-fit,minmax(15em,1fr));gap:12px;margin:8px 0}
.parties div{background:var(--panel);border-radius:8px;padding:12px 14px;font-size:14px}
.parties b{display:block;margin-bottom:2px}
.cross{counter-reset:c;list-style:none;padding:0;margin:0;display:grid;gap:10px}
.cross li{counter-increment:c;border:1px solid var(--rule);border-radius:8px;padding:10px 14px 10px 46px;position:relative;font-size:14px}
.cross li::before{content:counter(c);position:absolute;left:12px;top:10px;width:24px;height:24px;border-radius:50%;background:var(--acc);color:var(--bg);font-weight:700;font-size:13px;display:grid;place-items:center}
footer{font-size:13px;color:var(--mut);padding:18px 0 40px;border-top:1px solid var(--rule)}
footer ul{padding-left:18px;margin:6px 0 0;columns:2 300px}
@media(max-width:600px){.rc thead{display:none}.rc tr{display:grid;padding-block:8px;border-bottom:1px solid var(--rule)}.rc td{border:0;padding:3px 0}.rc td.num{text-align:left}.rc td::before{content:attr(data-l);display:block;font-size:12px;color:var(--mut);font-weight:600}.layer{grid-template-columns:minmax(0,1fr)}}
</style>
</head>
<body>
<header class="wrap">
  <h1>Privacy Architecture Studio</h1>
  <p class="lede">A decision tool for organizations using <b>patient, clinical, medication and insurance data</b> in the United States. Answer 22 multiple-choice questions in five groups, and the tool recommends which privacy technologies fit, how they combine, which legal pathway issues to settle, and the implementation decisions each still needs. <b>No AI makes any recommendation:</b> every result comes from the team's written decision tree and rulebook at the bottom of the page, the same answers always give the same result, and every unknown stays an open question, never a permission.</p>
  <div class="presets" id="presets"><span class="lbl">Example use cases</span></div>
  <p class="pdesc" id="pdesc"></p>
</header>

<main class="wrap main">
  <section aria-label="Questionnaire">
    <h2>Questionnaire</h2>
    <div class="steps" id="steps" role="tablist"></div>
    <div class="prog"><i id="progbar"></i></div>
    <div id="qs"></div>
  </section>
  <section aria-label="Results">
    <div class="rtabs" id="rtabs" role="tablist"></div>
    <div id="changes" class="changes" aria-live="polite"></div>
    <div id="rpane"></div>
  </section>
</main>

<section class="wrap lower">
  <div class="tabs" role="tablist" id="tabs"></div>
  <div id="pane"></div>
</section>

<footer><div class="wrap">Example use cases, including the hospital case, are fictional. This tool gives advisory guidance for expert review; it is not legal advice and does not certify HIPAA or any other compliance, or any privacy guarantee. Legal points reflect US federal and state law as checked in December 2026. Sources cited by rules:<ul id="srcs"></ul></div></footer>

<script>
{
const SRC={C:['ORCS 4201 course material',''],
S1:['HHS, Guidance on de-identification of PHI under HIPAA','https://www.hhs.gov/hipaa/for-professionals/special-topics/de-identification/index.html'],
S2:['UK Government, PETs Adoption Guide','https://www.gov.uk/data-ethics-guidance/privacy-enhancing-technologies-adoption-guide'],
S3:['ICO, Privacy-enhancing technologies guidance','https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-sharing/privacy-enhancing-technologies'],
S4:['OpenDP, Typical workflow','https://docs.opendp.org/en/stable/getting-started/typical-workflow.html'],
S5:['LINDDUN privacy threat modeling','https://linddun.org/'],
S6:['NIST Privacy Framework','https://www.nist.gov/privacy-framework'],
S7:['HHS, Fact sheet: 42 CFR Part 2 final rule (compliance date Feb 16, 2026)','https://www.hhs.gov/hipaa/for-professionals/regulatory-initiatives/fact-sheet-42-cfr-part-2-final-rule/'],
S8:['ResDAC, CMS cell size suppression policy','https://resdac.org/articles/cms-cell-size-suppression-policy'],
S9:['TNO, PET decision tree','https://www.tno.nl/en/digital/data-sharing/privacy-enhancing-technologies/pet-decision-tree/'],
S12:['Dwork and Roth, The Algorithmic Foundations of Differential Privacy (2014)','https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf'],
S13:['HHS, Research and the HIPAA Privacy Rule','https://www.hhs.gov/hipaa/for-professionals/special-topics/research/index.html'],
S14:['FTC, Complying with the Health Breach Notification Rule (amended 2024)','https://www.ftc.gov/business-guidance/resources/complying-ftcs-health-breach-notification-rule-0'],
S15:['Future of Privacy Forum, consumer health data laws compared (WA, CT, NY)','https://fpf.org/wp-content/uploads/2025/02/FPF_Health-Comparison-Chart-NY_WA_CT.pdf'],
S16:['Nixon Peabody, The growing reach of state health privacy laws (Aug 2026)','https://www.nixonpeabody.com/insights/articles/2026/08/31/when-hipaa-compliance-isnt-enough-the-growing-reach-of-state-health-privacy-laws'],
S17:['HHS, HIPAA regulatory initiatives (Security Rule proposal, Jan 2025)','https://www.hhs.gov/hipaa/for-professionals/regulatory-initiatives'],
S18:['Holland & Knight, HIPAA reproductive health rule vacated nationally (June 2025)','https://www.hklaw.com/en/insights/publications/2025/06/hipaas-reproductive-health-rule-is-vacated-nationally'],
S19:['US Department of Justice, Data Security Program (28 CFR Part 202)','https://www.justice.gov/nsd/data-security'],
S20:['Hall Render, Texas law on EHR data localization (SB 1188)','https://hallrender.com/2025/08/19/new-texas-law-on-ehr-data-localization-and-ai/'],
S21:['California Civil Code 1798.146 to 1798.148 (de-identified patient information)','']};

const SECS=[['A','Purpose and output'],['B','The data'],['C','Parties and trust'],['D','Legal setting and vendors'],['E','Legal basis and social']];
const U=['unknown','Unknown'];
const Q=[
{id:'goal',s:'A',q:'What will the data be used for?',hp:'The single biggest driver of which technologies apply.',o:[['stats','Statistics or research tables'],['model','Train a predictive model'],['share','Share records with another party'],['dev','Build or test software'],['ops','Patient care or payment operations']]},
{id:'recip',s:'A',q:'Who will see the results?',hp:'Outputs that leave the organization need output protection.',o:[['internal','Internal team only'],['partner','A named partner under agreement'],['public','The public'],U]},
{id:'rel',s:'A',q:'How often will results be released?',hp:'Repeated releases compound privacy loss.',o:[['once','Once'],['few','A few planned releases'],['ongoing','Ongoing or on demand'],U]},
{id:'acc',s:'A',q:'How precise must the results be?',hp:'Sets how much noise or coarsening the use case can afford.',o:[['high','High: decisions hinge on small differences'],['moderate','Moderate'],['explore','Exploratory']]},
{id:'form',s:'B',q:'What form of data does the work need?',hp:'Less identifiable inputs mean fewer controls later.',o:[['ident','Records with identifiers'],['record','Records without direct identifiers'],['agg','Aggregates only']]},
{id:'prot',s:'B',tag:'Legal',q:'Does it include specially protected records?',hp:'For example substance use disorder treatment, behavioral health, HIV, genetic or reproductive health.',o:[['yes','Yes'],['no','No'],U]},
{id:'small',s:'B',q:'How small is the smallest group you must report on?',hp:'Small groups are where re-identification and noise both bite.',o:[['large','Over 1,000 patients'],['medium','100 to 1,000'],['small','Under 100'],U]},
{id:'multi',s:'B',q:'Can one patient appear many times?',hp:'Multiple encounters or claims per patient change the privacy unit.',o:[['yes','Yes'],['no','No'],U]},
{id:'subgrp',s:'B',tag:'Social',q:'Are results needed for small or marginalized subgroups?',hp:'Rare diseases, racial and ethnic minorities, rural sites. Protection costs fall on them first.',o:[['yes','Yes'],['no','No']]},
{id:'orgs',s:'C',q:'How many organizations hold the data?',hp:'For example a hospital and an insurer, or several hospitals.',o:[['one','One'],['multi','Two or more']]},
{id:'pool',s:'C',q:'May raw records be pooled in one place?',hp:'Decides between central analysis and federated or secure computation.',o:[['allowed','Allowed under agreement'],['prohibited','Prohibited'],U],when:a=>a.orgs==='multi'},
{id:'link',s:'C',q:'Must records about the same patient be matched across organizations?',hp:'Matching is a privacy risk in itself.',o:[['yes','Yes'],['no','No'],U],when:a=>a.orgs==='multi'},
{id:'adv',s:'C',q:'How far do the parties trust each other to follow protocol?',hp:'The adversary model for any joint computation.',o:[['semi','Honest but curious'],['malicious','Possibly malicious'],U],when:a=>a.orgs==='multi'},
{id:'curator',s:'C',q:'Is there a curator allowed to see the raw records?',hp:'A hospital analyzing its own records is one. An app collecting directly from patients who do not want it to see true answers is not.',o:[['yes','Yes'],['no','No'],U]},
{id:'entity',s:'D',tag:'Legal',q:'What kind of organization collects or holds the data?',hp:'Decides whether HIPAA, the FTC, or both set the rules. Many health apps are not HIPAA covered entities.',o:[['covered','HIPAA covered entity or its business associate'],['app','Health app or company outside HIPAA'],['mixed','Both kinds are involved'],U]},
{id:'state',s:'D',tag:'Legal',q:'Do patients live in states with their own health-data laws?',hp:'For example Washington, Nevada, Connecticut or California. State law can be stricter than HIPAA.',o:[['yes','Yes'],['no','No'],U]},
{id:'extp',s:'D',q:'Will a third-party service receive the data?',hp:'A cloud host, analytics vendor or contractor.',o:[['none','No'],['approved','Yes, approved under agreement'],['unknown','Yes, authorization unknown']]},
{id:'ret',s:'D',q:'Does that service retain inputs or reuse them?',hp:'Vendor terms decide what can be sent.',o:[['none','No retention or reuse'],['retains','Retains or reuses'],U],when:a=>a.extp!=='none'},
{id:'basis',s:'E',tag:'Legal',q:'What is the legal basis for this use?',hp:'Under HIPAA, research generally needs one of these four routes.',o:[['consent','Patient authorization'],['waiver','IRB or privacy board waiver'],['lds','Limited data set under a data use agreement'],['deid','De-identified data only'],U]},
{id:'notice',s:'E',tag:'Social',q:'Have patients been told about this use?',hp:'Transparency is a social obligation even where law allows the use.',o:[['yes','Yes'],['no','No'],U]},
{id:'reuse',s:'E',tag:'Social',q:'Could any party use the data or results to make decisions about individual patients?',hp:'For example coverage, pricing, marketing or law enforcement. Purpose limits protect patients beyond privacy.',o:[['yes','Yes, it is possible'],['no','No'],U]},
{id:'verify',s:'E',q:'Must outsiders verify results without seeing data?',hp:'Regulators, partners or the public checking claims.',o:[['yes','Yes'],['no','No']]}
];
const CASE={goal:'stats',recip:'partner',rel:'few',acc:'moderate',form:'record',prot:'unknown',small:'medium',multi:'yes',subgrp:'yes',orgs:'multi',pool:'prohibited',link:'yes',adv:'unknown',curator:'yes',entity:'covered',state:'no',extp:'approved',ret:'none',basis:'unknown',notice:'no',reuse:'yes',verify:'no'};
const PRESETS=[
['Multi-site hospital study','Two hospitals and an insurer study whether medication adherence lowers readmissions and cost; aggregate results go to a biotech partner. This is the case study (see the Hospital case tab).',{...CASE}],
['Public quality dashboard','One hospital publishes readmission rates by unit and demographic group on its website, refreshed monthly.',{goal:'stats',recip:'public',rel:'ongoing',acc:'moderate',form:'agg',prot:'no',small:'small',multi:'yes',subgrp:'yes',orgs:'one',pool:'allowed',link:'no',adv:'semi',curator:'yes',entity:'covered',state:'no',extp:'none',ret:'none',basis:'deid',notice:'yes',reuse:'no',verify:'yes'}],
['Cross-hospital risk model','Three hospitals train a 30-day readmission model together and share it with a partner, without pooling records.',{goal:'model',recip:'partner',rel:'once',acc:'high',form:'record',prot:'no',small:'large',multi:'yes',subgrp:'yes',orgs:'multi',pool:'prohibited',link:'no',adv:'unknown',curator:'yes',entity:'covered',state:'no',extp:'none',ret:'none',basis:'waiver',notice:'yes',reuse:'no',verify:'no'}],
['Claims data for a startup','An insurer wants a software startup to build a claims-review prototype using realistic data.',{goal:'dev',recip:'partner',rel:'once',acc:'explore',form:'record',prot:'unknown',small:'large',multi:'yes',subgrp:'no',orgs:'one',pool:'allowed',link:'no',adv:'semi',curator:'yes',entity:'covered',state:'unknown',extp:'approved',ret:'retains',basis:'unknown',notice:'no',reuse:'no',verify:'no'}],
['Health app symptom survey','A consumer health app collects symptom reports directly from users in Washington and other states for population trends; users do not want the company to see true answers.',{goal:'stats',recip:'internal',rel:'ongoing',acc:'moderate',form:'agg',prot:'yes',small:'large',multi:'yes',subgrp:'no',orgs:'one',pool:'allowed',link:'no',adv:'semi',curator:'no',entity:'app',state:'yes',extp:'none',ret:'none',basis:'consent',notice:'yes',reuse:'unknown',verify:'no'}],
['Transcription vendor','A clinic sends visit recordings to a cloud transcription service that drafts clinical notes for patient care.',{goal:'ops',recip:'internal',rel:'ongoing',acc:'high',form:'ident',prot:'yes',small:'large',multi:'yes',subgrp:'no',orgs:'one',pool:'allowed',link:'no',adv:'semi',curator:'yes',entity:'covered',state:'unknown',extp:'approved',ret:'unknown',basis:'consent',notice:'no',reuse:'no',verify:'no'}]
];

const TECH=[
{id:'gov',nm:'Governance baseline',fam:'Law and governance',acc:['none','No effect on results, though consent opt-outs can shift who is included.'],g:'Accountability: who may do what, for which purpose, with an audit trail.',ng:'Does not change what the data itself reveals.'},
{id:'law',nm:'Legal pathway review',fam:'Law and governance',acc:['none','No direct effect; a de-identification route can remove dates or ZIP detail the analysis needs.'],g:'Names which laws apply and which route makes the use lawful, for counsel to confirm.',ng:'Not legal advice and not a compliance finding.'},
{id:'ext',nm:'Vendor controls',fam:'Law and governance',acc:['none','No effect on results.'],g:'Contractual limits on what a vendor may keep or reuse.',ng:'Relies on the vendor honoring the contract.'},
{id:'pseudo',nm:'Pseudonymization (keyed tokens)',fam:'Anonymization',acc:['none','Joins and analysis work unchanged.'],g:'Removes direct identifiers from working copies.',ng:'Still PHI: re-identifiable with the key or enough quasi-identifiers.'},
{id:'deid',nm:'De-identification and k-anonymity',fam:'Anonymization',acc:['lossy','Generalization and suppression cost detail; keep fine-grained only what the analysis needs.'],g:'Each record blends into a group of at least k on its quasi-identifiers.',ng:'No formal guarantee against outside data; weakens with every additional release.'},
{id:'sdc',nm:'Cell suppression (disclosure control)',fam:'Anonymization',acc:['lossy','Suppressed cells are lost and merged groups lose detail.'],g:'No published cell describes a handful of people.',ng:'Rule-based; catches known patterns, not every inference.'},
{id:'cdp',nm:'Differential privacy (central)',fam:'Differential privacy',acc:['lossy','Fixed-size noise: negligible for large groups, severe for small ones.'],g:'Each released number changes very little whether or not any one patient is included.',ng:'Protects released outputs only, not data inside the trusted environment.'},
{id:'ldp',nm:'Differential privacy (local)',fam:'Differential privacy',acc:['lossy','Very large noise per person; needs huge populations.'],g:'The collector never sees any individual\'s true answer.',ng:'Weak accuracy except at very large scale.'},
{id:'budget',nm:'Privacy budget and composition',fam:'Differential privacy',acc:['lossy','Fewer, planned releases leave more budget, and less noise, for each.'],g:'Total privacy loss across releases stays under an agreed limit.',ng:'Only covers releases the ledger knows about.'},
{id:'dpsgd',nm:'DP model training (DP-SGD)',fam:'Differential privacy',acc:['lossy','Lower model accuracy, worst on rare groups.'],g:'The released model cannot depend much on any one patient.',ng:'Does not make the training data itself safe to share.'},
{id:'psi',nm:'Private set intersection and linkage',fam:'Cryptography',acc:['none','Exact matching; errors come from the data, not the privacy.'],g:'Neither party learns about the other\'s non-matching records.',ng:'Reveals who matched, and the overlap size.'},
{id:'mpc',nm:'Secure multi-party computation',fam:'Cryptography',acc:['none','Exact results; the cost is computation and engineering.'],g:'Parties compute a joint result without seeing each other\'s inputs.',ng:'The result itself can still disclose; protect outputs separately.'},
{id:'he',nm:'Homomorphic encryption',fam:'Cryptography',acc:['none','Exact arithmetic, but only some operations are practical.'],g:'Computation on data that stays encrypted.',ng:'Whoever decrypts sees the result; heavy computation.'},
{id:'zkp',nm:'Zero-knowledge proofs',fam:'Cryptography',acc:['none','No effect on results.'],g:'Outsiders can verify a claim without seeing the data.',ng:'Proves correctness, not privacy of the output.'},
{id:'fl',nm:'Federated learning and analytics',fam:'Additional technology',acc:['indirect','Exact in principle; different patient mixes by site can bias a pooled model.'],g:'Records never leave each site.',ng:'Updates and models can still leak without further protection.'},
{id:'secagg',nm:'Secure aggregation',fam:'Additional technology',acc:['none','The sum is exact.'],g:'The coordinator sees only the sum of updates.',ng:'With two sites, the sum minus your own reveals the other.'},
{id:'synth',nm:'Synthetic data',fam:'Additional technology',acc:['lossy','Fidelity loss; fine for building and testing, not final estimates.'],g:'Development without real patient records.',ng:'Not private by definition: generators can memorize rare patients.'}
];

const RULES=[
{id:'G1',t:'gov',st:'req',src:['S6','C'],if:'Always',then:'Minimization, access control, audit logging and retention limits apply to every use.',test:a=>true},
{id:'G2',t:'law',st:'ask',src:['S13'],if:'Legal basis is unknown',then:'Nothing moves until authorization, a waiver, a limited data set agreement or a de-identification route is established.',test:a=>a.basis==='unknown'},
{id:'G3',t:'law',st:'req',src:['S7','S18'],if:'Specially protected records are included',then:'Substance use disorder records fall under 42 CFR Part 2 (2024 rule, compliance since Feb 16, 2026): consent or the research exception, and no use in proceedings against the patient without consent or a court order. Check state rules for HIV, mental health and genetic data; the 2024 HIPAA reproductive-health amendments were vacated in June 2025, so state law now carries most of that protection.',test:a=>a.prot==='yes'},
{id:'G4',t:'law',st:'ask',src:['S7'],if:'Unknown whether protected records are included',then:'Check before querying; Part 2 and state-protected categories carry stricter rules.',test:a=>a.prot==='unknown'},
{id:'G5',t:'gov',st:'req',src:['S13','S3'],if:'Two or more organizations hold data',then:'Data use agreements with every party, naming purpose, permitted outputs, no re-identification and no onward sharing.',test:a=>a.orgs==='multi'},
{id:'G6',t:'gov',st:'note',src:['S6'],if:'Patients have not been told, or it is unknown',then:'Social: publish a plain-language notice of the use; lawful is not the same as expected.',test:a=>a.notice!=='yes'},
{id:'G7',t:'gov',st:'note',src:['C'],if:'Results needed for small or marginalized subgroups',then:'Social: noise and suppression erase small groups first; agree with affected communities how subgroup results are handled before release.',test:a=>a.subgrp==='yes'},
{id:'G8',t:'gov',st:'req',src:['S13','C'],if:'A party could use data or results to make decisions about individual patients',then:'Social and legal: agreements forbid individual-level use (coverage, pricing, marketing) and re-identification; that party receives aggregates only.',test:a=>a.reuse==='yes'},
{id:'G9',t:'gov',st:'ask',src:['C'],if:'Unknown whether results could drive individual decisions',then:'Ask each party how it will use results before deciding what it receives.',test:a=>a.reuse==='unknown'},
{id:'LW1',t:'law',st:'req',src:['S13'],if:'A HIPAA covered entity or business associate is involved',then:'HIPAA Privacy Rule applies. Research needs one route: authorization (45 CFR 164.508), IRB or privacy board waiver (164.512(i)), limited data set with a data use agreement (164.514(e)), or de-identification (164.514(b)). Minimum necessary applies except under authorization.',test:a=>a.entity==='covered'||a.entity==='mixed'},
{id:'LW2',t:'law',st:'req',src:['S14'],if:'A health app or other company outside HIPAA is involved',then:'HIPAA likely does not apply; the FTC Act and the FTC Health Breach Notification Rule (16 CFR Part 318, amended 2024) do. Sharing health data without the user\'s authorization counts as a breach that must be reported.',test:a=>a.entity==='app'||a.entity==='mixed'},
{id:'LW3',t:'law',st:'ask',src:['S13','S14'],if:'Unknown what kind of organization holds the data',then:'Whether HIPAA or the FTC sets the rules depends on this answer.',test:a=>a.entity==='unknown'},
{id:'LW4',t:'law',st:'req',src:['S15','S16'],if:'Patients live in states with their own health-data laws',then:'Check state law: Washington\'s My Health My Data Act (consent to collect, separate consent to share, private right of action), Nevada SB 370, Connecticut\'s geofencing ban, California\'s CMIA. Some exempt HIPAA entities, others only PHI.',test:a=>a.state==='yes'},
{id:'LW5',t:'law',st:'ask',src:['S16'],if:'Unknown where patients live',then:'State law may add consent duties; confirm the states before collection or sharing.',test:a=>a.state==='unknown'},
{id:'LW6',t:'law',st:'note',src:['S13','S1'],if:'Limited data set chosen as the legal basis',then:'A limited data set keeps dates, city, state and ZIP, so it is still PHI: it may go only to a recipient bound by a data use agreement, never to the public.',test:a=>a.basis==='lds'},
{id:'LW7',t:'law',st:'note',src:['S1'],if:'De-identified data only',then:'De-identified data leaves HIPAA, but Safe Harbor drops dates to the year; if the analysis needs dates or 12-month windows, use Expert Determination. State law and agreements still apply.',test:a=>a.basis==='deid'},
{id:'LW8',t:'law',st:'note',src:['S13'],if:'IRB or privacy board waiver',then:'The waiver needs minimal risk, a plan to protect and destroy identifiers, and a finding that the research is impracticable without the waiver and the PHI.',test:a=>a.basis==='waiver'},
{id:'LW9',t:'law',st:'note',src:['S17'],if:'A HIPAA entity holds electronic records',then:'The HIPAA Security Rule overhaul proposed in January 2025 (encryption, multi-factor authentication, asset inventory) is not final; designing to it now is good practice.',test:a=>(a.entity==='covered'||a.entity==='mixed')&&a.form!=='agg'},
{id:'LW10',t:'law',st:'req',src:['S19'],if:'Record-level data reaches another organization, vendor or partner',then:'National security screen: the DOJ bulk sensitive data rule (28 CFR Part 202, in force since April 8, 2025) restricts access to health data on more than 10,000 US persons by countries of concern (China including Hong Kong and Macau, Cuba, Iran, North Korea, Russia, Venezuela) or entities they own or control, even when the data is de-identified or pseudonymized. Screen every vendor, partner and their staff for such links before access.',test:a=>a.form!=='agg'&&(a.orgs==='multi'||a.extp!=='none'||a.goal==='share')},
{id:'LW11',t:'law',st:'req',src:['S21','S16'],if:'Patients live in states with their own laws, and data or results leave the holders',then:'Re-identification bans: if patients include California residents, contracts that sell, license or disclose de-identified patient data must forbid re-identification and onward disclosure, and the privacy policy must name the de-identification method (Civil Code 1798.146 to 1798.148). Texas also bans re-identification (Health and Safety Code ch. 181).',test:a=>a.state==='yes'&&(a.goal==='share'||['partner','public'].includes(a.recip))},
{id:'LW12',t:'law',st:'req',src:['S20'],if:'Patients live in states with their own laws, and records are hosted by a vendor or another organization',then:'Data location: if patients include Texas residents, Texas SB 1188 requires electronic health records to be stored in the United States from January 1, 2026; keep cloud regions, backups and MPC or federated nodes in the US.',test:a=>a.state==='yes'&&a.form!=='agg'&&(a.extp!=='none'||a.orgs==='multi')},
{id:'E1',t:'ext',st:'ask',src:['S3'],if:'A third party will receive data and authorization is unknown',then:'Treat as blocked, not allowed, until authorization is confirmed.',test:a=>a.extp==='unknown'},
{id:'E2',t:'ext',st:'req',src:['S13','S3'],if:'An approved third party will receive data',then:'Business associate agreement (45 CFR 164.504(e)) where a HIPAA entity is involved, no-retention and no-reuse terms, minimum necessary content. A cloud host storing encrypted PHI is still a business associate.',test:a=>a.extp==='approved'},
{id:'E3',t:'ext',st:'excl',src:['S3'],if:'The service retains or reuses inputs and records are involved',then:'Exclude sending patient-level data to this service; send aggregates or synthetic data, or change vendor.',test:a=>a.extp!=='none'&&a.ret==='retains'&&a.form!=='agg'},
{id:'E4',t:'ext',st:'ask',src:['S3'],if:'Third-party retention terms are unknown',then:'Ask before sending anything; make no privacy claim about the vendor until known.',test:a=>a.extp!=='none'&&a.ret==='unknown'},
{id:'P1',t:'pseudo',st:'rec',src:['S1','C'],if:'Records are used and more than one party or a match is involved',then:'Replace identifiers with keyed tokens before data leaves its holder.',test:a=>a.form!=='agg'&&(a.orgs==='multi'||a.goal==='share'||a.link==='yes')},
{id:'P2',t:'pseudo',st:'rec',src:['C'],if:'Records are used for statistics, modeling or development',then:'Analysis copies carry study tokens, not names or record numbers.',test:a=>a.form!=='agg'&&['stats','model','dev'].includes(a.goal)},
{id:'P4',t:'pseudo',st:'rec',src:['S1'],if:'Keyed tokens are used to share or match records',then:'Key custody: the data holders or a contracted honest broker keep the key, never the recipient or the analysis party. An unkeyed hash of identifiers is still an identifier under Safe Harbor, and Expert Determination accepts hash-derived codes only when the key is not disclosed.',test:a=>a.form!=='agg'&&(a.orgs==='multi'||a.goal==='share'||a.link==='yes')},
{id:'P3',t:'pseudo',st:'cond',src:['C'],if:'Operations need identified records',then:'Keep identifiers in operational systems; pseudonymize any secondary analysis copy.',test:a=>a.goal==='ops'},
{id:'D1',t:'deid',st:'rec',src:['S1','C'],if:'Records will be shared with another party',then:'De-identify (HIPAA Safe Harbor or Expert Determination) and check k-anonymity before sharing.',test:a=>a.goal==='share'&&a.recip!=='internal'},
{id:'D2',t:'deid',st:'rec',src:['S1','C'],if:'Record-level data enters an analysis environment',then:'Generalize quasi-identifiers and check k-anonymity before analysts see rows.',test:a=>a.form==='record'&&['stats','model'].includes(a.goal)},
{id:'D3',t:'deid',st:'note',src:['C'],if:'Statistics go to the public',then:'k-anonymity alone is not enough for public statistics: it breaks under repeated releases. See differential privacy.',test:a=>a.goal==='stats'&&a.recip==='public'},
{id:'D4',t:'deid',st:'note',src:['C'],if:'Protected records are included',then:'Add l-diversity on the protected attribute so no group shares one sensitive value.',test:a=>a.prot==='yes'},
{id:'S1',t:'sdc',st:'rec',src:['S8','C'],if:'Tables leave the organization',then:'Suppress small cells, with complementary suppression, and log releases.',test:a=>a.goal==='stats'&&['partner','public'].includes(a.recip)},
{id:'S2',t:'sdc',st:'note',src:['S8'],if:'Smallest reporting group is under 100',then:'Expect heavy suppression; widen groups before release.',test:a=>a.small==='small'},
{id:'C1',t:'cdp',st:'excl',src:['C','S4'],if:'No curator is allowed to see the raw records',then:'Central DP needs a trusted curator; use local DP instead.',test:a=>a.curator==='no'},
{id:'C2',t:'cdp',st:'rec',src:['C','S4'],if:'Statistics are released to the public',then:'Add calibrated noise to every released number.',test:a=>a.curator!=='no'&&a.goal==='stats'&&a.recip==='public'},
{id:'C3',t:'cdp',st:'rec',src:['C','S4'],if:'Statistics are released repeatedly outside the organization',then:'Repeated releases need DP and a budget; table-by-table checks do not compose.',test:a=>a.curator!=='no'&&a.goal==='stats'&&a.rel==='ongoing'&&a.recip!=='internal'},
{id:'C4',t:'cdp',st:'cond',src:['C','S4'],if:'A few releases go to a named partner',then:'DP is advisable if the partner could combine results with outside data; decide with the privacy officer.',test:a=>a.curator!=='no'&&a.goal==='stats'&&a.recip==='partner'&&a.rel!=='ongoing'},
{id:'C5',t:'cdp',st:'ask',src:['C'],if:'The output audience is unknown',then:'Who sees the results decides whether DP is needed.',test:a=>a.curator!=='no'&&a.goal==='stats'&&a.recip==='unknown'},
{id:'C6',t:'cdp',st:'note',src:['C','S4'],if:'Small groups and high precision are both required',then:'Tension: DP noise will dominate small groups at any meaningful epsilon. Widen groups or accept less precision.',test:a=>a.goal==='stats'&&a.small==='small'&&a.acc==='high'},
{id:'C7',t:'cdp',st:'cond',src:['C'],if:'Records are to be shared externally',then:'Consider releasing DP statistics or DP synthetic data instead of records.',test:a=>a.goal==='share'&&a.recip!=='internal'},
{id:'C8',t:'cdp',st:'ask',src:['C'],if:'Unknown whether a curator may see the raw records',then:'Central or local DP depends on this answer.',test:a=>a.curator==='unknown'},
{id:'L1',t:'ldp',st:'rec',src:['C'],if:'No curator is allowed to see the raw records',then:'Each person randomizes their own answer before it is sent.',test:a=>a.curator==='no'},
{id:'L2',t:'ldp',st:'notrec',src:['C'],if:'A trusted curator already holds the data',then:'Local noise costs far more accuracy than central DP for no added protection here.',test:a=>a.curator==='yes'},
{id:'B1',t:'budget',st:'rec',src:['C','S4'],if:'Any DP release is recommended or conditional',then:'Set a total epsilon, split it across planned releases, and record each release.',test:a=>dpOn(a)},
{id:'B2',t:'budget',st:'note',src:['C'],if:'Releases are ongoing',then:'No automatic budget resets; a reset needs a documented decision, and losses on the same patients still add up.',test:a=>dpOn(a)&&a.rel==='ongoing'},
{id:'M1',t:'dpsgd',st:'rec',src:['C','S3'],if:'A trained model leaves the organization',then:'Train with DP-SGD and test for membership inference before release.',test:a=>a.goal==='model'&&a.recip!=='internal'},
{id:'M2',t:'dpsgd',st:'cond',src:['C'],if:'A model is trained for internal use',then:'Consider DP-SGD if the model could later be shared or queried by outsiders.',test:a=>a.goal==='model'&&a.recip==='internal'},
{id:'X1',t:'psi',st:'rec',src:['C','S2'],if:'Records must be matched across organizations',then:'Match with PSI or keyed-hash linkage so non-matching patients stay hidden.',test:a=>a.orgs==='multi'&&a.link==='yes'},
{id:'X2',t:'psi',st:'ask',src:['C'],if:'Unknown whether matching is needed',then:'Do not assume linkage; it adds risk.',test:a=>a.orgs==='multi'&&a.link==='unknown'},
{id:'K1',t:'mpc',st:'cond',src:['C','S2'],if:'Several organizations need joint statistics and pooling is prohibited',then:'Compute jointly on secret shares. Needed when the analysis joins one organization\'s values to another\'s patients, or when too few parties take part to hide one party\'s contribution; depends on the adversary model.',test:a=>a.orgs==='multi'&&a.pool==='prohibited'&&a.goal==='stats'},
{id:'K2',t:'mpc',st:'ask',src:['C'],if:'Pooling permission is unknown',then:'This answer decides between central analysis and MPC or federation.',test:a=>a.orgs==='multi'&&a.pool==='unknown'},
{id:'K3',t:'mpc',st:'ask',src:['C'],if:'Joint computation is needed and the adversary model is unknown',then:'Choose honest-but-curious or malicious security before choosing a protocol: could a partner cheat the protocol?',test:a=>a.orgs==='multi'&&a.pool==='prohibited'&&a.adv==='unknown'&&a.goal==='stats'},
{id:'K4',t:'mpc',st:'notrec',src:['C'],if:'Pooling into a trusted environment is allowed',then:'MPC adds cost without benefit when one trusted party may hold the data.',test:a=>a.orgs==='multi'&&a.pool==='allowed'},
{id:'H1',t:'he',st:'alt',src:['C','S2'],if:'Joint statistics, pooling prohibited',then:'For simple sums and averages, additively homomorphic encryption is an alternative to MPC.',test:a=>a.orgs==='multi'&&a.pool==='prohibited'&&a.goal==='stats'},
{id:'F1',t:'fl',st:'rec',src:['C','S3'],if:'Several organizations train a model and pooling is prohibited',then:'Train federated: each site trains locally and shares updates.',test:a=>a.goal==='model'&&a.orgs==='multi'&&a.pool==='prohibited'},
{id:'F2',t:'fl',st:'cond',src:['C'],if:'Several organizations need statistics and pooling is prohibited',then:'Federated analytics: each site computes its own aggregates, combined centrally or with MPC.',test:a=>a.goal==='stats'&&a.orgs==='multi'&&a.pool==='prohibited'},
{id:'F3',t:'fl',st:'alt',src:['C'],if:'Several organizations train a model and pooling is allowed',then:'Central training in a trusted environment is simpler; federation stays an option.',test:a=>a.goal==='model'&&a.orgs==='multi'&&a.pool==='allowed'},
{id:'F4',t:'fl',st:'ask',src:['C'],if:'Pooling permission is unknown',then:'Federation is only needed if pooling is prohibited.',test:a=>a.orgs==='multi'&&a.pool==='unknown'&&['stats','model'].includes(a.goal)},
{id:'F5',t:'fl',st:'note',src:['C'],if:'Federated statistics and records must be matched across organizations',then:'Federated analytics alone cannot join one organization\'s values to another\'s patients; the join needs PSI plus MPC.',test:a=>a.goal==='stats'&&a.orgs==='multi'&&a.pool==='prohibited'&&a.link==='yes'},
{id:'A1',t:'secagg',st:'rec',src:['C'],if:'Federated training is recommended',then:'Mask site updates so the coordinator sees only their sum.',test:a=>a.goal==='model'&&a.orgs==='multi'&&a.pool==='prohibited'},
{id:'A2',t:'secagg',st:'ask',src:['C'],if:'Federated training and the adversary model is unknown',then:'Decide whether sites are honest but curious or possibly malicious: malicious sites can poison updates, which secure aggregation alone does not stop.',test:a=>a.goal==='model'&&a.orgs==='multi'&&a.pool==='prohibited'&&a.adv==='unknown'},
{id:'Y1',t:'synth',st:'rec',src:['C','S3'],if:'The goal is building or testing software',then:'Use synthetic data that passes disclosure tests; keep real records out of development.',test:a=>a.goal==='dev'},
{id:'Y2',t:'synth',st:'alt',src:['C'],if:'Records are to be shared externally',then:'Share tested synthetic data instead of real records where the use allows.',test:a=>a.goal==='share'&&a.recip!=='internal'},
{id:'Y3',t:'synth',st:'notrec',src:['C'],if:'The goal is final statistics',then:'Synthetic data loses fidelity; do not base final estimates on it.',test:a=>a.goal==='stats'},
{id:'Z1',t:'zkp',st:'cond',src:['C'],if:'Outsiders must verify results without seeing data',then:'Zero-knowledge proofs for specific claims; practical for simple statements only.',test:a=>a.verify==='yes'}
];
function dpOn(a){return a.curator==='no'||(a.goal==='stats'&&(a.recip==='public'||a.recip==='partner'||(a.rel==='ongoing'&&a.recip!=='internal')))||(a.goal==='model'&&a.recip!=='internal')||(a.goal==='share'&&a.recip!=='internal')}
const DPK=['curator','goal','recip','rel'];
for(const r of RULES){const s=r.test.toString(),k=new Set((s.match(/a\.(\w+)/g)||[]).map(x=>x.slice(2)));if(s.includes('dpOn('))DPK.forEach(x=>k.add(x));r.keys=[...k]}

function guide(id,a){
  const g={
  gov:['Minimum necessary: list every field and the question it serves.','Access: role-based and expiring, with every query logged.','Retention: deletion dates for analysis copies, keys and logs.',a.orgs==='multi'?'Agreements: a data use agreement with each party, naming permitted outputs.':null,a.notice!=='yes'?'Transparency: publish a plain-language notice of this use.':null,a.subgrp==='yes'?'Equity: decide with affected communities how small-group results are reported, since protection costs fall on them.':null,a.reuse==='yes'?'Purpose limits: forbid individual-level use and re-identification in every agreement; audit for it.':null,'Breach response: HIPAA Breach Notification Rule for covered entities, FTC rule for apps, plus state breach laws.'],
  law:[`Legal basis: ${{consent:'patient authorization; record its scope and honor revocation',waiver:'IRB or privacy board waiver; document the waiver criteria',lds:'limited data set; strip the 16 direct identifiers and sign a data use agreement',deid:'de-identified data; choose Safe Harbor or Expert Determination',unknown:'not yet established; settle it first'}[a.basis]}.`,a.entity!=='app'?'Federally funded or FDA-regulated research also needs IRB review under the Common Rule (45 CFR 46) or FDA rules.':null,a.prot!=='no'?'Part 2: confirm whether any substance use disorder program records are in the extract; segregate them if consent is missing.':null,a.state!=='no'?'States: list patient states and check each for consumer health data, CMIA-style or sensitive-data consent laws.':null,'Counsel and the privacy officer confirm every point; this tool flags issues and never declares compliance.'],
  ext:['Business associate agreement before any patient data is sent, where a HIPAA entity is involved.','Contract terms: no retention, no reuse or training on inputs, breach notification, deletion at end.','Send the minimum: aggregates or de-identified data where the task allows.',a.ret==='retains'?'This vendor retains inputs: keep patient-level data off it.':null,a.extp==='unknown'?'Authorization unknown: blocked until confirmed.':null],
  pseudo:['Keyed hash (HMAC) or token vault; never a plain hash of name and birth date, which can be brute-forced.','The key stays with the data holder or an honest broker, outside the analysis environment.','A new key per project so tokens cannot be joined across projects.'],
  deid:['Choose the HIPAA route: Safe Harbor removes 18 listed identifiers (including dates more specific than year, and ZIP beyond three digits); Expert Determination has a qualified expert certify very small risk.','Quasi-identifiers: age, sex, ZIP, admission and discharge dates, facility, rare diagnoses.','Generalize: age bands, 3-digit ZIP, per-patient date shifting that keeps intervals exact (needs Expert Determination).','k-anonymity: set k with the privacy officer and report how many records each choice suppresses.',a.prot==='yes'?'l-diversity on the protected attribute.':null],
  sdc:['Minimum cell size: CMS suppresses cells of 1 to 10 in its data; adopt a stated threshold.','Complementary suppression so hidden cells cannot be rebuilt from totals.','Log every released table to catch differencing.',a.small==='small'?'Small groups: widen categories before suppressing.':null],
  cdp:['Central model: the trusted environment computes exactly and adds noise only to what leaves.',`Privacy unit: the patient${a.multi!=='no'?'. One patient has many encounters or claims, so cap each patient\'s contribution first':''}.`,'Sensitivity: a count changes by 1; for sums and means, clip each patient\'s value to a cap fixed in advance.',`Mechanism: ${a.rel==='ongoing'?'Gaussian noise with a zero-concentrated DP accountant, which handles many releases better':'Laplace noise for a small number of releases under pure epsilon'}.`,'Choosing epsilon: start from the smallest group you must report and the precision you need, compute the expected noise (calculator below), and have the privacy officer sign off. The tool never picks epsilon; the Design parameters tab shows a proposed starting point.','Free improvements: rounding, clipping negatives and making subgroups add up cost no extra privacy.','Report confidence intervals that include the DP noise.'],
  ldp:['Each device randomizes its own answer (randomized response) before sending.','Useful only with very large populations.','Use when people report directly and no collector can be trusted.'],
  budget:['Set a total epsilon for the project and allocate it across planned releases before releasing anything.','Composition: privacy loss adds up across releases about the same patients.',a.rel==='ongoing'?'Ongoing releases: no automatic resets; any reset is a documented decision.':null,'Record each release and its epsilon in the audit log.'],
  dpsgd:['Clip each patient\'s contribution per training step, add noise, and track epsilon with an accountant.','Compare against a non-private model inside the trusted environment only.','Run a membership-inference test before release.'],
  psi:['Keyed-hash linkage (with Bloom filters for typos) needs a key holder both sides trust; a PSI protocol does not.','Labeled PSI carries attributes of matched records across, such as the insurer\'s cost for matched patients, without revealing non-matches.','Decide whether even the overlap size may be revealed.'],
  mpc:[`Threat model: ${a.adv==='malicious'?'possibly malicious parties need maliciously secure protocols, at much higher cost':a.adv==='semi'?'honest-but-curious protocols are far cheaper':'unknown; decide before choosing a protocol'}.`,'Collusion: what can two parties learn by combining their views? An honest-majority protocol assumes at most one of three colludes.','Cheap: counts and sums. Heavy: regression and joins.','Protects inputs, not outputs: apply disclosure control or DP to the result.'],
  he:['Additive schemes such as Paillier support sums and averages; fully homomorphic schemes do more but slowly.','Key management decides who learns the decrypted result.'],
  zkp:['Prove that results came from approved code on a committed dataset.','Practical for simple claims; research-grade for whole analysis pipelines.'],
  fl:['Federated analytics for tables; federated learning for models.','Different patient mixes by site can bias results; check site effects.','Pair with secure aggregation and DP-SGD; updates leak on their own.'],
  secagg:['Sites mask updates so the coordinator sees only the sum.','Needs three or more sites to hide anyone.','Plan for sites dropping out mid-round.'],
  synth:['Prefer a DP generator.','Disclosure tests: distance to the closest real record and membership inference.','Utility tests against the uses it will serve.']
  };
  return (g[id]||[]).filter(Boolean);
}

function params(a,R){
  const on=id=>shown(R[id].st),rows=[],n={once:1,few:2,ongoing:'per year',unknown:2}[a.rel];
  if(on('pseudo'))rows.push(['Pseudonymization','Token scheme and key custody','HMAC-SHA-256 with a 256-bit key per project, held by each data holder\'s honest broker; never given to the recipient','Keyed, so tokens cannot be brute-forced; per project, so they cannot be joined across projects (P4)']);
  if(on('deid')){rows.push(['De-identification','k (minimum group size on quasi-identifiers)',a.recip==='public'?'k = 11':'k = 5 inside the enclave or under an agreement; 11 for anything public','5 is common under a data use agreement; 11 matches the CMS small-cell threshold']);
    rows.push(['De-identification','l (distinct sensitive values per group)','l = 2 for yes/no attributes, l = 3 for multi-valued ones','Stops a whole group sharing one diagnosis'])}
  if(on('sdc'))rows.push(['Cell suppression','Minimum cell size','Suppress counts of 1 to 10 (report 11 or more), plus complementary suppression','CMS cell-size policy']);
  if(on('cdp')||on('budget')){
    rows.push(['Differential privacy','Total epsilon',a.rel==='ongoing'?'ε = 1.0 per year, split across scheduled releases':`ε = 1.0 in total, ${n===1?'all on one release':'split 0.5 per release across 2 planned releases'}`,'Within the range of published deployments; gives about ±1.4 points on a rate for a group of 100 at ε = 1 (±2.8 at ε = 0.5)']);
    rows.push(['Differential privacy','Mechanism and δ',a.rel==='ongoing'?'Gaussian with a zCDP accountant, δ below 1 ÷ (10 × patients)':'Laplace, δ = 0 (pure DP)','Laplace is simplest for a few releases; Gaussian composes better over many']);
    rows.push(['Differential privacy','Contribution caps','Each patient contributes one row; 12-month cost clipped at a cap fixed in advance from public benchmarks (for example $50,000)','Bounds sensitivity; the cap must not be computed from the data']);
    rows.push(['Differential privacy','Precision floor','Do not report groups under about 100 patients; widen bands instead','At ε = 0.5, √2 ÷ (ε × 100) ≈ ±2.8 points on a rate; smaller groups exceed a ±3 point target'])}
  if(on('psi'))rows.push(['Linkage','Protocol','PSI between each data holder and the other party on keyed tokens of name, date of birth and member ID (labeled PSI if attributes must travel); only the overlap is revealed','Matched patients are found without revealing non-members']);
  if(on('mpc'))rows.push(['MPC','Parties and adversary model',a.adv==='malicious'?'Maliciously secure protocol (SPDZ family) across the data holders':'Three-party replicated secret sharing (for example the two hospitals and the insurer), honest majority, semi-honest, no two parties colluding; DP noise added inside the protocol before results are opened','Three holders allow an honest majority, the cheapest secure setting; move to malicious security if a partner could cheat']);
  if(on('secagg'))rows.push(['Secure aggregation','Threshold','At least 3 sites per round, tolerating 1 dropout','Two sites cannot hide each other']);
  if(on('dpsgd'))rows.push(['DP-SGD','Training budget','ε ≤ 8, δ = 1 ÷ (10 × patients), per-patient clipping norm 1.0, noise multiplier near 1.0','Common published range for useful clinical models; lower if accuracy allows']);
  if(on('synth'))rows.push(['Synthetic data','Release tests','Distance to closest real record no smaller than a real holdout\'s; membership-inference AUC at most 0.55; key rates within 5 points of the real data','Disclosure and utility both tested before use']);
  return rows;
}

const STL={req:'Required',rec:'Recommended',cond:'Conditional',alt:'Alternative',ask:'Needs an answer',excl:'Excluded',notrec:'Not recommended',notrel:'Not relevant here'};
const PRI={excl:7,ask:6,req:5,rec:4,cond:3,alt:2,notrec:1,notrel:0};
const GROUPS=[['Required and recommended',['req','rec']],['Needs an answer first',['ask']],['Conditional or alternative',['cond','alt']],['Excluded or not recommended',['excl','notrec']],['Not relevant to this use case',['notrel']]];
const CSTL={viable:'Viable with conditions',needs:'Needs information',excl:'Excluded',notneeded:'Not needed'};
const STEPS=[...SECS.map(([s,nm])=>({s,nm})),{s:'R',nm:'Review'}];
const ACCL={none:'No accuracy cost',lossy:'Costs accuracy',indirect:'Indirect accuracy cost'};
const QN=Object.fromEntries(Q.map((q,i)=>[q.id,i+1]));

let a={...CASE},hist=[],prev=null,last=null,open=new Set(),tab='record',rtab='rec',step=0,preset=0,flashSet=[];
try{const s=JSON.parse(localStorage.getItem('pas4')||'null');if(s&&Q.every(x=>x.o.some(o=>o[0]===s[x.id]))){a=s;preset=PRESETS.findIndex(p=>Q.every(x=>p[2][x.id]===s[x.id]))}}catch(e){}
const $=id=>document.getElementById(id);
const lab=(id,v)=>Q.find(x=>x.id===id).o.find(o=>o[0]===v)[1];
const visW=(q,x)=>!q.when||q.when(x);
const vis=q=>visW(q,a);
const tname=id=>TECH.find(t=>t.id===id).nm;
const shown=st=>['req','rec','cond','alt','ask'].includes(st);

function evalWith(x){
  const fired=RULES.filter(r=>r.test(x)),res={};
  for(const t of TECH){const rs=fired.filter(r=>r.t===t.id);let st='notrel';for(const r of rs)if(r.st!=='note'&&PRI[r.st]>PRI[st])st=r.st;res[t.id]={st,rs}}
  return res;
}
const evaluate=()=>evalWith(a);
const LAYERS=[['Inputs','what enters the analysis',['pseudo','deid','ldp']],['Linkage','matching across organizations',['psi']],['Computation','where the analysis runs',['mpc','fl','secagg','he']],['Outputs','what leaves',['sdc','cdp','budget','dpsgd','synth','zkp']],['Governance','law, agreements, people',['gov','law','ext']]];
function archName(){
  if(a.curator==='no')return 'Local collection: randomize at the source';
  if(a.goal==='dev')return 'Synthetic data for development, real records kept out';
  if(a.goal==='ops')return 'Identified operations with access and vendor controls';
  if(a.goal==='share')return 'De-identified or synthetic sharing under agreement';
  if(a.orgs==='multi'&&a.pool==='prohibited')return a.goal==='model'?'Federated training with protected updates':'Federated or secure computation, protected at release';
  if(a.orgs==='multi'&&a.pool==='unknown')return 'Undecided: depends on whether records may be pooled';
  return 'Central analysis in a trusted environment, protected at release';
}

function candidates(R){
  const C=[],an=['stats','model'].includes(a.goal),on=ids=>ids.filter(id=>shown(R[id].st)).map(tname);
  if(an){let st='viable';const met=[],un=[];
    if(a.curator==='no'){st='excl';un.push('No curator may see the raw records (C1)')}
    else if(a.orgs==='multi'&&a.pool==='prohibited'){st='excl';un.push('Raw records may not be pooled')}
    else if(a.orgs==='multi'&&a.pool==='unknown'){st='needs';un.push('Whether records may be pooled (K2)')}
    else{met.push(a.orgs==='one'?'One organization holds the data':'Pooling is allowed under agreement');if(a.curator==='unknown'){st='needs';un.push('Whether a trusted curator exists (C8)')}else met.push('A trusted curator exists')}
    C.push({nm:'Central analysis in a trusted environment',what:'Records come into one secure environment, are analyzed exactly, and are protected where results leave.',st,met,un,tech:on(['pseudo','deid','psi','sdc','cdp','budget','dpsgd']),risk:'One environment holds everything, so insider access and breaches matter most here.'})}
  if(an&&a.orgs==='multi'){let st;const met=['Several organizations hold data'],un=[];
    if(a.pool==='allowed'){st='notneeded';met.push('Pooling is allowed, so central analysis is simpler (K4, F3)')}
    else if(a.pool==='unknown'){st='needs';un.push('Whether records may be pooled (K2, F4)')}
    else{met.push('Raw pooling is prohibited, so records stay where they are');if(a.adv==='unknown'){st='needs';un.push(a.goal==='model'?'Whether sites could poison updates (A2)':'The adversary model between parties (K3)')}else{st='viable';met.push('Adversary model: '+lab('adv',a.adv).toLowerCase())}}
    C.push({nm:a.goal==='model'?'Federated learning across sites':'Federated or secure computation across sites',what:a.goal==='model'?'Each site trains locally; only protected model updates leave.':'Each site computes locally; site results are combined directly or with MPC, and cross-organization joins run under PSI plus MPC.',st,met,un,tech:on(a.goal==='model'?['fl','secagg','dpsgd']:['fl','mpc','he','psi']),risk:a.goal==='model'?'Updates and the final model can leak without secure aggregation and DP.':'Joint results can still disclose, and it costs more to run.'})}
  if(a.goal==='stats'||a.curator!=='yes'){let st;const met=[],un=[];
    if(a.curator==='no'){st='viable';met.push('No collector can be trusted, so people randomize their own answers (L1)')}
    else if(a.curator==='unknown'){st='needs';un.push('Whether a trusted curator exists (C8)')}
    else{st='notneeded';met.push('A trusted curator exists; local noise would cost far more accuracy (L2)')}
    C.push({nm:'Local differential privacy at collection',what:'Each person\'s device adds noise before anything is sent.',st,met,un,tech:on(['ldp','budget']),risk:'Needs very large populations to be accurate.'})}
  if(a.goal==='share')C.push({nm:'De-identified or synthetic sharing',what:'Records are de-identified, or replaced by tested synthetic data, before they leave under an agreement.',st:a.recip==='unknown'?'needs':'viable',met:['Sharing records is the stated purpose'],un:a.recip==='unknown'?['Who receives the records']:[],tech:on(['deid','pseudo','synth','cdp']),risk:'Shared records leave your control; re-identification risk grows with outside data.'});
  if(a.goal==='dev')C.push({nm:'Synthetic development environment',what:'Developers work only on tested synthetic records.',st:'viable',met:['Building or testing software (Y1)'],un:[],tech:on(['synth','pseudo']),risk:'Generators can memorize rare patients, so test before use.'});
  if(a.goal==='ops')C.push({nm:'Identified operations with controls',what:'Care and payment need identities; protection comes from access and vendor controls.',st:'viable',met:['Operations need identified records (P3)'],un:[],tech:on(['gov','ext','pseudo']),risk:'Identified data in daily use, so access control carries the load.'});
  if(a.extp!=='none'){let st='viable';const met=[],un=[];
    if(R.ext.st==='excl'){st='excl';un.push('The vendor retains or reuses inputs (E3)')}
    else if(R.ext.st==='ask'){st='needs';R.ext.rs.filter(r=>r.st==='ask').forEach(r=>un.push(`${r.then} (${r.id})`))}
    else met.push('Vendor approved under agreement (E2)');
    C.push({nm:'Governed external processing',what:'An outside vendor receives only what its agreement allows, ideally aggregates or encrypted data.',st,met,un,tech:on(['ext','pseudo']),risk:'Relies on the vendor honoring its contract.'})}
  return C;
}

const TN={q1:[270,70,220,56,1,['Is a curator allowed to','see the raw records?']],o1:[540,70,196,56,0,['Local DP at the source','central DP excluded (C1)']],q2:[280,160,200,40,1,['What is the data for?']],q3:[24,256,166,56,1,['One organization','or several?']],os:[206,256,166,72,0,['Share de-identified','k-anonymity (D1)','or synthetic data (Y2)']],od:[388,256,166,72,0,['Synthetic data','real records kept out','of development (Y1)']],oo:[570,256,166,72,0,['Care operations','vendor and access','controls (E2, P3)']],oc:[24,376,160,72,0,['Central analysis','in a trusted','environment']],q4:[230,376,160,56,1,['May raw records','be pooled?']],oa:[440,376,160,56,0,['Needs an answer','blocks the choice (K2)']],of:[150,484,180,72,0,['Federated or MPC','statistics across sites','(F2, K1)']],ol:[360,484,180,72,0,['Federated learning','secure aggregation,','DP-SGD (F1, A1, M1)']],q5:[167,604,220,40,1,['Who sees the results?']],r1:[24,700,166,72,0,['No output noise','governance controls','only (G1)']],r2:[206,700,166,72,0,['Cell suppression','(S1); DP if results','could be combined (C4)']],r3:[388,700,166,72,0,['Central DP','with a privacy budget','(C2, C3, B1)']],r4:[570,700,166,72,0,['DP-SGD','plus a membership','inference test (M1)']]};
const TE=[['q1','o1','M490 98H540','no',515,90,'middle'],['q1','q2','M380 126V160','yes',386,147,'start'],['q2','q3','M380 200V222H107V256','statistics or a model',113,243,'start'],['q2','os','M380 200V222H289V256','share records',295,243,'start'],['q2','od','M380 200V222H471V256','build software',477,243,'start'],['q2','oo','M380 200V222H653V256','operations',659,243,'start'],['q3','oc','M107 312V376','one',101,364,'end'],['q3','q4','M107 312V340H310V376','several',208,356,'middle'],['q4','oc','M230 404H184','allowed',207,396,'middle'],['q4','oa','M390 404H440','unknown',415,396,'middle'],['q4','of','M310 432V458H240V484','statistics',234,476,'end'],['q4','ol','M310 432V458H450V484','model',456,476,'start'],['oc','q5','M104 448V580H277V604'],['of','q5','M240 556V580H277V604'],['ol','q5','M450 556V580H277V604'],['q5','r1','M277 644V666H107V700','internal',113,687,'start'],['q5','r2','M277 644V666H289V700','named partner',295,687,'start'],['q5','r3','M277 644V666H471V700','public or ongoing',477,687,'start'],['q5','r4','M277 644V666H653V700','model shared',659,687,'start']];
function treePath(){
  const p=['q1'];
  if(a.curator==='unknown')return {p,stop:'q1'};
  if(a.curator==='no'){p.push('o1');return {p}}
  p.push('q2');
  if(a.goal==='share'){p.push('os');return {p}}
  if(a.goal==='dev'){p.push('od');return {p}}
  if(a.goal==='ops'){p.push('oo');return {p}}
  p.push('q3');
  if(a.orgs==='one')p.push('oc');
  else{p.push('q4');if(a.pool==='allowed')p.push('oc');else if(a.pool==='unknown'){p.push('oa');return {p}}else p.push(a.goal==='model'?'ol':'of')}
  p.push('q5');
  if(a.recip==='unknown')return {p,stop:'q5'};
  p.push(a.goal==='model'&&a.recip!=='internal'?'r4':a.recip==='internal'?'r1':(a.recip==='public'||a.rel==='ongoing')?'r3':'r2');
  return {p};
}
function treeSVG(){
  const {p,stop}=treePath(),pairs=new Set(p.slice(1).map((x,i)=>p.at(i)+'>'+x)),inP=id=>p.includes(id),end=p.at(-1);
  const edge=e=>`<path d="${e[2]}" fill="none" stroke="${pairs.has(e[0]+'>'+e[1])?'var(--acc)':'var(--rule)'}" stroke-width="${pairs.has(e[0]+'>'+e[1])?2.5:1.25}" marker-end="url(#${pairs.has(e[0]+'>'+e[1])?'ta-on':'ta'})"/>`;
  let s=`<svg viewBox="0 0 760 856" role="img" aria-label="Decision tree with the path for the current answers highlighted"><defs><marker id="ta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--rule)"/></marker><marker id="ta-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--acc)"/></marker></defs>`;
  s+=TE.filter(e=>!pairs.has(e[0]+'>'+e[1])).map(edge).join('')+TE.filter(e=>pairs.has(e[0]+'>'+e[1])).map(edge).join('');
  s+=`<text x="380" y="806" text-anchor="middle" font-size="12.5" fill="var(--mut)">Every path also gets the governance baseline (G1) and legal pathway review (G2 to G4, LW1 to LW12);</text><text x="380" y="824" text-anchor="middle" font-size="12.5" fill="var(--mut)">a vendor adds E1 to E4</text>`;
  s+=TE.filter(e=>e[3]).map(e=>{const on=pairs.has(e[0]+'>'+e[1]);return `<text x="${e[4]}" y="${e[5]}" text-anchor="${e[6]}" font-size="11.5" font-weight="${on?700:400}" fill="${on?'var(--acc)':'var(--mut)'}" style="paint-order:stroke;stroke:var(--bg);stroke-width:4px">${e[3]}</text>`}).join('');
  const pr=pairs.has('q4>of')||pairs.has('q4>ol');
  s+=`<text x="316" y="449" font-size="11.5" font-weight="${pr?700:400}" fill="${pr?'var(--acc)':'var(--mut)'}">prohibited</text>`;
  for(const [id,[x,y,w,h,isQ,lines]] of Object.entries(TN)){
    const on=inP(id),fin=id===end,cx=x+w/2,sw=fin||id===stop?3:on?2:1.25;
    const stroke=on?(isQ?'var(--acc)':'var(--ink)'):'var(--rule)',fill=on&&(isQ||fin)?'var(--accbg)':'var(--card)';
    s+=`<g opacity="${on?1:.55}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
    const y0=lines.length===1?y+h/2+4.5:lines.length===2&&isQ?y+23:y+24;
    lines.forEach((t,i)=>{const bold=isQ||i===0;s+=`<text x="${cx}" y="${y0+i*(isQ?17:16)}" text-anchor="middle" font-size="${bold?13:11.5}" font-weight="${bold?600:400}" fill="${bold?'var(--ink)':'var(--mut)'}">${t}</text>`});
    s+='</g>';
  }
  return s+'</svg>';
}
function treeNote(){
  const {p,stop}=treePath(),bits=[];
  for(let i=1;i<p.length;i++){const e=TE.find(x=>x[0]===p.at(i-1)&&x[1]===p.at(i));if(e&&e[3])bits.push(e[3])}
  if(p.includes('of')||p.includes('ol'))bits.splice(bits.indexOf(p.includes('of')?'statistics':'model'),0,'prohibited');
  const end=TN[p.at(-1)][5][0];
  return stop?`Your answers follow: ${bits.join(' → ')||'start'}. The path stops at “${TN[stop][5].join(' ')}”: answer it to continue.`:`Your answers follow: ${bits.join(' → ')}, ending at <b>${end}</b>. The full recommendation adds the technologies from every other rule that fires.`;
}

function card(t,R){
  const r=R[t.id],g=guide(t.id,a);
  return `<details class="tcard ${r.st}${flashSet.includes(t.id)?' flash':''}" data-t="${t.id}" id="card-${t.id}"${open.has(t.id)?' open':''}><summary><span class="st s-${r.st}">${STL[r.st]}</span><span class="nm">${t.nm}</span><span class="fam">${t.fam}</span></summary><div class="body">
${r.rs.length?`<h4>Why</h4><ul class="why">${r.rs.map(x=>`<li><span class="rid">${x.id}</span>${x.st==='note'?'<span class="note">Note: </span>':''}${x.then}</li>`).join('')}</ul>`:'<p class="note">No rule fired for these answers.</p>'}
${shown(r.st)&&g.length?`<h4>Implementation decisions</h4><ul>${g.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}
${t.id==='cdp'&&shown(r.st)?calcHTML():''}
<h4>What it does and does not guarantee</h4><p style="margin:0">${t.g} ${t.ng}</p>
<h4>Accuracy cost</h4><p style="margin:0"><span class="accl a-${t.acc[0]}">${ACCL[t.acc[0]]}.</span> ${t.acc[1]}</p>
</div></details>`;
}
function calcHTML(){return `<div class="calc"><label for="dpE">Epsilon for one release: <output id="dpEo"></output></label><input type="range" id="dpE" min="0" max="40" value="20"><label for="dpN">Patients in the smallest group</label><input type="number" id="dpN" value="${{large:2000,medium:200,small:30,unknown:200}[a.small]}" min="1"><div id="dpOut" style="margin-top:10px"></div></div>`}
function calc(){
  const e=$('dpE');if(!e)return;
  const eps=Math.pow(10,(+e.value-20)/20),n=Math.max(1,+$('dpN').value||1),sd=Math.SQRT2/eps,f=x=>x<10?x.toFixed(1):Math.round(x).toLocaleString();
  $('dpEo').textContent=eps<1?eps.toFixed(2):eps.toFixed(1);
  $('dpOut').innerHTML=`Noise on a rate in that group<div class="big">about ±${f(100*sd/n)} percentage points</div><span class="note">Noise on a count: about ±${f(sd)} patients. Our calculation: the Laplace mechanism adds noise of scale sensitivity ÷ epsilon, whose standard deviation is √2 times that scale (Dwork and Roth, 2014, §3.3). One release, one standard deviation, group size taken as known. The same noise matters far more for small groups.</span>`;
}
function questions(R){
  const out=[];
  const asks=TECH.flatMap(t=>R[t.id].rs.filter(r=>r.st==='ask').map(r=>({r,t})));
  for(const q of Q)if(vis(q)&&a[q.id]==='unknown'){const by=asks.filter(x=>x.r.keys.includes(q.id));out.push({q:q.q,why:`Question ${QN[q.id]}, “${SECS.find(s=>s[0]===q.s)[1]}”${by.length?`. Blocks: ${by.map(x=>`${x.r.id} (${x.t.nm}) ${x.r.then}`).join(' ')}`:''}`,s:q.s})}
  for(const {r,t} of asks)if(!r.keys.some(k=>Q.find(q=>q.id===k&&vis(q)&&a[k]==='unknown')))out.push({q:r.then,why:`${r.id}, ${t.nm}`});
  return out;
}

function renderSteps(){
  $('steps').innerHTML=STEPS.map((st,i)=>{const u=st.s==='R'?0:Q.filter(q=>q.s===st.s&&vis(q)&&a[q.id]==='unknown').length;return `<button type="button" role="tab" data-step="${i}" aria-pressed="${i===step}" aria-selected="${i===step}"><span class="n">${i+1}</span>${st.nm}${u?`<span class="u">${u} unknown</span>`:''}</button>`}).join('');
  $('progbar').style.width=`${(step+1)/STEPS.length*100}%`;
  const st=STEPS.at(step);
  if(st.s==='R'){
    $('qs').innerHTML=`<p class="note" style="margin-top:0">Every answer in one place. Unknown answers become open questions in the decision record.</p>`+SECS.map(([s,nm],i)=>`<h3 style="margin-top:14px">${nm} <button type="button" data-step="${i}" style="min-height:30px;font-size:12.5px;padding:2px 8px;margin-left:6px">Edit</button></h3><ul class="review">${Q.filter(q=>q.s===s&&vis(q)).map(q=>`<li>${QN[q.id]}. ${q.q} <b>${lab(q.id,a[q.id])}</b>${a[q.id]==='unknown'?' <span class="chip">Unknown</span>':''}</li>`).join('')}</ul>`).join('')+navHTML();
    return;
  }
  const qs=Q.filter(q=>q.s===st.s),hidden=qs.filter(q=>!vis(q));
  $('qs').innerHTML=qs.filter(vis).map(q=>`<div class="qq"><div class="top"><span class="q" id="ql-${q.id}"><span class="qn">${QN[q.id]}.</span>${q.q}${q.tag?`<span class="tag tg-${q.tag}">${q.tag}</span>`:''}</span>${a[q.id]==='unknown'?'<span class="chip">Unknown</span>':''}</div><div class="hp">${q.hp}</div><div class="seg" role="group" aria-labelledby="ql-${q.id}">${q.o.map(o=>`<button type="button" data-q="${q.id}" data-v="${o[0]}" aria-pressed="${a[q.id]===o[0]}">${o[1]}</button>`).join('')}</div></div>`).join('')+(hidden.length?`<p class="skip">Skipped for these answers: ${hidden.map(q=>`“${q.q}”`).join(', ')}</p>`:'')+navHTML();
}
function navHTML(){return `<div class="nav"><button type="button" data-go="-1" ${step===0?'disabled':''}>Back</button><button type="button" data-go="1" ${step===STEPS.length-1?'disabled':''}>Next: ${step<STEPS.length-1?STEPS.at(step+1).nm:''}</button></div>`}

function renderResults(R){
  const C=candidates(R);
  $('rtabs').innerHTML=[['rec','Recommendation'],['tree','Decision tree'],['cand',`Candidate architectures (${C.length})`],['tech','Technologies']].map(([k,l])=>`<button type="button" role="tab" data-rtab="${k}" aria-pressed="${rtab===k}" aria-selected="${rtab===k}">${l}</button>`).join('');
  let h='';
  if(rtab==='rec'){
    const cnt=sts=>TECH.filter(t=>sts.includes(R[t.id].st)).length;
    h=`<p class="kicker">Recommended architecture</p><div class="archname">${archName()}</div>
<div class="stack">${LAYERS.map(([nm,d,ids])=>{const ts=ids.filter(id=>shown(R[id].st));return `<div class="layer"><div class="ln">${nm}<span>${d}</span></div><div class="chips">${ts.length?ts.map(id=>`<button type="button" class="tc ${R[id].st}${flashSet.includes(id)?' flash':''}" data-tech="${id}" title="${STL[R[id].st]}">${tname(id)}${R[id].st==='ask'?' ?':''}</button>`).join(''):'<span class="tc none">Nothing needed here</span>'}</div></div>`}).join('')}</div>
<div class="key"><span><i style="background:var(--ink)"></i>Recommended or required</span><span><i style="border-color:var(--acc)"></i>Conditional</span><span><i style="border-color:var(--acc);background:var(--accbg)"></i>Needs an answer</span><span><i style="border-style:dashed;border-color:var(--mut)"></i>Alternative</span></div>
<div class="counts"><div><b>${cnt(['req','rec'])}</b><span>recommended or required</span></div><div><b>${cnt(['cond','alt'])}</b><span>conditional or alternative</span></div><div><b>${questions(R).length}</b><span>open questions</span></div><div><b>${cnt(['excl','notrec'])}</b><span>excluded or not recommended</span></div></div>
<p class="note">Click a technology for why it fired, its implementation decisions, guarantees and accuracy cost.</p>`;
  }else if(rtab==='tree'){
    h=`<div class="fig">${treeSVG()}</div><p class="tree-note">${treeNote()}</p>`;
  }else if(rtab==='cand'){
    h=`<p class="note" style="margin-top:0">Every architecture that could apply to these answers, side by side. Excluded means a known constraint rules it out; needs information means an unknown answer blocks it.</p><div class="cands">${C.map(c=>`<div class="cand ${c.st}"><div class="hd"><b>${c.nm}</b><span class="cs cs-${c.st}">${CSTL[c.st]}</span></div><p>${c.what}</p><div class="cols"><div><h4>Conditions met</h4>${c.met.length?`<ul>${c.met.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p class="note">None yet</p>'}</div><div><h4>${c.st==='excl'?'Ruled out by':'Still needed'}</h4>${c.un.length?`<ul>${c.un.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<p class="note">Nothing blocking</p>'}</div></div><p><span class="note">Technologies:</span> ${c.tech.join(', ')||'none'}</p><p><span class="note">Residual risk:</span> ${c.risk}</p></div>`).join('')}</div>`;
  }else{
    h=GROUPS.map(([g,sts])=>{const ts=TECH.filter(t=>sts.includes(R[t.id].st)).sort((x,y)=>PRI[R[y.id].st]-PRI[R[x.id].st]);return ts.length?`<p class="grp">${g} (${ts.length})</p>${ts.map(t=>card(t,R)).join('')}`:''}).join('');
  }
  $('rpane').innerHTML=h;calc();
}

function recordData(R){
  const L=sts=>TECH.filter(t=>sts.includes(R[t.id].st)),C=candidates(R),fired=RULES.filter(r=>r.test(a));
  return {uc:preset>=0?`${PRESETS[preset][0]}. ${PRESETS[preset][1]}`:'Custom answers.',arch:archName(),
    layers:LAYERS.map(([nm,,ids])=>[nm,ids.filter(id=>shown(R[id].st)).map(id=>tname(id)+(['cond','alt','ask'].includes(R[id].st)?` (${STL[R[id].st].toLowerCase()})`:'')).join(', ')||'none']),
    cands:C.map(c=>`${c.nm}: ${CSTL[c.st].toLowerCase()}${c.un.length?` (${c.un.join('; ')})`:''}`),
    rec:L(['req','rec','cond','alt']).filter(t=>t.id!=='law').map(t=>`${t.nm} (${STL[R[t.id].st].toLowerCase()}): ${R[t.id].rs.filter(r=>r.st!=='note').map(r=>`${r.id} ${r.then}`).join(' ')}`),
    legal:R.law.rs.map(r=>`${r.id}: ${r.then}`),
    no:L(['excl','notrec']).map(t=>`${t.nm} (${STL[R[t.id].st].toLowerCase()}): ${R[t.id].rs.filter(r=>r.st!=='note').map(r=>`${r.id} ${r.then}`).join(' ')}`),
    impl:L(['req','rec','cond']).map(t=>`${t.nm}: ${guide(t.id,a).join(' ')}`),
    params:params(a,R).map(p=>`${p[0]}, ${p[1]}: ${p[2]} [proposed default, team to confirm]`),
    social:fired.filter(r=>/^Social/.test(r.then)).map(r=>`${r.id}: ${r.then}`),
    trade:[...TECH.flatMap(t=>R[t.id].rs.filter(r=>r.st==='note'&&t.id!=='law'&&!/^Social/.test(r.then)).map(r=>`${r.id}: ${r.then}`)),...L(['req','rec','cond']).filter(t=>t.acc[0]!=='none').map(t=>`Accuracy, ${t.nm}: ${t.acc[1]}`)],
    guar:L(['req','rec','cond']).map(t=>`${t.nm}: ${t.g} ${t.ng}`),
    qs:questions(R).map(x=>x.q),
    ans:Q.filter(vis).map(q=>`${QN[q.id]}. ${q.q} ${lab(q.id,a[q.id])}${a[q.id]==='unknown'?' [unknown]':''}`)};
}
const RSEC=[['Recommended architecture','layers'],['Candidate architectures','cands'],['Technologies recommended or conditional','rec'],['Legal pathway issues for counsel','legal'],['Excluded or not recommended','no'],['Implementation decisions still required','impl'],['Proposed parameter defaults (not yet decided)','params'],['Social considerations','social'],['Tradeoffs','trade'],['Guarantees and non-guarantees','guar'],['Open questions','qs'],['Answers','ans']];
function recordText(d){return `PRIVACY ARCHITECTURE DECISION RECORD\nDraft for expert review. Produced by the written decision tree and rulebook; no AI made or worded any recommendation.\nUse case: ${d.uc}\nArchitecture: ${d.arch}\n`+RSEC.map(([t,k])=>`\n${t}\n`+((k==='layers'?d.layers.map(l=>`- ${l[0]}: ${l[1]}`):d[k].map(x=>`- ${x}`)).join('\n')||'- None')).join('\n')+'\n\nReviewers: privacy officer, security architect, legal counsel, domain specialist.'}

function caseHTML(){
  const R=evalWith(CASE),fired=RULES.filter(r=>r.test(CASE));
  const walk=Q.filter(q=>visW(q,CASE)).map(q=>{const rs=fired.filter(r=>r.keys.includes(q.id));return `<tr><td data-l="#" class="num">${QN[q.id]}</td><td data-l="Question">${q.q}${q.tag?`<span class="tag tg-${q.tag}">${q.tag}</span>`:''}</td><td data-l="Answer"><b>${lab(q.id,CASE[q.id])}</b></td><td data-l="Rules it feeds">${rs.length?rs.map(r=>`<span class="rid">${r.id}</span>`).join(' '):'<span class="note">none fire on this answer alone</span>'}</td></tr>`}).join('');
  const P=params(CASE,R);
  return `<div class="case">
<p class="kicker">Case study (fictional)</p><h2 style="margin:2px 0 6px">Multi-site medication adherence study</h2>
<p><b>Question:</b> do adults with a chronic condition who take their medication as prescribed have fewer 30-day readmissions and lower total cost of care over the following 12 months? Each piece lives somewhere different: readmissions in hospital records, adherence in pharmacy fills, cost in insurance claims. The same patient appears in all three under different identifiers.</p>
<div class="parties">
<div><b>Hospital A, urban academic medical center</b>12,400 eligible patients. EHR diagnoses and labs, encounters, medication orders and pharmacy fills, the patient index. May not pool raw records.</div>
<div><b>Hospital B, community hospital</b>7,600 eligible patients, same kinds of data. Raw data stays on site.</div>
<div><b>Insurer</b>Enrollment, claims, allowed and paid amounts. Its members must be matched to hospital patients; it may not see hospital records.</div>
<div><b>Biotech partner</b>Funds the study and receives aggregate results only, under a data use agreement.</div>
</div>
<p><b>Cohort:</b> adults 18 and over, discharged in 2025 with heart failure, type 2 diabetes or hypertension, on at least one maintenance medication. After matching, 9,300 are insurer members with 12 months of claims (5,800 from Hospital A, 3,500 from Hospital B); 6,240 are adherent (proportion of days covered at least 0.8) and 3,060 are not.</p>
<p><b>Outputs:</b> two planned releases to the partner: readmission rates by adherence group and age group, then mean 12-month cost. The smallest reported groups are about 100 patients (ages 18 to 34), after the team widened an 18 to 24 band that the tool flagged (G7).</p>
<p><b>Fields used:</b> record number, name and date of birth (matching only, then replaced by tokens); age, sex, 3-digit ZIP; index admission and discharge dates; diagnosis group; fills and days of supply; 30-day readmission flag; 12-month allowed amount from the insurer.</p>
<h3>The pipeline and its four boundary crossings</h3>
<ol class="cross">
<li><b>Matching: each hospital with the insurer.</b> Private set intersection on keyed tokens of name, date of birth and member ID: only the overlap is revealed, and the insurer learns nothing about members outside the study. <span class="rid">X1</span><span class="rid">P1</span><span class="rid">P4</span></li>
<li><b>Local preparation at each hospital.</b> Vetted EHR queries only; adherence and readmission are computed locally on token-keyed rows. Any record-level extract that leaves its custodian, such as a validation file, is coarsened to k-anonymity first. <span class="rid">P2</span><span class="rid">D2</span><span class="rid">G1</span></li>
<li><b>Joint computation across the three data holders.</b> The data is split both ways: different patients at each hospital, and the insurer's cost column for the same patients. Federated analytics cannot join that column, so the hospitals and the insurer compute on secret shares (MPC). The result is exact and no party sees another's rows. <span class="rid">K1</span><span class="rid">F2</span><span class="rid">F5</span></li>
<li><b>Release to the biotech partner.</b> Noise is added inside the MPC protocol before results are opened, then cell suppression applies to the noisy counts; only reviewed aggregates leave. The insurer, which could use results about individuals, receives aggregates only, and every party and vendor is screened under the DOJ bulk data rule. <span class="rid">S1</span><span class="rid">C4</span><span class="rid">B1</span><span class="rid">G8</span><span class="rid">LW10</span></li>
</ol>
<h3>Walkthrough: all 22 answers and the rules they feed</h3>
<p class="note">Computed live from the rulebook for the case's answers. Four questions are skipped only when one organization holds the data, or no vendor is used; this case answers all 22. Question 14: each holder is trusted with its own records. Question 17: the cloud provider hosting the compute nodes, under a business associate agreement (proposed).</p>
<div class="scroll"><table class="rc"><thead><tr><th>#</th><th>Question</th><th>Answer</th><th>Rules it feeds</th></tr></thead><tbody>${walk}</tbody></table></div>
<h3>What the tool returns</h3>
<p><b>Federated or secure computation, protected at release.</b> ${LAYERS.map(([nm,,ids])=>`${nm}: ${ids.filter(id=>shown(R[id].st)).map(id=>tname(id)+(['cond','alt','ask'].includes(R[id].st)?` (${STL[R[id].st].toLowerCase()})`:'')).join(', ')||'none'}`).join('. ')}.</p>
<p><b>Open questions it raises:</b> whether substance use disorder (Part 2) records are in the extract, the legal basis for the study, and whether a partner could cheat the joint protocol.</p>
<h3>Proposed design parameters for this case</h3>
<div class="banner"><span class="prop">Proposed default</span> These values are a starting point for the team to accept or change before the final paper. The tool itself never chooses them; the privacy officer signs off.</div>
<div class="scroll"><table class="rc"><thead><tr><th>Area</th><th>Parameter</th><th>Proposed default</th><th>Why</th></tr></thead><tbody>${P.map(p=>`<tr><td data-l="Area">${p[0]}</td><td data-l="Parameter">${p[1]}</td><td data-l="Proposed default">${p[2]}</td><td data-l="Why">${p[3]}</td></tr>`).join('')}</tbody></table></div>
<p style="margin-top:14px"><button type="button" data-p="0">Load this case into the questionnaire</button></p>
</div>`;
}

function drawLower(R){
  const qs=questions(R);
  $('tabs').innerHTML=[['record','Decision record'],['case','Hospital case'],['params','Design parameters'],['open',`Open questions (${qs.length})`],['rules',`Rulebook (${RULES.length} rules)`]].map(([k,l])=>`<button type="button" role="tab" data-tab="${k}" aria-pressed="${tab===k}" aria-selected="${tab===k}">${l}</button>`).join('');
  if(tab==='record'){const d=recordData(R);
    $('pane').innerHTML=`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><button type="button" id="cp">Copy as text</button><span class="note" id="cpm">Paste into the paper's appendix or a review ticket.</span></div><div class="rec-doc"><p class="kicker">Privacy architecture decision record. Draft for expert review, produced by the written rulebook; no AI made or worded it.</p><h3 style="margin-top:6px">${d.arch}</h3><p class="note">${d.uc}</p>${RSEC.map(([t,k])=>`<h3>${t}</h3><ul>${(k==='layers'?d.layers.map(l=>`<b>${l[0]}:</b> ${l[1]}`):d[k]).map(x=>`<li>${x}</li>`).join('')||'<li>None</li>'}</ul>`).join('')}<p class="note" style="margin-top:12px">Reviewers: privacy officer, security architect, legal counsel, domain specialist.</p></div>`}
  else if(tab==='case')$('pane').innerHTML=caseHTML();
  else if(tab==='params'){const P=params(a,R);
    $('pane').innerHTML=`<div class="banner"><span class="prop">Proposed default</span> Starting values for the technologies recommended by the current answers. They follow fixed rules from the answers, but they are proposals for the accountable people to confirm, not decisions.</div>${P.length?`<div class="scroll"><table class="rc"><thead><tr><th>Area</th><th>Parameter</th><th>Proposed default</th><th>Why</th></tr></thead><tbody>${P.map(p=>`<tr><td data-l="Area">${p[0]}</td><td data-l="Parameter">${p[1]}</td><td data-l="Proposed default">${p[2]}</td><td data-l="Why">${p[3]}</td></tr>`).join('')}</tbody></table></div>`:'<p>No technology with tunable parameters is recommended for these answers.</p>'}`}
  else if(tab==='open')$('pane').innerHTML=qs.length?`<ol class="qs">${qs.map(x=>`<li><b>${x.q}</b><br><span class="note">${x.why}</span></li>`).join('')}</ol>`:'<p>No open questions: every decisive answer is confirmed.</p>';
  else{const ids=new Set(RULES.filter(r=>r.test(a)).map(r=>r.id));
    $('pane').innerHTML=`<p class="note" style="margin-top:0">The whole decision logic, written by the team. Highlighted rules fire for the current answers. "Note" adds guidance without changing a status. "Questions" lists the question numbers each rule reads.</p><div class="scroll"><table class="rc"><thead><tr><th>Rule</th><th>Technology</th><th>If</th><th>Then</th><th>Status</th><th>Questions</th><th>Source</th></tr></thead><tbody>${RULES.map(r=>`<tr class="${ids.has(r.id)?'on':''}"><td data-l="Rule"><span class="rid">${r.id}</span></td><td data-l="Technology">${tname(r.t)}</td><td data-l="If">${r.if}</td><td data-l="Then">${r.then}</td><td data-l="Status">${r.st==='note'?'Note':STL[r.st]}</td><td data-l="Questions">${r.keys.map(k=>QN[k]).sort((x,y)=>x-y).join(', ')||'all'}</td><td data-l="Source">${r.src.map(s=>SRC[s][1]?`<a href="${SRC[s][1]}">${s}</a>`:s).join(', ')}</td></tr>`).join('')}</tbody></table></div>`}
}

function snap(R){return {r:RULES.filter(x=>x.test(a)).map(x=>x.id),t:Object.fromEntries(TECH.map(t=>[t.id,R[t.id].st])),c:Object.fromEntries(candidates(R).map(c=>[c.nm,c.st])),arch:archName()}}
function render(){
  const R=evaluate(),now=snap(R),ch=[];flashSet=[];
  if(prev&&last){
    if(prev.arch!==now.arch)ch.push(`Architecture: <b>${now.arch}</b>`);
    for(const k in now.c)if(prev.c[k]&&prev.c[k]!==now.c[k])ch.push(`${k}: ${CSTL[prev.c[k]]} → <b>${CSTL[now.c[k]]}</b>`);
    for(const t of TECH)if(prev.t[t.id]!==now.t[t.id]){flashSet.push(t.id);ch.push(`${t.nm}: ${STL[prev.t[t.id]]} → <b>${STL[now.t[t.id]]}</b>`)}
    const add=now.r.filter(x=>!prev.r.includes(x)),drop=prev.r.filter(x=>!now.r.includes(x));
    if(add.length)ch.push(`Rules now firing: <b>${add.join(', ')}</b>`);if(drop.length)ch.push(`Rules no longer firing: ${drop.join(', ')}`);
  }
  $('changes').innerHTML=last?`<b>What changed</b> after ${last}<ul>${(ch.length?ch:['No recommendation moved.']).map(x=>`<li>${x}</li>`).join('')}</ul>`:'<b>What changed</b>: change any answer to see which recommendations move and why.';
  for(const b of document.querySelectorAll('#presets [data-p]'))b.setAttribute('aria-pressed',+b.dataset.p===preset);
  $('pdesc').textContent=preset>=0?PRESETS[preset][1]:'Custom answers.';
  $('undo').disabled=!hist.length;
  renderSteps();renderResults(R);drawLower(R);prev=now;
  try{localStorage.setItem('pas4',JSON.stringify(a))}catch(e){}
}

$('presets').insertAdjacentHTML('beforeend',PRESETS.map((p,i)=>`<button type="button" data-p="${i}">${p[0]}</button>`).join('')+'<span class="sp"></span><button type="button" id="undo">Undo</button>');
$('srcs').innerHTML=Object.entries(SRC).map(([k,v])=>`<li>${k}: ${v[1]?`<a href="${v[1]}">${v[0]}</a>`:v[0]}</li>`).join('');
function setA(n,why,p){hist.push({a:{...a},p:preset});a=n;preset=p;last=why;render()}
document.addEventListener('click',ev=>{
  const t=ev.target.closest('button');if(!t)return;
  if(t.dataset.q){if(a[t.dataset.q]===t.dataset.v)return;const q=Q.find(x=>x.id===t.dataset.q);const n={...a,[q.id]:t.dataset.v};setA(n,`“${q.q}” set to “${lab(q.id,t.dataset.v)}”`,PRESETS.findIndex(p=>Q.every(x=>p[2][x.id]===n[x.id])))}
  else if(t.dataset.p){const i=+t.dataset.p;setA({...PRESETS[i][2]},`loading “${PRESETS[i][0]}”`,i);if(t.closest('#pane'))window.scrollTo({top:0,behavior:'smooth'})}
  else if(t.id==='undo'&&hist.length){const h=hist.pop();a=h.a;preset=h.p;last='undo';render()}
  else if(t.dataset.step){step=+t.dataset.step;renderSteps()}
  else if(t.dataset.go){step=Math.max(0,Math.min(STEPS.length-1,step+ +t.dataset.go));renderSteps()}
  else if(t.dataset.rtab){rtab=t.dataset.rtab;renderResults(evaluate())}
  else if(t.dataset.tech){rtab='tech';open.add(t.dataset.tech);renderResults(evaluate());const c=$('card-'+t.dataset.tech);if(c&&c.scrollIntoView)c.scrollIntoView({block:'nearest'})}
  else if(t.dataset.tab){tab=t.dataset.tab;drawLower(evaluate())}
  else if(t.id==='cp'){const txt=recordText(recordData(evaluate()));try{navigator.clipboard.writeText(txt).then(()=>{$('cpm').textContent='Copied'},()=>{$('cpm').textContent='Copy blocked by the browser; select the record text instead'})}catch(e){$('cpm').textContent='Select the record text to copy'}}
});
document.addEventListener('toggle',ev=>{const d=ev.target;if(d.matches&&d.matches('details.tcard')){d.open?open.add(d.dataset.t):open.delete(d.dataset.t);if(d.open)calc()}},true);
document.addEventListener('input',ev=>{if(ev.target.id==='dpE'||ev.target.id==='dpN')calc()});
render();

}
</script>
</body>
</html>

````
