import type { Balances, CalculatorSummary } from '../../engine';
import { SourceBar } from '../Outlook/Outlook';

interface Props {
  summary: CalculatorSummary;
  balances: Balances;
}

export default function EarningsSummary({ summary, balances }: Props) {
  const p = summary.projection;
  const { earned } = p;
  const hasBalances = balances.currentPoints + balances.ytdStatusPoints + balances.rolloverStatusPoints > 0;
  const hasInputs = earned.points > 0 || earned.statusPoints > 0;

  if (!hasInputs && !hasBalances) {
    return (
      <div className="card px-6 py-10 text-center">
        <p className="font-display text-xl font-semibold text-midnight">Your results will land here</p>
        <p className="mt-1 text-sm text-slate-soft">Add a flight, card or partner purchase to see your 2027 estimate.</p>
      </div>
    );
  }

  const rows = [
    { label: 'Flights', e: summary.flightTotal },
    { label: 'Community bonuses', e: summary.communityTotal },
    { label: 'Partners', e: summary.nonAir.total },
    { label: 'Cards', e: summary.cardTotal },
  ];

  return (
    <div className="card overflow-hidden">
      <div className="grid sm:grid-cols-2">
        <div className="relative overflow-hidden bg-gradient-to-br from-midnight to-midnight-2 p-6 text-white">
          <p className="eyebrow text-glacier">{hasBalances ? 'Projected points balance' : 'Points earned'}</p>
          <p className="mt-2 font-display text-5xl font-semibold num leading-none">{p.projectedPoints.toLocaleString()}</p>
          {hasBalances && (
            <p className="mt-2 text-xs text-white/60 num">
              {balances.currentPoints.toLocaleString()} now + {earned.points.toLocaleString()} earned
            </p>
          )}
          <svg viewBox="0 0 200 80" className="pointer-events-none absolute -right-6 -bottom-4 w-48 text-white/10" aria-hidden="true">
            <path d="m0 80 50-55 25 28 20-18 55 45Z" fill="currentColor" />
          </svg>
        </div>
        <div className="relative overflow-hidden bg-gradient-to-br from-lagoon-dark to-status p-6 text-white">
          <p className="eyebrow text-white/70">Projected status points</p>
          <p className="mt-2 font-display text-5xl font-semibold num leading-none">{p.projectedStatusPoints.toLocaleString()}</p>
          {hasBalances && (
            <p className="mt-2 text-xs text-white/70 num">
              {(balances.ytdStatusPoints + balances.rolloverStatusPoints).toLocaleString()} so far + {earned.statusPoints.toLocaleString()} earned
            </p>
          )}
          <svg viewBox="0 0 200 60" className="pointer-events-none absolute inset-x-0 bottom-0 w-full text-white/10" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 30 C 30 20, 60 40, 100 30 S 170 20, 200 30 L200 60 L0 60 Z" fill="currentColor" />
          </svg>
        </div>
      </div>

      <div className="px-6 py-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="eyebrow text-slate-soft mb-2">Points by source</p>
            <SourceBar summary={summary} metric="points" />
          </div>
          <div>
            <p className="eyebrow text-slate-soft mb-2">Status points by source</p>
            <SourceBar summary={summary} metric="statusPoints" />
          </div>
        </div>
        <table className="mt-5 w-full text-sm num">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-slate-soft">
              <th className="pb-2 font-semibold">Source</th>
              <th className="pb-2 text-right font-semibold">Points</th>
              <th className="pb-2 text-right font-semibold">Status pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-midnight/6">
            {rows.map((r) => (
              <tr key={r.label}>
                <td className="py-2 text-ink">{r.label}</td>
                <td className="py-2 text-right font-semibold text-points">{r.e.points.toLocaleString()}</td>
                <td className="py-2 text-right font-semibold text-status">{r.e.statusPoints.toLocaleString()}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-midnight/10">
              <td className="pt-3 font-semibold text-midnight">Earned in this estimate</td>
              <td className="pt-3 text-right font-bold text-points">{earned.points.toLocaleString()}</td>
              <td className="pt-3 text-right font-bold text-status">{earned.statusPoints.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
