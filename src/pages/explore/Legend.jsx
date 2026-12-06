// Five-swatch legend for the tender-count colours. Each swatch carries its number range as text (colour is never the only signal).

/** @param {{ranges:string[]}} p */
export default function Legend({ ranges }) {
  return (
    <div className="d4-legend" role="group" aria-label="Tenders per country">
      <span className="d4-legend-title">Tenders per country</span>
      <ul>
        {ranges.map((r, i) => (
          <li key={i}><span className={`d4-sw d4-step-${i}`} aria-hidden="true" />{r}</li>
        ))}
      </ul>
    </div>
  );
}
