/**
 * Shared helpers for building tender records: approximate FX rates (for the localValue display only),
 * the "source" link (always a portal homepage), and the standard document checklist.
 * Used by heroTenders.js and scripts/generate-data.mjs. Not part of the public @data barrel.
 */
import { countries } from './countries.js';

/** Approximate units of local currency per 1 USD. Display only. */
export const FX = { INR: 83, USD: 1, GBP: 0.79, EUR: 0.92, SEK: 10.5, PLN: 4.0, AED: 3.67, SAR: 3.75, QAR: 3.64, SGD: 1.35, JPY: 150, KRW: 1350, AUD: 1.5, NZD: 1.65, CAD: 1.36, BRL: 5.0, MXN: 17.5, CLP: 930, ZAR: 18.5, NGN: 1500, KES: 130, GHS: 15, TZS: 2600, ETB: 120, EGP: 48, MAD: 10, IDR: 15800, MYR: 4.7, THB: 36, VND: 25000, PHP: 57, BDT: 118, LKR: 320, NPR: 133, PKR: 280, TRY: 32, KZT: 470 };

/** Funder homepages for development-bank funded tenders. */
export const FUNDER_SOURCE = {
  world_bank: { name: 'World Bank (project procurement notices)', url: 'https://www.worldbank.org' },
  adb: { name: 'Asian Development Bank (procurement notices)', url: 'https://www.adb.org' },
  afdb: { name: 'African Development Bank (procurement notices)', url: 'https://www.afdb.org' },
  eu_funds: { name: 'TED (Tenders Electronic Daily)', url: 'https://ted.europa.eu' },
};

const byCode = Object.fromEntries(countries.map(c => [c.code, c]));

/** @param {string} country ISO2 @param {string} funding @returns {{name:string,url:string}} */
export function sourceFor(country, funding) {
  if (funding === 'world_bank' || funding === 'adb' || funding === 'afdb') return { ...FUNDER_SOURCE[funding] };
  if (funding === 'eu_funds' && byCode[country]?.region === 'Europe') return { ...FUNDER_SOURCE.eu_funds };
  return { ...byCode[country].procurementPortal };
}

/** Converts USD to the country's currency for display. @returns {{code:string,amount:number}} */
export function localValueFor(country, usd) {
  const cur = byCode[country].currency;
  const raw = usd * FX[cur];
  const step = raw > 1e9 ? 1e6 : raw > 1e6 ? 1e4 : 1e3;
  return { code: cur, amount: Math.round(raw / step) * step };
}

const D = (id, label, mandatory = true) => ({ id, label, mandatory });

/**
 * Builds the document checklist (5 to 9 items) from the tender's own requirements.
 * @param {import('./types.js').Tender} t
 * @param {{id:string,label:string,mandatory:boolean}[]} [extra]
 */
export function docsFor(t, extra = []) {
  const e = t.eligibility;
  const list = [D('bid-form', 'Signed bid form and declarations'), D('company-reg', 'Company registration certificate')];
  if (e.minAvgTurnoverUSD > 0) list.push(D('fin-statements', 'Audited financial statements for the last 3 years'));
  if (e.similarProjects.count > 0) list.push(D('experience', `Completion certificates for ${e.similarProjects.count} similar project${e.similarProjects.count > 1 ? 's' : ''}`));
  if (t.category === 'works') list.push(D('method', 'Method statement and work schedule'));
  else if (t.category === 'consultancy') list.push(D('team-cvs', 'Team CVs and work approach'));
  else if (t.category === 'goods') list.push(D('datasheets', 'Product datasheets and compliance sheets'));
  else list.push(D('tech-proposal', 'Technical proposal and solution design'));
  if (e.requiredCertifications.length) list.push(D('cert-copies', 'Copies of required certifications'));
  if (t.emdUSD > 0) list.push(D('bid-security', 'Bid security (bank guarantee or payment proof)'));
  if (e.requiresLocalEntity) list.push(D('local-entity', 'Proof of local registration'));
  if (e.localContentPct) list.push(D('local-content', 'Local content declaration'));
  list.push(D('tax-proof', 'Tax registration and latest tax returns'));
  list.push(D('authority-letter', 'Letter authorising the person who signs the bid'));
  if (e.jvAllowed) list.push(D('jv-agreement', 'Joint bidding agreement (if bidding with a partner)', false));
  for (const x of extra) list.push(x);
  // Trim to 9: drop optional and low-priority items first, never below 5.
  const drop = ['jv-agreement', 'authority-letter', 'tax-proof'];
  while (list.length > 9) {
    const i = list.findIndex(x => drop.includes(x.id));
    list.splice(i >= 0 ? i : list.length - 1, 1);
  }
  return list;
}
