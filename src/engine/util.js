// Small shared helpers for the ATLAS engine: maths, money text, dates, regions, related sectors.
// Imports: date-fns only. No randomness and no clock reads: every date comes from a `today` argument.
import { addDays, differenceInCalendarDays, isWeekend, startOfDay, subDays } from 'date-fns';

/** Keep x inside [lo, hi]; non-numbers become lo. @param {number} x @param {number} lo @param {number} hi */
export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(x) ? x : lo));

/** Round to d decimals; never NaN. @param {number} x @param {number} [d] */
export const round = (x, d = 1) => {
  const f = 10 ** d;
  return Math.round((Number.isFinite(x) ? x : 0) * f) / f;
};

/** Money text such as $3.0M, $450K, $900. @param {number} n */
export function fmtUSD(n) {
  const v = Number.isFinite(n) ? n : 0;
  const a = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(1)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(1)}M`;
  if (a >= 1e3) return `${sign}$${Math.round(a / 1e3)}K`;
  return `${sign}$${Math.round(a)}`;
}

/** Percent text with up to one decimal. @param {number} x a number already in percent */
export const fmtPct = (x) => `${round(x, 1)}%`;

/** Plain-English plural. @param {number} n @param {string} one @param {string} [many] */
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Average of the last three years of turnover. @param {{turnoverUSD?:{y1:number,y2:number,y3:number}}} c */
export function avgTurnover(c) {
  const t = c?.turnoverUSD || { y1: 0, y2: 0, y3: 0 };
  return ((t.y1 || 0) + (t.y2 || 0) + (t.y3 || 0)) / 3;
}

/** Deadline as a local-midnight Date. Offsets win so tests can move `today`. @param {any} t @param {Date} today */
export function deadlineOf(t, today) {
  if (typeof t?.deadlineInDays === 'number') return addDays(startOfDay(today), t.deadlineInDays);
  if (t?.deadline instanceof Date) return startOfDay(t.deadline);
  return addDays(startOfDay(today), 0);
}

/** Calendar days left (negative = closed). @param {any} t @param {Date} today */
export const daysLeft = (t, today) => differenceInCalendarDays(deadlineOf(t, today), startOfDay(today));

/** Move a weekend day to the next Monday (dir=1) or the previous Friday (dir=-1). @param {Date} d @param {1|-1} dir */
export function toBusinessDay(d, dir) {
  let x = startOfDay(d);
  while (isWeekend(x)) x = dir > 0 ? addDays(x, 1) : subDays(x, 1);
  return x;
}

/** A reference "today" when the caller gave none: end of the latest year in the company's history. @param {any} company */
export function inferToday(company) {
  const ys = (company?.pastProjects || []).map((p) => p.year).filter(Number.isFinite);
  return new Date(ys.length ? Math.max(...ys) : 2026, 11, 31);
}

/** Deep clone that keeps Dates. @template T @param {T} x @returns {T} */
export const clone = (x) => structuredClone(x);

/** Read a dotted path. @param {any} obj @param {string} path */
export function getPath(obj, path) {
  return String(path).split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

/** Set a dotted path on an existing object; returns false if the parent does not exist. @param {any} obj @param {string} path @param {any} value */
export function setPath(obj, path, value) {
  const keys = String(path).split('.');
  const last = keys.pop();
  const parent = keys.reduce((o, k) => (o == null ? undefined : o[k]), obj);
  if (parent == null || typeof parent !== 'object') return false;
  parent[last] = value;
  return true;
}

/** Region of each ISO2 code the sample data uses (engine stays self-contained). */
export const REGION = {
  IN: 'South Asia', BD: 'South Asia', LK: 'South Asia', NP: 'South Asia', PK: 'South Asia',
  SG: 'South-East Asia', MY: 'South-East Asia', ID: 'South-East Asia', TH: 'South-East Asia', VN: 'South-East Asia', PH: 'South-East Asia',
  AE: 'Middle East', SA: 'Middle East', QA: 'Middle East', OM: 'Middle East', KW: 'Middle East', BH: 'Middle East',
  KE: 'East Africa', TZ: 'East Africa', UG: 'East Africa', ET: 'East Africa', RW: 'East Africa',
  NG: 'West Africa', GH: 'West Africa', ZA: 'Southern Africa',
  DE: 'Europe', FR: 'Europe', ES: 'Europe', IT: 'Europe', NL: 'Europe', GB: 'Europe', PL: 'Europe', SE: 'Europe',
  US: 'North America', CA: 'North America', BR: 'South America', MX: 'North America',
  JP: 'East Asia', KR: 'East Asia', CN: 'East Asia', AU: 'Oceania',
};
/** @param {string} code */
export const regionOf = (code) => REGION[code] || `Region of ${code}`;

const PAIRS = [
  ['it_software', 'telecom'], ['it_software', 'urban_smart_city'], ['it_software', 'consulting_services'], ['it_software', 'education'],
  ['telecom', 'urban_smart_city'], ['urban_smart_city', 'civil_works'], ['urban_smart_city', 'transport_logistics'], ['urban_smart_city', 'energy_power'],
  ['civil_works', 'water_sanitation'], ['civil_works', 'transport_logistics'], ['civil_works', 'energy_power'], ['water_sanitation', 'agriculture'],
  ['energy_power', 'manufacturing_supplies'], ['transport_logistics', 'manufacturing_supplies'], ['healthcare', 'manufacturing_supplies'], ['healthcare', 'consulting_services'],
  ['defence_security', 'manufacturing_supplies'], ['defence_security', 'telecom'], ['agriculture', 'manufacturing_supplies'], ['education', 'consulting_services'],
];
/** Sectors that are close cousins (symmetric). */
export const RELATED = PAIRS.reduce((m, [a, b]) => {
  (m[a] ||= new Set()).add(b);
  (m[b] ||= new Set()).add(a);
  return m;
}, /** @type {Record<string,Set<string>>} */ ({}));

/** Company class used for win history: msme, foreign, large (> $50M avg turnover) or mid. @param {any} company @param {any} tender */
export function companyClass(company, tender) {
  if (company?.isMSME) return 'msme';
  const local = company?.country === tender?.country || (company?.localEntityIn || []).includes(tender?.country);
  if (!local) return 'foreign';
  return avgTurnover(company) > 50e6 ? 'large' : 'mid';
}

/** "it_software" -> "it software". @param {string} id */
export const sectorWords = (id) => String(id || '').replace(/_/g, ' ');
