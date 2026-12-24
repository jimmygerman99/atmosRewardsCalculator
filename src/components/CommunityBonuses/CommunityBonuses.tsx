import { CHALLENGE_SCHEDULE, COMMUNITY_MAP, type CalculatorSummary, type CommunityId } from '../../engine';
import NumberInput from '../shared/NumberInput';

interface Props {
  community: Exclude<CommunityId, 'none'>;
  summary: CalculatorSummary;
  /** Destinations the member marked as already visited (any Community's codes may be stored). */
  visitedManually: string[];
  onToggleVisited: (code: string) => void;
  /** Destinations already flown this year (from an imported 2027 activity file) — already credited. */
  flownCodes: string[];
  kidsAwardPoints: number;
  onKidsAwardPoints: (n: number) => void;
  transferredPoints: number;
  onTransferredPoints: (n: number) => void;
}

export default function CommunityBonuses({
  community,
  summary,
  visitedManually,
  onToggleVisited,
  flownCodes,
  kidsAwardPoints,
  onKidsAwardPoints,
  transferredPoints,
  onTransferredPoints,
}: Props) {
  const info = COMMUNITY_MAP[community];
  const fromFlights = new Set(summary.challenge.destinations);
  const manual = new Set(visitedManually);
  const flown = new Set(flownCodes);
  const count = summary.challenge.count;
  const nextReward = count < 10 ? CHALLENGE_SCHEDULE[count] : null;
  const flightBonus = summary.flights.reduce(
    (a, f) => ({ points: a.points + f.communityBonusPoints, statusPoints: a.statusPoints + f.communityBonusStatusPoints }),
    { points: 0, statusPoints: 0 },
  );

  return (
    <div className="flex flex-col gap-3">
      {/* What this Community is adding right now */}
      <div className="grid gap-2 sm:grid-cols-3">
        <Stat label="Flight bonus" points={flightBonus.points} sp={flightBonus.statusPoints} hint={community === 'huakai' ? '+50% between the Islands' : community === 'globalLocals' ? '+10% SP on international' : 'No flight multiplier'} />
        <Stat label="Challenge" points={summary.challenge.points} sp={summary.challenge.statusPoints} hint={`${count} of 10 destinations`} />
        <Stat
          label={community === 'families' ? 'Kids’ award rebate' : community === 'globalLocals' ? 'Transfer status points' : community === 'huakai' ? 'Foodland 3×' : 'Other perks'}
          points={community === 'families' ? summary.familiesRebate : community === 'huakai' ? summary.nonAir.byCategory.foodland.points : 0}
          sp={community === 'globalLocals' ? summary.nonAir.byCategory.transfers.statusPoints : 0}
          hint={community === 'families' ? '20% of points back' : community === 'globalLocals' ? '1 SP per 25 pts' : community === 'huakai' ? 'Foodland total incl. 3× (Partners)' : 'Discounts & offers'}
        />
      </div>

      {/* Bonus Points Challenge */}
      <div className="subcard">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-base font-semibold text-heading">Bonus Points Challenge: {info.challengeName}</p>
            <p className="text-xs text-slate-soft">
              Tap each place you plan to visit — its bonus is added to your estimate. Flights you enter light up on their own, and places
              you’ve already flown this year (from your imported activity) show as flown. Saver, award and partner flights all count, and layovers count too.
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-display text-xl font-semibold text-heading num">{count}/10</p>
            {nextReward !== null && <p className="text-[11px] text-slate-soft num">next: +{nextReward.toLocaleString()}</p>}
          </div>
        </div>

        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-mist">
          <div className="h-full rounded-full bg-gradient-to-r from-lagoon to-aurora transition-all" style={{ width: `${count * 10}%` }} />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-5">
          {info.destinations.map((code) => {
            const auto = fromFlights.has(code);
            const wasFlown = !auto && flown.has(code);
            const marked = manual.has(code) && !auto && !wasFlown;
            return (
              <button
                key={code}
                type="button"
                disabled={auto || wasFlown}
                onClick={() => onToggleVisited(code)}
                aria-pressed={auto || wasFlown || marked}
                title={
                  auto
                    ? 'Reached by a flight you entered'
                    : wasFlown
                      ? 'Already flown this year (from your imported activity) — its bonus is already in your account'
                      : marked
                        ? 'Tap to remove'
                        : 'Tap to add this destination'
                }
                className={`rounded-xl border px-2 py-2 text-center text-xs font-semibold transition-colors ${
                  auto
                    ? 'border-aurora bg-aurora text-white cursor-default'
                    : wasFlown
                      ? 'border-status/40 bg-status/15 text-status cursor-default'
                      : marked
                      ? 'border-lagoon bg-lagoon/10 text-link cursor-pointer'
                      : 'border-line/10 bg-field text-slate-soft hover:border-lagoon/50 cursor-pointer'
                }`}
              >
                {code}
                <span className="block text-[10px] font-medium opacity-80">{auto ? 'by flight' : wasFlown ? 'flown ✓' : marked ? 'added ✓' : 'tap to add'}</span>
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-[11px] text-slate-soft num">
          Rewards by destination: {CHALLENGE_SCHEDULE.map((v) => v.toLocaleString()).join(' · ')} (points and status points each) ·
          adding to your estimate: <b className="text-points">{summary.challenge.points.toLocaleString()} pts</b> +{' '}
          <b className="text-status">{summary.challenge.statusPoints.toLocaleString()} SP</b>
        </p>
      </div>

      {community === 'globalLocals' && (
        <div className="subcard">
          <p className="font-display text-base font-semibold text-heading">Status points on transfers</p>
          <p className="mb-3 text-xs text-slate-soft">1 status point for every 25 points you transfer in from Bilt or Marriott Bonvoy. No cap. Promo transfer bonuses don’t count.</p>
          <div className="grid items-end gap-3 sm:grid-cols-2">
            <NumberInput label="Points transferred from Bilt or Marriott" integer step={1000} value={transferredPoints} onChange={onTransferredPoints} />
            <p className="pb-2 text-xs text-slate-soft num">
              Earns <b className="text-status">{summary.nonAir.byCategory.transfers.statusPoints.toLocaleString()} status points</b>
            </p>
          </div>
        </div>
      )}

      {community === 'families' && (
        <div className="subcard">
          <p className="font-display text-base font-semibold text-heading">20% points back on kids’ award flights</p>
          <p className="mb-3 text-xs text-slate-soft">For children 12 and under (up to 7 per reservation), returned within 24 hours after travel. Taxes and fees don’t count.</p>
          <div className="grid items-end gap-3 sm:grid-cols-2">
            <NumberInput label="Points redeemed for kids’ award seats" integer step={1000} value={kidsAwardPoints} onChange={onKidsAwardPoints} />
            <p className="pb-2 text-xs text-slate-soft num">
              Back to you: <b className="text-points">{summary.familiesRebate.toLocaleString()} pts</b>
            </p>
          </div>
        </div>
      )}

      {community === 'huakai' && (
        <p className="card-inset text-xs text-ink/80">
          Your +50% applies automatically to every flight between the Hawaiian Islands in step 1. Redeeming Foodland Maikaʻi points? Add them
          under <b>Partners → Grocery partners</b> for 3× (up to 3,000 bonus points a year).
        </p>
      )}
    </div>
  );
}

function Stat({ label, points, sp, hint }: { label: string; points: number; sp: number; hint: string }) {
  return (
    <div className="rounded-xl bg-paper-2 px-3 py-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-soft">{label}</p>
      <p className="mt-0.5 text-sm num">
        <b className="text-points">+{points.toLocaleString()}</b> <span className="text-slate-soft">pts</span> ·{' '}
        <b className="text-status">+{sp.toLocaleString()}</b> <span className="text-slate-soft">SP</span>
      </p>
      <p className="text-[11px] text-slate-soft">{hint}</p>
    </div>
  );
}
