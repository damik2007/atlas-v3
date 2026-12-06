// Purpose: "Your strength card": radar, plain sentence and a table view of the same numbers.
// Imports: @design (Card, Section), ./Radar, ./strength.
import { useState } from 'react';
import { Card } from '@design';
import Radar from './Radar.jsx';
import { strengthAxes, strengthSentence } from './strength.js';

/** @param {{company:object}} props */
export default function StrengthCard({ company }) {
  const [table, setTable] = useState(false);
  const axes = strengthAxes(company);
  return (
    <Card as="aside" aria-label="Your strength card" className="co-strength">
      <h2 className="co-h">Your strength card</h2>
      <p className="co-sentence">{strengthSentence(axes)}</p>
      {table ? (
        <table className="co-table"><caption className="sr-only">Strength scores out of 100</caption><tbody>{axes.map((a) => <tr key={a.label}><th scope="row">{a.label}</th><td className="mono">{Math.round(a.value * 100)}</td></tr>)}</tbody></table>
      ) : <Radar axes={axes} />}
      <button type="button" className="co-link" onClick={() => setTable(!table)} aria-pressed={table}>{table ? 'Show as picture' : 'Show as table'}</button>
      <details className="co-how"><summary>How is this worked out?</summary>
        <ul>
          <li>Money: average turnover on a scale from $10K (0) to $10M (100).</li>
          <li>Experience: past projects, years in business and total project value.</li>
          <li>Certifications: how many you hold, out of 4.</li>
          <li>Reach: local companies plus target countries, out of 6.</li>
          <li>Fit: number of sectors and categories you work in.</li>
        </ul>
      </details>
    </Card>
  );
}
