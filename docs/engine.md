# ATLAS engine (Part 2): how every number is made

The engine lives in `src/engine/`. It is plain JavaScript with no AI, no network, no randomness and no clock reads. Every function takes `today` as an argument, so the same input always gives the same output. Every result carries its reasons so the screen can show **why**.

Demo numbers below use the stub data: company **Nirmaan Digital** (turnover $2.6M / $2.2M / $1.9M, net worth $0.9M, bid capacity $3.0M, 9 years, holds ISO 9001) and tender **TND-IN-0001** (city command centre software, $2.4M, 21 days left, needs ISO 9001 + ISO 27001). Today in the stub is Monday 9 Nov 2026.

## Files

| File | What it does |
|---|---|
| `facts.js` | `toFacts` flattens a tender for the rule evaluator |
| `eligibility.js` | E2, nine checks |
| `rules.js`, `laws.js` | own rule evaluator, E3 `explainLaws` |
| `schedule.js`, `roadmap.js` | E4 step graph, critical path, business days |
| `win.js` | E5 win chance, E6 price guide |
| `policy.js` | E7 `applyPolicy`, `analyzePolicyImpact` |
| `whatif.js` | E8 `whatIf`, E9 `closeGaps` |
| `flags.js` | E10 red flags |
| `similar.js`, `explain.js` | E11 similar tenders, `explainScore` |
| `match.js` | E1 match score |
| `validate.js` | `validateEngine()` self-check (not in the barrel) |
| `catalog.js` | the only `@data` read for certificates |

---

## E1. Match score (`matchTenders`)

**Idea.** Six questions, each answered 0 to 1, each with a weight. Add them up and scale to 100.

`score = 100 × (0.28·sector + 0.22·text + 0.15·size + 0.12·geography + 0.10·deadline + 0.13·eligibility)`. The weights add up to 1 (a test checks it).

| Factor | Raw value (0 to 1) |
|---|---|
| sector | 1 if the tender sector is one of yours, 0.25 if it is a close cousin (small related-sector map in `util.js`), else 0 |
| text | MiniSearch BM25+ score ÷ best score in the result set. Uses your search; with no search it uses your company words (sectors, categories, past project titles). If that also finds nothing it is a neutral 0.5 |
| size | `x = log10(value ÷ bid capacity)`, raw = `exp(−x² ÷ (2 × 0.35²))`, never below 0.05. If value > 3 × capacity, raw is at most 0.1 |
| geography | 1 target country, 0.6 same region, 0.3 otherwise, 0 if your country is not allowed and you have no local entity |
| deadline | working days left vs working days the roadmap needs (`prep`). At least `prep` → 1. Between ½ `prep` and `prep` → 0.3 rising to 1. Below ½ → 0.05. Closed → 0 |
| eligibility | eligibility score ÷ 100 |

**Worked example (TND-IN-0001).** sector 1 → 28.00 points. text 1 → 22.00. size: x = log10(2.4 ÷ 3.0) = −0.0969, raw = exp(−0.00939 ÷ 0.245) = 0.962 → 14.44. geography 1 (India is a target) → 12.00. deadline: the plan needs 71 working days because ISO 27001 takes about 65 working days, you have 15 → below half → 0.05 → 0.50. eligibility 94.4 ÷ 100 = 0.944 → 12.27. Total = 28 + 22 + 14.44 + 12 + 0.5 + 12.27 = **89.2**.

Sorting: highest score first, ties by tender id.

## E2. Eligibility (`checkEligibility`)

Nine checks, each `pass`, `gap` (can be fixed with money, time or a partner) or `fail` (hard block).

| Check | Pass | Gap | Fail |
|---|---|---|---|
| turnover | 3-year average ≥ required | ≥ 70% of required, or any shortfall when a JV is allowed | below 70% and no JV |
| years | years ≥ required | ≥ 70% of required | below 70% |
| similar_projects | matching count ≥ needed (same sector, big enough, recent enough) | one short, or any shortfall with a JV | otherwise |
| certifications | holds all | missing some (cost and days come from the catalog) | never |
| country | allowed list is empty, or you or your local entity are on it | never | not on the list |
| local_entity | not required, or you have a presence in the tender country | required and missing, JV allowed | required and missing, no JV |
| net_worth | ≥ required | ≥ 70% or JV allowed | otherwise |
| capacity | bid capacity ≥ 1.0 × value | ≥ 0.6 × value | below 0.6 |
| jv_note | always pass (information) | | |

`verdict`: any fail → `not_eligible`; else any gap → `gap`; else `eligible`.
`score = 100 × (passes + 0.5 × gaps) ÷ 9`.

**Worked example.** Nirmaan vs TND-IN-0001: turnover (2.233M ≥ 1.8M) pass, years (9 ≥ 5) pass, projects (2 matching ≥ 2) pass, certifications (missing ISO 27001) gap, country pass, local entity pass, net worth (0.9M ≥ 0.5M) pass, capacity (3.0M ≥ 2.4M) pass, JV note pass. 8 passes + 1 gap: `100 × (8 + 0.5) ÷ 9 = 94.4`, verdict **gap**.

"Exactly 70%" counts as a gap (the code allows for floating-point rounding).

## E3. Laws (`explainLaws`)

Each clause has conditions (`appliesWhen`) over the tender facts. We evaluate them with our own tiny evaluator in `rules.js` because the public API is synchronous and `json-rules-engine` is async. The tests run both on every clause and every fixture tender and require the same answer.

Returned for each rule that applies: the conditions that were true with the real value seen ("method in [qcbs, rfp], yours: qcbs"), the action items, and the ids of policy events that name the clause. Clauses marked `superseded` appear only when an **active** policy event names them (flagged `replaced`). A clause linked directly on the tender always appears (flagged `preLinked` if its conditions did not match). Order: rules of the tender's own country, then the World Bank or EU rules that fit its funding, then global rules, then by id.

## E4. Roadmap (`buildRoadmap`)

1. Start from 8 base steps: read documents (2 working days), questions to buyer (2), bid security (3), technical bid (6), financial bid (3), internal approval (2), upload (1), submit (1).
2. Add the steps of every rule that applies, one step per missing certificate (catalog days × 5 ÷ 7, rounded up, as working days), and a 10-day "form a joint venture" step when a JV-fixable gap exists.
3. Any step nobody waits for is attached to `submit`, so everything finishes before submitting.
4. Order the steps with Kahn's algorithm (always take the smallest ready id, so the order never changes). If steps wait on each other in a loop, nothing is thrown: the result has `feasible:false` and a readable `error`.
5. Time is counted in working days (Mon to Fri) from the first working day on or after today. **Forward pass:** `ES = max(EF of the steps it waits for)`, `EF = ES + duration`. **Backward pass:** `LF = min(LS of steps that wait for it)` (for `submit`, the deadline), `LS = LF − duration`.
6. `slack = LS − ES`. Slack ≤ 0 means **critical**. `feasible = EF(submit) ≤ working days to deadline`; `daysShort` is the overrun.

**Worked example (also a test).** Steps A=2, B=3 after A, C=1 after A, submit=1 after B and C. Deadline 6 working days away. Forward: A 0..2, B 2..5, C 2..3, submit 5..6. Backward: submit LS 5, B LS 2, C LS 4, A LS min(2,4)=0. Slack: A 0, B 0, C 2, submit 0. Critical path A → B → submit, 6 working days, feasible. Dates skip the weekend (B ends Monday 16 Nov, not Saturday).

**Demo.** TND-IN-0001: the 90-day ISO 27001 step makes the plan 71 working days long against 15 available, so `feasible:false`, `daysShort: 56`.

`start`/`end` are the earliest dates. `latestStart`/`latestEnd` are also returned so the UI can draw the spare time.

## E5. Win chance (`estimateWinProbability`)

1. Pick the most specific group of past awards with **at least 12** awards: same buyer and category (`segment`), same country and category (`country_category`), same category (`category`), all awards (`global`).
2. Your class: `msme` if you are an MSME; `foreign` if the tender is in another country and you have no entity there; `large` if average turnover > $50M; else `mid`.
3. Shrinkage (pulls small samples toward the overall picture, α = 8): `winShare = (wins of your class + 8 × overall win share) ÷ (n + 8)` and the same for `bidderShare`.
4. `lift = clamp(winShare ÷ bidderShare, 0.3, 3)`, `base = 1 ÷ average bidders`, `fit = eligibility score ÷ 100` (0 if not eligible).
5. `probability = clamp(base × lift × fit, 0.01, 0.85)`.
6. Range: the Wilson score interval (z = 1.96) on `winShare` with `n + 8` trials, pushed through steps 4 and 5.

**Worked example.** TND-IN-0001: 15 awards for services (category level). Average bidders 4.8 → base 20.8%. Mid bidders win 47.8% of awards but are 56.8% of bidders → lift 0.84. Fit 0.944. `20.8% × 0.84 × 0.944 = 16.6%`, range 10.1% to 23.2%.

## E6. Price guide (`priceGuide`)

Same four groups, but at least 10 awards (under 5 falls back to `global` with a "confidence is low" note). Take the winning discounts, sort them, drop the lowest 5% and highest 5%, and read the 25th, 50th and 75th percentile (linear interpolation). Suggested bid = `value × (1 − discount ÷ 100)`: bold uses the 75th percentile discount, typical the 50th, safe the 25th.

**Worked example (a test).** Discounts 1..20: drop 1 each end, keep 2..19 (18 values). p25 = 6 + 0.25 = 6.25, p50 = 10.5, p75 = 14.75. For a $2.4M tender: bold $2,046,000, typical $2,148,000, safe $2,250,000.

## E7. Policy engine (`applyPolicy`, `analyzePolicyImpact`)

`applyPolicy` takes active events (and proposed ones only when asked), sorted by `effectiveInDays` then id. For each effect whose scope (country, sector, category, method) matches, it patches a **deep copy** of the tender at a dotted path: `set` replaces, `add` adds a number (or merges lists without repeats), `multiply` multiplies a number. Each change is recorded as `{eventId, path, before, after}`. Inputs are never changed. The patched copy remembers which events it carries (`policyApplied`), so applying again changes nothing.

`analyzePolicyImpact` runs `checkEligibility` before and after for each tender. `worse` if the verdict drops (eligible > gap > not_eligible) or the score falls by 5 or more, `better` the other way, else `same`. `byCountry` counts active and proposed events. A clause is **stale** when it was last reviewed longer ago than an active event that names it was published. `newlyBlocked` lists tenders that went from eligible or gap to not eligible. A tender is only cloned if an event hits it, so 300 tenders × 40 events takes about 20 ms.

**Worked example.** An event doubles the turnover bar for Indian software tenders: $1.8M → $3.6M. Nirmaan's $2.23M is 62% of it, so turnover becomes a gap (a JV is allowed). Score 94.4 → 88.9, a drop of 5.5, so the change is **worse**.

## E8. What-if (`whatIf`)

Copy the company, apply the changes (nested objects such as `turnoverUSD` are merged one level deep), rerun eligibility and win chance, and return before, after and the difference. `newlyPassed` = checks that were not passing and now pass. `newlyFailed` = checks that passed and now do not.

**Worked example.** Adding ISO 27001: certifications becomes a pass, score 94.4 → 100, verdict gap → eligible.

## E9. Gap closer (`closeGaps`)

For every gap or fail, list options with a cost and days:

- missing certificate → `get_certification` (catalog cost and the longest catalog days), plus `partner_jv` if allowed
- turnover, years, projects, net worth, local entity → `partner_jv` (cost 3% of the tender value, 14 days) if allowed; `seek_relaxation` (free, 5 days, not guaranteed) for turnover, years and net worth; `prepare_document` (0.2% of value, 7 days) for turnover
- capacity → `partner_jv`, or `prepare_document` (a bank letter, 0.5% of value, 10 days)
- hard fail → `not_fixable`

Pick the option with the lowest `cost ÷ value × 100 + 0.5 × days`; ties go to fewer days. Options that need more days than are left before the deadline are skipped when another option fits.

**Worked example.** TND-IN-0001, missing ISO 27001, 21 days left. Certificate: $6,000 and 90 days (cannot finish in 21 days). Partner: 3% × $2.4M = $72,000, 14 days: score `3 + 7 = 10`. The partner is recommended.

## E10. Red flags (`redFlags`)

Each rule is a small function in `flags.js`.

| Rule | Medium | High | Low |
|---|---|---|---|
| deadline_short | 3 to 6 days left | closed or under 3 days | |
| value_vs_capacity (needs `company`) | value ≥ 3× capacity | ≥ 5× | |
| penalty_high | ≥ 1% per week | ≥ 2% | |
| payment_slow | over 90 days | over 150 | |
| security_high | over 10% | over 15% | |
| single_bidder_buyer | ≥ 3 past awards and ≥ 50% had one bidder | ≥ 5 awards and ≥ 70% | |
| narrow_countries | 1 or 2 countries | | exactly 3 |
| heavy_experience | ≥ 3 projects worth ≥ 60% of the contract | ≥ 4 projects worth ≥ 80% | |
| policy_pending (needs `policyEvents`) | a proposed change matches the tender | | |

Sorted high first, then by id.

## E11. Similar tenders and `explainScore`

Each tender or award becomes a bag of words (title, summary, keywords, sector, category, buyer). Weight of a word = `(1 + ln count) × idf`, with `idf = ln((N+1)/(df+1)) + 1`, computed once per pool and cached by pool identity. Similarity is the cosine of the two vectors (0 to 1). It is symmetric and an item compared with itself is 1. `similarTenders` leaves out the tender itself and breaks ties by id.

`explainScore(result)` builds `{headline, lines[]}` from the numbers inside the result only (match, eligibility, win chance, price guide, roadmap, impact, what-if, and lists of laws, gaps, flags or matches), so the screen and the engine cannot disagree.

## E12. Barrel

`index.js` exports exactly: `toFacts, matchTenders, checkEligibility, explainLaws, buildRoadmap, estimateWinProbability, priceGuide, applyPolicy, analyzePolicyImpact, whatIf, closeGaps, redFlags, similarTenders, explainScore`. Named exports only. `validateEngine()` is in `validate.js`.

## Optional extras beyond C6 (all optional, never required)

- `buildRoadmap(..., {policyEvents, clauses, eligibility})` and `explainLaws(..., {clauses})`
- `estimateWinProbability(..., {today, eligibility})` (without `today` it is derived from the resolved tender)
- `analyzePolicyImpact({..., includeProposed})`
- `closeGaps(..., {policyEvents})`, `redFlags(..., {company, policyEvents})`
- extra result fields: `latestStart`/`latestEnd`/`warnings`/`error` (roadmap), `beforeScore`/`afterScore` (impact), `replaced`/`preLinked` (laws)

## Running the tests

`npx vitest run --config src/engine/vitest.config.mjs` (standalone, uses the stub fixtures). In the assembled repo run plain `vitest`; Part 3's aliases point `@data` at the real data.
