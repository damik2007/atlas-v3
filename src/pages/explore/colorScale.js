// Colour scale helpers for the globe and flat map. Pure functions, no DOM.
// buildSteps: log-like quantile cut points for tender counts. stepOf: count -> 0..4 (index into --map-0..--map-4).
// rgba: turn a CSS colour read from a variable into an rgba() string with alpha (used for ring fades).

/** Globe polygons smaller than this area (steradians, about 12,000 km2) get a ring marker and a tap target. */
export const SMALL_AREA_SR = 0.0003;

/**
 * Linear-interpolated quantile of an ascending array.
 * @param {number[]} sorted @param {number} q 0..1 @returns {number}
 */
export function quantile(sorted, q) {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/**
 * Three strictly increasing cut points computed on log(count + 1) quantiles of the non-zero counts.
 * Steps: 0 = no tenders, 1 = up to cut1, 2 = up to cut2, 3 = up to cut3, 4 = above cut3.
 * @param {number[]} counts @returns {{cuts:number[]}}
 */
export function buildSteps(counts) {
  const pos = counts.filter((n) => n > 0).sort((a, b) => a - b);
  if (!pos.length) return { cuts: [1, 2, 3] };
  const logs = pos.map((n) => Math.log(n + 1));
  const cuts = [0.25, 0.5, 0.75].map((q) => Math.max(1, Math.round(Math.exp(quantile(logs, q)) - 1)));
  for (let i = 1; i < 3; i++) if (cuts[i] <= cuts[i - 1]) cuts[i] = cuts[i - 1] + 1;
  return { cuts };
}

/**
 * @param {number} count @param {number[]} cuts @returns {0|1|2|3|4}
 */
export function stepOf(count, cuts) {
  if (!(count > 0)) return 0;
  if (count <= cuts[0]) return 1;
  if (count <= cuts[1]) return 2;
  if (count <= cuts[2]) return 3;
  return 4;
}

/**
 * Text ranges for the five legend swatches.
 * @param {number[]} cuts @returns {string[]}
 */
export function legendRanges(cuts) {
  const span = (lo, hi) => (lo === hi ? `${lo}` : `${lo}–${hi}`);
  return ['0', span(1, cuts[0]), span(cuts[0] + 1, cuts[1]), span(cuts[1] + 1, cuts[2]), `${cuts[2] + 1}+`];
}

/**
 * Convert "#rgb", "#rrggbb" or "rgb(r, g, b)" to "rgba(r, g, b, a)". Other strings are returned unchanged.
 * @param {string} color @param {number} alpha @returns {string}
 */
export function rgba(color, alpha) {
  const c = String(color || '').trim();
  let m = /^#([0-9a-f]{3})$/i.exec(c);
  if (m) {
    const [r, g, b] = m[1].split('').map((h) => parseInt(h + h, 16));
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  m = /^#([0-9a-f]{6})$/i.exec(c);
  if (m) {
    const n = parseInt(m[1], 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }
  m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(c);
  if (m) return `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${alpha})`;
  return c;
}
