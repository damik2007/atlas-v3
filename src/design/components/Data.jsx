// Data display: CountdownChip, MoneyText, DateText, Breadcrumbs, Stepper. Mono font only for money and dates.
// Breadcrumbs adapt react-router Link. Stepper draws the dotted route line (.at-stepper).
import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { differenceInCalendarDays } from 'date-fns';
import { getToday } from '@data';
import { formatMoney, formatDate, formatDays } from '../format.js';
import { cx } from './cx.js';

/** Tone: ≥10 days neutral, 4 to 9 warn, ≤3 bad, closed muted. Updates only on render. @param {{date:Date}} p */
export function CountdownChip({ date }) {
  const days = differenceInCalendarDays(date instanceof Date ? date : new Date(date), getToday());
  const tone = days < 0 ? 'muted' : days <= 3 ? 'bad' : days <= 9 ? 'warn' : 'neutral';
  return (
    <span className={cx('at-chip', tone === 'muted' ? 'at-chip--muted' : `at-tone-${tone}`)}>
      <Clock size={14} strokeWidth={1.5} aria-hidden="true" />{formatDays(days)}
    </span>
  );
}

export function MoneyText({ usd, compact = false }) {
  return <span className="at-mono" title={compact ? formatMoney(usd) : undefined}>{formatMoney(usd, { compact })}</span>;
}

export function DateText({ date, format = 'd MMM yyyy' }) {
  const d = date instanceof Date ? date : new Date(date);
  return <time className="at-mono" dateTime={Number.isNaN(d.getTime()) ? undefined : d.toISOString()}>{formatDate(d, format)}</time>;
}

/** @param {{items:{label:string, to?:string}[]}} p */
export function Breadcrumbs({ items = [] }) {
  if (!items.length) return null;
  return (
    <nav className="at-crumbs" aria-label="Breadcrumb">
      <ol>
        {items.map((it, i) => (
          <li key={`${it.label}-${i}`}>
            {it.to && i < items.length - 1 ? <Link to={it.to}>{it.label}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined}>{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** @param {{steps:{label:string, detail?:string, done?:boolean}[], current?:number}} p */
export function Stepper({ steps = [], current = 0 }) {
  return (
    <ol className="at-stepper">
      {steps.map((s, i) => (
        <li key={s.label} data-state={s.done ? 'done' : i === current ? 'current' : 'later'}>
          <span className="at-stepper__n" aria-hidden="true">{i + 1}</span>
          <div>
            <strong>{s.label}</strong>
            {s.detail ? <div style={{ color: 'var(--ink-2)', fontSize: 'var(--fs-1)' }}>{s.detail}</div> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
