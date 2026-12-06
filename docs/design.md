# ATLAS design system and shell (Part 3)

Concept: **The Explorer's Atlas.** Warm paper, deep ocean ink, one saffron accent. Calm, editorial, large type.

## Tokens
- `src/design/tokens.css`: type scale (`--fs-0..6`, base 18px), spacing `--s-1..8`, radii `--r-1..3`, shadows, motion, fonts.
- `src/design/themes.css`: exact C9 colours for light (`:root[data-theme="light"]`) and dark (`[data-theme="dark"]`). `.at-theme-light` / `.at-theme-dark` scope the same variables for the dev Gallery.
- `base.css` reset, type, focus ring (2px accent, 2px offset), selection, reduced-motion. `layout.css` container, header, tabs, footer, `.at-grid-7-5`, `.at-grid-bg` (map-grid motif), `.route` (dotted route line). `print.css` printing. `components.css` all components.
- Paper texture: inline SVG grain, 4% (light) and 6% (dark), set as `--paper-noise`.
- **Contrast** (computed): ink on bg 13.7 light / 14.8 dark; ink-2 on bg 7.2 / 10.2; accent-ink on accent 7.0 / 8.7. `--ink-3` is 3.8:1 on light paper, so it is used only for lines, dots and borders, never for text. Tone colours (`--good`, `--warn`, ...) are used for borders and dots; their text is mixed with `--ink` (`color-mix`) to stay readable.

## Theme
Store `theme` is `system | light | dark`. `useTheme()` resolves `system` with `matchMedia`. `index.html` has an inline pre-paint script that sets `data-theme` from `atlas:v1` (or the system) so there is no flash. `App.jsx` applies changes with a 240ms colour fade (`html.at-theme-fade`).

## Components (`@design`)
Button, IconButton, Card (`flat|raised|sunken|rule`), Badge, Stamp, Stat, Term, Tooltip, Dialog, Tabs (`tabs=[{value,label,content}]`), Select (`options`), Switch, Input, SearchField, Skeleton, EmptyState, ErrorState, PageHeader, Breadcrumbs, Stepper, Toast + `toast()`, ThemeToggle, CountdownChip, MoneyText, DateText, AlertBanner, ExplainPanel, ImpactBadge, CountryChip, NextStepButton, DataDisclaimer, Section. Helpers: `formatMoney, formatDate, formatDays, pluralise` (also `@design/format`).
Each wrapper file starts with a comment naming the library it adapts. Dev-only Gallery: `#/design`.

## Term and easy words
`<Term id="EMD">bid deposit</Term>` looks the word up in the `@data` glossary (term or alias). Hover (mouse), focus or tap opens a card with the plain meaning and an example. With **Easy words** on, the plain meaning also shows in brackets the first time per page (`PageShell` resets this on every route change). `useEasyWords()` is exported for clause text consumers: show `plain` when on, `technical` when off.

## "What should I do next?" rules (`src/app/nextStep.js`, tested)
| Where you are | Recommendation |
|---|---|
| `/` company untouched | Check your company details → `/company` |
| `/` company edited | Open plan of first saved tender, else Pick a country → `/explore` |
| `/explore`, `/country/*` | First saved tender's plan, else "Open one tender and save it" |
| `/tender/:id` not saved | Save this tender and see your plan (saves, then → `/plan/:id`) |
| `/tender/:id` saved | Check if you can bid → `/eligibility/:id` |
| `/eligibility/:id` | Open your plan → `/plan/:id` |
| `/plan/:id` | See how similar tenders were won → `/history` |
| `/plan` | First saved tender's plan, else the map |
| `/history`, `/company` | Pick a country → `/explore` |
| `/news` | See what changed for you → `/` |
| `/saved` | 2+ in compare → `/compare?ids=...`; else plan of first saved; else map |
| `/compare` | Plan of first saved, else map |
"Company edited" = the store company differs from its demo preset.

## Tour (driver.js, 8 steps)
`nav` and `theme-toggle` on `/`; `globe`, `filters`, `match-score` on `/explore`; `why-panel`, `eligibility-stamp` on `/tender/<first tender>`; `roadmap` on `/plan/<first tender>`. The tour navigates between routes itself. If an element is missing, driver.js shows a centred card instead. "Skip tour" is on every step. `policy-banner` and `saved` ids exist in the UI but are not tour steps (8-step limit).
Offered once after first sign-in (`tourSeen`); replay from the profile menu, Help, or the command palette.

## Command palette
Ctrl/Cmd+K (or the header button). Groups: Pages, Countries, Tenders (top 8 by word match, shown once you type), Actions (theme, easy words, replay tour, sign out).

## Store (`src/app/store.js`)
Exactly the C8 state and actions, persisted to `localStorage` key `atlas:v1` through a try/catch wrapper. Hooks: `useTheme, useAuth, useCompany, useSaved, useCompare, useEasyWords, usePolicyPreview, useImpact, useToday`. `useImpact` passes only active events unless `policyPreviewProposed` is on.

## Tests
`npm test`: `format.test.js` (money, days) and `nextStep.test.js` (rules).
