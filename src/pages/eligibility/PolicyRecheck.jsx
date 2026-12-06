// Purpose: Before/After policy re-check. Two columns, changed rows highlighted, ImpactBadge, banner, proposed toggle.
// Imports: @design (AlertBanner, ImpactBadge, Switch, Card), ./groups.
import { AlertBanner, ImpactBadge, Switch, Card } from '@design';
import { VERDICT_WORDS, MARK } from './groups.js';

/** @param {{before:object,after:object,entry:object,events:object[],applyOn:boolean,setApplyOn:(v:boolean)=>void,includeProposed:boolean,setIncludeProposed:(v:boolean)=>void}} p */
export default function PolicyRecheck({ before, after, entry, events, applyOn, setApplyOn, includeProposed, setIncludeProposed }) {
  const changedIds = new Set(before.checks.filter((c, i) => c.status !== after.checks[i].status || c.required !== after.checks[i].required).map((c) => c.id));
  const hit = events.filter((e) => entry?.eventIds.includes(e.id));
  return (
    <Card as="section" aria-labelledby="pr-h" className="el-pr" data-tour="policy-banner">
      <h2 id="pr-h" className="el-h">Before and after policy changes</h2>
      <div className="el-switches">
        <Switch checked={applyOn} onCheckedChange={setApplyOn} label="Apply latest policy changes" />
        <Switch checked={includeProposed} onCheckedChange={setIncludeProposed} label="Include proposed changes" />
      </div>
      {entry?.affected && hit.length > 0 ? (
        <AlertBanner events={hit}>Because of {hit.map((e) => e.id).join(', ')}, you were <strong>{VERDICT_WORDS[entry.before]}</strong> and are now <strong>{VERDICT_WORDS[entry.after]}</strong>. <ImpactBadge change={entry.change} /></AlertBanner>
      ) : <p className="el-why">No policy change touches this tender right now.</p>}
      <div className="el-scroll">
        <table className="el-table">
          <caption className="sr-only">Each rule before and after policy changes. Changed rows are marked.</caption>
          <thead><tr><th scope="col">Rule</th><th scope="col">Before policy</th><th scope="col">After policy</th></tr></thead>
          <tbody>{before.checks.map((c, i) => { const a = after.checks[i]; const ch = changedIds.has(c.id); return (
            <tr key={c.id} className={ch ? 'el-changed' : undefined}>
              <th scope="row">{c.label}{ch && <span className="el-flag"> Changed</span>}</th>
              <td>{MARK[c.status]}<br /><span className="mono el-small">Needs {c.required}</span></td>
              <td>{MARK[a.status]}<br /><span className="mono el-small">Needs {a.required}</span></td>
            </tr>); })}</tbody>
        </table>
      </div>
    </Card>
  );
}
