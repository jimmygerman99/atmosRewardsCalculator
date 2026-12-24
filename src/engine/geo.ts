import { AIRPORT_MAP } from '../data/airports';
import { haversineDistance } from '../utils/haversine';
import type { FlightSegment } from './types';

/**
 * A-INTL-TERR — US territories count as "the United States" for the
 * Global Locals international test (COM-GL-01).
 */
export const US_COUNTRY_CODES = new Set(['US', 'PR', 'GU', 'VI', 'AS', 'MP', 'UM']);

/** COM-HK-02 — inter-island = both airports in the State of Hawaiʻi. */
export const HAWAII_REGION = 'US-HI';

/** FL-D-03 — great-circle miles between airports, unless overridden. */
export function segmentDistance(seg: Pick<FlightSegment, 'origin' | 'destination' | 'distanceOverride'>): number {
  if (seg.distanceOverride !== undefined && seg.distanceOverride >= 0) return Math.round(seg.distanceOverride);
  if (!seg.origin || !seg.destination) return 0;
  return haversineDistance(seg.origin, seg.destination);
}

function airport(code: string) {
  return code ? AIRPORT_MAP[code.toUpperCase()] : undefined;
}

/** COM-GL-01 — flight starts and/or ends outside the United States. */
export function isInternational(
  seg: Pick<FlightSegment, 'origin' | 'destination' | 'internationalOverride'>,
): boolean {
  if (seg.internationalOverride !== undefined) return seg.internationalOverride;
  const a = airport(seg.origin);
  const b = airport(seg.destination);
  if (!a || !b) return false;
  return !US_COUNTRY_CODES.has(a.country) || !US_COUNTRY_CODES.has(b.country);
}

/** COM-HK-01/02 — flight between the Hawaiian Islands. */
export function isInterIsland(
  seg: Pick<FlightSegment, 'origin' | 'destination' | 'interIslandOverride'>,
): boolean {
  if (seg.interIslandOverride !== undefined) return seg.interIslandOverride;
  const a = airport(seg.origin);
  const b = airport(seg.destination);
  if (!a || !b) return false;
  return a.region === HAWAII_REGION && b.region === HAWAII_REGION && a.iata !== b.iata;
}

/**
 * FL-P-04 / A-PRORATE — split one ticket's eligible price across its
 * segments in proportion to distance. Shares are rounded to cents and the
 * last segment absorbs rounding so the shares always sum to the total.
 */
export function prorateByDistance(totalPrice: number, distances: number[]): number[] {
  if (distances.length === 0) return [];
  const sum = distances.reduce((s, d) => s + d, 0);
  if (sum <= 0) {
    const even = Math.round((totalPrice / distances.length) * 100) / 100;
    return distances.map((_, i) =>
      i === distances.length - 1 ? Math.round((totalPrice - even * (distances.length - 1)) * 100) / 100 : even,
    );
  }
  const shares = distances.map((d) => Math.round(((totalPrice * d) / sum) * 100) / 100);
  const drift = Math.round((totalPrice - shares.reduce((s, v) => s + v, 0)) * 100) / 100;
  shares[shares.length - 1] = Math.round((shares[shares.length - 1] + drift) * 100) / 100;
  return shares;
}
