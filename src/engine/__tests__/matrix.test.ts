// Exhaustive grid: carrier × ticket stock × fare type × earn choice × tier × community.
// Expected values come from an independent, table-driven restatement of the chart,
// so a regression in calcFlight shows up as a mismatch here.
import { describe, expect, it } from 'vitest';
import {
  calcFlight,
  type Carrier,
  type CommunityId,
  type EarnChoice,
  type EliteTier,
  type FareType,
  type TicketStock,
} from '../index';
import { seg } from './helpers';

const MILES = 2000;
const FARE = 300; // → 1,500 under price paid
const REDEEMED = 25000; // → 1,250 SP under price paid
const ELITE: Record<EliteTier, number> = { none: 0, silver: 0.25, gold: 0.5, platinum: 1, titanium: 1.5 };

const carriers: [Carrier, TicketStock][] = [
  ['alaska', '027'],
  ['hawaiian', '027'],
  ['partner', '027'],
  ['american', '001'],
  ['partner', 'other'],
  ['korean', 'other'],
  ['starlux', 'other'],
];
const fares: FareType[] = ['cash', 'award', 'saver', 'basic'];
const choices: EarnChoice[] = ['distance', 'price', 'segment'];
const tiers: EliteTier[] = ['none', 'silver', 'gold', 'platinum', 'titanium'];
const communities: CommunityId[] = ['none', 'huakai', 'globalLocals', 'club49'];
// Route flags: inter-island, international, or domestic mainland.
const routes = [
  { name: 'inter-island', interIslandOverride: true, internationalOverride: false },
  { name: 'international', interIslandOverride: false, internationalOverride: true },
  { name: 'domestic', interIslandOverride: false, internationalOverride: false },
];

function expected(carrier: Carrier, stock: TicketStock, fare: FareType, choice: EarnChoice, tier: EliteTier, community: CommunityId, route: (typeof routes)[number]) {
  if (fare === 'saver' || fare === 'basic') return { points: 0, statusPoints: 0 };
  if (carrier === 'korean' && stock === 'other') return { points: 0, statusPoints: 0 };
  if (fare === 'award' && stock !== '027') return { points: 0, statusPoints: 0 };
  const award = fare === 'award';
  let base = 0;
  let classBonus = 0;
  let sp = 0;
  if (choice === 'distance') base = sp = MILES;
  else if (choice === 'segment') base = sp = 500;
  else if (stock === 'other') { base = MILES * 0.5; sp = MILES * 0.5; } // economy row
  else if (award) sp = REDEEMED / 20;
  else base = sp = FARE * 5;
  if (award) { base = 0; classBonus = 0; }
  if (stock === 'other' && carrier === 'starlux') sp = 0;
  let cPts = 0;
  let cSp = 0;
  if (community === 'huakai' && route.interIslandOverride) { cPts = base * 0.5; cSp = sp * 0.5; }
  if (community === 'globalLocals' && route.internationalOverride) cSp = Math.round(sp * 0.1);
  return { points: base + classBonus + Math.round(base * ELITE[tier]) + Math.round(cPts), statusPoints: sp + Math.round(cSp) };
}

const cases: [string, Carrier, TicketStock, FareType, EarnChoice, EliteTier, CommunityId, (typeof routes)[number]][] = [];
for (const [carrier, stock] of carriers)
  for (const fare of fares)
    for (const choice of choices)
      for (const tier of tiers)
        for (const community of communities)
          for (const route of routes)
            cases.push([`${carrier}/${stock} ${fare} ${choice} ${tier} ${community} ${route.name}`, carrier, stock, fare, choice, tier, community, route]);

describe(`Flight matrix (${cases.length} combinations)`, () => {
  it.each(cases)('%s', (_name, carrier, ticketStock, fareType, earnChoice, elite, community, route) => {
    const s = seg(MILES, {
      carrier,
      ticketStock,
      fareType,
      baseFare: FARE,
      pointsRedeemed: REDEEMED,
      interIslandOverride: route.interIslandOverride,
      internationalOverride: route.internationalOverride,
    });
    const r = calcFlight(s, { earnChoice, elite, community });
    expect({ points: r.points, statusPoints: r.statusPoints }).toEqual(
      expected(carrier, ticketStock, fareType, earnChoice, elite, community, route),
    );
    // Invariants that must hold everywhere
    expect(r.statusPoints).toBe(r.baseStatusPoints + r.communityBonusStatusPoints);
    expect(r.points).toBe(r.basePoints + r.classBonusPoints + r.eliteBonusPoints + r.communityBonusPoints);
    if (fareType === 'award') expect(r.points).toBe(0);
  });
});
