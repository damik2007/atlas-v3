// Policy and score pieces: AlertBanner (policy change), ExplainPanel ("Why this score?").
// AlertBanner: left saffron bar, dismissed for this browser session only (sessionStorage, wrapped in try/catch).
// ExplainPanel: collapsible; headline + lines from explainScore(result), then a table with pure-CSS weight bars.
import { useState } from 'react';
import { Megaphone, ChevronDown } from 'lucide-react';
import { explainScore } from '@engine';
import { Button, IconButton } from './Button.jsx';
import { X } from 'lucide-react';

const KEY = 'atlas:dismissed-banners';
const readDismissed = () => { try { return JSON.parse(sessionStorage.getItem(KEY) || '[]'); } catch { return []; } };
const writeDismissed = (a) => { try { sessionStorage.setItem(KEY, JSON.stringify(a)); } catch { /* ignore */ } };

/** @param {{event?:any, events?:any[], tenderId?:string, onSeeChange?:(events:any[], tenderId?:string)=>void}} p */
export function AlertBanner({ event, events, tenderId, onSeeChange }) {
  const list = events || (event ? [event] : []);
  const id = list.map((e) => e.id).join('+');
  const [gone, setGone] = useState(() => readDismissed().includes(id));
  if (!list.length || gone) return null;
  const first = list[0];
  const extra = list.length > 1 ? ` (and ${list.length - 1} more)` : '';
  return (
    <div className="at-alert" role="region" aria-label="Policy change" data-tour="policy-banner">
      <Megaphone size={22} strokeWidth={1.5} aria-hidden="true" />
      <div>
        <p className="at-alert__t">{`Policy changed: ${first.title}${extra}`}</p>
        <p className="at-alert__d">{first.summary}</p>
      </div>
      <div className="at-row at-alert__act">
        <Button variant="secondary" size="sm" onClick={() => onSeeChange?.(list, tenderId)}>See what changed</Button>
        <IconButton icon={X} label="Dismiss for this session" onClick={() => { writeDismissed([...readDismissed(), id]); setGone(true); }} />
      </div>
    </div>
  );
}

/** @param {{result:any, title?:string}} p  result = a match result ({breakdown}) or an eligibility result ({checks}) */
export function ExplainPanel({ result, title = 'Why this score?' }) {
  const [open, setOpen] = useState(false);
  if (!result) return null;
  const ex = explainScore(result);
  const rows = result.breakdown || null;
  const checks = result.checks || null;
  const maxW = rows ? Math.max(1, ...rows.map((r) => r.weight)) : 1;
  return (
    <div className="at-explain" data-tour="why-panel">
      <button type="button" className="at-explain__btn" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{title}</span>
        <ChevronDown size={20} strokeWidth={1.5} aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform var(--t-med) var(--ease)' }} />
      </button>
      {open ? (
        <div className="at-explain__body">
          <p style={{ fontWeight: 600 }}>{ex.headline}</p>
          {ex.lines?.length ? <ul>{ex.lines.map((l, i) => <li key={i}>{l}</li>)}</ul> : null}
          <div className="at-table-wrap">
            {rows ? (
              <table>
                <thead><tr><th>Factor</th><th>Weight</th><th>Points</th><th>Why</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.factor}>
                      <td>{r.factor}</td>
                      <td><span className="at-bar" role="img" aria-label={`Weight ${r.weight}`}><span style={{ width: `${(r.weight / maxW) * 100}%` }} /></span></td>
                      <td className="at-mono">{Math.round(r.points * 10) / 10}</td>
                      <td>{r.why}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : checks ? (
              <table>
                <thead><tr><th>Check</th><th>Needed</th><th>You have</th><th>Result</th></tr></thead>
                <tbody>
                  {checks.map((c) => (
                    <tr key={c.id}><td>{c.label}</td><td>{c.required}</td><td>{c.actual}</td><td>{c.status === 'pass' ? 'Pass' : c.status === 'gap' ? 'Gap, fixable' : 'Blocked'}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
