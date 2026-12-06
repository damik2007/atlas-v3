// E8 whatIf and E9 closeGaps.
// Imports: ./eligibility.js, ./win.js, ./catalog.js, ./util.js
import { startOfDay } from 'date-fns';
import { checkEligibility } from './eligibility.js';
import { estimateWinProbability } from './win.js';
import { getCert } from './catalog.js';
import { clone, daysLeft, fmtUSD, round } from './util.js';

const isPlain = (x) => x && typeof x === 'object' && !Array.isArray(x);

/**
 * Change the company on paper and see what moves. Nested objects such as turnoverUSD are merged one level deep.
 * "newlyFailed" lists checks that were a pass before and are not a pass now.
 * @param {any} company @param {any} tender @param {Record<string,any>} changes
 * @param {{today:Date, awards:any[]}} opts
 */
export function whatIf(company, tender, changes, opts) {
  const today = startOfDay(opts.today);
  const after = clone(company);
  for (const [k, v] of Object.entries(changes || {})) after[k] = isPlain(v) && isPlain(after[k]) ? { ...after[k], ...v } : clone(v);
  const run = (c) => {
    const eligibility = checkEligibility(c, tender, { today });
    return { eligibility, win: estimateWinProbability(tender, opts.awards || [], c, { today, eligibility }) };
  };
  const b = run(company);
  const a = run(after);
  const st = (r, id) => r.eligibility.checks.find((c) => c.id === id)?.status;
  const ids = b.eligibility.checks.map((c) => c.id);
  return {
    before: b, after: a,
    delta: {
      score: round(a.eligibility.score - b.eligibility.score, 1),
      probability: a.win.probability - b.win.probability,
      newlyPassed: ids.filter((id) => st(b, id) !== 'pass' && st(a, id) === 'pass'),
      newlyFailed: ids.filter((id) => st(b, id) === 'pass' && st(a, id) !== 'pass'),
    },
  };
}

const jvOption = (t, why) => ({ type: 'partner_jv', costUSD: Math.round(0.03 * (t.valueUSD || 0)), days: 14, note: `${why} Rough cost to share the work: 3% of the contract value.` });

/**
 * For each gap or fail, list ways to close it and pick the cheapest quick one.
 * Score of an option = cost / contract value x 100 + 0.5 x days. Lowest wins; ties go to fewer days.
 * An option that cannot finish before the deadline is skipped when another one can.
 * @param {any} company @param {any} tender
 * @param {{today:Date, policyEvents?:any[]}} opts
 * @returns {{checkId:string, options:{type:'get_certification'|'partner_jv'|'seek_relaxation'|'prepare_document'|'not_fixable', costUSD:number, days:number, note:string}[], recommended:number}[]}
 */
export function closeGaps(company, tender, opts) {
  const today = startOfDay(opts.today);
  const elig = checkEligibility(company, tender, { today });
  const left = daysLeft(tender, today);
  const jv = Boolean(tender.eligibility?.jvAllowed);
  const relaxed = (opts.policyEvents || []).some((e) => e.kind === 'relaxation' && e.status !== 'repealed' && (e.effects || []).some((f) => (!f.scope?.country || f.scope.country === tender.country)));
  const val = tender.valueUSD || 1;
  const out = [];
  for (const c of elig.checks) {
    if (c.status === 'pass') continue;
    let options = [];
    if (c.status === 'fail') options = [{ type: 'not_fixable', costUSD: 0, days: 0, note: c.why }];
    else if (c.id === 'certifications') {
      const miss = (tender.eligibility.requiredCertifications || []).filter((id) => !(company.certifications || []).includes(id)).map(getCert);
      options.push({ type: 'get_certification', costUSD: miss.reduce((s, m) => s + m.costUSD, 0), days: Math.max(0, ...miss.map((m) => m.days)), note: `Get ${miss.map((m) => m.label).join(', ')}. Costs and times are typical, not quotes.` });
      if (jv) options.push(jvOption(tender, 'A partner who already holds the certificate can bid with you.'));
    } else if (c.id === 'capacity') {
      if (jv) options.push(jvOption(tender, 'A partner adds bidding capacity.'));
      options.push({ type: 'prepare_document', costUSD: Math.round(0.005 * (tender.valueUSD || 0)), days: 10, note: 'Ask your bank for a letter that confirms a higher bidding limit. Fee is a rough 0.5% of contract value.' });
    } else {
      if (jv) options.push(jvOption(tender, 'A stronger partner covers this requirement.'));
      if (['turnover', 'years', 'net_worth'].includes(c.id)) options.push({ type: 'seek_relaxation', costUSD: 0, days: 5, note: relaxed ? 'A recent policy change relaxed rules like this. Ask the buyer in the pre-bid questions.' : 'Ask the buyer in the pre-bid questions. They may say no.' });
      if (c.id === 'turnover') options.push({ type: 'prepare_document', costUSD: Math.round(0.002 * val), days: 7, note: 'Prepare audited statements and a bank guarantee note to support a near-miss.' });
      if (!options.length) options.push({ type: 'not_fixable', costUSD: 0, days: 0, note: 'No quick fix found for this check.' });
    }
    const score = (o) => (o.costUSD / val) * 100 + o.days * 0.5;
    const fits = options.map((o, i) => i).filter((i) => options[i].days <= left);
    const pool = fits.length ? fits : options.map((o, i) => i);
    const recommended = pool.reduce((best, i) => (score(options[i]) < score(options[best]) || (score(options[i]) === score(options[best]) && options[i].days < options[best].days) ? i : best), pool[0]);
    out.push({ checkId: c.id, options: options.map((o) => ({ ...o, note: `${o.note} (${fmtUSD(o.costUSD)}, about ${o.days} days)` })), recommended });
  }
  return out;
}
