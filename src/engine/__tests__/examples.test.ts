// Worked examples from docs/EARNING_RULES.md — exact expected values.
import { describe, expect, it } from 'vitest';
import {
  CARD_MAP,
  calcCard,
  calcFlight,
  calcNonAir,
  calculateAll,
  challengeReward,
  familiesRebate,
  newCardSpend,
  newNonAirSpend,
} from '../index';
import { member, seg } from './helpers';

const sea_lax = (extra = {}) => seg(954, { origin: 'SEA', destination: 'LAX', baseFare: 200, ...extra });
const qatar = (miles: number, extra = {}) => seg(miles, { carrier: 'partner', ticketStock: 'other', ...extra });

describe('Worked examples', () => {
  it('EX-01: SEA→LAX Main $200, distance → 954 / 954', () => {
    expect(calcFlight(sea_lax(), member())).toMatchObject({ points: 954, statusPoints: 954 });
  });
  it('EX-02: SEA→LAX Main $200, price paid → 1,000 / 1,000', () => {
    expect(calcFlight(sea_lax(), member({ earnChoice: 'price' }))).toMatchObject({ points: 1000, statusPoints: 1000 });
  });
  it('EX-03: SEA→LAX Main $200, segment → 500 / 500', () => {
    expect(calcFlight(sea_lax(), member({ earnChoice: 'segment' }))).toMatchObject({ points: 500, statusPoints: 500 });
  });
  it('EX-04: SEA→LAX Saver, any method → 0 / 0', () => {
    for (const earnChoice of ['distance', 'price', 'segment'] as const) {
      expect(calcFlight(sea_lax({ fareType: 'saver' }), member({ earnChoice }))).toMatchObject({ points: 0, statusPoints: 0 });
    }
  });
  it('EX-05: SEA→LAX, Gold, segment → 750 / 500', () => {
    expect(calcFlight(sea_lax(), member({ earnChoice: 'segment', elite: 'gold' }))).toMatchObject({ points: 750, statusPoints: 500 });
  });
  it('EX-06: SEA→LAX, Titanium, price paid → 2,500 / 1,000', () => {
    expect(calcFlight(sea_lax(), member({ earnChoice: 'price', elite: 'titanium' }))).toMatchObject({ points: 2500, statusPoints: 1000 });
  });
  it('EX-07: SEA→PDX 129 mi First, distance → 129 / 129', () => {
    expect(calcFlight(seg(129, { cabin: 'domesticPremium' }), member())).toMatchObject({ points: 129, statusPoints: 129 });
  });
  it('EX-08: $200 fare + $60 Premium seat + $25 bag + $30 taxes, price paid → 1,300 / 1,300', () => {
    const s = sea_lax({ paidSeatsUpgrades: 60, otherFees: 25, taxesAndFees: 30 });
    expect(calcFlight(s, member({ earnChoice: 'price' }))).toMatchObject({ points: 1300, statusPoints: 1300 });
  });
  it('EX-09: award SEA→LHR 4,800 mi, 60,000 pts → SP 4,800 / 3,000 / 500, points 0', () => {
    const s = seg(4800, { fareType: 'award', pointsRedeemed: 60000 });
    expect(calcFlight(s, member({ earnChoice: 'distance' }))).toMatchObject({ points: 0, statusPoints: 4800 });
    expect(calcFlight(s, member({ earnChoice: 'price' }))).toMatchObject({ points: 0, statusPoints: 3000 });
    expect(calcFlight(s, member({ earnChoice: 'segment' }))).toMatchObject({ points: 0, statusPoints: 500 });
  });
  it('EX-10: HNL→OGG, Huakaʻi, segment → 750 / 750', () => {
    const r = calcFlight(seg(100, { origin: 'HNL', destination: 'OGG' }), member({ earnChoice: 'segment', community: 'huakai' }));
    expect(r).toMatchObject({ points: 750, statusPoints: 750 });
  });
  it('EX-11: HNL→OGG, Huakaʻi + Gold, segment → 1,000 / 750', () => {
    const r = calcFlight(seg(100, { origin: 'HNL', destination: 'OGG' }), member({ earnChoice: 'segment', community: 'huakai', elite: 'gold' }));
    expect(r).toMatchObject({ points: 1000, statusPoints: 750 });
  });
  it('EX-12: SEA→LHR award, Global Locals, distance → 0 / 5,280', () => {
    const r = calcFlight(seg(4800, { origin: 'SEA', destination: 'LHR', fareType: 'award', pointsRedeemed: 60000 }), member({ community: 'globalLocals' }));
    expect(r).toMatchObject({ points: 0, statusPoints: 5280 });
  });
  it('EX-13: Qatar booked direct, Economy 7,000 mi, price paid → 3,500 / 3,500', () => {
    expect(calcFlight(qatar(7000, { cabin: 'economy' }), member({ earnChoice: 'price' }))).toMatchObject({ points: 3500, statusPoints: 3500 });
  });
  it('EX-14: Qatar booked direct, Intl Business, Platinum, price paid → 24,500 / 17,500', () => {
    expect(calcFlight(qatar(7000, { cabin: 'intlPremium' }), member({ earnChoice: 'price', elite: 'platinum' })))
      .toMatchObject({ points: 24500, statusPoints: 17500 });
  });
  it('EX-15: Qatar booked direct, Economy — distance 7,000 / 7,000; segment 500 / 500', () => {
    expect(calcFlight(qatar(7000), member())).toMatchObject({ points: 7000, statusPoints: 7000 });
    expect(calcFlight(qatar(7000), member({ earnChoice: 'segment' }))).toMatchObject({ points: 500, statusPoints: 500 });
  });
  it('EX-16: Korean Air booked on koreanair.com → 0 / 0', () => {
    expect(calcFlight(seg(5000, { carrier: 'korean', ticketStock: 'other' }), member())).toMatchObject({ points: 0, statusPoints: 0 });
  });
  it('EX-17: STARLUX booked direct, 6,500 mi, distance → 6,500 / 0', () => {
    expect(calcFlight(seg(6500, { carrier: 'starlux', ticketStock: 'other' }), member())).toMatchObject({ points: 6500, statusPoints: 0 });
  });
  it('EX-18: challenge, 4 destinations → 1,000 / 1,000', () => {
    expect(challengeReward(4)).toEqual({ points: 1000, statusPoints: 1000 });
  });
  it('EX-19: challenge, 10 destinations → 10,000 / 10,000', () => {
    expect(challengeReward(10)).toEqual({ points: 10000, statusPoints: 10000 });
  });
  it('EX-20: Summit $20K ($5K dining), BofA, anniversary → 33,000 / 20,000', () => {
    const r = calcCard(CARD_MAP.summit, {
      ...newCardSpend('summit'),
      categorySpend: { diningForeign: 5000 },
      otherSpend: 15000,
      boaPreferred: true,
      includeAnniversary: true,
    });
    expect(r).toMatchObject({ points: 33000, statusPoints: 20000 });
  });
  it('EX-21: Business card $120K other → 120,000 / 50,000', () => {
    expect(calcCard(CARD_MAP.business, { ...newCardSpend('business'), otherSpend: 120_000 }))
      .toMatchObject({ points: 120000, statusPoints: 50000 });
  });
  it('EX-22: Hawaiian World Elite Business $60K → 80,000 / 20,000', () => {
    const id = 'hawaiian-wemc-business';
    expect(calcCard(CARD_MAP[id], { ...newCardSpend(id), otherSpend: 60_000, includeAnniversary: true }))
      .toMatchObject({ points: 80000, statusPoints: 20000 });
  });
  it('EX-23: Lyft $300 airport rides → 900 / 300', () => {
    expect(calcNonAir({ ...newNonAirSpend(), lyftAirportDollars: 300 }, member(), false).byCategory.lyft)
      .toMatchObject({ points: 900, statusPoints: 300 });
  });
  it('EX-24: GCI $1,200 → 1,200 / 400', () => {
    expect(calcNonAir({ ...newNonAirSpend(), gciDollars: 1200 }, member(), false).byCategory.gci)
      .toMatchObject({ points: 1200, statusPoints: 400 });
  });
  it('EX-25: Families on the Go, 2 kids’ awards at 15,000 → 6,000 back', () => {
    expect(familiesRebate(member({ community: 'families' }), 30000)).toBe(6000);
  });
  it('EX-26: 50,000 pts + 18,000 YTD SP + SEA→JFK 2,421 mi → 52,421 / 20,421 → Silver', () => {
    const r = calculateAll({
      member: member(),
      segments: [seg(2421, { origin: 'SEA', destination: 'JFK' })],
      cards: [],
      nonAir: newNonAirSpend(),
      challengeAlreadyVisited: 0,
      kidsAwardPointsRedeemed: 0,
      balances: { currentPoints: 50000, ytdStatusPoints: 18000, rolloverStatusPoints: 0 },
    });
    expect(r.projection.projectedPoints).toBe(52421);
    expect(r.projection.projectedStatusPoints).toBe(20421);
    expect(r.projection.tier.tier).toBe('silver');
  });
});
