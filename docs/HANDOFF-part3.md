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
