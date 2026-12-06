# HANDOFF: Part 5 (Company Journey)

## Files
- `src/pages/company/`: CompanyPage, Steps, StrengthCard, Radar, strength.js, company.css, index.js
- `src/pages/eligibility/`: EligibilityPage, CheckList, PolicyRecheck, WhatIf, GapCloser, ConfirmDialog, groups.js, groups.test.js, eligibility.css, index.js
- `src/pages/plan/`: PlanPage (routes both), PlanOverview, RoadmapPage, MetroMap, StepSheet, ListView, layout.js, readiness.js, csv.js, ics.js, download.js, layout.test.js, plan.css, index.js
- `src/pages/history/`: HistoryPage, Charts, stats.js, stats.test.js, history.css, index.js
- `src/_stubs/{data,engine,design,app}/` temporary stand-ins (delete when real parts land)
- `docs/journey.md`, `docs/HANDOFF-part5.md`

## Route components
`/company` -> `@pages/company`; `/eligibility/:tenderId` -> `@pages/eligibility`; `/plan` and `/plan/:tenderId` -> `@pages/plan`; `/history` -> `@pages/history`. All are default exports.

## Assumptions
1. Hook shapes (contract does not fix them): `useCompany() -> {company,setCompany,resetCompany}`, `useSaved() -> {saved,toggleSaved}`, `usePolicyPreview() -> {includeProposed,setPolicyPreviewProposed}`, `useToday() -> Date`, `useImpact() -> analyzePolicyImpact result`.
2. `useStore` is imported from `@app` to read `checklists` and call `toggleChecklist` (C8 says the store is exported via `@app`; no hook exists for checklists).
3. `@design` prop shapes not fixed by C9 are assumed: `Stepper{steps:string[],current,onChange}`, `Input{label,hint,error,...inputProps}`, `Switch{checked,onCheckedChange,label}`, `ExplainPanel{result,explain}` (I pass both), `AlertBanner{events,children}`, `Button` forwards `as`/`to`. Native `<select>`, native `<dialog>` and local tab buttons are used where the shape was unknown.
4. Formulas for strength radar, readiness and gap totals are in `docs/journey.md`.
5. Roadmap on phones shows the List view (the tab bar is hidden below 640px). A true vertical metro map was not built.
6. "Apply to my profile" saves turnover, years, certifications and local company only. JV partner and placeholder projects are never saved.
7. "Find similar tenders you can bid on" links to `/explore?sector=<id>&category=<id>`; Part 4 may ignore these params.

## Contract concerns
- Feasibility is shown with a `Badge` (words "Feasible" / "N days short") because `Stamp` has no wording for it.
- Five lane hues: Legal `--info`, Finance `--good`, Tech `--warn`, Docs `--bad`, Submit `--ink`. `--accent` is reserved for the critical path so it stays distinguishable.
- `useImpact()` takes no argument, so the before/after table computes its own before/after with `applyPolicy` and `checkEligibility` and uses `useImpact()` only for the banner.

## Run alone with stubs
Add to `vite.config.js` aliases: `@data -> src/_stubs/data`, `@engine -> src/_stubs/engine`, `@design -> src/_stubs/design`, `@app -> src/_stubs/app`, `@pages -> src/pages`. Stubs import `date-fns`, `zustand`, `react`; pages also use `react-router-dom`, `motion`, `d3-scale`, `d3-array`. Mount the four route components in a `HashRouter`. Run `npx vitest run`.

## What was NOT verified (be aware)
No network in the build environment, so no `npm install`, Vite build, ESLint or browser run happened. JSX files were not compiled. Both themes, 360/768/1280 layouts, print preview and keyboard paths were not visually checked. The 29 unit tests in the three `*.test.js` files were run in Node against small throwaway shims of vitest, d3-array, d3-scale and date-fns (29 passed); they have not been run against the real libraries.
