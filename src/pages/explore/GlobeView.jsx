// GlobeView: the interactive 3D globe tab. Default export so ExplorePage can React.lazy it.
// Owns the globe lifecycle (create once, update on data/theme change, dispose on unmount), the hover label, the touch two-tap
// card, zoom/reset buttons, legend, and the visually-hidden accessible country table.
// Imports: ./globeEngine, ./useThemeColors, ./HoverLabel, ./Legend, @design, react-router-dom, lucide-react.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Minus, RotateCcw, X } from 'lucide-react';
import { Button } from '@design';
import { createGlobe, hasWebGL } from './globeEngine.js';
import { useThemeColors } from './useThemeColors.js';
import { CountryLabel, useFloatingLabel } from './HoverLabel.jsx';
import Legend from './Legend.jsx';

const reduced = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** @param {{data:object, pins:Record<string,number>, onFail:(why:string)=>void}} p */
export default function GlobeView({ data, pins, onFail }) {
  const host = useRef(null);
  const engine = useRef(null);
  const timer = useRef(0);
  const navigate = useNavigate();
  const colors = useThemeColors();
  const { ref: labelRef, onPointerMove, lastType } = useFloatingLabel();
  const [ready, setReady] = useState(false);
  const [hoverCode, setHoverCode] = useState(null);
  const [selected, setSelected] = useState(null);

  const go = useCallback((code) => {
    const info = data.byCode.get(code);
    if (!info) return;
    const ms = reduced() ? 0 : 900;
    if (engine.current && ms) engine.current.flyTo(info.lat, info.lng, ms);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => navigate(`/country/${code}`), ms);
  }, [data.byCode, navigate]);

  const latest = useRef({});
  latest.current = {
    hover: (code) => setHoverCode(code),
    pick: (code) => {
      if (lastType.current === 'touch') {
        if (selected === code) go(code); else { setSelected(code); setHoverCode(code); }
      } else go(code);
    },
  };

  useEffect(() => {
    let cancelled = false;
    if (!hasWebGL()) { onFail('WebGL is not available on this device.'); return undefined; }
    createGlobe(host.current, {
      interactive: true,
      reducedMotion: reduced(),
      onHover: (c) => latest.current.hover(c),
      onPick: (c) => latest.current.pick(c),
      isCancelled: () => cancelled,
    }).then((g) => {
      if (!g) return;
      if (cancelled) { g.destroy(); return; }
      engine.current = g;
      setReady(true);
    }).catch(() => {
      if (!cancelled) onFail('The 3D globe could not start.');
    });
    return () => {
      cancelled = true;
      clearTimeout(timer.current);
      if (engine.current) { engine.current.destroy(); engine.current = null; }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (ready && data.features.length) engine.current.setFeatures(data.features);
  }, [ready, data.features]);

  const pinList = useMemo(() => Object.keys(pins).map((code) => data.byCode.get(code)).filter(Boolean).map((i) => ({ code: i.code, numeric: i.numeric, lat: i.lat, lng: i.lng })), [pins, data.byCode]);

  useEffect(() => {
    if (!ready) return;
    engine.current.update({ colors, byNumeric: data.byNumeric, byCode: data.byCode, markers: data.small, pins: pinList, top: data.top });
  }, [ready, colors, data.byNumeric, data.byCode, data.small, data.top, pinList]);

  const touchCard = selected ? data.byCode.get(selected) : null;
  const hoverInfo = hoverCode && !touchCard ? data.byCode.get(hoverCode) : null;

  return (
    <div className="d4-globe-wrap" data-tour="globe" onPointerMove={onPointerMove} onPointerDown={(e) => { lastType.current = e.pointerType; }}>
      <div ref={host} className="d4-globe-host" role="img" aria-label="3D globe. Countries are shaded by number of tenders. A table with the same information follows." />
      {!ready || data.status === 'loading' ? <div className="d4-ring-skeleton" role="status" aria-label="Loading the globe"><span /></div> : null}
      <CountryLabel info={hoverInfo} policy={hoverInfo ? pins[hoverInfo.code] || 0 : 0} forwardedRef={labelRef} hint="Click to open the country page" />
      {touchCard ? (
        <div className="d4-globe-card" role="status">
          <strong>{touchCard.name} · {touchCard.count} {touchCard.count === 1 ? 'tender' : 'tenders'} · {touchCard.closing} closing soon</strong>
          <Button variant="primary" onClick={() => go(touchCard.code)}>Open {touchCard.name} →</Button>
          <button type="button" className="d4-ctl" aria-label="Dismiss" onClick={() => { setSelected(null); setHoverCode(null); }}><X size={18} aria-hidden="true" /></button>
        </div>
      ) : null}
      <div className="d4-zoom" role="group" aria-label="Globe controls">
        <button type="button" className="d4-ctl" aria-label="Zoom in" onClick={() => engine.current && engine.current.zoomBy(0.7)}><Plus size={20} aria-hidden="true" /></button>
        <button type="button" className="d4-ctl" aria-label="Zoom out" onClick={() => engine.current && engine.current.zoomBy(1.4)}><Minus size={20} aria-hidden="true" /></button>
        <button type="button" className="d4-ctl" aria-label="Reset view" onClick={() => engine.current && engine.current.reset()}><RotateCcw size={18} aria-hidden="true" /></button>
      </div>
      <Legend ranges={data.legend} />
      <table className="d4-sr-only">
        <caption>Tenders by country (same information as the globe)</caption>
        <thead><tr><th scope="col">Country</th><th scope="col">Tenders</th><th scope="col">Link</th></tr></thead>
        <tbody>
          {data.rows.map((r) => (
            <tr key={r.code}>
              <th scope="row">{r.name}</th>
              <td>{r.count}</td>
              <td>{r.count > 0 ? <Link to={`/country/${r.code}`}>Open {r.name}</Link> : 'No tenders'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
