// Atmos Rewards 2027 engine — public API.
import { CARD_MAP, calcCard, type CardResult, type CardSpend } from './cards';
import { COMMUNITIES, challengeDestinationsVisited, challengeReward, familiesRebate } from './communities';
import { calcFlight } from './flights';
import { calcNonAir, type NonAirResult, type NonAirSpend } from './nonAir';
import { project, type Balances, type Projection } from './status';
import type { Earned, FlightResult, FlightSegment, Member } from './types';

export * from './types';
export * from './geo';
export * from './flights';
export * from './communities';
export * from './cards';
export * from './nonAir';
export * from './status';
export * from './airlines';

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
}

export interface CalculatorSummary {
  flights: FlightResult[];
  flightTotal: Earned;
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

  const flights = state.segments.map((s) => calcFlight(s, member));
  const flightTotal = sum(flights);

  const cards = state.cards.filter((c) => CARD_MAP[c.cardId]).map((c) => calcCard(CARD_MAP[c.cardId], c));
  const cardTotal = sum(cards);

  const hasAtmosCard = state.cards.some((c) => CARD_MAP[c.cardId]?.carRentalCardholder);
  const nonAir = calcNonAir(state.nonAir, member, hasAtmosCard);

  // COM-BPC-01…03
  const destinations = challengeDestinationsVisited(member.community, state.segments);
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
  return {
    flights,
    flightTotal,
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
