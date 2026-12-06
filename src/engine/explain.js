// E11 explainScore: turns any engine result into {headline, lines[]} using only numbers inside that result.
// Handles: match result, eligibility, win probability, price guide, roadmap, policy impact, what-if, law list, gap list, flag list.
import { fmtUSD, round } from './util.js';

const pct = (x) => `${round(x * 100, 1)}%`;
const out = (headline, lines) => ({ headline, lines });

/**
 * @param {any} r a result from any engine function
 * @returns {{headline:string, lines:string[]}}
 */
export function explainScore(r) {
  if (Array.isArray(r)) return explainList(r);
  if (!r || typeof r !== 'object') return out('No result to explain', ['Nothing was calculated yet.']);
  if (r.breakdown) return out(`Match score: ${r.score} out of 100`, [
    ...r.breakdown.map((b) => `${b.factor}: ${b.points} of ${round(b.weight * 100, 0)} points (weight ${b.weight} x score ${b.raw}). ${b.why}`),
    `Total: ${r.breakdown.map((b) => b.points).join(' + ')} = ${r.score}`]);
  if (r.checks) return out(`Eligibility: ${r.verdict.replace('_', ' ')} (score ${r.score} out of 100)`, [
    ...r.checks.map((c) => `${c.label}: ${c.status.toUpperCase()}. Needed ${c.required}; you have ${c.actual}. ${c.why}`),
    `Score = 100 x (${r.checks.filter((c) => c.status === 'pass').length} passes + 0.5 x ${r.checks.filter((c) => c.status === 'gap').length} gaps) / ${r.checks.length} checks`]);
  if (typeof r.probability === 'number') return out(`Chance of winning: ${pct(r.probability)} (likely ${pct(r.low)} to ${pct(r.high)})`, r.factors.map((f) => `${f.label}: ${f.effect}`));
  if (r.suggested) return out(`Typical winning discount: ${r.p50}%`, [`Quarter of winners went below ${r.p25}% off; three quarters below ${r.p75}% off.`, `Suggested bid: ${fmtUSD(r.suggested.low)} (bold), ${fmtUSD(r.suggested.mid)} (typical), ${fmtUSD(r.suggested.high)} (safe).`, r.note]);
  if (r.steps) return out(r.error ? 'Plan could not be built' : r.feasible ? `Plan fits: ${r.totalWorkingDays} working days of work` : `Plan is ${r.daysShort} working days too long`, [
    ...(r.error ? [r.error] : []),
    `The longest chain is: ${r.criticalPath.join(' > ')}.`,
    ...r.steps.map((s) => `${s.title}: ${s.durationDays} working days, ${s.critical ? 'on the critical path' : `${s.slackDays} days of spare time`}.`)]);
  if (r.byTender) return out(`${r.summary.affectedTenders} tenders touched by policy changes`, [`${r.summary.worse} got harder, ${r.summary.better} got easier.`, `${r.summary.newlyBlocked.length} are newly blocked.`, `${r.staleClauses.length} rule summaries may be out of date.`]);
  if (r.delta) return out(`What-if: score moves by ${r.delta.score}`, [`Eligibility score ${r.before.eligibility.score} to ${r.after.eligibility.score}.`, `Win chance ${pct(r.before.win.probability)} to ${pct(r.after.win.probability)}.`, `Checks now passing: ${r.delta.newlyPassed.join(', ') || 'none'}.`, `Checks no longer passing: ${r.delta.newlyFailed.join(', ') || 'none'}.`]);
  return out('Result', Object.entries(r).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v)).map(([k, v]) => `${k}: ${v}`));
}

function explainList(a) {
  if (!a.length) return out('Nothing to show', ['The list is empty.']);
  if (a[0].clause) return out(`${a.length} rules apply`, a.map((x) => `${x.clause.title}: ${x.matched.map((m) => `${m.fact} ${m.operator} ${JSON.stringify(m.value)} (yours: ${JSON.stringify(m.actual)})`).join('; ') || 'linked by the tender'}.`));
  if (a[0].options) return out(`${a.length} gaps to close`, a.map((g) => `${g.checkId}: best option is ${g.options[g.recommended].type.replace(/_/g, ' ')}.`));
  if (a[0].severity) return out(`${a.length} warning signs`, a.map((f) => `${f.severity.toUpperCase()}: ${f.title}. ${f.why}`));
  if (a[0].tenderId) return out(`${a.length} tenders scored`, a.map((m) => `${m.tenderId}: ${m.score} out of 100`));
  return out('Result', [`${a.length} items.`]);
}
