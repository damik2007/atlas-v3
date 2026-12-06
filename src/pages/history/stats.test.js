// Purpose: unit tests for Past Results maths and the strength-radar formulas.
import { describe, it, expect } from 'vitest';
import { filterAwards, classShares, discountStats, bidderHistogram, buyerLeaderboard, singleBidderShare } from './stats.js';
import { strengthAxes, strengthSentence, validateCompany } from '../company/strength.js';

const mix = (l, m, s, f) => ({ large: l, mid: m, msme: s, foreign: f });
const A = [
  { id: 1, buyerName: 'X', country: 'IN', sector: 's', category: 'goods', buyerType: 'government', year: 2023, bidders: 3, bidderMix: mix(1, 1, 1, 0), winnerClass: 'large', winningDiscountPct: 10, singleBidder: false },
  { id: 2, buyerName: 'X', country: 'IN', sector: 's', category: 'goods', buyerType: 'government', year: 2024, bidders: 1, bidderMix: mix(0, 1, 0, 0), winnerClass: 'mid', winningDiscountPct: 20, singleBidder: true },
  { id: 3, buyerName: 'Y', country: 'SG', sector: 's', category: 'works', buyerType: 'corporate', year: 2024, bidders: 12, bidderMix: mix(3, 3, 3, 3), winnerClass: 'foreign', winningDiscountPct: 30, singleBidder: false },
];
describe('history stats', () => {
  it('filters', () => { expect(filterAwards(A, { country: 'IN' })).toHaveLength(2); expect(filterAwards(A, { yearFrom: 2024 })).toHaveLength(2); expect(filterAwards(A, { country: 'KE' })).toHaveLength(0); });
  it('shares sum to 1', () => { const s = classShares(A); expect(s.reduce((n, x) => n + x.win, 0)).toBeCloseTo(1); expect(s.reduce((n, x) => n + x.bid, 0)).toBeCloseTo(1); });
  it('percentiles', () => { const d = discountStats(A); expect(d.p50).toBe(20); expect(d.p25).toBe(15); expect(d.p75).toBe(25); expect(discountStats([])).toBeNull(); });
  it('histogram caps at 8+', () => { const h = bidderHistogram(A); expect(h[7].count).toBe(1); expect(h[0].count).toBe(1); expect(h.reduce((n, b) => n + b.count, 0)).toBe(3); });
  it('single bidder share and leaderboard', () => { expect(singleBidderShare(A)).toBeCloseTo(1 / 3); const l = buyerLeaderboard(A); expect(l[0].buyer).toBe('X'); expect(l[0].medianDiscount).toBe(15); });
});
const co = { name: 'N', yearsInBusiness: 9, employees: 10, netWorthUSD: 1, bidCapacityUSD: 1, turnoverUSD: { y1: 10e6, y2: 10e6, y3: 10e6 }, pastProjects: [], certifications: [], localEntityIn: [], targetCountries: [], sectors: [], categories: [] };
describe('strength radar', () => {
  it('money is 1 at $10M and 0 at $10K', () => { expect(strengthAxes(co)[0].value).toBeCloseTo(1); expect(strengthAxes({ ...co, turnoverUSD: { y1: 1e4, y2: 1e4, y3: 1e4 } })[0].value).toBeCloseTo(0); });
  it('all axes stay within 0..1', () => strengthAxes({ ...co, certifications: Array(9).fill('x'), pastProjects: Array(9).fill({ valueUSD: 9e9 }) }).forEach((a) => { expect(a.value).toBeGreaterThanOrEqual(0); expect(a.value).toBeLessThanOrEqual(1); }));
  it('sentence names strongest and weakest', () => expect(strengthSentence(strengthAxes(co))).toBe('Strong on money, light on countries covered.'));
  it('validation speaks plainly', () => { expect(validateCompany({ ...co, name: ' ' }).name).toMatch(/company name/); expect(validateCompany(co)).toEqual({}); });
});
