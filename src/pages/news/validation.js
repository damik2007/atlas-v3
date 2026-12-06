// validation.js: the deterministic "How we validate" checks for a policy event. No judgement, only facts in the data:
// 1) an official source is named, 2) an effective date is known, 3) affected rules are linked and exist.
// A card that fails any check is shown as "Unverified". Pure function, unit tested.

/**
 * @param {{confidence:string, source?:{name?:string,url?:string}, effectiveInDays?:number, affectedClauseIds?:string[]}} event
 * @param {(id:string)=>object|null} getClause
 * @returns {{checks:{id:string,label:string,pass:boolean,detail:string}[], verified:boolean}}
 */
export function validateEvent(event, getClause) {
  const src = event.source || {};
  const hasSource = Boolean(src.name && src.url) && event.confidence === 'verified';
  const hasDate = Number.isFinite(event.effectiveInDays);
  const ids = event.affectedClauseIds || [];
  const linked = ids.length > 0 && ids.every((id) => Boolean(getClause(id)));
  const checks = [
    {
      id: 'source', label: 'Official source named', pass: hasSource,
      detail: hasSource ? `Named: ${src.name}.` : src.name ? `${src.name} is named, but the item is marked as reported, not official.` : 'No source is named.',
    },
    {
      id: 'date', label: 'Effective date known', pass: hasDate,
      detail: hasDate ? (event.effectiveInDays > 0 ? `Starts in ${event.effectiveInDays} days.` : `In force for ${-event.effectiveInDays} days.`) : 'No date is given.',
    },
    {
      id: 'clauses', label: 'Affected rules linked', pass: linked,
      detail: linked ? `${ids.length} ${ids.length === 1 ? 'rule' : 'rules'} linked.` : ids.length ? 'A linked rule is missing from our rule set.' : 'No rule is linked to this change.',
    },
  ];
  return { checks, verified: checks.every((c) => c.pass) };
}
