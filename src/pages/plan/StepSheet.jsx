// Purpose: side sheet with the details of one roadmap station and the "Mark done" checkbox. Imports: @design (Card), date-fns/format.
import { format } from 'date-fns';
import { Card } from '@design';
import { LANE_NAMES } from './layout.js';

/** @param {{step:object|null,steps:object[],done:boolean,onToggle:()=>void,onClose:()=>void,clauseTitles:string[]}} p */
export default function StepSheet({ step, steps, done, onToggle, onClose, clauseTitles }) {
  if (!step) return null;
  const title = (id) => steps.find((s) => s.id === id)?.title || id;
  const unlocks = steps.filter((s) => s.dependsOn.includes(step.id));
  return (
    <Card as="aside" className="pl-sheet" aria-label={`Details: ${step.title}`}>
      <button type="button" className="pl-x" onClick={onClose} aria-label="Close details">Close</button>
      <h3 className="pl-h">{step.title}</h3>
      <p>{step.detail}</p>
      <dl className="pl-dl">
        <div><dt>Lane</dt><dd>{LANE_NAMES[step.lane]}</dd></div>
        <div><dt>Starts</dt><dd className="mono">{format(step.start, 'd MMM yyyy')}</dd></div>
        <div><dt>Finish by</dt><dd className="mono">{format(step.end, 'd MMM yyyy')}</dd></div>
        <div><dt>Takes</dt><dd className="mono">{step.durationDays} days</dd></div>
        <div><dt>Spare time</dt><dd className="mono">{step.slackDays} days</dd></div>
        <div><dt>Needs first</dt><dd>{step.dependsOn.length ? step.dependsOn.map(title).join(', ') : 'Nothing. You can start now.'}</dd></div>
        <div><dt>Unlocks</dt><dd>{unlocks.length ? unlocks.map((s) => s.title).join(', ') : 'This is the last stop.'}</dd></div>
      </dl>
      {step.critical && <p className="pl-crit">If any of these slips, you miss the deadline.</p>}
      {step.changedByPolicy && <p className="pl-pol">New or changed because of a policy update.</p>}
      {clauseTitles.length > 0 && <p><strong>Rules behind this step:</strong> {clauseTitles.join('; ')}</p>}
      <label className="pl-done"><input type="checkbox" checked={done} onChange={onToggle} /> Mark done</label>
    </Card>
  );
}
