// Tests for E8 whatIf, E9 closeGaps, E10 redFlags, E11 similarTenders/explainScore, and engine purity.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { whatIf, closeGaps, redFlags, similarTenders, explainScore, matchTenders, checkEligibility, buildRoadmap, estimateWinProbability, priceGuide, explainLaws, analyzePolicyImpact } from '@engine';
import { similarity } from '../similar.js';
import { tenders, awards, clauses, policyEvents, TODAY, T, company, co, tweak, mkAward, deepFreeze } from './helpers.js';

const ids = (flags) => flags.map((f) => f.id);
const sev = (flags, id) => flags.find((f) => f.id === id)?.severity;

describe('whatIf', () => {
  const t = T('TND-IN-0001');
  it('adding the missing certificate passes that check, lifts the score and never lowers the chance', () => {
    const r = whatIf(company, t, { certifications: ['iso9001', 'iso27001'] }, { today: TODAY, awards });
    expect(r.before.eligibility.verdict).toBe('gap');
    expect(r.after.eligibility.verdict).toBe('eligible');
    expect(r.delta.newlyPassed).toEqual(['certifications']);
    expect(r.delta.newlyFailed).toEqual([]);
    expect(r.delta.score).toBeCloseTo(100 - 94.4, 1);
    expect(r.delta.probability).toBeGreaterThanOrEqual(0);
  });
  it('merges nested changes one level deep and lists checks that stop passing', () => {
    const r = whatIf(company, t, { turnoverUSD: { y1: 1e5 }, yearsInBusiness: 1 }, { today: TODAY, awards });
    expect(r.delta.newlyFailed).toEqual(expect.arrayContaining(['turnover', 'years']));
    expect(r.delta.score).toBeLessThan(0);
  });
  it('does not change the company it was given', () => {
    const frozen = deepFreeze(structuredClone(company));
    expect(() => whatIf(frozen, t, { certifications: [] }, { today: TODAY, awards })).not.toThrow();
  });
});

describe('closeGaps', () => {
  it('offers a certificate and a partner for a missing certificate, and picks the partner when the certificate cannot finish in time', () => {
    const g = closeGaps(company, T('TND-IN-0001'), { today: TODAY }).find((x) => x.checkId === 'certifications');
    expect(g.options.map((o) => o.type)).toEqual(['get_certification', 'partner_jv']);
    expect(g.options[0]).toMatchObject({ costUSD: 6000, days: 90 }); // ISO 27001 from the catalog
    expect(g.options[1]).toMatchObject({ costUSD: 72000, days: 14 }); // 3% of $2.4M, 14 days
    expect(g.options[g.recommended].type).toBe('partner_jv'); // 90 days > 21 days left
  });
  it('without a JV the certificate is the only option', () => {
    const g = closeGaps(company, tweak(T('TND-IN-0001'), {}, { jvAllowed: false }), { today: TODAY }).find((x) => x.checkId === 'certifications');
    expect(g.options.map((o) => o.type)).toEqual(['get_certification']);
    expect(g.recommended).toBe(0);
  });
  it('minimises cost/value x 100 + 0.5 x days, and skips options that miss the deadline', () => {
    // capacity gap on a $1.5M job with $1M capacity (0.67x): JV = 3 + 7 = 10; bank letter = 0.5 + 5 = 5.5 -> bank letter wins
    const t = tweak(T('TND-IN-0003'), { valueUSD: 1.5e6, deadlineInDays: 12 }, { requiredCertifications: [] });
    const g = closeGaps(co({ bidCapacityUSD: 1e6, certifications: ['iso27001'] }), t, { today: TODAY }).find((x) => x.checkId === 'capacity');
    expect(g.options.map((o) => o.type)).toEqual(['partner_jv', 'prepare_document']);
    expect(g.options[g.recommended].type).toBe('prepare_document');
    const tight = closeGaps(co({ bidCapacityUSD: 1e6 }), tweak(t, { deadlineInDays: 11 }), { today: TODAY }).find((x) => x.checkId === 'capacity');
    expect(tight.options[tight.recommended].days).toBeLessThanOrEqual(11);
  });
  it('a hard fail is not fixable; passes are not listed', () => {
    const r = closeGaps(company, T('TND-AE-0006'), { today: TODAY });
    expect(r.find((x) => x.checkId === 'country').options).toEqual([expect.objectContaining({ type: 'not_fixable' })]);
    expect(r.some((x) => x.checkId === 'jv_note')).toBe(false);
  });
  it('mentions a recent relaxation when seeking relief on a turnover gap', () => {
    const t = tweak(T('TND-IN-0001'), {}, { minAvgTurnoverUSD: 3e6 });
    const g = closeGaps(company, t, { today: TODAY, policyEvents: [{ ...policyEvents[0], kind: 'relaxation' }] }).find((x) => x.checkId === 'turnover');
    expect(g.options.find((o) => o.type === 'seek_relaxation').note).toContain('policy');
  });
});

describe('redFlags (one test per rule)', () => {
  const base = () => tweak(T('TND-IN-0001'), { penaltyPctPerWeek: 0.2, paymentDays: 30, performanceSecurityPct: 5, deadlineInDays: 30 }, { allowedCountries: null, similarProjects: { count: 1, minValueUSD: 1e5, withinYears: 5 } });
  const run = (t, extra = {}) => redFlags(t, extra.awards ?? [], { today: TODAY, ...extra });
  it('a clean tender has no flags', () => expect(run(base())).toEqual([]));
  it('deadline: closed or < 3 days high, 3 to 6 medium, 7+ none', () => {
    expect(sev(run(tweak(base(), { deadlineInDays: -1 })), 'deadline_short')).toBe('high');
    expect(sev(run(tweak(base(), { deadlineInDays: 2 })), 'deadline_short')).toBe('high');
    expect(sev(run(tweak(base(), { deadlineInDays: 6 })), 'deadline_short')).toBe('medium');
    expect(ids(run(tweak(base(), { deadlineInDays: 7 })))).not.toContain('deadline_short');
  });
  it('value vs capacity: 3x medium, 5x high (needs the company)', () => {
    expect(sev(run(tweak(base(), { valueUSD: 9e6 }), { company }), 'value_vs_capacity')).toBe('medium');
    expect(sev(run(tweak(base(), { valueUSD: 15e6 }), { company }), 'value_vs_capacity')).toBe('high');
    expect(ids(run(tweak(base(), { valueUSD: 9e6 })))).not.toContain('value_vs_capacity');
  });
  it('penalty: 1% medium, 2% high', () => {
    expect(sev(run(tweak(base(), { penaltyPctPerWeek: 1 })), 'penalty_high')).toBe('medium');
    expect(sev(run(tweak(base(), { penaltyPctPerWeek: 2 })), 'penalty_high')).toBe('high');
    expect(ids(run(tweak(base(), { penaltyPctPerWeek: 0.99 })))).not.toContain('penalty_high');
  });
  it('payment: over 90 days medium, over 150 high, exactly 90 none', () => {
    expect(sev(run(tweak(base(), { paymentDays: 91 })), 'payment_slow')).toBe('medium');
    expect(sev(run(tweak(base(), { paymentDays: 151 })), 'payment_slow')).toBe('high');
    expect(ids(run(tweak(base(), { paymentDays: 90 })))).not.toContain('payment_slow');
  });
  it('performance security: over 10% medium, over 15% high', () => {
    expect(sev(run(tweak(base(), { performanceSecurityPct: 11 })), 'security_high')).toBe('medium');
    expect(sev(run(tweak(base(), { performanceSecurityPct: 16 })), 'security_high')).toBe('high');
    expect(ids(run(tweak(base(), { performanceSecurityPct: 10 })))).not.toContain('security_high');
  });
  it('buyer single-bidder history: 50% medium, 70% with 5+ awards high, fewer than 3 awards none', () => {
    const mk = (n, singles) => Array.from({ length: n }, (_, i) => mkAward(i, { singleBidder: i < singles }));
    expect(sev(run(base(), { awards: mk(4, 2) }), 'single_bidder_buyer')).toBe('medium');
    expect(sev(run(base(), { awards: mk(10, 8) }), 'single_bidder_buyer')).toBe('high');
    expect(ids(run(base(), { awards: mk(2, 2) }))).not.toContain('single_bidder_buyer');
    expect(ids(run(base(), { awards: mk(10, 4) }))).not.toContain('single_bidder_buyer');
  });
  it('narrow country list: 1 or 2 medium, 3 low, 4 none', () => {
    const f = (list) => run(tweak(base(), {}, { allowedCountries: list }));
    expect(sev(f(['IN']), 'narrow_countries')).toBe('medium');
    expect(sev(f(['IN', 'SG']), 'narrow_countries')).toBe('medium');
    expect(sev(f(['IN', 'SG', 'MY']), 'narrow_countries')).toBe('low');
    expect(ids(f(['IN', 'SG', 'MY', 'AE']))).not.toContain('narrow_countries');
  });
  it('heavy experience bar relative to value', () => {
    const f = (count, minValueUSD) => run(tweak(base(), { valueUSD: 1e6 }, { similarProjects: { count, minValueUSD, withinYears: 5 } }));
    expect(sev(f(3, 6e5), 'heavy_experience')).toBe('medium');
    expect(sev(f(4, 8e5), 'heavy_experience')).toBe('high');
    expect(ids(f(2, 9e5))).not.toContain('heavy_experience');
    expect(ids(f(3, 5e5))).not.toContain('heavy_experience');
  });
  it('a proposed policy change that fits the tender is flagged', () => {
    expect(sev(run(base(), { policyEvents }), 'policy_pending')).toBe('medium');
    expect(ids(run(tweak(base(), { country: 'SG' }), { policyEvents }))).not.toContain('policy_pending');
  });
  it('high flags come first', () => {
    const f = run(tweak(base(), { deadlineInDays: 2, paymentDays: 100 }));
    expect(f[0].severity).toBe('high');
  });
});

describe('similarTenders and similarity', () => {
  it('is symmetric and a tender is exactly 1 similar to itself', () => {
    for (const a of tenders) {
      expect(similarity(a, a, tenders)).toBeCloseTo(1, 9);
      for (const b of tenders) expect(similarity(a, b, tenders)).toBeCloseTo(similarity(b, a, tenders), 12);
    }
  });
  it('ranks the closest tender first, leaves out itself, and respects k', () => {
    const r = similarTenders(T('TND-IN-0001'), tenders, 3);
    expect(r).toHaveLength(3);
    expect(r.map((x) => x.item.id)).not.toContain('TND-IN-0001');
    expect(r[0].item.id).toMatch(/TND-(IN-0003|SG-0004|DE-0007)/); // other software tenders
    for (let i = 1; i < r.length; i++) expect(r[i - 1].similarity).toBeGreaterThanOrEqual(r[i].similarity);
    r.forEach((x) => { expect(x.similarity).toBeGreaterThanOrEqual(0); expect(x.similarity).toBeLessThanOrEqual(1); });
  });
  it('works on awards too, and breaks ties by id', () => {
    const pool = [mkAward(2), mkAward(1), mkAward(3)];
    const r = similarTenders(T('TND-IN-0001'), pool, 3);
    expect(r.map((x) => x.item.id)).toEqual(['A-1', 'A-2', 'A-3']); // identical text, so tie-break by id
  });
});

describe('explainScore', () => {
  it('explains every kind of result using only its own numbers', () => {
    const m = matchTenders(company, tenders, { today: TODAY });
    const e = checkEligibility(company, T('TND-IN-0001'), { today: TODAY });
    const w = estimateWinProbability(T('TND-IN-0001'), awards, company, { today: TODAY });
    const p = priceGuide(T('TND-IN-0001'), awards);
    const r = buildRoadmap(T('TND-IN-0001'), company, { today: TODAY });
    const i = analyzePolicyImpact({ tenders, company, policyEvents, clauses, today: TODAY });
    const wi = whatIf(company, T('TND-IN-0001'), { certifications: ['iso27001'] }, { today: TODAY, awards });
    for (const x of [m[0], e, w, p, r, i, wi, explainLaws(T('TND-IN-0001'), { today: TODAY }), closeGaps(company, T('TND-IN-0001'), { today: TODAY }), redFlags(T('TND-IN-0003'), awards, { today: TODAY }), m]) {
      const s = explainScore(x);
      expect(typeof s.headline).toBe('string'); expect(s.headline.length).toBeGreaterThan(3);
      expect(s.lines.length).toBeGreaterThan(0);
      s.lines.forEach((l) => { expect(l).not.toContain('NaN'); expect(l).not.toContain('undefined'); });
    }
    expect(explainScore(m[0]).headline).toContain(String(m[0].score));
    expect(explainScore(e).headline).toContain(String(e.score));
    expect(explainScore(null).lines.length).toBe(1);
  });
});

describe('engine purity (no network, no randomness, no clock)', () => {
  const dir = fileURLToPath(new URL('..', import.meta.url));
  const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
  const src = Object.fromEntries(files.map((f) => [f, readFileSync(`${dir}/${f}`, 'utf8')]));
  it('uses no Date.now, new Date() with no argument, Math.random, fetch, eval or console', () => {
    for (const [f, text] of Object.entries(src)) {
      expect(text, f).not.toMatch(/Date\.now|Math\.random|\bfetch\(|XMLHttpRequest|WebSocket|\beval\(|new Function|console\.|dangerouslySetInnerHTML/);
      expect(text, f).not.toMatch(/new Date\(\)/);
      expect(text, f).not.toMatch(/TODO|FIXME/);
    }
  });
  it('the barrel exports exactly the C6 list plus toFacts', async () => {
    const mod = await import('@engine');
    expect(Object.keys(mod).sort()).toEqual(['analyzePolicyImpact', 'applyPolicy', 'buildRoadmap', 'checkEligibility', 'closeGaps', 'estimateWinProbability', 'explainLaws', 'explainScore', 'matchTenders', 'priceGuide', 'redFlags', 'similarTenders', 'toFacts', 'whatIf'].sort());
    expect(mod.default).toBeUndefined();
  });
});
