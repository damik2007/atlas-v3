// Footer: map-grid background, links to Help and About, DataDisclaimer.
import { Link } from 'react-router-dom';
import { DataDisclaimer } from '@design';

export default function Footer() {
  return (
    <footer className="at-footer at-grid-bg">
      <div className="at-container">
        <div className="at-footer__links">
          <Link to="/help">Help</Link>
          <Link to="/feedback">Give feedback, 2 minutes</Link>
          <Link to="/about">About ATLAS</Link>
          <Link to="/about#data">Where the data comes from</Link>
        </div>
        <p style={{ margin: 0, color: 'var(--ink-2)' }}>ATLAS: find the tender, know the rules, plan the win.</p>
        <DataDisclaimer />
      </div>
    </footer>
  );
}
