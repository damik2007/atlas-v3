// E2 checkEligibility: nine plain checks, each with required / actual / status / why.
// Imports: ./util.js, ./catalog.js. Pure and deterministic.
import { startOfDay } from 'date-fns';
import { avgTurnover, fmtUSD, inferToday, round, plural } from './util.js';
import { getCert } from './catalog.js';

const NEAR = 0.7 - 1e-9; // "at least 70%" with float safety

/** Build one check row. */
const row = (id, label, required, actual, status, fixable, why) => ({ id, label, required, actual, status, fixable, why });

/**
 * Check whether a company can bid on a tender.
 * @param {any} company CompanyProfile
 * @param {any} tender Tender
 * @param {{today?:Date, tenderOverride?:any}} [opts] tenderOverride = a policy-patched tender
 * @returns {{verdict:'eligible'|'gap'|'not_eligible', score:number, checks:{id:string,label:string,required:string,actual:string,status:'pass'|'gap'|'fail',fixable:boolean,why:string}[]}}
 */
export function checkEligibility(company, tender, opts = {}) {
  const t = opts.tenderOverride || tender;
  const today = startOfDay(opts.today || inferToday(company));
  const e = t?.eligibility || {};
  const jv = Boolean(e.jvAllowed);
  const jvWords = jv ? 'A partner company (joint venture) can cover the gap.' : 'This tender does not allow a joint venture.';
  const checks = [];

  // 1. turnover
  const avg = avgTurnover(company);
  const reqT = e.minAvgTurnoverUSD || 0;
  if (avg >= reqT) checks.push(row('turnover', 'Yearly sales (turnover)', `${fmtUSD(reqT)} average over 3 years`, `${fmtUSD(avg)} average`, 'pass', false, `Your average turnover is ${fmtUSD(avg)}, which meets the ${fmtUSD(reqT)} asked for.`));
  else {
    const r = avg / reqT;
    if (r >= NEAR) checks.push(row('turnover', 'Yearly sales (turnover)', `${fmtUSD(reqT)} average over 3 years`, `${fmtUSD(avg)} average`, 'gap', true, `Your average turnover is ${fmtUSD(avg)}, which is ${round(r * 100, 0)}% of the ${fmtUSD(reqT)} asked for. A bank guarantee or a partner can close this small gap.`));
    else if (jv) checks.push(row('turnover', 'Yearly sales (turnover)', `${fmtUSD(reqT)} average over 3 years`, `${fmtUSD(avg)} average`, 'gap', true, `Your average turnover is ${fmtUSD(avg)}, only ${round(r * 100, 0)}% of the ${fmtUSD(reqT)} asked for. You would need a bigger partner. ${jvWords}`));
    else checks.push(row('turnover', 'Yearly sales (turnover)', `${fmtUSD(reqT)} average over 3 years`, `${fmtUSD(avg)} average`, 'fail', false, `Your average turnover is ${fmtUSD(avg)}, only ${round(r * 100, 0)}% of the ${fmtUSD(reqT)} asked for. ${jvWords}`));
  }

  // 2. years in business
  const yrs = company?.yearsInBusiness || 0;
  const reqY = e.minYearsInBusiness || 0;
  if (yrs >= reqY) checks.push(row('years', 'Years in business', `${plural(reqY, 'year')}`, `${plural(yrs, 'year')}`, 'pass', false, `Your company is ${plural(yrs, 'year')} old; ${plural(reqY, 'year')} are needed.`));
  else if (yrs / reqY >= NEAR) checks.push(row('years', 'Years in business', `${plural(reqY, 'year')}`, `${plural(yrs, 'year')}`, 'gap', jv, `Your company is ${plural(yrs, 'year')} old; ${plural(reqY, 'year')} are needed. ${jvWords}`));
  else checks.push(row('years', 'Years in business', `${plural(reqY, 'year')}`, `${plural(yrs, 'year')}`, 'fail', false, `Your company is ${plural(yrs, 'year')} old but ${plural(reqY, 'year')} are needed. Age cannot be bought.`));

  // 3. similar projects (same sector, big enough, recent enough)
  const sp = e.similarProjects || { count: 0, minValueUSD: 0, withinYears: 0 };
  const refYear = today.getFullYear();
  const have = (company?.pastProjects || []).filter((p) => p.sector === t?.sector && p.valueUSD >= (sp.minValueUSD || 0) && (!sp.withinYears || p.year >= refYear - sp.withinYears)).length;
  const reqS = `${plural(sp.count || 0, 'project')} of ${fmtUSD(sp.minValueUSD || 0)}+ in the same sector${sp.withinYears ? `, last ${sp.withinYears} years` : ''}`;
  const actS = `${plural(have, 'matching project')}`;
  if (have >= (sp.count || 0)) checks.push(row('similar_projects', 'Similar past projects', reqS, actS, 'pass', false, `You have ${plural(have, 'matching project')}; ${sp.count || 0} are needed.`));
  else if (have === sp.count - 1 || jv) checks.push(row('similar_projects', 'Similar past projects', reqS, actS, 'gap', true, `You have ${plural(have, 'matching project')} but ${sp.count} are needed. ${have === sp.count - 1 ? 'You are one project short; a partner with a matching project can fill it.' : jvWords}`));
  else checks.push(row('similar_projects', 'Similar past projects', reqS, actS, 'fail', false, `You have ${plural(have, 'matching project')} but ${sp.count} are needed. ${jvWords}`));

  // 4. certifications
  const need = e.requiredCertifications || [];
  const held = company?.certifications || [];
  const missing = need.filter((id) => !held.includes(id));
  if (!missing.length) checks.push(row('certifications', 'Certificates', need.length ? need.map((i) => getCert(i).label).join(', ') : 'None needed', need.length ? 'You hold all of them' : 'Nothing to show', 'pass', false, need.length ? 'You already hold every certificate asked for.' : 'This tender asks for no special certificates.'));
  else {
    const ms = missing.map(getCert);
    const cost = ms.reduce((s, c) => s + c.costUSD, 0);
    const days = Math.max(...ms.map((c) => c.days));
    checks.push(row('certifications', 'Certificates', need.map((i) => getCert(i).label).join(', '), `Missing: ${ms.map((c) => c.label).join(', ')}`, 'gap', true, `You are missing ${plural(ms.length, 'certificate')}. Getting them costs about ${fmtUSD(cost)} and takes about ${plural(days, 'day')}.`));
  }

  // 5. country
  const allowed = e.allowedCountries;
  if (!allowed) checks.push(row('country', 'Bidder country', 'Any country', company?.country || 'Unknown', 'pass', false, 'Companies from any country may bid.'));
  else if (allowed.includes(company?.country)) checks.push(row('country', 'Bidder country', allowed.join(', '), company?.country || 'Unknown', 'pass', false, `Your country ${company?.country} is on the allowed list.`));
  else if ((company?.localEntityIn || []).some((c) => allowed.includes(c))) checks.push(row('country', 'Bidder country', allowed.join(', '), `Local entity in ${(company.localEntityIn || []).filter((c) => allowed.includes(c)).join(', ')}`, 'pass', false, 'Your company is not from an allowed country, but your local entity there can bid.'));
  else checks.push(row('country', 'Bidder country', allowed.join(', '), company?.country || 'Unknown', 'fail', false, `Only companies from ${allowed.join(', ')} may bid and you have no local entity there.`));

  // 6. local entity
  if (!e.requiresLocalEntity) checks.push(row('local_entity', 'Local company', 'Not needed', 'Not needed', 'pass', false, 'You do not need a registered company in the buyer country.'));
  else {
    const has = company?.country === t?.country || (company?.localEntityIn || []).includes(t?.country);
    if (has) checks.push(row('local_entity', 'Local company', `Registered in ${t?.country}`, `Registered in ${t?.country}`, 'pass', false, `You have a registered presence in ${t?.country}.`));
    else checks.push(row('local_entity', 'Local company', `Registered in ${t?.country}`, 'None', jv ? 'gap' : 'fail', jv, jv ? `The buyer wants a company registered in ${t?.country}. A local partner can bid with you. ${jvWords}` : `The buyer wants a company registered in ${t?.country} and a partner is not allowed.`));
  }

  // 7. net worth
  const nw = company?.netWorthUSD || 0;
  const reqN = e.minNetWorthUSD || 0;
  if (nw >= reqN) checks.push(row('net_worth', 'Net worth', fmtUSD(reqN), fmtUSD(nw), 'pass', false, `Your net worth is ${fmtUSD(nw)}; ${fmtUSD(reqN)} is needed.`));
  else if (nw / reqN >= NEAR || jv) checks.push(row('net_worth', 'Net worth', fmtUSD(reqN), fmtUSD(nw), 'gap', true, `Your net worth is ${fmtUSD(nw)} but ${fmtUSD(reqN)} is needed. ${jvWords}`));
  else checks.push(row('net_worth', 'Net worth', fmtUSD(reqN), fmtUSD(nw), 'fail', false, `Your net worth is ${fmtUSD(nw)} but ${fmtUSD(reqN)} is needed. ${jvWords}`));

  // 8. bid capacity
  const cap = company?.bidCapacityUSD || 0;
  const val = t?.valueUSD || 0;
  const cr = val > 0 ? cap / val : 1;
  if (cr >= 1) checks.push(row('capacity', 'Bid capacity', `${fmtUSD(val)} or more`, fmtUSD(cap), 'pass', false, `Your bid capacity is ${fmtUSD(cap)}; this job is ${fmtUSD(val)}, a comfortable fit.`));
  else if (cr >= 0.6) checks.push(row('capacity', 'Bid capacity', `${fmtUSD(val)} or more`, fmtUSD(cap), 'gap', true, `Your bid capacity is ${fmtUSD(cap)}, which is ${round(cr * 100, 0)}% of the ${fmtUSD(val)} job. A partner or a bank letter can lift it.`));
  else checks.push(row('capacity', 'Bid capacity', `${fmtUSD(val)} or more`, fmtUSD(cap), 'fail', false, `Your bid capacity is ${fmtUSD(cap)}, only ${round(cr * 100, 0)}% of the ${fmtUSD(val)} job. This job is too big for you right now.`));

  // 9. joint venture note (information only)
  checks.push(row('jv_note', 'Joint venture', jv ? 'Allowed' : 'Not allowed', jv ? 'Allowed' : 'Not allowed', 'pass', false, jv ? 'You may bid together with another company (a joint venture or consortium).' : 'You must bid alone. Joint ventures are not allowed here.'));

  const passes = checks.filter((c) => c.status === 'pass').length;
  const gaps = checks.filter((c) => c.status === 'gap').length;
  const verdict = checks.some((c) => c.status === 'fail') ? 'not_eligible' : gaps ? 'gap' : 'eligible';
  return { verdict, score: round((100 * (passes + 0.5 * gaps)) / checks.length, 1), checks };
}
