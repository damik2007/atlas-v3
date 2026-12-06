// Purpose: pure statistics for Past Results (filters, shares, percentiles, histogram, leaderboard). Imports: d3-array.
import { quantile, median, mean } from 'd3-array';

/** Applies the page filters. f = {country,sector,category,buyerType,yearFrom,yearTo,buyer} ("" means any). */
export function filterAwards(awards, f) {
  return awards.filter((a) => (!f.country || a.country === f.country) && (!f.sector || a.sector === f.sector) && (!f.category || a.category === f.category) && (!f.buyerType || a.buyerType === f.buyerType) && (!f.buyer || a.buyerName === f.buyer) && a.year >= (f.yearFrom ?? -Infinity) && a.year <= (f.yearTo ?? Infinity));
}
const CLASSES = ['large', 'mid', 'msme', 'foreign'];
/** Share of wins vs share of bidders by class. Returns [{cls, win, bid}] with fractions 0..1. */
export function classShares(awards) {
  const bidTotal = awards.reduce((s, a) => s + a.bidders, 0);
  return CLASSES.map((cls) => ({ cls, win: awards.length ? awards.filter((a) => a.winnerClass === cls).length / awards.length : 0, bid: bidTotal ? awards.reduce((s, a) => s + a.bidderMix[cls], 0) / bidTotal : 0 }));
}
/** One plain sentence from the shares. */
export function takeaway(shares, n) {
  if (!n) return 'No awards match these filters.';
  const best = [...shares].sort((a, b) => (b.win - b.bid) - (a.win - a.bid))[0]; const d = Math.round((best.win - best.bid) * 100);
  const nm = { large: 'Large firms', mid: 'Mid-size firms', msme: 'Small firms (MSME)', foreign: 'Foreign firms' }[best.cls];
  return d > 0 ? `${nm} win ${d} points more often than their share of bidders.` : 'Winners match the bidder mix. No group has a clear edge.';
}
/** p25, p50, p75, min, max of winning discounts. */
export function discountStats(awards) {
  const d = awards.map((a) => a.winningDiscountPct).sort((a, b) => a - b); if (!d.length) return null;
  return { p25: quantile(d, 0.25), p50: quantile(d, 0.5), p75: quantile(d, 0.75), min: d[0], max: d[d.length - 1], n: d.length };
}
/** Histogram of bidder counts, bins 1,2,...,max; last bin is "N+" */
export function bidderHistogram(awards, maxBin = 8) {
  const bins = Array.from({ length: maxBin }, (_, i) => ({ label: i + 1 === maxBin ? `${maxBin}+` : String(i + 1), count: 0 }));
  awards.forEach((a) => { bins[Math.min(maxBin, Math.max(1, a.bidders)) - 1].count++; });
  return bins;
}
export const singleBidderShare = (awards) => (awards.length ? awards.filter((a) => a.singleBidder).length / awards.length : 0);
/** Buyer table sorted by number of awards, then name. Sparkline = discount per year. */
export function buyerLeaderboard(awards) {
  const m = new Map(); awards.forEach((a) => { if (!m.has(a.buyerName)) m.set(a.buyerName, []); m.get(a.buyerName).push(a); });
  return [...m].map(([buyer, xs]) => { const years = [...new Set(xs.map((a) => a.year))].sort(); return { buyer, awards: xs.length, avgBidders: mean(xs, (a) => a.bidders), medianDiscount: median(xs, (a) => a.winningDiscountPct), singlePct: singleBidderShare(xs), spark: years.map((y) => mean(xs.filter((a) => a.year === y), (a) => a.winningDiscountPct)) }; })
    .sort((a, b) => b.awards - a.awards || a.buyer.localeCompare(b.buyer));
}
