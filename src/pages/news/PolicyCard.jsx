// PolicyCard: one policy event as a desk card: headline, summary, official/reported stamp, status, effective date in words,
// country chip, source link, "Affects N of your tenders" (expands to before/after), and a "How we validate" panel.
// Cards that fail a check show a muted "Unverified" note. Imports: @data (getClause), @design, ./validation.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronDown, ExternalLink, X } from 'lucide-react';
import { getClause, getTender } from '@data';
import { Badge, Card, CountryChip, DateText, ImpactBadge, Stamp } from '@design';
import { validateEvent } from './validation.js';
import { VERDICT_WORD, countryName } from '../explore/shared.js';

const STATUS = { active: { tone: 'good', word: 'In force' }, proposed: { tone: 'info', word: 'Proposed' }, repealed: { tone: 'neutral', word: 'Repealed' } };

/** @param {number} n @returns {string} */
const effectiveWords = (n) => (n > 0 ? `Takes effect in ${n} ${n === 1 ? 'day' : 'days'}` : n === 0 ? 'Takes effect today' : `In force since ${-n} ${n === -1 ? 'day' : 'days'}`);

/** @param {{event:object, affected:{id:string, info:object}[]}} p */
export default function PolicyCard({ event: e, affected }) {
  const [showAffected, setShowAffected] = useState(false);
  const v = validateEvent(e, getClause);
  const st = STATUS[e.status] || STATUS.active;
  const isCode = e.country.length === 2;
  const when = new Date();
  when.setHours(0, 0, 0, 0);
  when.setDate(when.getDate() + e.effectiveInDays);

  return (
    <Card as="article">
      <div className="d4-row">
        <Stamp kind={e.confidence === 'verified' ? 'verified' : 'reported'} />
        <Badge tone={st.tone}>{st.word}</Badge>
        {isCode ? <CountryChip code={e.country} /> : <Badge tone="neutral">{countryName(e.country)}</Badge>}
      </div>
      <h3>{e.title}</h3>
      <p>{e.summary}</p>
      <p className="d4-meta">{effectiveWords(e.effectiveInDays)} (<DateText date={when} />). Source:{' '}
        <a href={e.source.url} target="_blank" rel="noopener noreferrer">{e.source.name} <ExternalLink size={14} aria-hidden="true" /></a>
      </p>
      {!v.verified ? <p className="d4-muted-note">Unverified: {v.checks.filter((c) => !c.pass).map((c) => c.label.toLowerCase()).join(', ')} not confirmed.</p> : null}

      <button type="button" className="d4-disclose" aria-expanded={showAffected} onClick={() => setShowAffected((s) => !s)} disabled={!affected.length}>
        Affects {affected.length} of your tenders <ChevronDown size={16} aria-hidden="true" />
      </button>
      {showAffected && affected.length ? (
        <ul className="d4-affected">
          {affected.map(({ id, info }) => {
            const t = getTender(id);
            return (
              <li key={id}>
                <Link to={`/tender/${id}`}>{t ? t.title : id}</Link>
                <span>{VERDICT_WORD[info.before]} → {VERDICT_WORD[info.after]}</span>
                <ImpactBadge change={info.change} />
              </li>
            );
          })}
        </ul>
      ) : null}

      <details className="d4-why">
        <summary>How we validate this item</summary>
        <ul className="d4-validate">
          {v.checks.map((c) => (
            <li key={c.id}>
              {c.pass ? <Check size={16} aria-hidden="true" /> : <X size={16} aria-hidden="true" />}
              <span><b>{c.label}: {c.pass ? 'yes' : 'no'}.</b> {c.detail}</span>
            </li>
          ))}
        </ul>
      </details>
    </Card>
  );
}
