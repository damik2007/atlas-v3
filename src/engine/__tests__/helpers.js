// Shared test helpers. Fixtures come from "@data" (stub now, real data later: nothing here changes).
import { tenders, awards, clauses, policyEvents, demoCompanies, getToday } from '@data';

export { tenders, awards, clauses, policyEvents, demoCompanies };
export const TODAY = getToday(); // Monday 9 Nov 2026
export const company = demoCompanies[0];
export const T = (id) => tenders.find((t) => t.id === id);

/** Freeze an object and everything inside it. */
export function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze); }
  return o;
}

/** Copy of a tender with changes merged in (eligibility merged one level). */
export function tweak(t, over = {}, eligOver = {}) {
  const c = structuredClone(t);
  Object.assign(c, over);
  Object.assign(c.eligibility, eligOver);
  return c;
}

/** Copy of a company with changes. */
export const co = (over = {}) => ({ ...structuredClone(company), ...over });

/** A simple award. */
export function mkAward(i, over = {}) {
  return { id: `A-${i}`, title: `Award ${i}`, buyerName: 'City Municipal Corporation (sample)', buyerType: 'government', country: 'IN', sector: 'it_software', category: 'services', method: 'open_tender', valueUSD: 1e6, year: 2024, bidders: 4, bidderMix: { large: 1, mid: 1, msme: 1, foreign: 1 }, winnerClass: 'mid', winningDiscountPct: i, singleBidder: false, ...over };
}
