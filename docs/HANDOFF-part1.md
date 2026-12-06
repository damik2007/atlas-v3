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
