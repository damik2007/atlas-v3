// E5 estimateWinProbability (shrinkage + Wilson interval + fallback levels) and E6 priceGuide.
// Imports: ./eligibility.js, ./util.js. Pure functions over the awards history.
import { checkEligibility } from './eligibility.js';
import { clamp, companyClass, fmtUSD, inferToday, round } from './util.js';
import { addDays, startOfDay } from 'date-fns';

const ALPHA = 8;
const Z = 1.96;
const LEVELS = ['segment', 'country_category', 'category', 'global'];

/** Awards that belong to a level for this tender. */
function pick(level, tender, awards) {
  if (level === 'segment') return awards.filter((a) => a.buyerName === tender.buyer?.name && a.category === tender.category);
  if (level === 'country_category') return awards.filter((a) => a.country === tender.country && a.category === tender.category);
  if (level === 'category') return awards.filter((a) => a.category === tender.category);
  return awards;
}

/** The day to measure from when the caller gave none (C6 has no `today` here): derive it from the resolved tender, else from company history. */
function refToday(tender, company, given) {
  if (given) return startOfDay(given);
  if (tender?.deadline instanceof Date && typeof tender.daysToDeadline === 'number') return startOfDay(addDays(tender.deadline, -tender.daysToDeadline));
  return inferToday(company);
}

/** Most specific level with at least `min` awards; falls back to global even when small. @returns {{level:string, rows:any[]}} */
export function chooseSegment(tender, awards, min) {
  for (const level of LEVELS) {
    const rows = pick(level, tender, awards || []);
    if (rows.length >= min) return { level, rows };
  }
  return { level: 'global', rows: awards || [] };
}

/** Wilson score interval for a share p observed on n trials. @param {number} p @param {number} n @returns {[number,number]} */
export function wilson(p, n) {
  if (n <= 0) return [0, 1];
  const z2 = Z * Z;
  const denom = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / denom;
  const half = (Z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom;
  return [clamp(centre - half, 0, 1), clamp(centre + half, 0, 1)];
}

/**
 * Chance of winning, from past awards.
 * @param {any} tender @param {any[]} awards @param {any} company
 * @param {{today?:Date, eligibility?:any}} [opts] optional: lets callers reuse an eligibility result
 * @returns {{probability:number, low:number, high:number, n:number, level:'segment'|'country_category'|'category'|'global', factors:{label:string,effect:string}[]}}
 */
export function estimateWinProbability(tender, awards, company, opts = {}) {
  const all = awards || [];
  const { level, rows } = chooseSegment(tender, all, 12);
  const cls = companyClass(company, tender);
  const n = rows.length;
  const today = refToday(tender, company, opts.today);
  const elig = opts.eligibility || checkEligibility(company, tender, { today });
  const fit = elig.verdict === 'not_eligible' ? 0 : elig.score / 100;

  const share = (list) => (list.length ? list.filter((a) => a.winnerClass === cls).length / list.length : 0);
  const bShare = (list) => {
    const tot = list.reduce((s, a) => s + (a.bidders || 0), 0);
    return tot ? list.reduce((s, a) => s + (a.bidderMix?.[cls] || 0), 0) / tot : 0;
  };
  const gWin = share(all);
  const gBid = bShare(all) || 0.25;
  const winCount = rows.filter((a) => a.winnerClass === cls).length;
  const winShare = (winCount + ALPHA * gWin) / (n + ALPHA);
  const clsBidders = rows.reduce((s, a) => s + (a.bidderMix?.[cls] || 0), 0);
  const totBidders = rows.reduce((s, a) => s + (a.bidders || 0), 0);
  const bidderShare = Math.max(1e-6, (clsBidders + ALPHA * gBid) / (totBidders + ALPHA));
  const avgBidders = n ? Math.max(1, totBidders / n) : 4;
  const base = 1 / avgBidders;

  const toProb = (w) => clamp(base * clamp(w / bidderShare, 0.3, 3) * fit, 0.01, 0.85);
  const lift = clamp(winShare / bidderShare, 0.3, 3);
  const probability = toProb(winShare);
  const [wLo, wHi] = wilson(winShare, n + ALPHA);
  const low = Math.min(probability, toProb(wLo));
  const high = Math.max(probability, toProb(wHi));

  const lvlWords = { segment: 'this buyer and kind of work', country_category: 'this country and kind of work', category: 'this kind of work', global: 'all past awards' }[level];
  const factors = [
    { label: 'History used', effect: `We used ${n} past awards for ${lvlWords} (level: ${level}).${n < 12 ? ' That is a small sample, so treat the number with care.' : ''}` },
    { label: 'Starting chance', effect: `On average ${round(avgBidders, 1)} companies bid, so a fair starting chance is 1 in ${round(avgBidders, 1)} = ${round(base * 100, 1)}%.` },
    { label: 'Your company type', effect: `We treat you as a "${cls}" bidder.` },
    { label: 'Win share vs bidder share', effect: `Bidders like you win ${round(winShare * 100, 1)}% of awards but make up ${round(bidderShare * 100, 1)}% of bidders, a lift of ${round(lift, 2)}x (kept between 0.3x and 3x).` },
    { label: 'How well you fit', effect: elig.verdict === 'not_eligible' ? 'You are not eligible today, so your chance is held at the 1% floor.' : `Your eligibility score is ${elig.score}/100, so we multiply by ${round(fit, 2)}.` },
    { label: 'Result', effect: `${round(base * 100, 1)}% x ${round(lift, 2)} x ${round(fit, 2)} = ${round(probability * 100, 1)}% (likely range ${round(low * 100, 1)}% to ${round(high * 100, 1)}%; limits 1% to 85%).` },
  ];
  return { probability, low, high, n, level, factors };
}

/** Linear-interpolated percentile of a sorted array (R-7). @param {number[]} s sorted ascending @param {number} p 0..1 */
export function percentile(s, p) {
  if (!s.length) return 0;
  const pos = (s.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}

/**
 * Where winning bids landed, as discount versus the buyer estimate.
 * @param {any} tender @param {any[]} awards
 * @returns {{n:number, level:string, p25:number, p50:number, p75:number, suggested:{low:number,mid:number,high:number}, note:string}}
 */
export function priceGuide(tender, awards) {
  let { level, rows } = chooseSegment(tender, awards || [], 10);
  if (rows.length < 5) { level = 'global'; rows = awards || []; }
  const d = rows.map((a) => a.winningDiscountPct).filter(Number.isFinite).sort((a, b) => a - b);
  const k = Math.floor(d.length * 0.05);
  const trimmed = d.slice(k, d.length - k);
  const p25 = round(percentile(trimmed, 0.25), 2);
  const p50 = round(percentile(trimmed, 0.5), 2);
  const p75 = round(percentile(trimmed, 0.75), 2);
  const v = tender?.valueUSD || 0;
  const bid = (p) => Math.round(v * (1 - p / 100));
  let note = `Based on ${d.length} past awards (level: ${level}); the lowest 5% and highest 5% were dropped. The middle winning discount was ${p50}%.`;
  if (d.length < 5) note += ' Confidence is low because there is very little history.';
  if (['qcbs', 'lcs'].includes(tender?.method)) note += ' Price is only part of the score in this method, so quality matters too.';
  note += ` For a ${fmtUSD(v)} estimate that suggests bidding between ${fmtUSD(bid(p75))} and ${fmtUSD(bid(p25))}.`;
  return { n: d.length, level, p25, p50, p75, suggested: { low: bid(p75), mid: bid(p50), high: bid(p25) }, note };
}
