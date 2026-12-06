// Purpose: Gap Closer. Option cards per gap (recommended first) and a total summary with a feasibility line.
// Imports: @design (Badge, formatMoney, Card), ./groups (gapTotals).
import { Badge, Card, formatMoney } from '@design';
import { gapTotals } from './groups.js';

const TYPE = { get_certification: 'Get it done yourself', partner_jv: 'Team up (JV)', seek_relaxation: 'Ask the buyer', prepare_document: 'Prepare a document', not_fixable: 'Cannot be fixed' };

/** Option cards for one gap. @param {{gap:{checkId:string,options:object[],recommended:number},daysToDeadline:number}} p */
export function GapOptions({ gap, daysToDeadline }) {
  const order = gap.options.map((o, i) => ({ o, i })).sort((a, b) => (a.i === gap.recommended ? -1 : b.i === gap.recommended ? 1 : a.o.costUSD - b.o.costUSD));
  return (
    <ul className="el-opts">
      {order.map(({ o, i }) => { const fits = o.days <= Math.max(0, daysToDeadline - 2); return (
        <li key={`${o.type}-${i}`} className={`el-opt ${i === gap.recommended ? 'el-rec' : ''}`}>
          <strong>{TYPE[o.type]}</strong> {i === gap.recommended && <Badge tone="accent">Recommended</Badge>}
          <p>{o.note}</p>
          {o.type !== 'not_fixable' && <p className="el-meta"><span className="mono">{formatMoney(o.costUSD)}</span> · <span className="mono">{o.days} days</span> · <span className={fits ? 'el-ok' : 'el-no'}>{fits ? 'Fits before the deadline' : 'Too slow for this deadline'}</span></p>}
        </li>); })}
    </ul>
  );
}

/** Summary card for all gaps. @param {{gaps:object[],daysToDeadline:number}} p */
export default function GapCloser({ gaps = [], daysToDeadline }) {
  if (!gaps || !gaps.length) return null;
  const blocked = gaps.filter((g) => g?.options?.[0]?.type === 'not_fixable');
  const t = gapTotals(gaps, daysToDeadline);
  return (
    <Card as="section" aria-labelledby="gc-h" className="el-gc">
      <h2 id="gc-h" className="el-h">Gap Closer</h2>
      <p className="el-total">Total to close all gaps: <strong className="mono">{formatMoney(t.costUSD)}</strong> and <strong className="mono">{t.days} days</strong> (jobs run side by side). Deadline in <strong className="mono">{Math.max(0, daysToDeadline)} days</strong>: <strong className={t.feasible ? 'el-ok' : 'el-no'}>{t.feasible ? 'feasible' : 'not feasible'}</strong>.</p>
      {blocked.length > 0 && <p className="el-why">{blocked.length} item{blocked.length > 1 ? 's' : ''} cannot be fixed by effort or money. They are listed in the checklist.</p>}
      <p className="el-why">Open any gap in the checklist above to compare its options.</p>
    </Card>
  );
}
