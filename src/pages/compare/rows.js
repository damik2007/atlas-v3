// rows.js: turns the per-tender results into comparison rows and decides the "best" cell(s) in each row.
// Pure function (no React) so it can be unit tested. "best" is only set when the values differ, so a row where
// everything is equal shows no tick.

/**
 * @param {number[]} values @param {'high'|'low'} dir @returns {boolean[]} best flags (all false if all equal)
 */
export function bestFlags(values, dir) {
  const nums = values.map((v) => (Number.isFinite(v) ? v : null));
  const valid = nums.filter((v) => v !== null);
  if (valid.length < 2 || valid.every((v) => v === valid[0])) return nums.map(() => false);
  const target = dir === 'high' ? Math.max(...valid) : Math.min(...valid);
  return nums.map((v) => v === target);
}

/**
 * @param {{t:object, elig:object, match?:object, win:object, price:object, flags:object[]}[]} cols
 * @param {{formatMoney:Function, formatDate:Function, METHOD_LABEL:object, VERDICT_RANK:object, VERDICT_WORD:object}} h
 * @returns {{label:string, cells:{text?:string, best:boolean}[], money?:number[], stamp?:boolean}[]}
 */
export function buildRows(cols, h) {
  const row = (label, values, dir, text, extra = {}) => {
    const best = dir ? bestFlags(values, dir) : values.map(() => false);
    return { label, cells: values.map((v, i) => ({ text: text ? text(v, cols[i]) : String(v), best: best[i] })), ...extra };
  };
  return [
    { ...row('Value', cols.map((c) => c.t.valueUSD), 'high'), money: cols.map((c) => c.t.valueUSD) },
    row('Deadline', cols.map((c) => c.t.deadline.getTime()), 'high', (v, c) => h.formatDate(c.t.deadline)),
    row('How the winner is picked', cols.map(() => 0), null, (v, c) => h.METHOD_LABEL[c.t.method]),
    { ...row('Bid security (EMD)', cols.map((c) => c.t.emdUSD), 'low'), money: cols.map((c) => c.t.emdUSD) },
    row('Late penalty per week', cols.map((c) => c.t.penaltyPctPerWeek), 'low', (v) => `${v}%`),
    row('Days to be paid', cols.map((c) => c.t.paymentDays), 'low', (v) => `${v} days`),
    row('Certificates needed', cols.map((c) => c.t.eligibility.requiredCertifications.length), 'low', (v) => (v === 0 ? 'None' : String(v))),
    { ...row('Can you bid?', cols.map((c) => h.VERDICT_RANK[c.elig.verdict]), 'high', (v, c) => h.VERDICT_WORD[c.elig.verdict]), stamp: true },
    row('Match score', cols.map((c) => (c.match ? c.match.score : NaN)), 'high', (v) => (Number.isFinite(v) ? `${v} out of 100` : 'Not scored')),
    row('Chance of winning', cols.map((c) => c.win.probability), 'high', (v) => `${Math.round(v * 100)}%`),
    { ...row('Price guide (middle)', cols.map((c) => c.price.suggested.mid), null), money: cols.map((c) => c.price.suggested.mid) },
    row('Red flags', cols.map((c) => c.flags.length), 'low', (v) => (v === 0 ? 'None' : String(v))),
  ];
}
