// AppLayout: header, main (with PageShell around the routed page), footer, mobile tab bar, palette, toasts.
import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Skeleton, Toast } from '@design';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import MobileTabs from './MobileTabs.jsx';
import PageShell from './PageShell.jsx';
import CommandPalette from '../CommandPalette.jsx';
import { ErrorBoundary } from '../ErrorBoundary.jsx';

const Loading = () => (
  <div className="at-container" role="status" aria-label="Loading page">
    <Skeleton width="40%" height="2.4rem" /><div style={{ height: 16 }} /><Skeleton height="8rem" />
  </div>
);

export default function AppLayout() {
  return (
    <>
      <a href="#main" className="at-skip" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1} className="at-main">
        <PageShell>
          <ErrorBoundary><Suspense fallback={<Loading />}><Outlet /></Suspense></ErrorBoundary>
        </PageShell>
      </main>
      <Footer />
      <MobileTabs />
      <CommandPalette />
      <Toast />
    </>
  );
}
