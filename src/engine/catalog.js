// Certification lookup. The only place the engine reads @data (the certifications catalog).
// Unknown ids fall back to a cautious default so the engine never throws on odd data.
import { certifications } from '@data';

const FALLBACK = { costUSD: 2000, days: 30 };

/** @param {string} id @returns {{id:string,label:string,plain:string,costUSD:number,days:number}} */
export function getCert(id) {
  const c = (certifications || []).find((x) => x.id === id);
  if (!c) return { id, label: id, plain: 'A certificate named in the tender.', ...FALLBACK };
  return { id, label: c.label, plain: c.plain, costUSD: c.typicalCostUSD, days: c.typicalDays };
}
