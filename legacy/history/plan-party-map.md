# Party map — implementation plan

**Goal:** add the party map with motive toggles above the existing page (design: `docs/design.md`).
**Architecture:** `index.html` = `current.html` + one new `<section id="map">` and a `renderMap(R)` called from `render()`. Engine (Q, RULES, TECH, evalWith, archName, questions, params) untouched. Toggles are ordinary `data-q`/`data-v` buttons, so the existing click handler, Undo, "what changed" and localStorage work unchanged.
**Tests:** `test/regression.test.mjs` (node:test) slices the engine out of the page's script, runs it in `node:vm`, checks Appendix F.

## Global constraints
Handoff §2 in full. No rule/question id or order changes. Single self-contained HTML.

## Tasks
1. **Regression tests**: all 6 presets × 17 techs vs Appendix F; hospital fired-rule list, architecture name, 3 open questions; the 4 one-answer tests from handoff §8. Must pass on `current.html` first, then `index.html`.
2. **Map markup + CSS**: grid of data holders | crossing into computation | hub | release crossing | recipient. Vendor card under hub; governance band and open-questions strip below. One column under 960px.
3. **Crossing table `XING`**, numbered in the paper's order: 1 Matching (`psi`), 2 Local preparation (`pseudo`, `deid`, `ldp`), 3 Joint computation (`mpc`, `fl`, `he`, `secagg`), 4 Release (`cdp`, `sdc`, `budget`, `dpsgd`, `zkp`, `synth`); vendor (`ext`); governance (`gov`, `law`). Shown statuses plus excluded (struck through). Chip = short name + non-note rule IDs; click reuses the `data-tech` handler.
4. **Cast labels** `CAST[preset]`, remembered from the last loaded preset; never read by rules.
5. **Motive toggles**: holders `pool`, `adv`, `reuse`; hub `curator`; recipient `recip`. Unknown always present.
6. **Change line, flash, first-visit hint** (pooling toggle on the hospital case; `pas4hint`).
7. **Browser check** of all 6 presets at 1440 and 390 wide; publish as a new private artifact.
