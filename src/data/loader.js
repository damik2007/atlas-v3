/**
 * Loader: merges hand-written and generated data, resolves day offsets into real Dates (relative to getToday()),
 * and freezes the top-level arrays (copy before sorting: [...tenders].sort(...)).
 * Extra fields added at load, beyond the contract: policy events get publishedOn/effectiveOn (Date); clauses get effectiveFrom/lastReviewed (Date);
 * awards get `year` (computed from the stored yearsAgo).
 */
import { getToday } from './today.js';
import { heroTenders } from './heroTenders.js';
import generated from './generated/tenders.generated.json';
import awardsRaw from './generated/awards.json';
import clausesRaw from './clauses.json';
import policyRaw from './policyEvents.json';
import glossaryRaw from './glossary.json';

const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const statusOf = (days) => (days < 0 ? 'closed' : days <= 10 ? 'closing_soon' : 'open');

/** @param {import('./types.js').Tender} t */
export function resolveTender(t, today = getToday()) {
  return { ...t, publishedOn: addDays(today, -t.publishedDaysAgo), deadline: addDays(today, t.deadlineInDays), daysToDeadline: t.deadlineInDays, status: statusOf(t.deadlineInDays) };
}

const today = getToday();
export const rawTenders = [...heroTenders, ...generated];
export const tenders = Object.freeze(rawTenders.map(t => resolveTender(t, today)));
export const awards = Object.freeze(awardsRaw.map(({ yearsAgo, ...a }) => ({ ...a, year: today.getFullYear() - yearsAgo })));
export const clauses = Object.freeze(clausesRaw.map(c => ({ ...c, effectiveFrom: addDays(today, -c.effectiveFromDaysAgo), lastReviewed: addDays(today, -c.lastReviewedDaysAgo) })));
export const policyEvents = Object.freeze(policyRaw.map(e => ({ ...e, publishedOn: addDays(today, -e.publishedDaysAgo), effectiveOn: addDays(today, e.effectiveInDays) })));
export const glossary = Object.freeze(glossaryRaw);
