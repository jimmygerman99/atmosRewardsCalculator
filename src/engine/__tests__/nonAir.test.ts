import { describe, expect, it } from 'vitest';
import { calcNonAir, carRentalPointsPerRental, newNonAirSpend, type NonAirSpend } from '../index';
import { member } from './helpers';

const run = (partial: Partial<NonAirSpend>, m = member(), card = false) =>
  calcNonAir({ ...newNonAirSpend(), ...partial }, m, card).byCategory;

describe('H. Non-air partners', () => {
  it('NA-SP-01: 1 SP per $1 — Lyft, Alaska/Hawaiian Vacations stays, car rentals via Alaska, cruises', () => {
    const c = run({ lyftStandardDollars: 100, hotelViaAlaskaDollars: 200, carRentalViaAlaskaDollars: 300, cruiseDollars: 400 });
    expect([c.lyft.statusPoints, c.hotels.statusPoints, c.carRentals.statusPoints, c.cruises.statusPoints]).toEqual([100, 200, 300, 400]);
  });

  it('NA-SP-02: 1 SP per 3 base points — shopping, dining, GCI, flowers (bonuses excluded)', () => {
    const c = run({ shoppingDollars: 100, shoppingPointsPerDollar: 3, gciDollars: 300, flowersDollars: 12, diningDollars: 100, diningTier: 'select', diningSignupBonus: true });
    expect(c.shopping).toMatchObject({ points: 300, statusPoints: 100 });
    expect(c.gci.statusPoints).toBe(100);
    expect(c.flowers).toMatchObject({ points: 300, statusPoints: 100 });
    expect(c.dining).toMatchObject({ points: 800, statusPoints: 100 }); // 300 base + 500 sign-up bonus
  });

  it('NA-SP-03: 0 SP — Avis/Budget booked direct, other hotel partners, transfers (non-Global Locals)', () => {
    const c = run({ carRentalsDirect: 2, otherHotelPoints: 5000, transferredPoints: 25000 });
    expect(c.carRentals).toMatchObject({ points: 1000, statusPoints: 0 });
    expect(c.hotels).toMatchObject({ points: 5000, statusPoints: 0 });
    expect(c.transfers).toMatchObject({ points: 25000, statusPoints: 0 });
  });

  it('NA-SAF-01: SAF earns 1 SP per $1 and no points', () => {
    expect(run({ safDollars: 250 }).saf).toMatchObject({ points: 0, statusPoints: 250 });
  });

  it('NA-HOT-01: hotels/VRBO booked via Alaska — 1 pt + 1 SP per $1', () => {
    expect(run({ hotelViaAlaskaDollars: 1200 }).hotels).toMatchObject({ points: 1200, statusPoints: 1200 });
  });

  it('NA-HOT-02: Aspen Hotels — 5/$ plus elite bonus (Titanium = 12.5/$), 1 SP/$', () => {
    expect(run({ aspenDollars: 100 }).hotels).toMatchObject({ points: 500, statusPoints: 100 });
    expect(run({ aspenDollars: 100 }, member({ elite: 'titanium' })).hotels.points).toBe(1250);
  });

  it('NA-HOT-03: other hotel partners earn their own points and 0 SP', () => {
    expect(run({ otherHotelPoints: 7500 }).hotels).toMatchObject({ points: 7500, statusPoints: 0 });
  });

  it('NA-CRU-01: Alaska Hawaiian Cruises — 1 pt + 1 SP per $1', () => {
    expect(run({ cruiseDollars: 3000 }).cruises).toMatchObject({ points: 3000, statusPoints: 3000 });
  });

  it('NA-LYFT-01: Lyft 2/$ everyday, 3/$ airport & elevated, 1 SP/$', () => {
    expect(run({ lyftStandardDollars: 100, lyftAirportDollars: 100 }).lyft).toMatchObject({ points: 500, statusPoints: 200 });
  });

  it('NA-CAR-01: Avis/Budget — highest of member 500 / cardholder 750 / Silver-Gold 1,000 / Plat-Ti 1,250', () => {
    expect(carRentalPointsPerRental('none', false)).toBe(500);
    expect(carRentalPointsPerRental('none', true)).toBe(750);
    expect(carRentalPointsPerRental('silver', true)).toBe(1000);
    expect(carRentalPointsPerRental('gold', false)).toBe(1000);
    expect(carRentalPointsPerRental('platinum', false)).toBe(1250);
    expect(carRentalPointsPerRental('titanium', true)).toBe(1250);
    expect(run({ carRentalsViaAlaska: 2, carRentalViaAlaskaDollars: 400 }, member(), true).carRentals)
      .toMatchObject({ points: 1500, statusPoints: 400 });
  });

  it('NA-DIN-01: Dining 2027 — opted out 1 per $2, opted in 3/$, VIP 5/$, custom; SP on base only', () => {
    expect(run({ diningDollars: 100, diningTier: 'basic' }).dining).toMatchObject({ points: 50, statusPoints: 16 });
    expect(run({ diningDollars: 100, diningTier: 'select' }).dining.points).toBe(300);
    expect(run({ diningDollars: 100, diningTier: 'vip' }).dining).toMatchObject({ points: 500, statusPoints: 166 });
    expect(run({ diningDollars: 100, diningTier: 'custom', diningCustomRate: 4 }).dining.points).toBe(400);
  });

  it('NA-SHOP-01: shopping portal rate is user-entered', () => {
    expect(run({ shoppingDollars: 250, shoppingPointsPerDollar: 8 }).shopping).toMatchObject({ points: 2000, statusPoints: 666 });
  });

  it('NA-GCI-01: GCI — 1 pt per $1, 1 SP per 3 pts', () => {
    expect(run({ gciDollars: 1200 }).gci).toMatchObject({ points: 1200, statusPoints: 400 });
  });

  it('NA-FOOD-01: Foodland — 1,000 Maikaʻi → 1,000; 250 → 200; +300 per $100+ transaction; SP on base', () => {
    expect(run({ maikaiRedeemed: 1250 }).foodland).toMatchObject({ points: 1200, statusPoints: 400 });
    expect(run({ maikaiRedeemed: 249 }).foodland.points).toBe(0);
    expect(run({ maikaiRedeemed: 1000, foodlandBigTransactions: 2 }).foodland).toMatchObject({ points: 1600, statusPoints: 333 });
  });

  it('NA-MISC-01: 1-800-Flowers family 25/$ with SP on base points', () => {
    expect(run({ flowersDollars: 60 }).flowers).toMatchObject({ points: 1500, statusPoints: 500 });
  });

  it('NA-XFER-01: transfers add points but no SP (Global Locals excepted)', () => {
    expect(run({ transferredPoints: 10000 }).transfers).toMatchObject({ points: 10000, statusPoints: 0 });
    expect(run({ transferredPoints: 10000 }, member({ community: 'globalLocals' })).transfers.statusPoints).toBe(400);
  });
});
