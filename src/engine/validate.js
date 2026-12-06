// E12 validateEngine: quick self-check the UI or CI can call. Returns a list of problems (empty = healthy).
// Kept out of the barrel on purpose (the barrel must be exactly the C6 list plus toFacts).
import { WEIGHTS } from './match.js';
import { OPERATORS } from './rules.js';
import { scheduleSteps } from './schedule.js';

/** @returns {{ok:boolean, problems:string[]}} */
export function validateEngine() {
  const problems = [];
  const sum = Object.values(WEIGHTS).reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 1) > 1e-9) problems.push(`Match weights add up to ${sum}, not 1.`);
  for (const op of ['equal', 'notEqual', 'in', 'notIn', 'greaterThan', 'lessThan', 'greaterThanInclusive', 'lessThanInclusive']) if (typeof OPERATORS[op] !== 'function') problems.push(`Missing operator ${op}.`);
  const r = scheduleSteps([{ id: 'a', title: 'A', lane: 'docs', durationDays: 1, dependsOn: [] }, { id: 'submit', title: 'S', lane: 'submit', durationDays: 1, dependsOn: ['a'] }], new Date(2026, 10, 9), new Date(2026, 10, 13));
  if (!r.feasible || r.totalWorkingDays !== 2) problems.push('Scheduler sanity check failed.');
  return { ok: problems.length === 0, problems };
}
