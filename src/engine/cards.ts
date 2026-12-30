// Credit & debit cards — docs/EARNING_RULES.md §G.
// Card SP are per dollar of net purchases; bonus categories earn no extra SP.

export interface CardCategory {
  id: string;
  label: string;
  multiplier: number;
}

export interface Card {
  id: string;
  name: string;
  issuer: string;
  kind: 'credit' | 'debit';
  /** null when the issuer's Atmos page doesn't publish it. */
  annualFee: number | null;
  categories: CardCategory[];
  /** Points per $1 on everything else. */
  otherRate: number;
  /** SP = floor(spend / divisor); 0 = no SP. */
  statusPointDivisor: number;
  /** SP granted each account anniversary (Summit). */
  anniversaryStatusPoints: number;
  /** Bonus points on anniversary by annual spend; the highest tier met applies. */
  anniversaryPointTiers: { minSpend: number; points: number }[];
  /** +SP each time annual spend crosses a threshold (Business). */
  spendThresholdStatusPoints: { spend: number; statusPoints: number }[];
  /** CC-BOA-01 — eligible for the 10% BofA rewards bonus. */
  boaBonus: boolean;
  /** CC-BILT-01 — 3× rent through Bilt up to $50K/yr. */
  biltRent: boolean;
  /** Max points per month (A-BOH-CAP applies it as 12 × cap per year). */
  monthlyPointsCap: number | null;
  /** Counts as an "Atmos cardholder" for the Avis/Budget 750-pt rate (NA-CAR-01). */
  carRentalCardholder: boolean;
  /** Rates are pre-launch estimates (CC-DEBIT-01). */
  provisional: boolean;
  rule: string;
}

const ATMOS_PURCHASES: CardCategory = {
  id: 'atmosPurchases',
  label: 'Alaska & Hawaiian purchases',
  multiplier: 3,
};

const BASE: Omit<Card, 'id' | 'name' | 'issuer' | 'kind' | 'annualFee' | 'categories' | 'rule'> = {
  otherRate: 1,
  statusPointDivisor: 3,
  anniversaryStatusPoints: 0,
  anniversaryPointTiers: [],
  spendThresholdStatusPoints: [],
  boaBonus: false,
  biltRent: false,
  monthlyPointsCap: null,
  carRentalCardholder: true,
  provisional: false,
};

export const CARDS: Card[] = [
  {
    ...BASE,
    id: 'ascent',
    name: 'Atmos Rewards Ascent Visa Signature',
    issuer: 'Bank of America',
    kind: 'credit',
    annualFee: 95,
    categories: [
      ATMOS_PURCHASES,
      { id: 'everyday', label: 'Gas, EV charging, local transit, cable & select streaming', multiplier: 2 },
    ],
    boaBonus: true,
    biltRent: true,
    rule: 'CC-ASC-01',
  },
  {
    ...BASE,
    id: 'summit',
    name: 'Atmos Rewards Summit Visa Infinite',
    issuer: 'Bank of America',
    kind: 'credit',
    annualFee: 395,
    categories: [{ ...ATMOS_PURCHASES }, { id: 'diningForeign', label: 'Dining & foreign transactions', multiplier: 3 }],
    statusPointDivisor: 2,
    anniversaryStatusPoints: 10_000,
    boaBonus: true,
    biltRent: true,
    rule: 'CC-SUM-01',
  },
  {
    ...BASE,
    id: 'business',
    name: 'Atmos Rewards Visa Business',
    issuer: 'Bank of America',
    kind: 'credit',
    annualFee: 195,
    categories: [
      { id: 'atmosForBusiness', label: 'Flights booked via Atmos for Business', multiplier: 10 },
      ATMOS_PURCHASES,
      { id: 'dining', label: 'Dining', multiplier: 2 },
    ],
    spendThresholdStatusPoints: [
      { spend: 100_000, statusPoints: 10_000 },
      { spend: 200_000, statusPoints: 10_000 },
    ],
    boaBonus: true,
    rule: 'CC-BIZ-01',
  },
  {
    ...BASE,
    id: 'hawaiian-wemc',
    name: 'Hawaiian Airlines World Elite Mastercard',
    issuer: 'Barclays',
    kind: 'credit',
    annualFee: null,
    categories: [ATMOS_PURCHASES, { id: 'gasDiningGrocery', label: 'Gas, dining & grocery', multiplier: 2 }],
    rule: 'CC-HAWE-01',
  },
  {
    ...BASE,
    id: 'hawaiian-wemc-business',
    name: 'Hawaiian Airlines World Elite Business Mastercard',
    issuer: 'Barclays',
    kind: 'credit',
    annualFee: null,
    categories: [ATMOS_PURCHASES, { id: 'gasDiningOffice', label: 'Gas, dining & office supply', multiplier: 2 }],
    anniversaryPointTiers: [
      { minSpend: 50_000, points: 20_000 },
      { minSpend: 100_000, points: 40_000 },
    ],
    rule: 'CC-HAWEB-01',
  },
  {
    ...BASE,
    id: 'bankoh-debit',
    name: 'Bankoh Hawaiian Airlines Visa Debit',
    issuer: 'Bank of Hawaii',
    kind: 'debit',
    annualFee: null,
    categories: [],
    otherRate: 0.5,
    statusPointDivisor: 0,
    monthlyPointsCap: 1_000,
    carRentalCardholder: false,
    rule: 'CC-BOH-01',
  },
  {
    ...BASE,
    id: 'atmos-debit',
    name: 'Atmos Rewards Debit Card (launching 2027)',
    issuer: 'Cross River Bank',
    kind: 'debit',
    annualFee: null,
    categories: [
      { id: 'atmosPurchases', label: 'Alaska & Hawaiian purchases', multiplier: 1 },
      { id: 'diningRideshare', label: 'Dining & rideshare', multiplier: 1 },
    ],
    otherRate: 0.5,
    carRentalCardholder: false,
    provisional: true,
    rule: 'CC-DEBIT-01',
  },
];

export const CARD_MAP: Record<string, Card> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

/** CC-BOA-01 */
export const BOA_BONUS = 0.1;
/** CC-BILT-01 */
export const BILT_RENT_RATE = 3;
export const BILT_RENT_ANNUAL_CAP = 50_000;

export interface CardSpend {
  cardId: string;
  /**
   * CC-MULTI-01 — distinguishes two accounts of the same card (e.g. 'summit' and 'summit#2').
   * Each account earns on its own spend and gets its own anniversary benefits.
   */
  instanceId?: string;
  /** Annual $ by category id. */
  categorySpend: Record<string, number>;
  /** Annual $ on everything else. */
  otherSpend: number;
  /** Annual rent $ paid with this card through Bilt. */
  biltRent: number;
  /** Include anniversary benefits (SP / bonus points) in this projection. */
  includeAnniversary: boolean;
  /** Holds an eligible Bank of America account. */
  boaPreferred: boolean;
}

export function newCardSpend(cardId: string): CardSpend {
  return { cardId, categorySpend: {}, otherSpend: 0, biltRent: 0, includeAnniversary: true, boaPreferred: false };
}

export interface CardResult {
  cardId: string;
  totalSpend: number;
  basePoints: number;
  boaBonusPoints: number;
  anniversaryBonusPoints: number;
  points: number;
  statusPoints: number;
  rules: string[];
}

const pos = (n: number | undefined) => Math.max(0, n ?? 0);

export function calcCard(card: Card, spend: CardSpend): CardResult {
  const rules = [card.rule];
  let raw = 0;
  let totalSpend = 0;
  for (const cat of card.categories) {
    const amt = pos(spend.categorySpend[cat.id]);
    raw += amt * cat.multiplier;
    totalSpend += amt;
  }
  raw += pos(spend.otherSpend) * card.otherRate;
  totalSpend += pos(spend.otherSpend);

  const rent = pos(spend.biltRent);
  if (rent > 0) {
    if (card.biltRent) {
      const capped = Math.min(rent, BILT_RENT_ANNUAL_CAP);
      raw += capped * BILT_RENT_RATE + (rent - capped) * card.otherRate;
      rules.push('CC-BILT-01');
    } else {
      raw += rent * card.otherRate;
    }
    totalSpend += rent;
  }

  if (card.monthlyPointsCap !== null) {
    raw = Math.min(raw, card.monthlyPointsCap * 12); // A-BOH-CAP
  }
  const basePoints = Math.round(raw);
  // A-BOA-RENT — the 10% applies to all points earned from card purchases, rent included.
  const boaBonusPoints = card.boaBonus && spend.boaPreferred ? Math.round(basePoints * BOA_BONUS) : 0;
  if (boaBonusPoints > 0) rules.push('CC-BOA-01');

  let anniversaryBonusPoints = 0;
  if (spend.includeAnniversary) {
    for (const t of card.anniversaryPointTiers) {
      if (totalSpend >= t.minSpend) anniversaryBonusPoints = Math.max(anniversaryBonusPoints, t.points);
    }
  }

  let statusPoints = card.statusPointDivisor > 0 ? Math.floor(totalSpend / card.statusPointDivisor) : 0;
  if (spend.includeAnniversary) statusPoints += card.anniversaryStatusPoints;
  for (const t of card.spendThresholdStatusPoints) {
    if (totalSpend >= t.spend) statusPoints += t.statusPoints;
  }

  return {
    cardId: card.id,
    totalSpend,
    basePoints,
    boaBonusPoints,
    anniversaryBonusPoints,
    points: basePoints + boaBonusPoints + anniversaryBonusPoints,
    statusPoints,
    rules,
  };
}
