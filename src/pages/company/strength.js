// Purpose: pure formulas for the "Your strength card" radar on My Company. No AI, only documented arithmetic.
// Imports: nothing. All axes return 0..1.
const clamp = (x) => Math.max(0, Math.min(1, x));
export const AXES = ['Money', 'Experience', 'Certifications', 'Reach', 'Fit'];

/** Average of the three turnover years. @param {{y1?:number,y2?:number,y3?:number}} [t] */
export const avgTurnover = (t = {}) => (((t?.y1 || 0) + (t?.y2 || 0) + (t?.y3 || 0)) / 3);

/**
 * Money = log scale of average turnover: $10K -> 0, $10M -> 1.
 * Experience = 50% number of projects (5 = full) + 30% years (15 = full) + 20% total project value ($5M = full).
 * Certifications = held / 4 (four is "full").
 * Reach = (local entities + target countries) / 6.
 * Fit = 50% sectors (3 = full) + 50% categories (2 = full).
 * @param {import('@data').CompanyProfile|object} c
 * @returns {{label:string,value:number}[]}
 */
export function strengthAxes(c = {}) {
  const t = (c?.turnoverUSD && typeof c.turnoverUSD === 'object') ? c.turnoverUSD : { y1: 0, y2: 0, y3: 0 };
  const avg = Math.max(1, avgTurnover(t));
  const pastProjects = c?.pastProjects || [];
  const certs = c?.certifications || [];
  const localEntities = c?.localEntityIn || [];
  const targets = c?.targetCountries || [];
  const cSectors = c?.sectors || [];
  const cCategories = c?.categories || [];
  const projVal = pastProjects.reduce((s, p) => s + (p?.valueUSD || 0), 0);
  return [
    { label: AXES[0], value: clamp((Math.log10(avg) - 4) / 3) },
    { label: AXES[1], value: clamp(0.5 * clamp(pastProjects.length / 5) + 0.3 * clamp((c?.yearsInBusiness || 0) / 15) + 0.2 * clamp(projVal / 5e6)) },
    { label: AXES[2], value: clamp(certs.length / 4) },
    { label: AXES[3], value: clamp((localEntities.length + targets.length) / 6) },
    { label: AXES[4], value: clamp(0.5 * clamp(cSectors.length / 3) + 0.5 * clamp(cCategories.length / 2)) },
  ];
}

const WORDS = { Money: 'money', Experience: 'large projects', Certifications: 'certifications', Reach: 'countries covered', Fit: 'sector focus' };
/** One plain sentence naming the strongest and weakest axis. @param {{label:string,value:number}[]} axes */
export function strengthSentence(axes) {
  const s = [...axes].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  const top = s[0]; const low = s[s.length - 1];
  if (!top || !low) return 'Balanced across all five areas.';
  if (top.value - low.value < 0.15) return 'Balanced across all five areas.';
  return `Strong on ${WORDS[top.label] || 'experience'}, light on ${WORDS[low.label] || 'reach'}.`;
}

/** Plain-word validation. Returns {field: message}. @param {object} c */
export function validateCompany(c = {}) {
  const e = {};
  if (!c?.name || !c.name.trim()) e.name = 'Please enter your company name.';
  if (!(c?.yearsInBusiness >= 0)) e.yearsInBusiness = 'Years in business cannot be negative.';
  if (!(c?.employees >= 1)) e.employees = 'Enter at least 1 employee.';
  const t = (c?.turnoverUSD && typeof c.turnoverUSD === 'object') ? c.turnoverUSD : {};
  ['y1', 'y2', 'y3'].forEach((k) => { if (!(t[k] >= 0)) e[k] = 'Turnover cannot be negative.'; });
  if (t.y1 < t.y3 * 0.1 && t.y3 > 0) e.y1 = 'Latest year looks far lower than three years ago. Please check.';
  if (!(c?.netWorthUSD >= 0)) e.netWorthUSD = 'Net worth cannot be negative.';
  if (!(c?.bidCapacityUSD >= 0)) e.bidCapacityUSD = 'Bid capacity cannot be negative.';
  return e;
}
