// About: what and why, how each calculation works in one paragraph, data honesty, tech stack with licences, credits.
import { PageHeader, Section, DataDisclaimer, Term } from '@design';

const ENGINES = [
  ['Matching', 'Each open tender gets a score from 0 to 100. The score adds points for sector, words in the title, contract size, country, time left and eligibility. Every factor has a fixed weight, and you can open the table to see them.'],
  ['Eligibility', 'We compare the buyer\u2019s minimum figures (such as yearly turnover, years in business and past projects) with your company details, one line at a time. A line is a pass, a fixable gap or a hard block. The verdict follows from those lines.'],
  ['Rules that apply', 'Each rule summary says when it applies, for example "country is India and value is above a set amount". ATLAS checks those conditions against the tender and lists only the rules that match, with the reason.'],
  ['Roadmap', 'Every task has a length in days and may depend on other tasks. ATLAS works backwards from the deadline, finds the longest chain of tasks (the critical path) and tells you if you are already short of time.'],
  ['Win chances', 'We look at past awards that resemble the tender, count how many firms bid and how often a firm like yours won, and show a range instead of one number. If there are few similar awards, the range is wider and we say so.'],
  ['Policy changes', 'A rule change lists exactly which numbers it changes, such as a lower bid deposit. ATLAS re-runs the eligibility lines with and without the change and shows who is better or worse off.'],
];
const STACK = [
  ['React 18, Vite', 'MIT'], ['React Router', 'MIT'], ['zustand', 'MIT'], ['globe.gl, three.js', 'MIT'], ['d3, d3-geo', 'ISC / BSD-3-Clause'],
  ['topojson-client', 'ISC'], ['MiniSearch', 'MIT'], ['json-rules-engine', 'ISC'], ['date-fns', 'MIT'], ['Radix UI', 'MIT'], ['lucide-react', 'ISC'],
  ['motion', 'MIT'], ['cmdk', 'MIT'], ['Fraunces, Figtree, JetBrains Mono (Fontsource)', 'SIL Open Font Licence 1.1'], ['Vitest', 'MIT'],
];

export default function About() {
  return (
    <div className="at-container">
      <PageHeader eyebrow="About ATLAS" title="Tenders, explained like a map" lead="ATLAS helps a company find tenders worldwide, understand the rules, check if it can bid, and plan each day until submission." />
      <Section title="What and why">
        <p>A <Term id="Tender">tender</Term> is a public invitation to offer goods or services. They are scattered across many portals, written in dense language, and easy to miss. ATLAS gathers them into one place and explains each hard word on the spot.</p>
        <p>It was built as a college project to show that a helpful tool can run on clear rules and arithmetic alone. Nothing is guessed, and nothing leaves your browser.</p>
      </Section>
      <Section title="How each part works" kicker="Rules you can read, not hidden steps">
        <div className="at-stack">
          {ENGINES.map(([t, p]) => <div key={t}><h3 style={{ fontSize: 'var(--fs-3)' }}>{t}</h3><p>{p}</p></div>)}
        </div>
      </Section>
      <Section title="Data honesty" id="data">
        <p>All tenders, awards, companies and policy changes in this prototype are realistic <strong>sample data</strong>, made up for demonstration. Links point only to the home page of each real procurement portal, never to a made-up deep link.</p>
        <p>Rule summaries are short, plain-language versions of general rules. They are labelled &ldquo;Illustrative summary&rdquo;. They are not legal advice, and the tender document always has the final say.</p>
      </Section>
      <Section title="Built with">
        <div className="at-table-wrap">
          <table><thead><tr><th>Library</th><th>Licence</th></tr></thead><tbody>{STACK.map(([n, l]) => <tr key={n}><td>{n}</td><td>{l}</td></tr>)}</tbody></table>
        </div>
      </Section>
      <Section title="Credits">
        <p>Country shapes come from Natural Earth (public domain) through the world-atlas package. Thanks to the authors and maintainers of every library listed above.</p>
      </Section>
      <DataDisclaimer />
    </div>
  );
}
