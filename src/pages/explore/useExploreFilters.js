// useExploreFilters: filter state for Explore plus the derived, filtered tender list and match results.
// Search text goes through matchTenders (no second search written here); everything else is plain filtering.
// Closed tenders are left out of Explore. Imports: @data, @engine, ./shared.
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { tenders } from '@data';
import { matchTenders } from '@engine';
import { isClosingSoon, isOpen, sectorLabel, CATEGORY_LABEL } from './shared.js';
import { formatMoney } from '@design/format';

export const VALUE_MIN = 1e4;
export const VALUE_MAX = 1e9;

/** Slider position 0..100 to a USD value on a log scale. @param {number} p @returns {number} */
export function valueAt(p) {
  const lo = Math.log10(VALUE_MIN);
  const hi = Math.log10(VALUE_MAX);
  return Math.round(10 ** (lo + ((hi - lo) * p) / 100));
}

export const DEFAULT_FILTERS = { sectors: [], category: '', range: [0, 100], closingSoon: false, mine: false, query: '' };
const OPEN_TENDERS = tenders.filter(isOpen);

/**
 * @param {object} company @param {Date} today
 * @returns {{filters:object, set:(patch:object)=>void, clear:()=>void, filtered:object[], resultOf:(id:string)=>object|undefined,
 *   chips:{key:string,label:string,remove:()=>void}[], total:number}}
 */
export function useExploreFilters(company, today) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const query = useDeferredValue(filters.query.trim());

  const results = useMemo(() => matchTenders(company, OPEN_TENDERS, { query, today }), [company, query, today]);
  const resultMap = useMemo(() => new Map(results.map((r) => [r.tenderId, r])), [results]);

  const filtered = useMemo(() => {
    const [loP, hiP] = filters.range;
    const lo = loP <= 0 ? 0 : valueAt(loP);
    const hi = hiP >= 100 ? Infinity : valueAt(hiP);
    return OPEN_TENDERS.filter((t) => {
      if (filters.sectors.length && !filters.sectors.includes(t.sector)) return false;
      if (filters.category && t.category !== filters.category) return false;
      if (t.valueUSD < lo || t.valueUSD > hi) return false;
      if (filters.closingSoon && !isClosingSoon(t)) return false;
      const r = resultMap.get(t.id);
      if (filters.mine && !(r && r.score >= 60)) return false;
      if (query) {
        const text = r && r.breakdown.find((b) => b.factor === 'text');
        if (text && text.raw <= 0) return false;
      }
      return true;
    });
  }, [filters, query, resultMap]);

  const set = useCallback((patch) => setFilters((f) => ({ ...f, ...patch })), []);
  const clear = useCallback(() => setFilters(DEFAULT_FILTERS), []);
  const resultOf = useCallback((id) => resultMap.get(id), [resultMap]);

  const chips = useMemo(() => {
    const out = [];
    filters.sectors.forEach((s) => out.push({ key: `s-${s}`, label: sectorLabel(s), remove: () => set({ sectors: filters.sectors.filter((x) => x !== s) }) }));
    if (filters.category) out.push({ key: 'cat', label: CATEGORY_LABEL[filters.category], remove: () => set({ category: '' }) });
    if (filters.range[0] > 0 || filters.range[1] < 100) {
      out.push({ key: 'val', label: `${formatMoney(valueAt(filters.range[0]), { compact: true })} to ${filters.range[1] >= 100 ? 'any' : formatMoney(valueAt(filters.range[1]), { compact: true })}`, remove: () => set({ range: [0, 100] }) });
    }
    if (filters.closingSoon) out.push({ key: 'soon', label: 'Closing in 10 days', remove: () => set({ closingSoon: false }) });
    if (filters.mine) out.push({ key: 'mine', label: 'Matches my company', remove: () => set({ mine: false }) });
    if (filters.query.trim()) out.push({ key: 'q', label: `Search: ${filters.query.trim()}`, remove: () => set({ query: '' }) });
    return out;
  }, [filters, set]);

  return { filters, set, clear, filtered, resultOf, chips, total: OPEN_TENDERS.length };
}
