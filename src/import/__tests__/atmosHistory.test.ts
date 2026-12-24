// Synthetic fixture in the exact shape of a real Atmos "Points Activity" export —
// including its quirks (unquoted commas, raw line breaks inside activity text).
// All names and confirmation codes below are made up.
import { describe, expect, it } from 'vitest';
import { calculateAll, newBalances, newNonAirSpend } from '../../engine';
import { legFromImported } from '../../components/FlightCalculator/flightLeg';
import { ImportError, importPlan, parseAtmosHistory } from '../atmosHistory';

const FAKE_NAMES = ['Taylor Example', 'Jordan Sample', 'ALEX PLACEHOLDER'];
const FAKE_PNRS = ['QWERTY', 'ZXCVBN', 'ASDFGH', 'POIUYT'];

const CSV = [
  'Date,Activity,Status,Points,Bonus Points,Total Points,Status Points',
  '01/05/2027,BANK OF AMERICA  SUMMIT CARD ACTIVITY,Credited,1200,0,1200,0',
  '01/05/2027,BANK OF AMERICA  SUMMIT CARD ALASKA PURCHASE BONUS,Credited,400,0,400,0',
  '01/31/2027,BANK OF AMERICA  SUMMIT CARD 2027 STATUS POINTS,Credited,0,0,0,800',
  '02/02/2027,POINTS.COM  LYFT EVERYDAY RIDE,Credited,20,0,20,10',
  '02/03/2027,POINTS.COM  LYFT AIRPORT OR ELEVATED RIDE (EXTRA COMFORT, BLACK, BLACK SUV),Credited,84,0,84,28',
  '02/10/2027,ATMOS REWARDS DINING  ATMOS REWARDS DINING,Credited,90,0,90,30',
  '02/12/2027,POINTS.COM  BILT TRANSFER,Credited,10000,0,10000,0',
  `02/15/2027,American Airlines  AA SEA-JFK QWERTY  ${FAKE_NAMES[0]},Redeemed,-15000,0,-15000,0`,
  `02/15/2027,American Airlines  AA SEA-JFK ZXCVBN  ${FAKE_NAMES[1]},Redeemed,-15000,0,-15000,0`,
  `02/16/2027,American Airlines  Rollback: AA SEA-JFK ZXCVBN  ${FAKE_NAMES[1]},Redeposited,15000,0,15000,0`,
  '03/01/2027,American Airlines  SEA-JFK AA1234 T',
  'AWARD TRAVEL - STATUS POINTS ONLY,Credited,0,0,0,750',
  '03/09/2027,Alaska Airlines  SEA-LAX AS1180 K,Credited,1000,500,1500,1000',
  `03/20/2027,Aer Lingus  EI SNN-JFK ASDFGH  ${FAKE_NAMES[2]},Redeemed,-30000,0,-30000,0`,
  '12/20/2026,BARCLAYS  WORLD ELITE CARD ACTIVITY,Credited,45,0,45,0',
  '12/31/2026,BARCLAYS  WORLD ELITE CARD 2026 STATUS POINTS,Credited,0,0,0,141',
  `12/10/2026,Hawaiian Airlines  HA HNL-OGG POIUYT  ${FAKE_NAMES[0]},Redeemed,-7500,0,-7500,0`,
].join('\r\n');

describe('Atmos Points Activity import', () => {
  const h = parseAtmosHistory(CSV);

  it('parses every record, joining continuation lines and keeping unquoted commas intact', () => {
    expect(h.rows).toBe(16);
    expect(h.skipped).toBe(0);
    expect(h.firstDate).toBe('2026-12-10');
    expect(h.lastDate).toBe('2027-03-20');
    const lyft = h.entries.find((e) => e.label.includes('airport'));
    expect(lyft).toMatchObject({ category: 'lyft', points: 84, statusPoints: 28 });
  });

  it('totals status points and points per calendar year', () => {
    const y27 = h.years.find((y) => y.year === 2027)!;
    const y26 = h.years.find((y) => y.year === 2026)!;
    expect(y27.statusPoints).toBe(800 + 10 + 28 + 30 + 750 + 1000);
    expect(y26.statusPoints).toBe(141);
    expect(y27.pointsRedeemed).toBe(15000 + 15000 - 15000 + 30000); // rollback refunds one award
    expect(y27.pointsEarned).toBe(1200 + 400 + 20 + 84 + 90 + 10000 + 1500);
    expect(y27.statusPointsByCategory).toEqual({ card: 800, lyft: 38, dining: 30, flight: 1750 });
    expect(h.years[0].year).toBe(2027); // newest first
  });

  it('extracts flown flights with route, airline, flight number, fare letter and award flag', () => {
    expect(h.flights).toEqual([
      expect.objectContaining({ airlineId: 'american-airlines', origin: 'SEA', destination: 'JFK', flightNumber: 'AA1234', fareClass: 'T', award: true, statusPoints: 750 }),
      expect.objectContaining({ airlineId: 'alaska-airlines', origin: 'SEA', destination: 'LAX', flightNumber: 'AS1180', fareClass: 'K', award: false, points: 1500 }),
    ]);
  });

  it('detects which co-brand cards the member holds', () => {
    expect(h.cardIds.sort()).toEqual(['hawaiian-wemc', 'summit']);
  });

  it('privacy: no passenger names or confirmation codes survive parsing', () => {
    const out = JSON.stringify(h);
    for (const s of [...FAKE_NAMES, ...FAKE_PNRS]) expect(out).not.toContain(s);
    expect(out.toLowerCase()).not.toContain('taylor');
  });

  it('rejects files that are not a Points Activity export', () => {
    expect(() => parseAtmosHistory('name,email\nx,y')).toThrow(ImportError);
    expect(() => parseAtmosHistory('Date,Activity,Status,Points,Bonus Points,Total Points,Status Points\n')).toThrow(/No activity/);
    expect(() => parseAtmosHistory('x'.repeat(3 * 1024 * 1024))).toThrow(/too large/);
  });
});

describe('Applying an import never double counts', () => {
  const h = parseAtmosHistory(CSV);

  /** Everything the import panel offers for a year, applied together. */
  function applyAll(year: number) {
    const plan = importPlan(h, year, 2027);
    return calculateAll({
      member: { earnChoice: 'distance', elite: plan.eliteTier ?? 'none', community: 'none' },
      segments: plan.flightsToPlan.map(legFromImported),
      cards: [],
      nonAir: newNonAirSpend(),
      challengeAlreadyVisited: 0,
      kidsAwardPointsRedeemed: 0,
      balances: { ...newBalances(), ytdStatusPoints: plan.ytdStatusPoints ?? 0 },
    });
  }

  it('same-year export: status points so far = the file total, and flown flights are NOT re-added', () => {
    const plan = importPlan(h, 2027, 2027);
    expect(plan.kind).toBe('current');
    expect(plan.flightsToPlan).toEqual([]);
    const r = applyAll(2027);
    const fileTotal = h.years.find((y) => y.year === 2027)!.statusPoints;
    expect(r.projection.projectedStatusPoints).toBe(fileTotal); // not fileTotal + flight SP again
    expect(r.flights).toHaveLength(0);
  });

  it('previous-year export: status points are NOT carried into the plan year; they set the elite tier', () => {
    const plan = importPlan(h, 2026, 2027);
    expect(plan.kind).toBe('previous');
    expect(plan.ytdStatusPoints).toBeNull();
    expect(plan.eliteTier).toBe('none'); // 141 SP in 2026 → no status for 2027
    const r = applyAll(2026);
    expect(r.projection.projectedStatusPoints).toBe(r.flightTotal.statusPoints); // only the re-planned flights
  });

  it('previous-year export: flights flown that year become the 2027 plan (once each)', () => {
    const big = parseAtmosHistory(CSV.replaceAll('/2027,', '/2026,'));
    const plan = importPlan(big, 2026, 2027);
    expect(plan.flightsToPlan.map((f) => `${f.origin}-${f.destination}`)).toEqual(['SEA-JFK', 'SEA-LAX']);
    expect(plan.eliteTier).toBe('none'); // 2,759 SP
    const silver = parseAtmosHistory(CSV.replace(',Credited,0,0,0,750', ',Credited,0,0,0,25000').replaceAll('/2027,', '/2026,'));
    expect(importPlan(silver, 2026, 2027).eliteTier).toBe('silver');
  });

  it('only the year right before the plan year sets elite status', () => {
    const old = parseAtmosHistory(CSV.replaceAll('/2027,', '/2025,'));
    expect(importPlan(old, 2025, 2027).eliteTier).toBeNull();
  });
});

describe('Import → Bonus Points Challenge', () => {
  const h = parseAtmosHistory(CSV);

  it('a 2027 import returns the destinations already flown, so the challenge fills in automatically', () => {
    expect(importPlan(h, 2027, 2027).flownDestinations.sort()).toEqual(['JFK', 'LAX']);
    expect(importPlan(h, 2026, 2027).flownDestinations).toEqual([]); // previous year: flights become the plan instead
  });

  it('flown destinations move you up the ladder without re-adding their bonus; taps then earn the next rungs', () => {
    // Culinary Journeys list includes JFK and LAX (both flown) — tapping ORD adds the 3rd destination = 300
    const flown = importPlan(h, 2027, 2027).flownDestinations;
    const r = calculateAll({
      member: { earnChoice: 'distance', elite: 'none', community: 'culinary' },
      segments: [],
      cards: [],
      nonAir: newNonAirSpend(),
      challengeAlreadyVisited: flown.length,
      challengePlanned: 1,
      kidsAwardPointsRedeemed: 0,
      balances: newBalances(),
    });
    expect(r.challenge).toMatchObject({ count: 3, points: 300, statusPoints: 300 });
  });
});
