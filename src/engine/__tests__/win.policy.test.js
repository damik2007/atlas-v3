// Tests for E5 win probability, E6 price guide, E7 policy engine.
import { describe, it, expect } from 'vitest';
import { estimateWinProbability, priceGuide, applyPolicy, analyzePolicyImpact } from '@engine';
import { wilson, percentile } from '../win.js';
// ASSEMBLER FIX: remove unused 'tweak' import
import { tenders, awards, clauses, policyEvents, TODAY, T, company, co, mkAward, deepFreeze } from './helpers.js';

const rows = (n, over = {}, from = 0) => Array.from({ length: n }, (_, i) => mkAward(from + i, over));

describe('estimateWinProbability', () => {
  const t = T('TND-IN-0001'); // buyer City Municipal Corporation, services, IN
  it('stays between 1% and 85%, and low <= probability <= high, for every tender and company', () => {
    for (const comp of [company, co({ isMSME: true }), co({ country: 'US', localEntityIn: [] })]) for (const x of tenders) {
      const r = estimateWinProbability(x, awards, comp, { today: TODAY });
      expect(r.probability).toBeGreaterThanOrEqual(0.01); expect(r.probability).toBeLessThanOrEqual(0.85);
      expect(r.low).toBeLessThanOrEqual(r.probability); expect(r.high).toBeGreaterThanOrEqual(r.probability);
      expect(r.low).toBeGreaterThanOrEqual(0.01); expect(r.high).toBeLessThanOrEqual(0.85);
      expect(Number.isNaN(r.probability)).toBe(false);
      expect(r.factors.length).toBeGreaterThanOrEqual(5);
    }
  });
  it('uses the most specific level that has at least 12 awards', () => {
    expect(estimateWinProbability(t, rows(12), company, { today: TODAY }).level).toBe('segment');
    const a = [...rows(11), ...rows(5, { buyerName: 'Other buyer' }, 100)];
    expect(estimateWinProbability(t, a, company, { today: TODAY }).level).toBe('country_category');
    const b = [...rows(11), ...rows(5, { buyerName: 'Other buyer', country: 'SG' }, 100)];
    expect(estimateWinProbability(t, b, company, { today: TODAY }).level).toBe('category');
    const c = [...rows(5), ...rows(20, { category: 'works' }, 100)];
    const r = estimateWinProbability(t, c, company, { today: TODAY });
    expect(r.level).toBe('global');
    expect(r.n).toBe(25);
  });
  it('a company that is not eligible sits at the 1% floor', () => {
    const r = estimateWinProbability(T('TND-AE-0006'), awards, company, { today: TODAY });
    expect(r.probability).toBe(0.01);
  });
  it('is capped at 85% even when history and fit are perfect', () => {
    const solo = rows(12, { bidders: 1, bidderMix: { large: 0, mid: 1, msme: 0, foreign: 0 }, singleBidder: true });
    const strong = co({ certifications: ['iso9001', 'iso27001'] });
    expect(estimateWinProbability(t, solo, strong, { today: TODAY }).probability).toBe(0.85);
  });
  it('an MSME bidder is treated as the msme class in the explanation', () => {
    expect(estimateWinProbability(t, awards, co({ isMSME: true }), { today: TODAY }).factors.some((f) => f.effect.includes('"msme"'))).toBe(true);
  });
  it('more history narrows the interval', () => {
    const small = estimateWinProbability(t, rows(12), company, { today: TODAY });
    const big = estimateWinProbability(t, rows(400), company, { today: TODAY });
    expect(big.high - big.low).toBeLessThanOrEqual(small.high - small.low);
  });
  it('Wilson interval matches a known value: p=0.5, n=100 gives about 0.404 to 0.596', () => {
    const [lo, hi] = wilson(0.5, 100);
    expect(lo).toBeCloseTo(0.4038, 3); expect(hi).toBeCloseTo(0.5962, 3);
  });
});

describe('priceGuide', () => {
  /*
   Discounts 1..20 (n=20). Trim 5% each end: floor(0.05*20)=1 -> keep 2..19 (18 values).
   Percentile position = (18-1)*p.  p25: 4.25 -> 6 + 0.25*(7-6) = 6.25.  p50: 8.5 -> 10 + 0.5*(11-10) = 10.5.  p75: 12.75 -> 14 + 0.75*(15-14) = 14.75.
   Tender value $2.4M: low = 2.4M x (1-0.1475) = 2,046,000; mid = 2.4M x (1-0.105) = 2,148,000; high = 2.4M x (1-0.0625) = 2,250,000.
  */
  const a = rows(20, {}, 1); // winningDiscountPct = 1..20
  it('gives the hand-computed percentiles and bid amounts', () => {
    const r = priceGuide(T('TND-IN-0001'), a);
    expect(r.n).toBe(20); expect(r.level).toBe('segment');
    expect([r.p25, r.p50, r.p75]).toEqual([6.25, 10.5, 14.75]);
    expect(r.suggested).toEqual({ low: 2046000, mid: 2148000, high: 2250000 });
    expect(r.note).toContain('20 past awards');
    expect(r.note).toContain('Price is only part'); // TND-IN-0001 is QCBS
  });
  it('percentile helper interpolates', () => expect(percentile([1, 2, 3, 4], 0.5)).toBe(2.5));
  it('falls back to global with a low-confidence note when there is little history, and never returns NaN', () => {
    const few = priceGuide(T('TND-IN-0003'), rows(3, { buyerName: 'x' }));
    expect(few.level).toBe('global'); expect(few.note).toContain('low');
    const none = priceGuide(T('TND-IN-0003'), []);
    for (const v of [none.n, none.p25, none.p50, none.p75, none.suggested.low, none.suggested.mid, none.suggested.high]) expect(Number.isFinite(v)).toBe(true);
    expect(none.note).toContain('low');
  });
  it('the aggressive bid is lower than the typical one, which is lower than the safe one', () => {
    const r = priceGuide(T('TND-IN-0001'), awards);
    expect(r.suggested.low).toBeLessThanOrEqual(r.suggested.mid); expect(r.suggested.mid).toBeLessThanOrEqual(r.suggested.high);
  });
});

describe('applyPolicy', () => {
  const t = T('TND-IN-0001');
  const ev = (id, effects, over = {}) => ({ id, country: 'IN', status: 'active', effectiveInDays: -1, effects, ...over });
  it('set, add and multiply patch the dotted path and record before/after', () => {
    const events = [
      ev('E1', [{ scope: {}, path: 'eligibility.minAvgTurnoverUSD', op: 'multiply', value: 0.5 }]),
      ev('E2', [{ scope: {}, path: 'emdUSD', op: 'add', value: 1000 }], { effectiveInDays: -2 }),
      ev('E3', [{ scope: {}, path: 'eligibility.jvAllowed', op: 'set', value: false }], { effectiveInDays: -3 }),
      ev('E4', [{ scope: {}, path: 'eligibility.requiredCertifications', op: 'add', value: ['cmmi3', 'iso9001'] }], { effectiveInDays: -4 }),
    ];
    const r = applyPolicy(t, events, { today: TODAY });
    expect(r.tender.eligibility.minAvgTurnoverUSD).toBe(9e5);
    expect(r.tender.emdUSD).toBe(49000);
    expect(r.tender.eligibility.jvAllowed).toBe(false);
    expect(r.tender.eligibility.requiredCertifications).toEqual(['iso9001', 'iso27001', 'cmmi3']);
    expect(r.applied.map((x) => x.eventId)).toEqual(['E4', 'E3', 'E2', 'E1']); // sorted by effectiveInDays, then id
    expect(r.applied.find((x) => x.eventId === 'E1')).toEqual({ eventId: 'E1', path: 'eligibility.minAvgTurnoverUSD', before: 1.8e6, after: 9e5 });
  });
  it('never changes its inputs (frozen) and returns a separate copy', () => {
    const frozen = deepFreeze(structuredClone(t));
    const events = deepFreeze(structuredClone(policyEvents));
    const r = applyPolicy(frozen, events, { today: TODAY });
    expect(r.tender).not.toBe(frozen);
    expect(frozen.eligibility.minAvgTurnoverUSD).toBe(1.8e6);
    expect(r.tender.eligibility.minAvgTurnoverUSD).toBeCloseTo(1.44e6, 2);
  });
  it('is idempotent: applying again to its own output changes nothing', () => {
    const once = applyPolicy(t, policyEvents, { today: TODAY });
    const twice = applyPolicy(once.tender, policyEvents, { today: TODAY });
    expect(twice.applied).toEqual([]);
    expect(twice.tender).toEqual(once.tender);
    expect(applyPolicy(t, policyEvents, { today: TODAY })).toEqual(once);
  });
  it('respects scope, ignores proposed events unless asked, and never uses repealed ones', () => {
    expect(applyPolicy(T('TND-KE-0005'), policyEvents, { today: TODAY }).applied.map((a) => a.eventId)).toEqual(['POL-KE-0005']);
    expect(applyPolicy(t, policyEvents, { today: TODAY }).tender.eligibility.requiredCertifications).toEqual(['iso9001', 'iso27001']);
    expect(applyPolicy(t, policyEvents, { today: TODAY, includeProposed: true }).tender.eligibility.requiredCertifications).toContain('cmmi3');
    expect(applyPolicy(t, [{ ...policyEvents[0], status: 'repealed' }], { today: TODAY }).applied).toEqual([]);
  });
  it('skips effects whose path does not exist or whose op does not fit the value', () => {
    const r = applyPolicy(t, [ev('E9', [{ scope: {}, path: 'nope.deeper', op: 'set', value: 1 }, { scope: {}, path: 'title', op: 'multiply', value: 2 }])]);
    expect(r.applied).toEqual([]);
  });
});

describe('analyzePolicyImpact', () => {
  const run = (events, c = company, includeProposed = false) => analyzePolicyImpact({ tenders, company: c, policyEvents: events, clauses, today: TODAY, includeProposed });
  const ev = (over) => ({ id: 'X1', country: 'IN', status: 'active', effectiveInDays: -1, publishedDaysAgo: 5, affectedClauseIds: [], effects: [], ...over });
  it('worse when a score drops by 5 or more (94.4 -> 88.9)', () => {
    const r = run([ev({ effects: [{ scope: { country: 'IN', sector: 'it_software' }, path: 'eligibility.minAvgTurnoverUSD', op: 'multiply', value: 2 }] })]);
    const x = r.byTender['TND-IN-0001'];
    expect(x).toMatchObject({ affected: true, change: 'worse', before: 'gap', after: 'gap', eventIds: ['X1'] });
    expect(x.afterScore).toBeLessThan(x.beforeScore - 5 + 0.01);
    expect(x.diff).toEqual([{ path: 'eligibility.minAvgTurnoverUSD', before: 1.8e6, after: 3.6e6 }]);
    expect(r.summary.worse).toBeGreaterThanOrEqual(1);
  });
  it('better: JV-gap becomes a pass after the bar is relaxed', () => {
    const weak = co({ turnoverUSD: { y1: 1e6, y2: 1e6, y3: 1e6 } });
    const r = run([ev({ effects: [{ scope: { sector: 'it_software', country: 'IN' }, path: 'eligibility.minAvgTurnoverUSD', op: 'multiply', value: 0.4 }] })], weak);
    expect(r.byTender['TND-IN-0001']).toMatchObject({ change: 'better', affected: true });
    expect(r.summary.better).toBeGreaterThanOrEqual(1);
  });
  it('newlyBlocked lists tenders that become not_eligible', () => {
    const r = run([ev({ effects: [{ scope: { country: 'IN', sector: 'it_software' }, path: 'eligibility.allowedCountries', op: 'set', value: ['SG'] }] })]);
    expect(r.summary.newlyBlocked).toEqual(expect.arrayContaining(['TND-IN-0001', 'TND-IN-0003']));
    expect(r.byTender['TND-IN-0001']).toMatchObject({ before: 'gap', after: 'not_eligible', change: 'worse' });
  });
  it('unaffected tenders report affected:false and change same', () => {
    const r = run(policyEvents);
    expect(r.byTender['TND-DE-0007']).toMatchObject({ affected: false, change: 'same', eventIds: [], diff: [] });
  });
  it('counts events per country and detects stale clause summaries', () => {
    const r = run(policyEvents);
    expect(r.byCountry.IN).toEqual({ activeCount: 2, proposedCount: 1, eventIds: ['POL-IN-0001', 'POL-IN-0002', 'POL-IN-0003'] });
    expect(r.byCountry.SG.activeCount).toBe(1);
    expect(r.staleClauses).toContainEqual({ clauseId: 'CL-IN-EMD-01', eventId: 'POL-IN-0002' }); // reviewed 90 days ago, event published 40 days ago
    expect(r.staleClauses.some((s) => s.clauseId === 'CL-IN-MSME-01')).toBe(false); // reviewed 30 days ago, event published 60 days ago
  });
  it('previewing proposed events changes the answer only when asked', () => {
    const off = run(policyEvents, company, false).byTender['TND-IN-0003'];
    const on = run(policyEvents, company, true).byTender['TND-IN-0003'];
    expect(on.eventIds).toContain('POL-IN-0003');
    expect(off.eventIds).not.toContain('POL-IN-0003');
  });
  it('runs fast: 300 tenders x 40 events in under 150 ms (measured about 20 ms)', () => {
    const many = Array.from({ length: 300 }, (_, i) => ({ ...structuredClone(tenders[i % tenders.length]), id: `TND-X-${String(i).padStart(4, '0')}` }));
    const evs = Array.from({ length: 40 }, (_, i) => ev({ id: `POL-X-${String(i).padStart(2, '0')}`, country: ['IN', 'SG', 'KE', 'DE'][i % 4], effectiveInDays: -i, effects: [{ scope: { country: ['IN', 'SG', 'KE', 'DE'][i % 4] }, path: 'emdUSD', op: 'multiply', value: 1.01 }] }));
    analyzePolicyImpact({ tenders: many, company, policyEvents: evs, clauses, today: TODAY }); // warm up
    const t0 = performance.now();
    const r = analyzePolicyImpact({ tenders: many, company, policyEvents: evs, clauses, today: TODAY });
    const ms = performance.now() - t0;
    expect(Object.keys(r.byTender)).toHaveLength(300);
    expect(ms).toBeLessThan(150);
  });
});
