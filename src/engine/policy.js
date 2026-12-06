// E7 Policy Impact Engine: applyPolicy (immutable patching) and analyzePolicyImpact (before/after per tender).
// Imports: ./eligibility.js, ./util.js. Cost is about O(tenders x events): scope matching is cheap, a tender is cloned only if an event hits it.
import { checkEligibility } from './eligibility.js';
import { clone, getPath, setPath } from './util.js';

const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const byOrder = (a, b) => (a.effectiveInDays - b.effectiveInDays) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Events that count, in stable order. */
const usable = (events, includeProposed) => [...(events || [])].filter((e) => e.status === 'active' || (includeProposed && e.status === 'proposed')).sort(byOrder);

/** Does an effect's scope match this tender? Empty scope matches everything. */
const inScope = (scope, t) => !scope || ((!scope.country || scope.country === t.country) && (!scope.sector || scope.sector === t.sector) && (!scope.category || scope.category === t.category) && (!scope.method || scope.method === t.method));

/** Apply one op to a value. Returns {ok, value}. */
function compute(op, before, value) {
  if (op === 'set') return { ok: true, value: Array.isArray(value) ? [...value] : value };
  if (op === 'add') {
    if (Array.isArray(before) || Array.isArray(value)) return { ok: true, value: [...new Set([...(before || []), ...(Array.isArray(value) ? value : [value])])] };
    return typeof value === 'number' ? { ok: true, value: (typeof before === 'number' ? before : 0) + value } : { ok: false };
  }
  if (op === 'multiply') return typeof before === 'number' && typeof value === 'number' ? { ok: true, value: before * value } : { ok: false };
  return { ok: false };
}

/** Shared core: patch with an already-sorted event list. */
function patch(tender, sorted) {
  const hit = sorted.filter((e) => (e.effects || []).some((f) => inScope(f.scope, tender)) && !(tender.policyApplied || []).includes(e.id));
  if (!hit.length) return { tender, applied: [] };
  const out = clone(tender);
  const applied = [];
  for (const e of hit) {
    for (const f of e.effects || []) {
      if (!inScope(f.scope, tender)) continue;
      const before = getPath(out, f.path);
      const r = compute(f.op, before, f.value);
      if (!r.ok || !setPath(out, f.path, r.value)) continue;
      applied.push({ eventId: e.id, path: f.path, before: clone(before), after: clone(r.value) });
    }
  }
  if (applied.length) out.policyApplied = [...new Set([...(tender.policyApplied || []), ...applied.map((a) => a.eventId)])];
  return applied.length ? { tender: out, applied } : { tender, applied };
}

/**
 * Apply active (and optionally proposed) policy events to a copy of a tender. Inputs are never changed.
 * Running it again on its own output changes nothing (patched tenders remember `policyApplied`).
 * @param {any} tender @param {any[]} policyEvents
 * @param {{today?:Date, includeProposed?:boolean}} [opts]
 * @returns {{tender:any, applied:{eventId:string,path:string,before:any,after:any}[]}}
 */
export function applyPolicy(tender, policyEvents, opts = {}) {
  return patch(tender, usable(policyEvents, opts.includeProposed));
}

const RANK = { eligible: 2, gap: 1, not_eligible: 0 };

/**
 * What do the policy events do to every tender, for this company?
 * @param {{tenders:any[], company:any, policyEvents:any[], clauses:any[], today:Date, includeProposed?:boolean}} args
 */
export function analyzePolicyImpact({ tenders, company, policyEvents, clauses, today, includeProposed = false }) {
  const sorted = usable(policyEvents, includeProposed);
  const byTender = {};
  const summary = { affectedTenders: 0, worse: 0, better: 0, newlyBlocked: [] };
  for (const t of tenders || []) {
    const before = checkEligibility(company, t, { today });
    const { tender: patched, applied } = patch(t, sorted);
    const after = applied.length ? checkEligibility(company, patched, { today, tenderOverride: patched }) : before;
    let change = 'same';
    if (RANK[after.verdict] !== RANK[before.verdict]) change = RANK[after.verdict] < RANK[before.verdict] ? 'worse' : 'better';
    else if (after.score - before.score <= -5) change = 'worse';
    else if (after.score - before.score >= 5) change = 'better';
    const diff = applied.filter((a) => !sameJson(a.before, a.after)).map(({ path, before: b, after: a }) => ({ path, before: b, after: a }));
    byTender[t.id] = { affected: applied.length > 0, eventIds: [...new Set(applied.map((a) => a.eventId))], before: before.verdict, after: after.verdict, change, diff, beforeScore: before.score, afterScore: after.score };
    if (applied.length) summary.affectedTenders += 1;
    if (change === 'worse') summary.worse += 1;
    if (change === 'better') summary.better += 1;
    if (RANK[before.verdict] > 0 && after.verdict === 'not_eligible') summary.newlyBlocked.push(t.id);
  }

  const byCountry = {};
  for (const e of policyEvents || []) {
    const c = (byCountry[e.country] ||= { activeCount: 0, proposedCount: 0, eventIds: [] });
    if (e.status === 'active') c.activeCount += 1;
    else if (e.status === 'proposed') c.proposedCount += 1;
    c.eventIds.push(e.id);
  }

  const staleClauses = [];
  const seen = new Set();
  for (const e of (policyEvents || []).filter((x) => x.status === 'active').sort(byOrder)) {
    for (const id of e.affectedClauseIds || []) {
      const cl = (clauses || []).find((c) => c.id === id);
      const key = `${id}|${e.id}`;
      if (cl && cl.lastReviewedDaysAgo > e.publishedDaysAgo && !seen.has(key)) { seen.add(key); staleClauses.push({ clauseId: id, eventId: e.id }); }
    }
  }
  return { byTender, byCountry, staleClauses, summary };
}
