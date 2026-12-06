// 05: Statutory Clause AST Evaluator (src/engine/laws.js)
// Evaluates propositional logic conditions against tender facts deterministically
export function evaluateCondition(condition, facts) {
  const { fact, operator, value } = condition;
  const actual = facts[fact];

  switch (operator) {
    case 'greaterThanInclusive': return actual >= value;
    case 'lessThanInclusive': return actual <= value;
    case 'in': return Array.isArray(value) && value.includes(actual);
    case 'equal': return actual === value;
    default: return false;
  }
}
