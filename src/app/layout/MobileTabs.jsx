// MobileTabs: bottom tab bar with the same six items, icon + label, safe-area padding. Shown below 960px.
import { Link, useLocation } from 'react-router-dom';
import { MENU, isActive } from './menu.js';

const SHORT = { 'Explore Map': 'Explore', 'My Company': 'Company', 'Past Results': 'Past', 'Policy News': 'News' };

export default function MobileTabs() {
  const { pathname } = useLocation();
  return (
    <nav className="at-tabs" aria-label="Main (mobile)" data-tour="nav">
      {MENU.map((m) => {
        const Icon = m.icon;
        return (
          <Link
            key={m.to}
            to={m.to}
            aria-label={m.label}
            aria-current={isActive(m, pathname) ? 'page' : undefined}
            onTouchStart={m.to === '/explore' ? () => import('../../pages/explore/preload.js').then((p) => p.preloadGlobeAssets()).catch(() => {}) : undefined}
          >
            <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
            <span>{SHORT[m.label] || m.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
