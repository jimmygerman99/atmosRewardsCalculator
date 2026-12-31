// ⚪ Modeling assumptions (docs/EARNING_RULES.md §K). If Alaska publishes a rule
// that contradicts one of these, update the constant and this test together.
import { describe, expect, it } from 'vitest';
import {
  CARD_MAP,
  HUAKAI_APPLIES_TO_AWARD_SP,
  calcCard,
  calcFlight,
  calcNonAir,
  calculateAll,
  isInternational,
  newBalances,
  newCardSpend,
  newNonAirSpend,
  prorateByDistance,
} from '../index';
import { member, seg } from './helpers';

describe('K. Assumptions', () => {
  it('A-BONUS-BASE: elite and community bonuses are each computed on the base, never compounded', () => {
    // Segment, Titanium + Huakaʻi inter-island: 500 base + 750 elite + 250 Huakaʻi (not 500 × 2.5 × 1.5)
    const r = calcFlight(seg(100, { origin: 'HNL', destination: 'OGG' }), member({ earnChoice: 'segment', elite: 'titanium', community: 'huakai' }));
    expect(r).toMatchObject({ basePoints: 500, eliteBonusPoints: 750, communityBonusPoints: 250, points: 1500, statusPoints: 750 });
  });

  it('A-HK-AWARD: Huakaʻi +50% applies to SP on inter-island award flights', () => {
    expect(HUAKAI_APPLIES_TO_AWARD_SP).toBe(true);
    const r = calcFlight(seg(100, { origin: 'HNL', destination: 'LIH', fareType: 'award', pointsRedeemed: 7500 }), member({ earnChoice: 'segment', community: 'huakai' }));
    expect(r).toMatchObject({ points: 0, statusPoints: 750 });
  });

  it('A-ROUND: bonuses round per segment; award price-paid SP floors', () => {
    // 333 mi, Silver: 333 × 0.25 = 83.25 → 83
    expect(calcFlight(seg(333), member({ elite: 'silver' })).eliteBonusPoints).toBe(83);
    // $19.99 × 5 = 99.95 → 100
    expect(calcFlight(seg(100, { baseFare: 19.99 }), member({ earnChoice: 'price' })).points).toBe(100);
    // 39 pts redeemed → floor(1.95) = 1 SP
    expect(calcFlight(seg(100, { fareType: 'award', pointsRedeemed: 39 }), member({ earnChoice: 'price' })).statusPoints).toBe(1);
  });

  it('A-CARRS: Carrs/Safeway for U™ redemptions earn 1 SP per 3 base points', () => {
    const r = calcNonAir({ ...newNonAirSpend(), carrsPoints: 900 }, member(), false).byCategory.carrs;
    expect(r).toMatchObject({ points: 900, statusPoints: 300 });
  });

  it('A-PRORATE: multi-segment prices prorate by distance, summing exactly to the ticket', () => {
    const shares = prorateByDistance(333.33, [100, 200, 300]);
    expect(shares.reduce((a, b) => a + b, 0)).toBeCloseTo(333.33, 2);
    expect(prorateByDistance(90, [0, 0, 0])).toEqual([30, 30, 30]);
  });

  it('A-INTL-TERR: US territories are not “outside the US” for Global Locals', () => {
    expect(isInternational({ origin: 'SEA', destination: 'GUM' })).toBe(false);
    expect(isInternational({ origin: 'LAX', destination: 'SJU' })).toBe(false);
    expect(isInternational({ origin: 'SEA', destination: 'NRT' })).toBe(true);
  });

  it('A-BOH-CAP: Bankoh 1,000 pts/month cap applied as 12,000 pts/year', () => {
    const card = CARD_MAP['bankoh-debit'];
    expect(calcCard(card, { ...newCardSpend(card.id), otherSpend: 50_000 }).points).toBe(12_000);
  });

  it('A-BOA-RENT: the BofA 10% also applies to Bilt rent points', () => {
    const r = calcCard(CARD_MAP.ascent, { ...newCardSpend('ascent'), biltRent: 10_000, boaPreferred: true });
    expect(r).toMatchObject({ basePoints: 30_000, boaBonusPoints: 3_000 });
  });

  it('A-BPC-BASIC: partner Basic Economy credited to Atmos still counts toward the challenge', () => {
    const r = calculateAll({
      member: member({ community: 'globalLocals' }),
      segments: [seg(4800, { origin: 'SEA', destination: 'LHR', carrier: 'partner', ticketStock: 'other', fareType: 'basic' })],
      cards: [],
      nonAir: newNonAirSpend(),
      challengeAlreadyVisited: 0,
      kidsAwardPointsRedeemed: 0,
      balances: newBalances(),
    });
    expect(r.flightTotal).toEqual({ points: 0, statusPoints: 0 });
    expect(r.challenge.count).toBe(1);
  });

  it('A-CHALLENGE-PLANNED: tapped (planned) destinations earn their reward, after already-credited ones', () => {
    const base = {
      member: member({ community: 'globalLocals' as const }),
      segments: [seg(4800, { origin: 'SEA', destination: 'LHR' })], // 1 by flight
      cards: [],
      nonAir: newNonAirSpend(),
      kidsAwardPointsRedeemed: 0,
      balances: newBalances(),
    };
    // 1 flight + 2 planned → 3 destinations → 100 + 200 + 300
    expect(calculateAll({ ...base, challengeAlreadyVisited: 0, challengePlanned: 2 }).challenge).toMatchObject({ count: 3, points: 600, statusPoints: 600 });
    // 2 already credited + 1 flight + 1 planned → positions 3 and 4 are new → 300 + 400
    expect(calculateAll({ ...base, challengeAlreadyVisited: 2, challengePlanned: 1 }).challenge).toMatchObject({ count: 4, points: 700 });
    // never more than 10
    expect(calculateAll({ ...base, challengeAlreadyVisited: 0, challengePlanned: 20 }).challenge).toMatchObject({ count: 10, points: 10000 });
  });

  it('A-RT-PRICE: round trip under price paid uses the entered total once; other bases still double', () => {
    const rt = { roundTrip: true, baseFare: 400 };
    // $400 round-trip fare → 2,000 points / SP (not 4,000)
    expect(calcFlight(seg(954, rt), member({ earnChoice: 'price' }))).toMatchObject({ points: 2000, statusPoints: 2000 });
    // Gold: +50% of the 2,000 base, still not doubled
    expect(calcFlight(seg(954, rt), member({ earnChoice: 'price', elite: 'gold' })).points).toBe(3000);
    // Award, 50,000 pts for the round trip → 2,500 SP (not 5,000)
    expect(calcFlight(seg(954, { roundTrip: true, fareType: 'award', pointsRedeemed: 50000 }), member({ earnChoice: 'price' })).statusPoints).toBe(2500);
    // Distance and segment still double: you fly it twice
    expect(calcFlight(seg(954, rt), member({ earnChoice: 'distance' })).points).toBe(1908);
    expect(calcFlight(seg(954, rt), member({ earnChoice: 'segment' })).points).toBe(1000);
    // Partner % chart (booked elsewhere) is distance-based, so it doubles too
    expect(calcFlight(seg(1000, { ...rt, carrier: 'partner', ticketStock: 'other', cabin: 'economy' }), member({ earnChoice: 'price' })).points).toBe(1000);
  });

  it('A-CHALLENGE-PRIOR: already-visited destinations set the position; only new ones count as earnings', () => {
    const r = calculateAll({
      member: member({ community: 'culinary' }),
      segments: [seg(2400, { origin: 'SEA', destination: 'JFK' })],
      cards: [],
      nonAir: newNonAirSpend(),
      challengeAlreadyVisited: 5, // 100+200+300+400+500 already paid
      kidsAwardPointsRedeemed: 0,
      balances: newBalances(),
    });
    expect(r.challenge.count).toBe(6);
    expect(r.challenge.points).toBe(750);
  });
});
