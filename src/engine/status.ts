// Status tiers, milestones and balance projection — docs/EARNING_RULES.md §I–J.
import type { Earned, EliteTier } from './types';

export interface TierInfo {
  tier: EliteTier;
  label: string;
  threshold: number;
  dotColor: string;
  textColor: string;
  borderColor: string;
}

/** The calendar year this calculator projects (2027 earning rules). */
export const PLAN_YEAR = 2027;

/** ST-01 */
export const TIERS: TierInfo[] = [
  { tier: 'none', label: 'Member', threshold: 0, dotColor: 'bg-gray-300', textColor: 'text-gray-500 dark:text-gray-300', borderColor: 'border-gray-300' },
  { tier: 'silver', label: 'Silver', threshold: 20_000, dotColor: 'bg-gray-400', textColor: 'text-gray-600 dark:text-gray-200', borderColor: 'border-gray-400' },
  { tier: 'gold', label: 'Gold', threshold: 40_000, dotColor: 'bg-yellow-500', textColor: 'text-yellow-700 dark:text-yellow-300', borderColor: 'border-yellow-400' },
  { tier: 'platinum', label: 'Platinum', threshold: 80_000, dotColor: 'bg-sky-500', textColor: 'text-sky-700 dark:text-sky-300', borderColor: 'border-sky-400' },
  { tier: 'titanium', label: 'Titanium', threshold: 135_000, dotColor: 'bg-purple-600', textColor: 'text-purple-700 dark:text-purple-300', borderColor: 'border-purple-500' },
];

export interface MilestoneInfo {
  points: number;
  choices: number;
  rewards: string[];
}

/** ST-03 / ST-04 — 2027 milestone choices. */
export const MILESTONES: MilestoneInfo[] = [
  {
    points: 10_000,
    choices: 1,
    rewards: [
      '500 bonus points',
      'Complimentary pre-order food item',
      'Try Silver status for a trip',
      'Double points with non-air partners',
      'Avis/Budget rental car upgrade',
      '$10 SAF contribution',
    ],
  },
  {
    points: 30_000,
    choices: 1,
    rewards: [
      '2,000 bonus points',
      '$50 off a future Alaska flight',
      'Try Gold status for a trip',
      '$100 off Alaska Lounge membership',
      '$25 SAF contribution',
    ],
  },
  {
    points: 55_000,
    choices: 2,
    rewards: [
      '5,000 bonus points',
      '10,000 pts off an Atmos Unlocked experience',
      'Gift Atmos Silver status for a trip',
      'One complimentary lounge day pass',
      'Up to two upgrade certificates',
      '$50 SAF contribution',
    ],
  },
  {
    points: 95_000,
    choices: 2,
    rewards: [
      '15,000 bonus points',
      '25,000 pts off an Atmos Unlocked experience',
      'Two complimentary lounge day passes',
      'Two upgrade certificates',
      'Gift Atmos Gold status for a trip',
      'Nominate someone for Atmos Silver',
      '10,000 status points rolled over',
      '$150 SAF contribution',
    ],
  },
  {
    points: 125_000,
    choices: 2,
    rewards: [
      '15,000 bonus points',
      '25,000 pts off an Atmos Unlocked experience',
      'Two complimentary lounge day passes',
      'Two upgrade certificates',
      '10,000 status points rolled over',
      '$150 SAF contribution',
    ],
  },
  {
    points: 150_000,
    choices: 1,
    rewards: [
      '50,000 bonus points',
      '75,000 pts off an Atmos Unlocked experience',
      'Alaska Lounge+ membership',
      'Four upgrade certificates',
      'Nominate someone for Atmos Gold',
    ],
  },
  {
    points: 200_000,
    choices: 2,
    rewards: [
      '15,000 bonus points',
      '25,000 pts off an Atmos Unlocked experience',
      'Two complimentary lounge day passes',
      'Two upgrade certificates',
      '10,000 status points rolled over',
      '$150 SAF contribution',
    ],
  },
  {
    points: 250_000,
    choices: 2,
    rewards: [
      '15,000 bonus points',
      '25,000 pts off an Atmos Unlocked experience',
      'Two complimentary lounge day passes',
      'Two upgrade certificates',
      '10,000 status points rolled over',
      '$150 SAF contribution',
    ],
  },
];

/** Display max for the progress bar. */
export const BAR_MAX = 150_000;

export function getCurrentTier(statusPoints: number): TierInfo {
  let current = TIERS[0];
  for (const t of TIERS) if (statusPoints >= t.threshold) current = t;
  return current;
}

export function getNextTier(statusPoints: number): TierInfo | null {
  return TIERS.find((t) => t.threshold > statusPoints) ?? null;
}

export function getNextMilestone(statusPoints: number): MilestoneInfo | null {
  return MILESTONES.find((m) => m.points > statusPoints) ?? null;
}

/** BAL-01/02 inputs. */
export interface Balances {
  currentPoints: number;
  ytdStatusPoints: number;
  rolloverStatusPoints: number;
}

export function newBalances(): Balances {
  return { currentPoints: 0, ytdStatusPoints: 0, rolloverStatusPoints: 0 };
}

export interface Projection {
  earned: Earned;
  projectedPoints: number;
  projectedStatusPoints: number;
  tier: TierInfo;
  nextTier: TierInfo | null;
  nextMilestone: MilestoneInfo | null;
}

/** BAL-01 / BAL-02 / BAL-03 */
export function project(earned: Earned, balances: Balances): Projection {
  const pos = (n: number) => Math.max(0, Math.round(n || 0));
  const projectedPoints = pos(balances.currentPoints) + earned.points;
  const projectedStatusPoints =
    pos(balances.ytdStatusPoints) + pos(balances.rolloverStatusPoints) + earned.statusPoints;
  return {
    earned,
    projectedPoints,
    projectedStatusPoints,
    tier: getCurrentTier(projectedStatusPoints),
    nextTier: getNextTier(projectedStatusPoints),
    nextMilestone: getNextMilestone(projectedStatusPoints),
  };
}
