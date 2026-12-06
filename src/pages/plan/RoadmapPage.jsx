// Purpose: /plan/:tenderId. Header strip, shorten list, policy re-plan banner, Map / List tabs, side sheet, exports.
// Imports: @design, @app (company, today, store for done-state), @data, @engine, ./MetroMap, ./ListView, ./StepSheet, exports.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { PageHeader, Badge, Button, EmptyState, AlertBanner, DataDisclaimer } from '@design';
import { useCompany, useToday, useStore, usePolicyPreview } from '@app';
import { getTender, policyEvents, getClause } from '@data';
import { buildRoadmap, applyPolicy } from '@engine';
import MetroMap from './MetroMap.jsx';
import ListView from './ListView.jsx';
import StepSheet from './StepSheet.jsx';
import { toCsv } from './csv.js';
import { buildIcs } from './ics.js';
import { downloadText } from './download.js';
import './plan.css';

/** Flags steps that are new or longer than in the plan made without policy changes. */
export function markPolicyChanges(now, before) {
  const old = Object.fromEntries(before.steps.map((s) => [s.id, s]));
  return now.steps.map((s) => ({ ...s, changedByPolicy: s.changedByPolicy ?? (!old[s.id] || old[s.id].durationDays !== s.durationDays) }));
}

export default function RoadmapPage({ id }) {
  const tender = getTender(id); const { company } = useCompany(); const today = useToday(); const { includeProposed } = usePolicyPreview();
  const key = `plan:${id}`; const done = useStore((s) => s.checklists[key]) || {}; const toggle = useStore((s) => s.toggleChecklist);
  const [tab, setTab] = useState(() => (typeof window !== 'undefined' && window.matchMedia?.('(max-width:639px)').matches ? 'list' : 'map'));
  const [sel, setSel] = useState(null); const [w, setW] = useState(960); const box = useRef(null);
  useEffect(() => { const el = box.current; if (!el || typeof ResizeObserver === 'undefined') return undefined; const ro = new ResizeObserver(([e]) => setW(Math.max(720, Math.floor(e.contentRect.width)))); ro.observe(el); return () => ro.disconnect(); }, [tab]);
  const plan = useMemo(() => {
    if (!tender) return null;
    const { tender: t2, applied } = applyPolicy(tender, policyEvents, { today, includeProposed });
    const now = buildRoadmap(t2, company, { today }); const old = buildRoadmap(tender, company, { today });
    const steps = markPolicyChanges(now, old);
    return { ...now, steps, ids: [...new Set(applied.map((a) => a.eventId))], changed: steps.filter((s) => s.changedByPolicy).length };
  }, [tender, company, today, includeProposed]);
  if (!tender) return <main className="pl-page"><EmptyState title="We could not find that tender" body="Pick one of your saved tenders to see its plan." action={<Button as={Link} to="/plan" variant="primary">Back to My Plan</Button>} /></main>;
  const step = plan.steps.find((s) => s.id === sel) || null; const shorten = plan.steps.filter((s) => s.critical).sort((a, b) => b.durationDays - a.durationDays || a.id.localeCompare(b.id)).slice(0, 3);
  const doneCount = plan.steps.filter((s) => done[s.id]).length; const tg = (sid) => toggle(key, sid);
  const exportCsv = () => downloadText(`plan-${id}.csv`, toCsv(['Step', 'Lane', 'Start', 'Finish by', 'Days', 'Critical path', 'Done', 'Needs first'], plan.steps.map((s) => [s.title, s.lane, format(s.start, 'yyyy-MM-dd'), format(s.end, 'yyyy-MM-dd'), s.durationDays, s.critical ? 'Yes' : 'No', done[s.id] ? 'Yes' : 'No', s.dependsOn.join(' ')])), 'text/csv;charset=utf-8');
  const exportIcs = () => downloadText(`plan-${id}.ics`, buildIcs(tender, plan.steps), 'text/calendar;charset=utf-8');
  return (
    <main className="pl-page">
      <PageHeader eyebrow="Your roadmap" title={tender.title} lead="Each station is one job. Finish them left to right and you submit in time." />
      <div className="pl-strip" role="group" aria-label="Plan summary">
        <p><span>Submit by</span><strong className="mono">{format(plan.submitBy, 'd MMM yyyy')}</strong></p>
        <p><span>Working days needed</span><strong className="mono">{plan.totalWorkingDays}</strong></p>
        <p><span>Progress</span><strong className="mono">{doneCount} of {plan.steps.length} done</strong></p>
        <Badge tone={plan.feasible ? 'good' : 'bad'}>{plan.feasible ? 'Feasible: enough time' : `${plan.daysShort} days short`}</Badge>
      </div>
      {plan.changed > 0 && plan.ids.length > 0 && <AlertBanner events={policyEvents.filter((e) => plan.ids.includes(e.id))}>{plan.changed} step{plan.changed > 1 ? 's are' : ' is'} new or longer than before because of {plan.ids.join(', ')}.</AlertBanner>}
      {shorten.length > 0 && <aside className="pl-short"><h2 className="pl-h">What can I shorten?</h2><p className="pl-crit">If any of these slips, you miss the deadline.</p><ol>{shorten.map((s) => <li key={s.id}><button type="button" className="pl-more" onClick={() => setSel(s.id)}>{s.title}</button> <span className="mono">{s.durationDays} days</span></li>)}</ol></aside>}
      <div className="pl-bar no-print">
        <div role="tablist" aria-label="Roadmap view">{[['map', 'Map'], ['list', 'List view']].map(([k, l]) => <button key={k} role="tab" type="button" aria-selected={tab === k} className="pl-tab" onClick={() => setTab(k)}>{l}</button>)}</div>
        <div className="pl-ex"><Button variant="secondary" onClick={exportIcs}>Add steps to my calendar (.ics)</Button><Button variant="secondary" onClick={() => window.print()}>Print or save as PDF</Button><Button variant="secondary" onClick={exportCsv}>Download checklist (CSV)</Button></div>
      </div>
      <div className="pl-body">
        <div className={tab === 'map' ? 'pl-map' : 'pl-map pl-off'} data-tour="roadmap" ref={box}><div className="pl-scroll"><MetroMap steps={plan.steps} today={today} deadline={plan.submitBy} width={w} done={done} selected={sel} onSelect={setSel} /></div></div>
        <div className={tab === 'list' ? 'pl-listwrap' : 'pl-listwrap pl-off-screen'}><ListView steps={plan.steps} done={done} onToggle={tg} onSelect={setSel} /></div>
        <StepSheet step={step} steps={plan.steps} done={!!done[sel]} onToggle={() => tg(sel)} onClose={() => setSel(null)} clauseTitles={(step?.clauseIds || []).map((c) => getClause(c)?.title).filter(Boolean)} />
      </div>
      <div className="pl-foot no-print"><Button as={Link} to={`/eligibility/${id}`} variant="ghost">Back to eligibility</Button><Button as={Link} to="/history" variant="primary">See what winners bid</Button></div>
      <DataDisclaimer />
    </main>
  );
}
