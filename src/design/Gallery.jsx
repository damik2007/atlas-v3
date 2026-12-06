// Dev-only component gallery at #/design (route is registered only when import.meta.env.DEV).
// Shows every @design component in light and dark side by side (.at-theme-light / .at-theme-dark scopes).
import { useState } from 'react';
import { Search } from 'lucide-react';
import {
  Button, IconButton, Card, Badge, Stamp, Stat, Term, Tooltip, Tabs, Select, Switch, Input, SearchField, Skeleton,
  EmptyState, ErrorState, PageHeader, Breadcrumbs, Stepper, toast, CountdownChip, MoneyText, DateText, AlertBanner, ExplainPanel,
  ImpactBadge, CountryChip, DataDisclaimer, Section, ThemeToggle,
} from './index.js';
import { policyEvents, getToday } from '@data';

function Panel({ theme }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState('a');
  const [on, setOn] = useState(true);
  const soon = new Date(getToday()); soon.setDate(soon.getDate() + 5);
  const demo = { score: 72, breakdown: [{ factor: 'sector', weight: 30, raw: 1, points: 30, why: 'Same sector as your company.' }, { factor: 'size', weight: 20, raw: 0.5, points: 10, why: 'Within your bid capacity.' }] };
  return (
    <div className={`at-theme-${theme}`}>
      <h2>{theme === 'light' ? 'Light' : 'Dark'}</h2>
      <div className="at-stack">
        <div className="at-row"><Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="ghost">Ghost</Button><Button loading>Loading</Button><IconButton icon={Search} label="Search" /></div>
        <div className="at-row"><Badge tone="good">Good</Badge><Badge tone="warn">Warn</Badge><Badge tone="bad">Bad</Badge><Badge tone="info">Info</Badge><Badge>Neutral</Badge><Badge tone="accent">Accent</Badge></div>
        <div className="at-row">{['eligible', 'gap', 'blocked', 'new', 'closing', 'verified', 'reported'].map((k) => <Stamp key={k} kind={k} />)}</div>
        <div className="at-row"><CountdownChip date={soon} /><MoneyText usd={1250000} compact /><DateText date={soon} /><CountryChip code="IN" /><ImpactBadge change="worse" /><ImpactBadge change="better" /></div>
        <Card tone="raised"><Stat label="Open tenders" value="128" hint="Sample data" /></Card>
        <p>A <Term id="EMD">bid deposit</Term> is paid before you bid. <Tooltip content="Short help text"><button type="button" className="at-btn at-btn--ghost">Hover me</button></Tooltip></p>
        <Tabs tabs={[{ value: 'a', label: 'First', content: 'First panel' }, { value: 'b', label: 'Second', content: 'Second panel' }]} />
        <Select label="Country" value={sel} onValueChange={setSel} options={[{ value: 'a', label: 'India' }, { value: 'b', label: 'Singapore' }]} />
        <Switch checked={on} onCheckedChange={setOn} label="Easy words" />
        <Input label="Name" hint="As on your company papers" />
        <SearchField value={q} onChange={setQ} placeholder="Search tenders" />
        <div className="at-row"><Skeleton width="40%" height="1.2em" /><Skeleton width="20%" height="1.2em" /></div>
        <EmptyState title="Nothing here yet" body="Try another country." />
        <ErrorState retry={() => toast({ title: 'Retrying', tone: 'info' })} />
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Explore Map', to: '/explore' }, { label: 'India' }]} />
        <Stepper steps={[{ label: 'Gather papers', done: true }, { label: 'Fill the form' }, { label: 'Submit' }]} current={1} />
        {policyEvents[0] ? <AlertBanner event={policyEvents[0]} onSeeChange={() => toast({ title: 'Opening policy news' })} /> : null}
        <ExplainPanel result={demo} />
        <Button variant="secondary" onClick={() => toast({ title: 'Saved', body: 'Added to your list.', tone: 'good' })}>Show a toast</Button>
        <ThemeToggle />
      </div>
    </div>
  );
}

export default function Gallery() {
  return (
    <div className="at-container">
      <PageHeader eyebrow="Developer only" title="Component gallery" lead="Every design-system component in both themes." />
      <Section title="All components"><div className="at-gallery"><Panel theme="light" /><Panel theme="dark" /></div></Section>
      <DataDisclaimer />
    </div>
  );
}
