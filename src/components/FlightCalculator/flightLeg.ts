import { AIRLINE_MAP, PLAN_YEAR, newSegment, type FlightSegment, type PlannedFlightResult } from '../../engine';

/** A flight row in the UI: an engine segment plus the airline picked from the list. */
export type FlightLeg = FlightSegment & { airlineId: string };

export function newLeg(): FlightLeg {
  return { ...newSegment({ id: crypto.randomUUID() }), airlineId: 'alaska-airlines' };
}

/** Turn an imported, already-flown flight into a 2027 planning row. */
export function legFromImported(f: { airlineId: string; origin: string; destination: string; award: boolean; date?: string }): FlightLeg {
  const airline = AIRLINE_MAP[f.airlineId];
  return {
    ...newLeg(),
    airlineId: airline ? airline.id : 'alaska-airlines',
    carrier: airline ? airline.carrier : 'alaska',
    origin: f.origin,
    destination: f.destination,
    fareType: f.award ? 'award' : 'cash',
    // Awards that earned Atmos status points were booked with Atmos points (027). Cash partner
    // tickets could be booked anywhere — 027 is the most common way they credit to Atmos.
    ticketStock: '027',
    // Same month/day in the plan year (Feb 29 → Feb 28).
    date: f.date ? `${PLAN_YEAR}-${f.date.slice(5) === '02-29' ? '02-28' : f.date.slice(5)}` : undefined,
  };
}

/** A row the user hasn't filled in yet (safe to replace). */
export function isBlankLeg(l: FlightLeg): boolean {
  return !l.origin && !l.destination && !l.distanceOverride && !l.baseFare && !l.pointsRedeemed;
}

/** Completed / Upcoming / partly flown badge for a row. */
export function tripStatus(r: Pick<PlannedFlightResult, 'trips' | 'completedTrips' | 'dates'>): 'completed' | 'upcoming' | 'partial' | 'undated' {
  if (r.dates.length === 0 || r.dates.every((d) => d === null)) return 'undated';
  if (r.completedTrips === 0) return 'upcoming';
  return r.completedTrips >= r.trips ? 'completed' : 'partial';
}
