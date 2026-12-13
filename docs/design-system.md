# Design system: Privacy Architecture Studio

Status: v1, 2026-12-12. Follow this literally. If a screen needs something this page does not cover, add a token or a primitive and document it here; do not hard-code a value in a screen.

Files: tokens in `src/styles/tokens.css`, base styles in `src/styles/global.css`, fonts in `src/styles/fonts.css`, motion tokens in `src/design/motion.ts`, status vocabulary in `src/design/status.ts`, primitives in `src/components/ui/` (import from `src/components/ui`). `src/App.tsx` is a temporary specimen page that renders every primitive; `src/design/specimen/` holds its sample graphics and is not for reuse.

## 1. Direction

An editorial explainer: the page reads like a long-form data-journalism feature about one project's data. Big confident serif headlines, a sans for reading, a mono face for rule IDs and numbers. Warm paper, carbon ink, one cobalt accent. Amber means "needs an answer". Red means "excluded" or "conflict" and nothing else. On wide screens a graphic sticks beside the scrolling text; on phones it stacks.

What it must never look like: purple gradients, glassmorphism, blob backgrounds, cards inside cards, emoji, all-caps eyebrow labels, a "→" glued to buttons, meta strings joined with middle dots.

### The one memorable detail: the provenance rail

Every recommendation is traced to a numbered rule, so the rule IDs are part of the typography, not a footnote. On screens 1024px and wider, the article column reserves a 6.5rem left margin (the rail). A passage wrapped in `<Provenance rules={['C4','B1']}>` hangs its rule chips in that margin, joined to the text by a 2px rule-line, the way a scholarly edition hangs line numbers. Hover or focus any `RuleId` and every chip with the same ID on the page turns solid cobalt, and every Provenance line that cites it turns cobalt too (`RuleHighlightProvider`). Below 1024px the chips sit inline above the passage.

Use it for every sentence that states what the tool recommends and why. Do not use it for decoration or for text that no rule produced.

## 2. Typefaces

All self-hosted through `@fontsource-variable/*` (no Google Fonts request). All three include Greek, so ε and δ render in the intended face everywhere.

| Role | Face | Why | Token |
|---|---|---|---|
| Display and headlines, lede, big numbers | **Literata Variable** (opsz 7–72, wght 200–900) | A book face with a real optical-size axis: at 100px it tightens into a high-contrast display cut, at 20px it is a sturdy reading serif. Feels like a serious publication, not a startup. | `--font-display` |
| Reading text and UI | **IBM Plex Sans Variable** (wght 100–700) | Institutional, technical, very legible at 15–17px; carries over from the prototype so the professor sees continuity. | `--font-text` |
| Rule IDs, question numbers, parameters, key labels | **JetBrains Mono Variable** (wght 100–800) | Distinct zero and one, tabular by default, has Greek for ε. Rule IDs must never be confused (C1 vs Cl, LW10 vs LWIO). | `--font-mono` |

Rules: headlines use Literata only. Body copy uses Plex Sans only. Mono is for identifiers and numbers only: rule IDs, question IDs (Q14), parameters (ε = 1.00, k = 5), keyboard keys. Never set a sentence in mono. Never use italic or a colour change to stress one word in a headline. Sentence case everywhere; no all-caps labels.

## 3. Colour

Light only, by design (`color-scheme: light`): the paper ground is the identity. Ratios measured against `--paper` (#f4f2ec) unless noted. Body text must reach 4.5:1; UI strokes and graphic marks 3:1.

| Token | Hex | Contrast | Use |
|---|---|---|---|
| `--paper` | #f4f2ec | ground | Page background |
| `--paper-2` | #ebe8e0 | | Inset ground: explainer plates, note callouts, table hover |
| `--paper-3` | #e1ddd2 | | Pressed state on paper-2 |
| `--ink` | #1a1f2b | 14.72:1 | Headlines, body, Required |
| `--ink-2` | #4f5563 | 6.67:1 | Secondary text, captions, ledes in muted Prose |
| `--ink-3` | #5f6473 | 5.27:1 | Tertiary text, axis labels, Not relevant (smallest allowed text colour) |
| `--line` | #d9d5ca | 1.31:1 | Hairline dividers only (decorative) |
| `--line-strong` | #8a867b | 3.25:1 | Control borders, unlit graphic strokes |
| `--accent` (cobalt) | #2340c4 | 7.21:1 | Links, selection, the lit path, Recommended, focus ring |
| `--accent-strong` | #1a2f96 | 9.92:1 | Hover/pressed accent |
| `--accent-tint` | #e4e8f8 | accent on it 6.61:1 | Selected option ground, Conditional, highlighted table rows |
| `--amber-ink` | #875200 | 5.79:1 (5.49:1 on tint) | Amber text |
| `--amber-mark` | #b87400 | 3.39:1 | Amber strokes, glyphs, callout edge (non-text) |
| `--amber-tint` | #f8ebcf | | Open-question ground |
| `--red` | #b42318 | 5.87:1 (5.26:1 on tint) | Excluded, conflict text and strokes |
| `--red-tint` | #f8e1dc | | Conflict callout ground |
| `--white` | #ffffff | 8.07:1 on accent, 6.57:1 on red | Text on filled accent or red only |

One accent. Cobalt is the only hue that means "the tool's answer". Do not introduce a second accent, a green for "good", or a gradient.

## 4. Status colours: usage rules

Codes match the engine (`src/design/status.ts`). Always render a status with `StatusTag` (or `StatusGlyph` inside a graphic); every status has a shape glyph so colour is never the only signal.

| Status | Code | Glyph | Drawn as | Use only for |
|---|---|---|---|---|
| Required | `req` | filled square | ink plate, paper text | A rule makes the control mandatory |
| Recommended | `rec` | filled circle | cobalt plate, white text | A rule recommends it |
| Conditional | `cond` | half-filled circle | accent tint, cobalt text | Recommended if a stated condition holds |
| Alternative | `alt` | dashed circle | dashed `--line-strong` outline, ink-2 text | A workable substitute |
| Not recommended | `notrec` | circle with bar | `--line-strong` outline, ink-3 text | A rule advises against it |
| Not relevant | `notrel` | small dot | text only, ink-3 | No rule fired. Never shown on the map or journey |
| Needs an answer | `ask` | diamond | amber tint, amber mark border, amber ink | An Unknown answer blocks the decision |
| Excluded | `excl` | circle with slash | red outline, red text, never filled | A rule rules it out |
| Conflict | `conflict` | cross | red plate, white text | Two answers contradict (T1, T2 …) |

Hard rules:
- Amber appears only for Unknown answers and the `ask` status: the Unknown choice, open-question callouts, the open count in the Stepper, a stopped tree node. Never for warnings, legal tags or emphasis.
- Red appears only for `excl` and conflicts. Never for errors in form validation (there is no free-text input), never for "delete", never decoratively.
- A conflict outranks an exclusion visually (filled vs outlined). Do not fill an Excluded tag.
- Recommended is the only filled cobalt mark in a list of statuses; do not fill other things cobalt next to it.
- Never write "compliant", "approved" or "safe" in a status or headline. The tool flags issues for review.

## 5. Type scale

Root 16px. Fluid sizes clamp between a 360px and a 1440px viewport.

| Token | Size | Line height | Face / weight | Use |
|---|---|---|---|---|
| `--fs-display` | 48–104px | 1.04, −0.022em | Literata 500 | One per page: the opening headline. `Headline size="display"`, max 18ch |
| `--fs-h1` | 40–72px | 1.04, −0.022em | Literata 550 | Result verdict, chapter openers. Max 20ch |
| `--fs-h2` | 28–40px | 1.14, −0.012em | Literata 600 | Questions, hand-off sections. Max 30ch |
| `--fs-h3` | 22–26px | 1.14 | Literata 600 | Sub-sections, journey stage names. Max 32ch |
| `--fs-stat` | 36–56px | 1.0 | Literata 500, tabular | `Stat` numerals |
| `--fs-lede` | 20–24px | 1.42 | Literata 400 | Standfirst under a headline, max 40ch |
| `--fs-lg` | 20px | 1.35 | Plex 500 | Choice labels, h4 |
| `--fs-md` | 17px | 1.62 | Plex 400 | Body copy, max 64ch |
| `--fs-sm` | 15px | 1.35–1.55 | Plex 400–600 | UI text, buttons, secondary copy |
| `--fs-xs` | 13px | 1.25–1.5 | Plex 600 / Mono 560 | Kickers' labels, tags, rule IDs, captions |
| `--fs-micro` | 12px | | Mono 500 | Key hints, table meta |

`text-wrap: balance` on headings, `pretty` on paragraphs (set globally). Numbers that change use `font-variant-numeric: tabular-nums` (the `.num` utility, built into `Stat`, `Slider`, mono).

## 6. Space

4px base. Use only these: `--sp-1` 4, `--sp-2` 8, `--sp-3` 12, `--sp-4` 16, `--sp-5` 24, `--sp-6` 32, `--sp-7` 48, `--sp-8` 64, `--sp-9` 96, `--sp-10` 128.

Rhythm: inside a component 8–16; between a headline and its text 16–24 (`Section` gap is 24); between sections 48 top and bottom (`Section spacing="md"`); chapter openers 96 top (`spacing="lg"`). Radii: 2px chips and tags, 4px buttons and choices, 6px callouts and graphic plates. No shadows on surfaces; the only shadow is `--shadow-lift` on the slider thumb.

## 7. Layout grid

- Page frame: max 82rem (1312px), side padding 16–48px (`PageFrame`).
- **≥ 1024px (`lg`)**: `StickyLayout` is two columns. Left: rail (6.5rem) + article (max 40rem). Right: sticky graphic, min 20rem, takes the rest; `asideWidth="wide"` narrows the article to 34rem and gives the graphic 1.25fr (use for the result journey). Column gap 32–80px. The graphic sticks at `--sticky-top` (masthead + 24px) and scrolls internally if taller than the viewport.
- **< 1024px**: one column. The graphic goes after the article (`mobileAside="after"`, default) or before it (`"before"`). Provenance chips go inline.
- **< 768px (`md`)**: Stepper collapses to chapter markers, current chapter keeps its label.
- **< 600px (`sm`)**: DataTable rows stack as label/value blocks.
- Breakpoints, as used in CSS: 600, 768, 1024. Use `min-width: 1024px` for the two-column switch; do not invent new breakpoints.
- Text is left aligned everywhere. Nothing is centred except the contents of square markers.

## 8. Motion

Motion for React (`motion/react`), wrapped once in `<MotionConfig reducedMotion="user">` in `main.tsx`. Every primitive also checks `usePrefersReducedMotion()` and shows the end state. CSS durations collapse to 0 under `prefers-reduced-motion` (tokens.css). Only animate `transform`, `opacity`, `pathLength` and CSS variables that feed a transform. Never `transition: all`.

| Token | Value | Use |
|---|---|---|
| `duration.instant` / `--dur-instant` | 120ms | Press feedback (scale 0.97) |
| `duration.fast` / `--dur-fast` | 180ms | Hover, selection, colour, exits |
| `duration.base` / `--dur-base` | 320ms | Question-to-question, callout enter, stepper fill |
| `duration.slow` / `--dur-slow` | 600ms | Section reveal |
| `duration.draw` / `--dur-draw` | 900ms | A path drawing itself, journey spine advancing |
| `duration.tick` | 700ms | `Stat` number ticking |
| `ease.out` | cubic-bezier(0.22, 1, 0.36, 1) | Everything entering or settling |
| `ease.inOut` | cubic-bezier(0.65, 0, 0.35, 1) | Things travelling: paths drawing, highlight moving |
| `ease.exit` | cubic-bezier(0.4, 0, 1, 1) | Things leaving; exits are shorter than enters |
| `distance.step` | 24px | Question transition offset (horizontal) |
| `distance.reveal` | 16px | Section reveal rise |
| `distance.nudge` | 8px | Callout enter |
| `stagger` | 0.06s | Between siblings; never above 0.08 |

Principles:
1. Motion answers an action or marks progress. The allowed moments: a section reveals once as it enters; the decision-tree path draws when an answer changes it; the journey spine advances as the reader scrolls to the next hand-off; a number ticks when it changes; one question slides out and the next in; a callout nudges in when an answer creates it.
2. One orchestrated moment per view. Do not stack a reveal, a draw and a tick on the same element.
3. No looping animation, no parallax, no hover lift on content.
4. Reduced motion: no transforms, no drawing, no ticking. Show the end state immediately (crossfade of ≤ 120ms is allowed for step changes).

## 9. Components (`src/components/ui`)

| Component | Props (main) | Notes |
|---|---|---|
| `AppShell` | `mastheadSlot?`, `title?`, `onHome?`, `colophon?`, `children` | Skip link, sticky masthead (56px), `<main id="main">`, colophon with the advisory notice by default. Wrap the whole app once. |
| `PageFrame` | `children`, `className?` | Max width + side padding. |
| `RuleHighlightProvider` | `children` | Wrap the app once so rule cross-highlighting works. |
| `Kicker` | `children`, `marker?`, `as?` | Sentence-case line above a headline, cobalt. `marker` is a mono box: chapter letter "C" or hand-off number "3". |
| `Headline` | `level` 1–4, `size?` display/h1/h2/h3, `id?`, `focusable?` | `level` is semantics, `size` is look. Use `focusable` on step headlines and move focus to them on step change. |
| `Prose` | `size?` lede/body/small, `muted?`, `as?` | Measure and rhythm for paragraphs and lists. |
| `RuleId` | `id`, `text?`, `onSelect?`, `fired?` | Mono chip. With `onSelect` it is a button (24px+ hit area). `text` becomes the tooltip and accessible name. |
| `RuleIds` | `ids`, `onSelect?`, `textOf?`, `vertical?` | A run of chips; renders nothing when empty. |
| `Provenance` | `rules`, `children`, `onSelectRule?`, `textOf?` | The rail. Only hangs inside `StickyLayout`'s article (or any `[data-rail]` container with left padding `--rail`). |
| `StatusTag` | `status`, `size?` sm/md, `children?` | Label comes from `STATUS`; do not override except for a shorter label in tight graphics. |
| `StatusGlyph` | `status` | The 12px shape alone, for graphics and legends. Colour it via `color`. |
| `Button` | `variant?` primary/secondary/quiet, `size?` md/lg, `shortcut?`, native button props | One `primary` per view. 44px min height. `shortcut` shows a key hint (hidden on touch devices); wire the key yourself. |
| `ChoiceGroup` | `labelledBy`, `options: {value,label,hint?,tone?}[]`, `value`, `onChange`, `globalShortcuts?` | A question's answers. `aria-pressed` buttons in a labelled group; number keys pick (document-wide with `globalShortcuts`, else when focus is inside), arrows move focus. Give the "Unknown" option `tone: 'unknown'`: amber key, and "Recorded as an open question" when chosen. A cobalt bar slides between options (shared layout animation). Selecting must not auto-advance; advance on the Next button or Enter. |
| `ChoiceButton` | `index`, `label`, `hint?`, `selected`, `onSelect`, `tone?` | Used by ChoiceGroup; use directly only for one-off option lists. |
| `Callout` | `variant` open/conflict/note, `title`, `children?`, `rules?`, `label?`, `actions?`, `animateIn?` | Tinted block with a 4px tone edge. `open` = amber, `conflict` = red, `note` = paper-2 (use `label="Proposed default"` for parameters). Never nest a callout in a callout or a panel with a border. |
| `StickyLayout` | `children` (article), `aside`, `asideLabel`, `mobileAside?`, `asideWidth?` | The two-column feature layout; reserves the rail. |
| `Section` | `id?`, `labelledBy?`, `reveal?`, `spacing?` md/lg, `divider?`, `onEnter?` | Reveal-on-scroll section. `onEnter` fires while the section is on the viewport's middle line: use it to drive the sticky graphic. |
| `ScrollTrigger` | `onEnter` | A 1px marker that fires on the middle line; for mid-section graphic changes. |
| `StepTransition` | `stepKey`, `direction` 1/−1, `children` | Question-to-question slide (AnimatePresence mode "wait"). |
| `Stepper` | `chapters: {id,marker,label,answered?,total?,open?,conflicts?}[]`, `currentId`, `onSelect?` | Chapter progress A–E + Review. Fill bar = answered/total, amber badge = open count, red badge = conflicts. `aria-current="step"`. |
| `Slider` | `label`, `value`, `onChange`, `min`, `max`, `step?`, `scale?` linear/log, `precision?`, `format?`, `symbol?`, `ends?`, `hint?` | Native range input with a live `<output>` and `aria-valuetext`. Epsilon: `scale="log" min={0.1} max={10} symbol="ε ="`. |
| `Stat` | `value`, `format?`, `label`, `unit?`, `note?`, `tone?` ink/accent/amber/red, `live?` | Big Literata numeral that ticks on change. `amber` only for open-question counts, `red` only for conflict counts. |
| `DataTable<T>` | `caption`, `captionHidden?`, `columns: {key,header,label?,cell,kind?,rowHeader?,width?}[]`, `rows`, `rowKey`, `isHighlighted?`, `stackOnPhone?`, `empty?` | Hairline table, 2px ink header rule. `kind: 'mono'` for IDs, `'num'` for right-aligned figures. Highlight = fired rules. |
| `DrawnPath` | `d`, `drawn`, `delay?`, `className?` | SVG path that draws itself. Style stroke via the class. Sequence with `delay` (0.18s steps). |

## 10. Accessibility

- Every control is a native `button`, `a`, or `input`. Hit areas ≥ 44px for primary controls, ≥ 24px for chips.
- Focus ring: 2px cobalt outline, 3px offset, on `:focus-visible` everywhere (global). Do not remove it in a component.
- Headlines that start a step or route get `focusable` and receive focus after the change.
- Status never by colour alone: glyph + label. Graphics carry a text caption (`figcaption`) describing the current path or stage.
- Changing counts use `Stat live` or an `aria-live="polite"` region; do not announce every slider frame.
- Skip link is in `AppShell`. Landmarks: header, main, aside (named), footer, nav (Stepper).

## 11. Copy rules for screens

- Question text, option labels, rule text and rule IDs come from the engine verbatim. Explanatory copy around them may be written, plainly, in sentence case.
- Headlines in the result state what happens to the data at that hand-off ("Rows are coarsened inside each hospital before an analyst sees them"), not marketing.
- Parameters always carry "Proposed default" (use `Callout variant="note" label="Proposed default"`).
- The colophon's advisory sentence (no compliance claim, no AI made any recommendation, fictional case data) appears on every page via `AppShell`.
