// TenderPage (/tender/:id): the dossier. Editorial layout with a sticky aside (verdict stamp, match ring with "Why?", countdown,
// value, EMD, Save / Compare / Check eligibility / Build plan) and six Radix tabs. Closed tenders are read-only;
// a missing id shows an ErrorState. "Print dossier" stacks every tab for print.css.
// Imports: @data, @engine, @design, ../explore/* helpers.
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Printer, Scale } from 'lucide-react';
import { getTender } from '@data';
import { checkEligibility, matchTenders } from '@engine';
import { Button, Card, CountdownChip, CountryChip, DataDisclaimer, ErrorState, ExplainPanel, MoneyText, PageHeader, Stamp } from '@design';
import { Tabs } from '../explore/ui.jsx';
import ScoreRing from '../explore/ScoreRing.jsx';
import { useCompanyProfile, useCompareIds, useSavedIds, useTodayDate } from '../explore/appAdapter.js';
import { VERDICT_WORD, verdictStamp, sectorLabel } from '../explore/shared.js';
import OverviewTab from './tabs/OverviewTab.jsx';
import LawsTab from './tabs/LawsTab.jsx';
import EligibilityTab from './tabs/EligibilityTab.jsx';
import PolicyTab from './tabs/PolicyTab.jsx';
import HistoryTab from './tabs/HistoryTab.jsx';
import DocumentsTab from './tabs/DocumentsTab.jsx';
import NotesTab from './tabs/NotesTab.jsx';
import '../explore/discovery.css';

function Dossier({ tender: t }) {
  const company = useCompanyProfile();
  const today = useTodayDate();
  const saved = useSavedIds();
  const compare = useCompareIds();
  const [tab, setTab] = useState('overview');
  const [printAll, setPrintAll] = useState(false);
  const closed = t.status === 'closed';
  const eligibility = useMemo(() => checkEligibility(company, t, { today }), [company, t, today]);
  const match = useMemo(() => matchTenders(company, [t], { today })[0], [company, t, today]);

  useEffect(() => {
    if (!printAll) return undefined;
    const done = () => setPrintAll(false);
    window.addEventListener('afterprint', done);
    const raf = requestAnimationFrame(() => window.print());
    return () => { window.removeEventListener('afterprint', done); cancelAnimationFrame(raf); };
  }, [printAll]);

  const sections = [
    { value: 'overview', label: 'Overview', content: <OverviewTab tender={t} today={today} /> },
    { value: 'laws', label: 'Laws that apply', content: <LawsTab tender={t} today={today} /> },
    { value: 'eligibility', label: 'Eligibility', content: <EligibilityTab tender={t} eligibility={eligibility} closed={closed} /> },
    { value: 'policy', label: 'Policy', content: <PolicyTab tender={t} /> },
    { value: 'history', label: 'History', content: <HistoryTab tender={t} company={company} /> },
    { value: 'documents', label: 'Documents', content: <DocumentsTab tender={t} /> },
    { value: 'notes', label: 'Private Notes', content: <NotesTab tender={t} /> },
  ];

  return (
    <main className="d4-page d4-dossier">
      <PageHeader eyebrow={<><span className="d4-mono">{t.id}</span> · <CountryChip code={t.country} /> · {sectorLabel(t.sector)}</>} title={t.title} lead={`${t.buyer.name}`} />
      {closed ? <div className="d4-banner" role="status"><b>This tender is closed.</b> You can read everything here, but you can no longer bid, so planning buttons are switched off.</div> : null}
      <div className="d4-dossier-grid">
        <div className="d4-dossier-main">
          <div className="d4-screen-only"><Tabs label="Dossier sections" items={sections} value={tab} onValueChange={setTab} /></div>
          {printAll ? <div className="d4-print-only">{sections.map((s) => <section key={s.value} data-print-break><h2>{s.label}</h2>{s.content}</section>)}</div> : null}
        </div>
        <aside className="d4-aside" aria-label="Key facts and actions">
          <Card as="section">
            <div className="d4-row" data-tour="eligibility-stamp"><Stamp kind={verdictStamp(eligibility.verdict)} rotate /><span>{VERDICT_WORD[eligibility.verdict]}</span></div>
            {match ? (
              <div className="d4-row" data-tour="match-score"><ScoreRing score={match.score} /><span>Match with your company</span></div>
            ) : null}
            {match ? <div data-tour="why-panel"><ExplainPanel result={match} /></div> : null}
            <dl className="d4-facts d4-facts-tight">
              <div><dt>Deadline</dt><dd><CountdownChip date={t.deadline} /></dd></div>
              <div><dt>Value</dt><dd><MoneyText usd={t.valueUSD} /></dd></div>
              <div><dt>Bid security (EMD)</dt><dd><MoneyText usd={t.emdUSD} /></dd></div>
            </dl>
            <div className="d4-stackbtn">
              <Button variant="secondary" aria-pressed={saved.has(t.id)} onClick={() => saved.toggle(t.id)}>
                {saved.has(t.id) ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}{saved.has(t.id) ? 'Saved' : 'Save'}
              </Button>
              <Button variant="secondary" aria-pressed={compare.has(t.id)} disabled={!compare.has(t.id) && compare.full} onClick={() => compare.toggle(t.id)}>
                <Scale size={16} aria-hidden="true" />{compare.has(t.id) ? 'In compare' : 'Compare'}
              </Button>
              {!closed ? <Button as={Link} to={`/eligibility/${t.id}`} variant="secondary">Check my eligibility</Button> : null}
              {!closed ? <Button as={Link} to={`/plan/${t.id}`} variant="primary">Build my plan</Button> : null}
              <Button variant="ghost" onClick={() => setPrintAll(true)}><Printer size={16} aria-hidden="true" /> Print dossier</Button>
            </div>
          </Card>
        </aside>
      </div>
      <DataDisclaimer />
    </main>
  );
}

/** @returns {JSX.Element} the Tender Dossier page */
export default function TenderPage() {
  const { id } = useParams();
  const tender = getTender(id || '');
  if (!tender) {
    return (
      <main className="d4-page">
        <ErrorState title="We could not find that tender" body="The address may be old or mistyped. Search the map or the list to find it again." action={<Button as={Link} to="/explore" variant="primary">Go to Explore Map</Button>} />
      </main>
    );
  }
  return <Dossier tender={tender} />;
}
