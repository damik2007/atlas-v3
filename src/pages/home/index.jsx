// Home: greeting, three-step strip, hero globe (lazy, with SVG fallback), "What changed for you", "Closing soon", "How ATLAS decides".
// Imports: @design, @app (useCompany, useImpact, useAuth, useToday), @data, @engine. GlobeHero comes from Part 4 if present.
import { lazy, Suspense, useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { tenders, getTender } from '@data';
import { matchTenders, checkEligibility } from '@engine';
import { Card, Section, Stamp, CountdownChip, MoneyText, ImpactBadge, CountryChip, EmptyState, ErrorState, Button, Stat, DataDisclaimer } from '@design';
import { useAuth, useCompany, useImpact, useToday } from '@app';
import { GlobeIllustration } from '../../app/illustrations.jsx';
import { ErrorBoundary } from '../../app/ErrorBoundary.jsx';
import demoMatches from '../../data/precomputed/demoMatches.json';
import './home.css';

const globeMods = import.meta.glob('/src/pages/explore/GlobeHero.jsx');
const loader = globeMods['/src/pages/explore/GlobeHero.jsx'];
const GlobeHero = loader ? lazy(() => loader().then((m) => ({ default: m.default || m.GlobeHero }))) : null;

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

const STEPS = [
  { n: 1, t: 'Tell us about your company', d: 'Turnover, projects and certificates. We use them to score every tender.', to: '/company', go: 'Open My Company' },
  { n: 2, t: 'Pick a country on the map', d: 'Turn the globe, tap a country and see which tenders are open there.', to: '/explore', go: 'Open the map' },
  { n: 3, t: 'Get your step-by-step plan', d: 'A day-by-day route from today to the submission deadline.', to: '/plan', go: 'Open My Plan' },
];
const STAMP = { eligible: 'eligible', gap: 'gap', not_eligible: 'blocked' };

function greeting(name) {
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const first = (name || '').trim().split(/\s+/)[0];
  return first ? `${part}, ${first}.` : `${part}.`;
}

function Hero() {
  const [load3D, setLoad3D] = useState(false);
  const fallback = <GlobeIllustration height={320} />;

  useEffect(() => {
    if (!GlobeHero || !hasWebGL()) return;
    if (typeof window !== 'undefined' && window.innerWidth < 768) return;
    if ('requestIdleCallback' in window) {
      const handle = requestIdleCallback(() => setLoad3D(true), { timeout: 4000 });
      return () => cancelIdleCallback(handle);
    }
    const timer = setTimeout(() => setLoad3D(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  if (!load3D || !GlobeHero || !hasWebGL()) {
    return fallback;
  }

  return (
    <ErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GlobeHero height={320} />
      </Suspense>
    </ErrorBoundary>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { company } = useCompany();
  const impact = useImpact();
  const today = useToday();

  const affected = useMemo(() => Object.entries(impact.byTender || {})
    .filter(([, v]) => v.affected)
    .sort((a, b) => (a[1].change === 'worse' ? -1 : 0) - (b[1].change === 'worse' ? -1 : 0) || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([id, v]) => ({ t: getTender(id), v }))
    .filter((x) => x.t), [impact]);

  const closing = useMemo(() => {
    if (demoMatches[company?.id]?.closingSoon) {
      return demoMatches[company.id].closingSoon.map((r) => {
        const t = getTender(r.tenderId);
        return t ? { t, score: r.score, verdict: r.verdict } : null;
      }).filter(Boolean);
    }
    try {
      return matchTenders(company, tenders, { today, filters: { closingSoon: true } }).slice(0, 6).map((r) => {
        const t = getTender(r.tenderId);
        return t ? { t, score: r.score, verdict: checkEligibility(company, t, { today }).verdict } : null;
      }).filter(Boolean);
    } catch (err) { console.error('Closing soon failed', err); return null; }
  }, [company, today]);

  const s = impact.summary || { affectedTenders: 0, worse: 0, better: 0 };
  return (
    <div className="at-container">
      <div className="hm-greet">
        <h1>{greeting(user?.name)}</h1>
        <p style={{ fontSize: 'var(--fs-3)', color: 'var(--ink-2)', maxWidth: '52ch' }}>ATLAS finds tenders around the world, explains the rules, checks if your company can bid, and plans each day until you submit.</p>
      </div>

      <nav className="hm-steps route route--h" aria-label="Three steps to get started">
        {STEPS.map((x) => (
          <Link key={x.n} to={x.to} className="hm-step">
            <span className="hm-step__n" aria-hidden="true">{x.n}</span>
            <span className="hm-step__t">{x.t}</span>
            <span className="hm-step__d">{x.d}</span>
            <span className="hm-step__go">{x.go}<ArrowRight size={18} strokeWidth={1.5} aria-hidden="true" /></span>
          </Link>
        ))}
      </nav>

      <div className="at-grid-7-5">
        <div className="hm-hero">
          <Link to="/explore" className="hm-hero-link" title="Open interactive map" aria-label="Open the full interactive map">
            <Hero />
            <span className="hm-hero-badge">Open interactive map <ArrowRight size={14} aria-hidden="true" /></span>
          </Link>
        </div>
        <Card tone="rule" className="hm-change" aria-labelledby="changed-h">
          <h2 id="changed-h" style={{ fontSize: 'var(--fs-4)' }}>What changed for you</h2>
          {affected.length ? (
            <>
              <div className="at-row" style={{ gap: 'var(--s-6)' }}>
                <Stat label="Harder now" value={s.worse} />
                <Stat label="Easier now" value={s.better} />
              </div>
              <ul>
                {affected.map(({ t, v }) => (
                  <li key={t.id}>
                    <ImpactBadge change={v.change} />
                    <Link to={`/tender/${t.id}`}>{t.title}</Link>
                    <CountryChip code={t.country} />
                  </li>
                ))}
              </ul>
              <p style={{ marginTop: 'var(--s-3)' }}><Link to="/news">Read the policy news</Link></p>
            </>
          ) : <EmptyState title="Nothing has changed for you" body="When a rule change touches one of your tenders, it will appear here." action={<Button variant="secondary" as={Link} to="/news">Open Policy News</Button>} />}
        </Card>
      </div>

      <Section title="Closing soon" kicker="Matched to your company, ten days or less to go">
        {closing === null ? <ErrorState title="Closing tenders did not load" retry={() => window.location.reload()} /> : closing.length ? (
          <div className="at-scroller" role="list">
            {closing.map(({ t, score, verdict }) => (
              <Card key={t.id} as="article" role="listitem" padded={false} className="hm-card">
                <CountdownChip date={t.deadline} />
                <h3><Link to={`/tender/${t.id}`}>{t.title}</Link></h3>
                <p style={{ margin: 0, color: 'var(--ink-2)', fontSize: 'var(--fs-1)' }}>{t.buyer.name}</p>
                <div className="at-row"><CountryChip code={t.country} /><MoneyText usd={t.valueUSD} compact /><span style={{ fontSize: 'var(--fs-1)' }}>Fit {score} of 100</span></div>
                <div><Stamp kind={STAMP[verdict] || 'gap'} /></div>
              </Card>
            ))}
          </div>
        ) : <EmptyState title="Nothing closes this week" body="No matched tender closes in the next ten days. Try another country on the map." action={<Button as={Link} to="/explore">Open the map</Button>} />}
      </Section>

      <Card tone="sunken" className="hm-note">
        <h2 style={{ fontSize: 'var(--fs-3)', margin: 0 }}>How ATLAS decides</h2>
        <p style={{ margin: 0 }}>Every score, verdict and date comes from fixed rules and simple arithmetic that you can read. Open the &ldquo;Why this score?&rdquo; panel on any page to see the inputs.</p>
        <p style={{ margin: 0 }}><Link to="/about">Read how each part works</Link></p>
      </Card>
      <DataDisclaimer />
    </div>
  );
}
