# ATLAS INTEGRATION LOG

## Initial Handoff Notes & Contract Concerns

### Part 1 Handoff

# HANDOFF: Part 1 (Data and Law Library)

## Files
`src/data/`: countries.js, sectors.js, certifications.js, heroTenders.js, demoCompanies.js, clauses.json, policyEvents.json, glossary.json, generated/{tenders.generated.json, awards.json}, loader.js, validate.js, applies.js, helpers.js, types.js, today.js, index.js, __tests__/data.test.js. Also `scripts/generate-data.mjs`, `docs/data.md`.

## Exports (`@data`, exactly the C4 list)
countries, sectors, certifications, tenders, awards, clauses, policyEvents, glossary, demoCompanies, getToday, getTender, getCountry, tendersByCountry, countByCountry, getClause, validateAll. `countByCountry(filterFn?)` returns `{ISO2: count}` for all 42 countries.

## validateAll() stats
ok: true, 0 errors. 42 countries, 300 tenders (252 open, 24 closing soon, 24 closed; 22 close in 1 to 9 days), 800 awards, 60 clauses (50 active), 40 policy events (26/9/5; 30 with effects; 12 in last 10 days; 25 countries), 77 glossary terms. Min 3, max 66 tenders per country. Clause coverage 3 to 58.3%. Policy effects touch 2 to 25 tenders each. Single-bidder share 22% of awards.

## Assumptions
- Day offsets for tenders as specified; awards store `yearsAgo` and `year` is computed at load.
- Added optional `supersedes` on v2 clauses (C4 has no field for the predecessor link). 60 clauses = 50 active + 10 superseded predecessors.
- Policy events with EU scope use one effect per EU country (scope has a single `country`); World Bank events carry no effects.
- Clauses with `jurisdiction: 'GULF'` exist (Gulf-wide rules). `CL-GULF-LC-01` replaced a Qatar-only clause, since Qatar has too few tenders to reach the 3% minimum.
- Portal homepages were chosen from memory as the best-known official homepages. Please spot-check them before a public demo.
- Tender `clauseIds` for generated tenders are pre-linked from the same rules (up to 8 active clauses). Heroes are hand-linked.

## Contract concerns
1. Arrays exported from `@data` are frozen (as this part's brief asked): use `[...tenders].sort(...)`, never `tenders.sort(...)`.
2. `PolicyEvent.effects[].scope` cannot filter by `fundingSource`, so a "World Bank only" effect is not expressible; we avoided such effects. Suggest adding `fundingSource?` to scope in v1.1.
3. `Term{id}` has no glossary id: glossary items are matched by `term` or `aliases` (case-insensitive).
4. Eligibility maths for `bidCapacityUSD` (used for hero design): `co-demo` has 5,000,000. Tenders above that should fail or gap the `capacity` check.

## Extra dependencies
None beyond the contract. The generator needs `world-atlas`; tests need `vitest`. Loader imports JSON, which Vite and Vitest support.

## How to run
`node scripts/generate-data.mjs` then `npx vitest run src/data`. Needs `"type": "module"` in package.json (Part 3).

## Notes
`scripts/generate-data.mjs` prints one status line (its only console output; it is a build script, not app code).


---

### Part 2 Handoff

# HANDOFF: Part 2 (Algorithm core, `@engine`)

## Files

```
src/engine/index.js        barrel (C6 list + toFacts, named exports only)
src/engine/facts.js        toFacts
src/engine/eligibility.js  E2 checkEligibility
src/engine/rules.js        own synchronous rule evaluator
src/engine/laws.js         E3 explainLaws
src/engine/schedule.js     E4 Kahn + backward/forward pass + business days
src/engine/roadmap.js      E4 buildRoadmap (templates, clause steps, certificate steps, JV step)
src/engine/win.js          E5 estimateWinProbability, E6 priceGuide
src/engine/policy.js       E7 applyPolicy, analyzePolicyImpact
src/engine/whatif.js       E8 whatIf, E9 closeGaps
src/engine/flags.js        E10 redFlags (nine rule functions)
src/engine/similar.js      E11 similarTenders (TF-IDF, cosine)
src/engine/explain.js      E11 explainScore
src/engine/match.js        E1 matchTenders
src/engine/validate.js     validateEngine() (not in the barrel)
src/engine/util.js, catalog.js
src/engine/vitest.config.mjs
src/engine/__tests__/      4 test files, helpers.js, fixtures/ (private copy of the stub data)
src/_stubs/data/           temporary stub @data (8 tenders, 30 awards, 12 clauses, 5 policy events, 1 company, 5 certificates)
docs/engine.md             every formula with a worked example
docs/HANDOFF-part2.md      this file
```

## Exports (`@engine`)

`toFacts, matchTenders, checkEligibility, explainLaws, buildRoadmap, estimateWinProbability, priceGuide, applyPolicy, analyzePolicyImpact, whatIf, closeGaps, redFlags, similarTenders, explainScore`. No default export. The only thing the engine reads from `@data` is `certifications` (in `catalog.js`) and the default `clauses` (in `laws.js`).

## Test results

`npx vitest run --config src/engine/vitest.config.mjs` → **4 files, 92 tests, all pass**, 269 `expect` calls. The impact analysis for 300 tenders × 40 events measured about 20 ms (test bound 150 ms). The tests also scan the engine source for `Date.now`, `Math.random`, `fetch`, `eval`, `console` and `TODO`, and check that the barrel has exactly the C6 names.

## How to swap the stubs for `@data`

1. Delete `src/_stubs/**` (the engine does not need it).
2. The engine already imports plain `@data`, so Part 3's alias points it at the real data. Nothing in `src/engine/*.js` changes.
3. The tests use their own copy of the fixtures (`__tests__/fixtures`) through `src/engine/vitest.config.mjs`, because they assert on fixture ids such as `TND-IN-0001`. Add to `package.json`: `"test:engine": "vitest run --config src/engine/vitest.config.mjs"`. Plain `vitest` with the real data aliases will fail on those fixture-id assertions, so use that script for Part 2 tests.
4. Certificate ids named by real tenders must exist in the real `certifications` catalog. An unknown id falls back to $2,000 and 30 days instead of throwing.

## Assumptions

- **Today**: every function measures from the `today` argument. `deadlineInDays` (when present) is used with `today`; otherwise the resolved `deadline` Date. A tender is closed only when days left < 0 (a deadline today is still open).
- **Related-sector map** (symmetric, in `util.js`): it_software ↔ telecom, urban_smart_city, consulting_services, education; telecom ↔ urban_smart_city; urban_smart_city ↔ civil_works, transport_logistics, energy_power; civil_works ↔ water_sanitation, transport_logistics, energy_power; water_sanitation ↔ agriculture; energy_power ↔ manufacturing_supplies; transport_logistics ↔ manufacturing_supplies; healthcare ↔ manufacturing_supplies, consulting_services; defence_security ↔ manufacturing_supplies, telecom; agriculture ↔ manufacturing_supplies; education ↔ consulting_services.
- **Company class**: `msme` if isMSME; else `foreign` if the tender country differs from the company country and there is no local entity there; else `large` if average turnover > $50M; else `mid`.
- **Regions** for the geography factor come from a small ISO2 table in `util.js` (the engine cannot see `@data` countries). Unknown codes get their own region, so they score 0.3 unless targeted.
- **Text factor with no query**: the contract says both "use the company keyword bag" and "0.5 neutral when there is no query". We use the bag, and fall back to 0.5 only if the bag finds nothing.
- **Roadmap**: base step durations are fixed (2, 2, 3, 6, 3, 2, 1, 1 working days). Certificate days from the catalog are treated as calendar days and converted to working days (× 5 ÷ 7, rounded up). The JV step is 10 working days. Steps are shown at their earliest dates; latest dates are also returned.
- **Critical** means slack ≤ 0 exactly as in the contract. When a plan is late, steps with slack 0 that are not on the longest chain can also be marked critical; `criticalPath` is the single binding chain.
- **Idempotence of applyPolicy**: the patched tender carries a `policyApplied` list of event ids so applying the same events again is a no-op.
- **Stale clause**: `clause.lastReviewedDaysAgo > event.publishedDaysAgo` for an active event that names the clause.
- **similar_projects "within years"**: a project counts when `project.year ≥ today.year − withinYears`.
- **`whatIf.newlyFailed`**: checks that were `pass` and are not `pass` afterwards.
- **`closeGaps`**: there is no document-held data in the company profile, so `prepare_document` is only offered for capacity (bank letter) and turnover (audited statements). Costs are the contract's 3% for a JV plus small rough percentages written in `whatif.js`.

## Contract concerns (followed anyway)

1. C6 gives `estimateWinProbability` no `today`, `redFlags` no company or policy events, `closeGaps` no policy events, `explainLaws` no clause list, `buildRoadmap` no policy events, and `analyzePolicyImpact` no way to preview proposed events. All needed inputs are **optional extra options** with sensible defaults (derived today, `@data` clauses, rules that need a missing input are skipped). The UI should pass them where it has them.
2. E12 lists `validateEngine()` but also says the barrel is exactly the C6 list plus `toFacts`. It is in `validate.js` and not in the barrel.
3. E1 text factor wording is contradictory (see assumptions).
4. E7 says "idempotent"; with `add` and `multiply` that needs a marker on the patched tender (`policyApplied`), which is an extra property on the Tender shape.

## Extra dependencies

None beyond the contract table (`minisearch`, `json-rules-engine` (tests only), `date-fns`, `vitest`). The engine needs `structuredClone` (all current browsers and Node 17+).


---

### Part 3 Handoff

# HANDOFF: Part 3 (design system and shell)

## Files
`package.json, vite.config.js, index.html, jsconfig.json, .eslintrc.cjs`; `src/design/` (tokens, themes, base, layout, components, print CSS; `index.js`; `format.js`; `Gallery.jsx`; `components/*`); `src/app/` (`main, App, routes, store, hooks, index, nextStep, CommandPalette, ErrorBoundary, PagePlaceholder, illustrations`; `layout/*`; `auth/RequireAuth`; `tour/*`); `src/pages/home|login|help|about|notfound/index.jsx`; `src/_stubs/data|engine/index.js`; `docs/design.md`.

## Exports
- `@design`: see `docs/design.md`. Also `formatMoney, formatDate, formatDays, pluralise`.
- `@app`: `useAtlasStore, useTheme, useAuth, useCompany, useSaved, useCompare, useEasyWords, usePolicyPreview, useImpact, useToday`.

## How Parts 4 and 5 mount
- Each page folder must have **`src/pages/<folder>/index.jsx` with a default export** (a route component). Folders: `explore, country, tender, compare, saved, news, company, eligibility, plan, history`. `routes.jsx` finds them with `import.meta.glob` and shows `PagePlaceholder` if absent.
- `/plan` and `/plan/:tenderId` both render the `plan` default export (read `useParams().tenderId`). `/eligibility/:tenderId` gives `tenderId`; `/tender/:id` gives `id`; `/country/:code` gives `code`.
- **Do not mount PageShell yourself.** `AppLayout` already wraps every page with breadcrumbs, transition, title, scroll reset and NextStepButton. Pages should render their own `.at-container`, start with `<PageHeader/>`, and end data pages with `<DataDisclaimer/>`.
- `GlobeHero`: `src/pages/explore/GlobeHero.jsx` (default or named export), props `{height}`.
- Put the `data-tour` ids from C9 on the matching elements.

## Assumptions
1. Page entry file name is `index.jsx` (the contract did not name it).
2. Demo user name is "Visitor" (`signInDemo`); greeting uses the first word of the name.
3. Eligibility pages sit under the **My Plan** menu item; compare and tender under **Explore Map**.
4. `useImpact` filters out `proposed` events unless the preview flag is on, because `analyzePolicyImpact` has no `includeProposed` option.
5. Stamp "thud" is a CSS animation (off for reduced motion); `motion` is used for the page transition.
6. Tour has 8 steps; `policy-banner` and `saved` are not steps.
7. Added `.gitignore`-style exclusions are the Assembler's job; no README written.

## Contract concerns
- `--ink-3` on light paper is 3.8:1, below the 4.5:1 body-text rule. It is used only for non-text marks.
- C9 lists `NextStepButton` in `@design`, but it needs the store and router, so `@design` components import `src/app/store.js` and `hooks.js` by relative path (same part, so no deep-import breach). This is a cycle risk only if `@app` ever imports `@design` barrel-first; it does not today.

## Extra dependencies
None beyond C2. `eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks` and `@vitejs/plugin-react` are dev tools required by the `lint` and `build` scripts.

## Known gaps
- Checked here: `npm test` (7 pass), `npm run lint` (clean), `npm run build` (succeeds), contrast maths, scans for network calls, inline hex colours and banned words.
- **Not checked in a real browser** (none available in the build sandbox): visual review of both themes, 360/768/1280px layouts, keyboard walk-through, Lighthouse score, tour step positions, and the globe path. Please do a short manual pass.
- `vendor-globe` chunk only appears once Part 4 imports `globe.gl`.
- Real `@data` and `@engine` replace the stubs when `src/data/index.js` and `src/engine/index.js` exist; their shapes were followed from C4/C6 but not run against the real modules.


---

### Part 4 Handoff

# HANDOFF: Part 4 (Globe and Discovery)

## Files
- `src/pages/explore/`: `ExplorePage.jsx`, `GlobeView.jsx` (lazy), `GlobeHero.jsx`, `FlatMap.jsx`, `globeEngine.js`, `useGlobeData.js`, `useThemeColors.js`, `colorScale.js` (+test), `FilterRail.jsx`, `useExploreFilters.js`, `TenderList.jsx`, `TenderCard.jsx`, `ScoreRing.jsx`, `HoverLabel.jsx`, `Legend.jsx`, `GlobeBoundary.jsx`, `Termify.jsx`, `ui.jsx`, `appAdapter.js`, `shared.js`, `discovery.css`, `index.js`
- `src/pages/country/`: `CountryPage.jsx`, `CountryRules.jsx`, `BarChart.jsx`, `index.js`
- `src/pages/tender/`: `TenderPage.jsx`, `tabs/{Overview,Laws,Eligibility,Policy,History,Documents}Tab.jsx`, `index.js`
- `src/pages/compare/`: `ComparePage.jsx`, `rows.js` (+test), `index.js`
- `src/pages/saved/`: `SavedPage.jsx`, `DeadlineTimeline.jsx`, `ics.js` (+test), `index.js`
- `src/pages/news/`: `NewsPage.jsx`, `PolicyCard.jsx`, `NewsFilters.jsx`, `validation.js` (+test), `index.js`
- `src/_stubs/{data,engine,app,design}/`: temporary, delete on assembly
- `docs/discovery.md`, `docs/HANDOFF-part4.md`

## Public exports
- `src/pages/explore/index.js`: default `ExplorePage`, named `GlobeHero` (also default of `GlobeHero.jsx`). Home should `React.lazy(() => import('@pages/explore/GlobeHero.jsx'))` inside an error boundary. `GlobeHero` throws when WebGL is missing so that boundary shows the compass fallback.
- Route components (default exports): `@pages/explore`, `@pages/country`, `@pages/tender`, `@pages/compare`, `@pages/saved`, `@pages/news`.
- Routes needed: `/explore`, `/country/:code`, `/tender/:id`, `/compare`, `/saved`, `/news`.

## Dependencies used (all from the C2 table)
`globe.gl`, `world-atlas`, `topojson-client`, `d3-geo`, `d3`, `react-router-dom`, `zustand` (stub only), `lucide-react`, `@radix-ui/react-tabs`, `-switch`, `-dialog`. `vitest` for tests.

## Assumptions
- **Colour scale:** 25th, 50th, 75th percentile of `log(count + 1)` over non-zero counts, five steps mapped to `--map-0..4`.
- **Small-country threshold:** spherical area under 0.0003 steradians (about 12,000 km²). Singapore falls under it.
- **Closed tenders** are left out of Explore and Country counts. They still open in the dossier, read-only.
- **"Matches my company"** means match score 60 or more, as the brief says.
- **Hook return shapes** are not fixed by C8. `appAdapter.js` accepts arrays, Sets, or `{ids|saved|compare, toggle, has}`; booleans or `{on|value|enabled, set}`; a plain company or `{company}`. It also reads `checklists` and calls `toggleChecklist` through a store hook if `@app` exports `useStore`, `useAtlasStore` or `useAppStore`. If Part 3 uses another store export name, add it to `storeHook()` in `appAdapter.js` (one line).
- **Radix wrappers:** `ui.jsx` wraps Tabs, Switch and Dialog itself because the `@design` barrel lists these names but not their props. Look is fully token based. Swap to the `@design` versions later if their props match.
- **`Breadcrumbs`** is called with `items=[{label, to?}]`. **`ExplainPanel`** receives the raw engine result and the panel calls `explainScore`. **`Stamp`** may receive children as a custom label. **`Button`** is used with `as={Link}`.
- **Impact** is always read from `useImpact()`. The "Include proposed changes" switch is bound to `usePolicyPreview`.
- **Dossier print** stacks all tabs and calls `window.print()`; `print.css` is Part 3's.
- Bundle: the globe (about 520 kB gzip) and the 50m shapes (about 230 kB gzip) are separate lazy chunks.

## Contract concerns
1. C9 lists `Tabs`, `Switch`, `Dialog`, `Select` without props, so pages cannot rely on them. Local Radix wrappers were used instead (see above).
2. C8 does not give the return shapes of `useSaved`, `useCompare`, `usePolicyPreview`, `useCompany`, `useEasyWords`, `useToday`. Please document them in `docs/` of Part 3.
3. C6 `analyzePolicyImpact` has no `includeProposed` parameter, yet the dossier toggle and the Compare and News pages need proposed events to be previewable. Part 4 assumes `useImpact()` already honours `policyPreviewProposed`.
4. The brief asks for a `Stamp` of kind `blocked` while `checkEligibility` returns `not_eligible`. Mapped in `shared.js` (`verdictStamp`).

## Known limits
- Hover and click on the 3D canvas were verified through the flat map and keyboard path and by loading the real globe in a software WebGL browser. Pointer picking on the WebGL canvas itself needs one manual check on a real GPU.
- Policy rings on the globe are drawn at the country's centre point from `countries[].lat/lng`.

## Run this part alone
1. Create a Vite + React 18 project with the dependencies above.
2. In `vite.config.js` set `base: './'` and aliases: `@data` to `src/_stubs/data/index.js`, `@engine` to `src/_stubs/engine/index.js`, `@app` to `src/_stubs/app/index.js`, `@design/format` to `src/_stubs/design/format.js`, `@design` to `src/_stubs/design/index.jsx` (put `@design/format` before `@design`).
3. Mount the six route components in a `HashRouter`. `npx vitest run` runs the 23 tests.


---

### Part 5 Handoff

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


---

## Seam & Contract Reconciliation Log

| Date | Step | Symptom | Suspected Cause | Fix | File(s) |
|---|---|---|---|---|---|
| 2026-11-08 | Step 1 | Initial scaffolding | None | Merged 5 parts via unzip -o, 7 stub-only collisions | All |
| 2026-11-08 | Step 4 | JSX transform syntax error | Unmatched parenthesis on line 61 in HistoryPage.jsx | Wrapped block in parens | src/pages/history/HistoryPage.jsx |
| 2026-11-08 | Step 4 | Missing `useStore` and `useAppStore` from @app | Store was only exported as `useAtlasStore` | Added alias exports in @app barrel | src/app/index.js |
| 2026-11-08 | Step 4 | Engine unit tests failed on live @data | Engine unit tests expect fixed stub fixtures in `src/engine/__tests__/fixtures` | Configured `vitest.workspace.js` with fixture alias for engine suite | vitest.workspace.js |
| 2026-11-08 | Step 4 | ESLint unescaped entities | Raw single quotes in JSX markup | Replaced with `&apos;` | src/pages/history/HistoryPage.jsx, src/pages/tender/tabs/PolicyTab.jsx |
| 2026-11-08 | Step 4 | ESLint unused variable warnings | Unused parameters and imports | Pruned unused imports / prefixed with `_` | src/engine/flags.js, src/engine/match.js, src/engine/__tests__/win.policy.test.js, src/data/validate.js |
| 2026-11-08 | Step 4 | Circular chunk between vendor-globe and vendor-d3 | d3 submodules split across vendor chunks | Allowed d3 to chunk naturally, keeping vendor-globe isolated | vite.config.js |
