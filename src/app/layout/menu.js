// The six menu items (contract C7) and helpers for active state and page titles.
import { Home, Globe2, Building2, Route as RouteIcon, History, Newspaper } from 'lucide-react';

export const MENU = [
  { label: 'Home', to: '/', icon: Home, match: ['/'], exact: true },
  { label: 'Explore Map', to: '/explore', icon: Globe2, match: ['/explore', '/country', '/tender', '/compare'] },
  { label: 'My Company', to: '/company', icon: Building2, match: ['/company'] },
  { label: 'My Plan', to: '/plan', icon: RouteIcon, match: ['/plan', '/eligibility'] },
  { label: 'Past Results', to: '/history', icon: History, match: ['/history'] },
  { label: 'Policy News', to: '/news', icon: Newspaper, match: ['/news'] },
];

/** True when the current path belongs to this menu item (child pages keep their parent lit). */
export function isActive(item, pathname) {
  if (item.exact) return pathname === '/';
  return item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
}

const TITLES = { '/': 'Home', '/explore': 'Explore Map', '/company': 'My Company', '/plan': 'My Plan', '/history': 'Past Results', '/news': 'Policy News', '/saved': 'Saved tenders', '/compare': 'Compare tenders', '/help': 'Help', '/about': 'About', '/login': 'Sign in', '/feedback': 'Feedback' };

/** Page title and breadcrumb trail for a path. */
export function describePath(pathname) {
  const seg = pathname.split('/').filter(Boolean);
  const home = { label: 'Home', to: '/' };
  if (!seg.length) return { title: 'Home', crumbs: [] };
  const [a, b] = seg;
  const dec = b ? decodeURIComponent(b) : '';
  if (a === 'country') return { title: `Country ${dec}`, crumbs: [home, { label: 'Explore Map', to: '/explore' }, { label: dec }] };
  if (a === 'tender') return { title: `Tender ${dec}`, crumbs: [home, { label: 'Explore Map', to: '/explore' }, { label: dec }] };
  if (a === 'eligibility') return { title: `Can you bid? ${dec}`, crumbs: [home, { label: 'My Plan', to: '/plan' }, { label: 'Eligibility' }, { label: dec }] };
  if (a === 'plan' && b) return { title: `Plan ${dec}`, crumbs: [home, { label: 'My Plan', to: '/plan' }, { label: dec }] };
  const title = TITLES[`/${a}`];
  if (!title) return { title: 'Off the map', crumbs: [home, { label: 'Not found' }] };
  if (a === 'compare' || a === 'saved') return { title, crumbs: [home, { label: 'Explore Map', to: '/explore' }, { label: title }] };
  return { title, crumbs: [home, { label: title }] };
}
