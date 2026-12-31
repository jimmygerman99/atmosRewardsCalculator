// Flight dates, repeat trips and the month-by-month status timeline.
// Rules: A-TRIPS, A-COMPLETED, A-TIMELINE in docs/EARNING_RULES.md.
import { TIERS, type TierInfo } from './status';
import type { FlightSegment } from './types';

export type RepeatEvery = 'spread' | 'week' | '2weeks' | 'month' | 'same';

export const REPEAT_LABELS: Record<RepeatEvery, string> = {
  spread: 'Spread through the year',
  week: 'Every week',
  '2weeks': 'Every 2 weeks',
  month: 'Every month',
  same: 'All on this date',
};

/** A-TRIPS — how many times this row is flown (1–365). */
export function tripCount(seg: Pick<FlightSegment, 'repeat'>): number {
  const n = Math.floor(seg.repeat?.times ?? 1);
  return Number.isFinite(n) ? Math.min(365, Math.max(1, n)) : 1;
}

const DAY = 86_400_000;
const toMs = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const isIso = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

function addMonths(iso: string, n: number): string {
  const y = +iso.slice(0, 4);
  const m = +iso.slice(5, 7) - 1 + n;
  const d = +iso.slice(8, 10);
  const year = y + Math.floor(m / 12);
  const month = ((m % 12) + 12) % 12;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return toIso(Date.UTC(year, month, Math.min(d, last)));
}

export interface Occurrences {
  /** Date of each trip inside the plan year (null = undated). */
  dates: (string | null)[];
  /** Trips that fall outside the plan year and so don't count. */
  outside: number;
}

/**
 * A-TRIPS — the date of every trip a row represents.
 * Undated rows give `times` undated trips. Dated rows repeat from the date by the chosen
 * frequency; "spread" spaces the trips evenly from the date to Dec 31. Only trips inside
 * the plan year count (status points reset every Jan 1).
 */
export function occurrenceDates(seg: Pick<FlightSegment, 'date' | 'repeat'>, planYear: number): Occurrences {
  const times = tripCount(seg);
  if (!isIso(seg.date)) return { dates: Array(times).fill(null), outside: 0 };
  const every: RepeatEvery = times > 1 ? (seg.repeat?.every ?? 'spread') : 'same';
  const start = seg.date;
  const yearEnd = `${planYear}-12-31`;
  const all: string[] = [];
  for (let i = 0; i < times; i++) {
    if (every === 'same') all.push(start);
    else if (every === 'week') all.push(toIso(toMs(start) + i * 7 * DAY));
    else if (every === '2weeks') all.push(toIso(toMs(start) + i * 14 * DAY));
    else if (every === 'month') all.push(addMonths(start, i));
    else {
      const span = Math.max(0, toMs(yearEnd) - toMs(start));
      all.push(toIso(toMs(start) + Math.floor((span * i) / times / DAY) * DAY));
    }
  }
  const inYear = all.filter((d) => d.slice(0, 4) === String(planYear));
  return { dates: inYear, outside: all.length - inYear.length };
}

/** A-COMPLETED — a trip is completed once its date is before today (`asOf`). */
export function isCompleted(date: string | null, asOf: string | undefined): boolean {
  return !!date && !!asOf && date < asOf;
}

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export interface TimelineInput {
  planYear: number;
  asOf?: string;
  /** SP already earned (YTD + rollover) — counted from the start. */
  startStatusPoints: number;
  startPoints: number;
  /** Counted, dated trips: their date and per-trip earnings. */
  datedTrips: { date: string; points: number; statusPoints: number }[];
  /** Counted earnings with no date (undated flights, cards, partners, Community) — spread evenly. */
  undated: { points: number; statusPoints: number };
}

export interface Timeline {
  /** Cumulative projected totals at the end of each month (index 0 = Jan). */
  months: { points: number; statusPoints: number }[];
  /** First month each higher tier is reached. */
  reached: { tier: TierInfo; month: number }[];
}

/**
 * A-TIMELINE — cumulative status points month by month. Dated flights add in their month;
 * everything without a date is spread evenly from the current month (or January) to December.
 * The December value equals the year-end projection.
 */
export function buildTimeline(input: TimelineInput): Timeline {
  const { planYear, asOf } = input;
  const startMonth = asOf && asOf.slice(0, 4) === String(planYear) ? +asOf.slice(5, 7) - 1 : asOf && asOf.slice(0, 4) > String(planYear) ? 11 : 0;
  const spreadMonths = 12 - startMonth;
  const monthly = Array.from({ length: 12 }, () => ({ points: 0, statusPoints: 0 }));
  for (const t of input.datedTrips) {
    const m = +t.date.slice(5, 7) - 1;
    monthly[m].points += t.points;
    monthly[m].statusPoints += t.statusPoints;
  }
  // Spread undated earnings; put any rounding remainder in December so the year-end total is exact.
  const share = (total: number, m: number) => {
    if (m < startMonth) return 0;
    const base = Math.floor(total / spreadMonths);
    return m === 11 ? total - base * (spreadMonths - 1) : base;
  };
  const months: Timeline['months'] = [];
  let pts = input.startPoints;
  let sp = input.startStatusPoints;
  for (let m = 0; m < 12; m++) {
    pts += monthly[m].points + share(input.undated.points, m);
    sp += monthly[m].statusPoints + share(input.undated.statusPoints, m);
    months.push({ points: pts, statusPoints: sp });
  }
  const reached = TIERS.filter((t) => t.threshold > input.startStatusPoints)
    .map((tier) => ({ tier, month: months.findIndex((v) => v.statusPoints >= tier.threshold) }))
    .filter((r) => r.month >= 0);
  return { months, reached };
}

/** "Silver in July · Gold in October" — tiers reached this year, by month (A-TIMELINE). */
export function reachedText(timeline: Timeline, short = false): string | null {
  if (timeline.reached.length === 0) return null;
  return timeline.reached.map((x) => `${x.tier.label} in ${short ? MONTHS[x.month] : MONTHS_LONG[x.month]}`).join(' · ');
}
