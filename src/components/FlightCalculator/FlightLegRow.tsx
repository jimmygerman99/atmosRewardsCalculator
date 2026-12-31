import {
  AIRLINES,
  AIRLINE_MAP,
  PARTNER_CABIN_LABELS,
  PARTNER_CHART,
  segmentDistance,
  type EarnChoice,
  type EliteTier,
  type FareType,
  type PlannedFlightResult,
  PLAN_YEAR,
  REPEAT_LABELS,
  type RepeatEvery,
  type PartnerCabin,
  type TicketStock,
} from '../../engine';
import NumberInput from '../shared/NumberInput';
import AirportInput from './AirportInput';
import { tripStatus, type FlightLeg } from './flightLeg';

interface Props {
  leg: FlightLeg;
  result: PlannedFlightResult;
  index: number;
  earnChoice: EarnChoice;
  /** The member's usual status — trip statuses above it can be applied per flight (FL-E-04). */
  memberElite: EliteTier;
  onChange: (leg: FlightLeg) => void;
  onRemove: () => void;
  /** Expanded for editing, or collapsed to a one-line summary. */
  open: boolean;
  onToggle: () => void;
  onDuplicate: () => void;
}

const GROUP_LABELS = { own: 'Alaska & Hawaiian', oneworld: 'oneworld', global: 'Global partners', regional: 'Regional partners' } as const;
const CABINS = Object.keys(PARTNER_CABIN_LABELS) as PartnerCabin[];
/** Alaska/Hawaiian cabins — stored on the shared cabin field; the engine ignores cabin on 027 tickets (FL-X-03). */
const OWN_CABINS: { value: PartnerCabin; label: string }[] = [
  { value: 'economy', label: 'Main Cabin' },
  { value: 'premiumEconomy', label: 'Premium Class / Extra Comfort' },
  { value: 'domesticPremium', label: 'First Class' },
];

/** Plain-English notes for rules worth calling out on a row. */
const RULE_NOTES: Record<string, { text: string; tone: 'warn' | 'info' | 'bonus' }> = {
  'FL-X-01': { text: 'Saver fares earn no points or status points (they still count for the Bonus Points Challenge).', tone: 'warn' },
  'FL-X-02': { text: 'Partner Basic Economy earns no points or status points.', tone: 'warn' },
  'FL-PT-06': { text: 'Korean Air booked on a partner site earns nothing — book through alaskaair.com to earn.', tone: 'warn' },
  'FL-PT-07': { text: 'Booked on the partner’s own site: earns points but no status points.', tone: 'warn' },
  'FL-A-05': { text: 'Only award tickets booked with Atmos points (027 ticket) earn status points.', tone: 'warn' },
  'FL-P-05': { text: 'Package with no disclosed fare — earns by distance instead of price paid.', tone: 'info' },
  'COM-HK-01': { text: 'Huakaʻi: +50% points & status points between the Hawaiian Islands.', tone: 'bonus' },
  'COM-GL-01': { text: 'Global Locals: +10% status points on this international flight.', tone: 'bonus' },
  'A-COMPLETED': { text: 'Completed trips are already in your “status points so far”, so they aren’t added again.', tone: 'info' },
  'A-RT-PRICE': { text: 'Round trip under price paid: earns on the total you entered for both directions (not doubled).', tone: 'info' },
  'FL-E-04': { text: 'Trip status applied — this flight earns that tier’s elite bonus (trip status lasts 14 days).', tone: 'bonus' },
};
const TIER_ORDER: EliteTier[] = ['none', 'silver', 'gold', 'platinum', 'titanium'];
const TIER_NAME: Record<EliteTier, string> = { none: 'No status', silver: 'Silver', gold: 'Gold', platinum: 'Platinum', titanium: 'Titanium' };
/** Milestone trip statuses Alaska offers: 10K "Try Silver for a trip", 30K "Try Gold for a trip" (also giftable). */
const TRIP_STATUSES: { tier: EliteTier; label: string }[] = [
  { tier: 'silver', label: 'Silver for a trip (10K milestone or gifted)' },
  { tier: 'gold', label: 'Gold for a trip (30K milestone or gifted)' },
];

const fmtDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });


const TONE = { warn: 'text-amber-600 dark:text-amber-300', info: 'text-lagoon', bonus: 'text-status' };

function stockOptions(airlineGroup: string, carrier: string): { value: TicketStock; label: string }[] {
  if (airlineGroup === 'own') return [{ value: '027', label: 'Alaska / Hawaiian (027 ticket)' }];
  const opts: { value: TicketStock; label: string }[] = [{ value: '027', label: 'alaskaair.com / Hawaiian (027 ticket)' }];
  if (carrier === 'american') opts.push({ value: '001', label: 'American Airlines (001 ticket)' });
  else opts.push({ value: 'other', label: 'Partner’s site / elsewhere' });
  return opts;
}

export default function FlightLegRow({ leg, result, index, earnChoice, memberElite, onChange, onRemove, open, onToggle, onDuplicate }: Props) {
  const airline = AIRLINE_MAP[leg.airlineId] ?? AIRLINES[0];
  const own = airline.group === 'own';
  const award = leg.fareType === 'award';
  const lowFare: FareType = own ? 'saver' : 'basic';
  const computed = segmentDistance({ origin: leg.origin, destination: leg.destination });
  const otherStock = leg.ticketStock === 'other';
  const priceMode = earnChoice === 'price' && !leg.undisclosedPackageFare;

  const showPriceInputs = priceMode && !award && !otherStock && leg.fareType === 'cash';
  // Cabin only changes earnings under price paid on a cash ticket (distance and segment pay the
  // same in every cabin; award status points don't depend on cabin) — so only ask then.
  const showCabin = earnChoice === 'price' && leg.fareType === 'cash' && !leg.undisclosedPackageFare;
  const cabinAffectsEarning = showCabin && otherStock;
  const cabinHint = cabinAffectsEarning
    ? 'Booked outside Alaska, price paid earns this % of distance instead of 5 pts per $1.'
    : 'Cabin counts through the fare you paid — enter it above. Paid Premium/First upgrades earn 5 pts per $1 too.';
  const showRedeemed = earnChoice === 'price' && award && leg.ticketStock === '027';
  // A-RT-PRICE — on a round trip, price-paid inputs are the total for both directions (not doubled).
  const rtTotal = leg.roundTrip ? ' (round-trip total)' : '';

  function changeAirline(id: string) {
    const a = AIRLINE_MAP[id];
    const options = stockOptions(a.group, a.carrier);
    const ticketStock = options.some((o) => o.value === leg.ticketStock) ? leg.ticketStock : options[0].value;
    const fareType = leg.fareType === 'saver' || leg.fareType === 'basic' ? (a.group === 'own' ? 'saver' : 'basic') : leg.fareType;
    // Map partner cabins onto the nearest Alaska/Hawaiian cabin
    const toOwn: Record<PartnerCabin, PartnerCabin> = {
      intlPremium: 'domesticPremium',
      domesticPremium: 'domesticPremium',
      premiumEconomy: 'premiumEconomy',
      economy: 'economy',
      discountEconomy: 'economy',
    };
    const cabin = a.group === 'own' ? toOwn[leg.cabin] : leg.cabin;
    onChange({ ...leg, airlineId: id, carrier: a.carrier, ticketStock, fareType, cabin });
  }

  const fareButtons: { value: FareType; label: string; on: string }[] = [
    { value: 'cash', label: 'Cash', on: 'bg-primary text-white shadow-sm' },
    { value: 'award', label: 'Award', on: 'bg-plumeria text-midnight shadow-sm' },
    { value: lowFare, label: own ? 'Saver' : 'Basic', on: 'bg-slate-soft text-white' },
  ];

  const notes = result.rules.filter((r) => RULE_NOTES[r]);
  // Only trip statuses above the member's own tier are worth offering.
  const tripOptions = TRIP_STATUSES.filter((o) => TIER_ORDER.indexOf(o.tier) > TIER_ORDER.indexOf(memberElite));
  const hasEarnings = result.points > 0 || result.statusPoints > 0;

  const fareLabel = fareButtons.find((b) => b.value === leg.fareType)?.label ?? 'Cash';
  const times = leg.repeat?.times ?? 1;
  const status = tripStatus(result);
  const statusBadge =
    status === 'completed' ? (
      <span className="pill bg-aurora/15 text-status">Completed</span>
    ) : status === 'partial' ? (
      <span className="pill bg-aurora/15 text-status num">{result.completedTrips} of {result.trips} flown</span>
    ) : status === 'upcoming' ? (
      <span className="pill bg-lagoon/15 text-link">Upcoming</span>
    ) : null;
  const actions = (expanded: boolean) => (
    <div className="flex shrink-0 items-center gap-1.5">
      <button
        onClick={onDuplicate}
        aria-label={`Duplicate flight ${index + 1}`}
        title="Duplicate this flight"
        className="grid h-8 w-8 place-items-center rounded-full text-slate-soft hover:bg-mist hover:text-ink cursor-pointer"
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="6.5" y="6.5" width="10" height="10" rx="2" />
          <path d="M13.5 6.5V5a1.5 1.5 0 0 0-1.5-1.5H5A1.5 1.5 0 0 0 3.5 5v7A1.5 1.5 0 0 0 5 13.5h1.5" />
        </svg>
      </button>
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-label={`${expanded ? 'Collapse' : 'Edit'} flight ${index + 1}`}
        className="grid h-8 w-8 place-items-center rounded-full bg-mist text-slate-soft hover:text-ink cursor-pointer"
      >
        <svg viewBox="0 0 20 20" className={`h-4 w-4 ${expanded ? 'rotate-180' : ''}`} fill="currentColor" aria-hidden="true">
          <path d="M5.2 7.7a.75.75 0 0 1 1.06.04L10 11.6l3.74-3.86a.75.75 0 1 1 1.08 1.04l-4.28 4.42a.75.75 0 0 1-1.08 0L5.16 8.78a.75.75 0 0 1 .04-1.06Z" />
        </svg>
      </button>
      <button
        onClick={onRemove}
        aria-label={`Remove flight ${index + 1}`}
        className="grid h-8 w-8 place-items-center rounded-full text-hibiscus/80 hover:bg-hibiscus/10 hover:text-hibiscus cursor-pointer"
      >
        ×
      </button>
    </div>
  );
  const route = leg.origin || leg.destination ? `${leg.origin || '—'} → ${leg.destination || '—'}` : 'Choose airports';

  if (!open) {
    const firstDate = result.dates.find((d): d is string => !!d);
    return (
      <div className="subcard !py-2.5">
        <div className="flex items-center gap-3">
          <button onClick={onToggle} aria-expanded={false} className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-mist text-xs font-bold text-slate-soft">{index + 1}</span>
            <span className="min-w-0">
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate font-display text-base font-semibold text-heading">
                  {route}
                  {leg.roundTrip && <span className="ml-1.5 text-slate-soft" title="Round trip">⇄</span>}
                  {times > 1 && <span className="ml-1.5 text-sm text-link num">×{times}</span>}
                </span>
                <span className="hidden sm:inline">{statusBadge}</span>
              </span>
              <span className="block truncate text-xs text-slate-soft">
                {firstDate ? fmtDate(firstDate) : 'No date'}
                {times > 1 && leg.date ? ` · ${REPEAT_LABELS[(leg.repeat?.every ?? 'spread') as RepeatEvery].toLowerCase()}` : ''} · {airline.name} · {fareLabel}
                {result.distance > 0 ? ` · ${result.distance.toLocaleString()} mi` : ''}
                {leg.note ? ` · “${leg.note}”` : ''}
              </span>
            </span>
          </button>
          <span className="shrink-0 text-right text-xs num">
            <span className="block">
              <b className="text-points">{result.points.toLocaleString()}</b> <span className="text-slate-soft">pts</span>
            </span>
            <span className="block">
              <b className="text-status">{result.statusPoints.toLocaleString()}</b> <span className="text-slate-soft">SP</span>
            </span>
          </span>
          {actions(false)}
        </div>
      </div>
    );
  }

  return (
    <div className="subcard">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-base font-semibold text-heading">Flight {index + 1}</span>
          {statusBadge}
          {result.distance > 0 && (
            <span className="pill bg-mist text-slate-soft num">{result.distance.toLocaleString()} mi</span>
          )}
          <div className="seg">
            {fareButtons.map((b) => (
              <button
                key={b.value}
                onClick={() => onChange({ ...leg, fareType: b.value })}
                className={leg.fareType === b.value ? `${b.on} hover:text-current` : ''}
              >
                {b.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => onChange({ ...leg, roundTrip: !leg.roundTrip })}
            className={`text-xs px-2.5 py-0.5 rounded-full border font-medium cursor-pointer transition-colors ${
              leg.roundTrip ? 'bg-primary text-white border-primary' : 'text-slate-soft border-line/15 hover:bg-mist'
            }`}
          >
            Round trip
          </button>
        </div>
        {actions(true)}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="field-label">Airline</label>
          <select
            value={airline.id}
            onChange={(e) => changeAirline(e.target.value)}
            className="field"
          >
            {(Object.keys(GROUP_LABELS) as (keyof typeof GROUP_LABELS)[]).map((g) => (
              <optgroup key={g} label={GROUP_LABELS[g]}>
                {AIRLINES.filter((a) => a.group === g).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label className="field-label">Booked through</label>
          <select
            value={leg.ticketStock}
            disabled={own}
            onChange={(e) => onChange({ ...leg, ticketStock: e.target.value as TicketStock })}
            className="field"
          >
            {stockOptions(airline.group, airline.carrier).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {(tripOptions.length > 0 || leg.statusOverride) && (
          <div className="col-span-full sm:col-span-1">
            <label className="field-label">Status on this flight</label>
            <select
              value={leg.statusOverride ?? ''}
              onChange={(e) => onChange({ ...leg, statusOverride: (e.target.value || undefined) as EliteTier | undefined })}
              className="field"
            >
              <option value="">My status ({TIER_NAME[memberElite]})</option>
              {tripOptions.map((o) => (
                <option key={o.tier} value={o.tier}>
                  {o.label}
                </option>
              ))}
            </select>
            <p className="hint">Using a milestone “Try status for a trip” or a gifted trip status? Pick it for the flights in that 14-day window.</p>
          </div>
        )}

        <div className="col-span-full grid grid-cols-2 sm:grid-cols-[1fr_1fr_8rem] gap-3">
          <AirportInput label="From" value={leg.origin} onChange={(iata) => onChange({ ...leg, origin: iata })} />
          <AirportInput label="To" value={leg.destination} onChange={(iata) => onChange({ ...leg, destination: iata })} />
          <div className="col-span-2 sm:col-span-1">
            <NumberInput
              label="Distance"
              suffix="mi"
              integer
              value={leg.distanceOverride ?? 0}
              placeholder={computed ? String(computed) : 'auto'}
              onChange={(n) => onChange({ ...leg, distanceOverride: n > 0 ? n : undefined })}
            />
          </div>
        </div>

        <div className="col-span-full grid grid-cols-2 sm:grid-cols-[1fr_7rem_1fr] gap-3">
          <div className="col-span-2 sm:col-span-1">
            <label className="field-label">{times > 1 ? 'First flight date' : 'Flight date'} (optional)</label>
            <input
              type="date"
              value={leg.date ?? ''}
              min={`${PLAN_YEAR}-01-01`}
              max={`${PLAN_YEAR}-12-31`}
              onChange={(e) => onChange({ ...leg, date: e.target.value || undefined })}
              className="field"
            />
          </div>
          <div>
            <label className="field-label">Times</label>
            <input
              type="number"
              min={1}
              max={365}
              inputMode="numeric"
              value={times}
              onWheel={(e) => e.currentTarget.blur()}
              onChange={(e) => {
                const n = Math.min(365, Math.max(1, Math.floor(Number(e.target.value) || 1)));
                onChange({ ...leg, repeat: n > 1 ? { times: n, every: leg.repeat?.every ?? 'spread' } : undefined });
              }}
              className="field num"
            />
          </div>
          {times > 1 ? (
            <div>
              <label className="field-label">How often</label>
              <select
                value={leg.repeat?.every ?? 'spread'}
                onChange={(e) => onChange({ ...leg, repeat: { times, every: e.target.value as RepeatEvery } })}
                className="field"
              >
                {(Object.keys(REPEAT_LABELS) as RepeatEvery[]).map((k) => (
                  <option key={k} value={k}>
                    {REPEAT_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="hint self-end pb-2">Fly this route often? Set Times (e.g. 5) instead of adding it again.</p>
          )}
          <div className="col-span-full">
            <label className="field-label">Note (optional)</label>
            <input
              type="text"
              maxLength={80}
              value={leg.note ?? ''}
              placeholder="e.g. Client visit, Mom’s birthday"
              onChange={(e) => onChange({ ...leg, note: e.target.value || undefined })}
              className="field"
            />
          </div>
          {result.outsideTrips > 0 && (
            <p className="col-span-full text-xs text-amber-600 dark:text-amber-300">
              {result.outsideTrips} trip{result.outsideTrips > 1 ? 's fall' : ' falls'} outside {PLAN_YEAR}, so {result.outsideTrips > 1 ? 'they don’t' : 'it doesn’t'} count — status points reset every January 1.
            </p>
          )}
        </div>

        {showPriceInputs && (
          <>
            <NumberInput
              label={`Base fare${rtTotal}`}
              prefix="$"
              value={leg.baseFare}
              onChange={(n) => onChange({ ...leg, baseFare: n })}
              hint={leg.roundTrip ? 'Total for both directions, before taxes & government fees' : 'Before taxes & government fees'}
            />
            <NumberInput
              label={`Carrier surcharges${rtTotal}`}
              prefix="$"
              value={leg.carrierSurcharges}
              onChange={(n) => onChange({ ...leg, carrierSurcharges: n })}
              hint="Carrier-imposed fees (not government taxes)"
            />
            {(leg.carrier === 'alaska' || leg.carrier === 'hawaiian') && (
              <NumberInput
                label={`Paid seats / upgrades${rtTotal}`}
                prefix="$"
                value={leg.paidSeatsUpgrades}
                onChange={(n) => onChange({ ...leg, paidSeatsUpgrades: n })}
                hint="Premium Class, Exit Row, Main Preferred, First upgrades"
              />
            )}
            <p className="text-xs text-slate-soft self-end pb-2">Bags, service fees and taxes don’t earn.</p>
          </>
        )}

        {showCabin && (
          <div>
            <label className="field-label">Cabin</label>
            <select
              value={leg.cabin}
              onChange={(e) => onChange({ ...leg, cabin: e.target.value as PartnerCabin })}
              className="field"
            >
              {own
                ? OWN_CABINS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))
                : CABINS.map((c) => (
                    <option key={c} value={c}>
                      {PARTNER_CABIN_LABELS[c]}
                      {cabinAffectsEarning ? ` — ${Math.round(PARTNER_CHART[c].statusPoints * 100)}% of miles` : ''}
                    </option>
                  ))}
            </select>
            <p className={`hint ${cabinAffectsEarning ? 'text-link' : ''}`}>{cabinHint}</p>
          </div>
        )}

        {showRedeemed && (
          <NumberInput
            label={`Points redeemed${rtTotal}`}
            step={1000}
            integer
            value={leg.pointsRedeemed}
            onChange={(n) => onChange({ ...leg, pointsRedeemed: n })}
            hint="1 status point per 20 points redeemed. Awards earn no redeemable points."
          />
        )}

        {earnChoice === 'price' && leg.fareType === 'cash' && !otherStock && (
          <label className="col-span-full flex items-center gap-2 text-xs text-slate-soft cursor-pointer select-none">
            <input
              type="checkbox"
              checked={leg.undisclosedPackageFare}
              onChange={(e) => onChange({ ...leg, undisclosedPackageFare: e.target.checked })}
              className="w-3.5 h-3.5 accent-lagoon"
            />
            Vacation package with no fare shown (e.g. Costco Travel) — earns by distance
          </label>
        )}
      </div>

      {notes.map((r) => (
        <p key={r} className={`mt-2 text-xs ${TONE[RULE_NOTES[r].tone]}`}>
          {RULE_NOTES[r].text}
        </p>
      ))}

      {(hasEarnings || result.basis !== 'ineligible') && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-soft">
          <span>
            {result.trips > 1 && <span className="text-slate-soft num">{result.trips} trips · </span>}
            <span className="font-semibold text-points">{result.points.toLocaleString()}</span> points
            {(result.eliteBonusPoints > 0 || result.classBonusPoints > 0 || result.communityBonusPoints > 0) && (
              <span className="text-slate-soft">
                {' '}
                ({result.basePoints.toLocaleString()} base
                {result.classBonusPoints > 0 && ` + ${result.classBonusPoints.toLocaleString()} cabin`}
                {result.eliteBonusPoints > 0 && ` + ${result.eliteBonusPoints.toLocaleString()} elite`}
                {result.communityBonusPoints > 0 && ` + ${result.communityBonusPoints.toLocaleString()} community`})
              </span>
            )}
          </span>
          <span>
            <span className="font-semibold text-status">{result.statusPoints.toLocaleString()}</span> status pts
            {result.communityBonusStatusPoints > 0 && (
              <span className="text-slate-soft"> (incl. +{result.communityBonusStatusPoints.toLocaleString()} community)</span>
            )}
          </span>
        </div>
      )}
    </div>
  );
}
