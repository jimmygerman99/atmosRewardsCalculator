// Atmos Rewards 2027 engine — public API.
import { CARD_MAP, calcCard, type CardResult, type CardSpend } from './cards';
import { COMMUNITIES, challengeDestinationsVisited, challengeReward, familiesRebate } from './communities';
import { calcFlight } from './flights';
import { calcNonAir, type NonAirResult, type NonAirSpend } from './nonAir';
import { PLAN_YEAR, project, type Balances, type Projection } from './status';
import { buildTimeline, isCompleted, occurrenceDates, type Timeline } from './schedule';
import type { Earned, FlightResult, FlightSegment, Member } from './types';

export * from './types';
export * from './geo';
export * from './flights';
export * from './communities';
export * from './cards';
export * from './nonAir';
export * from './status';
export * from './airlines';
export * from './schedule';

export interface CalculatorState {
  member: Member;
  segments: FlightSegment[];
  cards: CardSpend[];
  nonAir: NonAirSpend;
  /** Challenge destinations already visited before the flights entered here. */
  challengeAlreadyVisited: number;
  /** Challenge destinations the member plans to visit (not entered as flights) — these DO earn. */
  challengePlanned?: number;
  /** COM-FOTG-01 — points redeemed this year for kids' award seats. */
  kidsAwardPointsRedeemed: number;
  balances: Balances;
  /** Today (ISO). Trips dated before it are completed (A-COMPLETED). Omit = nothing completed. */
  asOf?: string;
}

/** One flight row across all its trips (A-TRIPS), split into completed and upcoming. */
export interface PlannedFlightResult extends FlightResult {
  /** Trips that count in the plan year (after clipping to the year). */
  trips: number;
  completedTrips: number;
  /** Date of each trip (null = undated). */
  dates: (string | null)[];
  /** Trips dated outside the plan year — not counted. */
  outsideTrips: number;
  /** Earnings of one trip. */
  perTrip: Earned;
  /** Earnings added to the estimate (completed trips already in an entered balance are left out). */
  counted: Earned;
  /** Completed-trip earnings assumed to already be in the entered balance. */
  alreadyInBalance: Earned;
}

export interface CalculatorSummary {
  flights: PlannedFlightResult[];
  flightTotal: Earned;
  /** All completed-trip earnings (counted or already in balance) and upcoming-trip earnings. */
  flightsCompleted: Earned;
  flightsUpcoming: Earned;
  timeline: Timeline;
  cards: CardResult[];
  cardTotal: Earned;
  nonAir: NonAirResult;
  challenge: { destinations: string[]; count: number } & Earned;
  familiesRebate: number;
  communityTotal: Earned;
  earned: Earned;
  projection: Projection;
}

const sum = (items: Earned[]): Earned =>
  items.reduce((a, b) => ({ points: a.points + b.points, statusPoints: a.statusPoints + b.statusPoints }), {
    points: 0,
    statusPoints: 0,
  });

export function calculateAll(state: CalculatorState): CalculatorSummary {
  const { member } = state;

  const ptsInBalance = state.balances.currentPoints > 0;
  const spInBalance = state.balances.ytdStatusPoints > 0;
  const flights: PlannedFlightResult[] = state.segments.map((s) => {
    const one = calcFlight(s, member);
    const { dates, outside } = occurrenceDates(s, PLAN_YEAR);
    const trips = dates.length;
    const completedTrips = dates.filter((d) => isCompleted(d, state.asOf)).length;
    const k = (n: number) => n * trips;
    const completed = { points: one.points * completedTrips, statusPoints: one.statusPoints * completedTrips };
    // A-COMPLETED — completed trips are already in an entered balance, so don't add them again.
    const alreadyInBalance = { points: ptsInBalance ? completed.points : 0, statusPoints: spInBalance ? completed.statusPoints : 0 };
    const rules = [...one.rules];
    if (trips > 1 || outside > 0) rules.push('A-TRIPS');
    if (alreadyInBalance.points + alreadyInBalance.statusPoints > 0) rules.push('A-COMPLETED');
    return {
      ...one,
      rules,
      basePoints: k(one.basePoints),
      classBonusPoints: k(one.classBonusPoints),
      eliteBonusPoints: k(one.eliteBonusPoints),
      communityBonusPoints: k(one.communityBonusPoints),
      points: k(one.points),
      baseStatusPoints: k(one.baseStatusPoints),
      communityBonusStatusPoints: k(one.communityBonusStatusPoints),
      statusPoints: k(one.statusPoints),
      trips,
      completedTrips,
      dates,
      outsideTrips: outside,
      perTrip: { points: one.points, statusPoints: one.statusPoints },
      counted: { points: k(one.points) - alreadyInBalance.points, statusPoints: k(one.statusPoints) - alreadyInBalance.statusPoints },
      alreadyInBalance,
    };
  });
  const flightTotal = sum(flights.map((f) => f.counted));
  const flightsCompleted = sum(flights.map((f) => ({ points: f.perTrip.points * f.completedTrips, statusPoints: f.perTrip.statusPoints * f.completedTrips })));
  const flightsUpcoming = sum(
    flights.map((f) => ({ points: f.perTrip.points * (f.trips - f.completedTrips), statusPoints: f.perTrip.statusPoints * (f.trips - f.completedTrips) })),
  );

  const cards = state.cards.filter((c) => CARD_MAP[c.cardId]).map((c) => calcCard(CARD_MAP[c.cardId], c));
  const cardTotal = sum(cards);

  const hasAtmosCard = state.cards.some((c) => CARD_MAP[c.cardId]?.carRentalCardholder);
  const nonAir = calcNonAir(state.nonAir, member, hasAtmosCard);

  // COM-BPC-01…03
  // Rows whose every trip falls outside the plan year don't visit anything this year.
  const destinations = challengeDestinationsVisited(
    member.community,
    state.segments.filter((_, i) => flights[i].trips > 0),
  );
  const planned = Math.max(0, state.challengePlanned ?? 0);
  const count =
    member.community === 'none' ? 0 : Math.min(10, destinations.length + Math.max(0, state.challengeAlreadyVisited) + planned);
  const already = member.community === 'none' ? 0 : Math.min(10, Math.max(0, state.challengeAlreadyVisited));
  // Only the destinations added by these flights are new earnings.
  const total = challengeReward(count);
  const prior = challengeReward(already);
  const challenge = {
    destinations,
    count,
    points: total.points - prior.points,
    statusPoints: total.statusPoints - prior.statusPoints,
  };

  const rebate = familiesRebate(member, state.kidsAwardPointsRedeemed);
  const communityTotal = { points: challenge.points + rebate, statusPoints: challenge.statusPoints };

  const earned = sum([flightTotal, cardTotal, nonAir.total, communityTotal]);

  // A-TIMELINE — dated counted trips land in their month; everything else is spread evenly.
  const datedTrips: { date: string; points: number; statusPoints: number }[] = [];
  let undatedFlights = { points: 0, statusPoints: 0 };
  for (const f of flights) {
    for (const d of f.dates) {
      const done = isCompleted(d, state.asOf);
      const p = done && ptsInBalance ? 0 : f.perTrip.points;
      const sp = done && spInBalance ? 0 : f.perTrip.statusPoints;
      if (d) datedTrips.push({ date: d, points: p, statusPoints: sp });
      else undatedFlights = { points: undatedFlights.points + p, statusPoints: undatedFlights.statusPoints + sp };
    }
  }
  const nonFlight = sum([cardTotal, nonAir.total, communityTotal]);
  const pos = (n: number) => Math.max(0, Math.round(n || 0));
  const timeline = buildTimeline({
    planYear: PLAN_YEAR,
    asOf: state.asOf,
    startPoints: pos(state.balances.currentPoints),
    startStatusPoints: pos(state.balances.ytdStatusPoints) + pos(state.balances.rolloverStatusPoints),
    datedTrips,
    undated: { points: undatedFlights.points + nonFlight.points, statusPoints: undatedFlights.statusPoints + nonFlight.statusPoints },
  });

  return {
    flights,
    flightTotal,
    flightsCompleted,
    flightsUpcoming,
    timeline,
    cards,
    cardTotal,
    nonAir,
    challenge,
    familiesRebate: rebate,
    communityTotal,
    earned,
    projection: project(earned, state.balances),
  };
}

export interface CommunityValue {
  id: CalculatorState['member']['community'];
  /** Extra points / SP versus not joining any Community, for this exact plan. */
  points: number;
  statusPoints: number;
}

/**
 * What each Community adds to the member's plan (flight bonuses, challenge destinations
 * reached, Global Locals transfers, Huakaʻi Foodland, Families rebate), versus no Community.
 * Challenge progress entered for one Community doesn't carry to another (COM-BPC-04), so
 * already-visited destinations are only counted for the member's current Community.
 */
export function compareCommunities(state: CalculatorState): CommunityValue[] {
  const base = calculateAll({ ...state, member: { ...state.member, community: 'none' } }).earned;
  return COMMUNITIES.map((c) => {
    const r = calculateAll({
      ...state,
      member: { ...state.member, community: c.id },
      challengeAlreadyVisited: c.id === state.member.community ? state.challengeAlreadyVisited : 0,
      challengePlanned: c.id === state.member.community ? state.challengePlanned : 0,
    }).earned;
    return { id: c.id, points: r.points - base.points, statusPoints: r.statusPoints - base.statusPoints };
  });
}
