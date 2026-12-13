# Content Fixes Implementation Plan

**Goal:** Correct six technically wrong statements in the app's rule text, technology cards, proposed parameters, case-study captions and k-anonymity explainer. No decision logic changes.

**Architecture:** Text-only edits in `src/engine/` and one copy edit in `src/screens/result/Explainers.tsx`. `legacy/index.html` is frozen and NOT edited. `tests/parity.test.ts` compares the engine with the legacy page, so it gets an explicit, named list of intentional text divergences; everything else stays under parity.

**Tech Stack:** Vite, React 19, TypeScript strict, vitest, pnpm.

## Global Constraints

- No question is added, removed, reordered or reworded. No rule ID is added, removed or renamed. No rule `test`, `st`, `t` or `keys` changes. `evaluate(a).firedIds`, every technology status, the architecture name and the tree path are identical before and after for every answer set.
- `legacy/index.html` and `legacy/test/*` are not modified.
- Never claim compliance. Parameters stay labelled as proposals; the "Proposed default" framing in the UI is untouched.
- Plain, short sentences in the same voice as the surrounding text. No new numbers unless computed by existing functions.
- Do not weaken the parity test beyond the listed strings: divergences are an explicit list keyed by rule id / field, each with a one-line reason. A divergence not on the list must still fail.
- One commit, title format `Area: what changed and why`. Do not push.

---

### Task 1: Fix the six statements, pin them with tests

**Files:**
- Modify: `src/engine/rules.ts` (text of C1, L1, X1, S1, P4 only), `src/engine/tech.ts` (cards `pseudo`, `psi`, `secagg`), `src/engine/evaluate.ts` (`params` rows), `src/engine/presets.ts` (`CASE_STEPS.match`, `CASE_STEPS.rel`), `src/engine/explain.ts` (`KAnon`), `src/screens/result/Explainers.tsx` (k-anonymity copy near line 122), `tests/parity.test.ts`
- Create: `tests/content-fixes.test.ts`, `tests/fixtures/logic-snapshot.json`

**The six errors and the required wording outcome**

1. **Matching on per-holder keyed tokens.** Tokens made with different keys cannot be matched.
   - `CASE_STEPS.match`: matching is a PSI protocol on normalized name, date of birth and member ID; only the overlap is revealed; study tokens are assigned by each holder and are not used for matching. Must not contain "keyed tokens".
   - `params` Pseudonymization row: key is per project and per holder; tokens are local study IDs, never used to match across holders; why-text says cross-holder matching goes through PSI.
   - `params` Linkage row: PSI on normalized identifiers, not "on keyed tokens".
   - Rule X1 `then`: recommend a PSI protocol; say keyed-hash linkage needs one shared key held by a party everyone trusts, who can then test guesses. Rule P4: adjust only as far as needed so it does not imply per-holder tokens match across parties.
   - `tech.ts` `pseudo` card: same point in one sentence if the card implies matching.
2. **CMS rule applied to non-CMS data.** The CMS 1–10 cell-size policy binds CMS data files only.
   - `params` Cell-suppression row and De-identification k row: thresholds presented as a proposed team choice borrowed from the CMS policy, stating that the policy itself binds only CMS data files. No text may say a value "matches" or is required by CMS.
3. **Suppression on true counts after DP noise.**
   - Rule S1 `then`: without DP, suppress small true counts with complementary suppression; with DP noise, apply a pre-declared minimum to the noisy counts instead, because suppressing on true counts reveals them. Keep "log releases".
   - `params` Cell-suppression row: when DP is in the plan (`on('cdp')||on('budget')`), the default is "withhold any cell whose noisy count is under 11; threshold fixed before release", and the why-text says this keeps the DP guarantee but cannot certify the true count. Otherwise true-count suppression of 1–10 with complementary suppression.
   - `CASE_STEPS.rel`: noise added inside the computation before results are opened; cells whose noisy count is under the pre-set minimum are withheld; no check uses true counts. Keep the rule ids string and the last sentence about who receives what.
4. **"No curator" leaves only local DP.**
   - Rule C1 `then`: central DP with a curator who sees raw records is not available; local DP needs no further trust; if a secure computation or secure aggregation is authorized, noise can be added inside it instead, at better accuracy. Must not contain "use local DP instead".
   - Rule L1 `then`: keep the first sentence; add that the alternative (noise inside a secure computation) needs an authorized protocol.
5. **k-anonymity "at most 1/k".**
   - `Explainers.tsx`: say that if the attacker knows only these attributes and treats the k rows as equally likely, a guess is right 1 time in k; that outside knowledge can do better; and that if all k rows share a diagnosis the attacker learns it without picking a row. Must not contain "at most".
   - `explain.ts`: rename `maxChance` to `uniformGuess` and fix its doc comment; update every reader.
6. **Card overstatements.**
   - `tech.ts` `secagg`: replace "Needs three or more sites to hide anyone." with: with two sites each can subtract its own update from the sum; more sites help only if they do not collude. `params` Secure-aggregation why-text likewise ("three is a minimum, not a guarantee").
   - `tech.ts` `psi`: do not recommend Bloom filters; if mentioned, say Bloom-filter linkage has published re-identification attacks.

- [ ] **Step 1:** Before editing, capture a logic snapshot: for the six `PRESETS` plus 500 seeded pseudo-random answer sets, record `firedIds`, per-technology `st`, `architecture`, and `treePath(a).p` using the current code, written to `tests/fixtures/logic-snapshot.json`. `tests/content-fixes.test.ts` asserts the engine still equals the fixture (the "no logic change" guard; it must pass before and after the edits).
- [ ] **Step 2:** Add failing wording tests to the same file, one group per error above, asserting the "must not contain" strings are gone and a distinctive phrase of the new text is present, checked on real outputs: `ruleById('C1').then`, `params(CASE, evalWith(CASE))`, `CASE_STEPS`, the tech card accessor, and (for #5) the source text of `Explainers.tsx` read from disk. Also assert: for an answer set with DP off and `sdc` in the plan, the suppression row is the true-count version; for CASE (DP on) it is the noisy-count version.
- [ ] **Step 3:** Run `pnpm vitest run tests/content-fixes.test.ts` — snapshot test PASS, wording tests FAIL.
- [ ] **Step 4:** Make the edits.
- [ ] **Step 5:** In `tests/parity.test.ts`, add `INTENTIONAL_DIVERGENCES`: an explicit list of the changed strings (rule id + field, tech card id + line, params row label, CASE_STEPS key), each with a reason. Apply it so those specific values are exempt and all others are still compared. Add one assertion that every entry in the list actually differs from legacy (no stale exemptions).
- [ ] **Step 6:** Run `pnpm test` and `pnpm build` — all pass. Report exact counts.
- [ ] **Step 7:** Commit: `Content: fix matching, CMS, suppression-under-DP, local-DP and k-anonymity statements that were technically wrong`
