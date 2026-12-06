// NewsPage (/news): the policy desk. Summary strip (new this week, make things harder, make things easier), filters,
// reverse-chronological cards with validation, and "Rules we should re-check" from staleClauses.
// Impact numbers come from useImpact (one place, Part 3). Imports: @data, @design, ./PolicyCard, ./NewsFilters.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getClause, policyEvents } from '@data';
import { Button, DataDisclaimer, EmptyState, PageHeader, Section, Stat } from '@design';
import { useImpactData } from '../explore/appAdapter.js';
import PolicyCard from './PolicyCard.jsx';
import NewsFilters, { DEFAULT_NEWS_FILTERS } from './NewsFilters.jsx';
import '../explore/discovery.css';

/** @returns {JSX.Element} the Policy News page */
export default function NewsPage() {
  const impact = useImpactData();
  const [filters, setFilters] = useState(DEFAULT_NEWS_FILTERS);
  const set = (patch) => setFilters((f) => ({ ...f, ...patch }));

  const affectedBy = useMemo(() => {
    const m = new Map();
    Object.entries(impact.byTender).forEach(([id, info]) => {
      if (!info.affected) return;
      info.eventIds.forEach((eid) => { const l = m.get(eid) || []; l.push({ id, info }); m.set(eid, l); });
    });
    return m;
  }, [impact]);

  const countryCodes = useMemo(() => [...new Set(policyEvents.map((e) => e.country))].sort(), []);
  const events = useMemo(() => policyEvents
    .filter((e) => (!filters.countries.length || filters.countries.includes(e.country))
      && (!filters.sector || !e.affectedSectors.length || e.affectedSectors.includes(filters.sector))
      && (!filters.status || e.status === filters.status)
      && (!filters.confidence || e.confidence === filters.confidence)
      && (!filters.mine || (affectedBy.get(e.id) || []).length > 0))
    .sort((a, b) => a.publishedDaysAgo - b.publishedDaysAgo || (a.id < b.id ? -1 : 1)), [filters, affectedBy]);

  const active = JSON.stringify(filters) !== JSON.stringify(DEFAULT_NEWS_FILTERS);
  const newThisWeek = policyEvents.filter((e) => e.publishedDaysAgo <= 7).length;
  const stale = impact.staleClauses || [];

  return (
    <main className="d4-page d4-news">
      <PageHeader eyebrow="Policy desk" title="What changed in the rules?" lead="Rule changes that can make a tender easier or harder for your company. Each item shows how we checked it." />
      <div className="d4-stats">
        <Stat label="New this week" value={newThisWeek} />
        <Stat label="Made harder for you" value={impact.summary.worse} hint="Tenders that now look worse" />
        <Stat label="Made easier for you" value={impact.summary.better} hint="Tenders that now look better" />
      </div>
      <div className="d4-explore-body">
        <aside className="d4-rail" aria-label="Filters"><NewsFilters filters={filters} set={set} countryCodes={countryCodes} active={active} onClear={() => setFilters(DEFAULT_NEWS_FILTERS)} /></aside>
        <section className="d4-stage" aria-label="Policy changes">
          <p role="status" className="d4-count">Showing <b>{events.length}</b> of {policyEvents.length} changes</p>
          {events.length ? (
            <ul className="d4-cards">
              {events.map((e) => <li key={e.id}><PolicyCard event={e} affected={affectedBy.get(e.id) || []} /></li>)}
            </ul>
          ) : (
            <EmptyState title="No policy change matches these filters" body="Try a different country or clear the filters." action={<Button variant="primary" onClick={() => setFilters(DEFAULT_NEWS_FILTERS)}>Clear all filters</Button>} />
          )}
        </section>
      </div>
      <Section title="Rules we should re-check" kicker="Being honest about our own data">
        {stale.length ? (
          <ul className="d4-stale">
            {stale.map((s) => {
              const c = getClause(s.clauseId);
              const e = policyEvents.find((x) => x.id === s.eventId);
              return <li key={`${s.clauseId}-${s.eventId}`}><b>{c ? c.title : s.clauseId}</b> was last reviewed before “{e ? e.title : s.eventId}”. Its summary may be out of date.</li>;
            })}
          </ul>
        ) : <p className="d4-meta">No rule summary looks older than the changes above.</p>}
      </Section>
      <div className="d4-buttons"><Button as={Link} to="/explore" variant="primary">See tenders on the map</Button></div>
      <DataDisclaimer />
    </main>
  );
}
