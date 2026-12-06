// TenderList: sortable list of TenderCards, 50 rows then "Show more". Used by the Explore List tab and the Country page.
// Sort options: Best match, Closing soon, Largest value. Imports: ./TenderCard, ./appAdapter, @design.
import { useMemo, useState } from 'react';
import { Button, EmptyState } from '@design';
import TenderCard from './TenderCard.jsx';
import { useCompareIds, useSavedIds } from './appAdapter.js';

const SORTS = [
  { id: 'match', label: 'Best match' },
  { id: 'soon', label: 'Closing soon' },
  { id: 'value', label: 'Largest value' },
];

/**
 * @param {{items:object[], resultOf:(id:string)=>object|undefined, company:object, today:Date, onClear?:()=>void, emptyBody?:string}} p
 */
export default function TenderList({ items, resultOf, company, today, onClear, emptyBody }) {
  const [sort, setSort] = useState('match');
  const [limit, setLimit] = useState(50);
  const saved = useSavedIds();
  const compare = useCompareIds();

  const sorted = useMemo(() => {
    const arr = [...items];
    if (sort === 'match') arr.sort((a, b) => ((resultOf(b.id) || { score: 0 }).score - (resultOf(a.id) || { score: 0 }).score) || (a.id < b.id ? -1 : 1));
    else if (sort === 'soon') arr.sort((a, b) => a.daysToDeadline - b.daysToDeadline || (a.id < b.id ? -1 : 1));
    else arr.sort((a, b) => b.valueUSD - a.valueUSD || (a.id < b.id ? -1 : 1));
    return arr;
  }, [items, sort, resultOf]);

  if (!items.length) {
    return (
      <EmptyState
        title="No tenders match these filters"
        body={emptyBody || 'Try removing a filter or searching with fewer words.'}
        action={onClear ? <Button variant="primary" onClick={onClear}>Clear all filters</Button> : null}
      />
    );
  }

  return (
    <div className="d4-list">
      <div className="d4-sortbar" role="group" aria-label="Sort tenders">
        <span>Sort by</span>
        {SORTS.map((s) => (
          <button key={s.id} type="button" className="d4-chip" aria-pressed={sort === s.id} onClick={() => setSort(s.id)}>{s.label}</button>
        ))}
      </div>
      <ul className="d4-cards">
        {sorted.slice(0, limit).map((t) => (
          <li key={t.id}>
            <TenderCard
              tender={t} match={resultOf(t.id)} company={company} today={today}
              saved={saved.has(t.id)} compared={compare.has(t.id)} compareFull={compare.full}
              onSave={saved.toggle} onCompare={compare.toggle}
            />
          </li>
        ))}
      </ul>
      {sorted.length > limit ? <Button variant="secondary" onClick={() => setLimit((l) => l + 50)}>Show more ({sorted.length - limit} left)</Button> : null}
    </div>
  );
}
