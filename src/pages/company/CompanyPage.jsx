// Purpose: My Company (/company). Four-step guided form, preset switcher, live strength card, debounced autosave.
// Imports: @design, @app (useCompany), @data (demoCompanies), ./Steps, ./StrengthCard, ./strength.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, Stepper, Button, DataDisclaimer, Badge } from '@design';
import { useCompany, useAuth } from '@app';
import { demoCompanies } from '@data';
import { Basics, Money, Skills, Experience } from './Steps.jsx';
import StrengthCard from './StrengthCard.jsx';
import { validateCompany } from './strength.js';
import './company.css';

const STEPS = ['Basics', 'Money', 'Skills', 'Experience'];
const PRESETS = [['co-demo', 'Nirmaan Digital (demo)'], ['co-msme', 'Small MSME'], ['co-global', 'Large foreign firm']];

export default function CompanyPage() {
  const { company, setCompany, resetCompany } = useCompany();
  const { user } = useAuth();
  const [draft, setDraft] = useState(company); const [step, setStep] = useState(0); const [saved, setSaved] = useState(false);
  const timer = useRef(null); const first = useRef(true);
  const err = validateCompany(draft); const blocked = Object.keys(err).length > 0;

  const isAnalyst = Boolean(user && (user.email?.includes('aditya') || user.role?.toLowerCase().includes('analyst')));
  const isManager = Boolean(user && (user.email?.includes('ragu') || user.role?.toLowerCase().includes('manager')));
  const isLead = Boolean(!user || user.email?.includes('damik') || user.role?.toLowerCase().includes('lead') || (!isAnalyst && !isManager));

  useEffect(() => {
    if (first.current) { first.current = false; return undefined; }
    if (blocked || isAnalyst) return undefined;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setCompany(draft); setSaved(true); }, 600);
    return () => clearTimeout(timer.current);
  }, [draft]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!saved) return undefined; const t = setTimeout(() => setSaved(false), 2000); return () => clearTimeout(t); }, [saved]);

  const set = (patch) => {
    if (isAnalyst) return;
    if (isManager && (patch.turnoverUSD !== undefined || patch.netWorthUSD !== undefined || patch.yearsInBusiness !== undefined)) {
      return; // financial baseline locked to Executive Lead
    }
    setSaved(false);
    setDraft((d) => ({ ...d, ...patch }));
  };
  const preset = (id) => {
    if (!isLead) return;
    first.current = true;
    resetCompany(id);
    setDraft(demoCompanies[id]);
    setSaved(true);
  };
  const Body = [Basics, Money, Skills, Experience][step];

  return (
    <main className="co-page">
      <PageHeader eyebrow="My Company" title="Tell us who you are" lead="Four short steps. We use your answers to check every tender against your real numbers." />
      {user && (
        <div style={{ margin: '0 0 var(--s-4)', padding: 'var(--s-3) var(--s-4)', background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-2)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--s-2)' }}>
          <div>
            <strong style={{ fontSize: 'var(--fs-1)' }}>
              {isAnalyst ? `Reviewer Mode (${user.name})` : isManager ? `Operational Mode (${user.name})` : `Executive Control (${user.name})`}
            </strong>
            <p style={{ margin: '2px 0 0', fontSize: 'var(--fs-0)', color: 'var(--ink-2)' }}>
              {isAnalyst
                ? 'Senior Bid Analyst: profile parameters are managed by Executive Lead Damik Reddy.'
                : isManager
                ? 'Procurement Manager: operational skills & certificates editable; financial baseline managed by Lead.'
                : 'Head of Company / Executive Lead: full control over company finances, preset benchmarks, and commitments.'}
            </p>
          </div>
          <Badge tone={isLead ? 'good' : isManager ? 'info' : 'neutral'}>
            {user.role || (isLead ? 'Executive Lead' : isManager ? 'Procurement Manager' : 'Bid Analyst')}
          </Badge>
        </div>
      )}
      <div className="co-presets" role="group" aria-label="Load a sample company">{PRESETS.map(([id, l]) => <button key={id} type="button" className="co-chip" aria-pressed={draft.id === id} onClick={() => preset(id)} disabled={!isLead}>{l}</button>)}</div>
      <div className="co-layout">
        <section className="co-form" aria-labelledby="co-step-h">
          <Stepper steps={STEPS} current={step} onChange={setStep} />
          <h2 id="co-step-h" className="co-h">Step {step + 1} of 4: {STEPS[step]}</h2>
          <Body c={draft} set={set} err={err} />
          {blocked && <p className="co-err" role="status">Fix the red notes above and we will save your answers.</p>}
          <div className="co-actions">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</Button>
            {step < 3 ? <Button variant="primary" onClick={() => setStep(step + 1)}>Next: {STEPS[step + 1]}</Button> : <Button variant="primary" as={Link} to="/explore">Find tenders that suit you</Button>}
            <span className="co-saved" aria-live="polite">{saved ? 'Saved' : ''}</span>
          </div>
        </section>
        <StrengthCard company={draft} />
      </div>
      <DataDisclaimer />
    </main>
  );
}
