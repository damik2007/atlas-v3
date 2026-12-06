// E4 core: step graph -> Kahn topological order -> backward pass from the deadline -> forward pass from today.
// All time is counted in WORKING days (Mon-Fri) from the first working day on or after `today`.
// Imports: date-fns, ./util.js. Never throws: a loop in the graph returns feasible:false with a readable `error`.
import { addBusinessDays, differenceInBusinessDays } from 'date-fns';
import { toBusinessDay } from './util.js';

const byId = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Schedule a list of steps.
 * @param {{id:string,title:string,detail?:string,lane:string,durationDays:number,dependsOn:string[],clauseIds?:string[],changedByPolicy?:boolean}[]} rawSteps must contain a step with id "submit"
 * @param {Date} today
 * @param {Date} deadline
 * @returns {{steps:any[], criticalPath:string[], submitBy:Date, feasible:boolean, daysShort:number, totalWorkingDays:number, error?:string, warnings:string[]}}
 */
export function scheduleSteps(rawSteps, today, deadline) {
  const start0 = toBusinessDay(today, 1);
  const dl = toBusinessDay(deadline, -1);
  const D = differenceInBusinessDays(dl, start0); // working days available
  const warnings = [];
  const known = new Set(rawSteps.map((s) => s.id));
  const steps = rawSteps.map((s) => {
    const deps = [...new Set(s.dependsOn || [])].filter((d) => d !== s.id);
    for (const d of deps) if (!known.has(d)) warnings.push(`Step "${s.id}" waits for unknown step "${d}"; ignored.`);
    return { clauseIds: [], detail: '', ...s, durationDays: Math.max(0, Math.round(s.durationDays || 0)), dependsOn: deps.filter((d) => known.has(d)).sort(byId) };
  }).sort((a, b) => byId(a.id, b.id));
  const map = new Map(steps.map((s) => [s.id, s]));

  // Every loose end must finish before we submit.
  const hasSucc = new Set(steps.flatMap((s) => s.dependsOn));
  const submit = map.get('submit');
  if (submit) for (const s of steps) if (s.id !== 'submit' && !hasSucc.has(s.id) && !submit.dependsOn.includes(s.id)) submit.dependsOn = [...submit.dependsOn, s.id].sort(byId);

  const succ = new Map(steps.map((s) => [s.id, []]));
  steps.forEach((s) => s.dependsOn.forEach((d) => succ.get(d).push(s.id)));

  // Kahn's algorithm, always taking the smallest ready id so the order is stable.
  const indeg = new Map(steps.map((s) => [s.id, s.dependsOn.length]));
  const ready = steps.filter((s) => indeg.get(s.id) === 0).map((s) => s.id).sort(byId);
  const order = [];
  while (ready.length) {
    const id = ready.shift();
    order.push(id);
    for (const n of succ.get(id)) {
      indeg.set(n, indeg.get(n) - 1);
      if (indeg.get(n) === 0) { ready.push(n); ready.sort(byId); }
    }
  }
  if (order.length < steps.length) {
    const stuck = steps.filter((s) => !order.includes(s.id)).map((s) => s.id);
    return { steps: steps.map((s) => ({ ...s, start: start0, end: start0, slackDays: 0, critical: false })), criticalPath: [], submitBy: dl, feasible: false, daysShort: 0, totalWorkingDays: 0, error: `These steps wait for each other in a loop, so no plan is possible: ${stuck.join(', ')}.`, warnings };
  }

  const ES = new Map(), EF = new Map(), LS = new Map(), LF = new Map();
  for (const id of order) {
    const s = map.get(id);
    const es = s.dependsOn.length ? Math.max(...s.dependsOn.map((d) => EF.get(d))) : 0;
    ES.set(id, es); EF.set(id, es + s.durationDays);
  }
  for (const id of [...order].reverse()) {
    const s = map.get(id);
    const nexts = succ.get(id);
    const lf = nexts.length ? Math.min(...nexts.map((n) => LS.get(n))) : D;
    LF.set(id, lf); LS.set(id, lf - s.durationDays);
  }

  const at = (t) => addBusinessDays(start0, t);
  const out = order.map((id) => {
    const s = map.get(id);
    const slack = LS.get(id) - ES.get(id);
    return { ...s, start: at(ES.get(id)), end: at(EF.get(id)), latestStart: at(LS.get(id)), latestEnd: at(LF.get(id)), slackDays: slack, critical: slack <= 0 };
  });

  // Critical path: walk back from submit through the predecessor that finishes exactly when we start.
  const path = [];
  let cur = submit ? 'submit' : order[order.length - 1];
  while (cur) {
    path.push(cur);
    const preds = map.get(cur).dependsOn.filter((d) => EF.get(d) === ES.get(cur));
    preds.sort((a, b) => (LS.get(a) - ES.get(a)) - (LS.get(b) - ES.get(b)) || byId(a, b));
    cur = preds[0];
  }
  const finish = EF.get(submit ? 'submit' : order[order.length - 1]);
  return { steps: out, criticalPath: path.reverse(), submitBy: dl, feasible: finish <= D, daysShort: Math.max(0, finish - D), totalWorkingDays: finish, warnings };
}
