// ScoreRing: small SVG ring with the match score as a number inside. The number and aria-label carry the meaning, not colour.

/** @param {{score:number, size?:number, label?:string}} p */
export default function ScoreRing({ score, size = 52, label = 'Match score' }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, Math.round(score)));
  return (
    <span className="d4-ring" style={{ width: size, height: size }} role="img" aria-label={`${label} ${v} out of 100`}>
      <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
        <circle cx="24" cy="24" r={r} className="d4-ring-track" />
        <circle cx="24" cy="24" r={r} className="d4-ring-fill" strokeDasharray={`${(c * v) / 100} ${c}`} transform="rotate(-90 24 24)" />
      </svg>
      <b>{v}</b>
    </span>
  );
}
