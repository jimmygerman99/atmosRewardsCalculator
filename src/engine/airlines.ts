// FL-PT-08 — airline partners listed at alaskaair.com/atmosrewards/content/partners/airlines
import type { Carrier } from './types';

export interface Airline {
  id: string;
  name: string;
  group: 'own' | 'oneworld' | 'global' | 'regional';
  /** Engine carrier key — only carriers with special rules get their own. */
  carrier: Carrier;
}

const p = (name: string, group: Airline['group'], carrier: Carrier = 'partner'): Airline => ({
  id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  name,
  group,
  carrier,
});

export const AIRLINES: Airline[] = [
  p('Alaska Airlines', 'own', 'alaska'),
  p('Hawaiian Airlines', 'own', 'hawaiian'),
  // oneworld
  p('American Airlines', 'oneworld', 'american'),
  p('British Airways', 'oneworld'),
  p('Cathay Pacific', 'oneworld'),
  p('Fiji Airways', 'oneworld'),
  p('Finnair', 'oneworld'),
  p('Iberia', 'oneworld'),
  p('Japan Airlines', 'oneworld'),
  p('Malaysia Airlines', 'oneworld'),
  p('Oman Air', 'oneworld'),
  p('Qantas', 'oneworld'),
  p('Qatar Airways', 'oneworld'),
  p('Royal Air Maroc', 'oneworld'),
  p('Royal Jordanian', 'oneworld'),
  p('SriLankan Airlines', 'oneworld'),
  // global partners
  p('Aer Lingus', 'global'),
  p('Air Tahiti Nui', 'global'),
  p('Condor', 'global'),
  p('GOL Airlines', 'global'),
  p('Hainan Airlines', 'global'),
  p('Icelandair', 'global'),
  p('Korean Air', 'global', 'korean'),
  p('Philippine Airlines', 'global', 'philippine'),
  p('STARLUX Airlines', 'global', 'starlux'),
  // regional partners
  p('Air Rarotonga', 'regional'),
  p('Air Tahiti', 'regional'),
  p('Aleutian Airways', 'regional'),
  p('Bahamasair', 'regional'),
  p('Cape Air', 'regional'),
  p('Contour Airlines', 'regional'),
  p('Jetstar', 'regional'),
  p('Mokulele Airlines', 'regional'),
  p('Porter Airlines', 'regional'),
  p('Southern Airways Express', 'regional'),
];

export const AIRLINE_MAP: Record<string, Airline> = Object.fromEntries(AIRLINES.map((a) => [a.id, a]));
