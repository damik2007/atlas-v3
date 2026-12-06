// DocumentsTab: checklist of documents the bid needs. Ticks persist through the store (toggleChecklist), with a progress bar
// and a clear "Required" tag on mandatory items.
import { useChecklist } from '../../explore/appAdapter.js';

/** @param {{tender:object}} p */
export default function DocumentsTab({ tender }) {
  const { done, toggle } = useChecklist(tender.id);
  const docs = tender.documents;
  const ready = docs.filter((d) => done[d.id]).length;
  const mandatory = docs.filter((d) => d.mandatory);
  const mandatoryReady = mandatory.filter((d) => done[d.id]).length;
  return (
    <div className="d4-stack">
      <div>
        <p role="status"><b>{ready} of {docs.length}</b> documents ready · <b>{mandatoryReady} of {mandatory.length}</b> required ones ready</p>
        <progress className="d4-progress" max={docs.length || 1} value={ready} aria-label="Documents ready" />
      </div>
      <ul className="d4-checklist">
        {docs.map((d) => (
          <li key={d.id}>
            <label>
              <input type="checkbox" checked={!!done[d.id]} onChange={() => toggle(d.id)} />
              <span>{d.label}</span>
              {d.mandatory ? <em className="d4-req">Required</em> : <em className="d4-opt">Helpful</em>}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}
