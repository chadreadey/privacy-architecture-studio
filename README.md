# Privacy Architecture Studio

**Open the tool: https://privacy-architecture-studio.vercel.app**

A decision aid for choosing privacy-enhancing technologies for a health data project. You answer 22 multiple-choice questions about the project (who receives the output, how the data is held, what the parties are allowed to do), and the tool shows which technologies fit, which are ruled out, and why.

Built for an ORCS 4201 paper at Columbia. The paper's case study, two hospitals and an insurer sharing aggregate results with a biotech partner, is the first worked example in the tool.

## What it does

- **Fixed rules, no model.** 67 written rules map answers to technologies such as differential privacy, private set intersection, secure aggregation, pseudonymization and cell suppression. No language model makes or words a recommendation.
- **Every result is traceable.** Each recommendation lists the rule IDs that fired and the answers that triggered them.
- **Deterministic.** The same answers always give the same result.
- **"Unknown" is never treated as permission.** An unanswered legal or trust question blocks the options that depend on it.
- **Conflict checks.** Answers that cannot all hold at once are flagged.
- **Six worked examples**, including the paper's multi-site hospital study, a public quality dashboard and a cross-hospital risk model.

## What it is not

The tool does not certify compliance with HIPAA or any other law. Its numeric settings are labelled "Proposed default": they are starting points for a team to review, not requirements.

## Run it locally

Needs Node 22 and pnpm.

```bash
pnpm install
```

```bash
pnpm dev
```

```bash
pnpm test
```

```bash
pnpm build
```

## Layout

| Path | Contents |
| --- | --- |
| `src/engine/` | Questions, rules, technology cards, conflict checks and the evaluator. Pure functions, no UI. |
| `src/screens/` | Landing page, questionnaire, result and decision-tree screens. |
| `tests/` | Engine tests, a snapshot that pins rule outcomes, and a parity test against the original prototype. |
| `legacy/` | The original single-file prototype, kept frozen as the parity reference. It is not deployed. |
| `docs/` | Design notes and implementation plans. |

Stack: Vite, React 19, TypeScript, vitest. Hosted on Vercel.
