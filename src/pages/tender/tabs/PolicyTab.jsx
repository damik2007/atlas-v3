// PolicyTab: policy events that touch this tender, a Before / After table built from analyzePolicyImpact diff, the
// "Include proposed changes" switch (bound to the store preview flag) and an ImpactBadge. Proposed events are listed but
// only counted in the table when the switch is on.
import { useMemo } from 'react';
import { policyEvents } from '@data';
import { AlertBanner, EmptyState, ImpactBadge, Stamp } from '@design';
import { Toggle } from '../../explore/ui.jsx';
import { usePolicyPreviewState, useImpactData } from '../../explore/appAdapter.js';
import { VERDICT_WORD, formatPolicyValue, pathLabel } from '../../explore/shared.js';

/** @param {{tender:object}} p */
export default function PolicyTab({ tender }) {
  const impact = useImpactData();
  const preview = usePolicyPreviewState();
  const imp = impact.byTender[tender.id];
  const related = useMemo(() => policyEvents.filter((e) => (imp && imp.eventIds.includes(e.id)) || (e.country === tender.country && (!e.affectedSectors.length || e.affectedSectors.includes(tender.sector)))), [imp, tender]);
  const live = related.filter((e) => e.status !== 'repealed');
  const hasProposed = related.some((e) => e.status === 'proposed');

  return (
    <div className="d4-stack" data-tour="policy-banner">
      <Toggle id="policy-preview" checked={preview.on} onChange={preview.set} label="Include proposed changes" hint={hasProposed ? 'Shows what would happen if proposals become rules' : 'No proposals touch this tender right now'} />
      {live.length ? <AlertBanner events={live} tenderId={tender.id} /> : null}
      {!related.length ? <EmptyState title="No policy change touches this tender" body="When a rule changes in this country or sector, the change and its effect on this tender will show here." /> : null}
      {imp && imp.affected ? (
        <section>
          <div className="d4-row"><h2>Before and after</h2><ImpactBadge change={imp.change} /></div>
          <p>Your result: <Stamp kind={imp.before === 'not_eligible' ? 'blocked' : imp.before} >{VERDICT_WORD[imp.before]}</Stamp> before, <Stamp kind={imp.after === 'not_eligible' ? 'blocked' : imp.after}>{VERDICT_WORD[imp.after]}</Stamp> after.</p>
          <table className="d4-table">
            <caption className="d4-sr-only">What changed for this tender</caption>
            <thead><tr><th scope="col">What changed</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
            <tbody>
              {imp.diff.map((d, i) => (
                <tr key={`${d.path}-${i}`}><th scope="row">{pathLabel(d.path)}</th><td>{formatPolicyValue(d.path, d.before)}</td><td>{formatPolicyValue(d.path, d.after)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : related.length ? <p className="d4-meta">The changes above do not alter this tender&apos;s numbers.</p> : null}
    </div>
  );
}
