// Formatting helpers exported as @design/format. Pure functions, no I/O.
import { format as fmt } from 'date-fns';

/** Plural helper: pluralise(2,'day') → "2 days". @param {number} n @param {string} one @param {string} [many] */
export function pluralise(n, one, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Money in USD. Always shows "$". compact → "$1.2M". @param {number} usd @param {{compact?:boolean}} [opts] */
export function formatMoney(usd, { compact = false } = {}) {
  const n = Number(usd);
  if (usd == null || Number.isNaN(n)) return '$0';
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  if (compact) {
    const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
    for (const [v, s] of units) {
      if (a >= v) {
        const x = a / v;
        const t = x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x.toFixed(2);
        return `${sign}$${parseFloat(t)}${s}`;
      }
    }
    return `${sign}$${Math.round(a)}`;
  }
  return `${sign}$${Math.round(a).toLocaleString('en-US')}`;
}

/** Date as "7 Nov 2026" (or a custom date-fns pattern). @param {Date|number|string} d @param {string} [pattern] */
export function formatDate(d, pattern = 'd MMM yyyy') {
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? '' : fmt(date, pattern);
}

/** Days left as plain words: "5 days left", "Last day", "Closed". @param {number} n */
export function formatDays(n) {
  if (n < 0) return 'Closed';
  if (n === 0) return 'Last day';
  return `${pluralise(n, 'day')} left`;
}
