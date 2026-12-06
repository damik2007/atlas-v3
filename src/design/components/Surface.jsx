// Surfaces and small display pieces: Card, Badge, Stamp, Stat, Section, PageHeader, EmptyState, ErrorState,
// Skeleton, DataDisclaimer, ImpactBadge, CountryChip. Pure CSS (see components.css), icons from lucide-react at 1.5 stroke.
// Stamp "thud" is a CSS animation that is switched off by prefers-reduced-motion.
import { AlertTriangle, CheckCircle2, CircleSlash, Clock, Sparkles, BadgeCheck, Newspaper, Wrench } from 'lucide-react';
import { getCountry } from '@data';
import { cx } from './cx.js';

/** @param {{tone?:'flat'|'raised'|'sunken'|'rule', as?:any, padded?:boolean}} p */
export function Card({ tone = 'flat', as: Tag = 'div', padded = true, className, children, ...rest }) {
  return <Tag className={cx('at-card', padded && 'at-card--padded', tone === 'raised' && 'at-card--raised', tone === 'sunken' && 'at-card--sunken', tone === 'rule' && 'at-card--rule', className)} {...rest}>{children}</Tag>;
}

/** @param {{tone?:'neutral'|'good'|'warn'|'bad'|'info'|'accent'}} p */
export function Badge({ tone = 'neutral', className, children, ...rest }) {
  return <span className={cx('at-badge', `at-tone-${tone}`, className)} {...rest}>{children}</span>;
}

const STAMPS = {
  eligible: ['You can bid', 'good', CheckCircle2],
  gap: ['Fixable gap', 'warn', Wrench],
  blocked: ['Not open to you', 'bad', CircleSlash],
  new: ['New', 'info', Sparkles],
  closing: ['Closing soon', 'warn', Clock],
  verified: ['Official source', 'good', BadgeCheck],
  reported: ['News report', 'info', Newspaper],
};
/** @param {{kind:'eligible'|'gap'|'blocked'|'new'|'closing'|'verified'|'reported', rotate?:boolean}} p */
export function Stamp({ kind = 'new', rotate = true, className, ...rest }) {
  const [label, tone, Icon] = STAMPS[kind] || STAMPS.new;
  return (
    <span className={cx('at-stamp', `at-tone-${tone}`, !rotate && 'at-stamp--flat', className)} {...rest}>
      <Icon size={15} strokeWidth={1.5} aria-hidden="true" />{label}
    </span>
  );
}

export function Stat({ label, value, hint }) {
  return (
    <div className="at-stat">
      <div className="at-stat__v">{value}</div>
      <div className="at-stat__l">{label}</div>
      {hint ? <div className="at-stat__h">{hint}</div> : null}
    </div>
  );
}

export function Section({ title, kicker, children, className, ...rest }) {
  return (
    <section className={cx('at-section', className)} {...rest}>
      {kicker ? <p className="at-section__kicker">{kicker}</p> : null}
      {title ? <h2 className="at-section__title">{title}</h2> : null}
      {children}
    </section>
  );
}

export function PageHeader({ eyebrow, title, lead, actions }) {
  return (
    <header className="at-pagehead at-grid-bg">
      <div className="at-spread" style={{ alignItems: 'flex-end' }}>
        <div>
          {eyebrow ? <p className="at-pagehead__eyebrow">{eyebrow}</p> : null}
          <h1 style={{ marginBottom: lead ? 'var(--s-3)' : 0 }}>{title}</h1>
          {lead ? <p className="at-pagehead__lead">{lead}</p> : null}
        </div>
        {actions ? <div className="at-row">{actions}</div> : null}
      </div>
    </header>
  );
}

export function EmptyState({ title = 'Nothing here yet', body = 'Try another country or loosen a filter.', action }) {
  return (
    <div className="at-state" role="status">
      <h3>{title}</h3>
      <p>{body}</p>
      {action ? <div style={{ marginTop: 'var(--s-4)' }}>{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title = 'This part did not load', body = 'Something went wrong on our side. Your saved work is safe.', retry }) {
  return (
    <div className="at-state" role="alert">
      <AlertTriangle size={28} strokeWidth={1.5} aria-hidden="true" />
      <h3>{title}</h3>
      <p>{body}</p>
      {retry ? <div style={{ marginTop: 'var(--s-4)' }}><button type="button" className="at-btn at-btn--secondary" onClick={retry}>Try again</button></div> : null}
    </div>
  );
}

export function Skeleton({ width = '100%', height = '1em', className, style }) {
  return <span className={cx('at-skel', className)} style={{ width, height, ...style }} aria-hidden="true" />;
}

export function DataDisclaimer() {
  return <p className="at-small" style={{ color: 'var(--ink-2)', margin: 'var(--s-5) 0 0' }}>Sample data for demonstration. Rule summaries are illustrative, not legal advice.</p>;
}

const IMPACT = { worse: ['bad', 'Harder now'], better: ['good', 'Easier now'], same: ['neutral', 'No change'] };
export function ImpactBadge({ change = 'same' }) {
  const [tone, label] = IMPACT[change] || IMPACT.same;
  return <Badge tone={tone}>{label}</Badge>;
}

export function CountryChip({ code }) {
  const c = getCountry?.(code);
  return <span className="at-cc" title={c ? c.name : code}>{code}</span>;
}
