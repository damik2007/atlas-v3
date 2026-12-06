// Our own tiny, synchronous evaluator for clause conditions (the C4 `appliesWhen` shape).
// Why not json-rules-engine at runtime? Its run() is async, but the C6 API is synchronous.
// So we evaluate the same conditions ourselves and use json-rules-engine only as the reference in tests.
// Supported operators: equal, notEqual, in, notIn, greaterThan, lessThan, greaterThanInclusive, lessThanInclusive.

const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

/** @type {Record<string,(actual:any, value:any)=>boolean>} */
export const OPERATORS = {
  equal: (a, v) => a === v,
  notEqual: (a, v) => a !== v,
  in: (a, v) => Array.isArray(v) && v.includes(a),
  notIn: (a, v) => Array.isArray(v) && !v.includes(a),
  greaterThan: (a, v) => isNum(a) && isNum(v) && a > v,
  lessThan: (a, v) => isNum(a) && isNum(v) && a < v,
  greaterThanInclusive: (a, v) => isNum(a) && isNum(v) && a >= v,
  lessThanInclusive: (a, v) => isNum(a) && isNum(v) && a <= v,
};

/**
 * Evaluate one condition node. Pushes every leaf that held (with the real value seen) into `out`.
 * @param {any} node a leaf {fact,operator,value} or a group {all:[...]} / {any:[...]}
 * @param {Record<string,any>} facts
 * @param {{fact:string,operator:string,value:any,actual:any}[]} out
 * @returns {boolean}
 */
export function evalNode(node, facts, out) {
  if (!node || typeof node !== 'object') return false;
  if (Array.isArray(node.all)) {
    const sub = [];
    const ok = node.all.every((n) => evalNode(n, facts, sub));
    if (ok) out.push(...sub);
    return ok;
  }
  if (Array.isArray(node.any)) {
    const sub = [];
    const results = node.any.map((n) => evalNode(n, facts, sub));
    const ok = results.some(Boolean);
    if (ok) out.push(...sub);
    return ok;
  }
  const actual = facts[node.fact];
  const fn = OPERATORS[node.operator];
  const ok = fn ? fn(actual, node.value) : false;
  if (ok) out.push({ fact: node.fact, operator: node.operator, value: node.value, actual });
  return ok;
}

/**
 * Does a clause apply? If both `all` and `any` are present, both must hold. No conditions = always applies.
 * @param {{all?:any[], any?:any[]}} appliesWhen
 * @param {Record<string,any>} facts
 * @returns {{applies:boolean, matched:{fact:string,operator:string,value:any,actual:any}[]}}
 */
export function evaluateApplies(appliesWhen, facts) {
  const out = [];
  if (!appliesWhen || (!appliesWhen.all && !appliesWhen.any)) return { applies: true, matched: [] };
  let ok = true;
  if (appliesWhen.all) ok = evalNode({ all: appliesWhen.all }, facts, out) && ok;
  if (appliesWhen.any) ok = evalNode({ any: appliesWhen.any }, facts, out) && ok;
  return { applies: ok, matched: ok ? out : [] };
}
