import { MONTHS, MONTHS_LONG, PLAN_YEAR, TIERS, reachedText, type CalculatorSummary } from '../../engine';

const TIER_STROKE: Record<string, string> = {
  silver: '#94a3b8',
  gold: '#e9b44c',
  platinum: '#38bdf8',
  titanium: '#a78bfa',
};


/** A-TIMELINE — projected status points month by month, with tier lines. */
export default function Timeline({ summary, asOf }: { summary: CalculatorSummary; asOf?: string }) {
  const months = summary.timeline.months;
  const yearEnd = months[11].statusPoints;
  const nextTier = TIERS.find((t) => t.threshold > yearEnd);
  const max = Math.max(20_000, nextTier ? nextTier.threshold : yearEnd) * 1.08;
  const W = 600;
  const H = 200;
  const padL = 8;
  const padB = 22;
  const bw = (W - padL * 2) / 12;
  const y = (v: number) => H - padB - (v / max) * (H - padB - 10);
  const nowMonth = asOf && asOf.slice(0, 4) === String(PLAN_YEAR) ? +asOf.slice(5, 7) - 1 : -1;
  const reached = reachedText(summary.timeline);

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-semibold text-heading">Status timeline</h2>
        <p className="text-xs text-slate-soft num">{yearEnd.toLocaleString()} SP by Dec 31</p>
      </div>
      <p className="mt-1 text-sm text-ink">
        {reached ? (
          <>
            At this pace you’ll reach <b className="text-status">{reached}</b>.
          </>
        ) : nextTier ? (
          <>
            You’d finish <b className="num">{(nextTier.threshold - yearEnd).toLocaleString()}</b> status points short of {nextTier.label}.
          </>
        ) : (
          'You’ve reached the top tier.'
        )}
      </p>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full" role="img" aria-label={`Projected status points by month, ending at ${yearEnd.toLocaleString()}`}>
        {TIERS.filter((t) => t.threshold > 0 && t.threshold <= max).map((t) => (
          <g key={t.tier}>
            <line x1={padL} x2={W - padL} y1={y(t.threshold)} y2={y(t.threshold)} stroke={TIER_STROKE[t.tier]} strokeDasharray="4 4" strokeWidth="1.2" opacity="0.8" />
          </g>
        ))}
        {months.map((m, i) => {
          const h = Math.max(2, H - padB - y(m.statusPoints));
          return (
            <g key={i}>
              <rect
                x={padL + i * bw + bw * 0.18}
                y={H - padB - h}
                width={bw * 0.64}
                height={h}
                rx="4"
                className={i < nowMonth ? 'fill-lagoon/50' : 'fill-lagoon'}
              >
                <title>{`${MONTHS_LONG[i]}: ${m.statusPoints.toLocaleString()} SP`}</title>
              </rect>
              <text x={padL + i * bw + bw / 2} y={H - 6} textAnchor="middle" fontSize="11" className={i === nowMonth ? 'fill-ink font-bold' : 'fill-slate-soft'}>
                {MONTHS[i]}
              </text>
            </g>
          );
        })}
        {/* tier labels on top of the bars, on the left where bars are short */}
        {TIERS.filter((t) => t.threshold > 0 && t.threshold <= max).map((t) => (
          <g key={t.tier}>
            <text
              x={padL + 2}
              y={y(t.threshold) - 5}
              fontSize="11"
              fill={TIER_STROKE[t.tier]}
              fontWeight="700"
              stroke="var(--color-paper)"
              strokeWidth="3"
              paintOrder="stroke"
            >
              {t.label} {(t.threshold / 1000).toLocaleString()}K
            </text>
          </g>
        ))}
      </svg>
      <p className="mt-2 text-xs text-slate-soft">
        Dated flights count in their month. Cards, partners, Community bonuses and undated flights are spread evenly across the rest of the year.
      </p>
    </div>
  );
}
