import { TIERS, MILESTONES, BAR_MAX, getCurrentTier, getNextTier, getNextMilestone } from '../../engine';

interface Props {
  statusPoints: number;
}

function formatK(n: number) {
  return n >= 1000 ? `${n / 1000}k` : String(n);
}

export default function StatusProgressBar({ statusPoints }: Props) {
  const current = getCurrentTier(statusPoints);
  const next = getNextTier(statusPoints);
  const nextMilestone = getNextMilestone(statusPoints);

  const fillPct = Math.min((statusPoints / BAR_MAX) * 100, 100);

  // Tiers shown on bar (skip Member at 0 to avoid crowding left edge label)
  const tierMarkers = TIERS.filter(t => t.threshold > 0 && t.threshold <= BAR_MAX);
  // Milestones shown on bar
  const milestoneMarkers = MILESTONES.filter(m => m.points <= BAR_MAX);

  return (
    <div className="card p-5 sm:p-6">
      <div className="flex items-center justify-between mb-1">
        <h2 className="font-display text-lg font-semibold text-heading">Status Progress</h2>
        <span className="text-xs text-slate-soft">{statusPoints.toLocaleString()} SP projected</span>
      </div>

      {/* Current tier + points to next */}
      <div className="flex items-baseline gap-2 mb-5">
        <span className={`text-sm font-semibold px-2.5 py-0.5 rounded-full border ${current.borderColor} ${current.textColor}`}>
          {current.label}
        </span>
        {next ? (
          <span className="text-sm text-slate-soft">
            <span className="font-bold text-heading">{(next.threshold - statusPoints).toLocaleString()}</span>
            {' '}more status pts to{' '}
            <span className={`font-semibold ${next.textColor}`}>{next.label}</span>
          </span>
        ) : (
          <span className="text-sm font-semibold text-purple-700">Titanium achieved ✦</span>
        )}
      </div>

      {/* ── Single unified bar ── */}
      <div className="relative">

        {/* Tier labels — above the bar */}
        <div className="relative h-5 mb-1">
          {tierMarkers.map(tier => {
            const pos = (tier.threshold / BAR_MAX) * 100;
            const reached = statusPoints >= tier.threshold;
            return (
              <span
                key={tier.tier}
                className={`absolute text-xs font-semibold -translate-x-1/2 ${reached ? tier.textColor : 'text-slate-soft/40'}`}
                style={{ left: `${pos}%` }}
              >
                {tier.label}
              </span>
            );
          })}
        </div>

        {/* The bar itself */}
        <div className="relative h-3 bg-mist rounded-full">
          {/* Fill */}
          <div
            className="h-full rounded-full bg-gradient-to-r from-midnight-2 via-lagoon to-aurora transition-all duration-500"
            style={{ width: `${fillPct}%` }}
          />

          {/* Tier dots (large circles) */}
          {tierMarkers.map(tier => {
            const pos = (tier.threshold / BAR_MAX) * 100;
            const reached = statusPoints >= tier.threshold;
            return (
              <div
                key={tier.tier}
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm transition-colors ${reached ? tier.dotColor : 'bg-mist ring-1 ring-line/10'}`}
                style={{ left: `${pos}%` }}
              />
            );
          })}

          {/* Milestone diamonds (smaller, sit below tier dots in z-order) */}
          {milestoneMarkers.map(m => {
            const pos = (m.points / BAR_MAX) * 100;
            const reached = statusPoints >= m.points;
            const isNext = nextMilestone?.points === m.points;
            return (
              <div
                key={m.points}
                className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rotate-45 border transition-colors ${
                  reached
                    ? 'bg-plumeria border-sunset'
                    : isNext
                    ? 'bg-field border-lagoon ring-2 ring-lagoon/30'
                    : 'bg-field border-line/20'
                }`}
                style={{ left: `${pos}%` }}
              />
            );
          })}
        </div>

        {/* SP labels — below the bar, for milestones only */}
        <div className="relative h-5 mt-1">
          {milestoneMarkers.map(m => {
            const pos = (m.points / BAR_MAX) * 100;
            const reached = statusPoints >= m.points;
            const isNext = nextMilestone?.points === m.points;
            return (
              <span
                key={m.points}
                className={`absolute text-[10px] -translate-x-1/2 font-medium ${
                  isNext ? 'text-lagoon' : reached ? 'text-sunset' : 'text-slate-soft/40'
                }`}
                style={{ left: `${pos}%` }}
              >
                {formatK(m.points)}
              </span>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-2 text-[10px] text-slate-soft">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-midnight-2 dark:bg-glacier inline-block" /> Tier threshold
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rotate-45 bg-plumeria border border-sunset inline-block" /> Milestone reward
          </span>
        </div>
      </div>

      {/* ── Next milestone callout ── */}
      {nextMilestone && (
        <div className="mt-5 rounded-2xl border border-plumeria/40 bg-gradient-to-br from-plumeria/15 via-paper to-glacier/15 p-4">
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="eyebrow text-sunset">
                Next Milestone — {nextMilestone.points.toLocaleString()} SP
              </p>
              <p className="text-xs text-slate-soft mt-0.5">
                <span className="font-semibold text-heading">{(nextMilestone.points - statusPoints).toLocaleString()}</span> more pts away · Choose {nextMilestone.choices} reward{nextMilestone.choices > 1 ? 's' : ''}
              </p>
            </div>
            
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 mt-2">
            {nextMilestone.rewards.map(r => (
              <li key={r} className="flex items-center gap-1.5 text-xs text-ink">
                <span className="w-1 h-1 rounded-full bg-lagoon shrink-0" />
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
