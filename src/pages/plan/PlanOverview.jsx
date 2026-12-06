// Purpose: /plan overview. One card per saved tender: verdict, countdown, feasibility, document progress, readiness score.
// Imports: @design, @app, @data, @engine, ./readiness.
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, Card, Stamp, CountdownChip, Badge, EmptyState, Button, DataDisclaimer } from '@design';
import { useCompany, useSaved, useToday, useStore, usePolicyPreview } from '@app';
import { getTender, policyEvents } from '@data';
import { checkEligibility, buildRoadmap, applyPolicy } from '@engine';
import { readiness } from './readiness.js';
import './plan.css';

const STAMP = { eligible: 'eligible', gap: 'gap', not_eligible: 'blocked' };

export default function PlanOverview() {
  const { company } = useCompany(); const { saved } = useSaved(); const today = useToday(); const { includeProposed } = usePolicyPreview(); const lists = useStore((s) => s.checklists);
  const rows = useMemo(() => saved.map(getTender).filter(Boolean).map((t) => {
    const t2 = applyPolicy(t, policyEvents, { today, includeProposed }).tender;
    const e = checkEligibility(company, t, { today, tenderOverride: t2 }); const r = buildRoadmap(t2, company, { today });
    const docs = t.documents.filter((d) => d.mandatory); const ticks = lists[t.id] || {}; const docsDone = docs.filter((d) => ticks[d.id]).length;
    return { t, e, r, docsDone, docsTotal: docs.length, score: readiness({ eligibilityScore: e.score, docsDone, docsTotal: docs.length, feasible: r.feasible, daysShort: r.daysShort }) };
  }).sort((a, b) => a.t.deadline - b.t.deadline || a.t.id.localeCompare(b.t.id)), [saved, company, today, includeProposed, lists]);
  return (
    <main className="pl-page">
      <PageHeader eyebrow="My Plan" title="Your tenders, soonest deadline first" lead="Readiness is the average of three things: your eligibility score, how many papers are ready, and whether the schedule fits." />
      {rows.length === 0 ? <EmptyState title="You have not saved a tender yet" body="Save a tender from Explore and it will show up here with a plan." action={<Button as={Link} to="/explore" variant="primary">Find a tender</Button>} /> : (
        <ul className="pl-cards">{rows.map(({ t, e, r, docsDone, docsTotal, score }) => (
          <li key={t.id}><Card className="pl-card">
            <div className="pl-card-top"><Stamp kind={STAMP[e.verdict]} /><CountdownChip date={t.deadline} /></div>
            <h2 className="pl-h"><Link to={`/plan/${t.id}`}>{t.title}</Link></h2>
            <dl className="pl-dl"><div><dt>Schedule</dt><dd>{r.feasible ? 'Feasible' : `${r.daysShort} days short`}</dd></div><div><dt>Papers ready</dt><dd className="mono">{docsDone} of {docsTotal}</dd></div><div><dt>Readiness</dt><dd><Badge tone={score >= 70 ? 'good' : score >= 40 ? 'warn' : 'bad'}>{score} out of 100</Badge></dd></div></dl>
            <div className="pl-card-act"><Button as={Link} to={`/plan/${t.id}`} variant="primary">Open roadmap</Button><Link to={`/eligibility/${t.id}`}>Check eligibility</Link></div>
          </Card></li>))}</ul>)}
      <DataDisclaimer />
    </main>
  );
}
