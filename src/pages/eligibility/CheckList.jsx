// Purpose: grouped Needs / You have checklist with words on every mark and a "How to fix this" expander.
// Imports: @design (Term), ./groups, ./GapOptions.
import { Term } from '@design';
import { GROUPS, TERMS, MARK } from './groups.js';
import { GapOptions } from './GapCloser.jsx';

/** @param {{checks:object[],gaps:object[],daysToDeadline:number}} p */
export default function CheckList({ checks, gaps, daysToDeadline }) {
  return (
    <div className="el-groups">
      {GROUPS.map((g) => (
        <section key={g.name} aria-labelledby={`g-${g.name}`} className="el-group">
          <h3 id={`g-${g.name}`} className="el-h">{g.name}</h3>
          <ul className="el-list">
            {checks.filter((c) => g.ids.includes(c.id)).map((c) => {
              const gap = gaps.find((x) => x.checkId === c.id);
              return (
                <li key={c.id} className={`el-row-item el-${c.status}`}>
                  <div className="el-label">{TERMS[c.id] ? <Term id={TERMS[c.id]}>{c.label}</Term> : c.label}<span className={`el-mark el-mark-${c.status}`}>{c.status === 'pass' ? '✓' : c.status === 'gap' ? '!' : '✕'} {MARK[c.status]}</span></div>
                  <dl className="el-nh"><div><dt>Needs</dt><dd>{c.required}</dd></div><div><dt>You have</dt><dd>{c.actual}</dd></div></dl>
                  <p className="el-why">{c.why}</p>
                  {gap && <details><summary>How to fix this</summary><GapOptions gap={gap} daysToDeadline={daysToDeadline} /></details>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
