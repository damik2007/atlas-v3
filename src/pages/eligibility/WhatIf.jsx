// Purpose: What-If simulator. Controls -> whatIf() live. Never touches the stored profile until "Apply to my profile" is confirmed.
// Imports: @design, @engine (whatIf), @data (certifications), ./groups, ./ConfirmDialog.
import { useMemo, useState } from 'react';
import { Card, Stamp, Button, Badge, formatMoney } from '@design';
import { whatIf } from '@engine';
import { certifications } from '@data';
import { buildChanges, savablePatch, STAMP } from './groups.js';
import ConfirmDialog from './ConfirmDialog.jsx';

const avgOf = (t = {}) => (((t?.y1 || 0) + (t?.y2 || 0) + (t?.y3 || 0)) / 3);
const pct = (x) => `${x > 0 ? '+' : ''}${Math.round(x * 100)} points`;

/** @param {{company:object,tender:object,today:Date,awards:object[],onApply:(patch:object)=>void}} p */
export default function WhatIf({ company = {}, tender, today, awards, onApply }) {
  const e = tender.eligibility; const year = today.getFullYear();
  const pastProjects = company?.pastProjects || [];
  const certs = company?.certifications || [];
  const localEntities = company?.localEntityIn || [];
  const have = pastProjects.filter((p) => p.valueUSD >= e.similarProjects.minValueUSD && p.year >= year - e.similarProjects.withinYears).length;
  const initial = { turnover: Math.round(avgOf(company?.turnoverUSD)), years: company?.yearsInBusiness || 0, similar: have, certs, jv: false, local: localEntities.includes(tender.country) };
  const [ctl, setCtl] = useState(initial); const [ask, setAsk] = useState(false);
  const patch = useMemo(() => buildChanges(company, tender, ctl, year), [company, tender, ctl, year]);
  const r = useMemo(() => whatIf(company, tender, patch, { today, awards }), [company, tender, patch, today, awards]);
  const set = (p) => setCtl((c) => ({ ...c, ...p })); const dirty = JSON.stringify(ctl) !== JSON.stringify(initial);
  const maxT = Math.max(e.minAvgTurnoverUSD * 2, initial.turnover * 1.5, 1e5);
  const certChips = certifications.filter((c) => !certs.includes(c.id));
  const names = (ids) => ids.map((id) => r.after.eligibility.checks.find((c) => c.id === id)?.label || id);
  return (
    <Card as="section" aria-labelledby="wi-h" className="el-wi">
      <h2 id="wi-h" className="el-h">What if…?</h2>
      <p className="el-why">Move the controls to see how your result would change. Your saved profile stays untouched.</p>
      <div className="el-grid">
        <label className="el-range"><span>Average turnover: <strong className="mono">{formatMoney(ctl.turnover)}</strong></span><input type="range" min="0" max={maxT} step="50000" value={ctl.turnover} onChange={(ev) => set({ turnover: Number(ev.target.value) })} /></label>
        <label className="el-range"><span>Years in business: <strong className="mono">{ctl.years}</strong></span><input type="range" min="0" max="40" value={ctl.years} onChange={(ev) => set({ years: Number(ev.target.value) })} /></label>
        <label className="el-range"><span>Similar projects: <strong className="mono">{ctl.similar}</strong></span><input type="range" min={have} max={have + 5} value={ctl.similar} onChange={(ev) => set({ similar: Number(ev.target.value) })} /></label>
      </div>
      <div role="group" aria-label="Things you could add">
        {certChips.map((c) => <button key={c.id} type="button" className="el-chip" aria-pressed={ctl.certs.includes(c.id)} title={c.plain} onClick={() => set({ certs: ctl.certs.includes(c.id) ? ctl.certs.filter((x) => x !== c.id) : [...ctl.certs, c.id] })}>Add {c.label}</button>)}
        <button type="button" className="el-chip" aria-pressed={ctl.jv} disabled={!e.jvAllowed} onClick={() => set({ jv: !ctl.jv })}>{e.jvAllowed ? 'Partner via JV' : 'JV not allowed here'}</button>
        <button type="button" className="el-chip" aria-pressed={ctl.local} onClick={() => set({ local: !ctl.local })}>Open a local company in {tender.country}</button>
      </div>
      <div className="el-result" aria-live="polite">
        <div className="el-ba"><Stamp kind={STAMP[r.before.eligibility.verdict]} /><span aria-hidden="true">→</span><Stamp kind={STAMP[r.after.eligibility.verdict]} /></div>
        <p>Score change: <strong className="mono">{pct(r.delta.score / 100)}</strong>. Chance of winning: <strong className="mono">{pct(r.delta.probability)}</strong>.</p>
        {r.delta.newlyPassed.length > 0 && <p className="el-ok">Now passing: {names(r.delta.newlyPassed).join(', ')}.</p>}
        {r.delta.newlyFailed.length > 0 && <p className="el-no">Now failing: {names(r.delta.newlyFailed).join(', ')}.</p>}
        {!dirty && <p className="el-why">No changes yet.</p>}
        {ctl.jv && <Badge tone="info">JV and placeholder projects are not saved to your profile</Badge>}
      </div>
      <div className="el-row"><Button variant="ghost" disabled={!dirty} onClick={() => setCtl(initial)}>Reset</Button><Button variant="secondary" disabled={!dirty} onClick={() => setAsk(true)}>Apply to my profile</Button></div>
      <ConfirmDialog open={ask} title="Save these changes to your profile?" confirmLabel="Yes, update my profile" onCancel={() => setAsk(false)} onConfirm={() => { onApply(savablePatch(patch, ctl, company)); setAsk(false); }}>
        <p>Turnover, years in business, certifications and local company will be saved. A JV partner and extra projects are ideas only, so they are not saved.</p>
      </ConfirmDialog>
    </Card>
  );
}
