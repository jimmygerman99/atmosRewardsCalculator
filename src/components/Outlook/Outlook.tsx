import { TIERS, reachedText, type Balances, type CalculatorSummary } from '../../engine';

interface Props {
  summary: CalculatorSummary;
  balances: Balances;
}

const SOURCES = [
  { key: 'flights', label: 'Flights', color: 'bg-midnight-2 dark:bg-glacier' },
  { key: 'community', label: 'Community', color: 'bg-aurora' },
  { key: 'partners', label: 'Partners', color: 'bg-plumeria' },
  { key: 'cards', label: 'Cards', color: 'bg-lagoon' },
] as const;

const TIER_BADGE: Record<string, string> = {
  none: 'bg-mist text-slate-soft',
  silver: 'bg-slate-200 text-slate-700 dark:bg-slate-500/25 dark:text-slate-200',
  gold: 'bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200',
  platinum: 'bg-sky-100 text-sky-800 dark:bg-sky-400/20 dark:text-sky-200',
  titanium: 'bg-violet-100 text-violet-800 dark:bg-violet-400/20 dark:text-violet-200',
};

function sourceTotals(summary: CalculatorSummary) {
  return {
    flights: summary.flightTotal,
    community: summary.communityTotal,
    partners: summary.nonAir.total,
    cards: summary.cardTotal,
  };
}

/** Stacked bar showing which sources the earned points/SP come from. */
export function SourceBar({ summary, metric }: { summary: CalculatorSummary; metric: 'points' | 'statusPoints' }) {
  const totals = sourceTotals(summary);
  const total = SOURCES.reduce((s, src) => s + totals[src.key][metric], 0);
  return (
    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-mist">
      {total > 0 &&
        SOURCES.map((src) => {
          const v = totals[src.key][metric];
          return v > 0 ? <div key={src.key} className={`${src.color} h-full`} style={{ width: `${(v / total) * 100}%` }} title={`${src.label}: ${v.toLocaleString()}`} /> : null;
        })}
    </div>
  );
}

export default function Outlook({ summary, balances }: Props) {
  const p = summary.projection;
  const totals = sourceTotals(summary);
  const next = p.nextTier;
  const prevThreshold = p.tier.threshold;
  const pct = next ? Math.min(100, ((p.projectedStatusPoints - prevThreshold) / (next.threshold - prevThreshold)) * 100) : 100;
  const hasBalances = balances.currentPoints + balances.ytdStatusPoints + balances.rolloverStatusPoints > 0;

  return (
    <aside className="card overflow-hidden">
      <div className="relative bg-gradient-to-br from-midnight via-midnight-2 to-lagoon-dark px-5 py-5 text-white">
        <svg viewBox="0 0 300 60" className="absolute inset-x-0 bottom-0 w-full opacity-30" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 40 C 50 30, 100 50, 150 40 S 250 30, 300 40 L300 60 L0 60 Z" fill="#3ccfb4" />
        </svg>
        <p className="eyebrow text-glacier">Your 2027 outlook</p>
        <div className="relative mt-3 grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-white/60">{hasBalances ? 'Points balance' : 'Points earned'}</p>
            <p className="font-display text-3xl font-semibold num leading-tight">{p.projectedPoints.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs text-white/60">Status points</p>
            <p className="font-display text-3xl font-semibold num leading-tight text-aurora">{p.projectedStatusPoints.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="px-5 py-4">
        <div className="flex items-center justify-between">
          <span className={`pill ${TIER_BADGE[p.tier.tier]}`}>{p.tier.tier === 'none' ? 'Member' : `Atmos ${p.tier.label}`}</span>
          {next ? (
            <span className="text-xs text-slate-soft num">
              <b className="text-ink">{(next.threshold - p.projectedStatusPoints).toLocaleString()}</b> SP to {next.label}
            </span>
          ) : (
            <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">Top tier reached</span>
          )}
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-mist">
          <div className="h-full rounded-full bg-gradient-to-r from-lagoon to-aurora transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-slate-soft num">
          <span>{prevThreshold.toLocaleString()}</span>
          <span>{(next ?? TIERS[TIERS.length - 1]).threshold.toLocaleString()}</span>
        </div>

        <div className="mt-4 border-t border-line/6 pt-4">
          <p className="eyebrow text-slate-soft mb-2">Where it comes from</p>
          <SourceBar summary={summary} metric="points" />
          <ul className="mt-3 space-y-1.5 text-xs">
            {SOURCES.map((src) => (
              <li key={src.key} className="flex items-center justify-between gap-2 num">
                <span className="flex items-center gap-2 text-slate-soft">
                  <span className={`h-2 w-2 rounded-full ${src.color}`} />
                  {src.label}
                </span>
                <span>
                  <b className="text-points">{totals[src.key].points.toLocaleString()}</b>
                  <span className="text-slate-soft"> · </span>
                  <b className="text-status">{totals[src.key].statusPoints.toLocaleString()}</b>
                  <span className="text-slate-soft"> SP</span>
                </span>
              </li>
            ))}
          </ul>
          {(summary.flightsCompleted.statusPoints > 0 || reachedText(summary.timeline)) && (
            <div className="mt-3 space-y-1 rounded-lg bg-mist px-3 py-2 text-xs text-slate-soft num">
              {reachedText(summary.timeline, true) && (
                <p>
                  At this pace: <b className="text-status">{reachedText(summary.timeline, true)}</b>
                </p>
              )}
              {summary.flightsCompleted.statusPoints > 0 && (
                <p>
                  Flights flown: <b className="text-ink">{summary.flightsCompleted.statusPoints.toLocaleString()}</b> SP
                  {balances.ytdStatusPoints > 0 ? ' (already in your balance)' : ''} · upcoming:{' '}
                  <b className="text-ink">{summary.flightsUpcoming.statusPoints.toLocaleString()}</b> SP
                </p>
              )}
            </div>
          )}
          {hasBalances && (
            <p className="mt-3 rounded-lg bg-mist px-3 py-2 text-xs text-slate-soft num">
              Includes your {balances.currentPoints.toLocaleString()} current points and{' '}
              {(balances.ytdStatusPoints + balances.rolloverStatusPoints).toLocaleString()} status points so far.
            </p>
          )}
        </div>
        <a href="#results" className="mt-4 block rounded-xl bg-primary py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-primary-hover">
          See full results
        </a>
      </div>
    </aside>
  );
}

/** Compact bar pinned to the bottom of the screen on mobile. */
export function MobileOutlookBar({ summary }: { summary: CalculatorSummary }) {
  const p = summary.projection;
  return (
    <a
      href="#results"
      className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-2xl bg-midnight/95 px-4 py-3 text-white shadow-2xl shadow-midnight/40 backdrop-blur lg:hidden"
    >
      <span className="num">
        <span className="block text-[11px] uppercase tracking-wider text-white/60">Points</span>
        <span className="font-display text-lg font-semibold">{p.projectedPoints.toLocaleString()}</span>
      </span>
      <span className="num">
        <span className="block text-[11px] uppercase tracking-wider text-white/60">Status pts</span>
        <span className="font-display text-lg font-semibold text-aurora">{p.projectedStatusPoints.toLocaleString()}</span>
      </span>
      <span className="pill bg-white/15 text-white">{p.tier.tier === 'none' ? 'Member' : p.tier.label}</span>
    </a>
  );
}
