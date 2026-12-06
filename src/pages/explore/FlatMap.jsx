// FlatMap: Equal Earth map (d3-geo) with the same shading, hover label, small-country markers and policy rings as the globe.
// Used as the fallback when WebGL is missing, as a user tab, and as the default when reduced motion is requested.
// Countries with tenders are keyboard-focusable links. Imports: d3-geo, react-router-dom, ./HoverLabel, ./Legend.
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { geoEqualEarth, geoPath } from 'd3-geo';
import { ErrorState, Skeleton } from '@design';
import { CountryLabel, useFloatingLabel } from './HoverLabel.jsx';
import Legend from './Legend.jsx';

const W = 960;
const H = 500;

/** @param {{data:object, pins:Record<string,number>}} p */
export default function FlatMap({ data, pins }) {
  const navigate = useNavigate();
  const [hover, setHover] = useState(null);
  const { ref, onPointerMove } = useFloatingLabel();

  const { paths, sphere, project } = useMemo(() => {
    const projection = geoEqualEarth().fitExtent([[6, 6], [W - 6, H - 6]], { type: 'Sphere' });
    const path = geoPath(projection);
    return {
      sphere: path({ type: 'Sphere' }),
      paths: data.features.map((f) => ({ numeric: f.numeric, d: path(f) })),
      project: (lng, lat) => projection([lng, lat]),
    };
  }, [data.features]);

  if (data.status === 'loading') return <div className="d4-flat-wrap"><Skeleton height={320} /></div>;
  if (data.status === 'error') return <ErrorState title="The map shapes did not load" body="Try again in a moment." retry={data.retry} />;

  const open = (code) => navigate(`/country/${code}`);
  const hoverInfo = hover ? data.byCode.get(hover) : null;

  return (
    <div className="d4-flat-wrap" data-tour="globe" onPointerMove={onPointerMove}>
      <svg viewBox={`0 0 ${W} ${H}`} className="d4-flat" role="group" aria-label="Flat map. Countries are shaded by number of tenders.">
        <path d={sphere} className="d4-sea" />
        {paths.map((p) => {
          const info = data.byNumeric.get(p.numeric);
          const count = info ? info.count : 0;
          if (!info || count === 0) return <path key={p.numeric || p.d.slice(0, 20)} d={p.d} className="d4-land d4-step-0" onPointerEnter={() => info && setHover(info.code)} onPointerLeave={() => setHover(null)} />;
          return (
            <path
              key={p.numeric} d={p.d} className={`d4-land d4-clickable d4-step-${info.step}`}
              tabIndex={0} role="link" aria-label={`${info.name}, ${count} ${count === 1 ? 'tender' : 'tenders'}. Open country page`}
              onPointerEnter={() => setHover(info.code)} onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(info.code)} onBlur={() => setHover(null)}
              onClick={() => open(info.code)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(info.code); } }}
            />
          );
        })}
        {data.small.map((m) => {
          const [x, y] = project(m.lng, m.lat);
          return <circle key={m.code} cx={x} cy={y} r={5} className="d4-marker" onPointerEnter={() => setHover(m.code)} onPointerLeave={() => setHover(null)} onClick={() => open(m.code)} />;
        })}
        {Object.keys(pins).map((code) => {
          const i = data.byCode.get(code);
          if (!i) return null;
          const [x, y] = project(i.lng, i.lat);
          return <circle key={`pin-${code}`} cx={x} cy={y} r={9} className="d4-pin" pointerEvents="none"><title>{pins[code]} policy {pins[code] === 1 ? 'change' : 'changes'} in {i.name}</title></circle>;
        })}
      </svg>
      <CountryLabel info={hoverInfo} policy={hoverInfo ? pins[hoverInfo.code] || 0 : 0} forwardedRef={ref} hint={hoverInfo && hoverInfo.count ? 'Click to open the country page' : undefined} />
      <Legend ranges={data.legend} />
    </div>
  );
}
