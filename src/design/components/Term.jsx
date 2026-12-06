// Term: a hard word with a dotted underline. Hover, focus or tap opens a small card with the plain meaning and an example.
// Adapts @radix-ui/react-popover (opens on tap/click/focus, we add mouse hover). Reads the glossary from @data.
// Easy words ON: the plain meaning also appears inline in brackets the first time a word shows on a page.
import { useRef, useState, useMemo } from 'react';
import * as Popover from '@radix-ui/react-popover';
import { glossary } from '@data';
import { useAtlasStore } from '../../app/store.js';

const seen = new Set();
/** Called by PageShell on every route change so each page gets its own "first time" hints. */
export function resetTermHints() { seen.clear(); }

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function findTerm(key) {
  const k = slug(key);
  return glossary.find((g) => slug(g.term) === k || (g.aliases || []).some((a) => slug(a) === k));
}

/** @param {{id?:string, children?:any}} p  id = glossary term, or the text itself when no id is given */
export function Term({ id, children }) {
  const easy = useAtlasStore((s) => s.easyWords);
  const key = id ?? (typeof children === 'string' ? children : '');
  const entry = useMemo(() => (key ? findTerm(key) : undefined), [key]);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const first = useRef(null);
  if (first.current === null) { first.current = !seen.has(slug(key)); seen.add(slug(key)); }
  if (!entry) return <>{children ?? id}</>;
  const hover = (v) => (e) => { if (e.pointerType === 'mouse') { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(v), v ? 80 : 160); } };
  return (
    <>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger className="at-term" onPointerEnter={hover(true)} onPointerLeave={hover(false)} onFocus={() => setOpen(true)} aria-label={`${children ?? entry.term}: what does this mean?`}>
          {children ?? entry.term}
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content className="at-pop" sideOffset={6} collisionPadding={12} onOpenAutoFocus={(e) => e.preventDefault()} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
            <p className="at-pop__t">{entry.term}</p>
            <p>{entry.plain}</p>
            {entry.example ? <p className="at-pop__ex">Example: {entry.example}</p> : null}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {easy && first.current ? <span className="at-term__hint"> ({entry.plain})</span> : null}
    </>
  );
}
