// OverviewTab: summary, buyer, how the winner is picked (method explained with <Term>), key numbers and red flags.
import { useMemo } from 'react';
import { ExternalLink } from 'lucide-react';
import { awards } from '@data';
import { redFlags } from '@engine';
import { Badge, Card, DateText, MoneyText, Term } from '@design';
import { FUNDING_LABEL, METHOD_LABEL, METHOD_PLAIN, CATEGORY_LABEL, countryName, sectorLabel } from '../../explore/shared.js';

const TONE = { high: 'bad', medium: 'warn', low: 'info' };
const WORD = { high: 'High concern', medium: 'Worth checking', low: 'Small note' };

/** @param {{tender:object, today:Date}} p */
export default function OverviewTab({ tender: t, today }) {
  const flags = useMemo(() => redFlags(t, awards, { today }), [t, today]);
  const facts = [
    ['Contract value', <MoneyText key="v" usd={t.valueUSD} />],
    ['Bid security (EMD)', <MoneyText key="e" usd={t.emdUSD} />],
    ['Performance security', `${t.performanceSecurityPct}% of the contract`],
    ['Late penalty', `${t.penaltyPctPerWeek}% of the price per week`],
    ['Payment time', `${t.paymentDays} days after a valid invoice`],
    ['Contract length', `${t.contractMonths} months`],
    ['Published', <DateText key="p" date={t.publishedOn} />],
    ['Deadline', <DateText key="d" date={t.deadline} />],
  ];
  return (
    <div className="d4-stack">
      <section>
        <h2>What this tender is about</h2>
        <p className="d4-lead">{t.summary}</p>
        <p className="d4-meta">{sectorLabel(t.sector)} · {CATEGORY_LABEL[t.category]} · Paid by: {FUNDING_LABEL[t.fundingSource]}</p>
      </section>
      <section>
        <h2>Who is buying</h2>
        <p><strong>{t.buyer.name}</strong> ({t.buyer.type}) in {countryName(t.country)}.</p>
        <p>
          <a href={t.source.url} target="_blank" rel="noopener noreferrer">Where it is officially published: {t.source.name} <ExternalLink size={14} aria-hidden="true" /></a>
        </p>
      </section>
      <section>
        <h2>How the winner is picked</h2>
        <p><Term>{METHOD_LABEL[t.method]}</Term>: {METHOD_PLAIN[t.method]}</p>
      </section>
      <section>
        <h2>Key numbers</h2>
        <dl className="d4-facts">
          {facts.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
        </dl>
      </section>
      <section>
        <h2>Red flags</h2>
        {flags.length ? (
          <ul className="d4-grid">
            {flags.map((f) => (
              <li key={f.id}><Card as="article"><Badge tone={TONE[f.severity]}>{WORD[f.severity]}</Badge><h3>{f.title}</h3><p>{f.why}</p></Card></li>
            ))}
          </ul>
        ) : <p className="d4-meta">We found nothing unusual in the numbers we check.</p>}
      </section>
    </div>
  );
}
