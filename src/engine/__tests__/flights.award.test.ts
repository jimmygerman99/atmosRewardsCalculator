import { describe, expect, it } from 'vitest';
import { calcFlight } from '../index';
import { METHODS, member, seg } from './helpers';

const award = (miles: number, redeemed = 0, extra = {}) => seg(miles, { fareType: 'award', pointsRedeemed: redeemed, ...extra });

describe('C. Award tickets', () => {
  it.each(METHODS)('FL-A-01: awards earn 0 redeemable points under %s', (earnChoice) => {
    const r = calcFlight(award(4800, 60000), member({ earnChoice }));
    expect(r.points).toBe(0);
    expect(r.basePoints).toBe(0);
    expect(r.rules).toContain('FL-A-01');
  });

  it('FL-A-02: award + distance → 1 SP per mile', () => {
    expect(calcFlight(award(4800, 60000), member({ earnChoice: 'distance' })).statusPoints).toBe(4800);
  });

  it('FL-A-03: award + price paid → 1 SP per 20 points redeemed (floored)', () => {
    const m = member({ earnChoice: 'price' });
    expect(calcFlight(award(4800, 60000), m).statusPoints).toBe(3000);
    expect(calcFlight(award(954, 7519), m).statusPoints).toBe(375);
    expect(calcFlight(award(954, 0), m).statusPoints).toBe(0);
  });

  it('FL-A-04: award + segment → 500 SP per segment', () => {
    expect(calcFlight(award(4800, 60000), member({ earnChoice: 'segment' })).statusPoints).toBe(500);
    expect(calcFlight(award(4800, 60000, { roundTrip: true }), member({ earnChoice: 'segment' })).statusPoints).toBe(1000);
  });

  it('FL-A-05: partner awards booked via Alaska (027) earn SP; awards from another program earn nothing', () => {
    const m = member({ earnChoice: 'distance' });
    expect(calcFlight(award(5000, 50000, { carrier: 'partner', ticketStock: '027' }), m).statusPoints).toBe(5000);
    const elsewhere = calcFlight(award(5000, 50000, { carrier: 'american', ticketStock: '001' }), m);
    expect(elsewhere.statusPoints + elsewhere.points).toBe(0);
    expect(elsewhere.rules).toEqual(['FL-A-05']);
  });

  it('FL-A-06: elite bonus on an award is 0 (bonus applies to base points, which are 0)', () => {
    for (const earnChoice of METHODS) {
      const r = calcFlight(award(4800, 60000), member({ earnChoice, elite: 'titanium' }));
      expect(r.eliteBonusPoints).toBe(0);
      expect(r.points).toBe(0);
    }
  });
});
