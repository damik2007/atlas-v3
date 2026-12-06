// Test copy of the stub @data barrel (kept so engine tests never depend on src/_stubs, which the Assembler deletes).
// Original header: Stub @data barrel for Part 2. Same export names as the real @data (C4), tiny content.
// Resolves date offsets the same way the real loader does. Swap: point the "@data" alias at src/data.
import { startOfDay, addDays, differenceInCalendarDays } from 'date-fns';
import { rawTenders } from './tenders.js';

export { certifications, countries, demoCompanies } from './catalog.js';
export { awards } from './awards.js';
export { clauses, policyEvents } from './rules.js';

/** Fixed demo day: Monday 9 November 2026 (local midnight). */
export const getToday = () => startOfDay(new Date(2026, 10, 9));

/** @param {any} raw */
function resolve(raw) {
  const today = getToday();
  const deadline = addDays(today, raw.deadlineInDays);
  const daysToDeadline = differenceInCalendarDays(deadline, today);
  const status = daysToDeadline < 0 ? 'closed' : daysToDeadline <= 10 ? 'closing_soon' : 'open';
  return { ...raw, publishedOn: addDays(today, -raw.publishedDaysAgo), deadline, daysToDeadline, status };
}

export const tenders = rawTenders.map(resolve);
export const glossary = [];
export const sectors = [];
export const getTender = (id) => tenders.find((t) => t.id === id);
