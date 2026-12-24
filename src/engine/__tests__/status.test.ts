import { describe, expect, it } from 'vitest';
import {
  ELITE_BONUS,
  MILESTONES,
  TIERS,
  calculateAll,
  defaultEarnChoice,
  getCurrentTier,
  getNextMilestone,
  getNextTier,
  newBalances,
  newCardSpend,
  newNonAirSpend,
  project,
  type CalculatorState,
} from '../index';
import { METHODS, member, seg } from './helpers';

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

describe('A. Member settings', () => {
  it('MEM-01: the earn choice applies to Alaska, Hawaiian and partner flights', () => {
    const segs = [
      seg(1000, { carrier: 'alaska' }),
      seg(1000, { carrier: 'hawaiian' }),
      seg(1000, { carrier: 'partner', ticketStock: '027' }),
    ];
    for (const earnChoice of METHODS) {
      const r = calculateAll(state({ member: member({ earnChoice }), segments: segs }));
      expect(new Set(r.flights.map((f) => f.basis))).toEqual(new Set([earnChoice]));
    }
  });

  it('MEM-02: default is distance if joined on/before 12/31/2026, price paid from 1/1/2027', () => {
    expect(defaultEarnChoice('2019-05-01')).toBe('distance');
    expect(defaultEarnChoice('2026-12-31')).toBe('distance');
    expect(defaultEarnChoice('2027-01-01')).toBe('price');
  });

  it('MEM-05: the earn choice does not change card or partner earnings', () => {
    const base = {
      cards: [{ ...newCardSpend('summit'), otherSpend: 10_000 }],
      nonAir: { ...newNonAirSpend(), lyftStandardDollars: 200, gciDollars: 300 },
    };
    const results = METHODS.map((earnChoice) => calculateAll(state({ ...base, member: member({ earnChoice }) })));
    for (const r of results) {
      expect(r.cardTotal).toEqual(results[0].cardTotal);
      expect(r.nonAir.total).toEqual(results[0].nonAir.total);
    }
  });

  it('MEM-06: elite tier is an input that drives the flight bonus', () => {
    expect(Object.keys(ELITE_BONUS)).toEqual(['none', 'silver', 'gold', 'platinum', 'titanium']);
    const none = calculateAll(state({ segments: [seg(1000)] }));
    const plat = calculateAll(state({ segments: [seg(1000)], member: member({ elite: 'platinum' }) }));
    expect(plat.flightTotal.points).toBe(none.flightTotal.points * 2);
  });
});

describe('I. Status tiers & milestones', () => {
  it('ST-01: Silver 20K, Gold 40K, Platinum 80K, Titanium 135K', () => {
    expect(TIERS.map((t) => [t.tier, t.threshold])).toEqual([
      ['none', 0],
      ['silver', 20_000],
      ['gold', 40_000],
      ['platinum', 80_000],
      ['titanium', 135_000],
    ]);
    expect(getCurrentTier(19_999).tier).toBe('none');
    expect(getCurrentTier(20_000).tier).toBe('silver');
    expect(getCurrentTier(134_999).tier).toBe('platinum');
    expect(getCurrentTier(500_000).tier).toBe('titanium');
    expect(getNextTier(135_000)).toBeNull();
  });

  it('ST-03: milestone choice points at 10K, 30K, 55K, 95K, 125K, 150K, 200K, 250K', () => {
    expect(MILESTONES.map((m) => m.points)).toEqual([10_000, 30_000, 55_000, 95_000, 125_000, 150_000, 200_000, 250_000]);
    expect(getNextMilestone(0)?.points).toBe(10_000);
    expect(getNextMilestone(250_000)).toBeNull();
  });

  it('ST-04: 2027 milestone changes — 500 / 2,000 pts, $50 code, up to 2 certs, 125K↔150K swap, no Wi-Fi', () => {
    const at = (p: number) => MILESTONES.find((m) => m.points === p)!.rewards;
    expect(at(10_000)).toContain('500 bonus points');
    expect(at(30_000)).toContain('2,000 bonus points');
    expect(at(30_000)).toContain('$50 off a future Alaska flight');
    expect(at(55_000)).toContain('Up to two upgrade certificates');
    expect(at(150_000)).toContain('Alaska Lounge+ membership');
    expect(at(125_000)).not.toContain('Alaska Lounge+ membership');
    expect(MILESTONES.flatMap((m) => m.rewards).some((r) => /wi-?fi/i.test(r))).toBe(false);
  });
});

describe('J. Balances & projection', () => {
  it('BAL-01: projected points = current balance + everything estimated', () => {
    const r = calculateAll(state({ segments: [seg(2421)], balances: { ...newBalances(), currentPoints: 50_000 } }));
    expect(r.projection.projectedPoints).toBe(52_421);
  });

  it('BAL-02: projected SP = YTD SP + rollover SP + estimated SP', () => {
    const p = project({ points: 0, statusPoints: 1_000 }, { currentPoints: 0, ytdStatusPoints: 5_000, rolloverStatusPoints: 10_000 });
    expect(p.projectedStatusPoints).toBe(16_000);
  });

  it('BAL-03: tier, next tier and next milestone come from projected SP', () => {
    const p = project({ points: 0, statusPoints: 2_421 }, { currentPoints: 0, ytdStatusPoints: 18_000, rolloverStatusPoints: 0 });
    expect(p.tier.tier).toBe('silver');
    expect(p.nextTier?.tier).toBe('gold');
    expect(p.nextMilestone?.points).toBe(30_000);
  });
});
