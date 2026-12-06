// Purpose: tests for What-If change builder, gap totals and verdict sentence.
import { describe, it, expect } from 'vitest';
import { buildChanges, gapTotals, verdictSentence, savablePatch } from './groups.js';

const tender = { sector: 's', country: 'IN', valueUSD: 5e6, eligibility: { minAvgTurnoverUSD: 4e6, similarProjects: { count: 3, minValueUSD: 1e6, withinYears: 5 }, minNetWorthUSD: 2e6 } };
const co = { pastProjects: [{ valueUSD: 2e6, year: 2025 }], localEntityIn: ['IN'], netWorthUSD: 1e6, bidCapacityUSD: 1e6 };
const ctl = { turnover: 3e6, years: 9, similar: 1, certs: ['a'], jv: false, local: false };
describe('buildChanges', () => {
  it('adds only the missing similar projects', () => expect(buildChanges(co, tender, { ...ctl, similar: 3 }, 2026).pastProjects).toHaveLength(3));
  it('JV lifts money and experience to the bar', () => { const c = buildChanges(co, tender, { ...ctl, jv: true }, 2026); expect(c.turnoverUSD.y1).toBe(4e6); expect(c.netWorthUSD).toBe(2e6); expect(c.bidCapacityUSD).toBe(5e6); expect(c.pastProjects).toHaveLength(3); });
  it('local entity adds the tender country once', () => expect(buildChanges(co, { ...tender, country: 'SG' }, { ...ctl, local: true }, 2026).localEntityIn).toEqual(['IN', 'SG']));
  it('savable patch drops JV lift', () => { const p = buildChanges(co, tender, { ...ctl, jv: true }, 2026); expect(savablePatch(p, { ...ctl, jv: true }, { turnoverUSD: { y1: 1, y2: 1, y3: 1 } }).turnoverUSD.y1).toBe(1); });
});
describe('gapTotals', () => {
  const gaps = [{ options: [{ type: 'get_certification', costUSD: 100, days: 20 }], recommended: 0 }, { options: [{ type: 'partner_jv', costUSD: 50, days: 5 }], recommended: 0 }, { options: [{ type: 'not_fixable', costUSD: 0, days: 0 }], recommended: 0 }];
  it('sums cost and takes longest days', () => expect(gapTotals(gaps, 30)).toEqual({ costUSD: 150, days: 20, feasible: true }));
  it('not feasible when the deadline is too close', () => expect(gapTotals(gaps, 21).feasible).toBe(false));
});
describe('verdictSentence', () => { it('counts gaps', () => expect(verdictSentence({ verdict: 'gap', checks: [{ status: 'gap' }, { status: 'gap' }] })).toContain('2 things')); });
