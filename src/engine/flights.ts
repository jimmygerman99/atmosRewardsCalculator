// Flight earning — 2027 rules. See docs/EARNING_RULES.md §B–F.
import { isInterIsland, isInternational, segmentDistance } from './geo';
import type { EliteTier, FlightResult, FlightSegment, Member, PartnerCabin } from './types';

/** FL-D-01 — points & SP per mile. */
export const DISTANCE_RATE = 1;
/** FL-P-01 — points & SP per eligible $1. */
export const PRICE_RATE = 5;
/** FL-S-01 / FL-A-04 — points & SP per segment. */
export const SEGMENT_RATE = 500;
/** FL-A-03 — award SP = points redeemed ÷ 20. */
export const AWARD_POINTS_PER_STATUS_POINT = 20;

/** FL-E-01 — bonus on base flight points (redeemable only, FL-E-02). */
export const ELITE_BONUS: Record<EliteTier, number> = {
  none: 0,
  silver: 0.25,
  gold: 0.5,
  platinum: 1.0,
  titanium: 1.5,
};

/** FL-PT-05 — other-stock partner tickets under price paid, % of distance. */
export const PARTNER_CHART: Record<PartnerCabin, { base: number; bonus: number; statusPoints: number }> = {
  intlPremium: { base: 1.0, bonus: 1.5, statusPoints: 2.5 },
  domesticPremium: { base: 1.0, bonus: 0.5, statusPoints: 1.5 },
  premiumEconomy: { base: 1.0, bonus: 0, statusPoints: 1.0 },
  economy: { base: 0.5, bonus: 0, statusPoints: 0.5 },
  discountEconomy: { base: 0.25, bonus: 0, statusPoints: 0.25 },
};

export const PARTNER_CABIN_LABELS: Record<PartnerCabin, string> = {
  intlPremium: 'International Business / First',
  domesticPremium: 'Domestic Business / First',
  premiumEconomy: 'Premium Economy',
  economy: 'Economy',
  discountEconomy: 'Discount Economy',
};

/** COM-HK-01 — Huakaʻi inter-island bonus on base points and base SP. */
export const HUAKAI_BONUS = 0.5;
/** COM-GL-01 — Global Locals bonus on base SP of international flights. */
export const GLOBAL_LOCALS_SP_BONUS = 0.1;
/** A-HK-AWARD — apply the Huakaʻi bonus to award-flight SP. */
export const HUAKAI_APPLIES_TO_AWARD_SP = true;

/** A segment with every field defaulted; tests and UI override what they need. */
export function newSegment(partial: Partial<FlightSegment> = {}): FlightSegment {
  return {
    id: partial.id ?? Math.random().toString(36).slice(2),
    carrier: 'alaska',
    ticketStock: '027',
    fareType: 'cash',
    cabin: 'economy',
    origin: '',
    destination: '',
    baseFare: 0,
    carrierSurcharges: 0,
    paidSeatsUpgrades: 0,
    taxesAndFees: 0,
    otherFees: 0,
    pointsRedeemed: 0,
    undisclosedPackageFare: false,
    roundTrip: false,
    ...partial,
  };
}

/**
 * FL-P-02 / FL-P-03 / FL-PT-02 — eligible ticket price.
 * Base fare + carrier surcharges, plus paid seats/upgrades only on
 * Alaska/Hawaiian-operated flights on 027 stock. Taxes and fees never count.
 */
export function eligiblePrice(seg: FlightSegment): number {
  const seats =
    seg.ticketStock === '027' && (seg.carrier === 'alaska' || seg.carrier === 'hawaiian')
      ? seg.paidSeatsUpgrades
      : 0;
  return Math.max(0, seg.baseFare) + Math.max(0, seg.carrierSurcharges) + Math.max(0, seats);
}

function emptyResult(seg: FlightSegment, distance: number, rules: string[]): FlightResult {
  return {
    id: seg.id,
    basis: 'ineligible',
    distance,
    basePoints: 0,
    classBonusPoints: 0,
    eliteBonusPoints: 0,
    communityBonusPoints: 0,
    points: 0,
    baseStatusPoints: 0,
    communityBonusStatusPoints: 0,
    statusPoints: 0,
    rules,
  };
}

/** Earnings for one flight segment (doubled when roundTrip). A-ROUND: each component rounded per segment. */
export function calcFlight(seg: FlightSegment, member: Member): FlightResult {
  const distance = segmentDistance(seg);
  const rules: string[] = [];

  // 1 ── Eligibility
  if (seg.fareType === 'saver') return emptyResult(seg, distance, ['FL-X-01']);
  if (seg.fareType === 'basic') return emptyResult(seg, distance, ['FL-X-02']);
  if (seg.carrier === 'korean' && seg.ticketStock === 'other') return emptyResult(seg, distance, ['FL-PT-06']);
  const award = seg.fareType === 'award';
  // FL-A-05 — only Atmos awards (ticketed by Alaska/Hawaiian, 027) earn.
  if (award && seg.ticketStock !== '027') return emptyResult(seg, distance, ['FL-A-05']);

  // 2 ── Earning basis
  let choice = member.earnChoice;
  if (choice === 'price' && seg.undisclosedPackageFare && !award) {
    choice = 'distance';
    rules.push('FL-P-05');
  }
  const otherStock = seg.ticketStock === 'other';

  // 3 ── Base
  let basis: FlightResult['basis'];
  let basePoints = 0;
  let classBonusPoints = 0;
  let baseStatusPoints = 0;

  if (choice === 'distance') {
    basis = 'distance';
    basePoints = baseStatusPoints = distance * DISTANCE_RATE;
    rules.push(award ? 'FL-A-02' : otherStock ? 'FL-PT-03' : 'FL-D-01');
  } else if (choice === 'segment') {
    basis = 'segment';
    basePoints = baseStatusPoints = SEGMENT_RATE;
    rules.push(award ? 'FL-A-04' : otherStock ? 'FL-PT-04' : 'FL-S-01');
  } else if (otherStock) {
    basis = 'partnerChart';
    const row = PARTNER_CHART[seg.cabin];
    basePoints = Math.round(distance * row.base);
    classBonusPoints = Math.round(distance * row.bonus);
    baseStatusPoints = Math.round(distance * row.statusPoints);
    rules.push('FL-PT-05');
  } else if (award) {
    basis = 'price';
    baseStatusPoints = Math.floor(Math.max(0, seg.pointsRedeemed) / AWARD_POINTS_PER_STATUS_POINT);
    rules.push('FL-A-03');
  } else {
    basis = 'price';
    basePoints = baseStatusPoints = Math.round(eligiblePrice(seg) * PRICE_RATE);
    rules.push('FL-P-01');
    if (seg.ticketStock === '001') rules.push('FL-PT-02');
  }
  if (seg.ticketStock === '027' && seg.carrier !== 'alaska' && seg.carrier !== 'hawaiian') rules.push('FL-PT-01');

  if (award) {
    basePoints = 0;
    classBonusPoints = 0;
    rules.push('FL-A-01');
  }

  // FL-PT-07 — STARLUX / Philippine booked elsewhere earn no SP.
  const noStatusPoints = otherStock && (seg.carrier === 'starlux' || seg.carrier === 'philippine');
  if (noStatusPoints) {
    baseStatusPoints = 0;
    rules.push('FL-PT-07');
  }

  // 4 ── Elite bonus: base points only (FL-E-01/02/03, A-BONUS-BASE).
  //      A trip status (FL-E-04) replaces the member's usual tier for this flight.
  const tier = seg.statusOverride ?? member.elite;
  const eliteBonusPoints = Math.round(basePoints * ELITE_BONUS[tier]);
  if (eliteBonusPoints > 0) rules.push('FL-E-01');
  if (seg.statusOverride && seg.statusOverride !== member.elite) rules.push('FL-E-04');

  // 5/6 ── Community bonuses on the base (A-BONUS-BASE)
  let communityBonusPoints = 0;
  let communityBonusStatusPoints = 0;
  if (member.community === 'huakai' && isInterIsland(seg)) {
    communityBonusPoints = Math.round(basePoints * HUAKAI_BONUS);
    if (!award || HUAKAI_APPLIES_TO_AWARD_SP) {
      communityBonusStatusPoints = Math.round(baseStatusPoints * HUAKAI_BONUS);
    }
    if (communityBonusPoints + communityBonusStatusPoints > 0) rules.push('COM-HK-01');
  } else if (member.community === 'globalLocals' && isInternational(seg)) {
    communityBonusStatusPoints = Math.round(baseStatusPoints * GLOBAL_LOCALS_SP_BONUS);
    if (communityBonusStatusPoints > 0) rules.push('COM-GL-01');
  }

  // 7 ── Sum. A round trip doubles distance- and segment-based earnings, but under price paid
  //      the fare / points redeemed entered are the round-trip TOTAL, so they aren't doubled (A-RT-PRICE).
  const k = seg.roundTrip && basis !== 'price' ? 2 : 1;
  if (seg.roundTrip && basis === 'price') rules.push('A-RT-PRICE');
  const points = basePoints + classBonusPoints + eliteBonusPoints + communityBonusPoints;
  const statusPoints = baseStatusPoints + communityBonusStatusPoints;
  return {
    id: seg.id,
    basis,
    distance,
    basePoints: basePoints * k,
    classBonusPoints: classBonusPoints * k,
    eliteBonusPoints: eliteBonusPoints * k,
    communityBonusPoints: communityBonusPoints * k,
    points: points * k,
    baseStatusPoints: baseStatusPoints * k,
    communityBonusStatusPoints: communityBonusStatusPoints * k,
    statusPoints: statusPoints * k,
    rules,
  };
}

/** MEM-02 — default earn choice from the member's join date (ISO yyyy-mm-dd). */
export function defaultEarnChoice(joinDate: string): 'distance' | 'price' {
  return joinDate <= '2026-12-31' ? 'distance' : 'price';
}
