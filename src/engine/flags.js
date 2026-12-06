// E10 redFlags: a list of small rules. Each rule is one function returning a flag or null.
// Severity rules are written next to each rule and repeated in docs/engine.md.
// Optional opts: company (enables the capacity rule) and policyEvents (enables the pending-change rule).
import { daysLeft, fmtUSD } from './util.js';

const flag = (id, severity, title, why) => ({ id, severity, title, why });

/** @type {{id:string, run:(ctx:any)=>any}[]} */
export const RULES = [
  { id: 'deadline_short', // closed or < 3 days = high; 3 to 6 days = medium
    // ASSEMBLER FIX: remove unused parameter 't'
    run: ({ left }) => (left < 0 ? flag('deadline_short', 'high', 'Tender is closed', `The deadline passed ${-left} day(s) ago.`)
      : left < 3 ? flag('deadline_short', 'high', 'Very short deadline', `Only ${left} day(s) are left.`)
      : left < 7 ? flag('deadline_short', 'medium', 'Short deadline', `Only ${left} days are left, which is tight for a full bid.`) : null) },
  { id: 'value_vs_capacity', // value >= 5x capacity = high; >= 3x = medium
    run: ({ t, company }) => { if (!company?.bidCapacityUSD) return null; const r = t.valueUSD / company.bidCapacityUSD;
      return r >= 5 ? flag('value_vs_capacity', 'high', 'Contract is far too big', `The contract (${fmtUSD(t.valueUSD)}) is ${r.toFixed(1)}x your bid capacity (${fmtUSD(company.bidCapacityUSD)}).`)
        : r >= 3 ? flag('value_vs_capacity', 'medium', 'Contract is much bigger than your capacity', `The contract (${fmtUSD(t.valueUSD)}) is ${r.toFixed(1)}x your bid capacity (${fmtUSD(company.bidCapacityUSD)}).`) : null; } },
  { id: 'penalty_high', // >= 2% per week = high; >= 1% = medium
    run: ({ t }) => (t.penaltyPctPerWeek >= 2 ? flag('penalty_high', 'high', 'Heavy late penalty', `Delay costs ${t.penaltyPctPerWeek}% of the contract per week.`)
      : t.penaltyPctPerWeek >= 1 ? flag('penalty_high', 'medium', 'Strict late penalty', `Delay costs ${t.penaltyPctPerWeek}% of the contract per week.`) : null) },
  { id: 'payment_slow', // > 150 days = high; > 90 = medium
    run: ({ t }) => (t.paymentDays > 150 ? flag('payment_slow', 'high', 'Very slow payment', `The buyer pays after ${t.paymentDays} days.`)
      : t.paymentDays > 90 ? flag('payment_slow', 'medium', 'Slow payment', `The buyer pays after ${t.paymentDays} days, so plan your cash flow.`) : null) },
  { id: 'security_high', // > 15% = high; > 10% = medium
    run: ({ t }) => (t.performanceSecurityPct > 15 ? flag('security_high', 'high', 'Very large performance guarantee', `The guarantee is ${t.performanceSecurityPct}% of the contract.`)
      : t.performanceSecurityPct > 10 ? flag('security_high', 'medium', 'Large performance guarantee', `The guarantee is ${t.performanceSecurityPct}% of the contract.`) : null) },
  { id: 'single_bidder_buyer', // buyer has >= 3 past awards and >= 50% single bidder = medium; >= 5 awards and >= 70% = high
    run: ({ t, awards }) => { const mine = awards.filter((a) => a.buyerName === t.buyer?.name); if (mine.length < 3) return null;
      const share = mine.filter((a) => a.singleBidder).length / mine.length; const txt = `${Math.round(share * 100)}% of this buyer's ${mine.length} past awards had only one bidder.`;
      return share >= 0.7 && mine.length >= 5 ? flag('single_bidder_buyer', 'high', 'Buyer often gets one bid', txt) : share >= 0.5 ? flag('single_bidder_buyer', 'medium', 'Buyer often gets one bid', txt) : null; } },
  { id: 'narrow_countries', // <= 2 allowed countries = medium; 3 = low
    run: ({ t }) => { const a = t.eligibility?.allowedCountries; if (!a) return null;
      return a.length <= 2 ? flag('narrow_countries', 'medium', 'Very few countries allowed', `Only ${a.join(' and ')} may bid.`) : a.length === 3 ? flag('narrow_countries', 'low', 'Only a few countries allowed', `Allowed: ${a.join(', ')}.`) : null; } },
  { id: 'heavy_experience', // >= 3 projects worth >= 60% of contract = medium; >= 4 projects worth >= 80% = high
    run: ({ t }) => { const sp = t.eligibility?.similarProjects; if (!sp || !t.valueUSD) return null; const r = sp.minValueUSD / t.valueUSD;
      return sp.count >= 4 && r >= 0.8 ? flag('heavy_experience', 'high', 'Experience bar is very high', `${sp.count} past projects of ${fmtUSD(sp.minValueUSD)}+ are needed for a ${fmtUSD(t.valueUSD)} job.`)
        : sp.count >= 3 && r >= 0.6 ? flag('heavy_experience', 'medium', 'Experience bar is high', `${sp.count} past projects of ${fmtUSD(sp.minValueUSD)}+ are needed for a ${fmtUSD(t.valueUSD)} job.`) : null; } },
  { id: 'policy_pending', // any matching proposed change = medium
    run: ({ t, events }) => { const hit = events.filter((e) => e.status === 'proposed' && (e.effects || []).some((f) => (!f.scope?.country || f.scope.country === t.country) && (!f.scope?.sector || f.scope.sector === t.sector)));
      return hit.length ? flag('policy_pending', 'medium', 'A rule change is proposed', `Proposed: ${hit.map((e) => e.title).join('; ')}. It could change who is eligible.`) : null; } },
];

const ORDER = { high: 0, medium: 1, low: 2 };

/**
 * List warning signs for a tender.
 * @param {any} tender @param {any[]} awards
 * @param {{today:Date, company?:any, policyEvents?:any[]}} opts
 * @returns {{id:string, severity:'low'|'medium'|'high', title:string, why:string}[]}
 */
export function redFlags(tender, awards, opts) {
  const ctx = { t: tender, awards: awards || [], company: opts?.company, events: opts?.policyEvents || [], left: daysLeft(tender, opts?.today) };
  return RULES.map((r) => r.run(ctx)).filter(Boolean).sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || (a.id < b.id ? -1 : 1));
}
