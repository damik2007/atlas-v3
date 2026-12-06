// FilterRail: the filter controls for Explore (search, sector chips, category, value range on a log scale, two switches,
// active-filter summary with "Clear all"). Rendered in a left rail on desktop and inside a bottom sheet on phones.
// Imports: @data (sectors), @design, ./ui, ./useExploreFilters, ./shared.
import { sectors } from '@data';
import { Button } from '@design';
import { formatMoney } from '@design/format';
import { Search } from 'lucide-react';
import { Toggle } from './ui.jsx';
import { valueAt } from './useExploreFilters.js';
import { CATEGORY_LABEL } from './shared.js';

/** @param {{state:ReturnType<import('./useExploreFilters.js').useExploreFilters>, shown:number, idPrefix?:string}} p */
export default function FilterRail({ state, shown, idPrefix = 'f' }) {
  const { filters, set, clear, chips, total } = state;
  const [lo, hi] = filters.range;
  const toggleSector = (id) => set({ sectors: filters.sectors.includes(id) ? filters.sectors.filter((s) => s !== id) : [...filters.sectors, id] });

  return (
    <div className="d4-filters">
      <p className="d4-count" role="status" aria-live="polite">Showing <b>{shown}</b> of {total} open tenders</p>

      <div className="d4-field">
        <label htmlFor={`${idPrefix}-q`}>Search words</label>
        <div className="d4-search">
          <Search size={18} aria-hidden="true" />
          <input id={`${idPrefix}-q`} type="search" value={filters.query} onChange={(e) => set({ query: e.target.value })} placeholder="road, hospital, software" />
        </div>
      </div>

      <fieldset className="d4-field">
        <legend>Sector</legend>
        <div className="d4-chips">
          {sectors.map((s) => (
            <button key={s.id} type="button" className="d4-chip" aria-pressed={filters.sectors.includes(s.id)} onClick={() => toggleSector(s.id)}>{s.label}</button>
          ))}
        </div>
      </fieldset>

      <fieldset className="d4-field">
        <legend>Kind of work</legend>
        <div className="d4-chips">
          <button type="button" className="d4-chip" aria-pressed={!filters.category} onClick={() => set({ category: '' })}>All</button>
          {Object.entries(CATEGORY_LABEL).map(([id, label]) => (
            <button key={id} type="button" className="d4-chip" aria-pressed={filters.category === id} onClick={() => set({ category: id })}>{label}</button>
          ))}
        </div>
      </fieldset>

      <fieldset className="d4-field">
        <legend>Contract value</legend>
        <label htmlFor={`${idPrefix}-lo`} className="d4-range-label">From <b>{lo <= 0 ? 'any' : formatMoney(valueAt(lo), { compact: true })}</b></label>
        <input id={`${idPrefix}-lo`} type="range" min="0" max="100" value={lo} onChange={(e) => set({ range: [Math.min(Number(e.target.value), hi), hi] })} />
        <label htmlFor={`${idPrefix}-hi`} className="d4-range-label">To <b>{hi >= 100 ? 'any' : formatMoney(valueAt(hi), { compact: true })}</b></label>
        <input id={`${idPrefix}-hi`} type="range" min="0" max="100" value={hi} onChange={(e) => set({ range: [lo, Math.max(Number(e.target.value), lo)] })} />
      </fieldset>

      <Toggle id={`${idPrefix}-soon`} checked={filters.closingSoon} onChange={(v) => set({ closingSoon: v })} label="Closing in 10 days" />
      <Toggle id={`${idPrefix}-mine`} checked={filters.mine} onChange={(v) => set({ mine: v })} label="Matches my company" hint="Match score of 60 or more" />

      {chips.length ? (
        <div className="d4-active">
          <p>Active filters</p>
          <ul>
            {chips.map((c) => (
              <li key={c.key}><button type="button" className="d4-chip" onClick={c.remove} aria-label={`Remove filter ${c.label}`}>{c.label} ✕</button></li>
            ))}
          </ul>
          <Button variant="ghost" onClick={clear}>Clear all</Button>
        </div>
      ) : null}
    </div>
  );
}
