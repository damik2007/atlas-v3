// Purpose: the metro-line roadmap SVG. Five coloured lane lines, stations (double ring = critical path), interchange links,
// weekend shading, Today marker, deadline flag, dotted slack. Geometry comes from ./layout.js (pure, tested).
// Imports: ./layout, date-fns/format. Colours only via CSS variables. Lane hues derive from tokens (see docs/journey.md).
import { format, addDays } from 'date-fns';
import { layoutRoadmap, LANE_NAMES } from './layout.js';

export const LANE_COLOR = { legal: 'var(--info)', finance: 'var(--good)', tech: 'var(--warn)', docs: 'var(--bad)', submit: 'var(--ink)' };

/** @param {{steps:object[],today:Date,deadline:Date,width:number,done:Record<string,boolean>,selected:string|null,onSelect:(id:string)=>void}} p */
export default function MetroMap({ steps, today, deadline, width, done, selected, onSelect }) {
  const L = layoutRoadmap(steps, { width, today, deadline });
  const ppd = L.scale(addDays(today, 1)) - L.scale(today);
  const ticks = []; const total = Math.round((deadline - today) / 864e5); const every = total > 45 ? 7 : total > 20 ? 3 : 2;
  for (let i = 0; i <= total; i += every) ticks.push(addDays(today, i));
  const summary = `Roadmap with ${steps.length} steps in ${L.lanes.length} lanes from today to the deadline. A list version is on the List view tab.`;
  return (
    <svg viewBox={`0 0 ${width} ${L.height}`} width={width} height={L.height} role="group" aria-label={summary} className="pl-svg">
      {L.weekends.map((w, i) => <rect key={i} x={w.x} y="24" width={w.w} height={L.height - 24} fill="var(--surface-2)" opacity="0.7" />)}
      {ticks.map((t) => <g key={+t}><line x1={L.scale(t)} x2={L.scale(t)} y1="24" y2={L.height} stroke="var(--line)" strokeWidth="0.5" /><text x={L.scale(t)} y="16" textAnchor="middle" fontSize="11" fill="var(--ink-3)" className="mono">{format(t, 'd MMM')}</text></g>)}
      {L.lanes.map((l) => { const mine = steps.filter((s) => s.lane === l.lane); const x0 = Math.min(...mine.map((s) => L.stations[s.id].xStart)); const x1 = Math.max(...mine.map((s) => L.stations[s.id].x));
        return <g key={l.lane}><text x="8" y={l.y + 4} fontSize="13" fontWeight="700" fill="var(--ink)">{LANE_NAMES[l.lane]}</text><line x1={x0} x2={x1} y1={l.y} y2={l.y} stroke="var(--line)" strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" /></g>; })}
      {L.links.map((k) => <path key={`${k.from}-${k.to}`} d={k.d} fill="none" stroke="var(--ink-3)" strokeWidth="1.5" strokeDasharray="3 3" strokeLinejoin="round" />)}
      {steps.map((s) => { const p = L.stations[s.id]; const c = LANE_COLOR[s.lane]; return (
        <g key={`seg-${s.id}`}>
          {s.critical && <line x1={p.xStart} x2={p.x} y1={p.y} y2={p.y} stroke="var(--accent)" strokeWidth="12" strokeLinecap="round" />}
          <line x1={p.xStart} x2={p.x} y1={p.y} y2={p.y} stroke={c} strokeWidth="5" strokeLinecap="round" />
          {s.slackDays > 0 && <line x1={p.x} x2={p.x + s.slackDays * ppd} y1={p.y} y2={p.y} stroke={c} strokeWidth="3" strokeDasharray="1 5" strokeLinecap="round" opacity="0.8" />}
        </g>); })}
      {steps.map((s) => { const p = L.stations[s.id]; const c = LANE_COLOR[s.lane]; const sel = selected === s.id; return (
        <g key={s.id}>
          {p.level > 0 && <line x1={p.x} x2={p.x} y1={p.labelY + 4} y2={p.y - 9} stroke="var(--line)" strokeWidth="1" />}
          <text x={p.labelX} y={p.labelY} textAnchor="middle" fontSize="11.5" fill={done[s.id] ? 'var(--ink-3)' : 'var(--ink)'} textDecoration={done[s.id] ? 'line-through' : undefined}>{p.label}</text>
          <g role="button" tabIndex="0" aria-pressed={sel} aria-label={`${s.title}, ${LANE_NAMES[s.lane]} lane, due ${format(s.end, 'd MMM')}${s.critical ? ', critical path' : ''}${done[s.id] ? ', done' : ''}`} className="pl-station" onClick={() => onSelect(s.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(s.id); } }}>
            <circle cx={p.x} cy={p.y} r="20" fill="transparent" />
            {s.critical && <circle cx={p.x} cy={p.y} r="11" fill="none" stroke="var(--accent)" strokeWidth="3" />}
            <circle cx={p.x} cy={p.y} r="7" fill={done[s.id] ? c : 'var(--surface)'} stroke={c} strokeWidth="3" />
            {s.changedByPolicy && <circle cx={p.x + 9} cy={p.y - 9} r="4" fill="var(--info)" stroke="var(--surface)" strokeWidth="1.5" />}
            {sel && <circle cx={p.x} cy={p.y} r="15" fill="none" stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="3 2" />}
          </g>
        </g>); })}
      <g><line x1={L.todayX} x2={L.todayX} y1="22" y2={L.height - 8} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="5 4" /><text x={L.todayX + 4} y={L.height - 12} fontSize="12" fontWeight="700" fill="var(--ink)">Today</text></g>
      <g aria-hidden="true"><line x1={L.deadlineX} x2={L.deadlineX} y1="22" y2={L.height - 8} stroke="var(--bad)" strokeWidth="2.5" /><path d={`M${L.deadlineX},24 h34 l-8,9 l8,9 h-34 z`} fill="var(--bad)" /><text x={L.deadlineX + 4} y="37" fontSize="10.5" fill="var(--surface)" fontWeight="700">Due</text></g>
      <text x={L.deadlineX} y={L.height - 12} textAnchor="end" fontSize="12" fill="var(--bad)" fontWeight="700">Deadline {format(deadline, 'd MMM')}</text>
    </svg>
  );
}
