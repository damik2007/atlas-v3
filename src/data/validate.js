/**
 * validateAll(): checks the whole data package and returns { ok, errors, stats }.
 * Checks: unique ids; every referenced clause, certification and country exists; numeric country ids look right;
 * every country has at least 3 tenders; every clause applies to 3 to 60 percent of tenders; policy effect paths resolve
 * and each effect-bearing event touches 2 to 40 tenders; award bidder mixes add up; plausible dates; no empty strings;
 * source links are portal homepages only; clause text limits; no invented section numbers.
 */
import { countries } from './countries.js';
import { sectors } from './sectors.js';
import { certifications } from './certifications.js';
import { demoCompanies } from './demoCompanies.js';
import { rawTenders, awards, clauses, policyEvents, glossary } from './loader.js';
import { ALLOWED_OPERATORS, FACT_NAMES, clauseApplies, factsOf } from './applies.js';

const FIXED_DISCLAIMER = 'Illustrative summary of a general rule. Not legal advice. Check the tender document.';
const words = (s) => s.trim().split(/\s+/).length;
const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const scopeMatch = (t, s) => (!s.country || t.country === s.country) && (!s.sector || t.sector === s.sector) && (!s.category || t.category === s.category) && (!s.method || t.method === s.method);

function walkEmpty(v, where, errors) {
  if (typeof v === 'string') { if (v.trim() === '') errors.push(`Empty string at ${where}`); }
  else if (Array.isArray(v)) v.forEach((x, i) => walkEmpty(x, `${where}[${i}]`, errors));
  else if (v && typeof v === 'object' && !(v instanceof Date)) for (const [k, x] of Object.entries(v)) walkEmpty(x, `${where}.${k}`, errors);
}

/** @returns {{ok:boolean, errors:string[], stats:object}} */
export function validateAll() {
  const errors = [];
  const err = (m) => errors.push(m);
  const uniq = (list, key, label) => { const s = new Set(); for (const x of list) { const k = typeof key === 'function' ? key(x) : x[key]; if (s.has(k)) err(`Duplicate ${label} id: ${k}`); s.add(k); } return s; };

  const countryCodes = uniq(countries, 'code', 'country');
  const certIds = uniq(certifications, 'id', 'certification');
  // ASSEMBLER FIX: prefix unused variable with underscore to satisfy ESLint
  const _tenderIds = uniq(rawTenders, 'id', 'tender');
  uniq(awards, 'id', 'award'); const clauseIds = uniq(clauses, 'id', 'clause'); uniq(policyEvents, 'id', 'policy event'); uniq(glossary, 'term', 'glossary term');
  const sectorIds = new Set(sectors.map(s => s.id));
  const okCountry = (c) => countryCodes.has(c);
  if (countries.length !== 42) err(`Expected 42 countries, found ${countries.length}`);
  if (rawTenders.length !== 300) err(`Expected 300 tenders, found ${rawTenders.length}`);
  if (awards.length !== 800) err(`Expected 800 awards, found ${awards.length}`);
  if (clauses.length !== 60) err(`Expected 60 clauses, found ${clauses.length}`);
  if (policyEvents.length !== 40) err(`Expected 40 policy events, found ${policyEvents.length}`);
  if (glossary.length < 60) err(`Glossary needs 60+ terms, found ${glossary.length}`);
  for (const c of countries) { if (!/^\d{3}$/.test(c.numeric)) err(`Country ${c.code}: numeric id must be 3 digits`); if (new URL(c.procurementPortal.url).pathname !== '/') err(`Country ${c.code}: portal url must be a homepage`); }

  // tenders
  const perCountry = Object.fromEntries(countries.map(c => [c.code, 0]));
  for (const t of rawTenders) {
    if (!okCountry(t.country)) err(`${t.id}: unknown country ${t.country}`); else perCountry[t.country]++;
    if (t.buyer.country !== t.country) err(`${t.id}: buyer country differs`);
    if (!sectorIds.has(t.sector)) err(`${t.id}: unknown sector ${t.sector}`);
    for (const id of t.clauseIds) if (!clauseIds.has(id)) err(`${t.id}: unknown clause ${id}`);
    for (const id of t.eligibility.requiredCertifications) if (!certIds.has(id)) err(`${t.id}: unknown certification ${id}`);
    for (const c of t.eligibility.allowedCountries || []) if (!/^[A-Z]{2}$/.test(c)) err(`${t.id}: bad allowed country ${c}`);
    if (t.documents.length < 5 || t.documents.length > 9) err(`${t.id}: needs 5 to 9 documents`);
    if (t.deadlineInDays < -60 || t.deadlineInDays > 200) err(`${t.id}: implausible deadline ${t.deadlineInDays}`);
    if (t.publishedDaysAgo < 0 || t.publishedDaysAgo > 365) err(`${t.id}: implausible publish date`);
    if (t.valueUSD < 50000) err(`${t.id}: value too small`);
    const u = new URL(t.source.url); if (u.protocol !== 'https:' || u.pathname !== '/') err(`${t.id}: source must be a portal homepage (${t.source.url})`);
    if (!/^TND-[A-Z]{2}-\d{4}$/.test(t.id)) err(`${t.id}: bad id format`);
    walkEmpty(t, t.id, errors);
  }
  for (const [c, n] of Object.entries(perCountry)) if (n < 3) err(`Country ${c} has only ${n} tenders (need 3)`);

  // awards
  for (const a of awards) {
    const sum = a.bidderMix.large + a.bidderMix.mid + a.bidderMix.msme + a.bidderMix.foreign;
    if (sum !== a.bidders) err(`${a.id}: bidderMix sums to ${sum}, bidders is ${a.bidders}`);
    if (a.bidderMix[a.winnerClass] < 1) err(`${a.id}: winner class has no bidders`);
    if (a.singleBidder !== (a.bidders === 1)) err(`${a.id}: singleBidder flag wrong`);
    if (!okCountry(a.country)) err(`${a.id}: unknown country`);
    if (!/^AWD-[A-Z]{2}-\d{5}$/.test(a.id)) err(`${a.id}: bad id format`);
    walkEmpty(a, a.id, errors);
  }

  // clauses
  const facts = rawTenders.map(factsOf);
  const coverage = {};
  let v2 = 0;
  for (const c of clauses) {
    const conds = [...(c.appliesWhen.all || []), ...(c.appliesWhen.any || [])];
    for (const x of conds) { if (!ALLOWED_OPERATORS.includes(x.operator)) err(`${c.id}: operator ${x.operator} not allowed`); if (!FACT_NAMES.includes(x.fact)) err(`${c.id}: fact ${x.fact} unknown`); }
    const n = facts.filter(f => clauseApplies(c, f)).length;
    coverage[c.id] = Math.round((n / facts.length) * 1000) / 10;
    if (n / facts.length < 0.03 || n / facts.length > 0.6) err(`${c.id}: applies to ${coverage[c.id]}% of tenders (must be 3 to 60%)`);
    if (c.disclaimer !== FIXED_DISCLAIMER) err(`${c.id}: wrong disclaimer`);
    if (words(c.plain) > 40) err(`${c.id}: plain over 40 words`);
    if (words(c.technical) > 60) err(`${c.id}: technical over 60 words`);
    if (c.actionItems.length < 2 || c.actionItems.length > 5) err(`${c.id}: needs 2 to 5 action items`);
    if (c.roadmapSteps.length < 1 || c.roadmapSteps.length > 3) err(`${c.id}: needs 1 to 3 roadmap steps`);
    const stepIds = new Set(c.roadmapSteps.map(s => s.id));
    for (const s of c.roadmapSteps) { if (!s.id.startsWith(c.id)) err(`${c.id}: step id ${s.id} must start with the clause id`); for (const d of s.dependsOn) if (!stepIds.has(d)) err(`${c.id}: step ${s.id} depends on unknown ${d}`); }
    const txt = [c.title, c.plain, c.technical, ...c.actionItems].join(' ');
    if (/(section|sec\.|§|article|art\.|rule|regulation)\s*\d/i.test(txt)) err(`${c.id}: looks like an invented citation`);
    if (c.version === 'v2') { v2++; if (!c.supersedes || !clauseIds.has(c.supersedes)) err(`${c.id}: v2 clause needs an existing superseded predecessor`); }
    if (c.supersedes && clauses.find(x => x.id === c.supersedes)?.status !== 'superseded') err(`${c.id}: predecessor must have status superseded`);
    if (new Date(0) && c.status !== 'active' && c.status !== 'superseded') err(`${c.id}: bad status`);
    walkEmpty(c, c.id, errors);
  }
  if (v2 !== 10) err(`Expected 10 v2 clauses, found ${v2}`);

  // policy events
  const sample = rawTenders[0];
  const touched = {};
  for (const e of policyEvents) {
    if (e.country !== 'EU' && e.country !== 'WB' && !okCountry(e.country)) err(`${e.id}: unknown country ${e.country}`);
    for (const id of e.affectedClauseIds) if (!clauseIds.has(id)) err(`${e.id}: unknown clause ${id}`);
    for (const s of e.affectedSectors) if (!sectorIds.has(s)) err(`${e.id}: unknown sector ${s}`);
    const u = new URL(e.source.url); if (u.pathname !== '/') err(`${e.id}: source must be a homepage`);
    if (e.summary && words(e.summary) > 50) err(`${e.id}: summary over 50 words`);
    const hit = new Set();
    for (const fx of e.effects) {
      const cur = get(sample, fx.path);
      if (cur === undefined) err(`${e.id}: effect path ${fx.path} does not resolve`);
      if (fx.op === 'multiply' && (typeof cur !== 'number' || typeof fx.value !== 'number')) err(`${e.id}: multiply needs numbers (${fx.path})`);
      if (fx.op === 'add' && (!Array.isArray(cur) || !Array.isArray(fx.value))) err(`${e.id}: add needs arrays (${fx.path})`);
      if (fx.op === 'set' && Array.isArray(cur) !== Array.isArray(fx.value) && cur !== null) err(`${e.id}: set type mismatch (${fx.path})`);
      for (const t of rawTenders) if (scopeMatch(t, fx.scope)) hit.add(t.id);
      for (const id of Object.keys(fx.scope)) if (!['country', 'sector', 'category', 'method'].includes(id)) err(`${e.id}: bad scope key ${id}`);
      if (fx.scope.country && !okCountry(fx.scope.country)) err(`${e.id}: scope country unknown`);
      for (const c of (fx.op === 'add' && fx.path.endsWith('requiredCertifications') ? fx.value : [])) if (!certIds.has(c)) err(`${e.id}: unknown certification ${c}`);
    }
    touched[e.id] = hit.size;
    if (e.effects.length && (hit.size < 2 || hit.size > 40)) err(`${e.id}: effects touch ${hit.size} tenders (must be 2 to 40)`);
    walkEmpty(e, e.id, errors);
  }

  // demo companies
  for (const c of demoCompanies) {
    for (const id of c.certifications) if (!certIds.has(id)) err(`${c.id}: unknown certification ${id}`);
    for (const k of [...c.targetCountries, ...c.localEntityIn, c.country]) if (!okCountry(k)) err(`${c.id}: unknown country ${k}`);
    for (const s of c.sectors) if (!sectorIds.has(s)) err(`${c.id}: unknown sector ${s}`);
    walkEmpty(c, c.id, errors);
  }
  if (demoCompanies.map(c => c.id).join() !== 'co-demo,co-msme,co-global') err('Demo company ids/order wrong');

  const count = (arr, f) => arr.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
  const stats = {
    countries: countries.length, tenders: rawTenders.length, awards: awards.length, clauses: clauses.length,
    activeClauses: clauses.filter(c => c.status === 'active').length, policyEvents: policyEvents.length, glossary: glossary.length,
    tendersByStatus: count(rawTenders, t => (t.deadlineInDays < 0 ? 'closed' : t.deadlineInDays <= 10 ? 'closing_soon' : 'open')),
    closingUnder10: rawTenders.filter(t => t.deadlineInDays >= 1 && t.deadlineInDays < 10).length,
    minTendersPerCountry: Math.min(...Object.values(perCountry)), maxTendersPerCountry: Math.max(...Object.values(perCountry)),
    clauseCoverageRangePct: [Math.min(...Object.values(coverage)), Math.max(...Object.values(coverage))],
    policyByStatus: count(policyEvents, e => e.status), policyWithEffects: policyEvents.filter(e => e.effects.length).length,
    policyLast10Days: policyEvents.filter(e => e.publishedDaysAgo <= 10).length, policyCountries: new Set(policyEvents.map(e => e.country)).size,
    policyTendersTouchedRange: [Math.min(...Object.values(touched).filter(n => n > 0)), Math.max(...Object.values(touched))],
    singleBidderPct: Math.round((awards.filter(a => a.singleBidder).length / awards.length) * 100),
    awardWinnerClass: count(awards, a => a.winnerClass),
  };
  return { ok: errors.length === 0, errors, stats };
}
