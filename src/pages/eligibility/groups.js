// Purpose: pure helpers for the Eligibility page: grouping, plain verdict words, What-If change builder, gap totals. Imports: nothing.
export const GROUPS = [
  { name: 'Money', ids: ['turnover', 'net_worth', 'capacity'] },
  { name: 'Experience', ids: ['years', 'similar_projects'] },
  { name: 'Paperwork', ids: ['certifications', 'jv_note'] },
  { name: 'Place', ids: ['country', 'local_entity'] },
];
export const TERMS = { turnover: 'turnover', net_worth: 'net worth', capacity: 'bid capacity', jv_note: 'JV' };
export const STAMP = { eligible: 'eligible', gap: 'gap', not_eligible: 'blocked' };
export const VERDICT_WORDS = { eligible: 'eligible', gap: 'close, with gaps to fix', not_eligible: 'blocked' };
export const MARK = { pass: 'Pass', gap: 'Gap', fail: 'Blocked' };

/** One plain sentence for the hero. @param {{verdict:string,checks:{status:string}[]}} r */
export function verdictSentence(r) {
  const gaps = r.checks.filter((c) => c.status === 'gap').length; const fails = r.checks.filter((c) => c.status === 'fail').length;
  if (r.verdict === 'eligible') return 'You meet every rule we can check. You can bid.';
  if (r.verdict === 'gap') return `You are close. ${gaps} thing${gaps === 1 ? '' : 's'} to fix before you can bid.`;
  return `You cannot bid as things stand: ${fails} rule${fails === 1 ? ' is' : 's are'} a hard block.`;
}

/**
 * Turns What-If controls into a profile patch. Controls:
 * {turnover:number, years:number, similar:number, certs:string[], jv:boolean, local:boolean}
 * JV lifts money and experience to the tender's bar. Extra projects are placeholders sized to the bar.
 * @returns {object} Partial<CompanyProfile>
 */
export function buildChanges(company = {}, tender, ctl, year) {
  const e = tender.eligibility;
  const pastProjects = company?.pastProjects || [];
  const localEntities = company?.localEntityIn || [];
  const have = pastProjects.filter((p) => p.valueUSD >= e.similarProjects.minValueUSD && p.year >= year - e.similarProjects.withinYears).length;
  const extra = Math.max(0, ctl.similar - have) + (ctl.jv ? Math.max(0, e.similarProjects.count - ctl.similar) : 0);
  const projects = [...pastProjects, ...Array.from({ length: extra }, (_, i) => ({ title: `What-if project ${i + 1}`, valueUSD: e.similarProjects.minValueUSD, sector: tender.sector, country: tender.country, year, buyerType: 'government' }))];
  const t = ctl.jv ? Math.max(ctl.turnover, e.minAvgTurnoverUSD) : ctl.turnover;
  return { turnoverUSD: { y1: t, y2: t, y3: t }, yearsInBusiness: ctl.years, pastProjects: projects, certifications: ctl.certs || [], localEntityIn: ctl.local ? [...new Set([...localEntities, tender.country])] : localEntities, ...(ctl.jv ? { netWorthUSD: Math.max(company?.netWorthUSD || 0, e.minNetWorthUSD), bidCapacityUSD: Math.max(company?.bidCapacityUSD || 0, tender.valueUSD) } : {}) };
}
/** The part of a What-If patch that is safe to save (no placeholders, no JV). */
export const savablePatch = (patch, ctl, company = {}) => ({ turnoverUSD: ctl.jv ? company?.turnoverUSD : patch.turnoverUSD, yearsInBusiness: patch.yearsInBusiness, certifications: patch.certifications, localEntityIn: patch.localEntityIn });

/** Totals for the Gap Closer: cost adds up, days run in parallel (longest wins). Needs 2 spare days before the deadline. */
export function gapTotals(gaps = [], daysToDeadline) {
  const safeGaps = gaps || [];
  const picks = safeGaps.map((g) => g?.options?.[g?.recommended]).filter((o) => o && o.type !== 'not_fixable');
  const costUSD = picks.reduce((s, o) => s + (o?.costUSD || 0), 0); const days = picks.reduce((m, o) => Math.max(m, o?.days || 0), 0);
  return { costUSD, days, feasible: days <= Math.max(0, daysToDeadline - 2) };
}
