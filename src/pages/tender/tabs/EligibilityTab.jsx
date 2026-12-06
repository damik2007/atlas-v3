// EligibilityTab: compact table of checkEligibility checks. Each result has an icon AND a word (Pass, Gap, Fail) plus the reason,
// which is the "Why?" path for the verdict. Links to the full eligibility page (Part 5).
import { Link } from 'react-router-dom';
import { AlertTriangle, Check, X } from 'lucide-react';
import { Button, Stamp } from '@design';
import { VERDICT_WORD, verdictStamp } from '../../explore/shared.js';

const MARK = {
  pass: { icon: Check, word: 'Pass' },
  gap: { icon: AlertTriangle, word: 'Gap' },
  fail: { icon: X, word: 'Fail' },
};

/** @param {{tender:object, eligibility:object, closed:boolean}} p */
export default function EligibilityTab({ tender, eligibility, closed }) {
  return (
    <div className="d4-stack">
      <p className="d4-row"><Stamp kind={verdictStamp(eligibility.verdict)} /> <span>{VERDICT_WORD[eligibility.verdict]} · score {eligibility.score} out of 100</span></p>
      <table className="d4-table">
        <caption className="d4-sr-only">Eligibility checks for this tender</caption>
        <thead><tr><th scope="col">Check</th><th scope="col">The tender asks</th><th scope="col">Your company</th><th scope="col">Result</th></tr></thead>
        <tbody>
          {eligibility.checks.map((c) => {
            const m = MARK[c.status];
            const Icon = m.icon;
            return (
              <tr key={c.id}>
                <th scope="row">{c.label}<small className="d4-why-text">{c.why}</small></th>
                <td>{c.required}</td>
                <td>{c.actual}</td>
                <td><span className={`d4-mark d4-mark-${c.status}`}><Icon size={16} aria-hidden="true" /> {m.word}</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!closed ? <Button as={Link} to={`/eligibility/${tender.id}`} variant="secondary">Open the full eligibility check</Button> : null}
    </div>
  );
}
