// GlobeHero: non-interactive, auto-rotating globe for the Home page. Same engine and colour hook as the Explore globe,
// no labels, rings or pointer handling. Props: { height }. Throws during render when WebGL is missing or fails to start,
// so Home's error boundary can show its compass illustration instead. Exported as default and named.
import { useEffect, useRef, useState } from 'react';
import { tenders } from '@data';
import { createGlobe, hasWebGL } from './globeEngine.js';
import { useGlobeData } from './useGlobeData.js';
import { useThemeColors } from './useThemeColors.js';
import './discovery.css';

const open = tenders.filter((t) => t.status !== 'closed');

/** @param {{height?:number|string}} p */
export function GlobeHero({ height = 420 }) {
  const host = useRef(null);
  const engine = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const supported = useState(hasWebGL)[0];
  const data = useGlobeData(open);
  const colors = useThemeColors();

  useEffect(() => {
    if (!supported) return undefined;
    let cancelled = false;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    createGlobe(host.current, {
      interactive: false,
      reducedMotion: reduce,
      isCancelled: () => cancelled,
    }).then((g) => {
      if (!g) return;
      if (cancelled) { g.destroy(); return; }
      engine.current = g;
      setReady(true);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; if (engine.current) { engine.current.destroy(); engine.current = null; } };
  }, [supported]);

  useEffect(() => {
    if (ready && data.features.length) engine.current.setFeatures(data.features);
  }, [ready, data.features]);

  useEffect(() => {
    if (ready) engine.current.update({ colors, byNumeric: data.byNumeric, byCode: data.byCode });
  }, [ready, colors, data.byNumeric, data.byCode]);

  if (!supported) throw new Error('WebGL is not available');
  if (failed) throw new Error('The globe could not start');

  return <div ref={host} className="d4-hero" style={{ height }} role="img" aria-label="A slowly turning globe showing where tenders are published" />;
}

export default GlobeHero;
