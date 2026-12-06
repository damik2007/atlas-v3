// Purpose: Eligibility verdict page (/eligibility/:tenderId): stamp, checklist, policy before/after, What-If, Gap Closer, Why panel.
// Imports: @design, @app, @data, @engine, motion, ./CheckList, ./PolicyRecheck, ./WhatIf, ./GapCloser, ./groups.
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { PageHeader, Stamp, Button, EmptyState, ExplainPanel, CountdownChip, DataDisclaimer } from '@design';
import { useCompany, useSaved, useToday, useImpact, usePolicyPreview } from '@app';
import { getTender, awards, policyEvents } from '@data';
import { checkEligibility, closeGaps, applyPolicy, explainScore } from '@engine';
import CheckList from './CheckList.jsx';
import PolicyRecheck from './PolicyRecheck.jsx';
import WhatIf from './WhatIf.jsx';
import GapCloser from './GapCloser.jsx';
import { STAMP, verdictSentence } from './groups.js';
import './eligibility.css';

function Ring({ score }) {
  const r = 34; const c = 2 * Math.PI * r;
  return <svg viewBox="0 0 90 90" className="el-ring" role="img" aria-label={`Score ${score} out of 100`}><circle cx="45" cy="45" r={r} fill="none" stroke="var(--line)" strokeWidth="8" /><circle cx="45" cy="45" r={r} fill="none" stroke="var(--accent)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} transform="rotate(-90 45 45)" /><text x="45" y="50" textAnchor="middle" fontSize="20" fill="var(--ink)" className="mono">{score}</text></svg>;
}

export default function EligibilityPage() {
  const { tenderId } = useParams(); const tender = getTender(tenderId);
  const { company, setCompany } = useCompany(); const { saved, toggleSaved } = useSaved(); const today = useToday();
  const { includeProposed, setPolicyPreviewProposed } = usePolicyPreview(); const impact = useImpact(); const reduce = useReducedMotion();
  const [applyOn, setApplyOn] = useState(true);
  const calc = useMemo(() => {
    if (!tender) return null;
    const before = checkEligibility(company, tender, { today });
    const t2 = applyPolicy(tender, policyEvents, { today, includeProposed }).tender;
    const after = checkEligibility(company, tender, { today, tenderOverride: t2 });
    const live = applyOn ? after : before; const tt = applyOn ? t2 : tender;
    return { before, after, live, gaps: closeGaps(company, tt, { today }) };
  }, [tender, company, today, includeProposed, applyOn]);

  if (!tender) return <main className="el-page"><EmptyState title="We could not find that tender" body="The link may be old, or the tender may have been removed." action={<Button as={Link} to="/explore" variant="primary">Browse tenders</Button>} /></main>;
  const { before, after, live, gaps = [] } = calc; const closed = tender.status === 'closed';
  const safeGaps = gaps || [];
  const blocked = live.verdict === 'not_eligible'; const fixed = safeGaps.filter((g) => g?.options?.[0]?.type !== 'not_fixable');
  return (
    <main className="el-page">
      <PageHeader eyebrow="Can you bid?" title={tender.title} lead={closed ? 'This tender has closed. The result below is for learning only.' : verdictSentence(live)} />
      <div className="el-hero" data-tour="eligibility-stamp">
        <motion.div initial={reduce ? false : { scale: 1.8, opacity: 0, rotate: -10 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 420, damping: 22 }}><Stamp kind={STAMP[live.verdict]} rotate /></motion.div>
        <Ring score={live.score} /><CountdownChip date={tender.deadline} />
      </div>
      {blocked && (
        <section className="el-kind" aria-label="Why you are blocked">
          <h2 className="el-h">This one is not open to you yet</h2>
          {safeGaps.filter((g) => g?.options?.[0]?.type === 'not_fixable').map((g) => <p key={g.checkId}>{g.options?.[0]?.note || ''}</p>)}
          <Button as={Link} to={`/explore?sector=${tender.sector}&category=${tender.category}`} variant="primary">Find similar tenders you can bid on</Button>
        </section>
      )}
      <CheckList checks={live.checks} gaps={safeGaps} daysToDeadline={tender.daysToDeadline} />
      {fixed.length > 0 && <GapCloser gaps={safeGaps} daysToDeadline={tender.daysToDeadline} />}
      <PolicyRecheck before={before} after={after} entry={impact.byTender[tender.id]} events={policyEvents} applyOn={applyOn} setApplyOn={setApplyOn} includeProposed={includeProposed} setIncludeProposed={setPolicyPreviewProposed} />
      {!closed && <WhatIf company={company} tender={tender} today={today} awards={awards} onApply={setCompany} />}
      <div data-tour="why-panel"><ExplainPanel result={live} explain={explainScore(live)} /></div>
      <div className="el-row el-foot">
        <Button as={Link} to={`/plan/${tender.id}`} variant="primary">Build my plan</Button>
        <Button variant="secondary" onClick={() => toggleSaved(tender.id)} aria-pressed={saved.includes(tender.id)}>{saved.includes(tender.id) ? 'Saved. Remove' : 'Save tender'}</Button>
        <Button as={Link} to={`/tender/${tender.id}`} variant="ghost">Back to tender</Button>
      </div>
      <DataDisclaimer />
    </main>
  );
}
