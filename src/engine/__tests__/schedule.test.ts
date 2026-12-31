import { describe, expect, it } from 'vitest';
import {
  calculateAll,
  newBalances,
  newCardSpend,
  newNonAirSpend,
  occurrenceDates,
  tripCount,
  type CalculatorState,
} from '../index';
import { member, seg } from './helpers';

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

describe('Flight dates, repeat trips and timeline', () => {
  it('A-TRIPS: trips are dated by frequency and clipped to the plan year', () => {
    expect(occurrenceDates({ date: '2027-03-01', repeat: { times: 3, every: 'week' } }, 2027).dates).toEqual(['2027-03-01', '2027-03-08', '2027-03-15']);
    expect(occurrenceDates({ date: '2027-03-01', repeat: { times: 2, every: '2weeks' } }, 2027).dates).toEqual(['2027-03-01', '2027-03-15']);
    // month end clamps (Jan 31 → Feb 28 → Mar 31)
    expect(occurrenceDates({ date: '2027-01-31', repeat: { times: 3, every: 'month' } }, 2027).dates).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
    expect(occurrenceDates({ date: '2027-05-05', repeat: { times: 3, every: 'same' } }, 2027).dates).toEqual(['2027-05-05', '2027-05-05', '2027-05-05']);
    // spread evenly from the date to Dec 31 (364 days / 4)
    expect(occurrenceDates({ date: '2027-01-01', repeat: { times: 4, every: 'spread' } }, 2027).dates).toEqual(['2027-01-01', '2027-04-02', '2027-07-02', '2027-10-01']);
    // past Dec 31 → not counted
    expect(occurrenceDates({ date: '2027-12-20', repeat: { times: 3, every: 'week' } }, 2027)).toEqual({ dates: ['2027-12-20', '2027-12-27'], outside: 1 });
    expect(occurrenceDates({ date: '2026-11-01' }, 2027)).toEqual({ dates: [], outside: 1 });
    // undated → that many undated trips
    expect(occurrenceDates({ repeat: { times: 5 } }, 2027).dates).toEqual([null, null, null, null, null]);
    expect(tripCount({ repeat: { times: 0 } })).toBe(1);
    expect(tripCount({ repeat: { times: 9999 } })).toBe(365);
  });

  it('A-TRIPS: each trip earns the same; price paid is per trip, round trip still not doubled', () => {
    const rt5 = { roundTrip: true, baseFare: 400, repeat: { times: 5 } };
    const price = calculateAll(state({ member: member({ earnChoice: 'price' }), segments: [seg(2000, rt5)] }));
    expect(price.flights[0]).toMatchObject({ trips: 5, perTrip: { points: 2000, statusPoints: 2000 }, points: 10000, statusPoints: 10000 });
    const dist = calculateAll(state({ segments: [seg(2000, rt5)] }));
    expect(dist.flightTotal).toEqual({ points: 20000, statusPoints: 20000 }); // 4,000 per round trip × 5
  });

  it('A-TRIPS: repeat trips visit a challenge destination only once', () => {
    const r = calculateAll(state({ member: member({ community: 'culinary' }), segments: [seg(2400, { origin: 'SEA', destination: 'JFK', repeat: { times: 5 } })] }));
    expect(r.challenge).toMatchObject({ count: 1, points: 100 });
  });

  it('A-COMPLETED: past trips count unless the entered balance already includes them', () => {
    const weekly = seg(1000, { date: '2027-06-01', repeat: { times: 4, every: 'week' } }); // 06-01, 06-08 done; 06-15, 06-22 upcoming
    const asOf = '2027-06-15';
    const none = calculateAll(state({ segments: [weekly], asOf }));
    expect(none.flights[0]).toMatchObject({ trips: 4, completedTrips: 2, counted: { points: 4000, statusPoints: 4000 } });
    expect(none.flightsCompleted).toEqual({ points: 2000, statusPoints: 2000 });
    expect(none.flightsUpcoming).toEqual({ points: 2000, statusPoints: 2000 });

    const withYtd = calculateAll(state({ segments: [weekly], asOf, balances: { ...newBalances(), ytdStatusPoints: 5000 } }));
    expect(withYtd.flights[0]).toMatchObject({ counted: { points: 4000, statusPoints: 2000 }, alreadyInBalance: { points: 0, statusPoints: 2000 } });
    expect(withYtd.projection.projectedStatusPoints).toBe(5000 + 2000);

    const withBalance = calculateAll(state({ segments: [weekly], asOf, balances: { ...newBalances(), currentPoints: 50000 } }));
    expect(withBalance.flights[0].counted).toEqual({ points: 2000, statusPoints: 4000 });
    expect(withBalance.projection.projectedPoints).toBe(52000);
  });

  it('A-TIMELINE: dated trips land in their month, undated earnings spread evenly; December = projection', () => {
    const r = calculateAll(
      state({
        segments: [seg(10000, { date: '2027-03-10' }), seg(15000, { date: '2027-09-01' })],
        cards: [{ ...newCardSpend('summit'), otherSpend: 36000, includeAnniversary: false }], // 18,000 SP → 1,500 / month
      }),
    );
    const sp = r.timeline.months.map((m) => m.statusPoints);
    expect(sp[1]).toBe(3000); // Feb
    expect(sp[2]).toBe(4500 + 10000); // Mar
    expect(sp[11]).toBe(43000);
    expect(sp[11]).toBe(r.projection.projectedStatusPoints);
    expect(r.timeline.reached.map((x) => [x.tier.tier, x.month])).toEqual([
      ['silver', 6], // July: 10,500 + 10,000
      ['gold', 9], // October: 15,000 + 25,000
    ]);
  });

  it('A-TIMELINE: spreading starts from the current month, and undated flights are spread too', () => {
    const r = calculateAll(state({ segments: [seg(1200, { repeat: { times: 5 } })], asOf: '2027-07-15' })); // 6,000 SP undated
    const sp = r.timeline.months.map((m) => m.statusPoints);
    expect(sp[5]).toBe(0); // June: nothing yet
    expect(sp[6]).toBe(1000); // July
    expect(sp[11]).toBe(6000);
  });
});
