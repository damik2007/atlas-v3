// Shared labels and small helpers for the discovery pages (plain-English names for ids, verdict mapping, money paths).
// Imports: @data, @design/format.
import { sectors, getCountry } from '@data';
import { formatMoney } from '@design/format';

const humanize = (id) => { const s = String(id).replace(/_/g, ' '); return s.charAt(0).toUpperCase() + s.slice(1); };

/** @param {string} id sector id @returns {string} */
export function sectorLabel(id) {
  const s = sectors.find((x) => x.id === id);
  return (s && (s.label || s.name)) || humanize(id);
}

export const CATEGORY_LABEL = { works: 'Works', goods: 'Goods', services: 'Services', consultancy: 'Consultancy' };

export const METHOD_LABEL = {
  open_tender: 'Open tender', limited_tender: 'Limited tender', qcbs: 'QCBS', lcs: 'Least cost selection',
  rfp: 'RFP', two_stage: 'Two-stage tender', single_source: 'Single source',
};

export const METHOD_PLAIN = {
  open_tender: 'Anyone who meets the rules can bid. The lowest valid price usually wins.',
  limited_tender: 'Only suppliers the buyer invited can bid. The lowest valid price usually wins.',
  qcbs: 'Bids get a score for quality and a score for price. The best combined score wins, not just the cheapest.',
  lcs: 'Bidders must pass a quality bar first. Among those who pass, the cheapest wins.',
  rfp: 'The buyer describes a problem and bidders propose a solution and a price. The buyer compares the proposals.',
  two_stage: 'First you send a technical proposal. Only the firms that pass are asked for a price.',
  single_source: 'The buyer has chosen to talk to one supplier only. Competition is limited.',
};

export const FUNDING_LABEL = { national: 'National budget', world_bank: 'World Bank', adb: 'Asian Development Bank', afdb: 'African Development Bank', eu_funds: 'EU funds', private: 'Private funds' };

/** @param {string} code ISO2, "EU" or "WB" @returns {string} */
export function countryName(code) {
  if (code === 'EU') return 'European Union';
  if (code === 'WB') return 'World Bank';
  const c = getCountry(code);
  return c ? c.name : code;
}

/** @param {'eligible'|'gap'|'not_eligible'} v @returns {'eligible'|'gap'|'blocked'} */
export const verdictStamp = (v) => ({ eligible: 'eligible', gap: 'gap', not_eligible: 'blocked' }[v] || 'gap');
export const VERDICT_WORD = { eligible: 'Eligible', gap: 'Gap to close', not_eligible: 'Blocked' };
export const VERDICT_RANK = { eligible: 2, gap: 1, not_eligible: 0 };

/** @param {{status:string}} t @returns {boolean} */
export const isOpen = (t) => t.status !== 'closed';
/** @param {{daysToDeadline:number}} t @returns {boolean} */
export const isClosingSoon = (t) => t.daysToDeadline >= 1 && t.daysToDeadline <= 10;

export const PATH_LABEL = {
  'eligibility.minAvgTurnoverUSD': 'Minimum average yearly turnover',
  'eligibility.minYearsInBusiness': 'Minimum years in business',
  'eligibility.minNetWorthUSD': 'Minimum net worth',
  'eligibility.msmePreference': 'Small-business preference',
  'eligibility.requiresLocalEntity': 'Local company required',
  'eligibility.jvAllowed': 'Joint ventures allowed',
  'eligibility.localContentPct': 'Local content share (%)',
  emdUSD: 'Bid security (EMD)',
  performanceSecurityPct: 'Performance security (%)',
  penaltyPctPerWeek: 'Late penalty (% per week)',
  paymentDays: 'Payment time (days)',
};

/** @param {string} path @returns {string} */
export const pathLabel = (path) => PATH_LABEL[path] || humanize(path.split('.').pop().replace(/([A-Z])/g, ' $1').toLowerCase());

/** @param {string} path @param {any} v @returns {string} */
export function formatPolicyValue(path, v) {
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'number') return path.endsWith('USD') ? formatMoney(v) : String(v);
  if (Array.isArray(v)) return v.join(', ');
  return v == null ? 'None' : String(v);
}

const OPS = { equal: 'is', notEqual: 'is not', in: 'is one of', notIn: 'is not one of', greaterThan: 'is more than', lessThan: 'is less than', greaterThanInclusive: 'is at least', lessThanInclusive: 'is at most' };
const FACT = { country: 'Country', sector: 'Sector', category: 'Category', method: 'Method', fundingSource: 'Who pays', buyerType: 'Buyer type', valueUSD: 'Contract value', msmePreference: 'Small-business preference', jvAllowed: 'Joint ventures allowed', localContentPct: 'Local content', requiresLocalEntity: 'Local company required', daysToDeadline: 'Days to deadline', contractMonths: 'Contract length (months)', emdUSD: 'Bid security' };

/** Turn one matched rule condition into a plain sentence. @param {{fact:string,operator:string,value:any,actual:any}} m @returns {string} */
export function describeMatch(m) {
  const show = (v) => (Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? (v ? 'yes' : 'no') : String(v));
  const money = /USD$/.test(m.fact) || m.fact === 'valueUSD' || m.fact === 'emdUSD';
  const fmt = (v) => (money && typeof v === 'number' ? formatMoney(v) : show(v));
  return `${FACT[m.fact] || humanize(m.fact)} ${OPS[m.operator] || m.operator} ${fmt(m.value)} (here: ${fmt(m.actual)})`;
}
