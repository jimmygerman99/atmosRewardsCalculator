import { describe, expect, it } from 'vitest';
import {
  CHALLENGE_SCHEDULE,
  COMMUNITIES,
  COMMUNITY_MAP,
  calcFlight,
  calculateAll,
  compareCommunities,
  challengeDestinationsVisited,
  challengeReward,
  familiesRebate,
  foodlandRedemption,
  globalLocalsTransferStatusPoints,
  isInterIsland,
  isInternational,
  newBalances,
  newNonAirSpend,
  type CalculatorState,
  type CommunityId,
} from '../index';
import { METHODS, member, seg } from './helpers';

const hk = member({ community: 'huakai' });
const gl = member({ community: 'globalLocals' });

function state(partial: Partial<CalculatorState>): CalculatorState {
  return {
    member: member(),
    segments: [],
    cards: [],
    nonAir: newNonAirSpend(),
    challengeAlreadyVisited: 0,
    kidsAwardPointsRedeemed: 0,
    balances: newBalances(),
    ...partial,
  };
}

describe('F. Huakaʻi by Hawaiian', () => {
  it.each(METHODS)('COM-HK-01: +50% points and SP on inter-island flights (%s)', (earnChoice) => {
    const s = seg(100, { origin: 'HNL', destination: 'OGG', baseFare: 80 });
    const base = { distance: 100, price: 400, segment: 500 }[earnChoice];
    const r = calcFlight(s, { ...hk, earnChoice });
    expect(r.points).toBe(base * 1.5);
    expect(r.statusPoints).toBe(base * 1.5);
    expect(r.rules).toContain('COM-HK-01');
  });

  it('COM-HK-01: no bonus off-island or for non-members', () => {
    expect(calcFlight(seg(2600, { origin: 'HNL', destination: 'SEA' }), hk).points).toBe(2600);
    expect(calcFlight(seg(100, { origin: 'HNL', destination: 'OGG' }), member()).points).toBe(100);
  });

  it('COM-HK-02: inter-island = both airports in Hawaiʻi', () => {
    const islands = ['HNL', 'OGG', 'KOA', 'LIH', 'ITO', 'MKK', 'LNY', 'JHM'];
    for (const a of islands) for (const b of islands) {
      if (a !== b) expect(isInterIsland({ origin: a, destination: b })).toBe(true);
    }
    expect(isInterIsland({ origin: 'HNL', destination: 'LAX' })).toBe(false);
    expect(isInterIsland({ origin: 'HNL', destination: 'HNL' })).toBe(false);
    expect(isInterIsland({ origin: '', destination: '', interIslandOverride: true })).toBe(true);
  });

  it('COM-HK-03: Foodland 3× for Huakaʻi, capped at 3,000 bonus points', () => {
    expect(foodlandRedemption(1000, true)).toMatchObject({ basePoints: 1000, bonusPoints: 2000, points: 3000 });
    expect(foodlandRedemption(5000, true)).toMatchObject({ basePoints: 5000, bonusPoints: 3000, points: 8000 });
    expect(foodlandRedemption(1000, false)).toMatchObject({ bonusPoints: 0, points: 1000 });
  });
});

describe('F. Global Locals', () => {
  it('COM-GL-01: +10% SP on flights that start and/or end outside the US, awards included', () => {
    const cash = calcFlight(seg(4800, { origin: 'SEA', destination: 'LHR' }), gl);
    expect(cash.statusPoints).toBe(5280);
    const awardSeg = seg(4800, { origin: 'LHR', destination: 'SEA', fareType: 'award', pointsRedeemed: 60000 });
    expect(calcFlight(awardSeg, gl).statusPoints).toBe(5280);
    const partner = calcFlight(seg(3000, { carrier: 'partner', ticketStock: 'other', origin: 'LHR', destination: 'DOH' }), gl);
    expect(partner.statusPoints).toBe(3300);
    expect(calcFlight(seg(954, { origin: 'SEA', destination: 'LAX' }), gl).statusPoints).toBe(954);
    expect(isInternational({ origin: 'SEA', destination: 'YVR' })).toBe(true);
  });

  it('COM-GL-02: the Global Locals multiplier never adds redeemable points', () => {
    for (const earnChoice of METHODS) {
      const r = calcFlight(seg(4800, { origin: 'SEA', destination: 'LHR', baseFare: 900 }), { ...gl, earnChoice });
      expect(r.communityBonusPoints).toBe(0);
      expect(r.communityBonusStatusPoints).toBeGreaterThan(0);
    }
  });

  it('COM-GL-03: applied per international leg — the domestic leg of the same trip gets nothing (secondary source)', () => {
    const legs = [seg(2400, { origin: 'JFK', destination: 'SEA' }), seg(4800, { origin: 'SEA', destination: 'LHR' })];
    const sps = legs.map((l) => calcFlight(l, gl).communityBonusStatusPoints);
    expect(sps).toEqual([0, 480]);
  });

  it('COM-GL-04: 1 SP per 25 base points transferred in; members only', () => {
    expect(globalLocalsTransferStatusPoints(gl, 25000)).toBe(1000);
    expect(globalLocalsTransferStatusPoints(gl, 24)).toBe(0);
    expect(globalLocalsTransferStatusPoints(member(), 25000)).toBe(0);
  });
});

describe('F. Families on the Go & others', () => {
  it('COM-FOTG-01: 20% of points redeemed for kids’ award seats come back', () => {
    expect(familiesRebate(member({ community: 'families' }), 30000)).toBe(6000);
    expect(familiesRebate(member({ community: 'club49' }), 30000)).toBe(0);
  });

  it.each(['club49', 'culinary', 'active'] as CommunityId[])(
    'COM-NONE-01: %s has no flight earning multiplier',
    (community) => {
      const r = calcFlight(seg(4800, { origin: 'SEA', destination: 'LHR' }), member({ community }));
      expect(r.points).toBe(4800);
      expect(r.statusPoints).toBe(4800);
    },
  );

  it('MEM-04: one Community per member; Club 49 needs Alaska, Huakaʻi needs Hawaiʻi residency', () => {
    expect(COMMUNITIES).toHaveLength(6);
    expect(COMMUNITY_MAP.club49.residency).toBe('AK');
    expect(COMMUNITY_MAP.huakai.residency).toBe('HI');
    expect(COMMUNITIES.filter((c) => c.residency === null).map((c) => c.id).sort()).toEqual(
      ['active', 'culinary', 'families', 'globalLocals'],
    );
  });
});

describe('F. Bonus Points Challenge', () => {
  it('COM-BPC-01: escalating schedule totaling 10,000 points and 10,000 SP', () => {
    expect(CHALLENGE_SCHEDULE).toEqual([100, 200, 300, 400, 500, 750, 1000, 1250, 2500, 3000]);
    expect(challengeReward(10)).toEqual({ points: 10000, statusPoints: 10000 });
    expect(challengeReward(1)).toEqual({ points: 100, statusPoints: 100 });
    expect(challengeReward(6).points).toBe(2250);
    expect(challengeReward(12).points).toBe(10000);
    expect(challengeReward(0).points).toBe(0);
  });

  it('COM-BPC-02: Saver and award flights count toward the challenge', () => {
    const s = state({
      member: member({ community: 'globalLocals' }),
      segments: [
        seg(4800, { origin: 'SEA', destination: 'LHR', fareType: 'saver' }),
        seg(5000, { origin: 'SEA', destination: 'NRT', fareType: 'award', pointsRedeemed: 70000 }),
      ],
    });
    const r = calculateAll(s);
    expect(r.challenge.count).toBe(2);
    expect(r.challenge.points).toBe(300);
    expect(r.challenge.statusPoints).toBe(300);
  });

  it('COM-BPC-03: layovers count, one trip can tick several, each destination counts once', () => {
    const segs = [
      seg(4800, { origin: 'SEA', destination: 'LHR' }),
      seg(3200, { origin: 'LHR', destination: 'DOH' }), // connection through LHR, on to DOH
      seg(3200, { origin: 'DOH', destination: 'LHR' }), // LHR again — no double count
    ];
    expect(challengeDestinationsVisited('globalLocals', segs).sort()).toEqual(['DOH', 'LHR']);
    expect(challengeDestinationsVisited('none', segs)).toEqual([]);
    // round trip counts the return arrival too
    expect(challengeDestinationsVisited('culinary', [seg(2400, { origin: 'JFK', destination: 'LAX', roundTrip: true })]).sort())
      .toEqual(['JFK', 'LAX']);
  });

  it('COM-BPC-07: only flights credited to Atmos count — not Korean Air booked direct or other-program awards', () => {
    const segs = [
      seg(5000, { origin: 'SEA', destination: 'ICN', carrier: 'korean', ticketStock: 'other' }), // can't credit to Atmos
      seg(2400, { origin: 'SEA', destination: 'JFK', carrier: 'american', ticketStock: '001', fareType: 'award' }), // AAdvantage award
      seg(2400, { origin: 'SEA', destination: 'MCO', fareType: 'saver' }), // Saver still counts
    ];
    expect(challengeDestinationsVisited('families', segs)).toEqual(['MCO']);
    // Korean Air booked through Alaska (027) does credit to Atmos
    expect(challengeDestinationsVisited('families', [seg(5000, { origin: 'SEA', destination: 'ICN', carrier: 'korean', ticketStock: '027' })])).toEqual(['ICN']);
  });

  it('COM-BPC-06: each Community has its 10 published destinations', () => {
    for (const c of COMMUNITIES) expect(new Set(c.destinations).size).toBe(10);
    expect(COMMUNITY_MAP.globalLocals.destinations).toEqual(['NRT', 'SYD', 'DOH', 'CMN', 'LHR', 'HKG', 'KUL', 'AMM', 'HEL', 'MAD']);
    expect(COMMUNITY_MAP.huakai.destinations).toContain('HND');
  });
});

describe('Community comparison', () => {
  it('COM-HK-01 / COM-GL-01 / COM-BPC-01: compareCommunities shows what each Community adds to this plan', () => {
    const plan = state({
      segments: [
        seg(100, { origin: 'HNL', destination: 'OGG', roundTrip: true }), // inter-island: Huakaʻi +50%, OGG/HNL on Huakaʻi list
        seg(4800, { origin: 'SEA', destination: 'LHR' }), // international: Global Locals +10% SP; LHR on GL + Culinary lists
      ],
      nonAir: { ...newNonAirSpend(), transferredPoints: 25000 }, // Global Locals: +1,000 SP
      kidsAwardPointsRedeemed: 10000, // Families: +2,000 pts
    });
    const v = Object.fromEntries(compareCommunities(plan).map((c) => [c.id, c]));
    // Huakaʻi: +50 pts & SP each way (100 mi) + challenge OGG(100) + HNL(200)
    expect(v.huakai).toEqual({ id: 'huakai', points: 100 + 300, statusPoints: 100 + 300 });
    // Global Locals: +480 SP flight bonus, +1,000 SP transfers, challenge LHR (100)
    expect(v.globalLocals).toEqual({ id: 'globalLocals', points: 100, statusPoints: 480 + 1000 + 100 });
    expect(v.families).toEqual({ id: 'families', points: 2000, statusPoints: 0 });
    expect(v.culinary).toEqual({ id: 'culinary', points: 100, statusPoints: 100 }); // LHR
    expect(v.club49).toEqual({ id: 'club49', points: 0, statusPoints: 0 });
  });
});
