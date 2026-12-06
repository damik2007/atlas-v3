// Tests for E3 explainLaws (own evaluator vs json-rules-engine) and E4 roadmap (Kahn, backward/forward pass).
import { describe, it, expect } from 'vitest';
import { Engine } from 'json-rules-engine';
import { explainLaws, buildRoadmap, toFacts } from '@engine';
import { evaluateApplies, OPERATORS } from '../rules.js';
import { scheduleSteps } from '../schedule.js';
import { tenders, clauses, policyEvents, TODAY, T, company, tweak } from './helpers.js';

const D = (y, m, d) => new Date(y, m - 1, d);
const S = (id, durationDays, dependsOn = []) => ({ id, title: id, lane: 'docs', durationDays, dependsOn });

/** Reference answer from json-rules-engine (async). Both top-level all+any are wrapped into one all. */
async function reference(appliesWhen, facts) {
  const conds = appliesWhen.all && appliesWhen.any ? { all: [{ all: appliesWhen.all }, { any: appliesWhen.any }] } : appliesWhen;
  const engine = new Engine();
  engine.addRule({ conditions: conds, event: { type: 'applies' } });
  const { events } = await engine.run(facts);
  return events.length > 0;
}

describe('rule evaluator', () => {
  it('supports all eight operators', () => {
    expect(OPERATORS.equal(1, 1)).toBe(true);
    expect(OPERATORS.notEqual(1, 2)).toBe(true);
    expect(OPERATORS.in('a', ['a', 'b'])).toBe(true);
    expect(OPERATORS.notIn('c', ['a', 'b'])).toBe(true);
    expect(OPERATORS.greaterThan(2, 1)).toBe(true);
    expect(OPERATORS.lessThan(1, 2)).toBe(true);
    expect(OPERATORS.greaterThanInclusive(2, 2)).toBe(true);
    expect(OPERATORS.lessThanInclusive(2, 2)).toBe(true);
    expect(OPERATORS.greaterThan(null, 1)).toBe(false);
  });
  it('agrees with json-rules-engine on every clause for every fixture tender and some edge facts', async () => {
    const factSets = [...tenders.map((t) => toFacts(t, TODAY)), { ...toFacts(T('TND-IN-0001'), TODAY), valueUSD: 1e6, daysToDeadline: 10 }, { ...toFacts(T('TND-IN-0001'), TODAY), valueUSD: 499999, daysToDeadline: 9, country: 'FR' }];
    let compared = 0;
    for (const f of factSets) for (const c of clauses) {
      const mine = evaluateApplies(c.appliesWhen, f).applies;
      expect(mine, `${c.id} for ${f.country}/${f.valueUSD}`).toBe(await reference(c.appliesWhen, f));
      compared += 1;
    }
    expect(compared).toBe(factSets.length * clauses.length);
  });
});

describe('explainLaws', () => {
  it('returns matched conditions with the real values seen', () => {
    const laws = explainLaws(T('TND-IN-0001'), { today: TODAY });
    const q = laws.find((l) => l.clause.id === 'CL-IN-QCBS-01');
    expect(q.matched).toContainEqual({ fact: 'method', operator: 'in', value: ['qcbs', 'rfp'], actual: 'qcbs' });
    expect(q.actionItems).toEqual(q.clause.actionItems);
    const pb = laws.find((l) => l.clause.id === 'CL-IN-PBM-01');
    expect(pb.matched.find((m) => m.fact === 'valueUSD').actual).toBe(2.4e6);
  });
  it('lists the national rules before the global ones, then by id', () => {
    const ids = explainLaws(T('TND-IN-0001'), { today: TODAY }).map((l) => l.clause.id);
    expect(ids.indexOf('CL-IN-QCBS-01')).toBeLessThan(ids.indexOf('CL-GLOBAL-INT-01'));
    const india = ids.filter((i) => i.startsWith('CL-IN-'));
    expect(india).toEqual([...india].sort());
  });
  it('shows a superseded clause only when an active policy event names it, and marks it replaced', () => {
    const t = T('TND-IN-0002');
    expect(explainLaws(t, { today: TODAY }).some((l) => l.clause.id === 'CL-IN-EMD-OLD')).toBe(false);
    const withEvents = explainLaws(t, { today: TODAY, policyEvents });
    const old = withEvents.find((l) => l.clause.id === 'CL-IN-EMD-OLD');
    expect(old.replaced).toBe(true);
    expect(old.touchedByPolicy).toEqual(['POL-IN-0002']);
  });
  it('keeps clauses that are pre-linked on the tender even if the conditions do not match', () => {
    const t = tweak(T('TND-AE-0006'), { clauseIds: ['CL-IN-QCBS-01'] });
    const l = explainLaws(t, { today: TODAY }).find((x) => x.clause.id === 'CL-IN-QCBS-01');
    expect(l.preLinked).toBe(true);
    expect(l.matched).toEqual([]);
  });
});

describe('scheduleSteps: hand-computed example', () => {
  /*
   Steps (working days): A=2; B=3 after A; C=1 after A; submit=1 after B and C.  Today = Mon 9 Nov 2026.
   Deadline Tue 17 Nov 2026 = 6 working days after Mon 9 Nov (Mon->Mon is 5, Tue is 6), so D = 6.
   Forward pass (earliest start ES / finish EF):   A: 0..2   B: 2..5   C: 2..3   submit: max(5,3)=5..6
   Backward pass (latest finish LF / start LS):    submit: LF=6, LS=5   B: LF=5, LS=2   C: LF=5, LS=4   A: LF=min(2,4)=2, LS=0
   Slack = LS - ES:  A 0, B 0, C 2, submit 0.  Critical = slack <= 0 -> A, B, submit.  Total = 6 working days, feasible.
   Dates: A Mon 9 -> Wed 11;  B Wed 11 -> Mon 16 (skips the weekend);  C Wed 11 -> Thu 12;  submit Mon 16 -> Tue 17.
  */
  const steps = [S('A', 2), S('B', 3, ['A']), S('C', 1, ['A']), S('submit', 1, ['B', 'C'])];
  const r = scheduleSteps(steps, TODAY, D(2026, 11, 17));
  const get = (id) => r.steps.find((s) => s.id === id);
  it('computes slack and critical path', () => {
    expect(['A', 'B', 'C', 'submit'].map((i) => get(i).slackDays)).toEqual([0, 0, 2, 0]);
    expect(r.criticalPath).toEqual(['A', 'B', 'submit']);
    expect(r.steps.filter((s) => s.critical).map((s) => s.id).sort()).toEqual(['A', 'B', 'submit']);
    expect(r.totalWorkingDays).toBe(6);
    expect(r.feasible).toBe(true);
    expect(r.daysShort).toBe(0);
  });
  it('turns working days into real dates and skips the weekend', () => {
    expect(get('A').start).toEqual(D(2026, 11, 9)); expect(get('A').end).toEqual(D(2026, 11, 11));
    expect(get('B').start).toEqual(D(2026, 11, 11)); expect(get('B').end).toEqual(D(2026, 11, 16));
    expect(get('C').end).toEqual(D(2026, 11, 12));
    expect(get('submit').end).toEqual(D(2026, 11, 17));
  });
  it('reports days short when the deadline is too close', () => {
    const late = scheduleSteps(steps, TODAY, D(2026, 11, 13)); // 4 working days available, 6 needed
    expect(late.feasible).toBe(false);
    expect(late.daysShort).toBe(2);
    expect(late.steps.find((s) => s.id === 'B').slackDays).toBe(-2);
  });
  it('starts on Monday when today is a Saturday', () => {
    const sat = scheduleSteps([S('X', 1), S('submit', 1, ['X'])], D(2026, 11, 7), D(2026, 11, 20));
    expect(sat.steps.find((s) => s.id === 'X').start).toEqual(D(2026, 11, 9));
  });
  it('business days skip a weekend', () => {
    const r2 = scheduleSteps([S('X', 3), S('submit', 1, ['X'])], D(2026, 11, 12), D(2026, 11, 20)); // Thu + 3 working days = Tue
    expect(r2.steps.find((s) => s.id === 'X').end).toEqual(D(2026, 11, 17));
    expect(r2.steps.find((s) => s.id === 'submit').end).toEqual(D(2026, 11, 18));
  });
  it('detects a cycle without throwing', () => {
    const c = scheduleSteps([S('a', 1, ['b']), S('b', 1, ['a']), S('submit', 1, ['b'])], TODAY, D(2026, 11, 20));
    expect(c.feasible).toBe(false);
    expect(c.error).toContain('loop');
    expect(c.error).toContain('a');
  });
  it('ignores unknown dependencies with a warning', () => {
    const w = scheduleSteps([S('a', 1, ['ghost']), S('submit', 1, ['a'])], TODAY, D(2026, 11, 20));
    expect(w.warnings[0]).toContain('ghost');
    expect(w.feasible).toBe(true);
  });
});

describe('buildRoadmap', () => {
  it('orders every step after all of its dependencies (topological property) for every tender', () => {
    for (const t of tenders) {
      const r = buildRoadmap(t, company, { today: TODAY });
      const pos = new Map(r.steps.map((s, i) => [s.id, i]));
      for (const s of r.steps) for (const d of s.dependsOn) expect(pos.get(d), `${t.id}: ${d} before ${s.id}`).toBeLessThan(pos.get(s.id));
      expect(r.steps.at(-1).id).toBe('submit');
      expect(r.criticalPath.at(-1)).toBe('submit');
    }
  });
  it('is deterministic and has real Date objects', () => {
    const a = buildRoadmap(T('TND-IN-0001'), company, { today: TODAY });
    expect(buildRoadmap(T('TND-IN-0001'), company, { today: TODAY })).toEqual(a);
    expect(a.steps[0].start).toBeInstanceOf(Date);
  });
  it('adds a certificate step for a missing certificate and a clause step for a matched rule', () => {
    const r = buildRoadmap(T('TND-IN-0001'), company, { today: TODAY });
    expect(r.steps.map((s) => s.id)).toContain('cert_iso27001');
    expect(r.steps.map((s) => s.id)).toContain('prebid_meeting');
    expect(r.steps.find((s) => s.id === 'prebid_meeting').clauseIds).toContain('CL-IN-PBM-01');
  });
  it('a 90-day certificate cannot fit 21 days, so the plan is not feasible and says how many days short', () => {
    const r = buildRoadmap(T('TND-IN-0001'), company, { today: TODAY });
    expect(r.feasible).toBe(false);
    expect(r.daysShort).toBeGreaterThan(30);
    expect(r.criticalPath).toContain('cert_iso27001');
  });
  it('a tender the company already qualifies for is feasible', () => {
    const r = buildRoadmap(T('TND-IN-0001'), { ...company, certifications: ['iso9001', 'iso27001'] }, { today: TODAY });
    expect(r.feasible).toBe(true);
    expect(r.steps.map((s) => s.id)).not.toContain('cert_iso27001');
  });
  it('adds a JV step when a JV-fixable gap exists', () => {
    const r = buildRoadmap(tweak(T('TND-SG-0004'), {}, {}), company, { today: TODAY });
    expect(r.steps.map((s) => s.id)).toContain('form_jv');
  });
  it('marks steps changed by an active policy event', () => {
    const r = buildRoadmap(T('TND-IN-0002'), company, { today: TODAY, policyEvents });
    expect(r.steps.find((s) => s.id === 'emd_instrument').changedByPolicy).toBe(true);
    expect(buildRoadmap(T('TND-IN-0002'), company, { today: TODAY }).steps.find((s) => s.id === 'emd_instrument').changedByPolicy).toBeUndefined();
  });
  it('a closed tender is never feasible', () => {
    expect(buildRoadmap(T('TND-IN-0008'), company, { today: TODAY }).feasible).toBe(false);
  });
  it('does not change the shared base template between calls', () => {
    buildRoadmap(T('TND-IN-0001'), company, { today: TODAY });
    const clean = buildRoadmap(T('TND-IN-0008'), { ...company, certifications: [] }, { today: TODAY });
    expect(clean.steps.find((s) => s.id === 'approval').dependsOn).toEqual(['bid_security', 'fin_bid', 'tech_bid']);
  });
});
