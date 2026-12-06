// Purpose: hand-drawn SVG charts and small pieces for Past Results. Each chart has a text alternative via aria-label.
// Imports: d3-scale (maths only), react. Colours only via CSS variables.
import { useState } from 'react';
import { scaleLinear } from 'd3-scale';

const CLS = { large: 'Large', mid: 'Mid-size', msme: 'Small (MSME)', foreign: 'Foreign' };
const FILL = { large: 'var(--info)', mid: 'var(--good)', msme: 'var(--accent)', foreign: 'var(--bad)' };
const pc = (x) => `${Math.round(x * 100)}%`;

/** Section wrapper with takeaway line and "Show as table" toggle. @param {{title:string,takeaway:string,table:any,children:any}} p */
export function Block({ title, takeaway, table, children, tour }) {
  const [t, setT] = useState(false);
  return (
    <section className="hi-block" aria-label={title} data-tour={tour}>
      <h2 className="hi-h">{title}</h2>
      {takeaway && <p className="hi-take">{takeaway}</p>}
      {t ? table : children}
      <button type="button" className="hi-link" aria-pressed={t} onClick={() => setT(!t)}>{t ? 'Show as picture' : 'Show as table'}</button>
    </section>
  );
}

/** Two stacked bars: share of winners and share of bidders by class. */
export function WinnersChart({ shares }) {
  const W = 560; const x = scaleLinear().domain([0, 1]).range([0, W - 120]);
  const alt = `Winners: ${shares.map((s) => `${CLS[s.cls]} ${pc(s.win)}`).join(', ')}. Bidders: ${shares.map((s) => `${CLS[s.cls]} ${pc(s.bid)}`).join(', ')}.`;
  const row = (key, y, label) => { let a = 0; return <g key={key}><text x="0" y={y + 20} fontSize="13" fill="var(--ink)">{label}</text>{shares.map((s) => { const w = x(s[key]); const g = <g key={s.cls}><rect x={100 + a} y={y} width={w} height="30" fill={FILL[s.cls]} stroke="var(--surface)" />{w > 34 && <text x={100 + a + w / 2} y={y + 20} textAnchor="middle" fontSize="12" fill="var(--surface)" className="mono">{pc(s[key])}</text>}</g>; a += w; return g; })}</g>; };
  return <div><svg viewBox={`0 0 ${W} 100`} className="hi-svg" role="img" aria-label={alt}>{row('win', 4, 'Winners')}{row('bid', 54, 'Bidders')}</svg>
    <ul className="hi-legend">{shares.map((s) => <li key={s.cls}><span className="hi-sw" style={{ background: FILL[s.cls] }} />{CLS[s.cls]}</li>)}</ul></div>;
}

/** Strip plot of winning discounts with p25/p50/p75 box and a marker the reader can move. */
export function DiscountPlot({ values, stats, marker }) {
  const W = 560; const lo = Math.floor(Math.min(stats.min, 0) - 1); const hi = Math.ceil(stats.max + 1); const x = scaleLinear().domain([lo, hi]).range([20, W - 20]);
  const alt = `Winning discounts range from ${stats.min.toFixed(1)}% to ${stats.max.toFixed(1)}%. Middle half between ${stats.p25.toFixed(1)}% and ${stats.p75.toFixed(1)}%. Median ${stats.p50.toFixed(1)}%.`;
  return (
    <svg viewBox={`0 0 ${W} 110`} className="hi-svg" role="img" aria-label={alt}>
      <line x1={x(lo)} x2={x(hi)} y1="70" y2="70" stroke="var(--line)" />
      <rect x={x(stats.p25)} y="50" width={x(stats.p75) - x(stats.p25)} height="40" fill="var(--surface-2)" stroke="var(--ink-2)" />
      <line x1={x(stats.p50)} x2={x(stats.p50)} y1="46" y2="94" stroke="var(--ink)" strokeWidth="3" />
      {values.map((v, i) => <circle key={i} cx={x(v)} cy={70 + ((i * 7) % 24) - 12} r="3.5" fill="var(--info)" opacity="0.7" />)}
      {[['p25', stats.p25], ['p50', stats.p50], ['p75', stats.p75]].map(([k, v]) => <text key={k} x={x(v)} y="106" textAnchor="middle" fontSize="11" fill="var(--ink-2)" className="mono">{k} {v.toFixed(1)}%</text>)}
      <line x1={x(marker)} x2={x(marker)} y1="10" y2="100" stroke="var(--accent)" strokeWidth="3" strokeDasharray="4 3" /><text x={x(marker)} y="8" textAnchor="middle" fontSize="12" fill="var(--accent)" fontWeight="700" className="mono">{marker.toFixed(1)}%</text>
    </svg>
  );
}

/** Bidder-count histogram. */
export function Histogram({ bins }) {
  const W = 560; const H = 140; const m = Math.max(1, ...bins.map((b) => b.count)); const bw = (W - 40) / bins.length; const y = scaleLinear().domain([0, m]).range([H - 24, 8]);
  return <svg viewBox={`0 0 ${W} ${H}`} className="hi-svg" role="img" aria-label={`Number of awards by number of bidders: ${bins.map((b) => `${b.label} bidders: ${b.count}`).join(', ')}`}>{bins.map((b, i) => <g key={b.label}><rect x={20 + i * bw + 4} y={y(b.count)} width={bw - 8} height={H - 24 - y(b.count)} fill="var(--good)" /><text x={20 + i * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="var(--ink-2)" className="mono">{b.label}</text>{b.count > 0 && <text x={20 + i * bw + bw / 2} y={y(b.count) - 4} textAnchor="middle" fontSize="11" fill="var(--ink)" className="mono">{b.count}</text>}</g>)}</svg>;
}

/** Tiny line for the leaderboard. */
export function Spark({ values }) {
  if (values.length < 2) return <span className="mono hi-small">{values.length ? `${values[0].toFixed(1)}%` : 'n/a'}</span>;
  const lo = Math.min(...values); const hi = Math.max(...values); const x = scaleLinear().domain([0, values.length - 1]).range([2, 78]); const y = scaleLinear().domain([lo, hi === lo ? lo + 1 : hi]).range([18, 2]);
  return <svg viewBox="0 0 80 20" width="80" height="20" role="img" aria-label={`Discount by year, from ${values[0].toFixed(1)}% to ${values[values.length - 1].toFixed(1)}%`}><polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="var(--info)" strokeWidth="2" strokeLinejoin="round" /></svg>;
}

/** Range bar low to high with a mark at the middle estimate. */
export function RangeBar({ low, high, p }) {
  const x = scaleLinear().domain([0, 1]).range([10, 550]);
  return <svg viewBox="0 0 560 50" className="hi-svg" role="img" aria-label={`Chance of winning between ${pc(low)} and ${pc(high)}, best guess ${pc(p)}`}><rect x="10" y="18" width="540" height="14" rx="7" fill="var(--surface-2)" /><rect x={x(low)} y="14" width={Math.max(4, x(high) - x(low))} height="22" rx="11" fill="var(--accent)" /><line x1={x(p)} x2={x(p)} y1="8" y2="42" stroke="var(--ink)" strokeWidth="3" /><text x="10" y="48" fontSize="11" fill="var(--ink-3)" className="mono">0%</text><text x="550" y="48" textAnchor="end" fontSize="11" fill="var(--ink-3)" className="mono">100%</text></svg>;
}
