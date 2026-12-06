// BarChart: small hand-drawn horizontal bar chart in SVG (d3 scale only). Every bar carries a text label and its number,
// so colour is never the only signal. Props: items [{label, value, note?}], unit text for the aria-label.
import { max, scaleLinear } from 'd3';

/** @param {{items:{label:string,value:number,note?:string}[], unit:string, title:string}} p */
export default function BarChart({ items, unit, title }) {
  const rowH = 34;
  const labelW = 190;
  const W = 640;
  const x = scaleLinear().domain([0, max(items, (d) => d.value) || 1]).range([0, W - labelW - 60]);
  return (
    <svg viewBox={`0 0 ${W} ${items.length * rowH + 6}`} className="d4-bars" role="img" aria-label={`${title}: ${items.map((d) => `${d.label} ${d.value} ${unit}`).join(', ')}`}>
      {items.map((d, i) => (
        <g key={d.label} transform={`translate(0, ${i * rowH + 3})`}>
          <text x={labelW - 8} y={rowH / 2 + 1} textAnchor="end" className="d4-bar-label">{d.label.length > 26 ? `${d.label.slice(0, 25)}…` : d.label}</text>
          <rect x={labelW} y={5} width={Math.max(3, x(d.value))} height={rowH - 12} rx={3} className="d4-bar" />
          <text x={labelW + Math.max(3, x(d.value)) + 8} y={rowH / 2 + 1} className="d4-bar-value">{d.value}{d.note ? ` · ${d.note}` : ''}</text>
        </g>
      ))}
    </svg>
  );
}
