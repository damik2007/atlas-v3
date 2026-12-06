// Purpose: accessible ordered list of roadmap steps. Same data as the map. It is also the print view and the phone view.
// Imports: date-fns/format, ./layout (LANE_NAMES).
import { format } from 'date-fns';
import { LANE_NAMES } from './layout.js';

/** @param {{steps:object[],done:Record<string,boolean>,onToggle:(id:string)=>void,onSelect:(id:string)=>void}} p */
export default function ListView({ steps, done, onToggle, onSelect }) {
  const sorted = [...steps].sort((a, b) => a.end - b.end || a.id.localeCompare(b.id));
  return (
    <ol className="pl-list" aria-label="Roadmap steps in date order">
      {sorted.map((s) => (
        <li key={s.id} className={`pl-li ${s.critical ? 'pl-li-crit' : ''} ${done[s.id] ? 'pl-li-done' : ''}`}>
          <label><input type="checkbox" checked={!!done[s.id]} onChange={() => onToggle(s.id)} /> <span className="pl-li-t">{s.title}</span></label>
          <button type="button" className="pl-more no-print" onClick={() => onSelect(s.id)}>Details</button>
          <p className="pl-li-m"><span>{LANE_NAMES[s.lane]}</span> · <span className="mono">{format(s.start, 'd MMM')} to {format(s.end, 'd MMM')}</span> · <span className="mono">{s.durationDays} days</span>{s.critical ? ' · Critical path' : ''}{s.changedByPolicy ? ' · New because of policy' : ''}</p>
        </li>
      ))}
    </ol>
  );
}
