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
import { baseCardId, nextInstanceKey } from './CreditCardCalculator/cardInstances';
import EarningsSummary from './CreditCardCalculator/EarningsSummary';
import StatusProgressBar from './StatusProgressBar/StatusProgressBar';
import SupportFooter from './SupportFooter/SupportFooter';
import Hero, { type Theme } from './Hero/Hero';
import HowItWorks from './HowItWorks/HowItWorks';
import Outlook, { MobileOutlookBar } from './Outlook/Outlook';
import { CardIcon, CommunityIcon, PartnersIcon, PlaneIcon, SparkIcon } from './shared/Icons';
import Home from './Home/Home';
import ResultsRecap from './Results/ResultsRecap';
import Timeline from './Timeline/Timeline';
import { StepFrame, Stepper } from './Steps/Steps';
import { STEPS, useRoute, type Route, type StepId } from './route';

export default function AtmosCalculator({ forceRoute }: { forceRoute?: Route } = {}) {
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

  // Today in local time (yyyy-mm-dd): flights dated before it are completed (A-COMPLETED).
  const today = useMemo(() => new Date().toLocaleDateString('en-CA'), []);
  const member = useMemo(() => ({ earnChoice, elite, community }), [earnChoice, elite, community]);
  const cardSpends = useMemo(
    () =>
      selectedCardIds
        .filter((key) => CARD_MAP[baseCardId(key)])
        .map((key) => ({ ...(spendMap[key] ?? newCardSpend(baseCardId(key))), cardId: baseCardId(key), instanceId: key })),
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
      asOf: today,
    }),
    [member, legs, cardSpends, nonAir, challenge, kidsAwardPoints, balances, today],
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
      for (const key of ids) if (!next[key]) next[key] = { ...newCardSpend(baseCardId(key)), instanceId: key };
      return next;
    });
  }

  const hasBalances = balances.currentPoints + balances.ytdStatusPoints + balances.rolloverStatusPoints > 0;
  const hasSavedData = hasAnyInput || hasBalances;
  // New visitors start on the homepage; returning visitors (saved answers) land on their results.
  const [hashRoute] = useRoute(() => (hasSavedData ? 'results' : 'home'));
  const route = forceRoute ?? hashRoute;

  const done: Partial<Record<StepId, boolean>> = {
    profile: elite !== 'none' || hasBalances,
    flights: summary.flightTotal.points + summary.flightTotal.statusPoints > 0,
    community: community !== 'none',
    partners: summary.nonAir.total.points + summary.nonAir.total.statusPoints > 0,
    cards: cardSpends.length > 0,
  };

  // ── Step content (shared by the guided steps and the one-page view) ──
  const stepContent: Record<StepId, React.ReactNode> = {
    profile: (
      <div className="flex flex-col gap-6">
        <EliteStatusSelector value={elite} onChange={setElite} />
        <div className="border-t border-line/8 pt-6">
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
    ),
    flights: (
      <>
        <EarningMethodSelector value={earnChoice} onChange={setEarnChoice} />
        <FlightCalculator legs={legs} results={summary.flights} earnChoice={earnChoice} memberElite={elite} onChange={setLegs} />
      </>
    ),
    community: (
      <div className="flex flex-col gap-6">
        <CommunitySelector value={community} onChange={setCommunity} values={communityValues} hideHeading />
        {community !== 'none' && (
          <div className="border-t border-line/8 pt-6">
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
          </div>
        )}
      </div>
    ),
    partners: (
      <PartnerEarnings
        spend={{ ...newNonAirSpend(), ...nonAir }}
        result={summary.nonAir}
        carRentalPointsPerRental={carRentalPointsPerRental(elite, hasAtmosCard)}
        community={community}
        onChange={setNonAir}
      />
    ),
    cards: (
      <>
        <CardSelector selectedIds={selectedCardIds} onChange={handleCardChange} />
        {cardSpends.length > 0 && (
          <div className="flex flex-col gap-4">
            {cardSpends.map((spend, i) => (
              <CardSpendingInputs
                key={spend.instanceId ?? spend.cardId}
                card={CARD_MAP[spend.cardId]}
                spend={spend}
                result={summary.cards[i]}
                instanceNumber={selectedCardIds.filter((k) => baseCardId(k) === spend.cardId).indexOf(spend.instanceId!) + 1}
                instanceCount={selectedCardIds.filter((k) => baseCardId(k) === spend.cardId).length}
                onAddAnother={() => handleCardChange([...selectedCardIds, nextInstanceKey(selectedCardIds, spend.cardId)])}
                onRemoveInstance={() => handleCardChange(selectedCardIds.filter((k) => k !== spend.instanceId))}
                onChange={(s) => setSpendMap((prev) => ({ ...prev, [s.instanceId ?? s.cardId]: s }))}
              />
            ))}
          </div>
        )}
      </>
    ),
  };
  const stepIcon: Record<StepId, React.ReactNode> = {
    profile: <SparkIcon />,
    flights: <PlaneIcon />,
    community: <CommunityIcon />,
    partners: <PartnersIcon />,
    cards: <CardIcon />,
  };
  const stepTotals: Record<StepId, { points: number; statusPoints: number }> = {
    profile: { points: 0, statusPoints: 0 },
    flights: summary.flightTotal,
    community: summary.communityTotal,
    partners: summary.nonAir.total,
    cards: summary.cardTotal,
  };

  const results = (
    <>
      <EarningsSummary summary={summary} balances={balances} />
      {(hasAnyInput || summary.projection.projectedStatusPoints > 0) && <Timeline summary={summary} asOf={today} />}
      {(hasAnyInput || summary.projection.projectedStatusPoints > 0) && <StatusProgressBar statusPoints={summary.projection.projectedStatusPoints} />}
    </>
  );

  const header =
    route === 'home' ? (
      <Hero onReset={() => setShowResetModal(true)} theme={theme} onTheme={setTheme} variant="home">
        <a href={hasSavedData ? '#results' : '#profile'} className="rounded-xl bg-plumeria px-6 py-3 text-sm font-bold text-midnight shadow-lg shadow-midnight/30 transition-transform hover:-translate-y-0.5">
          {hasSavedData ? 'See my results →' : 'Start now →'}
        </a>
        {hasSavedData && (
          <a href="#profile" className="rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20">
            Walk through the steps
          </a>
        )}
      </Hero>
    ) : (
      <Hero onReset={() => setShowResetModal(true)} theme={theme} onTheme={setTheme} variant="compact" />
    );

  let body: React.ReactNode;
  if (route === 'home') {
    body = (
      <main className="mt-6 flex flex-col gap-5">
        <Home hasSavedData={hasSavedData} />
        <HowItWorks />
        <SupportFooter />
      </main>
    );
  } else if (route === 'results') {
    body = (
      <main className="mt-5 flex flex-col gap-5">
        <Stepper current="results" done={done} />
        <div className="flex flex-wrap items-end justify-between gap-3 px-1">
          <div>
            <p className="eyebrow text-link">Results</p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-heading">Your 2027 estimate</h2>
          </div>
          <a href="#all" className="text-xs font-semibold text-slate-soft hover:text-ink hover:underline">
            Show everything on one page
          </a>
        </div>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-5">{results}</div>
          <div className="lg:sticky lg:top-4">
            <ResultsRecap member={member} legs={legs} cards={cardSpends} summary={summary} />
          </div>
        </div>
        <HowItWorks />
        <SupportFooter />
      </main>
    );
  } else if (route === 'all') {
    body = (
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <main className="flex min-w-0 flex-col gap-5">
          <div className="flex items-center justify-between px-1">
            <p className="eyebrow text-link">Everything on one page</p>
            <a href="#profile" className="text-xs font-semibold text-slate-soft hover:text-ink hover:underline">
              Switch to step-by-step
            </a>
          </div>
          {STEPS.map((s, i) => (
            <CollapsibleSection
              key={s.id}
              id={`all-${s.id}`}
              step={i + 1}
              icon={stepIcon[s.id]}
              title={s.title}
              description={s.description}
              defaultOpen={i === 0 || done[s.id]}
              points={stepTotals[s.id].points}
              statusPoints={stepTotals[s.id].statusPoints}
            >
              {stepContent[s.id]}
            </CollapsibleSection>
          ))}
          <section className="flex flex-col gap-4">
            <h2 className="px-1 font-display text-2xl font-semibold text-heading">Your 2027 estimate</h2>
            {results}
          </section>
          <HowItWorks />
          <SupportFooter />
        </main>
        <div className="hidden lg:block lg:sticky lg:top-4">
          <Outlook summary={summary} balances={balances} />
        </div>
      </div>
    );
  } else {
    const step = route as StepId;
    body = (
      <>
        <div className="mt-5">
          <Stepper current={step} done={done} />
        </div>
        <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <main className="flex min-w-0 flex-col gap-4">
            <StepFrame step={step} icon={stepIcon[step]} points={stepTotals[step].points} statusPoints={stepTotals[step].statusPoints}>
              {stepContent[step]}
            </StepFrame>
            <p className="px-1 text-center text-xs text-slate-soft">
              Prefer scrolling?{' '}
              <a href="#all" className="font-semibold text-link hover:underline">
                Show everything on one page
              </a>
            </p>
          </main>
          <div className="hidden lg:block lg:sticky lg:top-4">
            <Outlook summary={summary} balances={balances} />
          </div>
        </div>
      </>
    );
  }

  const showMobileBar = route !== 'home' && route !== 'results';

  return (
    <div className={`mx-auto max-w-6xl px-3 sm:px-6 py-4 sm:py-8 ${showMobileBar ? 'pb-28 lg:pb-10' : ''}`}>
      {header}
      {body}
      {showMobileBar && <MobileOutlookBar summary={summary} />}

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
              <button
                onClick={() => {
                  handleReset();
                  window.location.hash = 'home';
                }}
                className="flex-1 rounded-xl bg-hibiscus px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-hibiscus/90 cursor-pointer"
              >
                Reset all
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
