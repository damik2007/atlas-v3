// Purpose: hand-drawn 5-axis radar (SVG) for the strength card, with a text alternative table toggle.
// Imports: ./strength (pure maths). Colours come only from CSS variables.
const R = 80; const C = 110;
const pt = (i, v, n) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [C + Math.cos(a) * R * v, C + Math.sin(a) * R * v]; };

/** @param {{axes:{label:string,value:number}[]}} props */
export default function Radar({ axes }) {
  const n = axes.length; const poly = axes.map((a, i) => pt(i, a.value, n).join(',')).join(' ');
  const desc = axes.map((a) => `${a.label} ${Math.round(a.value * 100)} out of 100`).join(', ');
  return (
    <svg viewBox="0 0 220 220" role="img" aria-label={`Strength radar. ${desc}`} className="co-radar">
      {[0.25, 0.5, 0.75, 1].map((r) => <polygon key={r} points={axes.map((_, i) => pt(i, r, n).join(',')).join(' ')} fill="none" stroke="var(--line)" strokeDasharray={r < 1 ? '2 3' : undefined} />)}
      {axes.map((a, i) => { const [x, y] = pt(i, 1, n); const [lx, ly] = pt(i, 1.28, n); return <g key={a.label}><line x1={C} y1={C} x2={x} y2={y} stroke="var(--line)" /><text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize="11" fill="var(--ink-2)">{a.label}</text></g>; })}
      <polygon points={poly} fill="var(--accent)" fillOpacity="0.28" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" />
      {axes.map((a, i) => { const [x, y] = pt(i, a.value, n); return <circle key={a.label} cx={x} cy={y} r="3.5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="1.5" />; })}
    </svg>
  );
}
