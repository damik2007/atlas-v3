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
