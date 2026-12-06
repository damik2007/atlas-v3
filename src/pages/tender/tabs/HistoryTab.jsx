// HistoryTab: five similar past awards (winner class, discount, bidders), the win probability and the price guide,
// each with an ExplainPanel ("Why?") fed by the engine result.
import { useMemo } from 'react';
import { awards } from '@data';
import { estimateWinProbability, priceGuide, similarTenders } from '@engine';
import { Card, EmptyState, ExplainPanel, MoneyText } from '@design';
import { formatMoney } from '@design/format';
import { sectorLabel } from '../../explore/shared.js';

const CLASS_WORD = { large: 'Large firm', mid: 'Mid-size firm', msme: 'Small firm', foreign: 'Foreign firm' };
const LEVEL_WORD = { segment: 'the same sector, country and size', country_category: 'the same country and kind of work', category: 'the same kind of work', global: 'all past awards' };

/** @param {{tender:object, company:object}} p */
export default function HistoryTab({ tender, company }) {
  const similar = useMemo(() => similarTenders(tender, awards, 5), [tender]);
  const win = useMemo(() => estimateWinProbability(tender, awards, company), [tender, company]);
  const price = useMemo(() => priceGuide(tender, awards), [tender]);
  return (
    <div className="d4-stack">
      <section>
        <h2>Similar past awards</h2>
        {similar.length ? (
          <table className="d4-table">
            <caption className="d4-sr-only">Five similar past awards</caption>
            <thead><tr><th scope="col">Award</th><th scope="col">Year</th><th scope="col">Winner</th><th scope="col">Discount</th><th scope="col">Bidders</th></tr></thead>
            <tbody>
              {similar.map(({ item, similarity }) => (
                <tr key={item.id}>
                  <th scope="row">{item.title}<small className="d4-why-text">{sectorLabel(item.sector)} · {Math.round(similarity * 100)}% alike · <MoneyText usd={item.valueUSD} compact /></small></th>
                  <td>{item.year}</td><td>{CLASS_WORD[item.winnerClass] || item.winnerClass}</td><td>{item.winningDiscountPct}%</td><td>{item.bidders}{item.singleBidder ? ' (one bid only)' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <EmptyState title="No similar past awards" body="We have no past results close to this tender." />}
      </section>
      <div className="d4-grid">
        <Card as="section">
          <h2>Chance of winning</h2>
          <p className="d4-big">{Math.round(win.probability * 100)}%</p>
          <p className="d4-meta">Likely between {Math.round(win.low * 100)}% and {Math.round(win.high * 100)}%, from {win.n} past awards of {LEVEL_WORD[win.level] || win.level}.</p>
          <ExplainPanel result={win} />
        </Card>
        <Card as="section">
          <h2>Price guide</h2>
          <p className="d4-big">{formatMoney(price.suggested.mid, { compact: true })}</p>
          <p className="d4-meta">Usual range {formatMoney(price.suggested.low, { compact: true })} to {formatMoney(price.suggested.high, { compact: true })}. Winning bids were typically {price.p50}% under the buyer estimate (middle value), from {price.n} awards.</p>
          <p>{price.note}</p>
          <ExplainPanel result={price} />
        </Card>
      </div>
    </div>
  );
}
