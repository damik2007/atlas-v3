// Termify: wraps the first occurrence of each glossary word in a plain text string with <Term> so hard words explain themselves.
// Imports: @data (glossary), @design (Term).
import { useMemo } from 'react';
import { glossary } from '@data';
import { Term } from '@design';

let matcher;
function getMatcher() {
  if (matcher !== undefined) return matcher;
  const names = new Set();
  glossary.forEach((g) => { names.add(g.term); (g.aliases || []).forEach((a) => names.add(a)); });
  const list = [...names].filter((n) => n && n.length >= 2).sort((a, b) => b.length - a.length);
  matcher = list.length ? new RegExp(`\\b(${list.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi') : null;
  return matcher;
}

function split(text) {
  const re = getMatcher();
  if (!re || !text) return [String(text || '')];
  const out = [];
  const seen = new Set();
  let last = 0;
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(text))) {
    const key = m[0].toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push({ term: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** @param {{text:string}} props @returns {JSX.Element} */
export default function Termify({ text }) {
  const parts = useMemo(() => split(text), [text]);
  return <>{parts.map((p, i) => (typeof p === 'string' ? p : <Term key={i}>{p.term}</Term>))}</>;
}
