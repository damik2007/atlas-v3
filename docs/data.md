# ATLAS data package (Part 1)

Everything under `src/data/` plus `scripts/generate-data.mjs`. Import only from the barrel: `import { tenders, getTender } from '@data'`.

## What is in it

| File | What |
|---|---|
| `countries.js` | 42 countries with ISO numeric ids (checked against world-atlas 50m), capital lat/lng, currency, real portal homepage |
| `sectors.js`, `certifications.js` | 13 sectors, 16 certifications (plain meaning, typical cost and days) |
| `heroTenders.js` | 30 hand-written demo tenders (IN 10, US 4, Europe 6, Gulf 3, development-bank funded 7) |
| `generated/tenders.generated.json` | 270 generated tenders, merged with the heroes at load = 300 |
| `generated/awards.json` | 800 past awards (stored as `yearsAgo`, resolved to `year` at load) |
| `clauses.json` | 60 clauses: 50 active (10 are v2) plus 10 superseded v1 predecessors |
| `policyEvents.json` | 40 events: 26 active, 9 proposed, 5 repealed; 30 carry `effects[]` |
| `glossary.json` | 77 plain-language terms |
| `demoCompanies.js` | `co-demo`, `co-msme`, `co-global` |
| `loader.js` | merges, resolves day offsets to `Date`s, freezes arrays |
| `validate.js` | `validateAll()` |
| `applies.js`, `helpers.js`, `types.js`, `today.js` | internal helpers (not in the barrel) |

## Schemas
Exactly as in contract C4. Additions, all optional or load-time only:
- v2 clauses have `supersedes` (id of the superseded v1 clause, which has `status: 'superseded'`).
- Clauses get `effectiveFrom` and `lastReviewed` (Dates); policy events get `publishedOn` and `effectiveOn` (Dates); awards get `year`.
- Tenders get `publishedOn`, `deadline`, `daysToDeadline`, `status`. A deadline today (0 days) counts as `closing_soon`.

## Regenerate and test
```
npm i world-atlas vitest
node scripts/generate-data.mjs      # byte-identical every run (seed 20261107)
npx vitest run src/data             # 19 tests incl. validateAll() and the demo story
```
The generator stops with an error if any country's numeric id is missing from `world-atlas/countries-50m.json`.

## How the data makes the demo work
- **Globe heat varies:** India 66 tenders, EU states 75 combined, US 30, Gulf 30, but 15 countries sit at the minimum of 3. Every country has at least 3.
- **A match, a gap and a block for `co-demo` in one search:** matches `TND-IN-0001/0003/0004/0005/0010`; fixable gaps `TND-IN-0002` (turnover, fixable with a partner), `TND-IN-0006` (ISO 45001), `TND-DE-0001` (ESPD readiness); hard blocks `TND-US-0001` (US-only set-aside) and `TND-SA-0001` (Gulf firms only).
- **One policy change flips eligible to gap:** `POL-IN-0004` adds ISO 20000 to Indian managed IT services tenders, so `TND-IN-0001` goes from eligible to gap. Also `POL-IN-0001` (turnover bar cut 25%) flips `TND-IN-0002` from gap to eligible, and `POL-AE-0001` (local entity for UAE IT) flips `TND-AE-0001` from eligible to blocked.
- **Worse and better for `co-demo`:** worse: POL-IN-0004, POL-AE-0001, POL-KE-0002, POL-EU-0002. Better: POL-IN-0001, POL-IN-0010, POL-AE-0003, POL-KE-0001, POL-BR-0001. Several generated tenders are shaped on purpose (one binding obstacle each) so these events have visible effects beyond the heroes.
- **"What changed this week" is never empty:** 12 events were published in the last 10 days.
- **Win probability varies:** Indian goods awards under $500k are won by small firms far more often than average; development-bank (multilateral buyer) works go to foreign firms more often; single-bidder rates differ by country and by buyer (some buyers repeat); discounts run from slightly negative to extreme.
- **Time never goes stale:** tender and policy dates are day offsets; awards store `yearsAgo`.

## Content rules followed
Clauses name their framework but never cite section numbers, carry the fixed disclaimer, and respect 40/60-word limits. Each clause applies to 3 to 58 percent of the 300 tenders. Every `source.url` is a portal or funder homepage. Buyers are generic public bodies with a region in brackets, not real named agencies.
