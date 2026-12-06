// Tests for E2 checkEligibility, toFacts and the match score (E1).
import { describe, it, expect } from 'vitest';
import { checkEligibility, matchTenders, toFacts } from '@engine';
import { WEIGHTS } from '../match.js';
import { validateEngine } from '../validate.js';
import { tenders, TODAY, T, tweak, co, company, deepFreeze } from './helpers.js';

const st = (r, id) => r.checks.find((c) => c.id === id).status;
const flat = (v) => ({ y1: v, y2: v, y3: v });
// A tender with every requirement switched off, so each test turns on exactly one rule.
const open = () => tweak(T('TND-IN-0001'), { valueUSD: 1e5 }, { minAvgTurnoverUSD: 0, minYearsInBusiness: 0, similarProjects: { count: 0, minValueUSD: 0, withinYears: 5 }, requiredCertifications: [], allowedCountries: null, requiresLocalEntity: false, jvAllowed: false, minNetWorthUSD: 0 });

describe('toFacts', () => {
  it('flattens a tender into the C5b facts', () => {
    const f = toFacts(T('TND-IN-0001'), TODAY);
    expect(f).toMatchObject({ country: 'IN', sector: 'it_software', category: 'services', method: 'qcbs', fundingSource: 'national', buyerType: 'government', valueUSD: 2.4e6, msmePreference: true, jvAllowed: true, requiresLocalEntity: false, daysToDeadline: 21, contractMonths: 24, emdUSD: 48000 });
    expect(f.localContentPct).toBeNull();
  });
});

describe('checkEligibility rules', () => {
  it('turnover: exactly 70% is a gap, just under is a fail when JV is not allowed', () => {
    const t = tweak(open(), {}, { minAvgTurnoverUSD: 3e6 });
    expect(st(checkEligibility(co({ turnoverUSD: flat(2.1e6) }), t, { today: TODAY }), 'turnover')).toBe('gap');
    expect(st(checkEligibility(co({ turnoverUSD: flat(2.09e6) }), t, { today: TODAY }), 'turnover')).toBe('fail');
    expect(st(checkEligibility(co({ turnoverUSD: flat(3e6) }), t, { today: TODAY }), 'turnover')).toBe('pass');
  });
  it('turnover: far below the bar becomes a gap when a JV is allowed', () => {
    const t = tweak(open(), {}, { minAvgTurnoverUSD: 3e6, jvAllowed: true });
    expect(st(checkEligibility(co({ turnoverUSD: flat(1e6) }), t, { today: TODAY }), 'turnover')).toBe('gap');
  });
  it('years: pass, gap at exactly 70%, fail below', () => {
    const t = tweak(open(), {}, { minYearsInBusiness: 10 });
    expect(st(checkEligibility(co({ yearsInBusiness: 10 }), t, { today: TODAY }), 'years')).toBe('pass');
    expect(st(checkEligibility(co({ yearsInBusiness: 7 }), t, { today: TODAY }), 'years')).toBe('gap');
    expect(st(checkEligibility(co({ yearsInBusiness: 6 }), t, { today: TODAY }), 'years')).toBe('fail');
  });
  it('similar projects: counts same-sector, big-enough, recent projects only', () => {
    const t = tweak(open(), {}, { similarProjects: { count: 3, minValueUSD: 8e5, withinYears: 5 } });
    expect(st(checkEligibility(company, t, { today: TODAY }), 'similar_projects')).toBe('gap'); // has 2, needs 3
    const none = co({ pastProjects: [] });
    expect(st(checkEligibility(none, t, { today: TODAY }), 'similar_projects')).toBe('fail');
    expect(st(checkEligibility(none, tweak(t, {}, { jvAllowed: true }), { today: TODAY }), 'similar_projects')).toBe('gap');
    const t2 = tweak(open(), {}, { similarProjects: { count: 2, minValueUSD: 8e5, withinYears: 5 } });
    expect(st(checkEligibility(company, t2, { today: TODAY }), 'similar_projects')).toBe('pass');
    const t3 = tweak(open(), {}, { similarProjects: { count: 2, minValueUSD: 8e5, withinYears: 1 } }); // 2024 and 2023 are too old
    expect(st(checkEligibility(company, t3, { today: TODAY }), 'similar_projects')).not.toBe('pass');
  });
  it('certifications: missing ones are a fixable gap with cost and days in the reason', () => {
    const r = checkEligibility(company, tweak(open(), {}, { requiredCertifications: ['iso9001', 'iso27001'] }), { today: TODAY });
    const c = r.checks.find((x) => x.id === 'certifications');
    expect(c.status).toBe('gap');
    expect(c.fixable).toBe(true);
    expect(c.why).toContain('$6K');
    expect(c.why).toContain('90 days');
  });
  it('country: excluded country fails unless a local entity exists there', () => {
    const t = tweak(open(), {}, { allowedCountries: ['AE'] });
    expect(st(checkEligibility(company, t, { today: TODAY }), 'country')).toBe('fail');
    expect(st(checkEligibility(co({ localEntityIn: ['IN', 'AE'] }), t, { today: TODAY }), 'country')).toBe('pass');
  });
  it('local entity: gap with JV, fail without', () => {
    const t = tweak(open(), { country: 'SG' }, { requiresLocalEntity: true });
    expect(st(checkEligibility(company, t, { today: TODAY }), 'local_entity')).toBe('fail');
    expect(st(checkEligibility(company, tweak(t, {}, { jvAllowed: true }), { today: TODAY }), 'local_entity')).toBe('gap');
  });
  it('capacity: 1.0x pass, 0.6x gap, below fail', () => {
    const c = co({ bidCapacityUSD: 1e6 });
    expect(st(checkEligibility(c, tweak(open(), { valueUSD: 1e6 }), { today: TODAY }), 'capacity')).toBe('pass');
    expect(st(checkEligibility(c, tweak(open(), { valueUSD: 1e6 / 0.6 }), { today: TODAY }), 'capacity')).toBe('gap');
    expect(st(checkEligibility(c, tweak(open(), { valueUSD: 2e6 }), { today: TODAY }), 'capacity')).toBe('fail');
  });
  it('net worth: pass / gap at 70% / fail', () => {
    const t = tweak(open(), {}, { minNetWorthUSD: 1e6 });
    expect(st(checkEligibility(co({ netWorthUSD: 1e6 }), t, { today: TODAY }), 'net_worth')).toBe('pass');
    expect(st(checkEligibility(co({ netWorthUSD: 7e5 }), t, { today: TODAY }), 'net_worth')).toBe('gap');
    expect(st(checkEligibility(co({ netWorthUSD: 1e5 }), t, { today: TODAY }), 'net_worth')).toBe('fail');
  });
  it('jv_note is always an informational pass', () => {
    expect(st(checkEligibility(company, open(), { today: TODAY }), 'jv_note')).toBe('pass');
  });
  it('verdict and score follow the formula, and every check explains itself', () => {
    const r = checkEligibility(company, T('TND-IN-0001'), { today: TODAY });
    expect(r.checks.map((c) => c.id)).toEqual(['turnover', 'years', 'similar_projects', 'certifications', 'country', 'local_entity', 'net_worth', 'capacity', 'jv_note']);
    expect(r.verdict).toBe('gap');
    expect(r.score).toBeCloseTo((100 * (8 + 0.5)) / 9, 1); // 8 passes + 1 gap out of 9 checks = 94.4
    for (const c of r.checks) { expect(c.why.length).toBeGreaterThan(10); expect(c.required).toBeTruthy(); expect(c.actual).toBeTruthy(); }
    expect(checkEligibility(company, T('TND-AE-0006'), { today: TODAY }).verdict).toBe('not_eligible');
    expect(checkEligibility(company, open(), { today: TODAY }).verdict).toBe('eligible');
  });
  it('tenderOverride is used instead of the tender, and inputs are not changed', () => {
    const t = deepFreeze(structuredClone(T('TND-IN-0001')));
    const over = tweak(T('TND-IN-0001'), {}, { allowedCountries: ['SG'] });
    expect(checkEligibility(company, t, { today: TODAY, tenderOverride: over }).verdict).toBe('not_eligible');
    expect(checkEligibility(company, t, { today: TODAY }).verdict).toBe('gap');
  });
});

describe('matchTenders', () => {
  const opts = { today: TODAY };
  it('weights add up to 1', () => expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12));
  it('is sorted by score, then by id, and is repeatable', () => {
    const r = matchTenders(company, tenders, opts);
    for (let i = 1; i < r.length; i++) expect(r[i - 1].score).toBeGreaterThanOrEqual(r[i].score);
    expect(r).toHaveLength(tenders.length);
    expect(matchTenders(company, tenders, opts)).toEqual(r);
    const same = matchTenders(company, [T('TND-IN-0002'), T('TND-IN-0002')].map((t, i) => ({ ...t, id: i ? 'TND-IN-0002b' : 'TND-IN-0002' })), opts);
    expect(same[0].score).toBe(same[1].score);
    expect(same[0].tenderId < same[1].tenderId).toBe(true);
  });
  it('every factor has weight, raw 0..1, points and a plain reason; score = sum of points', () => {
    for (const m of matchTenders(company, tenders, opts)) {
      expect(m.breakdown.map((b) => b.factor)).toEqual(['sector', 'text', 'size', 'geography', 'deadline', 'eligibility']);
      for (const b of m.breakdown) { expect(b.raw).toBeGreaterThanOrEqual(0); expect(b.raw).toBeLessThanOrEqual(1); expect(b.why.length).toBeGreaterThan(5); }
      expect(m.score).toBeCloseTo(m.breakdown.reduce((s, b) => s + b.points, 0), 1);
      expect(m.score).toBeGreaterThanOrEqual(0); expect(m.score).toBeLessThanOrEqual(100);
    }
  });
  it('size reason uses real numbers; closed tenders score 0 on deadline', () => {
    const r = matchTenders(company, tenders, opts);
    const a = r.find((x) => x.tenderId === 'TND-IN-0001').breakdown;
    expect(a.find((b) => b.factor === 'size').why).toContain('$3.0M');
    expect(a.find((b) => b.factor === 'size').why).toContain('$2.4M');
    expect(r.find((x) => x.tenderId === 'TND-IN-0008').breakdown.find((b) => b.factor === 'deadline').raw).toBe(0);
  });
  it('too-big contracts get a low size score (capped at 0.1)', () => {
    const b = matchTenders(company, tenders, opts).find((x) => x.tenderId === 'TND-IN-0002').breakdown.find((x) => x.factor === 'size');
    expect(b.raw).toBeLessThanOrEqual(0.1);
  });
  it('a search query changes the text factor and finds the right tender', () => {
    const r = matchTenders(company, tenders, { ...opts, query: 'bridge' });
    const bridge = r.find((x) => x.tenderId === 'TND-IN-0002').breakdown.find((b) => b.factor === 'text');
    expect(bridge.raw).toBe(1);
    expect(r.find((x) => x.tenderId === 'TND-IN-0001').breakdown.find((b) => b.factor === 'text').raw).toBe(0);
  });
  it('filters: countries, sectors, categories, value range and closingSoon', () => {
    const ids = (f) => matchTenders(company, tenders, { ...opts, filters: f }).map((m) => m.tenderId);
    expect(ids({ countries: ['SG'] })).toEqual(['TND-SG-0004']);
    expect(ids({ sectors: ['water_sanitation'] })).toEqual(['TND-KE-0005']);
    expect(ids({ categories: ['goods'] })).toEqual(['TND-AE-0006']);
    expect(ids({ minValueUSD: 5e6 }).sort()).toEqual(['TND-IN-0002', 'TND-KE-0005']);
    expect(ids({ maxValueUSD: 7e5 }).sort()).toEqual(['TND-IN-0003']);
    expect(ids({ closingSoon: true }).sort()).toEqual(['TND-IN-0003']); // only 6 days left; 0008 is closed
  });
  it('geography is 0 when the country is not allowed', () => {
    const g = matchTenders(company, tenders, opts).find((x) => x.tenderId === 'TND-AE-0006').breakdown.find((b) => b.factor === 'geography');
    expect(g.raw).toBe(0);
  });
});

describe('engine self-check', () => {
  it('validateEngine reports no problems', () => expect(validateEngine()).toEqual({ ok: true, problems: [] }));
});
