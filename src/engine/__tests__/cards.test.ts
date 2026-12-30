import { describe, expect, it } from 'vitest';
import { CARD_MAP, calcCard, calculateAll, newBalances, newCardSpend, newNonAirSpend, type CardSpend } from '../index';

function spend(cardId: string, partial: Partial<CardSpend> = {}): CardSpend {
  return { ...newCardSpend(cardId), includeAnniversary: false, ...partial };
}

describe('G. Credit & debit cards', () => {
  it('CC-ASC-01: Ascent — 3× Atmos, 2× gas/EV/local transit/cable/streaming, 1× other; 1 SP per $3', () => {
    const card = CARD_MAP.ascent;
    expect(card.annualFee).toBe(95);
    expect(card.categories.find((c) => c.id === 'everyday')?.label).toMatch(/local transit/);
    const r = calcCard(card, spend('ascent', { categorySpend: { atmosPurchases: 1000, everyday: 2000 }, otherSpend: 3000 }));
    expect(r.points).toBe(3000 + 4000 + 3000);
    expect(r.statusPoints).toBe(2000); // $6,000 / 3 — bonus categories earn no extra SP
  });

  it('CC-SUM-01: Summit — 3× dining/foreign/Atmos, 1 SP per $2, +10,000 SP on anniversary', () => {
    const card = CARD_MAP.summit;
    expect(card.annualFee).toBe(395);
    const s = spend('summit', { categorySpend: { diningForeign: 1000, atmosPurchases: 1000 }, otherSpend: 2001 });
    expect(calcCard(card, s)).toMatchObject({ points: 8001, statusPoints: 2000 });
    expect(calcCard(card, { ...s, includeAnniversary: true }).statusPoints).toBe(12000);
  });

  it('CC-BIZ-01: Business — $195, 10× Atmos for Business, 3× Atmos, 2× dining; +10K SP at $100K and $200K', () => {
    const card = CARD_MAP.business;
    expect(card.annualFee).toBe(195);
    const s = spend('business', { categorySpend: { atmosForBusiness: 1000, atmosPurchases: 1000, dining: 1000 } });
    expect(calcCard(card, s).points).toBe(10000 + 3000 + 2000);
    expect(calcCard(card, spend('business', { otherSpend: 99_999 })).statusPoints).toBe(33333);
    expect(calcCard(card, spend('business', { otherSpend: 100_000 })).statusPoints).toBe(33333 + 10000);
    expect(calcCard(card, spend('business', { otherSpend: 210_000 })).statusPoints).toBe(70000 + 20000);
  });

  it('CC-HAWE-01: Hawaiian World Elite — 3× / 2× gas, dining, grocery / 1×; 1 SP per $3', () => {
    const r = calcCard(CARD_MAP['hawaiian-wemc'], spend('hawaiian-wemc', { categorySpend: { atmosPurchases: 300, gasDiningGrocery: 300 }, otherSpend: 300 }));
    expect(r).toMatchObject({ points: 1800, statusPoints: 300 });
  });

  it('CC-HAWEB-01: Hawaiian Business — anniversary 20K pts at $50K–$99,999, 40K at $100K+', () => {
    const card = CARD_MAP['hawaiian-wemc-business'];
    const at = (amt: number) => calcCard(card, spend(card.id, { otherSpend: amt, includeAnniversary: true })).anniversaryBonusPoints;
    expect(at(49_999)).toBe(0);
    expect(at(50_000)).toBe(20_000);
    expect(at(99_999)).toBe(20_000);
    expect(at(100_000)).toBe(40_000);
    expect(calcCard(card, spend(card.id, { categorySpend: { gasDiningOffice: 300 } })).points).toBe(600);
  });

  it('CC-BOH-01: Bankoh debit — 1 pt per $2, no SP, max 1,000 pts/month', () => {
    const card = CARD_MAP['bankoh-debit'];
    expect(calcCard(card, spend(card.id, { otherSpend: 10_000 }))).toMatchObject({ points: 5000, statusPoints: 0 });
  });

  it('CC-BOA-01: +10% on all card points with an eligible BofA account — BofA cards only', () => {
    const s = { otherSpend: 10_000, boaPreferred: true };
    expect(calcCard(CARD_MAP.ascent, spend('ascent', s))).toMatchObject({ boaBonusPoints: 1000, points: 11000 });
    expect(calcCard(CARD_MAP.business, spend('business', s)).boaBonusPoints).toBe(1000);
    expect(calcCard(CARD_MAP['hawaiian-wemc'], spend('hawaiian-wemc', s)).boaBonusPoints).toBe(0);
    expect(calcCard(CARD_MAP.ascent, spend('ascent', { otherSpend: 10_000 })).boaBonusPoints).toBe(0);
  });

  it('CC-BILT-01: Ascent/Summit earn 3× on Bilt rent up to $50K, plus card SP on rent', () => {
    const r = calcCard(CARD_MAP.ascent, spend('ascent', { biltRent: 30_000 }));
    expect(r).toMatchObject({ points: 90_000, statusPoints: 10_000 });
    const over = calcCard(CARD_MAP.summit, spend('summit', { biltRent: 60_000 }));
    expect(over.points).toBe(150_000 + 10_000);
    expect(calcCard(CARD_MAP['hawaiian-wemc'], spend('hawaiian-wemc', { biltRent: 30_000 })).points).toBe(30_000);
  });

  it('CC-DEBIT-01: Atmos debit (pre-launch estimate) — 1×/1×/0.5×, 1 SP per $3', () => {
    const card = CARD_MAP['atmos-debit'];
    expect(card.provisional).toBe(true);
    const r = calcCard(card, spend(card.id, { categorySpend: { atmosPurchases: 300, diningRideshare: 300 }, otherSpend: 600 }));
    expect(r).toMatchObject({ points: 900, statusPoints: 400 });
  });

  it('CC-MULTI-01: two Summit card accounts each earn their own SP and their own 10,000 anniversary SP', () => {
    const r = calculateAll({
      member: { earnChoice: 'distance', elite: 'none', community: 'none' },
      segments: [],
      cards: [
        { ...newCardSpend('summit'), instanceId: 'summit', otherSpend: 4000, includeAnniversary: true },
        { ...newCardSpend('summit'), instanceId: 'summit#2', otherSpend: 2000, includeAnniversary: true },
      ],
      nonAir: newNonAirSpend(),
      challengeAlreadyVisited: 0,
      kidsAwardPointsRedeemed: 0,
      balances: newBalances(),
    });
    expect(r.cards).toHaveLength(2);
    expect(r.cardTotal).toEqual({ points: 6000, statusPoints: 2000 + 1000 + 20000 });
    // 20,000 anniversary SP alone reaches Silver
    expect(r.projection.tier.tier).toBe('silver');
  });
});
