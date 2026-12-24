// Non-air partners — docs/EARNING_RULES.md §H.
import { foodlandRedemption, globalLocalsTransferStatusPoints } from './communities';
import { ELITE_BONUS } from './flights';
import type { Earned, EliteTier, Member } from './types';

export type DiningTier = 'basic' | 'select' | 'vip' | 'custom';

/** NA-DIN-01 — points per $1 by Atmos Dining level. */
export const DINING_RATES: Record<Exclude<DiningTier, 'custom'>, number> = {
  basic: 0.5,  // opted out of email
  select: 3,   // opted in to email
  vip: 5,      // VIP earned in 2026, through June 2027
};
export const DINING_SIGNUP_BONUS = 500;

/** NA-CAR-01 — Avis/Budget points per rental; the highest applicable rate is paid. */
export const CAR_RENTAL_MEMBER = 500;
export const CAR_RENTAL_CARDHOLDER = 750;
export const CAR_RENTAL_BY_TIER: Record<EliteTier, number> = {
  none: 500,
  silver: 1000,
  gold: 1000,
  platinum: 1250,
  titanium: 1250,
};

/** NA-LYFT-01 */
export const LYFT_STANDARD_RATE = 2;
export const LYFT_AIRPORT_RATE = 3;
/** NA-HOT-02 */
export const ASPEN_BASE_RATE = 5;
/** NA-MISC-01 */
export const FLOWERS_RATE = 25;
/** NA-SP-02 — 1 SP per this many base points. */
export const BASE_POINTS_PER_SP = 3;

export interface NonAirSpend {
  shoppingDollars: number;
  shoppingPointsPerDollar: number;
  diningDollars: number;
  diningTier: DiningTier;
  diningCustomRate: number;
  diningSignupBonus: boolean;
  hotelViaAlaskaDollars: number;
  aspenDollars: number;
  /** Points from other hotel partners (Marriott, Choice, …) — 0 SP. */
  otherHotelPoints: number;
  cruiseDollars: number;
  lyftStandardDollars: number;
  lyftAirportDollars: number;
  carRentalsViaAlaska: number;
  carRentalViaAlaskaDollars: number;
  carRentalsDirect: number;
  gciDollars: number;
  safDollars: number;
  flowersDollars: number;
  maikaiRedeemed: number;
  foodlandBigTransactions: number;
  /** Atmos points received from Carrs/Safeway for U™ redemptions (A-CARRS). */
  carrsPoints: number;
  /** Base points transferred in from Bilt/Marriott/etc. */
  transferredPoints: number;
}

export function newNonAirSpend(): NonAirSpend {
  return {
    shoppingDollars: 0,
    shoppingPointsPerDollar: 1,
    diningDollars: 0,
    diningTier: 'select',
    diningCustomRate: 3,
    diningSignupBonus: false,
    hotelViaAlaskaDollars: 0,
    aspenDollars: 0,
    otherHotelPoints: 0,
    cruiseDollars: 0,
    lyftStandardDollars: 0,
    lyftAirportDollars: 0,
    carRentalsViaAlaska: 0,
    carRentalViaAlaskaDollars: 0,
    carRentalsDirect: 0,
    gciDollars: 0,
    safDollars: 0,
    flowersDollars: 0,
    maikaiRedeemed: 0,
    foodlandBigTransactions: 0,
    carrsPoints: 0,
    transferredPoints: 0,
  };
}

export type NonAirCategory =
  | 'shopping'
  | 'dining'
  | 'hotels'
  | 'cruises'
  | 'lyft'
  | 'carRentals'
  | 'gci'
  | 'saf'
  | 'flowers'
  | 'foodland'
  | 'carrs'
  | 'transfers';

export interface NonAirResult {
  byCategory: Record<NonAirCategory, Earned & { rules: string[] }>;
  total: Earned;
}

const pos = (n: number | undefined) => Math.max(0, n ?? 0);
const spFromBase = (base: number) => Math.floor(base / BASE_POINTS_PER_SP);

/** NA-CAR-01 — highest applicable Avis/Budget rate. */
export function carRentalPointsPerRental(elite: EliteTier, hasAtmosCard: boolean): number {
  return Math.max(CAR_RENTAL_MEMBER, hasAtmosCard ? CAR_RENTAL_CARDHOLDER : 0, CAR_RENTAL_BY_TIER[elite]);
}

export function diningRate(spend: Pick<NonAirSpend, 'diningTier' | 'diningCustomRate'>): number {
  return spend.diningTier === 'custom' ? pos(spend.diningCustomRate) : DINING_RATES[spend.diningTier];
}

export function calcNonAir(spend: NonAirSpend, member: Member, hasAtmosCard: boolean): NonAirResult {
  // NA-SHOP-01 / NA-SP-02
  const shopPts = Math.round(pos(spend.shoppingDollars) * pos(spend.shoppingPointsPerDollar));
  const shopping = { points: shopPts, statusPoints: spFromBase(shopPts), rules: ['NA-SHOP-01', 'NA-SP-02'] };

  // NA-DIN-01 — sign-up bonus earns no SP
  const dinBase = Math.round(pos(spend.diningDollars) * diningRate(spend));
  const dining = {
    points: dinBase + (spend.diningSignupBonus ? DINING_SIGNUP_BONUS : 0),
    statusPoints: spFromBase(dinBase),
    rules: ['NA-DIN-01', 'NA-SP-02'],
  };

  // NA-HOT-01/02/03
  const viaAlaska = pos(spend.hotelViaAlaskaDollars);
  const aspen = pos(spend.aspenDollars);
  const aspenPts = Math.round(aspen * ASPEN_BASE_RATE * (1 + ELITE_BONUS[member.elite]));
  const hotels = {
    points: Math.round(viaAlaska) + aspenPts + Math.round(pos(spend.otherHotelPoints)),
    statusPoints: Math.floor(viaAlaska) + Math.floor(aspen),
    rules: ['NA-HOT-01', 'NA-HOT-02', 'NA-HOT-03', 'NA-SP-01'],
  };

  // NA-CRU-01
  const cruise = pos(spend.cruiseDollars);
  const cruises = { points: Math.round(cruise), statusPoints: Math.floor(cruise), rules: ['NA-CRU-01', 'NA-SP-01'] };

  // NA-LYFT-01
  const lyftStd = pos(spend.lyftStandardDollars);
  const lyftAir = pos(spend.lyftAirportDollars);
  const lyft = {
    points: Math.round(lyftStd * LYFT_STANDARD_RATE + lyftAir * LYFT_AIRPORT_RATE),
    statusPoints: Math.floor(lyftStd + lyftAir),
    rules: ['NA-LYFT-01', 'NA-SP-01'],
  };

  // NA-CAR-01 — SP only when booked via Alaska/Hawaiian Car Rentals (NA-SP-01 / NA-SP-03)
  const perRental = carRentalPointsPerRental(member.elite, hasAtmosCard);
  const rentals = Math.floor(pos(spend.carRentalsViaAlaska)) + Math.floor(pos(spend.carRentalsDirect));
  const carRentals = {
    points: rentals * perRental,
    statusPoints: Math.floor(pos(spend.carRentalViaAlaskaDollars)),
    rules: ['NA-CAR-01', 'NA-SP-01', 'NA-SP-03'],
  };

  // NA-GCI-01
  const gciPts = Math.round(pos(spend.gciDollars));
  const gci = { points: gciPts, statusPoints: spFromBase(gciPts), rules: ['NA-GCI-01', 'NA-SP-02'] };

  // NA-SAF-01
  const saf = { points: 0, statusPoints: Math.floor(pos(spend.safDollars)), rules: ['NA-SAF-01'] };

  // NA-MISC-01
  const flowerPts = Math.round(pos(spend.flowersDollars) * FLOWERS_RATE);
  const flowers = { points: flowerPts, statusPoints: spFromBase(flowerPts), rules: ['NA-MISC-01', 'NA-SP-02'] };

  // NA-FOOD-01 / COM-HK-03
  const food = foodlandRedemption(spend.maikaiRedeemed, member.community === 'huakai', spend.foodlandBigTransactions);
  const foodland = { points: food.points, statusPoints: food.statusPoints, rules: ['NA-FOOD-01', 'COM-HK-03'] };

  // A-CARRS — for U™ redemptions: 1 SP per 3 base points
  const carrsPts = Math.round(pos(spend.carrsPoints));
  const carrs = { points: carrsPts, statusPoints: spFromBase(carrsPts), rules: ['A-CARRS', 'NA-SP-02'] };

  // NA-XFER-01 / COM-GL-04 — transfers add points but no SP except Global Locals
  const xfer = Math.round(pos(spend.transferredPoints));
  const transfers = {
    points: xfer,
    statusPoints: globalLocalsTransferStatusPoints(member, xfer),
    rules: ['NA-XFER-01', 'COM-GL-04'],
  };

  const byCategory = { shopping, dining, hotels, cruises, lyft, carRentals, gci, saf, flowers, foodland, carrs, transfers };
  const total = Object.values(byCategory).reduce(
    (acc, c) => ({ points: acc.points + c.points, statusPoints: acc.statusPoints + c.statusPoints }),
    { points: 0, statusPoints: 0 },
  );
  return { byCategory, total };
}
