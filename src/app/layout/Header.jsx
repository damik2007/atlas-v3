// Header: wordmark with compass glyph, the six menu items, ⌘K search button, theme toggle, Saved icon with count, profile menu.
// data-tour="nav" (desktop menu) and data-tour="saved". Adapts @radix-ui/react-popover for the profile menu.
import { Link, useLocation, useNavigate } from 'react-router-dom';
import * as Popover from '@radix-ui/react-popover';
import { Search, Bookmark, UserRound, LogOut } from 'lucide-react';
import { ThemeToggle, Switch, Button, IconButton } from '@design';
import { useAuth, useSaved, useEasyWords } from '../hooks.js';
import { CompassMark } from '../illustrations.jsx';
import { MENU, isActive } from './menu.js';
import { openPalette } from '../CommandPalette.jsx';

export default function Header() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const { user, signOut } = useAuth();
  const { saved } = useSaved();
  const { easyWords, setEasyWords } = useEasyWords();
  return (
    <header className="at-header">
      <div className="at-container at-header__in">
        <Link to="/" className="at-logo" aria-label="ATLAS home"><CompassMark /><span>ATLAS</span></Link>
        <nav className="at-nav" aria-label="Main" data-tour="nav">
          {MENU.map((m) => (
            <Link
              key={m.to}
              to={m.to}
              aria-current={isActive(m, pathname) ? 'page' : undefined}
              onMouseEnter={m.to === '/explore' ? () => import('../../pages/explore/preload.js').then((p) => p.preloadGlobeAssets()).catch(() => {}) : undefined}
            >
              {m.label}
            </Link>
          ))}
        </nav>
        <div className="at-header__tools">
          <Button variant="secondary" size="sm" icon={Search} onClick={openPalette} aria-label="Search (Control or Command K)" className="at-show-lg">
            Search <span className="at-kbd">⌘K</span>
          </Button>
          <IconButton icon={Search} label="Search" onClick={openPalette} className="at-hide-lg" />
          <span className="at-show-lg"><ThemeToggle /></span>
          <span className="at-hide-lg"><ThemeToggle variant="icon" /></span>
          <IconButton as={Link} to="/saved" icon={Bookmark} label={`Saved tenders (${saved.length})`} data-tour="saved">
            {saved.length ? <span className="at-count" aria-hidden="true">{saved.length}</span> : null}
          </IconButton>
          <Popover.Root>
            <Popover.Trigger asChild><IconButton icon={UserRound} label="Your profile" /></Popover.Trigger>
            <Popover.Portal>
              <Popover.Content className="at-pop" align="end" sideOffset={8} collisionPadding={12}>
                <p className="at-pop__t">{user ? user.name : 'Guest'}</p>
                {user ? <p className="at-pop__ex">{user.email}</p> : null}
                {user?.role ? <p style={{ fontSize: '11px', color: 'var(--accent)', fontWeight: 600, margin: '2px 0 0' }}>{user.role}</p> : null}
                <hr />
                <Switch checked={easyWords} onCheckedChange={setEasyWords} label="Easy words" />
                <Button variant="ghost" icon={LogOut} onClick={() => { signOut(); nav('/login'); }} style={{ width: '100%', justifyContent: 'flex-start' }}>Sign out</Button>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </div>
      </div>
    </header>
  );
}
