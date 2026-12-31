// Smoke tests: every screen renders without throwing for realistic inputs.
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  AIRLINES,
  CARDS,
  COMMUNITIES,
  calcCard,
  calcNonAir,
  calculateAll,
  newBalances,
  newCardSpend,
  newNonAirSpend,
  type EarnChoice,
  type FareType,
  type FlightSegment,
  type Member,
} from '../../engine';
import AtmosCalculator from '../AtmosCalculator';
import CardSpendingInputs from '../CreditCardCalculator/CardSpendingInputs';
import CommunityBonuses from '../CommunityBonuses/CommunityBonuses';
import FlightLegRow from '../FlightCalculator/FlightLegRow';
import FlightCalculator from '../FlightCalculator/FlightCalculator';
import { newLeg } from '../FlightCalculator/flightLeg';
import PartnerEarnings from '../PartnerEarnings/PartnerEarnings';
import EarningMethodSelector from '../shared/EarningMethodSelector';
import StatusProgressBar from '../StatusProgressBar/StatusProgressBar';
import Timeline from '../Timeline/Timeline';

const noop = () => {};

/** Full per-row flight result (trips, dates, completed split) via the engine. */
function planned(leg: FlightSegment, member: Member, asOf?: string, balances = newBalances()) {
  return calculateAll({ member, segments: [leg], cards: [], nonAir: newNonAirSpend(), challengeAlreadyVisited: 0, kidsAwardPointsRedeemed: 0, balances, asOf }).flights[0];
}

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

  it('renders the status timeline with the month each tier is reached', () => {
    const m = { earnChoice: 'distance' as const, elite: 'none' as const, community: 'none' as const };
    const summary = calculateAll({
      member: m,
      segments: [{ ...newLeg(), distanceOverride: 25000, date: '2027-05-10' }],
      cards: [],
      nonAir: newNonAirSpend(),
      challengeAlreadyVisited: 0,
      kidsAwardPointsRedeemed: 0,
      balances: newBalances(),
    });
    const html = renderToString(<Timeline summary={summary} />).replaceAll('<!-- -->', '');
    expect(html).toContain('Status timeline');
    expect(html).toContain('Silver in May');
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
          const result = planned(leg, { earnChoice, elite: 'gold', community: 'globalLocals' });
          const html = renderToString(<FlightLegRow leg={leg} result={result} index={0} earnChoice={earnChoice} memberElite="none" open onToggle={noop} onDuplicate={noop} onChange={noop} onRemove={noop} />);
          expect(html).toContain(airline.name);
          // Cabin is up front only when it changes earnings (price paid, booked elsewhere);
          // otherwise it sits behind "More options".
          if (earnChoice === 'price' && fareType === 'cash' && stock === 'other') expect(html).toContain('>Cabin<');
          if (stock !== 'other' || earnChoice !== 'price') expect(html).not.toContain('>Cabin<');
          expect(html).toContain('More options');
          // Extras are hidden by default
          for (const hidden of ['Status on this flight', '>Note<']) expect(html).not.toContain(hidden);
          // Collapsed view shows the route on one line
          const compact = renderToString(<FlightLegRow leg={leg} result={result} index={0} earnChoice={earnChoice} memberElite="none" open={false} onToggle={noop} onDuplicate={noop} onChange={noop} onRemove={noop} />);
          expect(compact).toContain('SEA → NRT');
          expect(compact).not.toContain('Booked through');
        }
      });
    }
  }

  it('shows date, ×N, a Completed/Upcoming badge and the note on collapsed rows', () => {
    const m = { earnChoice: 'distance' as const, elite: 'none' as const, community: 'none' as const };
    const leg = { ...newLeg(), origin: 'SEA', destination: 'CLE', roundTrip: true, date: '2027-02-10', repeat: { times: 5, every: 'spread' as const }, note: 'Client visits' };
    const upcoming = renderToString(<FlightLegRow leg={leg} result={planned(leg, m, '2027-01-05')} index={0} earnChoice="distance" memberElite="none" open={false} onToggle={noop} onDuplicate={noop} onChange={noop} onRemove={noop} />).replaceAll('<!-- -->', '');
    expect(upcoming).toContain('×5');
    expect(upcoming).toContain('Feb 10');
    expect(upcoming).toContain('Upcoming');
    expect(upcoming).toContain('Client visits');
    expect(upcoming).toContain('Duplicate flight');
    const done = renderToString(<FlightLegRow leg={{ ...leg, repeat: undefined }} result={planned({ ...leg, repeat: undefined }, m, '2027-03-01')} index={0} earnChoice="distance" memberElite="none" open={false} onToggle={noop} onDuplicate={noop} onChange={noop} onRemove={noop} />);
    expect(done).toContain('Completed');
    const open = renderToString(<FlightLegRow leg={leg} result={planned(leg, m)} index={0} earnChoice="distance" memberElite="none" open onToggle={noop} onDuplicate={noop} onChange={noop} onRemove={noop} />);
    expect(open).toContain('How often');
    // A note is set, so More options opens on its own and shows it
    expect(open).toContain('Fewer options');
    expect(open).toContain('>Note<');
    expect(open).toContain('Client visits');
  });

  it('renders the compact earning-method picker', () => {
    const html = renderToString(<EarningMethodSelector value="distance" onChange={noop} />);
    for (const s of ['1 pt / mile', '5 pts / $1', '500 / flight', 'What’s the difference?']) expect(html).toContain(s);
  });

  it('Partners: only chosen categories (or ones with values) show their inputs', () => {
    const m = { earnChoice: 'distance' as const, elite: 'none' as const, community: 'none' as const };
    const empty = newNonAirSpend();
    const blank = renderToString(<PartnerEarnings spend={empty} result={calcNonAir(empty, m, true)} carRentalPointsPerRental={750} community="none" onChange={noop} />);
    expect(blank).toContain('Which partners do you use?');
    expect(blank).not.toContain('<input');
    const lyft = { ...empty, lyftAirportDollars: 300 };
    const some = renderToString(<PartnerEarnings spend={lyft} result={calcNonAir(lyft, m, true)} carRentalPointsPerRental={750} community="none" onChange={noop} />);
    expect(some).toContain('<input');
  });

  it('renders the flight list toolbar (filter, sort, search, group by month)', () => {
    const m = { earnChoice: 'distance' as const, elite: 'none' as const, community: 'none' as const };
    const legs = [
      { ...newLeg(), origin: 'SEA', destination: 'BOI', date: '2027-03-01' },
      { ...newLeg(), origin: 'SEA', destination: 'LAX', date: '2027-01-15' },
    ];
    const results = legs.map((l) => planned(l, m));
    const html = renderToString(<FlightCalculator legs={legs} results={results} earnChoice="distance" memberElite="none" onChange={noop} />);
    for (const s of ['Upcoming', 'Completed', 'No date', 'Soonest first', 'Group by month', 'Search airport']) expect(html).toContain(s);
    // grouped by month, January before March
    expect(html.indexOf('January')).toBeGreaterThan(-1);
    expect(html.indexOf('January')).toBeLessThan(html.indexOf('March'));
  });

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
    const result = planned(leg, { earnChoice: 'price', elite: 'none', community: 'none' });
    expect(result.points).toBe(2000);
    const text = renderToString(
      <FlightLegRow leg={leg} result={result} index={0} earnChoice="price" memberElite="none" open onToggle={noop} onDuplicate={noop} onChange={noop} onRemove={noop} />,
    ).replaceAll('<!-- -->', '');
    expect(text).toContain('Fare before taxes (round-trip total)');
    expect(text).not.toContain('not doubled');
  });

  it('shows one fare box that includes surcharges, and paid seats only where they earn (FL-P-02)', () => {
    const m = { earnChoice: 'price' as const, elite: 'none' as const, community: 'none' as const };
    const row = (leg: FlightSegment & { airlineId: string }) =>
      renderToString(<FlightLegRow leg={leg} result={planned(leg, m)} index={0} earnChoice="price" memberElite="none" open onToggle={noop} onDuplicate={noop} onChange={noop} onRemove={noop} />);
    // Older saved flight with separate fields: the box shows the combined eligible amount
    const alaska = { ...newLeg(), origin: 'SEA', destination: 'LAX', baseFare: 200, carrierSurcharges: 40, paidSeatsUpgrades: 60 };
    expect(planned(alaska, m).points).toBe(1500);
    const html = row(alaska);
    expect(html).toContain('value="300"');
    expect(html).toContain('paid seats or upgrades');
    expect(html).not.toContain('>Carrier surcharges');
    // American on an AA ticket: seats don't earn, so they aren't included
    const aa = { ...alaska, airlineId: 'american-airlines', carrier: 'american' as const, ticketStock: '001' as const };
    const aaHtml = row(aa);
    expect(aaHtml).toContain('value="240"');
    expect(aaHtml).not.toContain('paid seats');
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
