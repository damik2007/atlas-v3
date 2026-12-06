// E3 explainLaws: which clauses apply to a tender, and exactly why.
// Imports: ./rules.js, ./facts.js, @data (default clause list; callers may pass their own).
import { clauses as dataClauses } from '@data';
import { evaluateApplies } from './rules.js';
import { toFacts } from './facts.js';

const EU = ['DE', 'FR', 'ES', 'IT', 'NL', 'BE', 'AT', 'SE', 'PL', 'IE'];

/** Lower number = more relevant to this tender. */
function relevance(clause, tender) {
  const j = clause.jurisdiction;
  if (j === tender.country) return 0;
  if (j === 'WB' && tender.fundingSource === 'world_bank') return 1;
  if (j === 'EU' && (tender.fundingSource === 'eu_funds' || EU.includes(tender.country))) return 1;
  if (j === 'GLOBAL') return 2;
  return 3;
}

/**
 * Explain which rules apply to a tender.
 * @param {any} tender
 * @param {{today:Date, policyEvents?:any[], clauses?:any[]}} opts
 * @returns {{clause:any, matched:{fact:string,operator:string,value:any,actual:any}[], actionItems:string[], touchedByPolicy:string[], replaced?:boolean, preLinked?:boolean}[]}
 */
export function explainLaws(tender, opts) {
  const list = opts?.clauses || dataClauses || [];
  const events = opts?.policyEvents || [];
  const facts = toFacts(tender, opts?.today);
  const linked = new Set(tender?.clauseIds || []);
  const out = [];
  for (const clause of list) {
    const touched = events.filter((e) => (e.affectedClauseIds || []).includes(clause.id) && e.status !== 'repealed').map((e) => e.id).sort();
    const replaced = clause.status === 'superseded';
    if (replaced && !events.some((e) => e.status === 'active' && (e.affectedClauseIds || []).includes(clause.id))) continue;
    const { applies, matched } = evaluateApplies(clause.appliesWhen, facts);
    const preLinked = linked.has(clause.id);
    if (!applies && !preLinked) continue;
    const item = { clause, matched: applies ? matched : [], actionItems: [...(clause.actionItems || [])], touchedByPolicy: touched };
    if (replaced) item.replaced = true;
    if (preLinked && !applies) item.preLinked = true;
    out.push(item);
  }
  return out.sort((a, b) => relevance(a.clause, tender) - relevance(b.clause, tender) || (a.clause.id < b.clause.id ? -1 : a.clause.id > b.clause.id ? 1 : 0));
}
