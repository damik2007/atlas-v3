// NewsFilters: the policy desk filters. Country multi-select (checkbox list), sector, status, confidence, "Affects my tenders".
import { sectors } from '@data';
import { Button } from '@design';
import { Toggle } from '../explore/ui.jsx';
import { countryName } from '../explore/shared.js';

export const DEFAULT_NEWS_FILTERS = { countries: [], sector: '', status: '', confidence: '', mine: false };

const STATUS = [['', 'All'], ['active', 'Active'], ['proposed', 'Proposed'], ['repealed', 'Repealed']];
const CONF = [['', 'All'], ['verified', 'Official'], ['reported', 'Reported']];

function Chips({ legend, options, value, onChange }) {
  return (
    <fieldset className="d4-field">
      <legend>{legend}</legend>
      <div className="d4-chips">
        {options.map(([id, label]) => <button key={id || 'all'} type="button" className="d4-chip" aria-pressed={value === id} onClick={() => onChange(id)}>{label}</button>)}
      </div>
    </fieldset>
  );
}

/** @param {{filters:object, set:(patch:object)=>void, countryCodes:string[], active:boolean, onClear:()=>void}} p */
export default function NewsFilters({ filters, set, countryCodes, active, onClear }) {
  const toggle = (c) => set({ countries: filters.countries.includes(c) ? filters.countries.filter((x) => x !== c) : [...filters.countries, c] });
  return (
    <div className="d4-filters" data-tour="filters">
      <fieldset className="d4-field">
        <legend>Country or body</legend>
        <ul className="d4-checks">
          {countryCodes.map((c) => (
            <li key={c}><label><input type="checkbox" checked={filters.countries.includes(c)} onChange={() => toggle(c)} /> {countryName(c)}</label></li>
          ))}
        </ul>
      </fieldset>
      <div className="d4-field">
        <label htmlFor="news-sector">Sector</label>
        <select id="news-sector" className="d4-input" value={filters.sector} onChange={(e) => set({ sector: e.target.value })}>
          <option value="">All sectors</option>
          {sectors.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </div>
      <Chips legend="Status" options={STATUS} value={filters.status} onChange={(status) => set({ status })} />
      <Chips legend="Source" options={CONF} value={filters.confidence} onChange={(confidence) => set({ confidence })} />
      <Toggle id="news-mine" checked={filters.mine} onChange={(mine) => set({ mine })} label="Affects my tenders" hint="Only changes that alter at least one open tender" />
      {active ? <Button variant="ghost" onClick={onClear}>Clear all</Button> : null}
    </div>
  );
}
