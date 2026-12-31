# Atmos Rewards — 2027 Earning Rules (Master Chart)

This is the single source of truth for the calculator. **Every rule has an ID**, every test cites
the ID it covers, and a coverage test fails if any ID in this file has no test.

- **Rule year:** flights departing **January 1, 2027 or later**; card and partner activity in calendar 2027.
- **Captured:** 2026-12-23. Refresh source text with `python3 scripts/fetch-atmos-sources.py`.
- **Two kinds of points:** **Points** (redeemable) and **SP** (status points, which count toward tiers and milestones and reset every Jan 1).

### Confidence legend

| Mark | Meaning |
|---|---|
| ✅ | Stated on an official Alaska / Hawaiian page (source key in brackets; text in `docs/sources/<KEY>.txt`) |
| 🟡 | Not published by Alaska; taken from reputable secondary sources (named in the row) |
| ⚪ | No source either way; a documented modeling assumption (one constant in code, easy to flip) |

### Source keys

| Key | Official page |
|---|---|
| CHOOSE | https://www.alaskaair.com/atmosrewards/content/earn-points/choose-how-you-earn |
| P2027 | https://www.alaskaair.com/atmosrewards/content/earn-points/flights/2027 |
| FLT | https://www.alaskaair.com/atmosrewards/content/earn-points/flights |
| AIR | https://www.alaskaair.com/atmosrewards/content/partners/airlines |
| TERMS | https://www.alaskaair.com/atmosrewards/content/legal/terms |
| FAQ | https://www.alaskaair.com/atmosrewards/content/faq/earning |
| SPG | https://www.alaskaair.com/atmosrewards/content/earn-points/status-points-guide |
| BEN | https://www.alaskaair.com/atmosrewards/content/benefits |
| U27 | https://www.alaskaair.com/atmosrewards/content/benefits/2027-updates |
| COMM | https://www.alaskaair.com/atmosrewards/content/benefits/2026-updates/communities |
| GL · FOTG · C49 · CJ · AE | https://www.alaskaair.com/atmosrewards/content/ + `global-locals` · `families-on-the-go` · `club-49` · `culinary-journeys` · `active-escapes` |
| HK | https://www.hawaiianairlines.com/content/huakai (linked from COMM) |
| ASC · SUM · BIZ | https://www.alaskaair.com/atmosrewards/content/credit-cards/ + `visa-ascent` · `visa-summit` · `visa-small-business` |
| HAWE · HAWEB · BOH | https://www.alaskaair.com/atmosrewards/content/credit-cards/benefits/hawaiian/ + `world-elite-mastercard` · `world-elite-business-mastercard` · `bankoh-visa` |
| HOTEL · CAR · EVD · DEBIT | https://www.alaskaair.com/atmosrewards/content/ + `partners/hotel` · `partners/car-rental` · `partners/earn-everyday` · `debit-card` |

---

## How a flight segment is calculated (order of operations)

```
1. Eligibility     → Saver (X) / partner Basic Economy / Korean Air booked direct ⇒ 0 pts, 0 SP. Stop.   (FL-X-01, FL-PT-06)
2. Earning basis   → ticket stock 027 or 001 ⇒ member's earn choice
                     any other stock          ⇒ distance or segment as chosen; price paid ⇒ partner % chart (FL-PT-03)
3. Base            → basePts and baseSP from the basis (award tickets: basePts = 0)
4. Elite bonus     → + tier% × basePts                      (points only, never SP)        (FL-E-01/02)
5. Huakaʻi         → + 50% × basePts and + 50% × baseSP     (inter-island flights only)    (COM-HK-01)
6. Global Locals   → + 10% × baseSP                         (flight touches non-US point)  (COM-GL-01)
7. Round each bonus per segment; sum.                                                       (A-ROUND)
```

All bonuses are computed on the **base**, never on each other (A-BONUS-BASE).
A round trip is simply two (or more) segments; under segment earning, count flight numbers, not legs between stops.

---

## A. Member settings

| ID | Rule | Source | ✓ |
|---|---|---|---|
| MEM-01 | Earn choice is one of **distance traveled**, **price paid**, **segments flown**. It applies to Alaska, Hawaiian **and** partner flights. | CHOOSE | ✅ |
| MEM-02 | Default choice: members who joined **on or before 12/31/2026 → distance**; members who join **on or after 1/1/2027 → price paid**. | CHOOSE, TERMS | ✅ |
| MEM-03 | Choice can change **once per calendar year** and applies to future travel only (never retroactive). | CHOOSE | ✅ |
| MEM-04 | A member may belong to **one** Community at a time; Community selection can change once per calendar year. Club 49 requires an Alaska mailing address (or military stationed in AK); Huakaʻi requires a Hawaiʻi mailing address; others are open to all. | GL, C49, HK, COMM | ✅ |
| MEM-05 | Earn choice does **not** affect credit card or non-flight partner earning. | CHOOSE | ✅ |
| MEM-06 | Elite tier is an input (None / Silver / Gold / Platinum / Titanium) and drives the flight bonus (FL-E-01). | FAQ | ✅ |

## B. Alaska / Hawaiian cash tickets (ticket stock 027)

| ID | Condition | Points | SP | Source | ✓ |
|---|---|---|---|---|---|
| FL-D-01 | Earn choice = **distance** | 1 per mile flown | 1 per mile flown | CHOOSE, TERMS | ✅ |
| FL-D-02 | Distance method has **no class-of-service bonus** (First, Y/B, H/K all earn 1×) and **no 500-point minimum** for flights under 500 mi. | — | — | CHOOSE | ✅ |
| FL-D-03 | Distance = great-circle miles between origin and destination airports (lat/long). | — | — | TERMS | ✅ |
| FL-P-01 | Earn choice = **price paid** | 5 per $1 eligible price | 5 per $1 eligible price | CHOOSE | ✅ |
| FL-P-02 | Eligible price **includes** base fare + carrier-imposed surcharges + eligible paid seats/upgrades on Alaska & Hawaiian (Main Preferred, Premium Class, Exit Row, First Class upgrades). | — | — | CHOOSE, TERMS | ✅ |
| FL-P-03 | Eligible price **excludes** government taxes & fees, bag fees, service fees, ancillaries and other post-ticketing purchases. | — | — | TERMS | ✅ |
| FL-P-04 | Multi-segment ticket: earnings are **prorated per segment** from the ticket's eligible price. Non-USD fares convert to USD at ticketing. | — | — | TERMS | ✅ |
| FL-P-05 | Vacation package that doesn't disclose the fare (e.g. Costco Travel) under price paid ⇒ earns by **distance** instead. | 1/mi | 1/mi | CHOOSE | ✅ |
| FL-P-06 | Paid seats / upgrades only add earnings under **price paid**; under distance or segment they earn nothing extra. | — | — | CHOOSE | ✅ |
| FL-S-01 | Earn choice = **segment** | 500 per segment | 500 per segment | CHOOSE | ✅ |
| FL-S-02 | A segment = one flight number from start to final stop, **even with intermediate stops**. A connection (new flight number) = a new segment. | — | — | CHOOSE, TERMS | ✅ |
| FL-X-01 | **Saver (X class)** on any method | **0** | **0** | CHOOSE, FLT, TERMS | ✅ |
| FL-X-02 | **Partner Basic Economy** (or equivalent) on any method | **0** | **0** | TERMS | ✅ |
| FL-X-03 | Upgraded with an upgrade certificate ⇒ earns on the **original purchased fare**, not the upgraded cabin. | — | — | HK | ✅ |
| FL-X-04 | Travel-agency tickets earn by the member's choice; price paid only if ticket stock is 027 or 001, otherwise the partner % chart. | — | — | CHOOSE | ✅ |
| FL-X-05 | Flights cancelled for weather/maintenance earn nothing; flights credited to another airline's program earn nothing in Atmos. | 0 | 0 | TERMS, AIR | ✅ |

## C. Award tickets (booked with Atmos points)

| ID | Condition | Points | SP | Source | ✓ |
|---|---|---|---|---|---|
| FL-A-01 | Any award ticket, any method | **0** | (see below) | CHOOSE, AIR, TERMS | ✅ |
| FL-A-02 | Award + **distance** | 0 | 1 per mile flown | CHOOSE | ✅ |
| FL-A-03 | Award + **price paid** | 0 | **1 per 20 points redeemed** | CHOOSE | ✅ |
| FL-A-04 | Award + **segment** | 0 | 500 per segment | CHOOSE | ✅ |
| FL-A-05 | Partner awards booked through Alaska/Hawaiian follow FL-A-01…04. Awards booked through another program earn nothing. | — | — | AIR, TERMS | ✅ |
| FL-A-06 | Elite bonus on awards = 0 (it applies to base **points**, which are 0 on awards). | 0 | — | FAQ, TERMS | ✅ |

## D. Elite status bonus

| ID | Rule | Source | ✓ |
|---|---|---|---|
| FL-E-01 | Bonus on **base points from flights** under **all three** methods: Silver **+25%**, Gold **+50%**, Platinum **+100%**, Titanium **+150%**. *(BIZ table confirms for price paid: Silver = 5× + 1.25×.)* | FAQ, BIZ | ✅ |
| FL-E-02 | The elite bonus is **redeemable points only**; it does **not** count as SP. ("Status bonus points are applied to base points earned only… do not count toward future Atmos Rewards status qualification.") | TERMS | ✅ |
| FL-E-03 | Partner % chart flights: the elite bonus applies to the chart's **Base** column only, not its class-of-service Bonus column. | P2027, TERMS | ✅ |
| FL-E-04 | **Trip status:** the milestone rewards "Try Atmos Silver for a trip" (10K) and "Try Atmos Gold for a trip" (30K), or a status gifted by another member ("Gift Atmos Silver/Gold for a trip"), give that status for **14 days**. Flights in that window earn that tier's elite bonus (FL-E-01). Set per flight. | TERMS ("you will receive the indicated Atmos Rewards status for 14 days"), BEN | ✅ |

## E. Partner airlines

| ID | Condition | Points | SP | Source | ✓ |
|---|---|---|---|---|---|
| FL-PT-01 | Partner flight on **027** stock (booked via alaskaair.com / Hawaiian / app — incl. Breeze, ITA, Singapore) | member's choice | member's choice | P2027, AIR | ✅ |
| FL-PT-02 | **American Airlines** on **001** stock (booked with AA) | member's choice; price paid = 5/$ of base fare + carrier surcharges | same | P2027, TERMS | ✅ |
| FL-PT-03 | Any other stock (booked elsewhere) + **distance** | 1 per mile | 1 per mile | P2027 | ✅ |
| FL-PT-04 | Any other stock + **segment** | 500 per segment | 500 per segment | P2027 | ✅ |
| FL-PT-05 | Any other stock + **price paid** ⇒ % of distance by cabin (table below). Never 5/$. | see table | see table | P2027, TERMS | ✅ |
| FL-PT-06 | **Korean Air** booked on a partner site | **0** | **0** | FLT | ✅ |
| FL-PT-07 | **STARLUX** or **Philippine Airlines** booked on a partner site | earns normally | **0** | P2027 | ✅ |
| FL-PT-08 | Partner list — oneworld: American, British Airways, Cathay Pacific, Fiji Airways, Finnair, Iberia, Japan Airlines, Malaysia Airlines, Oman Air, Qantas, Qatar Airways, Royal Air Maroc, Royal Jordanian, SriLankan. Global: Aer Lingus, Air Tahiti Nui, Condor, GOL, Hainan, Icelandair, Korean Air, Philippine Airlines, STARLUX. Regional: Air Rarotonga, Air Tahiti, Aleutian Airways, Bahamasair, Cape Air, Contour, Jetstar, Mokulele, Porter, Southern Airways Express. | — | — | AIR | ✅ |

**FL-PT-05 partner % chart** (other ticket stock + price paid), percent of actual distance:

| Cabin | Base pts | Class bonus pts | Total pts | SP |
|---|---|---|---|---|
| International Business/First | 100% | 150% | 250% | 250% |
| Domestic Business/First | 100% | 50% | 150% | 150% |
| Premium Economy | 100% | 0% | 100% | 100% |
| Economy | 50% | 0% | 50% | 50% |
| Discount Economy | 25% | 0% | 25% | 25% |

## F. Atmos Communities

| ID | Rule | Points | SP | Source | ✓ |
|---|---|---|---|---|---|
| COM-HK-01 | **Huakaʻi by Hawaiian**: flights **between the Hawaiian Islands**, any earn choice, from 1/1/2027 | +50% of base | +50% of base | HK, COMM | ✅ |
| COM-HK-02 | Huakaʻi: inter-island = both airports in Hawaiʻi (HNL, OGG, KOA, LIH, ITO, MKK, LNY, JHM). | — | — | HK | ✅ |
| COM-HK-03 | Huakaʻi: Foodland Maikaʻi → Atmos redemptions earn 3× (e.g. 1,000 Maikaʻi → 3,000 pts), max **3,000 bonus pts per calendar year**; normal rate after the cap. | 3× | — | HK | ✅ |
| COM-GL-01 | **Global Locals**: any flight (partners included) that **starts and/or ends outside the US**, credited to Atmos. Award flights eligible. | +0 | **+10% of flight SP** | GL, COMM | ✅ |
| COM-GL-02 | Global Locals multiplier is **SP only**, never redeemable points. | 0 | — | GL | ✅ |
| COM-GL-03 | Global Locals: applied per international **leg** (domestic legs on the same itinerary don't get it); posts as a separate activity line. | — | — | 🟡 FlyerTalk member reports, NerdWallet | 🟡 |
| COM-GL-04 | Global Locals: points **transferred in** from eligible loyalty partners earn **1 SP per 25 base points** deposited; promotional transfer bonuses excluded; no cap. | — | 1 per 25 | GL (rate, no cap); 🟡 OMAAT (base-only) | ✅ |
| COM-FOTG-01 | **Families on the Go**: 20% of points redeemed for award seats of **children 12 and under** returned within 24 h after travel. Taxes/fees excluded. Applies to Alaska, Hawaiian, Horizon, SkyWest and partner awards. Member must be in the Community at time of travel. | +20% back | — | FOTG | ✅ |
| COM-NONE-01 | Club 49, Culinary Journeys and Active Escapes have **no flight earning multiplier** (only the challenge below). | — | — | C49, CJ, AE | ✅ |

### Bonus Points Challenge (every Community)

| ID | Rule | Source | ✓ |
|---|---|---|---|
| COM-BPC-01 | Each Community has **10 curated destinations**; the *n*-th **unique** destination visited pays per the schedule below. Total **10,000 pts + 10,000 SP**. Challenge runs through **12/31/2027**. | GL, FOTG, C49, CJ, AE, HK | ✅ |
| COM-BPC-02 | **Saver fares and award flights count** for the challenge (even though Saver earns nothing otherwise). Alaska, Hawaiian and eligible partner flights credited to Atmos qualify. | same | ✅ |
| COM-BPC-03 | Layovers count; one trip can tick multiple destinations; each destination counts **once**. | same | ✅ |
| COM-BPC-04 | Must be a Community member on the **travel date**. Switching Communities keeps earned points but resets the destination count. | same | ✅ |
| COM-BPC-07 | A flight counts only if it is **credited to Atmos Rewards**: Korean Air booked on a partner site (can't earn Atmos) and awards booked with another program's miles don't count. Saver fares do (COM-BPC-02). | GL, FOTG, C49, CJ, AE, HK ("the flight earning to Atmos Rewards rather than another airline's loyalty program") | ✅ |
| COM-BPC-05 | First member in each Community to finish all 10 wins **100,000 bonus points** (contest; not modeled as earnings). | same | ✅ |

**Schedule (pts and SP are equal):**

| Destination # | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | **Total** |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Points / SP | 100 | 200 | 300 | 400 | 500 | 750 | 1,000 | 1,250 | 2,500 | 3,000 | **10,000** |

**COM-BPC-06 — 2026–2027 destination lists:**

| Community | Destinations |
|---|---|
| Global Locals | NRT, SYD, DOH, CMN, LHR, HKG, KUL, AMM, HEL, MAD |
| Families on the Go | MCO, SAN, JFK, ATL, NRT, LGB, CUN, IAH, YVR, ICN |
| Club 49 | PHX, KOA, SBA, PVR, LIR, LAS, PSP, FLL, SJD, SYD |
| Culinary Journeys | NRT, JFK, LAX, ORD, DEN, LHR, SFO, DCA, MIA, AUS |
| Active Escapes | BZN, FCA, SLC, PSP, CLE, JAC, PHX, FAT, KOA, NAN |
| Huakaʻi by Hawaiian | HNL, HND, LNY, LIH, MKK, ITO, OGG, SYD, LAS, KOA |

## G. Credit & debit cards

Card SP are earned per **dollar of net purchases** (excludes fees incl. annual fee, returns, cash advances, balance transfers). **Bonus categories do not earn extra SP.** SP post monthly for the prior month. Unaffected by earn choice. [SPG, TERMS, CHOOSE]

| ID | Card (issuer · fee) | Points | SP | Extras | Source | ✓ |
|---|---|---|---|---|---|---|
| CC-ASC-01 | **Atmos Ascent Visa Signature** (BofA · $95) | 3× Alaska/Hawaiian purchases; **2× gas, EV charging, local transit, cable, select streaming**; 1× other | 1 per $3, no cap | $99 Companion Fare on anniversary after $6,000/yr spend | ASC, SPG | ✅ |
| CC-SUM-01 | **Atmos Summit Visa Infinite** (BofA · $395) | 3× dining, foreign transactions, Alaska/Hawaiian; 1× other | **1 per $2**, no cap | **+10,000 SP each account anniversary**; 25K Global Companion Award yearly; 100K GCA after $60K/yr | SUM, SPG | ✅ |
| CC-BIZ-01 | **Atmos Visa Business** (BofA · **$195**) | **10× flights via Atmos for Business**; 3× Alaska/Hawaiian; **2× dining**; 1× other | 1 per $3, no cap | **+10,000 SP at $100K** and **again at $200K** spend per card-anniversary year | BIZ, SPG | ✅ |
| CC-HAWE-01 | **Hawaiian Airlines World Elite Mastercard** (Barclays) | 3× Hawaiian/Alaska; 2× gas, dining, grocery; 1× other | 1 per $3, no cap | $100-off companion discount yearly | HAWE, SPG | ✅ |
| CC-HAWEB-01 | **Hawaiian Airlines World Elite Business Mastercard** (Barclays) | 3× Hawaiian/Alaska; 2× gas, dining, office supply; 1× other | 1 per $3, no cap | Anniversary bonus: **20,000 pts** at $50,000–$99,999 spend; **40,000 pts** at $100,000+ | HAWEB, SPG | ✅ |
| CC-BOH-01 | **Bankoh Hawaiian Airlines Visa Debit** (Bank of Hawaii) | 1 per $2, max **1,000 pts/month** | not listed ⇒ 0 | — | BOH | ✅ |
| CC-MULTI-01 | **More than one account of the same card** (e.g. two Summit cards): each card account earns status points on its own spend and gets its **own** anniversary benefit, so two Summits whose anniversaries fall in the same year give 2 × 10,000 SP. | SUM ("10,000 status points each year on their account anniversary" — per account); 🟡 cardholder reports (Points to Pictures, NextCard) | 🟡 |
| CC-BOA-01 | BofA cards (Ascent, Summit, Business) with an eligible BofA account: **+10% on all points from card purchases**. | +10% pts | — | — | ASC, SUM, BIZ | ✅ |
| CC-BILT-01 | Ascent & Summit: **3 pts per $1 of rent** paid through Bilt, up to **$50,000/yr**; card SP also earned on that rent. | 3/$ | card rate | — | EVD | ✅ |
| CC-DEBIT-01 | **Atmos Rewards Debit Card** (Cross River Bank · launching Q1 2027): earns pts & SP on purchases and on savings balances. | 🟡 1/$ on Alaska/Hawaiian, dining, rideshare; 0.5/$ other | 🟡 1 per $3 | Savings-balance rate TBA | DEBIT (existence); 🟡 AwardWallet, pre-launch reports (rates) | 🟡 |

## H. Non-air partners

| ID | Partner / activity | Points | SP | Source | ✓ |
|---|---|---|---|---|---|
| NA-SP-01 | **1 SP per $1** (excl. taxes, fees, tolls, tips): Lyft; Stays by Alaska/Hawaiian Vacations; Alaska/Hawaiian Vacation packages; Alaska/Hawaiian Car Rentals; Alaska Hawaiian Cruises. | — | 1/$ | SPG, HOTEL, CAR | ✅ |
| NA-SP-02 | **1 SP per 3 base points** (bonus/sign-up/promo points excluded): Shopping portal, Dining, GCI, Carrs/Safeway for U™ redemptions, Foodland Maikaʻi redemptions, e-Rewards, Opinion Terminal, 1-800-Flowers family, Teleflora, Laithwaites, Greenlight. | — | 1 per 3 base | SPG | ✅ |
| NA-SP-03 | **0 SP**: Avis/Budget booked outside Alaska/Hawaiian Car Rentals; IHG; Bilt / hotel / financial points transfers; purchased or gifted points; Diners Club; PayRewards; Rate. | — | 0 | SPG, EVD | ✅ |
| NA-SAF-01 | Sustainable Aviation Fuel contribution (standalone or while booking on alaskaair.com) | 0 | 1/$ | SPG | ✅ |
| NA-HOT-01 | Hotels / VRBO / vacation rentals booked via Alaska | 1/$ | 1/$ (NA-SP-01) | HOTEL | ✅ |
| NA-HOT-02 | Aspen Hotels (booked direct) | ≥5/$ (elites up to 12.5/$: +25/50/100/150%) | 1/$ | HOTEL | ✅ |
| NA-HOT-03 | Marriott 1–2/$ · Choice 250/stay · WorldHotels 250/stay · Coast 500/stay · Hilton Grand Vacations 7,500/stay · Rocketmiles 500–10,000/night · IHG up to 2/$ or 500/stay | as listed | 0 (not in SPG's 1/$ list; IHG explicitly 0) | HOTEL, SPG | ✅ |
| NA-CRU-01 | Alaska Hawaiian Cruises | 1/$ | 1/$ | HOTEL, SPG | ✅ |
| NA-LYFT-01 | Lyft (base fare only) | 2/$ everyday; 3/$ airport & elevated | 1/$ | CAR | ✅ |
| NA-CAR-01 | Avis / Budget per qualifying rental — **highest applicable rate only**: member 500 · Atmos cardholder 750 · Silver/Gold 1,000 · Platinum/Titanium 1,250 ("up to 1,250" is official) | per rental | 1/$ if booked via Alaska/Hawaiian Car Rentals, else 0 | CAR (cap); 🟡 The Points Guy, WalletHub (split) | 🟡 |
| NA-DIN-01 | Atmos Rewards Dining 2027: opted **out** of email 1 pt per $2 · opted **in** 3/$ · VIP (earned in 2026) 5/$ through June 2027 · activity-based rate from mid-2027 (user-entered). Includes food, drinks, tax, tip. +500 pts sign-up bonus after $30 in first 30 days (bonus ⇒ no SP). | per tier | 1 per 3 base | EVD (up to 5/$, SP); 🟡 PointsYeah, Doctor of Credit, The Points Party (tiers) | 🟡 |
| NA-SHOP-01 | Shopping portal: rate varies by retailer (user-entered); stacks with card earn. | varies | 1 per 3 base | EVD, SPG | ✅ |
| NA-GCI-01 | GCI enrolled residential & small-business plans | **1/$** | **1 per 3 pts** | EVD, SPG | ✅ |
| NA-FOOD-01 | Foodland: 1 Maikaʻi/$ ⇒ 250 Maikaʻi = 200 pts or 1,000 = 1,000 pts; +300 pts on a $100+ transaction | as listed | 1 per 3 base | EVD, SPG | ✅ |
| NA-MISC-01 | 1-800-Flowers family 25/$ (code AKA4) · Teleflora 10/$ · Laithwaites 3,000 first case, 1,000 per club case, 3/$ non-club · Opinion Terminal 400 first survey · e-Rewards 250 first survey · Greenlight up to 6,000 | as listed | 1 per 3 base (bonuses excluded) | EVD, SPG | ✅ |
| NA-XFER-01 | Points transfers (Bilt 1:1, Marriott, PayRewards 1:1, Diners Club 1:1) | as converted | 0 (except Global Locals, COM-GL-04) | EVD, SPG, GL | ✅ |

## I. Status tiers & milestones

| ID | Rule | Source | ✓ |
|---|---|---|---|
| ST-01 | Thresholds (calendar-year SP): **Silver 20,000 · Gold 40,000 · Platinum 80,000 · Titanium 135,000**. | BEN | ✅ |
| ST-02 | SP count by **activity date** (not posting date) and reset to 0 on Jan 1. Status earned is valid the rest of that year, the following year, and through Jan 31 of the year after. | SPG, TERMS | ✅ |
| ST-03 | Milestones at 10K, 20K, 30K, 40K, 55K, 80K, 95K, 125K, 135K, 150K, 200K, 250K SP. | BEN | ✅ |
| ST-04 | 2027 milestone changes: 10K bonus option 750 → **500** pts; 30K bonus 2,500 → **2,000** pts and discount code $25 → **$50**; 55K upgrade certificates up to 4 → **up to 2**; 125K and 150K benefit sets **swap**; Wi-Fi passes/subscriptions **retired**. | U27 | ✅ |
| ST-05 | Milestone bonus points are redeemable only (not SP). Rollover SP selected at a milestone are deposited in the first month of the next program year. | TERMS | ✅ |

## J. Balances & projections (calculator feature)

| ID | Rule | ✓ |
|---|---|---|
| BAL-01 | Projected points balance = current points balance (user input) + all estimated points (flights incl. elite & community bonuses, challenge, cards, partners, FOTG rebate). | ⚪ |
| BAL-02 | Projected SP = SP earned so far this year (input) + rollover SP (input) + all estimated SP. | ⚪ |
| BAL-03 | Current tier, next tier and next milestone are computed from projected SP (ST-01, ST-03). | ⚪ |

## K. Modeling assumptions (no source either way)

| ID | Assumption | Why | ✓ |
|---|---|---|---|
| A-BONUS-BASE | Elite, Huakaʻi and Global Locals bonuses are each computed on the **base**, never compounded on each other. | TERMS: status bonus "applied to base points earned only." | ⚪ |
| A-HK-AWARD | Huakaʻi +50% applies to the **SP** of inter-island **award** flights (award points are 0). | HK: "No matter how you choose to earn… points and status points"; awards earn SP under every choice. | ⚪ |
| A-ROUND | Each component is rounded **per segment** with standard rounding (`Math.round`). Price-paid award SP (1/20) uses `Math.floor`. | No rounding rule is published. | ⚪ |
| A-CARRS | Carrs/Safeway for U™ redemptions earn SP (1 per 3 base pts). | SPG's eligibility table lists it as eligible; EVD's tile says "not eligible". The detailed table wins. | ⚪ |
| A-PRORATE | Without per-segment fare data, a multi-segment price-paid ticket is prorated **by segment distance**. | TERMS says "prorated" but not the basis. | ⚪ |
| A-INTL-TERR | US territories (PR, GU, VI, AS, MP) count as **inside** the US for Global Locals. | GL says "outside the United States"; territories aren't addressed. | ⚪ |
| A-BOH-CAP | The Bankoh debit card's 1,000 pts/month cap is applied as 12,000 pts/year (annual spend is entered, not monthly). | Calculator takes annual spend. | ⚪ |
| A-BOA-RENT | The BofA 10% bonus also applies to Bilt rent points earned with the card ("all points earned from card purchases"). | Rent paid with the card is a card purchase. | ⚪ |
| A-BPC-BASIC | Partner Basic Economy flights credited to Atmos count for the challenge, like Saver fares (they earn 0 but are still credited). | Alaska explicitly includes Saver; Basic isn't mentioned either way. | ⚪ |
| A-RT-PRICE | On a **round-trip** flight row under **price paid**, the fare and points redeemed entered are the **round-trip totals**, so they are not doubled. Distance, segment and partner % chart earnings still double. | Round-trip tickets are priced as one total; doubling it would count the fare twice. | ⚪ |
| A-TRIPS | A flight row can be flown **several times** (e.g. SEA→CLE round trip ×5). Each trip earns the same as one; under price paid the fare is **per trip** (A-RT-PRICE still applies within a trip). Trips are dated by the chosen frequency (weekly, every 2 weeks, monthly, all on one date, or spread evenly to Dec 31); trips that fall outside the plan year don't count. | Status points reset every Jan 1; a repeat count saves entering the same flight many times. | ⚪ |
| A-COMPLETED | A trip dated **before today** is completed. If the member entered their **status points so far** (or points balance), completed trips are assumed to already be in it and aren't added again; if not, they count toward the estimate. | Avoids double counting flights already credited to the account. | ⚪ |
| A-TIMELINE | The month-by-month timeline adds dated trips in their month and spreads everything without a date (undated flights, cards, partners, Community bonuses) evenly from the current month to December. Tier crossings are shown to the month; December equals the year-end projection. | Card and partner earnings have no dates in the calculator. | ⚪ |
| A-CHALLENGE-PRIOR | Challenge destinations **already flown this year** (taken from an imported 2027 Points Activity file) count toward position in the schedule, but aren't added again as new earnings. | Schedule is cumulative by count; those bonuses are already in the member's balance. | ⚪ |
| A-CHALLENGE-PLANNED | Challenge destinations the member taps as **planned** (not entered as flights) earn their schedule reward in the estimate, after any already-credited ones. | Lets members plan the challenge without entering every flight. | ⚪ |

### Informational rules (true, but nothing to compute)

These IDs are listed in the coverage test's `INFORMATIONAL` allowlist instead of having a calculation test:
MEM-03 (change once/year), FL-X-05 (cancelled / credited elsewhere), ST-02 (activity-date counting & validity), ST-05 (milestone bonus points aren't SP), COM-BPC-04 (switching resets progress), COM-BPC-05 (100K contest prize).

---

## Worked examples (become test fixtures)

Distances are fixed inputs, not airport lookups, so the numbers are exact.

| ID | Scenario | Expected points | Expected SP |
|---|---|---|---|
| EX-01 | SEA→LAX 954 mi, Main cash, base fare $200, no status — distance | 954 | 954 |
| EX-02 | Same — price paid | 1,000 | 1,000 |
| EX-03 | Same — segment | 500 | 500 |
| EX-04 | Same, **Saver** — any method | 0 | 0 |
| EX-05 | Same, Gold — segment | 750 | 500 |
| EX-06 | Same, Titanium — price paid | 2,500 | 1,000 |
| EX-07 | SEA→PDX 129 mi, First cash — distance (no 500 minimum, no First bonus) | 129 | 129 |
| EX-08 | $200 fare + $60 Premium Class seat + $25 bag fee + $30 taxes — price paid | 1,300 | 1,300 |
| EX-09 | Award SEA→LHR 4,800 mi, 60,000 pts redeemed — distance / price paid / segment | 0 / 0 / 0 | 4,800 / 3,000 / 500 |
| EX-10 | HNL→OGG 100 mi cash, Huakaʻi — segment | 750 | 750 |
| EX-11 | HNL→OGG 100 mi cash, Huakaʻi + Gold — segment | 1,000 | 750 |
| EX-12 | SEA→LHR 4,800 mi award, Global Locals — distance | 0 | 5,280 |
| EX-13 | Qatar booked on qatarairways.com (stock ≠ 027/001), Economy 7,000 mi — price paid | 3,500 | 3,500 |
| EX-14 | Same, International Business, Platinum — price paid | 17,500 + 7,000 = 24,500 | 17,500 |
| EX-15 | Same Qatar Economy — distance / segment | 7,000 / 500 | 7,000 / 500 |
| EX-16 | Korean Air booked on koreanair.com — any method | 0 | 0 |
| EX-17 | STARLUX booked on starlux-airlines.com, Economy 6,500 mi — distance | 6,500 | 0 |
| EX-18 | Challenge: 4 unique destinations visited | 1,000 | 1,000 |
| EX-19 | Challenge: 10 destinations | 10,000 | 10,000 |
| EX-20 | Summit: $20,000 spend ($5,000 dining, rest other), BofA bonus, anniversary | (15,000 + 15,000) × 1.1 = 33,000 | 10,000 + 10,000 = 20,000 |
| EX-21 | Business card: $120,000 spend all "other" | 120,000 | 40,000 + 10,000 = 50,000 |
| EX-22 | Hawaiian World Elite Business: $60,000 other spend | 60,000 + 20,000 = 80,000 | 20,000 |
| EX-23 | Lyft $300 (all airport rides) | 900 | 300 |
| EX-24 | GCI $1,200/yr | 1,200 | 400 |
| EX-25 | Families on the Go: 2 kids' awards at 15,000 pts each | +6,000 back | 0 |
| EX-26 | Balances: 50,000 pts + 18,000 YTD SP; add SEA→JFK 2,421 mi distance cash | 52,421 projected | 20,421 projected ⇒ Silver |
