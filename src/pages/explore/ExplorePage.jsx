// ExplorePage (/explore): filters + Globe | Flat map | List. The globe chunk is React.lazy and wrapped in an error boundary;
// if WebGL is missing or fails we switch to the flat map with a note. Reduced motion opens on the flat map.
// Filters only change the tender list; the globe re-colours from it without being rebuilt.
// Imports: @design, @app via ./appAdapter, @app (useImpact through adapter), ./useGlobeData, ./FilterRail, ./TenderList.
import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, Map as MapIcon, List, SlidersHorizontal, Scale } from 'lucide-react';
import { Button, DataDisclaimer, PageHeader } from '@design';
import { Tabs, Sheet } from './ui.jsx';
import FilterRail from './FilterRail.jsx';
import FlatMap from './FlatMap.jsx';
import TenderList from './TenderList.jsx';
import GlobeBoundary from './GlobeBoundary.jsx';
import { useGlobeData } from './useGlobeData.js';
import { useExploreFilters } from './useExploreFilters.js';
import { useCompanyProfile, useCompareIds, useImpactData, useTodayDate } from './appAdapter.js';
import './discovery.css';

const GlobeView = lazy(() => import('./GlobeView.jsx'));

function useMedia(query) {
  const [m, setM] = useState(() => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(query).matches : false));
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const mq = window.matchMedia(query);
    const h = () => setM(mq.matches);
    mq.addEventListener('change', h);
    h();
    return () => mq.removeEventListener('change', h);
  }, [query]);
  return m;
}

function GlobeSkeleton() {
  return <div className="d4-globe-wrap" data-tour="globe"><div className="d4-ring-skeleton" role="status" aria-label="Loading the globe"><span /></div></div>;
}

/** @returns {JSX.Element} the Explore Map page */
export default function ExplorePage() {
  const company = useCompanyProfile();
  const today = useTodayDate();
  const impact = useImpactData();
  const compare = useCompareIds();
  const state = useExploreFilters(company, today);
  const data = useGlobeData(state.filtered);
  const narrow = useMedia('(max-width: 900px)');
  const reduceMotion = useMedia('(prefers-reduced-motion: reduce)');
  const [tab, setTab] = useState(() => (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'flat' : 'globe'));
  const [failed, setFailed] = useState('');
  const [sheet, setSheet] = useState(false);

  const pins = useMemo(() => {
    const out = {};
    Object.entries(impact.byCountry || {}).forEach(([code, v]) => { const n = (v.activeCount || 0) + (v.proposedCount || 0); if (n > 0) out[code] = n; });
    return out;
  }, [impact]);

  const fail = (why) => { setFailed(why); setTab((t) => (t === 'globe' ? 'flat' : t)); };
  const tabs = [
    {
      value: 'globe', label: 'Globe', icon: <Globe2 size={18} aria-hidden="true" />,
      content: failed ? <p className="d4-note" role="status">{failed} Showing the flat map instead.</p> : (
        <GlobeBoundary onError={() => fail('The 3D globe stopped working.')} fallback={<FlatMap data={data} pins={pins} />}>
          <Suspense fallback={<GlobeSkeleton />}><GlobeView data={data} pins={pins} onFail={fail} /></Suspense>
        </GlobeBoundary>
      ),
    },
    {
      value: 'flat', label: 'Flat map', icon: <MapIcon size={18} aria-hidden="true" />,
      content: (
        <>
          {failed ? <p className="d4-note" role="status">{failed} The flat map shows the same information.</p> : null}
          {reduceMotion && !failed ? <p className="d4-note">Your device asks for less motion, so the flat map opens first. The globe tab is still there.</p> : null}
          <FlatMap data={data} pins={pins} />
        </>
      ),
    },
    {
      value: 'list', label: 'List', icon: <List size={18} aria-hidden="true" />,
      content: <TenderList items={state.filtered} resultOf={state.resultOf} company={company} today={today} onClear={state.clear} />,
    },
  ];

  const actions = compare.ids.length ? (
    <Button as={Link} to={`/compare?ids=${compare.ids.join(',')}`} variant="secondary"><Scale size={16} aria-hidden="true" /> Compare {compare.ids.length} {compare.ids.length === 1 ? 'tender' : 'tenders'}</Button>
  ) : null;

  return (
    <main className="d4-page d4-explore">
      <PageHeader eyebrow="Explore" title="Where are the tenders?" lead="Darker countries have more open tenders. Point at a country to see the numbers, then click it to open its page." actions={actions} />
      <div className="d4-explore-body">
        {!narrow ? <aside className="d4-rail" data-tour="filters" aria-label="Filters"><FilterRail state={state} shown={state.filtered.length} idPrefix="rail" /></aside> : null}
        <section className="d4-stage" aria-label="Map and list">
          {narrow ? (
            <div className="d4-filter-open" data-tour="filters">
              <Button variant="secondary" onClick={() => setSheet(true)}><SlidersHorizontal size={16} aria-hidden="true" /> Filters{state.chips.length ? ` (${state.chips.length})` : ''}</Button>
              <span role="status">{state.filtered.length} tenders</span>
            </div>
          ) : null}
          <Tabs label="How to look at the tenders" items={tabs} value={tab} onValueChange={setTab} />
        </section>
      </div>
      {narrow ? <Sheet open={sheet} onOpenChange={setSheet} title="Filters"><FilterRail state={state} shown={state.filtered.length} idPrefix="sheet" /><Button variant="primary" onClick={() => setSheet(false)}>Show {state.filtered.length} tenders</Button></Sheet> : null}
      <DataDisclaimer />
    </main>
  );
}
