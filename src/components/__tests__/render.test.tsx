// Smoke tests: every screen renders without throwing for realistic inputs.
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  AIRLINES,
  CARDS,
  COMMUNITIES,
  calcCard,
  calcFlight,
  calcNonAir,
  calculateAll,
  newBalances,
  newCardSpend,
  newNonAirSpend,
  type EarnChoice,
  type FareType,
} from '../../engine';
import AtmosCalculator from '../AtmosCalculator';
import CardSpendingInputs from '../CreditCardCalculator/CardSpendingInputs';
import CommunityBonuses from '../CommunityBonuses/CommunityBonuses';
import FlightLegRow from '../FlightCalculator/FlightLegRow';
import { newLeg } from '../FlightCalculator/flightLeg';
import PartnerEarnings from '../PartnerEarnings/PartnerEarnings';
import StatusProgressBar from '../StatusProgressBar/StatusProgressBar';

const noop = () => {};

describe('UI smoke tests', () => {
  it('renders the homepage for a new visitor, with Start now', () => {
    const html = renderToString(<AtmosCalculator />);
    expect(html).toMatch(/Atmos Rewards .*Calculator/);
    expect(html).toContain('Start now');
    expect(html).toContain('How 2027 earning works');
    expect(html.replaceAll('<!-- -->', '')).not.toContain('Step 1 of 5');
  });

  it.each(['profile', 'flights', 'community', 'partners', 'cards'] as const)('renders the %s step with Back / Next', (step) => {
    const html = renderToString(<AtmosCalculator forceRoute={step} />);
    const text = html.replaceAll('<!-- -->', '');
    expect(text).toMatch(/Step [1-5] of 5/);
    expect(html).toContain('Your 2027 outlook');
    expect(text).toMatch(step === 'cards' ? /See my results/ : /Next: /);
    if (step === 'profile') expect(html).toContain('Import your Atmos points activity');
    if (step === 'community') expect(html).toContain('Atmos Community');
  });

  it('renders the one-page view with every section and the results', () => {
    const html = renderToString(<AtmosCalculator forceRoute="all" />);
    for (const title of ['About you', 'Flights', 'Atmos Community', 'Partners', 'Credit &amp; debit cards', 'Your 2027 estimate']) {
      expect(html).toContain(title);
    }
  });

  it('renders the results view with the recap and Edit links', () => {
    const html = renderToString(<AtmosCalculator forceRoute="results" />);
    expect(html).toContain('Your 2027 estimate');
    expect(html).toContain('Your answers');
    expect(html).toContain('href="#flights"');
  });

  const choices: EarnChoice[] = ['distance', 'price', 'segment'];
  const fares: FareType[] = ['cash', 'award', 'saver', 'basic'];
  for (const airline of AIRLINES.filter((a) => ['own', 'oneworld', 'global'].includes(a.group)).slice(0, 6).concat(AIRLINES.filter((a) => a.carrier !== 'partner'))) {
    for (const earnChoice of choices) {
      it(`renders a ${airline.name} flight row under ${earnChoice} for every fare type`, () => {
        for (const fareType of fares) {
          const stock = airline.group === 'own' ? '027' : airline.carrier === 'american' ? '001' : 'other';
          const leg = { ...newLeg(), airlineId: airline.id, carrier: airline.carrier, ticketStock: stock, fareType, origin: 'SEA', destination: 'NRT', baseFare: 900 } as const;
          const result = calcFlight(leg, { earnChoice, elite: 'gold', community: 'globalLocals' });
          const html = renderToString(<FlightLegRow leg={leg} result={result} index={0} earnChoice={earnChoice} memberElite="none" open onToggle={noop} onChange={noop} onRemove={noop} />);
          expect(html).toContain(airline.name);
          // Cabin is only asked when it can change earnings: price paid on a cash ticket
          if (earnChoice === 'price' && fareType === 'cash') expect(html).toContain('Cabin');
          if (earnChoice !== 'price') expect(html).not.toContain('>Cabin<');
          // Collapsed view shows the route on one line
          const compact = renderToString(<FlightLegRow leg={leg} result={result} index={0} earnChoice={earnChoice} memberElite="none" open={false} onToggle={noop} onChange={noop} onRemove={noop} />);
          expect(compact).toContain('SEA → NRT');
          expect(compact).not.toContain('Booked through');
        }
      });
    }
  }

  it('renders a second account of a card with its own label and remove button', () => {
    const card = CARDS.find((c) => c.id === 'summit')!;
    const spend = { ...newCardSpend('summit'), instanceId: 'summit#2' };
    const html = renderToString(
      <CardSpendingInputs card={card} spend={spend} result={calcCard(card, spend)} onChange={noop} instanceNumber={2} instanceCount={2} onAddAnother={noop} onRemoveInstance={noop} />,
    );
    const text = html.replaceAll('<!-- -->', '');
    expect(text).toContain('Card 2');
    expect(text).toContain('Remove this card');
    expect(text).toContain('Add another Summit');
  });

  it('labels price-paid inputs as the round-trip total on a round trip (A-RT-PRICE)', () => {
    const leg = { ...newLeg(), origin: 'SEA', destination: 'LAX', baseFare: 400, roundTrip: true };
    const result = calcFlight(leg, { earnChoice: 'price', elite: 'none', community: 'none' });
    expect(result.points).toBe(2000);
    const text = renderToString(
      <FlightLegRow leg={leg} result={result} index={0} earnChoice="price" memberElite="none" open onToggle={noop} onChange={noop} onRemove={noop} />,
    ).replaceAll('<!-- -->', '');
    expect(text).toContain('Base fare (round-trip total)');
    expect(text).toContain('not doubled');
  });

  it('renders inputs for every card', () => {
    for (const card of CARDS) {
      const spend = { ...newCardSpend(card.id), otherSpend: 120_000, boaPreferred: true };
      const html = renderToString(<CardSpendingInputs card={card} spend={spend} result={calcCard(card, spend)} onChange={noop} />);
      expect(html).toContain(card.name);
    }
  });

  it('renders the Community panel for every Community', () => {
    for (const c of COMMUNITIES) {
      const summary = calculateAll({
        member: { earnChoice: 'distance', elite: 'none', community: c.id },
        segments: [{ ...newLeg(), origin: 'SEA', destination: c.destinations[0] }],
        cards: [],
        nonAir: newNonAirSpend(),
        challengeAlreadyVisited: 2,
        kidsAwardPointsRedeemed: 30_000,
        balances: newBalances(),
      });
      const html = renderToString(
        <CommunityBonuses
          community={c.id}
          summary={summary}
          visitedManually={c.destinations.slice(1, 3)}
          onToggleVisited={noop}
          flownCodes={c.destinations.slice(3, 4)}
          kidsAwardPoints={30_000}
          onKidsAwardPoints={noop}
          transferredPoints={25_000}
          onTransferredPoints={noop}
        />,
      );
      expect(html).toContain(c.challengeName);
      expect(summary.challenge.count).toBe(3);
    }
  });

  it('renders partner earnings and the status bar', () => {
    const spend = { ...newNonAirSpend(), lyftAirportDollars: 300, gciDollars: 1200, diningDollars: 500 };
    const m = { earnChoice: 'distance' as const, elite: 'none' as const, community: 'huakai' as const };
    expect(renderToString(<PartnerEarnings spend={spend} result={calcNonAir(spend, m, true)} carRentalPointsPerRental={750} community="huakai" onChange={noop} />)).toContain('Lyft');
    for (const sp of [0, 19_999, 45_000, 140_000, 300_000]) {
      expect(renderToString(<StatusProgressBar statusPoints={sp} />)).toContain('Status Progress');
    }
  });
});
