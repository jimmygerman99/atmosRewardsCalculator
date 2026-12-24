// Parser for the Atmos Rewards "Points Activity" CSV export (alaskaair.com → Points activity → download).
//
// Privacy: everything runs in the browser. The raw activity text is NEVER returned —
// only numbers, dates, airport codes, flight numbers and category labels we generate.
// Passenger names and confirmation codes are discarded during parsing.
//
// Format quirks handled (seen in real exports):
//  • Activity text can contain unquoted commas: "LYFT AIRPORT OR ELEVATED RIDE (EXTRA COMFORT, BLACK, BLACK SUV)"
//  • Activity text can contain raw line breaks: "American Airlines  CMH-LGA AA4684 A\nAWARD TRAVEL - STATUS POINTS ONLY"
// So each record starts at a line beginning with MM/DD/YYYY, and the last five fields are read from the right.

import { AIRLINES } from '../engine/airlines';
import { getCurrentTier, PLAN_YEAR } from '../engine/status';
import type { EliteTier } from '../engine/types';

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const HEADER = ['date', 'activity', 'status', 'points', 'bonus points', 'total points', 'status points'];

export type ImportCategory =
  | 'flight'
  | 'redemption'
  | 'card'
  | 'lyft'
  | 'dining'
  | 'transfer'
  | 'hotel'
  | 'car'
  | 'shopping'
  | 'other';

export interface ImportedEntry {
  date: string; // ISO yyyy-mm-dd
  year: number;
  category: ImportCategory;
  /** Generated label — never the raw activity text. */
  label: string;
  points: number; // total points (signed)
  statusPoints: number;
  /** Card id from the engine (cards only). */
  cardId?: string;
}

export interface ImportedFlight {
  date: string;
  year: number;
  airlineId: string;
  airlineName: string;
  origin: string;
  destination: string;
  flightNumber: string | null;
  fareClass: string | null;
  award: boolean;
  points: number;
  statusPoints: number;
}

export interface ImportedYear {
  year: number;
  pointsEarned: number; // positive credits excluding redeposits
  pointsRedeemed: number; // positive number of points spent (net of rollbacks)
  netPoints: number;
  statusPoints: number;
  statusPointsByCategory: Partial<Record<ImportCategory, number>>;
  pointsByCategory: Partial<Record<ImportCategory, number>>;
}

export interface ImportedHistory {
  rows: number;
  skipped: number;
  firstDate: string;
  lastDate: string;
  years: ImportedYear[];
  flights: ImportedFlight[];
  cardIds: string[];
  entries: ImportedEntry[];
}

export class ImportError extends Error {}

const ROUTE = /\b([A-Z]{3})-([A-Z]{3})\b/;
const FLIGHT_NO = /\b([A-Z0-9]{2})(\d{1,4})\b(?:\s+([A-Z])\b)?/;

/** Card issuer text → engine card id. Order matters (more specific first). */
const CARD_PATTERNS: [RegExp, string][] = [
  [/SUMMIT/, 'summit'],
  [/ASCENT/, 'ascent'],
  [/BANK OF AMERICA.*BUSINESS|ATMOS.*BUSINESS/, 'business'],
  [/BARCLAYS.*BUSINESS/, 'hawaiian-wemc-business'],
  [/BARCLAYS|WORLD ELITE/, 'hawaiian-wemc'],
  [/BANKOH|BANK OF HAWAII/, 'bankoh-debit'],
  [/DEBIT/, 'atmos-debit'],
];

const CARD_LABEL: Record<string, string> = {
  summit: 'Atmos Summit card',
  ascent: 'Atmos Ascent card',
  business: 'Atmos Business card',
  'hawaiian-wemc-business': 'Hawaiian Business Mastercard',
  'hawaiian-wemc': 'Hawaiian World Elite Mastercard',
  'bankoh-debit': 'Bankoh debit card',
  'atmos-debit': 'Atmos debit card',
};

function toInt(s: string): number {
  const n = parseInt(s.replace(/[^\d-]/g, ''), 10);
  return Number.isFinite(n) ? n : 0;
}

function toIso(mdy: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(mdy.trim());
  return m ? `${m[3]}-${m[1]}-${m[2]}` : null;
}

function findAirline(text: string) {
  const upper = text.toUpperCase();
  // Longest names first so "Air Tahiti Nui" wins over "Air Tahiti".
  return [...AIRLINES].sort((a, b) => b.name.length - a.name.length).find((a) => upper.startsWith(a.name.toUpperCase()));
}

/** Split the file into records, joining continuation lines (raw newlines inside the activity text). */
function splitRecords(text: string): string[] {
  const lines = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  const header = (lines.shift() ?? '').toLowerCase().split(',').map((h) => h.trim());
  if (HEADER.some((h, i) => header[i] !== h)) {
    throw new ImportError('This doesn’t look like an Atmos Rewards Points Activity export (unexpected columns).');
  }
  const records: string[] = [];
  for (const line of lines) {
    if (/^\d{2}\/\d{2}\/\d{4},/.test(line)) records.push(line);
    else if (line.trim() && records.length) records[records.length - 1] += ' ' + line.trim();
  }
  return records;
}

function classify(activity: string, status: string): Omit<ImportedEntry, 'date' | 'year' | 'points' | 'statusPoints'> & { flight?: Omit<ImportedFlight, 'date' | 'year' | 'points' | 'statusPoints'> } {
  const upper = activity.toUpperCase();
  const route = ROUTE.exec(upper);
  const airline = findAirline(activity);
  const isRollback = /ROLLBACK/.test(upper);

  if (airline && route) {
    const routeLabel = `${route[1]}→${route[2]}`;
    if (status.toLowerCase() === 'redeemed' || status.toLowerCase() === 'redeposited' || isRollback) {
      return { category: 'redemption', label: `${isRollback ? 'Refunded award' : 'Award booked'} · ${airline.name} ${routeLabel}` };
    }
    // Flown flight: "CMH-LGA AA4684 A [AWARD TRAVEL - STATUS POINTS ONLY]"
    const afterRoute = upper.slice((route.index ?? 0) + route[0].length);
    const fn = FLIGHT_NO.exec(afterRoute);
    const award = /AWARD TRAVEL/.test(upper);
    return {
      category: 'flight',
      label: `${airline.name} ${routeLabel}${fn ? ` · ${fn[1]}${fn[2]}` : ''}${award ? ' · award' : ''}`,
      flight: {
        airlineId: airline.id,
        airlineName: airline.name,
        origin: route[1],
        destination: route[2],
        flightNumber: fn ? `${fn[1]}${fn[2]}` : null,
        fareClass: fn?.[3] ?? null,
        award,
      },
    };
  }

  for (const [re, cardId] of CARD_PATTERNS) {
    if (/CARD/.test(upper) && re.test(upper)) {
      const kind = /STATUS POINTS/.test(upper) ? 'status points' : /BONUS/.test(upper) ? 'category bonus' : /CERT|COMPANION/.test(upper) ? 'certificate' : 'purchases';
      return { category: 'card', label: `${CARD_LABEL[cardId]} · ${kind}`, cardId };
    }
  }
  if (/LYFT/.test(upper)) return { category: 'lyft', label: /AIRPORT|ELEVATED/.test(upper) ? 'Lyft · airport/elevated ride' : 'Lyft · everyday ride' };
  if (/DINING/.test(upper)) return { category: 'dining', label: 'Atmos Rewards Dining' };
  if (/TRANSFER|BILT|MARRIOTT|POINTS\.COM\s+PURCHASE/.test(upper)) {
    const src = /BILT/.test(upper) ? 'Bilt' : /MARRIOTT/.test(upper) ? 'Marriott' : 'partner';
    return { category: 'transfer', label: `Points transfer · ${src}` };
  }
  if (/HOTEL|STAYS|VRBO|ASPEN/.test(upper)) return { category: 'hotel', label: 'Hotel stay' };
  if (/AVIS|BUDGET|CAR RENTAL/.test(upper)) return { category: 'car', label: 'Car rental' };
  if (/SHOPPING|FLOWERS|GCI|FOODLAND|SAFEWAY|CARRS/.test(upper)) return { category: 'shopping', label: 'Everyday partner' };
  return { category: 'other', label: 'Other activity' };
}

export function parseAtmosHistory(text: string): ImportedHistory {
  if (text.length > MAX_IMPORT_BYTES) throw new ImportError('That file is too large to be a Points Activity export (max 2 MB).');
  const records = splitRecords(text);
  const entries: ImportedEntry[] = [];
  const flights: ImportedFlight[] = [];
  let skipped = 0;

  for (const rec of records) {
    const parts = rec.split(',');
    if (parts.length < 7) {
      skipped++;
      continue;
    }
    const iso = toIso(parts[0]);
    const tail = parts.slice(-5);
    const activity = parts.slice(1, -5).join(',');
    if (!iso) {
      skipped++;
      continue;
    }
    const [status, , , totalStr, spStr] = tail;
    const year = Number(iso.slice(0, 4));
    const points = toInt(totalStr);
    const statusPoints = toInt(spStr);
    const c = classify(activity, status);
    entries.push({ date: iso, year, category: c.category, label: c.label, points, statusPoints, ...(c.cardId ? { cardId: c.cardId } : {}) });
    if (c.flight) flights.push({ date: iso, year, ...c.flight, points, statusPoints });
  }
  if (entries.length === 0) throw new ImportError('No activity rows were found in that file.');

  const byYear = new Map<number, ImportedYear>();
  for (const e of entries) {
    const y =
      byYear.get(e.year) ??
      byYear.set(e.year, { year: e.year, pointsEarned: 0, pointsRedeemed: 0, netPoints: 0, statusPoints: 0, statusPointsByCategory: {}, pointsByCategory: {} }).get(e.year)!;
    y.netPoints += e.points;
    y.statusPoints += e.statusPoints;
    if (e.category === 'redemption') y.pointsRedeemed -= e.points; // rollbacks (positive) reduce the total
    else if (e.points > 0) y.pointsEarned += e.points;
    if (e.statusPoints) y.statusPointsByCategory[e.category] = (y.statusPointsByCategory[e.category] ?? 0) + e.statusPoints;
    if (e.category !== 'redemption' && e.points > 0) y.pointsByCategory[e.category] = (y.pointsByCategory[e.category] ?? 0) + e.points;
  }

  const dates = entries.map((e) => e.date).sort();
  return {
    rows: entries.length,
    skipped,
    firstDate: dates[0],
    lastDate: dates[dates.length - 1],
    years: [...byYear.values()].sort((a, b) => b.year - a.year),
    flights: flights.sort((a, b) => a.date.localeCompare(b.date)),
    cardIds: [...new Set(entries.flatMap((e) => (e.cardId ? [e.cardId] : [])))],
    entries,
  };
}

/** Read a user-selected File as text with size/type checks. */
export async function readHistoryFile(file: File): Promise<ImportedHistory> {
  if (file.size > MAX_IMPORT_BYTES) throw new ImportError('That file is too large to be a Points Activity export (max 2 MB).');
  if (!/\.csv$/i.test(file.name) && !/csv|text\/plain/.test(file.type)) {
    throw new ImportError('Please choose the .csv file from Atmos Rewards → Points activity.');
  }
  return parseAtmosHistory(await file.text());
}

/**
 * What an imported year can safely be used for, without double counting.
 *  • Same year as the plan: its status points ARE "earned so far" — and they already include
 *    the flights in the file, so those flights must not also be added as future trips.
 *  • Earlier year: status points reset on Jan 1, so they don't count toward the plan year.
 *    Instead, that year's total sets next year's elite tier, and its flights can seed the plan.
 */
export interface ImportPlan {
  kind: 'current' | 'previous';
  /** Value for "status points earned so far" (current year only). */
  ytdStatusPoints: number | null;
  /** Elite tier earned by this year's total (previous year only). */
  eliteTier: EliteTier | null;
  /** Flights that may be added as future trips (previous year only). */
  flightsToPlan: ImportedFlight[];
  /**
   * Airports already flown to this year (current year only). Their Bonus Points Challenge
   * rewards are already in the member's account, so they count as credited visits.
   */
  flownDestinations: string[];
}

export function importPlan(history: ImportedHistory, year: number, planYear = PLAN_YEAR): ImportPlan {
  const y = history.years.find((v) => v.year === year);
  const sp = y?.statusPoints ?? 0;
  if (year >= planYear) {
    const flownDestinations = [...new Set(history.flights.filter((f) => f.year === year).map((f) => f.destination))];
    return { kind: 'current', ytdStatusPoints: sp, eliteTier: null, flightsToPlan: [], flownDestinations };
  }
  return {
    kind: 'previous',
    ytdStatusPoints: null,
    eliteTier: year === planYear - 1 ? getCurrentTier(sp).tier : null,
    flightsToPlan: history.flights.filter((f) => f.year === year),
    flownDestinations: [],
  };
}
