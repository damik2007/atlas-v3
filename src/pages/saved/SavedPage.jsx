// SavedPage (/saved): saved tenders with a deadline timeline, countdown, impact badge when policy changed the result,
// document checklist progress, "Plan" button, and one .ics file with every deadline (built in the browser, no network).
// Imports: @data, @design, ../explore/appAdapter, ./ics, ./DeadlineTimeline.
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, Trash2 } from 'lucide-react';
import { getTender } from '@data';
import { Button, Card, CountdownChip, DataDisclaimer, EmptyState, ImpactBadge, MoneyText, PageHeader, toast } from '@design';
import { useChecklist, useImpactData, useSavedIds } from '../explore/appAdapter.js';
import { downloadIcs, buildIcs } from './ics.js';
import DeadlineTimeline from './DeadlineTimeline.jsx';
import '../explore/discovery.css';

function SavedRow({ tender: t, impact, onRemove }) {
  const { done } = useChecklist(t.id);
  const ready = t.documents.filter((d) => done[d.id]).length;
  const closed = t.status === 'closed';
  return (
    <Card as="article">
      <div className="d4-tcard">
        <div className="d4-tcard-main">
          <h3><Link to={`/tender/${t.id}`}>{t.title}</Link></h3>
          <p className="d4-meta">{t.buyer.name}</p>
          <div className="d4-row">
            <MoneyText usd={t.valueUSD} compact />
            <CountdownChip date={t.deadline} />
            {impact && impact.affected && impact.change !== 'same' ? <ImpactBadge change={impact.change} /> : null}
          </div>
          <p className="d4-meta">Documents ready: {ready} of {t.documents.length}</p>
          <progress className="d4-progress" max={t.documents.length || 1} value={ready} aria-label={`Documents ready for ${t.title}`} />
        </div>
      </div>
      <div className="d4-actions">
        {!closed ? <Button as={Link} to={`/plan/${t.id}`} variant="primary" size="sm">Plan</Button> : null}
        <Button variant="ghost" size="sm" onClick={onRemove} aria-label={`Remove ${t.title} from saved`}><Trash2 size={16} aria-hidden="true" /> Remove</Button>
      </div>
    </Card>
  );
}

/** @returns {JSX.Element} the Saved page */
export default function SavedPage() {
  const saved = useSavedIds();
  const impact = useImpactData();
  const tenders = useMemo(() => saved.ids.map(getTender).filter(Boolean), [saved.ids]);
  const upcoming = tenders.filter((t) => t.status !== 'closed');

  const exportCalendar = () => {
    downloadIcs(buildIcs(upcoming));
    if (typeof toast === 'function') toast(`Calendar file with ${upcoming.length} ${upcoming.length === 1 ? 'deadline' : 'deadlines'} downloaded`);
  };

  return (
    <main className="d4-page d4-saved" data-tour="saved">
      <PageHeader
        eyebrow="Saved" title="Your saved tenders" lead="Everything you want to keep an eye on, in order of deadline."
        actions={upcoming.length ? <Button variant="secondary" onClick={exportCalendar}><CalendarPlus size={16} aria-hidden="true" /> Add all deadlines to my calendar</Button> : null}
      />
      {!tenders.length ? (
        <EmptyState title="You have not saved any tenders yet" body="Press Save on a tender card or dossier and it will appear here with its deadline." action={<Button as={Link} to="/explore" variant="primary">Explore tenders</Button>} />
      ) : (
        <>
          <DeadlineTimeline tenders={tenders} />
          <ul className="d4-cards">
            {[...tenders].sort((a, b) => a.daysToDeadline - b.daysToDeadline).map((t) => (
              <li key={t.id}><SavedRow tender={t} impact={impact.byTender[t.id]} onRemove={() => saved.toggle(t.id)} /></li>
            ))}
          </ul>
          <div className="d4-buttons"><Button as={Link} to="/explore" variant="primary">Find more tenders</Button></div>
        </>
      )}
      <DataDisclaimer />
    </main>
  );
}
