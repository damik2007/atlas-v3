// CountryPage (/country/:code): header with the real procurement portal link, four stats, policy banner, tender list with
// sector chips, top-6 rules, top buyers and sector bars (hand-drawn d3 SVG), and a button row. Invalid code -> ErrorState.
// Imports: @data, @engine, @design, ../explore/* (shared cards and helpers).
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { awards, getCountry, policyEvents, tendersByCountry } from '@data';
import { matchTenders } from '@engine';
import { AlertBanner, Button, DataDisclaimer, ErrorState, MoneyText, PageHeader, Section, Stat } from '@design';
import TenderList from '../explore/TenderList.jsx';
import { useCompanyProfile, useImpactData, useTodayDate } from '../explore/appAdapter.js';
import { isClosingSoon, isOpen, sectorLabel } from '../explore/shared.js';
import BarChart from './BarChart.jsx';
import CountryRules from './CountryRules.jsx';
import '../explore/discovery.css';

function Body({ country }) {
  const company = useCompanyProfile();
  const today = useTodayDate();
  const impact = useImpactData();
  const [sector, setSector] = useState('');
  const open = useMemo(() => tendersByCountry(country.code).filter(isOpen), [country.code]);
  const results = useMemo(() => matchTenders(company, open, { today }), [company, open, today]);
  const byId = useMemo(() => new Map(results.map((r) => [r.tenderId, r])), [results]);
  const resultOf = useMemo(() => (id) => byId.get(id), [byId]);
  const events = useMemo(() => policyEvents.filter((e) => e.country === country.code && e.status === 'active'), [country.code]);
  const activeCount = (impact.byCountry[country.code] || {}).activeCount ?? events.length;

  const sectorsHere = useMemo(() => {
    const m = new Map();
    open.forEach((t) => m.set(t.sector, (m.get(t.sector) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [open]);
  const shown = useMemo(() => (sector ? open.filter((t) => t.sector === sector) : open), [open, sector]);

  const buyers = useMemo(() => {
    const m = new Map();
    open.forEach((t) => m.set(t.buyer.name, (m.get(t.buyer.name) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5).map(([name, count]) => ({
      label: name, value: count, note: `${awards.filter((a) => a.buyerName === name && a.country === country.code).length} past awards`,
    }));
  }, [open, country.code]);

  const best = results[0];
  const total = open.reduce((s, t) => s + t.valueUSD, 0);

  return (
    <main className="d4-page d4-country">
      <PageHeader eyebrow={country.region} title={country.name} lead={country.blurb} />
      <p className="d4-portal">
        Where these tenders are officially published:{' '}
        <a href={country.procurementPortal.url} target="_blank" rel="noopener noreferrer">{country.procurementPortal.name} <ExternalLink size={14} aria-hidden="true" /></a>
      </p>
      <div className="d4-stats">
        <Stat label="Open tenders" value={open.length} />
        <Stat label="Closing soon" value={open.filter(isClosingSoon).length} hint="Within 10 days" />
        <Stat label="Total value" value={<MoneyText usd={total} compact />} />
        <Stat label="Policy changes active" value={activeCount} />
      </div>

      {events.length ? <div data-tour="policy-banner"><AlertBanner events={events} /></div> : null}

      <Section title="Tenders here" kicker="Open now">
        <div className="d4-chips" role="group" aria-label="Filter by sector">
          <button type="button" className="d4-chip" aria-pressed={!sector} onClick={() => setSector('')}>All sectors</button>
          {sectorsHere.map(([id, n]) => <button key={id} type="button" className="d4-chip" aria-pressed={sector === id} onClick={() => setSector(id)}>{sectorLabel(id)} ({n})</button>)}
        </div>
        <TenderList items={shown} resultOf={resultOf} company={company} today={today} onClear={() => setSector('')} emptyBody={`There are no open tenders in ${country.name} for this sector.`} />
      </Section>

      <Section title="Rules you should know here" kicker="Illustrative summaries"><CountryRules tenders={open} today={today} /></Section>

      <Section title="Who buys here" kicker="Top 5 buyers">
        {buyers.length ? <BarChart items={buyers} unit="tenders" title="Open tenders by buyer" /> : <p className="d4-meta">No open tenders, so no buyers to list.</p>}
      </Section>

      <Section title="Sectors" kicker="Open tenders by sector">
        {sectorsHere.length ? <BarChart items={sectorsHere.slice(0, 8).map(([id, n]) => ({ label: sectorLabel(id), value: n }))} unit="tenders" title="Open tenders by sector" /> : <p className="d4-meta">No open tenders yet.</p>}
      </Section>

      <div className="d4-buttons">
        <Button as={Link} to="/explore" variant="secondary"><ArrowLeft size={16} aria-hidden="true" /> Back to the globe</Button>
        {best ? <Button as={Link} to={`/plan/${best.tenderId}`} variant="primary">Plan a bid here</Button> : null}
      </div>
      <DataDisclaimer />
    </main>
  );
}

/** @returns {JSX.Element} the Country page */
export default function CountryPage() {
  const { code } = useParams();
  const country = getCountry(code || '');
  if (!country) {
    return (
      <main className="d4-page">
        <ErrorState title="We do not have that country" body="The code in the address does not match a country in our sample data. Pick one from the map instead." action={<Button as={Link} to="/explore" variant="primary">Go to Explore Map</Button>} />
      </main>
    );
  }
  return <Body country={country} />;
}
