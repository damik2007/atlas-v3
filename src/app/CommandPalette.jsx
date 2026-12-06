// CommandPalette: Ctrl/Cmd+K search. Groups: Pages, Countries, Tenders (top 8 by text match), Actions.
// Adapts cmdk: shouldFilter is off because we rank tenders ourselves; styling via .at-cmd in components.css.
import { useEffect, useMemo, useState } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
import { Globe2, FileText, Moon, Languages, LogOut, CornerDownRight } from 'lucide-react';
import { countries, tenders } from '@data';
import { toast } from '@design';
import { MENU } from './layout/menu.js';
import { useTheme, useEasyWords, useAuth } from './hooks.js';

/** Open the palette from anywhere (header button). */
export const openPalette = () => window.dispatchEvent(new Event('atlas:palette'));

function score(t, words) {
  const hay = `${t.title} ${t.buyer.name} ${t.country} ${t.sector} ${(t.keywords || []).join(' ')}`.toLowerCase();
  return words.reduce((n, w) => n + (hay.includes(w) ? (t.title.toLowerCase().includes(w) ? 3 : 1) : 0), 0);
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const { resolved, setTheme } = useTheme();
  const { easyWords, setEasyWords } = useEasyWords();
  const { signOut } = useAuth();

  useEffect(() => {
    const key = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); } };
    const ev = () => setOpen(true);
    window.addEventListener('keydown', key);
    window.addEventListener('atlas:palette', ev);
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('atlas:palette', ev); };
  }, []);

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const pages = useMemo(() => [...MENU.map((m) => ({ label: m.label, to: m.to, icon: m.icon })), { label: 'Saved tenders', to: '/saved', icon: FileText }, { label: 'Help', to: '/help', icon: FileText }, { label: 'About ATLAS', to: '/about', icon: FileText }], []);
  const matchText = (s) => !words.length || words.every((w) => s.toLowerCase().includes(w));
  const pageList = pages.filter((p) => matchText(p.label));
  const countryList = countries.filter((c) => matchText(`${c.name} ${c.code}`)).slice(0, words.length ? 8 : 5);
  const tenderList = words.length ? tenders.map((t) => [t, score(t, words)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1] || a[0].id.localeCompare(b[0].id)).slice(0, 8).map(([t]) => t) : [];
  const actions = [
    { label: `Switch to ${resolved === 'dark' ? 'light' : 'dark'} theme`, icon: Moon, run: () => setTheme(resolved === 'dark' ? 'light' : 'dark') },
    { label: easyWords ? 'Turn easy words off' : 'Turn easy words on', icon: Languages, run: () => { setEasyWords(!easyWords); toast({ title: easyWords ? 'Easy words off' : 'Easy words on', tone: 'info' }); } },
    { label: 'Sign out', icon: LogOut, run: () => { signOut(); nav('/login'); } },
  ].filter((a) => matchText(a.label));

  const pick = (fn) => () => { setOpen(false); setQ(''); fn(); };
  return (
    <Command.Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setQ(''); }} label="Search ATLAS" shouldFilter={false} overlayClassName="at-overlay" contentClassName="at-cmd">
      <Command.Input value={q} onValueChange={setQ} placeholder="Search pages, countries, tenders, actions" />
      <Command.List>
        <Command.Empty>No match. Try a country, a sector or a tender title.</Command.Empty>
        {pageList.length ? <Command.Group heading="Pages">{pageList.map((p) => { const Icon = p.icon; return <Command.Item key={p.to} value={`page-${p.label}`} onSelect={pick(() => nav(p.to))}><Icon size={18} strokeWidth={1.5} aria-hidden="true" />{p.label}</Command.Item>; })}</Command.Group> : null}
        {countryList.length ? <Command.Group heading="Countries">{countryList.map((c) => <Command.Item key={c.code} value={`country-${c.code}`} onSelect={pick(() => nav(`/country/${c.code}`))}><Globe2 size={18} strokeWidth={1.5} aria-hidden="true" />{c.name}<span className="at-cc" style={{ marginLeft: 'auto' }}>{c.code}</span></Command.Item>)}</Command.Group> : null}
        {tenderList.length ? <Command.Group heading="Tenders">{tenderList.map((t) => <Command.Item key={t.id} value={`tender-${t.id}`} onSelect={pick(() => nav(`/tender/${t.id}`))}><CornerDownRight size={18} strokeWidth={1.5} aria-hidden="true" /><span>{t.title}</span><span className="at-cc" style={{ marginLeft: 'auto' }}>{t.country}</span></Command.Item>)}</Command.Group> : null}
        {actions.length ? <Command.Group heading="Actions">{actions.map((a) => { const Icon = a.icon; return <Command.Item key={a.label} value={`action-${a.label}`} onSelect={pick(a.run)}><Icon size={18} strokeWidth={1.5} aria-hidden="true" />{a.label}</Command.Item>; })}</Command.Group> : null}
      </Command.List>
    </Command.Dialog>
  );
}
