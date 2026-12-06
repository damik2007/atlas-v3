// Help: searchable FAQ (15 plain-language questions), glossary filterable A to Z, keyboard shortcuts.
import { useMemo, useState } from 'react';
import { glossary } from '@data';
import { PageHeader, Section, SearchField, EmptyState, Badge, Button } from '@design';

const FAQ = [
  ['What is a tender?', 'A tender is a public invitation. A buyer, such as a city, a company or a development bank, says what it wants to buy and asks firms to offer a price and a plan.'],
  ['What does ATLAS do for me?', 'It finds tenders, explains the rules that apply, checks if your company can bid, builds a day-by-day plan to submit, and shows how similar tenders were won.'],
  ['Where do I start?', 'Open My Company and check the details, then open Explore Map and pick a country. The home page also has three big steps to follow.'],
  ['What do the scores mean?', 'A match score from 0 to 100 shows how well a tender fits your company. Open "Why this score?" to see every factor, its weight and the points it added.'],
  ['What do the three stamps mean?', '"You can bid" means you meet every requirement. "Fixable gap" means something is missing that you can fix with time, money or a partner. "Not open to you" means a hard block, such as a country rule.'],
  ['How do I fix a gap?', 'Open the eligibility page for a tender. Each gap lists options, such as getting a certificate or teaming up with a partner, with a typical cost and time.'],
  ['What is easy words mode?', 'It swaps technical wording for plain wording and shows a short meaning next to hard terms. Turn it on in the profile menu.'],
  ['Is my company data sent anywhere?', 'No. Everything stays in this browser. ATLAS makes no network calls after the page loads.'],
  ['Is this real data?', 'No. It is realistic sample data for demonstration, and every data page says so. Links go only to the home page of real procurement portals.'],
  ['Is this legal advice?', 'No. Rule summaries are short, plain descriptions of general rules. Always read the tender document and ask a professional when it matters.'],
  ['How is the plan worked out?', 'Each task has a length in days. ATLAS works back from the deadline, finds the longest chain of tasks and warns you if you are short of time.'],
  ['What does "policy changed" mean?', 'A rule that affects tenders has changed. The banner says what changed, and the home page shows which of your tenders are now easier or harder.'],
  ['How do I save or compare tenders?', 'Use the bookmark on a tender to save it. Choose up to three tenders to compare them side by side from the Saved page.'],
  ['Can I print a page?', 'Yes. Use your browser\u2019s print command. Menus are hidden and colours switch to black on white.'],
  ['How do I sign in?', 'Access requires authorized evaluator credentials. Sign in with your registered evaluator work email and confidential password.'],
];
const SHORTCUTS = [['Ctrl or ⌘ + K', 'Open search'], ['Tab / Shift + Tab', 'Move between controls'], ['Enter', 'Open the highlighted item'], ['Esc', 'Close a window or search']];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function Help() {
  const [q, setQ] = useState('');
  const [g, setG] = useState('');
  const [letter, setLetter] = useState('');
  const faq = useMemo(() => FAQ.filter(([a, b]) => `${a} ${b}`.toLowerCase().includes(q.toLowerCase())), [q]);
  const terms = useMemo(() => [...glossary]
    .sort((a, b) => a.term.localeCompare(b.term))
    .filter((t) => (!letter || t.term[0].toUpperCase() === letter) && `${t.term} ${t.plain} ${(t.aliases || []).join(' ')}`.toLowerCase().includes(g.toLowerCase())), [g, letter]);
  const present = useMemo(() => new Set(glossary.map((t) => t.term[0].toUpperCase())), []);
  return (
    <div className="at-container">
      <PageHeader eyebrow="Help" title="Questions, answered plainly" lead="Search the questions or look up a hard word." />
      <div style={{ margin: 'var(--s-4) 0', padding: 'var(--s-3) var(--s-4)', background: 'var(--surface-2)', borderRadius: 'var(--r-2)', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--s-2)' }}>
        <div>
          <strong>Evaluating ATLAS for college review?</strong>
          <span style={{ color: 'var(--ink-2)', marginLeft: 'var(--s-2)', fontSize: 'var(--fs-0)' }}>Give your honest rating in 2 minutes.</span>
        </div>
        <Button size="sm" variant="accent" onClick={() => window.location.hash = '#/feedback'}>Give feedback, 2 minutes</Button>
      </div>
      <Section title="Common questions">
        <SearchField value={q} onChange={setQ} placeholder="Search the questions" label="Search the questions" />
        <div className="at-faq" style={{ marginTop: 'var(--s-4)' }}>
          {faq.length ? faq.map(([a, b]) => <details key={a}><summary>{a}</summary><p>{b}</p></details>) : <EmptyState title="No question matches" body="Try a shorter word, like tender or score." />}
        </div>
      </Section>
      <Section title="Glossary" kicker={`${glossary.length} hard words in plain language`}>
        <SearchField value={g} onChange={setG} placeholder="Search the glossary" label="Search the glossary" />
        <div className="at-row" role="group" aria-label="Filter by first letter" style={{ margin: 'var(--s-3) 0' }}>
          <Button size="sm" variant={letter ? 'ghost' : 'secondary'} onClick={() => setLetter('')}>All</Button>
          {LETTERS.map((l) => <Button key={l} size="sm" variant={letter === l ? 'secondary' : 'ghost'} disabled={!present.has(l)} onClick={() => setLetter(l)} style={{ minWidth: 44, padding: 0 }} aria-pressed={letter === l}>{l}</Button>)}
        </div>
        {terms.length ? (
          <dl style={{ margin: 0 }}>
            {terms.map((t) => (
              <div key={t.term} style={{ borderBottom: '1px solid var(--line)', padding: 'var(--s-3) 0' }}>
                <dt style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 'var(--fs-3)' }}>{t.term}{(t.aliases || []).length ? <span style={{ fontFamily: 'var(--font-body)', fontWeight: 400, fontSize: 'var(--fs-1)', color: 'var(--ink-2)' }}> also: {t.aliases.join(', ')}</span> : null}</dt>
                <dd style={{ margin: 0 }}><p style={{ margin: 0 }}>{t.plain}</p>{t.example ? <p style={{ margin: 0, color: 'var(--ink-2)', fontSize: 'var(--fs-1)' }}>Example: {t.example}</p> : null}</dd>
              </div>
            ))}
          </dl>
        ) : <EmptyState title="No word matches" body="Clear the letter or try another spelling." />}
      </Section>
      <Section title="Keyboard shortcuts">
        <div className="at-table-wrap"><table><tbody>{SHORTCUTS.map(([k, d]) => <tr key={k}><td><Badge tone="neutral">{k}</Badge></td><td>{d}</td></tr>)}</tbody></table></div>
      </Section>
    </div>
  );
}
