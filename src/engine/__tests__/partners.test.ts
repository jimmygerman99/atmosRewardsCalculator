import { describe, expect, it } from 'vitest';
import { AIRLINES, PARTNER_CHART, calcFlight, type PartnerCabin } from '../index';
import { METHODS, member, seg } from './helpers';

const other = (miles: number, extra = {}) => seg(miles, { carrier: 'partner', ticketStock: 'other', ...extra });

describe('E. Partner airlines', () => {
  it.each(METHODS)('FL-PT-01: partner on 027 stock earns by the member choice (%s)', (earnChoice) => {
    const r = calcFlight(seg(5000, { carrier: 'partner', ticketStock: '027', baseFare: 800 }), member({ earnChoice }));
    const expected = { distance: 5000, price: 4000, segment: 500 }[earnChoice];
    expect(r.points).toBe(expected);
    expect(r.statusPoints).toBe(expected);
    expect(r.rules).toContain('FL-PT-01');
  });

  it('FL-PT-02: American on 001 stock — price paid = 5/$ of base fare + surcharges (seat fees excluded)', () => {
    const s = seg(2400, { carrier: 'american', ticketStock: '001', baseFare: 300, carrierSurcharges: 20, paidSeatsUpgrades: 80 });
    const r = calcFlight(s, member({ earnChoice: 'price' }));
    expect(r.points).toBe(1600);
    expect(r.rules).toContain('FL-PT-02');
    expect(calcFlight(s, member({ earnChoice: 'distance' })).points).toBe(2400);
    expect(calcFlight(s, member({ earnChoice: 'segment' })).points).toBe(500);
  });

  it('FL-PT-03: other stock + distance → 1 per mile regardless of cabin', () => {
    for (const cabin of Object.keys(PARTNER_CHART) as PartnerCabin[]) {
      expect(calcFlight(other(6000, { cabin }), member()).points).toBe(6000);
    }
  });

  it('FL-PT-04: other stock + segment → 500 / 500', () => {
    const r = calcFlight(other(6000, { cabin: 'intlPremium' }), member({ earnChoice: 'segment' }));
    expect(r).toMatchObject({ points: 500, statusPoints: 500 });
  });

  it.each([
    ['intlPremium', 10000, 25000, 25000],
    ['domesticPremium', 10000, 15000, 15000],
    ['premiumEconomy', 10000, 10000, 10000],
    ['economy', 10000, 5000, 5000],
    ['discountEconomy', 10000, 2500, 2500],
  ] as [PartnerCabin, number, number, number][])(
    'FL-PT-05: other stock + price paid, %s at %i mi → %i pts / %i SP (never 5/$)',
    (cabin, miles, pts, sp) => {
      const r = calcFlight(other(miles, { cabin, baseFare: 5000 }), member({ earnChoice: 'price' }));
      expect(r.basis).toBe('partnerChart');
      expect(r.points).toBe(pts);
      expect(r.statusPoints).toBe(sp);
    },
  );

  it.each(METHODS)('FL-PT-06: Korean Air booked on a partner site earns 0 / 0 (%s)', (earnChoice) => {
    const r = calcFlight(seg(5000, { carrier: 'korean', ticketStock: 'other' }), member({ earnChoice }));
    expect(r.points + r.statusPoints).toBe(0);
    // Korean Air booked through Alaska (027) earns normally.
    expect(calcFlight(seg(5000, { carrier: 'korean', ticketStock: '027' }), member()).points).toBe(5000);
  });

  it.each(['starlux', 'philippine'] as const)('FL-PT-07: %s booked on a partner site earns points but 0 SP', (carrier) => {
    const r = calcFlight(seg(6500, { carrier, ticketStock: 'other' }), member({ community: 'globalLocals' }));
    expect(r.points).toBe(6500);
    expect(r.statusPoints).toBe(0);
    expect(calcFlight(seg(6500, { carrier, ticketStock: '027' }), member()).statusPoints).toBe(6500);
  });

  it('FL-PT-08: partner list matches alaskaair.com (14 oneworld, 9 global, 10 regional)', () => {
    const count = (g: string) => AIRLINES.filter((a) => a.group === g).length;
    expect(count('oneworld')).toBe(14);
    expect(count('global')).toBe(9);
    expect(count('regional')).toBe(10);
    expect(AIRLINES.find((a) => a.name === 'Korean Air')?.carrier).toBe('korean');
    expect(AIRLINES.find((a) => a.name === 'American Airlines')?.carrier).toBe('american');
  });
});
