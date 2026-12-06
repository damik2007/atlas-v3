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
