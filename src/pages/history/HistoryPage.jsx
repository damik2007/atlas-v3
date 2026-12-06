// Purpose: Past Results (/history). Filters, six sections (who wins, price, crowding, buyers, your chances, similar awards), table toggles.
// Imports: @design, @app, @data, @engine, ./stats (pure), ./Charts.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, EmptyState, ExplainPanel, Button, Badge, MoneyText, DataDisclaimer, formatMoney } from '@design';
import { useCompany } from '@app';
import { awards, tenders, countries, sectors } from '@data';
import { priceGuide, estimateWinProbability, similarTenders, explainScore } from '@engine';
import { filterAwards, classShares, takeaway, discountStats, bidderHistogram, singleBidderShare, buyerLeaderboard } from './stats.js';
import { Block, WinnersChart, DiscountPlot, Histogram, Spark, RangeBar } from './Charts.jsx';
import './history.css';

const EMPTY = { country: '', sector: '', category: '', buyerType: '', yearFrom: null, yearTo: null, buyer: '' };
const LEVEL = { segment: 'in the same country and category', country_category: 'in the same country and category', category: 'in the same category, any country', global: 'across all countries and categories (too few close matches)' };
const pct = (x) => `${Math.round(x * 100)}%`;
const Table = ({ head, rows, caption }) => <div className="hi-scroll"><table className="hi-table"><caption className="sr-only">{caption}</caption><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j} className="mono">{c}</td>))}</tr>)}</tbody></table></div>;
function Pick({ label, value, onChange, options }) { return <label className="hi-f"><span>{label}</span><select value={value ?? ''} onChange={(e) => onChange(e.target.value)}><option value="">Any</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>; }

export default function HistoryPage() {
  const { company } = useCompany(); const [f, setF] = useState(EMPTY); const [marker, setMarker] = useState(10); const open = tenders.filter((t) => t.status !== 'closed'); const [tid, setTid] = useState(open[0]?.id || '');
  const set = (p) => setF((x) => ({ ...x, ...p })); const years = [...new Set(awards.map((a) => a.year))].sort();
  const rows = useMemo(() => filterAwards(awards, f), [f]);
  const shares = classShares(rows); const ds = discountStats(rows); const bins = bidderHistogram(rows); const single = singleBidderShare(rows); const board = buyerLeaderboard(rows);
  const tender = open.find((t) => t.id === tid); const guide = tender ? priceGuide(tender, awards) : null; const win = tender ? estimateWinProbability(tender, awards, company) : null; const sim = tender ? similarTenders(tender, awards, 5) : [];
  const beats = ds ? Math.round((rows.filter((a) => a.winningDiscountPct <= marker).length / rows.length) * 100) : 0;
  return (
    <main className="hi-page">
      <PageHeader eyebrow="Past Results" title="Learn from what already happened" lead="Every number below comes from awards that were already decided. Use them to price sensibly and pick fights you can win." />
      <DataDisclaimer />
      <form className="hi-filters" aria-label="Filter past awards" onSubmit={(e) => e.preventDefault()}>
        <Pick label="Country" value={f.country} onChange={(v) => set({ country: v })} options={countries.map((c) => [c.code, c.name])} />
        <Pick label="Sector" value={f.sector} onChange={(v) => set({ sector: v })} options={sectors.map((s) => [s.id, s.label])} />
        <Pick label="Category" value={f.category} onChange={(v) => set({ category: v })} options={[['works', 'Works'], ['goods', 'Goods'], ['services', 'Services'], ['consultancy', 'Consultancy']]} />
        <Pick label="Buyer type" value={f.buyerType} onChange={(v) => set({ buyerType: v })} options={[['government', 'Government'], ['corporate', 'Corporate'], ['multilateral', 'Multilateral']]} />
        <Pick label="From year" value={f.yearFrom} onChange={(v) => set({ yearFrom: v ? Number(v) : null })} options={years.map((y) => [y, y])} />
        <Pick label="To year" value={f.yearTo} onChange={(v) => set({ yearTo: v ? Number(v) : null })} options={years.map((y) => [y, y])} />
        {f.buyer && <Button variant="secondary" onClick={() => set({ buyer: '' })}>Showing buyer {f.buyer}. Clear</Button>}
        <Button variant="ghost" onClick={() => setF(EMPTY)}>Reset filters</Button>
      </form>
      <p className="hi-count" aria-live="polite"><strong className="mono">{rows.length}</strong> awards match.</p>
      {rows.length === 0 ? <EmptyState title="No awards match these filters" body="Widen the year range or choose Any for one of the filters." action={<Button variant="primary" onClick={() => setF(EMPTY)}>Reset filters</Button>} /> : (<>
        <Block title="Who wins?" takeaway={takeaway(shares, rows.length)} table={<Table caption="Share of winners and bidders by company size" head={['Group', 'Share of winners', 'Share of bidders']} rows={shares.map((s) => [s.cls, pct(s.win), pct(s.bid)])} />}><WinnersChart shares={shares} /></Block>
        <Block title="How low do winners bid?" takeaway={`The middle half of winners bid ${ds.p25.toFixed(1)}% to ${ds.p75.toFixed(1)}% below the buyer's estimate. Median ${ds.p50.toFixed(1)}%.`} table={<Table caption="Winning discount percentiles" head={['Measure', 'Discount vs estimate']} rows={[['Lowest', `${ds.min.toFixed(1)}%`], ['25th percentile', `${ds.p25.toFixed(1)}%`], ['Median', `${ds.p50.toFixed(1)}%`], ['75th percentile', `${ds.p75.toFixed(1)}%`], ['Highest', `${ds.max.toFixed(1)}%`]]} />}>
          <DiscountPlot values={rows.map((a) => a.winningDiscountPct)} stats={ds} marker={marker} />
          <label className="hi-range"><span>Try a discount: <strong className="mono">{marker.toFixed(1)}%</strong>. It is deeper than {beats}% of past winners.</span><input type="range" min={Math.floor(ds.min) - 1} max={Math.ceil(ds.max) + 1} step="0.5" value={marker} onChange={(e) => setMarker(Number(e.target.value))} /></label>
        </Block>
        <section className="hi-block" aria-label="Price guide">
          <h2 className="hi-h">Price guide</h2>
          <label className="hi-f"><span>Pick an open tender</span><select value={tid} onChange={(e) => setTid(e.target.value)}>{open.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}</select></label>
          {guide && <><p className="hi-take">A sensible bid is <MoneyText usd={guide.suggested.low} /> to <MoneyText usd={guide.suggested.high} />, around <MoneyText usd={guide.suggested.mid} />. The buyer&apos;s estimate is <MoneyText usd={tender.valueUSD} />.</p><p className="hi-small">{guide.note}</p><ExplainPanel result={guide} explain={explainScore(guide)} /></>}
        </section>
        <Block title="How crowded is it?" takeaway={single > 0.25 ? `Caution: ${pct(single)} of these awards had a single bidder. Prices there tend to be higher and rules may be tailored to one firm.` : `${pct(single)} of these awards had a single bidder. Competition looks healthy.`} table={<Table caption="Awards by number of bidders" head={['Bidders', 'Awards']} rows={bins.map((b) => [b.label, b.count])} />}>
          <Histogram bins={bins} />{single > 0.25 && <Badge tone="warn">High single-bidder share</Badge>}
        </Block>
        <section className="hi-block" aria-label="Buyer leaderboard">
          <h2 className="hi-h">Buyer leaderboard</h2><p className="hi-take">Select a buyer to filter the whole page.</p>
          <div className="hi-scroll"><table className="hi-table"><caption className="sr-only">Buyers with number of awards, average bidders, median discount and single-bidder share</caption><thead><tr><th scope="col">Buyer</th><th scope="col">Awards</th><th scope="col">Avg bidders</th><th scope="col">Median discount</th><th scope="col">Single bidder</th><th scope="col">Trend</th></tr></thead>
            <tbody>{board.map((b) => <tr key={b.buyer}><th scope="row"><button type="button" className="hi-link" onClick={() => set({ buyer: b.buyer })}>{b.buyer}</button></th><td className="mono">{b.awards}</td><td className="mono">{b.avgBidders.toFixed(1)}</td><td className="mono">{b.medianDiscount.toFixed(1)}%</td><td className="mono">{pct(b.singlePct)}</td><td><Spark values={b.spark} /></td></tr>)}</tbody></table></div>
        </section></>)}
      {/* ASSEMBLER FIX: wrap in parens so closing parenthesis matches */}
      {win && (<Block title="Your chances" takeaway={`Your estimated chance on this tender is ${pct(win.low)} to ${pct(win.high)}, based on ${win.n} similar awards ${LEVEL[win.level]}.`} table={<Table caption="Chance of winning" head={['Measure', 'Value']} rows={[['Low', pct(win.low)], ['Best guess', pct(win.probability)], ['High', pct(win.high)], ['Awards used', win.n]]} />}>
        <RangeBar low={win.low} high={win.high} p={win.probability} /><ExplainPanel result={win} explain={explainScore(win)} /></Block>)}
      {tender && <section className="hi-block" aria-label="Similar past awards"><h2 className="hi-h">Similar past awards</h2>{sim.length === 0 ? <p>No similar awards found.</p> : <ul className="hi-sim">{sim.map(({ item, similarity }) => <li key={item.id}><strong>{item.title}</strong> <span className="hi-small">{item.buyerName}, {item.country}, {item.year}</span> <span className="mono">{formatMoney(item.valueUSD)}</span> <span className="hi-small">{pct(similarity)} alike</span></li>)}</ul>}
        <Button as={Link} to={`/eligibility/${tender.id}`} variant="primary">Check if you can bid on this tender</Button></section>}
    </main>
  );
}
