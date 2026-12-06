// ComparePage (/compare?ids=a,b,c): up to 3 tenders side by side. The best value in each row gets a quiet tick plus a
// "Best in this row" label for screen readers (never colour alone). The table stacks on phones. Add and remove through a
// picker dialog; the address bar is the source of truth, falling back to the compare tray in the store.
// Imports: @data, @engine, @design, ../explore/* helpers.
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Plus, X } from 'lucide-react';
import { awards, getTender, tenders } from '@data';
import { checkEligibility, estimateWinProbability, matchTenders, priceGuide, redFlags } from '@engine';
import { Button, DataDisclaimer, EmptyState, ExplainPanel, MoneyText, PageHeader, Stamp } from '@design';
import { formatDate, formatMoney } from '@design/format';
import { Sheet } from '../explore/ui.jsx';
import { useCompanyProfile, useCompareIds, useSavedIds, useTodayDate } from '../explore/appAdapter.js';
import { METHOD_LABEL, VERDICT_RANK, VERDICT_WORD, verdictStamp, isOpen } from '../explore/shared.js';
import { buildRows } from './rows.js';
import '../explore/discovery.css';

/** @returns {JSX.Element} the Compare page */
export default function ComparePage() {
  const [params, setParams] = useSearchParams();
  const tray = useCompareIds();
  const saved = useSavedIds();
  const company = useCompanyProfile();
  const today = useTodayDate();
  const [picker, setPicker] = useState(false);
  const [query, setQuery] = useState('');

  const ids = useMemo(() => {
    const raw = params.get('ids');
    const list = raw ? raw.split(',') : tray.ids;
    return [...new Set(list)].filter((id) => getTender(id)).slice(0, 3);
  }, [params, tray.ids]);
  const items = useMemo(() => ids.map(getTender), [ids]);

  const cols = useMemo(() => items.map((t) => ({
    t,
    elig: checkEligibility(company, t, { today }),
    match: matchTenders(company, [t], { today })[0],
    win: estimateWinProbability(t, awards, company),
    price: priceGuide(t, awards),
    flags: redFlags(t, awards, { today }),
  })), [items, company, today]);

  const rows = useMemo(() => buildRows(cols, { formatMoney, formatDate, METHOD_LABEL, VERDICT_RANK, VERDICT_WORD }), [cols]);
  const write = (next) => setParams(next.length ? { ids: next.join(',') } : {}, { replace: true });
  const remove = (id) => { write(ids.filter((x) => x !== id)); if (tray.has(id)) tray.toggle(id); };
  const add = (id) => { if (ids.length < 3 && !ids.includes(id)) { write([...ids, id]); if (!tray.has(id) && !tray.full) tray.toggle(id); } setPicker(false); };

  const pool = useMemo(() => {
    const q = query.trim().toLowerCase();
    const open = tenders.filter(isOpen).filter((t) => !ids.includes(t.id) && (!q || `${t.title} ${t.buyer.name}`.toLowerCase().includes(q)));
    open.sort((a, b) => Number(saved.has(b.id)) - Number(saved.has(a.id)) || (a.id < b.id ? -1 : 1));
    return open.slice(0, 30);
  }, [query, ids, saved]);

  return (
    <main className="d4-page d4-compare">
      <PageHeader eyebrow="Compare" title="Side by side" lead="Pick up to three tenders. A tick marks the better value in each row." actions={ids.length < 3 ? <Button variant="secondary" onClick={() => setPicker(true)}><Plus size={16} aria-hidden="true" /> Add a tender</Button> : null} />
      {!cols.length ? (
        <EmptyState
          title="Nothing to compare yet"
          body="Press Compare on any tender card, or add tenders here. You can compare up to three."
          action={<div className="d4-buttons"><Button variant="primary" onClick={() => setPicker(true)}>Add a tender</Button><Button as={Link} to="/explore" variant="secondary">Browse tenders</Button></div>}
        />
      ) : (
        <>
          <div className="d4-table-wrap">
            <table className="d4-table d4-cmp">
              <caption className="d4-sr-only">Comparison of {cols.length} tenders</caption>
              <thead>
                <tr>
                  <td />
                  {cols.map(({ t }) => (
                    <th scope="col" key={t.id}>
                      <Link to={`/tender/${t.id}`}>{t.title}</Link>
                      <button type="button" className="d4-ctl" aria-label={`Remove ${t.title} from the comparison`} onClick={() => remove(t.id)}><X size={16} aria-hidden="true" /></button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    {r.cells.map((c, i) => (
                      <td key={cols[i].t.id} data-col={cols[i].t.id}>
                        {r.stamp ? <Stamp kind={verdictStamp(cols[i].elig.verdict)} /> : r.money ? <MoneyText usd={r.money[i]} compact /> : c.text}
                        {c.best ? <span className="d4-best"><Check size={14} aria-hidden="true" /><span className="d4-sr-only">Best in this row</span></span> : null}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row">Why these numbers?</th>
                  {cols.map(({ t, match }) => <td key={t.id} data-col={t.id}>{match ? <ExplainPanel result={match} /> : null}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="d4-buttons"><Button as={Link} to="/explore" variant="primary">Back to Explore Map</Button></div>
        </>
      )}
      <Sheet open={picker} onOpenChange={setPicker} title="Add a tender to compare" side="center">
        <label htmlFor="cmp-q" className="d4-field-label">Search</label>
        <input id="cmp-q" type="search" className="d4-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Title or buyer" />
        <ul className="d4-picklist">
          {pool.map((t) => (
            <li key={t.id}><span>{t.title}{saved.has(t.id) ? ' (saved)' : ''}</span><Button variant="secondary" size="sm" onClick={() => add(t.id)}>Add</Button></li>
          ))}
          {!pool.length ? <li>No tender matches that search.</li> : null}
        </ul>
      </Sheet>
      <DataDisclaimer />
    </main>
  );
}
