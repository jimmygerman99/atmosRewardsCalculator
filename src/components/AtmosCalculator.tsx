import { useEffect, useMemo, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  CARD_MAP,
  COMMUNITY_MAP,
  calculateAll,
  challengeDestinationsVisited,
  compareCommunities,
  carRentalPointsPerRental,
  newBalances,
  newCardSpend,
  newNonAirSpend,
  type Balances,
  type CardSpend,
  type CommunityId,
  type EarnChoice,
  type EliteTier,
  type NonAirSpend,
} from '../engine';
import CollapsibleSection from './shared/CollapsibleSection';
import EliteStatusSelector from './shared/EliteStatusSelector';
import EarningMethodSelector from './shared/EarningMethodSelector';
import CommunitySelector from './shared/CommunitySelector';
import MyAccount from './MyAccount/MyAccount';
import FlightCalculator from './FlightCalculator/FlightCalculator';
import { isBlankLeg, legFromImported, newLeg, type FlightLeg } from './FlightCalculator/flightLeg';
import type { ImportedFlight } from '../import/atmosHistory';
import CommunityBonuses from './CommunityBonuses/CommunityBonuses';
import PartnerEarnings from './PartnerEarnings/PartnerEarnings';
import CardSelector from './CreditCardCalculator/CardSelector';
import CardSpendingInputs from './CreditCardCalculator/CardSpendingInputs';
import EarningsSummary from './CreditCardCalculator/EarningsSummary';
import StatusProgressBar from './StatusProgressBar/StatusProgressBar';
import SupportFooter from './SupportFooter/SupportFooter';
import Hero, { type Theme } from './Hero/Hero';
import HowItWorks from './HowItWorks/HowItWorks';
import Outlook, { MobileOutlookBar } from './Outlook/Outlook';
import { CardIcon, CommunityIcon, PartnersIcon, PlaneIcon } from './shared/Icons';

export default function AtmosCalculator() {
  const [elite, setElite] = useLocalStorage<EliteTier>('elite', 'none');
  const [earnChoice, setEarnChoice] = useLocalStorage<EarnChoice>('earnChoice', 'distance');
  const [community, setCommunity] = useLocalStorage<CommunityId>('community', 'none');
  const [balances, setBalances] = useLocalStorage<Balances>('balances', newBalances());
  const [legs, setLegs] = useLocalStorage<FlightLeg[]>('legs', [newLeg()]);
  const [selectedCardIds, setSelectedCardIds] = useLocalStorage<string[]>('selectedCardIds', []);
  const [spendMap, setSpendMap] = useLocalStorage<Record<string, CardSpend>>('spendMap', {});
  const [nonAir, setNonAir] = useLocalStorage<NonAirSpend>('nonAir', newNonAirSpend());
  // Challenge destinations the member tapped as already visited (before the flights entered here).
  const [visitedCodes, setVisitedCodes] = useLocalStorage<string[]>('challengeVisitedCodes', []);
  // Challenge destinations already flown this year (from an imported 2027 Points Activity file).
  const [flownCodes, setFlownCodes] = useLocalStorage<string[]>('challengeFlownCodes', []);
  const [kidsAwardPoints, setKidsAwardPoints] = useLocalStorage<number>('kidsAwardPoints', 0);
  const [showResetModal, setShowResetModal] = useState(false);
  // Look & feel preference — not cleared by "Reset all".
  const [theme, setTheme] = useLocalStorage<Theme>('theme', 'alaska');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const member = useMemo(() => ({ earnChoice, elite, community }), [earnChoice, elite, community]);
  const cardSpends = useMemo(
    () => selectedCardIds.filter((id) => CARD_MAP[id]).map((id) => spendMap[id] ?? newCardSpend(id)),
    [selectedCardIds, spendMap],
  );

  // Bonus Points Challenge ladder for the current Community:
  //  • flown (imported)  → already credited: moves you up the ladder, not re-added
  //  • planned flights    → counted automatically by the engine
  //  • tapped             → planned visits that add their reward
  const challenge = useMemo(() => {
    if (community === 'none') return { credited: 0, planned: 0 };
    const list = new Set(COMMUNITY_MAP[community].destinations);
    const byFlight = new Set(challengeDestinationsVisited(community, legs));
    const flown = new Set(flownCodes.filter((c) => list.has(c) && !byFlight.has(c)));
    const planned = visitedCodes.filter((c) => list.has(c) && !byFlight.has(c) && !flown.has(c));
    return { credited: flown.size, planned: planned.length };
  }, [community, legs, flownCodes, visitedCodes]);

  const calcState = useMemo(
    () => ({
      member,
      segments: legs,
      cards: cardSpends,
      nonAir: { ...newNonAirSpend(), ...nonAir },
      challengeAlreadyVisited: challenge.credited,
      challengePlanned: challenge.planned,
      kidsAwardPointsRedeemed: kidsAwardPoints,
      balances,
    }),
    [member, legs, cardSpends, nonAir, challenge, kidsAwardPoints, balances],
  );
  const summary = useMemo(() => calculateAll(calcState), [calcState]);
  const communityValues = useMemo(() => compareCommunities(calcState), [calcState]);

  const hasAtmosCard = cardSpends.some((c) => CARD_MAP[c.cardId]?.carRentalCardholder);
  const hasAnyInput = summary.earned.points > 0 || summary.earned.statusPoints > 0;

  function handleReset() {
    setElite('none');
    setEarnChoice('distance');
    setCommunity('none');
    setBalances(newBalances());
    setLegs([newLeg()]);
    setSelectedCardIds([]);
    setSpendMap({});
    setNonAir(newNonAirSpend());
    setVisitedCodes([]);
    setFlownCodes([]);
    setKidsAwardPoints(0);
    setShowResetModal(false);
  }

  function handleImportFlights(flights: ImportedFlight[]) {
    setLegs((prev) => [...prev.filter((l) => !isBlankLeg(l)), ...flights.map(legFromImported)]);
  }

  function handleCardChange(ids: string[]) {
    setSelectedCardIds(ids);
    setSpendMap((prev) => {
      const next = { ...prev };
      for (const id of ids) if (!next[id]) next[id] = newCardSpend(id);
      return next;
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-8 pb-28 lg:pb-10">
      <Hero onReset={() => setShowResetModal(true)} theme={theme} onTheme={setTheme} />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <main className="flex min-w-0 flex-col gap-5">
          {/* Profile */}
          <section id="profile" className="card scroll-mt-4 overflow-hidden">
            <div className="px-5 sm:px-6 pt-6">
              <p className="eyebrow text-lagoon">Start here</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-heading">Your Atmos profile</h2>
            </div>
            <div className="divide-y divide-line/6">
              <div className="px-5 sm:px-6 py-5">
                <EliteStatusSelector value={elite} onChange={setElite} />
              </div>
              <div className="px-5 sm:px-6 py-5">
                <CommunitySelector value={community} onChange={setCommunity} values={communityValues} />
              </div>
              <div className="px-5 sm:px-6 py-5 bg-sand/50">
                <MyAccount
                  balances={balances}
                  onChange={setBalances}
                  selectedCardIds={selectedCardIds}
                  onAddFlights={handleImportFlights}
                  onApplyElite={setElite}
                  onFlownDestinations={setFlownCodes}
                  onSelectCards={(ids) => handleCardChange([...new Set([...selectedCardIds, ...ids])])}
                />
              </div>
            </div>
          </section>

          <CollapsibleSection
            id="flights"
            step={1}
            icon={<PlaneIcon />}
            title="Flights"
            description="Alaska, Hawaiian and 33 partner airlines — cash, award or Saver."
            defaultOpen
            points={summary.flightTotal.points}
            statusPoints={summary.flightTotal.statusPoints}
          >
            <EarningMethodSelector value={earnChoice} onChange={setEarnChoice} />
            <FlightCalculator legs={legs} results={summary.flights} earnChoice={earnChoice} onChange={setLegs} />
          </CollapsibleSection>

          <CollapsibleSection
            id="community"
            step={2}
            icon={<CommunityIcon />}
            title="Community Bonuses"
            description="Bonus Points Challenge progress and Community perks."
            defaultOpen={community !== 'none'}
            points={summary.communityTotal.points}
            statusPoints={summary.communityTotal.statusPoints}
          >
            {community === 'none' ? (
              <div className="card-inset text-sm text-slate-soft">
                Pick an Atmos Community in <a href="#profile" className="font-semibold text-lagoon underline">your profile</a> to track its
                10-destination Bonus Points Challenge — up to 10,000 points and 10,000 status points.
              </div>
            ) : (
              <CommunityBonuses
                community={community}
                summary={summary}
                visitedManually={visitedCodes}
                flownCodes={flownCodes}
                onToggleVisited={(code) =>
                  setVisitedCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]))
                }
                kidsAwardPoints={kidsAwardPoints}
                onKidsAwardPoints={setKidsAwardPoints}
                transferredPoints={nonAir.transferredPoints ?? 0}
                onTransferredPoints={(n) => setNonAir((prev) => ({ ...newNonAirSpend(), ...prev, transferredPoints: n }))}
              />
            )}
          </CollapsibleSection>

          <CollapsibleSection
            id="partners"
            step={3}
            icon={<PartnersIcon />}
            title="Partners"
            description="Hotels, cruises, car rentals, Lyft, dining, shopping and more."
            defaultOpen={false}
            points={summary.nonAir.total.points}
            statusPoints={summary.nonAir.total.statusPoints}
          >
            <PartnerEarnings
              spend={{ ...newNonAirSpend(), ...nonAir }}
              result={summary.nonAir}
              carRentalPointsPerRental={carRentalPointsPerRental(elite, hasAtmosCard)}
              community={community}
              onChange={setNonAir}
            />
          </CollapsibleSection>

          <CollapsibleSection
            id="cards"
            step={4}
            icon={<CardIcon />}
            title="Credit & Debit Cards"
            description="Atmos Rewards Visa, Hawaiian Mastercard and debit cards."
            defaultOpen={false}
            points={summary.cardTotal.points}
            statusPoints={summary.cardTotal.statusPoints}
          >
            <CardSelector selectedIds={selectedCardIds} onChange={handleCardChange} />
            {cardSpends.length > 0 && (
              <div className="flex flex-col gap-4">
                {cardSpends.map((spend, i) => (
                  <CardSpendingInputs
                    key={spend.cardId}
                    card={CARD_MAP[spend.cardId]}
                    spend={spend}
                    result={summary.cards[i]}
                    onChange={(s) => setSpendMap((prev) => ({ ...prev, [s.cardId]: s }))}
                  />
                ))}
              </div>
            )}
          </CollapsibleSection>

          <section id="results" className="scroll-mt-4 flex flex-col gap-4">
            <div className="px-1">
              <p className="eyebrow text-lagoon">Results</p>
              <h2 className="mt-1 font-display text-2xl font-semibold text-heading">Your 2027 estimate</h2>
            </div>
            <EarningsSummary summary={summary} balances={balances} />
            {(hasAnyInput || summary.projection.projectedStatusPoints > 0) && (
              <StatusProgressBar statusPoints={summary.projection.projectedStatusPoints} />
            )}
          </section>

          <HowItWorks />
          <SupportFooter />
        </main>

        <div className="hidden lg:block lg:sticky lg:top-4">
          <Outlook summary={summary} balances={balances} />
        </div>
      </div>

      <MobileOutlookBar summary={summary} />

      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-midnight/60 p-4 backdrop-blur-sm" onClick={() => setShowResetModal(false)}>
          <div className="card w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-display text-xl font-semibold text-heading mb-2">Reset everything?</h2>
            <p className="text-sm text-slate-soft mb-6">This clears your balances, flights, cards and partner purchases. This cannot be undone.</p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowResetModal(false)}
                className="flex-1 rounded-xl border border-line/15 px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-mist cursor-pointer"
              >
                Cancel
              </button>
              <button onClick={handleReset} className="flex-1 rounded-xl bg-hibiscus px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-hibiscus/90 cursor-pointer">
                Reset all
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
