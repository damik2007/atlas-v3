// CountryRules: "Rules you should know here". Runs explainLaws over the country's open tenders, counts how often each clause
// applies, and shows the top 6 as plain-language cards with glossary terms highlighted and the "Illustrative summary" label.
import { useMemo } from 'react';
import { explainLaws } from '@engine';
import { Badge, Card, EmptyState } from '@design';
import Termify from '../explore/Termify.jsx';

/** @param {{tenders:object[], today:Date}} p */
export default function CountryRules({ tenders, today }) {
  const top = useMemo(() => {
    const by = new Map();
    tenders.slice(0, 40).forEach((t) => {
      explainLaws(t, { today }).forEach((r) => {
        const e = by.get(r.clause.id) || { clause: r.clause, count: 0, actions: r.actionItems };
        e.count += 1;
        by.set(r.clause.id, e);
      });
    });
    return [...by.values()].sort((a, b) => b.count - a.count || (a.clause.id < b.clause.id ? -1 : 1)).slice(0, 6);
  }, [tenders, today]);

  if (!top.length) return <EmptyState title="No rules to show yet" body="Rules appear here when there are open tenders in this country." />;
  return (
    <ul className="d4-grid">
      {top.map(({ clause, count, actions }) => (
        <li key={clause.id}>
          <Card as="article">
            <div className="d4-row"><Badge tone="info">Illustrative summary</Badge><span className="d4-meta">{clause.framework}</span></div>
            <h3>{clause.title}</h3>
            <p><Termify text={clause.plain} /></p>
            <p className="d4-meta">Applies to {count} {count === 1 ? 'tender' : 'tenders'} here.</p>
            {actions && actions.length ? <ul className="d4-actions-list">{actions.slice(0, 2).map((a) => <li key={a}>{a}</li>)}</ul> : null}
            <p className="d4-fine">{clause.disclaimer}</p>
          </Card>
        </li>
      ))}
    </ul>
  );
}
