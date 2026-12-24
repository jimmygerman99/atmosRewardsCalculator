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
  it('renders the full calculator with default state', () => {
    const html = renderToString(<AtmosCalculator />);
    expect(html).toMatch(/Atmos Rewards .*Calculator/);
    expect(html).toContain('Your Atmos profile');
    expect(html).toContain('Your 2027 outlook');
    expect(html).toContain('How 2027 earning works');
    expect(html).toContain('Import your Atmos points activity');
    expect(html).toContain('Atmos Community');
    expect(html).toContain('My Account');
    expect(html).toMatch(/Flight (<!-- -->)?1/);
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
          const html = renderToString(<FlightLegRow leg={leg} result={result} index={0} earnChoice={earnChoice} onChange={noop} onRemove={noop} />);
          expect(html).toContain(airline.name);
          if (fareType === 'cash' || fareType === 'award') expect(html).toContain('Cabin');
        }
      });
    }
  }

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
          tappedCredited={false}
          onTappedCredited={noop}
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
