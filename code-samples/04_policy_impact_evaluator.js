// 04: Statutory Policy Impact Evaluator (src/engine/policy.js)
// Applies legislative gazette modifications immutably across portfolio tenders
export function applyPolicyEvent(tender, policyEvent) {
  const modified = JSON.parse(JSON.stringify(tender));
  for (const patch of policyEvent.modifications || []) {
    if (patch.op === 'multiply') {
      modified[patch.field] = Math.round(modified[patch.field] * patch.value);
    } else if (patch.op === 'set') {
      modified[patch.field] = patch.value;
    }
  }
  return modified;
}
