/**
 * Data package tests. Run: npx vitest run src/data
 * Covers: validateAll(), barrel shape, counts, determinism of the generator, and the demo story
 * (a match, a gap, a block, and policy flips for the demo company), checked with a small rule-of-thumb eligibility test.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as data from '../index.js';
import { rawTenders } from '../loader.js';

const { tenders, awards, clauses, policyEvents, glossary, demoCompanies, countries } = data;
const co = demoCompanies[0];
const avgTurnover = (c) => (c.turnoverUSD.y1 + c.turnoverUSD.y2 + c.turnoverUSD.y3) / 3;
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const setp = (o, p, v) => { const ks = p.split('.'); let a = o; for (const k of ks.slice(0, -1)) a = a[k]; a[ks.at(-1)] = v; };
const inScope = (t, s) => (!s.country || t.country === s.country) && (!s.sector || t.sector === s.sector) && (!s.category || t.category === s.category) && (!s.method || t.method === s.method);
function applyEvent(t, e) {
  const c = structuredClone(t);
  for (const fx of e.effects) if (inScope(c, fx.scope)) {
    const cur = get(c, fx.path);
    setp(c, fx.path, fx.op === 'set' ? fx.value : fx.op === 'multiply' ? cur * fx.value : [...new Set([...(cur || []), ...fx.value])]);
  }
  return c;
}
/** Simple pass/fail used only for demo-story checks (the real maths lives in @engine). */
function reasons(c, t) {
  const e = t.eligibility, r = [];
  if (avgTurnover(c) < e.minAvgTurnoverUSD) r.push('turnover');
  if (c.yearsInBusiness < e.minYearsInBusiness) r.push('years');
  if (c.pastProjects.filter(p => p.valueUSD >= e.similarProjects.minValueUSD).length < e.similarProjects.count) r.push('similar');
  if (e.requiredCertifications.some(x => !c.certifications.includes(x))) r.push('certs');
  if (e.allowedCountries && !e.allowedCountries.includes(c.country)) r.push('country');
  if (e.requiresLocalEntity && !c.localEntityIn.includes(t.country)) r.push('entity');
  if (c.netWorthUSD < e.minNetWorthUSD) r.push('networth');
  if (t.valueUSD > c.bidCapacityUSD) r.push('capacity');
  return r;
}
const passes = (c, t) => reasons(c, t).length === 0;
const byId = (id) => rawTenders.find(t => t.id === id);

describe('barrel and validation', () => {
  it('exports exactly the contract names', () => {
    expect(Object.keys(data).sort()).toEqual(['awards', 'certifications', 'clauses', 'countByCountry', 'countries', 'demoCompanies', 'getClause', 'getCountry', 'getToday', 'getTender', 'glossary', 'policyEvents', 'sectors', 'tenders', 'tendersByCountry', 'validateAll'].sort());
  });
  it('validateAll is ok', () => {
    const r = data.validateAll();
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.stats.tenders).toBe(300);
  });
  it('lookups work', () => {
    expect(data.getTender('TND-IN-0001').country).toBe('IN');
    expect(data.getCountry('KE').name).toBe('Kenya');
    expect(data.getClause('CL-IN-MSME-01').version).toBe('v2');
    expect(data.tendersByCountry('IN').length).toBeGreaterThan(50);
    const counts = data.countByCountry();
    expect(Object.keys(counts)).toHaveLength(42);
    expect(Math.min(...Object.values(counts))).toBeGreaterThanOrEqual(3);
    expect(Object.values(data.countByCountry(t => t.status === 'closed')).reduce((a, b) => a + b, 0)).toBe(24);
  });
  it('resolves dates relative to today', () => {
    const t = data.getTender('TND-IN-0003');
    expect(t.deadline.getTime() - data.getToday().getTime()).toBe(6 * 86400000);
    expect(t.status).toBe('closing_soon');
    expect(t.publishedOn < data.getToday()).toBe(true);
  });
});

describe('counts and shape', () => {
  it('has the contract volumes', () => {
    expect(countries).toHaveLength(42);
    expect(tenders).toHaveLength(300);
    expect(awards).toHaveLength(800);
    expect(clauses).toHaveLength(60);
    expect(policyEvents).toHaveLength(40);
    expect(glossary.length).toBeGreaterThanOrEqual(60);
    expect(demoCompanies.map(c => c.id)).toEqual(['co-demo', 'co-msme', 'co-global']);
  });
  it('has at least 6 tenders closing in under 10 days and about 8% closed', () => {
    expect(tenders.filter(t => t.daysToDeadline >= 1 && t.daysToDeadline < 10).length).toBeGreaterThanOrEqual(6);
    expect(tenders.filter(t => t.status === 'closed')).toHaveLength(24);
  });
  it('has the required glossary terms', () => {
    const names = new Set(glossary.flatMap(g => [g.term.toLowerCase(), ...g.aliases.map(a => a.toLowerCase())]));
    for (const w of ['tender', 'bid', 'emd', 'bid security', 'performance security', 'qcbs', 'l1', 'ld', 'turnover', 'net worth', 'jv', 'consortium', 'msme', 'udyam', 'pre-bid meeting', 'corrigendum', 'technical bid', 'financial bid', 'eoi', 'rfp', 'rfq', 'espd', 'sam', 'set-aside', 'standstill', 'debarment', 'in-country value', 'past performance', 'similar work', 'e-procurement', 'bid validity']) expect(names.has(w), w).toBe(true);
  });
  it('clauses: 50 active, 10 superseded, 10 v2 with predecessors', () => {
    expect(clauses.filter(c => c.status === 'active')).toHaveLength(50);
    const v2 = clauses.filter(c => c.version === 'v2');
    expect(v2).toHaveLength(10);
    for (const c of v2) expect(data.getClause(c.supersedes).status).toBe('superseded');
  });
  it('policy events: 26 active, 9 proposed, 5 repealed, 30 with effects, 5+ recent, 18+ countries', () => {
    const n = (s) => policyEvents.filter(e => e.status === s).length;
    expect([n('active'), n('proposed'), n('repealed')]).toEqual([26, 9, 5]);
    expect(policyEvents.filter(e => e.effects.length)).toHaveLength(30);
    expect(policyEvents.filter(e => e.publishedDaysAgo <= 10).length).toBeGreaterThanOrEqual(5);
    const cs = new Set(policyEvents.map(e => e.country));
    expect(cs.size).toBeGreaterThanOrEqual(18);
    expect(cs.has('EU') && cs.has('WB')).toBe(true);
  });
  it('no fake deep links in any source', () => {
    for (const t of tenders) expect(new URL(t.source.url).pathname).toBe('/');
    for (const e of policyEvents) expect(new URL(e.source.url).pathname).toBe('/');
  });
});

describe('generator', () => {
  it('is byte-identical on re-run', () => {
    const dir = path.resolve(import.meta.dirname, '..', 'generated');
    const files = ['tenders.generated.json', 'awards.json'];
    const before = files.map(f => fs.readFileSync(path.join(dir, f), 'utf8'));
    execFileSync('node', [path.resolve(import.meta.dirname, '..', '..', '..', 'scripts', 'generate-data.mjs')], { stdio: 'pipe' });
    const after = files.map(f => fs.readFileSync(path.join(dir, f), 'utf8'));
    expect(after).toEqual(before);
  });
  it('awards differ by segment', () => {
    const share = (arr, f) => arr.filter(f).length / arr.length;
    const inGoods = awards.filter(a => a.country === 'IN' && a.category === 'goods' && a.valueUSD < 5e5);
    expect(inGoods.length).toBeGreaterThanOrEqual(8);
    expect(share(inGoods, a => a.winnerClass === 'msme')).toBeGreaterThan(share(awards, a => a.winnerClass === 'msme') + 0.2);
    const mdb = awards.filter(a => a.buyerType === 'multilateral' && a.category === 'works');
    expect(share(mdb, a => a.winnerClass === 'foreign')).toBeGreaterThan(share(awards, a => a.winnerClass === 'foreign'));
    const rate = (cc) => { const a = awards.filter(x => x.country === cc); return share(a, x => x.singleBidder); };
    expect(Math.max(rate('SA'), rate('AE')) - Math.min(rate('GB'), rate('DE'))).toBeGreaterThan(0.1);
    expect(awards.some(a => a.winningDiscountPct < 0)).toBe(true);
    expect(awards.some(a => a.winningDiscountPct > 25)).toBe(true);
  });
});

describe('demo story for co-demo (Nirmaan Digital)', () => {
  it('sees good matches', () => {
    for (const id of ['TND-IN-0001', 'TND-IN-0003', 'TND-IN-0004', 'TND-IN-0005', 'TND-IN-0010']) expect(passes(co, byId(id)), id).toBe(true);
  });
  it('sees fixable gaps', () => {
    expect(reasons(co, byId('TND-IN-0002'))).toEqual(['turnover']);
    expect(reasons(co, byId('TND-IN-0006'))).toEqual(['certs']);
    expect(reasons(co, byId('TND-DE-0001'))).toEqual(['certs']);
  });
  it('sees hard blocks', () => {
    expect(reasons(co, byId('TND-US-0001'))).toContain('country');
    expect(reasons(co, byId('TND-SA-0001'))).toContain('country');
  });
  it('has the ISO 20000 policy flip (eligible -> gap)', () => {
    const e = policyEvents.find(x => x.id === 'POL-IN-0004');
    const t = byId('TND-IN-0001');
    expect(passes(co, t)).toBe(true);
    expect(reasons(co, applyEvent(t, e))).toEqual(['certs']);
  });
  it('has the turnover policy flip (gap -> eligible)', () => {
    const e = policyEvents.find(x => x.id === 'POL-IN-0001');
    const t = byId('TND-IN-0002');
    expect(passes(co, t)).toBe(false);
    expect(passes(co, applyEvent(t, e))).toBe(true);
  });
  it('has the local-entity policy flip (eligible -> blocked)', () => {
    const e = policyEvents.find(x => x.id === 'POL-AE-0001');
    const t = byId('TND-AE-0001');
    expect(passes(co, t)).toBe(true);
    expect(reasons(co, applyEvent(t, e))).toContain('entity');
  });
  it('has at least 4 active events that make co-demo worse and 4 that make it better', () => {
    let worse = 0, better = 0;
    for (const e of policyEvents.filter(x => x.status === 'active' && x.effects.length)) {
      let w = false, b = false;
      for (const t of rawTenders) { const bf = passes(co, t), af = passes(co, applyEvent(t, e)); if (bf && !af) w = true; if (!bf && af) b = true; }
      if (w) worse++; if (b) better++;
    }
    expect(worse).toBeGreaterThanOrEqual(4);
    expect(better).toBeGreaterThanOrEqual(4);
  });
});
