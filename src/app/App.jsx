// App: applies the resolved theme to <html> (with a 240ms colour fade) and renders the routes inside the HashRouter set up in main.jsx.
import { useEffect } from 'react';
import AppRoutes from './routes.jsx';
import { useTheme } from './hooks.js';

function useApplyTheme() {
  const { resolved } = useTheme();
  useEffect(() => {
    const el = document.documentElement;
    if (el.getAttribute('data-theme') === resolved) return undefined;
    el.classList.add('at-theme-fade');
    el.setAttribute('data-theme', resolved);
    const id = setTimeout(() => el.classList.remove('at-theme-fade'), 280);
    return () => clearTimeout(id);
  }, [resolved]);
}

function usePreloadGlobe() {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const run = () => {
      import('../pages/explore/preload.js')
        .then((m) => m.preloadGlobeAssets && m.preloadGlobeAssets())
        .catch(() => {});
    };
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(run, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(run, 150);
    return () => clearTimeout(id);
  }, []);
}

export default function App() {
  useApplyTheme();
  usePreloadGlobe();
  return <AppRoutes />;
}
