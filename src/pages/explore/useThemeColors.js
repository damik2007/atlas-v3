// Reads the map colours from CSS variables and refreshes them when the theme changes
// (data-theme attribute mutation or the system colour scheme flipping). Used by the globe, flat map and hero.
import { useEffect, useState } from 'react';

/** @returns {{sea:string, map:string[], stroke:string, accent:string, ink:string, ink3:string}} */
export function readThemeColors() {
  const cs = getComputedStyle(document.documentElement);
  const v = (k) => cs.getPropertyValue(k).trim();
  return {
    sea: v('--map-sea'),
    map: [0, 1, 2, 3, 4].map((i) => v(`--map-${i}`)),
    stroke: v('--map-stroke'),
    accent: v('--accent'),
    ink: v('--ink'),
    ink3: v('--ink-3'),
  };
}

/** @returns {ReturnType<typeof readThemeColors>} live colours; changes identity when the theme changes */
export function useThemeColors() {
  const [colors, setColors] = useState(readThemeColors);
  useEffect(() => {
    let raf = 0;
    const refresh = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setColors(readThemeColors()));
    };
    const mo = new MutationObserver(refresh);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    if (mq && mq.addEventListener) mq.addEventListener('change', refresh);
    refresh();
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      if (mq && mq.removeEventListener) mq.removeEventListener('change', refresh);
    };
  }, []);
  return colors;
}
