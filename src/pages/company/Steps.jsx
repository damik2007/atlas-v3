// Purpose: the four form steps of My Company (Basics, Money, Skills, Experience). Pure form pieces; state lives in CompanyPage.
// Imports: @design (Input, Term, Button), @data (sectors, certifications, countries), ./strength.
import { useState } from 'react';
import { Input, Term, Button, formatMoney } from '@design';
import { sectors, certifications, countries } from '@data';
import { avgTurnover } from './strength.js';

const num = (v) => (v === '' ? 0 : Number(v));
const Chip = ({ on, onClick, children, title }) => <button type="button" className="co-chip" aria-pressed={on} onClick={onClick} title={title}>{children}</button>;
const toggle = (list = [], id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

/** @param {{c:object,set:(p:object)=>void,err:object}} p */
export function Basics({ c, set, err }) {
  const localEntityIn = c.localEntityIn || [];
  return (
    <div className="co-grid">
      <Input label="Company name" value={c.name || ''} onChange={(e) => set({ name: e.target.value })} error={err.name} />
      <label className="co-field"><span>Home country</span><select value={c.country || 'IN'} onChange={(e) => set({ country: e.target.value })}>{countries.map((k) => <option key={k.code} value={k.code}>{k.name}</option>)}</select></label>
      <Input label="Years in business" type="number" min="0" value={c.yearsInBusiness ?? 0} onChange={(e) => set({ yearsInBusiness: num(e.target.value) })} error={err.yearsInBusiness} />
      <Input label="Employees" type="number" min="1" value={c.employees ?? 1} onChange={(e) => set({ employees: num(e.target.value) })} error={err.employees} />
      <fieldset className="co-field"><legend>Are you a small business (<Term id="MSME">MSME</Term>)?</legend>
        <Chip on={Boolean(c.isMSME)} onClick={() => set({ isMSME: true })}>Yes</Chip> <Chip on={!c.isMSME} onClick={() => set({ isMSME: false })}>No</Chip></fieldset>
      <fieldset className="co-field"><legend>Countries where you have a registered local company</legend>
        {countries.map((k) => <Chip key={k.code} on={localEntityIn.includes(k.code)} onClick={() => set({ localEntityIn: toggle(localEntityIn, k.code) })}>{k.name}</Chip>)}</fieldset>
    </div>
  );
}

/** Money step with live average turnover. */
export function Money({ c, set, err }) {
  const t = (c.turnoverUSD && typeof c.turnoverUSD === 'object') ? c.turnoverUSD : { y1: 0, y2: 0, y3: 0 };
  const setT = (k, v) => set({ turnoverUSD: { ...t, [k]: num(v) } });
  return (
    <div className="co-grid">
      <Input label="Turnover, latest year (USD)" type="number" min="0" value={t.y1 ?? 0} onChange={(e) => setT('y1', e.target.value)} error={err.y1} />
      <Input label="Turnover, one year before (USD)" type="number" min="0" value={t.y2 ?? 0} onChange={(e) => setT('y2', e.target.value)} error={err.y2} />
      <Input label="Turnover, two years before (USD)" type="number" min="0" value={t.y3 ?? 0} onChange={(e) => setT('y3', e.target.value)} error={err.y3} />
      <p className="co-readout" aria-live="polite">Average <Term id="turnover">turnover</Term>: <strong className="mono">{formatMoney(avgTurnover(t))}</strong></p>
      <Input label="Net worth (USD)" hint="What you own minus what you owe." type="number" min="0" value={c.netWorthUSD ?? 0} onChange={(e) => set({ netWorthUSD: num(e.target.value) })} error={err.netWorthUSD} />
      <Input label="Bid capacity (USD)" hint="The biggest contract you could take on." type="number" min="0" value={c.bidCapacityUSD ?? 0} onChange={(e) => set({ bidCapacityUSD: num(e.target.value) })} error={err.bidCapacityUSD} />
    </div>
  );
}

/** Skills step: chips for sectors, categories, certifications. */
export function Skills({ c, set }) {
  const cSectors = c.sectors || [];
  const cCategories = c.categories || [];
  const cCerts = c.certifications || [];
  return (
    <div className="co-grid">
      <fieldset className="co-field"><legend>Sectors you work in</legend>{sectors.map((s) => <Chip key={s.id} on={cSectors.includes(s.id)} onClick={() => set({ sectors: toggle(cSectors, s.id) })}>{s.label}</Chip>)}</fieldset>
      <fieldset className="co-field"><legend>What you sell</legend>{[['works', 'Building works'], ['goods', 'Goods'], ['services', 'Services'], ['consultancy', 'Consultancy']].map(([id, l]) => <Chip key={id} on={cCategories.includes(id)} onClick={() => set({ categories: toggle(cCategories, id) })}>{l}</Chip>)}</fieldset>
      <fieldset className="co-field"><legend>Certifications you hold</legend>{certifications.map((k) => <Chip key={k.id} title={k.plain} on={cCerts.includes(k.id)} onClick={() => set({ certifications: toggle(cCerts, k.id) })}>{k.label}</Chip>)}
        <p className="co-hint">Tap a certificate to learn what it proves: hover or long-press.</p></fieldset>
    </div>
  );
}

const blank = { title: '', valueUSD: 0, sector: 'it_software', country: 'IN', year: new Date().getFullYear(), buyerType: 'government' };
/** Experience step: add and remove past projects, pick target countries. */
export function Experience({ c, set }) {
  const pastProjects = c.pastProjects || [];
  const targetCountries = c.targetCountries || [];
  const [d, setD] = useState(blank); const [msg, setMsg] = useState('');
  const add = () => { if (!d.title.trim() || !(d.valueUSD > 0)) { setMsg('Give the project a title and a value above zero.'); return; } setMsg(''); set({ pastProjects: [...pastProjects, { ...d, title: d.title.trim() }] }); setD(blank); };
  return (
    <div>
      <ul className="co-projects">{pastProjects.length === 0 && <li>No projects yet. Add your biggest ones below.</li>}
        {pastProjects.map((p, i) => <li key={`${p.title}-${i}`}><span><strong>{p.title}</strong> <span className="mono">{formatMoney(p.valueUSD)}</span>, {p.country}, {p.year}</span> <Button variant="ghost" aria-label={`Remove ${p.title}`} onClick={() => set({ pastProjects: pastProjects.filter((_, j) => j !== i) })}>Remove</Button></li>)}</ul>
      <div className="co-grid">
        <Input label="Project title" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
        <Input label="Value (USD)" type="number" min="0" value={d.valueUSD} onChange={(e) => setD({ ...d, valueUSD: num(e.target.value) })} />
        <label className="co-field"><span>Sector</span><select value={d.sector} onChange={(e) => setD({ ...d, sector: e.target.value })}>{sectors.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label className="co-field"><span>Country</span><select value={d.country} onChange={(e) => setD({ ...d, country: e.target.value })}>{countries.map((k) => <option key={k.code} value={k.code}>{k.name}</option>)}</select></label>
        <Input label="Year" type="number" value={d.year} onChange={(e) => setD({ ...d, year: num(e.target.value) })} />
        <label className="co-field"><span>Buyer type</span><select value={d.buyerType} onChange={(e) => setD({ ...d, buyerType: e.target.value })}><option value="government">Government</option><option value="corporate">Corporate</option><option value="multilateral">Multilateral</option></select></label>
      </div>
      {msg && <p role="alert" className="co-err">{msg}</p>}
      <Button variant="secondary" onClick={add}>Add this project</Button>
      <fieldset className="co-field"><legend>Countries you want to bid in</legend>{countries.map((k) => <Chip key={k.code} on={targetCountries.includes(k.code)} onClick={() => set({ targetCountries: toggle(targetCountries, k.code) })}>{k.name}</Chip>)}</fieldset>
    </div>
  );
}
