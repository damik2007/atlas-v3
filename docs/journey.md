# Part 5: Company Journey

Pages: `/company`, `/eligibility/:tenderId`, `/plan`, `/plan/:tenderId`, `/history`. Route components are the default export of
`src/pages/company`, `src/pages/eligibility`, `src/pages/plan` (serves both plan routes) and `src/pages/history`.

## Formulas (all plain arithmetic, no AI)
**Strength radar** (`company/strength.js`, each axis 0 to 1):
- Money: log scale of average turnover, $10K = 0, $10M = 1.
- Experience: 50% projects (5 = full) + 30% years (15 = full) + 20% total project value ($5M = full).
- Certifications: held / 4.  Reach: (local entities + target countries) / 6.  Fit: 50% sectors (3 = full) + 50% categories (2 = full).
- Sentence: strongest axis and weakest axis; "Balanced" when the gap is under 0.15.

**Readiness** (`plan/readiness.js`): `round((eligibilityScore + checklistPct + schedulePct) / 3)`.
checklistPct = mandatory documents ticked / mandatory documents (100 if none). schedulePct = 100 if feasible, else `max(0, 100 - 10 * daysShort)`.

**Gap totals** (`eligibility/groups.js`): cost = sum of recommended options; days = longest recommended option (jobs run in parallel);
feasible when days <= days to deadline - 2 (two spare days for submission).

## Roadmap geometry (`plan/layout.js`)
- Date to x: `d3-scale` time scale from Today to the submit-by date.
- Lanes: fixed order Legal, Finance, Tech, Docs, Submit. Empty lanes are dropped. Lane height grows with its label levels.
- **Greedy label offset**: labels of one lane are sorted by x. Each takes the first "level" (row above the lane line) where its box
  (text length x 6.6px, clamped inside the page, 6px gap) does not touch a box already on that level. A thin leader line joins
  raised labels to their station. Tested with 30 labels packed 8px apart: no overlaps.
- Station sits at the END of its step; the thick segment runs start to end. Critical steps get a saffron underlay and a second ring.
  Slack is a dotted extension. Cross-lane dependencies are orthogonal interchange links. Weekends are shaded.
- Done state: `checklists["plan:<tenderId>"][stepId]` through `toggleChecklist`.

## Exports
`.ics` (`plan/ics.js`: CRLF, escaped text, line folding at 75, UTC DTSTAMP, all-day events), print (CSS swaps the map for the list),
CSV (`plan/csv.js`: quoting, CRLF, UTF-8 BOM).

## Tests
`plan/layout.test.js` (date scale, label placement, lane layout, readiness, CSV, ICS), `history/stats.test.js` (filters, shares,
percentiles, histogram, leaderboard, strength radar, validation), `eligibility/groups.test.js` (What-If patch, gap totals, sentence).
