/**
 * Tiny rule evaluator used ONLY inside the data package (generator, validator, tests) to check how many
 * tenders each clause applies to. It understands the same operators as json-rules-engine that the
 * contract allows. The real clause engine lives in @engine (Part 2); this file is not exported by the barrel.
 */
const OPS = {
  equal: (a, b) => a === b,
  notEqual: (a, b) => a !== b,
  in: (a, b) => Array.isArray(b) && b.includes(a),
  notIn: (a, b) => Array.isArray(b) && !b.includes(a),
  greaterThan: (a, b) => typeof a === 'number' && a > b,
  lessThan: (a, b) => typeof a === 'number' && a < b,
  greaterThanInclusive: (a, b) => typeof a === 'number' && a >= b,
  lessThanInclusive: (a, b) => typeof a === 'number' && a <= b,
};
export const ALLOWED_OPERATORS = Object.keys(OPS);
export const FACT_NAMES = ['country', 'sector', 'category', 'method', 'fundingSource', 'buyerType', 'valueUSD', 'msmePreference', 'jvAllowed', 'localContentPct', 'requiresLocalEntity', 'daysToDeadline', 'contractMonths', 'emdUSD'];

/** Builds the flat facts object (C5b) from a raw tender (uses the raw day offset for the deadline). */
export function factsOf(t) {
  return {
    country: t.country, sector: t.sector, category: t.category, method: t.method, fundingSource: t.fundingSource,
    buyerType: t.buyer.type, valueUSD: t.valueUSD, msmePreference: t.eligibility.msmePreference, jvAllowed: t.eligibility.jvAllowed,
    localContentPct: t.eligibility.localContentPct, requiresLocalEntity: t.eligibility.requiresLocalEntity,
    daysToDeadline: t.deadlineInDays, contractMonths: t.contractMonths, emdUSD: t.emdUSD,
  };
}
const test = (c, facts) => OPS[c.operator](facts[c.fact], c.value);
/** @returns {boolean} true when the clause's appliesWhen passes for these facts */
export function clauseApplies(clause, facts) {
  const { all = [], any = [] } = clause.appliesWhen;
  return all.every(c => test(c, facts)) && (any.length === 0 || any.some(c => test(c, facts)));
}
