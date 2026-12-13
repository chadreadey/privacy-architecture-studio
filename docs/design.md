# Privacy Architecture Studio: web app rebuild

Status: draft for Chad's approval, 2026-12-12. Deadline: hosted and working for the paper on 2026-12-14.

## Intent

Turn the single-file prototype (`legacy/index.html`) into a hosted web app that a privacy officer or the professor can open from a link. It should read like a high-end interactive explainer, not a form. The rulebook, decision tree and conflict checks stay exactly as they are: the rebuild changes the presentation, not the logic.

## Decided

- **Hosting:** Vercel, static build, public URL. Vercel CLI is logged in as `chadreadey-7282`.
- **Stack:** Vite + React + TypeScript, pnpm. Motion (the `motion` package) for animation. No backend, no LLM, no analytics. Answers stay in the browser's localStorage, read and written inside try/catch.
- **Look:** editorial explainer (the style of an interactive news feature): big type, a sticky graphic beside the text that changes as you go, diagrams that animate as you read.
- **Deadline:** must be live and verified by Dec 14.

## Hard constraints (from the handoff, unchanged)

No LLM writes or chooses any recommendation. Multiple choice only. Unknown never becomes a permission. Same answers, same result. No AI-agent framing. Never claims compliance. Parameters labelled "Proposed default". Rule IDs, question order and question IDs unchanged.

## How it's built

1. **Engine, ported unchanged.** The rule engine (questions, 67 rules, technologies, examples, decision tree, conflict table, parameters) moves from the HTML file into `src/engine/` as plain TypeScript. No UI code imports anything that changes a rule.
2. **Proof the logic did not change.** A parity test runs the old engine (from `legacy/index.html`) and the new one on every worked example plus 2,000 random answer sets, and requires identical output: rule IDs fired, technology statuses, architecture name, candidates, open questions, conflicts, tree path. The existing 18 tests are ported too.
3. **Safety net first.** Before any redesign, the current single-file version goes live on Vercel, so a working hosted link exists even if the redesign slips.

## The experience

- **Opening:** one screen. A headline about where patient data goes and what protects it at each hand-off, a Start button and the worked examples as cards.
- **Questionnaire as chapters.** The five parts are chapters. Each question is one large step on the left; on the right a sticky graphic shows the decision tree with your path lit, plus what your last answer added (rules, conflicts). This is the current behaviour, restyled.
- **Result as a story you scroll.** The verdict and any conflicts open the page. Then each hand-off of the data (match, prepare, compute, release) is its own section. A sticky diagram of the data's journey highlights the current stage, and that section's technologies come with their explainers inline: the epsilon slider, local DP, k-anonymity, suppression, budget, DP-SGD, and "who sees what". The decision record and copy button close the page. Rulebook, parameters and every technology stay reachable in a reference section.
- **Type and colour.** A serif display face for headlines, a clean sans for text, monospace for rule IDs. Warm paper ground, ink, one accent, amber for open questions, red only for exclusions and conflicts. Final typefaces get picked in the first design pass.
- **Motion.** Purposeful only: question transitions, the tree drawing itself, the journey diagram advancing on scroll. All of it respects reduced-motion settings.
- **Phone.** The sticky graphic moves below the text and the journey diagram becomes a compact stepper.

## Repository

Git repo in this folder: `legacy/` (prototype and its tests), `docs/` (handoff, this design), `src/`, tests. Pushed to a new private GitHub repo, `chadreadey/privacy-architecture-studio`. The main branch deploys to Vercel production.

## Order of work, each with its check

1. Repo, scaffold, and the legacy page deployed to Vercel. **Check:** the public URL loads and its 18 tests pass.
2. Engine port. **Check:** parity test plus the ported tests pass.
3. Questionnaire screens. **Check:** click through a full run on desktop and phone with no console errors.
4. Result story and explainers. **Check:** all 6 worked examples render, conflicts show, sliders work.
5. Polish, accessibility pass, production deploy. **Check:** production URL, Lighthouse accessibility score, phone check.

## Not in scope

Accounts, saving to a server, editing the rulebook in the app, a demo video (Hyperframes can do one after Dec 14).

## Left to the builder

Component structure, exact typefaces and colour values, animation timings, copy inside the new layouts (it must keep the rule text verbatim).
