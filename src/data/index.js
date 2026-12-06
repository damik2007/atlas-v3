/**
 * @data barrel: the ONLY file other parts may import from. Exports exactly the list in contract C4.
 * Tender, award, clause, policy and glossary arrays are frozen: copy before sorting.
 */
import { countries } from './countries.js';
import { sectors } from './sectors.js';
import { certifications } from './certifications.js';
import { demoCompanies } from './demoCompanies.js';
import { getToday } from './today.js';
import { tenders, awards, clauses, policyEvents, glossary } from './loader.js';
import { validateAll } from './validate.js';

const tenderById = new Map(tenders.map(t => [t.id, t]));
const countryByCode = new Map(countries.map(c => [c.code, c]));
const clauseById = new Map(clauses.map(c => [c.id, c]));

/** @param {string} id @returns {import('./types.js').Tender|undefined} */
export const getTender = (id) => tenderById.get(id);
/** @param {string} code ISO2 @returns {import('./types.js').Country|undefined} */
export const getCountry = (code) => countryByCode.get(code);
/** @param {string} id @returns {object|undefined} */
export const getClause = (id) => clauseById.get(id);
/** @param {string} code ISO2 @returns {import('./types.js').Tender[]} */
export const tendersByCountry = (code) => tenders.filter(t => t.country === code);
/** Count of tenders per country code, optionally filtered. @param {(t:object)=>boolean} [filterFn] @returns {Record<string,number>} */
export function countByCountry(filterFn) {
  const out = Object.fromEntries(countries.map(c => [c.code, 0]));
  for (const t of tenders) if (!filterFn || filterFn(t)) out[t.country]++;
  return out;
}

export { countries, sectors, certifications, tenders, awards, clauses, policyEvents, glossary, demoCompanies, getToday, validateAll };
