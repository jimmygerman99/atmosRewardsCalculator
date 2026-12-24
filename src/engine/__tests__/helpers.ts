import { newSegment, type FlightSegment, type Member } from '../index';

export function member(partial: Partial<Member> = {}): Member {
  return { earnChoice: 'distance', elite: 'none', community: 'none', ...partial };
}

/** A segment with a fixed distance so expected values are exact. */
export function seg(miles: number, partial: Partial<FlightSegment> = {}): FlightSegment {
  return newSegment({ id: 'seg', distanceOverride: miles, ...partial });
}

export const METHODS = ['distance', 'price', 'segment'] as const;
