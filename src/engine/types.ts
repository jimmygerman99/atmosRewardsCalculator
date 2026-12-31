// Atmos Rewards 2027 engine — shared types.
// Every rule referenced in comments (e.g. FL-D-01) is defined in docs/EARNING_RULES.md.

/** MEM-01 — how the member earns on flights. */
export type EarnChoice = 'distance' | 'price' | 'segment';

/** MEM-06 / FL-E-01 */
export type EliteTier = 'none' | 'silver' | 'gold' | 'platinum' | 'titanium';

/** MEM-04 — at most one Community. */
export type CommunityId =
  | 'none'
  | 'huakai'
  | 'club49'
  | 'globalLocals'
  | 'families'
  | 'culinary'
  | 'active';

/** Operating / marketing carrier, only where it changes the rules. */
export type Carrier =
  | 'alaska'
  | 'hawaiian'
  | 'american'
  | 'korean'     // FL-PT-06
  | 'starlux'    // FL-PT-07
  | 'philippine' // FL-PT-07
  | 'partner';   // any other partner airline

/**
 * Ticket number prefix.
 * 027 = ticketed by Alaska/Hawaiian (FL-PT-01), 001 = American (FL-PT-02),
 * other = booked elsewhere (FL-PT-03…05).
 */
export type TicketStock = '027' | '001' | 'other';

/** cash = purchased fare; award = Atmos points; saver = X class; basic = partner Basic Economy. */
export type FareType = 'cash' | 'award' | 'saver' | 'basic';

/** FL-PT-05 partner % chart rows. */
export type PartnerCabin =
  | 'intlPremium'      // International Business/First
  | 'domesticPremium'  // Domestic Business/First
  | 'premiumEconomy'
  | 'economy'
  | 'discountEconomy';

export interface Member {
  earnChoice: EarnChoice;
  elite: EliteTier;
  community: CommunityId;
}

/** One flight number (FL-S-02). A round trip doubles it. */
export interface FlightSegment {
  id: string;
  carrier: Carrier;
  ticketStock: TicketStock;
  fareType: FareType;
  /** Only used for other-stock tickets under price paid (FL-PT-05). */
  cabin: PartnerCabin;
  origin: string;
  destination: string;
  /** Miles; when set, used instead of the airport great-circle distance. */
  distanceOverride?: number;
  // ── Price-paid inputs (USD for this segment) ──
  baseFare: number;
  carrierSurcharges: number;
  /** Paid seats & upgrades on Alaska/Hawaiian (FL-P-02). */
  paidSeatsUpgrades: number;
  /** Government taxes & fees — excluded (FL-P-03). Kept so the UI can show it. */
  taxesAndFees: number;
  /** Bag, service and other post-ticketing fees — excluded (FL-P-03). */
  otherFees: number;
  /** Award tickets: Atmos points redeemed for this segment (FL-A-03). */
  pointsRedeemed: number;
  /** Package with no disclosed fare ⇒ price paid falls back to distance (FL-P-05). */
  undisclosedPackageFare: boolean;
  roundTrip: boolean;
  /**
   * FL-E-04 — status held on this flight when it differs from the member's usual tier,
   * e.g. a milestone "Try Silver/Gold for a trip" (14 days) or a gifted trip status.
   */
  statusOverride?: EliteTier;
  /** ISO yyyy-mm-dd of the (first) trip — optional (A-COMPLETED, A-TIMELINE). */
  date?: string;
  /** Free-text note, e.g. "Client visit". */
  note?: string;
  /** A-TRIPS — fly this row several times, e.g. SEA→CLE round trip ×5. */
  repeat?: { times: number; every?: 'spread' | 'week' | '2weeks' | 'month' | 'same' };
  /** Override airport-based detection (useful when airports are unknown). */
  internationalOverride?: boolean;
  interIslandOverride?: boolean;
}

export type FlightBasis = 'distance' | 'price' | 'segment' | 'partnerChart' | 'ineligible';

export interface FlightResult {
  id: string;
  basis: FlightBasis;
  distance: number;
  basePoints: number;
  /** Partner % chart class-of-service bonus (FL-PT-05). */
  classBonusPoints: number;
  eliteBonusPoints: number;
  communityBonusPoints: number;
  points: number;
  baseStatusPoints: number;
  communityBonusStatusPoints: number;
  statusPoints: number;
  /** Rule IDs that produced this result, for "show your work" in the UI. */
  rules: string[];
}

export interface Earned {
  points: number;
  statusPoints: number;
}
