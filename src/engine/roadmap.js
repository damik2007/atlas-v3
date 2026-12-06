// E4 buildRoadmap: base template + clause steps + certificate steps + JV step, then scheduleSteps().
// Imports: ./schedule.js, ./laws.js, ./eligibility.js, ./catalog.js, ./util.js
import { startOfDay } from 'date-fns';
import { scheduleSteps } from './schedule.js';
import { explainLaws } from './laws.js';
import { checkEligibility } from './eligibility.js';
import { getCert } from './catalog.js';
import { deadlineOf } from './util.js';

const BASE = [
  { id: 'read_docs', title: 'Read the tender documents', detail: 'Read every page once. Note the deadline, the forms and the rules.', lane: 'docs', durationDays: 2, dependsOn: [] },
  { id: 'prebid_queries', title: 'Send questions to the buyer', detail: 'Ask in writing about anything unclear before the question window closes.', lane: 'legal', durationDays: 2, dependsOn: ['read_docs'] },
  { id: 'bid_security', title: 'Arrange the bid security', detail: 'Ask your bank for the guarantee or make the deposit the tender asks for.', lane: 'finance', durationDays: 3, dependsOn: ['read_docs'] },
  { id: 'tech_bid', title: 'Prepare the technical bid', detail: 'Describe how you will do the work, with your team, method and past projects.', lane: 'tech', durationDays: 6, dependsOn: ['read_docs'] },
  { id: 'fin_bid', title: 'Prepare the financial bid', detail: 'Work out your price and fill the price sheets exactly as asked.', lane: 'finance', durationDays: 3, dependsOn: ['read_docs', 'prebid_queries'] },
  { id: 'approval', title: 'Get internal approval', detail: 'Your director or board signs off on the final bid and price.', lane: 'legal', durationDays: 2, dependsOn: ['tech_bid', 'fin_bid', 'bid_security'] },
  { id: 'upload', title: 'Upload the bid on the portal', detail: 'Upload every file and check each one opens correctly.', lane: 'submit', durationDays: 1, dependsOn: ['approval'] },
  { id: 'submit', title: 'Submit before the deadline', detail: 'Press submit and save the receipt.', lane: 'submit', durationDays: 1, dependsOn: ['upload'] },
];
const JV_FIXABLE = ['turnover', 'years', 'similar_projects', 'net_worth', 'local_entity', 'capacity'];

/**
 * Build a day-by-day plan to submit a bid.
 * @param {any} tender @param {any} company
 * @param {{today:Date, policyEvents?:any[], clauses?:any[], eligibility?:any}} opts policyEvents lets steps be marked changedByPolicy
 * @returns {{steps:any[], criticalPath:string[], submitBy:Date, feasible:boolean, daysShort:number, totalWorkingDays:number, error?:string, warnings:string[]}}
 */
export function buildRoadmap(tender, company, opts) {
  const today = startOfDay(opts.today);
  const elig = opts.eligibility || checkEligibility(company, tender, { today });
  const active = (opts.policyEvents || []).filter((e) => e.status === 'active');
  const laws = explainLaws(tender, { today, policyEvents: active, clauses: opts.clauses });
  const steps = new Map(BASE.map((s) => [s.id, { ...s, dependsOn: [...s.dependsOn], clauseIds: [] }]));

  for (const law of laws) {
    if (law.replaced) continue;
    for (const rs of law.clause.roadmapSteps || []) {
      const have = steps.get(rs.id);
      if (have) { if (!have.clauseIds.includes(law.clause.id)) have.clauseIds.push(law.clause.id); }
      else steps.set(rs.id, { id: rs.id, title: rs.title, detail: `Added by the rule "${law.clause.title}".`, lane: rs.lane, durationDays: rs.durationDays, dependsOn: [...rs.dependsOn], clauseIds: [law.clause.id] });
    }
    if (law.touchedByPolicy.length) for (const rs of law.clause.roadmapSteps || []) steps.get(rs.id).changedByPolicy = true;
  }

  const certCheck = elig.checks.find((c) => c.id === 'certifications');
  const certIds = certCheck && certCheck.status === 'gap' ? (tender.eligibility.requiredCertifications || []).filter((id) => !(company.certifications || []).includes(id)) : [];
  for (const id of certIds) {
    const c = getCert(id);
    const days = Math.max(1, Math.ceil((c.days * 5) / 7));
    steps.set(`cert_${id}`, { id: `cert_${id}`, title: `Get ${c.label}`, detail: `You do not hold this certificate yet. Typical cost ${c.costUSD} USD and about ${c.days} calendar days.`, lane: 'docs', durationDays: days, dependsOn: ['read_docs'], clauseIds: [] });
    steps.get('approval').dependsOn.push(`cert_${id}`);
  }

  const needsJv = tender.eligibility?.jvAllowed && elig.checks.some((c) => JV_FIXABLE.includes(c.id) && c.status === 'gap');
  if (needsJv) {
    steps.set('form_jv', { id: 'form_jv', title: 'Form a joint venture', detail: 'Find a partner, agree shares and sign a joint bidding agreement.', lane: 'legal', durationDays: 10, dependsOn: ['read_docs'], clauseIds: [] });
    for (const id of ['tech_bid', 'fin_bid']) steps.get(id).dependsOn.push('form_jv');
  }
  return scheduleSteps([...steps.values()], today, deadlineOf(tender, today));
}
