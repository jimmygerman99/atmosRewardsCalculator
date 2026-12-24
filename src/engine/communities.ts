// Atmos Communities — docs/EARNING_RULES.md §F.
import type { CommunityId, Earned, FlightSegment, Member } from './types';

export interface Community {
  id: Exclude<CommunityId, 'none'>;
  name: string;
  /** MEM-04 — residency requirement, if any. */
  residency: 'AK' | 'HI' | null;
  /** Short description of the earning perk shown in the UI. */
  earningPerk: string;
  challengeName: string;
  /** COM-BPC-06 — 2026–2027 destination list (IATA). */
  destinations: string[];
}

export const COMMUNITIES: Community[] = [
  {
    id: 'huakai',
    name: 'Huakaʻi by Hawaiian',
    residency: 'HI',
    earningPerk: '+50% points & status points on flights between the Hawaiian Islands',
    challengeName: 'Holoholo Gateways',
    destinations: ['HNL', 'HND', 'LNY', 'LIH', 'MKK', 'ITO', 'OGG', 'SYD', 'LAS', 'KOA'],
  },
  {
    id: 'club49',
    name: 'Club 49',
    residency: 'AK',
    earningPerk: 'No flight multiplier — free bags & Travel Now discounts for Alaska residents',
    challengeName: 'Sun Runs',
    destinations: ['PHX', 'KOA', 'SBA', 'PVR', 'LIR', 'LAS', 'PSP', 'FLL', 'SJD', 'SYD'],
  },
  {
    id: 'globalLocals',
    name: 'Global Locals',
    residency: null,
    earningPerk: '+10% status points on flights that start or end outside the US (awards too)',
    challengeName: 'oneworld hubs',
    destinations: ['NRT', 'SYD', 'DOH', 'CMN', 'LHR', 'HKG', 'KUL', 'AMM', 'HEL', 'MAD'],
  },
  {
    id: 'families',
    name: 'Families on the Go',
    residency: null,
    earningPerk: '20% of points back on award flights for kids 12 and under',
    challengeName: 'Fun Finder',
    destinations: ['MCO', 'SAN', 'JFK', 'ATL', 'NRT', 'LGB', 'CUN', 'IAH', 'YVR', 'ICN'],
  },
  {
    id: 'culinary',
    name: 'Culinary Journeys',
    residency: null,
    earningPerk: 'No flight multiplier — challenge bonus & dining experience discounts',
    challengeName: 'Acclaimed Kitchens',
    destinations: ['NRT', 'JFK', 'LAX', 'ORD', 'DEN', 'LHR', 'SFO', 'DCA', 'MIA', 'AUS'],
  },
  {
    id: 'active',
    name: 'Active Escapes',
    residency: null,
    earningPerk: 'No flight multiplier — challenge bonus & outdoor partner deals',
    challengeName: 'National Parks',
    destinations: ['BZN', 'FCA', 'SLC', 'PSP', 'CLE', 'JAC', 'PHX', 'FAT', 'KOA', 'NAN'],
  },
];

export const COMMUNITY_MAP = Object.fromEntries(COMMUNITIES.map((c) => [c.id, c])) as Record<
  Community['id'],
  Community
>;

/** COM-BPC-01 — reward for the n-th unique destination (points = SP). */
export const CHALLENGE_SCHEDULE = [100, 200, 300, 400, 500, 750, 1000, 1250, 2500, 3000];

/** COM-BPC-01 — cumulative reward after visiting `count` unique destinations. */
export function challengeReward(count: number): Earned {
  const n = Math.max(0, Math.min(CHALLENGE_SCHEDULE.length, Math.floor(count)));
  const total = CHALLENGE_SCHEDULE.slice(0, n).reduce((s, v) => s + v, 0);
  return { points: total, statusPoints: total };
}

/**
 * COM-BPC-07 — a flight only counts for the challenge if it is credited to Atmos Rewards.
 * Korean Air booked on its own site can't credit to Atmos (FL-PT-06), and an award booked with
 * another program's miles credits to that program (FL-A-05). Saver fares DO count (COM-BPC-02);
 * partner Basic Economy is treated the same way (A-BPC-BASIC).
 */
export function creditsToAtmos(s: Pick<FlightSegment, 'carrier' | 'ticketStock' | 'fareType'>): boolean {
  if (s.carrier === 'korean' && s.ticketStock === 'other') return false;
  if (s.fareType === 'award' && s.ticketStock !== '027') return false;
  return true;
}

/**
 * COM-BPC-02/03 — unique challenge destinations reached by these flights.
 * Every arrival counts (connections/layovers included) regardless of fare
 * type — Saver and award flights qualify. Each destination counts once.
 */
export function challengeDestinationsVisited(community: CommunityId, segments: FlightSegment[]): string[] {
  if (community === 'none') return [];
  const list = new Set(COMMUNITY_MAP[community].destinations);
  const visited = new Set<string>();
  for (const s of segments) {
    if (!creditsToAtmos(s)) continue;
    for (const code of s.roundTrip ? [s.destination, s.origin] : [s.destination]) {
      const c = (code ?? '').toUpperCase();
      if (list.has(c)) visited.add(c);
    }
  }
  return [...visited];
}

/** COM-FOTG-01 — 20% of points redeemed for kids' award seats returned. */
export const FAMILIES_REBATE = 0.2;
export function familiesRebate(member: Member, kidsAwardPointsRedeemed: number): number {
  if (member.community !== 'families') return 0;
  return Math.round(Math.max(0, kidsAwardPointsRedeemed) * FAMILIES_REBATE);
}

/** COM-GL-04 — Global Locals: 1 SP per 25 base points transferred in. */
export const GLOBAL_LOCALS_TRANSFER_POINTS_PER_SP = 25;
export function globalLocalsTransferStatusPoints(member: Member, basePointsTransferred: number): number {
  if (member.community !== 'globalLocals') return 0;
  return Math.floor(Math.max(0, basePointsTransferred) / GLOBAL_LOCALS_TRANSFER_POINTS_PER_SP);
}

/** COM-HK-03 — Huakaʻi Foodland 3× bonus cap per calendar year. */
export const HUAKAI_FOODLAND_BONUS_CAP = 3000;

/**
 * NA-FOOD-01 / COM-HK-03 — Foodland Maikaʻi redemption.
 * 1,000 Maikaʻi → 1,000 pts; leftover 250-blocks → 200 pts each.
 * Huakaʻi members earn 3× (bonus = 2 × base) up to 3,000 bonus pts/year.
 * $100+ transactions add 300 bonus pts each. SP = 1 per 3 base pts (NA-SP-02).
 */
export function foodlandRedemption(
  maikaiRedeemed: number,
  isHuakai: boolean,
  bigTransactions = 0,
): { basePoints: number; bonusPoints: number; points: number; statusPoints: number } {
  const m = Math.max(0, Math.floor(maikaiRedeemed));
  const basePoints = Math.floor(m / 1000) * 1000 + Math.floor((m % 1000) / 250) * 200;
  const huakaiBonus = isHuakai ? Math.min(basePoints * 2, HUAKAI_FOODLAND_BONUS_CAP) : 0;
  const bonusPoints = huakaiBonus + Math.max(0, Math.floor(bigTransactions)) * 300;
  return {
    basePoints,
    bonusPoints,
    points: basePoints + bonusPoints,
    statusPoints: Math.floor(basePoints / 3),
  };
}
