// Purpose: readiness score for the Plan overview. Pure and documented. Imports: nothing.
/**
 * readiness = round( (eligibilityScore + checklistPct + schedulePct) / 3 )
 *  - eligibilityScore: 0..100 from checkEligibility
 *  - checklistPct: done mandatory documents / mandatory documents * 100 (100 when there are none)
 *  - schedulePct: 100 when the roadmap is feasible, else max(0, 100 - 10 * daysShort)
 * @param {{eligibilityScore:number, docsDone:number, docsTotal:number, feasible:boolean, daysShort:number}} i
 */
export function readiness({ eligibilityScore, docsDone, docsTotal, feasible, daysShort }) {
  const checklistPct = docsTotal ? (docsDone / docsTotal) * 100 : 100;
  const schedulePct = feasible ? 100 : Math.max(0, 100 - 10 * daysShort);
  return Math.round((eligibilityScore + checklistPct + schedulePct) / 3);
}
