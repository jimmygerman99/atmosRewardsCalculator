import { describe, expect, it } from 'vitest';
import { ELITE_BONUS, calcFlight, type EliteTier } from '../index';
import { member, seg } from './helpers';

const TIERS: [EliteTier, number][] = [
  ['none', 0],
  ['silver', 0.25],
  ['gold', 0.5],
  ['platinum', 1],
  ['titanium', 1.5],
];

describe('D. Elite bonus', () => {
  it('FL-E-01: Silver +25%, Gold +50%, Platinum +100%, Titanium +150% on base flight points', () => {
    expect(ELITE_BONUS).toEqual(Object.fromEntries(TIERS));
  });

  it.each(TIERS)('FL-E-01: %s applies under distance, price paid and segment', (elite, pct) => {
    const d = calcFlight(seg(1000), member({ elite, earnChoice: 'distance' }));
    const p = calcFlight(seg(1000, { baseFare: 200 }), member({ elite, earnChoice: 'price' }));
    const s = calcFlight(seg(1000), member({ elite, earnChoice: 'segment' }));
    expect(d.points).toBe(1000 + 1000 * pct);
    expect(p.points).toBe(1000 + 1000 * pct);
    expect(s.points).toBe(500 + 500 * pct);
  });

  it.each(TIERS)('FL-E-02: %s bonus is redeemable only — SP unchanged', (elite) => {
    expect(calcFlight(seg(1000), member({ elite })).statusPoints).toBe(1000);
    expect(calcFlight(seg(1000), member({ elite, earnChoice: 'segment' })).statusPoints).toBe(500);
  });

  it('FL-E-03: partner-chart flights get the elite bonus on the Base column only', () => {
    // Intl Business 7,000 mi: base 100% = 7,000, class bonus 150% = 10,500. Gold +50% of 7,000.
    const r = calcFlight(
      seg(7000, { carrier: 'partner', ticketStock: 'other', cabin: 'intlPremium' }),
      member({ earnChoice: 'price', elite: 'gold' }),
    );
    expect(r.basePoints).toBe(7000);
    expect(r.classBonusPoints).toBe(10500);
    expect(r.eliteBonusPoints).toBe(3500);
    expect(r.points).toBe(21000);
    expect(r.statusPoints).toBe(17500);
  });
});
