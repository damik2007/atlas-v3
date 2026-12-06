// TenderCard: one tender in a list (Explore list tab, Country page, Saved uses its own row). Shows title, buyer, country,
// value, countdown, eligibility stamp, match score ring with a "Why this score?" path, and save / compare buttons.
// Imports: @engine (checkEligibility), @design, ./ScoreRing, ./shared.
import { memo, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, BookmarkCheck, Scale } from 'lucide-react';
import { checkEligibility } from '@engine';
import { Button, Card, CountdownChip, CountryChip, ExplainPanel, MoneyText, Stamp } from '@design';
import ScoreRing from './ScoreRing.jsx';
import { sectorLabel, verdictStamp } from './shared.js';

function Why({ result }) {
  const [open, setOpen] = useState(false);
  if (!result) return null;
  return (
    <details className="d4-why" data-tour="why-panel" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Why this score?</summary>
      {open ? <ExplainPanel result={result} /> : null}
    </details>
  );
}

/**
 * @param {{tender:object, match?:object, company:object, today:Date, saved:boolean, compared:boolean, compareFull:boolean,
 *   onSave:(id:string)=>void, onCompare:(id:string)=>void}} p
 */
function TenderCardBase({ tender: t, match, company, today, saved, compared, compareFull, onSave, onCompare }) {
  const elig = useMemo(() => checkEligibility(company, t, { today }), [company, t, today]);
  return (
    <Card as="article">
      <div className="d4-tcard">
        <div className="d4-tcard-main">
          <h3><Link to={`/tender/${t.id}`}>{t.title}</Link></h3>
          <p className="d4-meta">{t.buyer.name} · <CountryChip code={t.country} /> · {sectorLabel(t.sector)}</p>
          <div className="d4-row">
            <MoneyText usd={t.valueUSD} compact />
            <CountdownChip date={t.deadline} />
            <span data-tour="eligibility-stamp"><Stamp kind={verdictStamp(elig.verdict)} /></span>
          </div>
        </div>
        <div className="d4-tcard-side">
          {match ? <span data-tour="match-score"><ScoreRing score={match.score} /></span> : null}
          <Why result={match} />
        </div>
      </div>
      <div className="d4-actions">
        <Button variant="secondary" size="sm" aria-pressed={saved} onClick={() => onSave(t.id)}>
          {saved ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
          {saved ? 'Saved' : 'Save'}
        </Button>
        <Button variant="ghost" size="sm" aria-pressed={compared} disabled={!compared && compareFull} title={!compared && compareFull ? 'You can compare up to 3 tenders' : undefined} onClick={() => onCompare(t.id)}>
          <Scale size={16} aria-hidden="true" />
          {compared ? 'In compare' : 'Compare'}
        </Button>
      </div>
    </Card>
  );
}

export default memo(TenderCardBase);
