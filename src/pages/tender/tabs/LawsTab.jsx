// LawsTab: explainLaws for this tender. Each rule shows why it applies ("Because: ..."), action items, and any policy that touched it.
// Easy words ON shows the plain text only; OFF shows plain text first and the technical wording underneath.
import { useMemo } from 'react';
import { policyEvents } from '@data';
import { explainLaws } from '@engine';
import { Badge, Card, EmptyState } from '@design';
import Termify from '../../explore/Termify.jsx';
import { useEasy } from '../../explore/appAdapter.js';
import { describeMatch } from '../../explore/shared.js';

/** @param {{tender:object, today:Date}} p */
export default function LawsTab({ tender, today }) {
  const easy = useEasy();
  const laws = useMemo(() => explainLaws(tender, { today, policyEvents }), [tender, today]);
  if (!laws.length) return <EmptyState title="No rules found for this tender" body="No rule in our sample set applies to it. Always read the tender document itself." />;
  return (
    <ul className="d4-stack">
      {laws.map(({ clause, matched, actionItems, touchedByPolicy }) => (
        <li key={clause.id}>
          <Card as="article">
            <div className="d4-row">
              <Badge tone="info">Illustrative summary</Badge>
              <span className="d4-meta">{clause.framework}</span>
              {touchedByPolicy.length ? <Badge tone="accent">Touched by {touchedByPolicy.join(', ')}</Badge> : null}
            </div>
            <h3>{clause.title}</h3>
            <p><Termify text={clause.plain} /></p>
            {!easy ? <details className="d4-why"><summary>Technical wording</summary><p>{clause.technical}</p></details> : null}
            {matched.length ? (
              <>
                <h4>Because:</h4>
                <ul>{matched.map((m, i) => <li key={i}>{describeMatch(m)}</li>)}</ul>
              </>
            ) : null}
            {actionItems.length ? (
              <>
                <h4>What to do</h4>
                <ul>{actionItems.map((a) => <li key={a}>{a}</li>)}</ul>
              </>
            ) : null}
            <p className="d4-fine">{clause.disclaimer}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}
