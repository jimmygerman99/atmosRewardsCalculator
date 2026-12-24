import { describe, expect, it } from 'vitest';
import { calcFlight, eligiblePrice, prorateByDistance, segmentDistance } from '../index';
import { METHODS, member, seg } from './helpers';

describe('B. Alaska / Hawaiian cash tickets', () => {
  it('FL-D-01: distance earns 1 point and 1 SP per mile', () => {
    const r = calcFlight(seg(954), member({ earnChoice: 'distance' }));
    expect(r).toMatchObject({ basis: 'distance', points: 954, statusPoints: 954 });
    expect(r.rules).toContain('FL-D-01');
  });

  it('FL-D-02: distance has no class-of-service bonus and no 500 minimum', () => {
    // A 129-mile First Class hop used to earn 500 × 200%. Now: 129 / 129.
    const r = calcFlight(seg(129, { cabin: 'intlPremium' }), member());
    expect(r.points).toBe(129);
    expect(r.statusPoints).toBe(129);
    expect(r.classBonusPoints).toBe(0);
  });

  it('FL-D-03: distance is great-circle miles between airports (within 0.5% of Alaska published mileage)', () => {
    // Alaska computes from airport lat/long; our haversine lands within a mile or two.
    const published: [string, string, number][] = [
      ['SEA', 'LAX', 954],
      ['SEA', 'JFK', 2421],
      ['HNL', 'OGG', 100],
      ['SEA', 'HNL', 2677],
    ];
    for (const [o, d, miles] of published) {
      expect(Math.abs(segmentDistance({ origin: o, destination: d }) - miles)).toBeLessThanOrEqual(Math.max(2, miles * 0.005));
    }
    expect(segmentDistance({ origin: 'sea', destination: 'lax' })).toBe(segmentDistance({ origin: 'SEA', destination: 'LAX' }));
    expect(segmentDistance({ origin: 'SEA', destination: 'ZZZ' })).toBe(0);
    expect(segmentDistance({ origin: 'SEA', destination: 'LAX', distanceOverride: 1000 })).toBe(1000);
  });

  it('FL-P-01: price paid earns 5 points and 5 SP per eligible $1', () => {
    const r = calcFlight(seg(954, { baseFare: 200 }), member({ earnChoice: 'price' }));
    expect(r).toMatchObject({ basis: 'price', points: 1000, statusPoints: 1000 });
  });

  it('FL-P-02: eligible price = base fare + carrier surcharges + paid seats/upgrades', () => {
    const s = seg(954, { baseFare: 200, carrierSurcharges: 40, paidSeatsUpgrades: 60 });
    expect(eligiblePrice(s)).toBe(300);
    expect(calcFlight(s, member({ earnChoice: 'price' })).points).toBe(1500);
  });

  it('FL-P-03: taxes, government fees, bags and service fees are excluded', () => {
    const s = seg(954, { baseFare: 200, taxesAndFees: 35, otherFees: 70 });
    expect(eligiblePrice(s)).toBe(200);
    expect(calcFlight(s, member({ earnChoice: 'price' })).statusPoints).toBe(1000);
  });

  it('FL-P-04: a multi-segment ticket price is prorated across segments', () => {
    const shares = prorateByDistance(500, [1000, 1500]);
    expect(shares).toEqual([200, 300]);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(500);
    const pts = shares.map((p, i) => calcFlight(seg([1000, 1500][i], { baseFare: p }), member({ earnChoice: 'price' })).points);
    expect(pts).toEqual([1000, 1500]);
  });

  it('FL-P-05: price paid on a package with undisclosed fare earns by distance', () => {
    const r = calcFlight(seg(2500, { baseFare: 0, undisclosedPackageFare: true }), member({ earnChoice: 'price' }));
    expect(r).toMatchObject({ basis: 'distance', points: 2500, statusPoints: 2500 });
    expect(r.rules).toContain('FL-P-05');
  });

  it('FL-P-06: paid seats/upgrades add nothing under distance or segment', () => {
    const s = seg(954, { baseFare: 200, paidSeatsUpgrades: 150 });
    expect(calcFlight(s, member({ earnChoice: 'distance' })).points).toBe(954);
    expect(calcFlight(s, member({ earnChoice: 'segment' })).points).toBe(500);
  });

  it('FL-S-01: segment earns 500 points and 500 SP regardless of distance', () => {
    for (const miles of [80, 954, 2700]) {
      const r = calcFlight(seg(miles), member({ earnChoice: 'segment' }));
      expect(r).toMatchObject({ basis: 'segment', points: 500, statusPoints: 500 });
    }
  });

  it('FL-S-02: one flight number (even with a stop) = 1 segment; a connection = 2; round trip doubles', () => {
    const m = member({ earnChoice: 'segment' });
    const direct = calcFlight(seg(2400, { origin: 'SEA', destination: 'ANC' }), m); // one row = one flight number
    const connection = [seg(300), seg(1400)].map((s) => calcFlight(s, m));
    expect(direct.points).toBe(500);
    expect(connection.reduce((a, r) => a + r.points, 0)).toBe(1000);
    expect(calcFlight(seg(954, { roundTrip: true }), m).statusPoints).toBe(1000);
  });

  it.each(METHODS)('FL-X-01: Saver (X class) earns 0 / 0 under %s', (earnChoice) => {
    const r = calcFlight(seg(954, { fareType: 'saver', baseFare: 99 }), member({ earnChoice, elite: 'titanium' }));
    expect(r).toMatchObject({ basis: 'ineligible', points: 0, statusPoints: 0 });
    expect(r.rules).toEqual(['FL-X-01']);
  });

  it.each(METHODS)('FL-X-02: partner Basic Economy earns 0 / 0 under %s', (earnChoice) => {
    const r = calcFlight(seg(3000, { carrier: 'partner', ticketStock: 'other', fareType: 'basic' }), member({ earnChoice }));
    expect(r.points + r.statusPoints).toBe(0);
    expect(r.rules).toEqual(['FL-X-02']);
  });

  it('FL-X-03: an upgraded (certificate) Alaska flight earns on the purchased fare, not the cabin', () => {
    const m = member({ earnChoice: 'price' });
    const purchased = calcFlight(seg(954, { baseFare: 200, cabin: 'economy' }), m);
    const upgraded = calcFlight(seg(954, { baseFare: 200, cabin: 'domesticPremium' }), m);
    expect(upgraded.points).toBe(purchased.points);
  });

  it.each(METHODS)('FL-X-03: on an Alaska/Hawaiian ticket the cabin never changes earnings (%s) — only the fare does', (earnChoice) => {
    const m = member({ earnChoice, elite: 'gold' });
    const cabins = ['economy', 'premiumEconomy', 'domesticPremium', 'intlPremium'] as const;
    const results = cabins.map((cabin) => calcFlight(seg(2400, { baseFare: 300, cabin }), m).points);
    expect(new Set(results).size).toBe(1);
  });

  it('FL-X-04: travel-agency tickets use ticket stock — 027/001 earn 5/$, other stock uses the partner chart', () => {
    const m = member({ earnChoice: 'price' });
    expect(calcFlight(seg(1000, { ticketStock: '027', baseFare: 100 }), m).points).toBe(500);
    expect(calcFlight(seg(1000, { carrier: 'american', ticketStock: '001', baseFare: 100 }), m).points).toBe(500);
    expect(calcFlight(seg(1000, { carrier: 'partner', ticketStock: 'other', baseFare: 100, cabin: 'economy' }), m).points).toBe(500 /* 50% of 1000 */);
  });
});
