// Hand-drawn SVG illustrations (internal to Part 3, not in a barrel): CompassMark (logo glyph), CompassIllustration
// (login, home fallback), OffMap (404). Colours come from CSS classes in components.css so both themes work.
const ticks = (n, r1, r2, c) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return <line key={i} className="il-line" x1={c + Math.sin(a) * r1} y1={c - Math.cos(a) * r1} x2={c + Math.sin(a) * r2} y2={c - Math.cos(a) * r2} />;
});

export function CompassMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <circle cx="16" cy="16" r="13.5" className="il-line" style={{ strokeWidth: 1.5 }} />
      <polygon points="16,5 19,16 16,27 13,16" className="il-accent" />
      <circle cx="16" cy="16" r="1.8" className="il-ink" />
    </svg>
  );
}

export function CompassIllustration({ height = 380, label = 'A compass drawn over a map grid' }) {
  const c = 200;
  return (
    <svg viewBox="0 0 400 400" style={{ width: '100%', maxHeight: height, height: '100%' }} role="img" aria-label={label}>
      {[60, 120, 180, 240, 300, 360].map((v) => <line key={`h${v}`} x1="0" x2="400" y1={v} y2={v} className="il-faint" />)}
      {[60, 120, 180, 240, 300, 360].map((v) => <line key={`v${v}`} y1="0" y2="400" x1={v} x2={v} className="il-faint" />)}
      <ellipse cx={c} cy={c} rx="190" ry="70" className="il-faint" /><ellipse cx={c} cy={c} rx="90" ry="190" className="il-faint" />
      <circle cx={c} cy={c} r="150" className="il-line" /><circle cx={c} cy={c} r="138" className="il-faint" /><circle cx={c} cy={c} r="60" className="il-faint" />
      {ticks(72, 138, 150, c)}{ticks(8, 120, 138, c)}
      <polygon points="200,70 222,200 200,330 178,200" className="il-faint" style={{ fill: 'var(--surface-2)' }} />
      <polygon points="200,70 222,200 178,200" className="il-accent" />
      <polygon points="200,330 222,200 178,200" style={{ fill: 'var(--surface)', stroke: 'var(--ink)', strokeWidth: 1.2 }} />
      <circle cx={c} cy={c} r="7" className="il-ink" />
      {[['N', 200, 52], ['E', 358, 207], ['S', 200, 360], ['W', 42, 207]].map(([t, x, y]) => <text key={t} x={x} y={y} textAnchor="middle" fontSize="18" className="il-text">{t}</text>)}
      <path d="M40 330 C 110 290, 120 360, 200 330 S 320 300, 365 340" className="il-route" />
      <circle cx="40" cy="330" r="5" className="il-accent" /><circle cx="365" cy="340" r="5" className="il-accent" />
    </svg>
  );
}

export function OffMap({ height = 260 }) {
  return (
    <svg viewBox="0 0 480 260" style={{ width: '100%', maxHeight: height }} role="img" aria-label="A dotted route that runs off the edge of the map">
      {[40, 80, 120, 160, 200, 240].map((v) => <line key={`h${v}`} x1="0" x2="480" y1={v} y2={v} className="il-faint" />)}
      {[60, 120, 180, 240, 300, 360, 420].map((v) => <line key={`v${v}`} y1="0" y2="260" x1={v} x2={v} className="il-faint" />)}
      <rect x="20" y="20" width="300" height="220" rx="6" className="il-line" style={{ fill: 'var(--surface)' }} />
      <path d="M50 200 C 110 120, 160 220, 220 130 S 300 80, 350 60 S 430 70, 460 40" className="il-route" />
      <circle cx="50" cy="200" r="6" className="il-accent" />
      <text x="400" y="38" fontSize="34" className="il-text" textAnchor="middle">?</text>
    </svg>
  );
}

export function GlobeIllustration({ height = 320, label = 'An illustrated turning globe showing active tenders' }) {
  return (
    <svg viewBox="0 0 320 320" style={{ width: '100%', height, maxHeight: height }} role="img" aria-label={label}>
      <defs>
        <radialGradient id="globe-glow" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="var(--map-3, #7ca982)" stopOpacity="0.4" />
          <stop offset="60%" stopColor="var(--map-sea, #0d1b2a)" stopOpacity="0.9" />
          <stop offset="100%" stopColor="var(--map-sea, #0d1b2a)" stopOpacity="1" />
        </radialGradient>
        <clipPath id="globe-clip">
          <circle cx="160" cy="160" r="130" />
        </clipPath>
      </defs>
      <circle cx="160" cy="160" r="132" fill="url(#globe-glow)" stroke="var(--ink-3, #415a77)" strokeWidth="1.5" />
      <g clipPath="url(#globe-clip)">
        {/* Latitudes */}
        <ellipse cx="160" cy="80" rx="100" ry="22" fill="none" stroke="var(--ink-4, rgba(255,255,255,0.12))" strokeWidth="1" strokeDasharray="3 3" />
        <ellipse cx="160" cy="120" rx="124" ry="28" fill="none" stroke="var(--ink-4, rgba(255,255,255,0.12))" strokeWidth="1" strokeDasharray="3 3" />
        <line x1="30" y1="160" x2="290" y2="160" stroke="var(--ink-3, rgba(255,255,255,0.2))" strokeWidth="1.2" />
        <ellipse cx="160" cy="200" rx="124" ry="28" fill="none" stroke="var(--ink-4, rgba(255,255,255,0.12))" strokeWidth="1" strokeDasharray="3 3" />
        <ellipse cx="160" cy="240" rx="100" ry="22" fill="none" stroke="var(--ink-4, rgba(255,255,255,0.12))" strokeWidth="1" strokeDasharray="3 3" />

        {/* Longitudes */}
        <ellipse cx="160" cy="160" rx="45" ry="130" fill="none" stroke="var(--ink-4, rgba(255,255,255,0.15))" strokeWidth="1" />
        <ellipse cx="160" cy="160" rx="90" ry="130" fill="none" stroke="var(--ink-4, rgba(255,255,255,0.15))" strokeWidth="1" />
        <line x1="160" y1="30" x2="160" y2="290" stroke="var(--ink-3, rgba(255,255,255,0.2))" strokeWidth="1.2" />

        {/* Stylized continent landmasses */}
        {/* Europe / West Asia */}
        <path d="M130,95 Q145,90 160,98 Q175,108 170,125 Q158,135 142,125 Z" fill="var(--map-2, #8bb174)" opacity="0.85" />
        {/* Africa */}
        <path d="M132,135 Q155,130 168,145 Q175,175 160,205 Q148,220 142,210 Q128,170 132,135 Z" fill="var(--map-3, #7ca982)" opacity="0.85" />
        {/* India & South Asia */}
        <path d="M185,128 Q200,122 210,135 Q205,155 195,165 Q188,155 185,128 Z" fill="var(--accent, #e8871e)" opacity="0.9" />
        {/* East Asia */}
        <path d="M210,100 Q240,95 245,120 Q235,140 215,135 Z" fill="var(--map-2, #8bb174)" opacity="0.8" />
        {/* Americas (rim left) */}
        <path d="M42,105 Q65,115 62,140 Q40,155 35,130 Z" fill="var(--map-1, #b5c99a)" opacity="0.75" />
        <path d="M55,160 Q75,175 70,215 Q50,230 45,195 Z" fill="var(--map-2, #8bb174)" opacity="0.75" />

        {/* Dynamic route arcs connecting active tender hubs */}
        <path d="M195,145 Q165,115 148,110" fill="none" stroke="var(--accent, #e8871e)" strokeWidth="1.8" strokeDasharray="4 2" />
        <path d="M195,145 Q175,155 152,165" fill="none" stroke="var(--accent, #e8871e)" strokeWidth="1.8" strokeDasharray="4 2" />
        <path d="M195,145 Q215,130 228,118" fill="none" stroke="var(--accent, #e8871e)" strokeWidth="1.5" strokeDasharray="3 2" />

        {/* Hub tender nodes */}
        <circle cx="195" cy="145" r="4.5" fill="var(--accent, #e8871e)" />
        <circle cx="195" cy="145" r="8" fill="none" stroke="var(--accent, #e8871e)" strokeWidth="1.2" opacity="0.7" />
        <circle cx="148" cy="110" r="3.5" fill="var(--accent, #e8871e)" />
        <circle cx="152" cy="165" r="3" fill="var(--accent, #e8871e)" />
        <circle cx="228" cy="118" r="3.5" fill="var(--accent, #e8871e)" />
      </g>
      {/* Outer atmosphere halo */}
      <circle cx="160" cy="160" r="130" fill="none" stroke="var(--accent, #e8871e)" strokeWidth="1.5" opacity="0.25" />
    </svg>
  );
}

