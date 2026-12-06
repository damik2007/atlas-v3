// DeadlineTimeline: horizontal dotted route with one dot per saved tender, placed by days to deadline (d3 scale).
// Dots are real buttons (keyboard and touch friendly) that link to the tender; the title shows on hover and focus.
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { scaleLinear } from 'd3';

/** @param {{tenders:object[]}} p */
export default function DeadlineTimeline({ tenders }) {
  const navigate = useNavigate();
  const { dots, ticks } = useMemo(() => {
    const maxDays = Math.max(30, ...tenders.map((t) => t.daysToDeadline));
    const x = scaleLinear().domain([0, maxDays]).range([4, 96]).clamp(true);
    const sorted = [...tenders].sort((a, b) => a.daysToDeadline - b.daysToDeadline);
    const seen = new Map();
    return {
      dots: sorted.map((t) => {
        const key = Math.round(x(t.daysToDeadline) / 3);
        const n = seen.get(key) || 0;
        seen.set(key, n + 1);
        return { t, left: x(t.daysToDeadline), row: n % 3 };
      }),
      ticks: [0, 0.25, 0.5, 0.75, 1].map((f) => ({ days: Math.round(maxDays * f), left: x(maxDays * f) })),
    };
  }, [tenders]);

  return (
    <div className="d4-timeline" role="group" aria-label="Deadlines on a timeline, soonest on the left">
      <div className="d4-tl-track">
        {dots.map(({ t, left, row }) => (
          <button
            key={t.id} type="button" className={`d4-dot${t.status === 'closed' ? ' d4-dot-closed' : t.daysToDeadline <= 10 ? ' d4-dot-soon' : ''}`}
            style={{ left: `${left}%`, top: `${6 + row * 22}px` }} onClick={() => navigate(`/tender/${t.id}`)}
            aria-label={`${t.title}: ${t.status === 'closed' ? 'closed' : `closes in ${t.daysToDeadline} ${t.daysToDeadline === 1 ? 'day' : 'days'}`}. Open the tender`}
          >
            <span className="d4-dot-tip">{t.title}</span>
          </button>
        ))}
      </div>
      <ul className="d4-tl-ticks" aria-hidden="true">
        {ticks.map((k) => <li key={k.days} style={{ left: `${k.left}%` }}>{k.days === 0 ? 'Today' : `+${k.days}d`}</li>)}
      </ul>
    </div>
  );
}
