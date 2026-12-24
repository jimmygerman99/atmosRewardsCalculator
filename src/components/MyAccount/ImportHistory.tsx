import { useRef, useState } from 'react';
import { CARD_MAP, PLAN_YEAR, TIERS, type EliteTier } from '../../engine';
import { ImportError, importPlan, readHistoryFile, type ImportCategory, type ImportedFlight, type ImportedHistory } from '../../import/atmosHistory';

interface Props {
  selectedCardIds: string[];
  /** Current-year import: status points so far + challenge destinations already flown. */
  onApplyCurrentYear: (statusPoints: number, flownDestinations: string[]) => void;
  onApplyElite: (tier: EliteTier) => void;
  onAddFlights: (flights: ImportedFlight[]) => void;
  onSelectCards: (cardIds: string[]) => void;
}

const CATEGORY_LABEL: Record<ImportCategory, string> = {
  flight: 'Flights',
  redemption: 'Award bookings',
  card: 'Cards',
  lyft: 'Lyft',
  dining: 'Dining',
  transfer: 'Transfers',
  hotel: 'Hotels',
  car: 'Car rentals',
  shopping: 'Everyday partners',
  other: 'Other',
};

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export default function ImportHistory({ selectedCardIds, onApplyCurrentYear, onApplyElite, onAddFlights, onSelectCards }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  // Held in memory only — never written to localStorage.
  const [history, setHistory] = useState<ImportedHistory | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [year, setYear] = useState<number | null>(null);
  const [done, setDone] = useState<Record<string, boolean>>({});

  async function load(file: File | undefined) {
    if (!file) return;
    setError(null);
    setDone({});
    try {
      const h = await readHistoryFile(file);
      setHistory(h);
      // Prefer the plan year if the file has it, otherwise the most recent year.
      setYear(h.years.find((y) => y.year === PLAN_YEAR)?.year ?? h.years[0].year);
    } catch (e) {
      setHistory(null);
      setError(e instanceof ImportError ? e.message : 'Couldn’t read that file. Make sure it’s the CSV from Atmos Rewards → Points activity.');
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  const y = history?.years.find((v) => v.year === year) ?? null;
  const plan = history && year !== null ? importPlan(history, year) : null;
  const flights = plan?.flightsToPlan ?? [];
  const tierLabel = (tier: EliteTier) => TIERS.find((x) => x.tier === tier)?.label ?? tier;
  const newCards = (history?.cardIds ?? []).filter((id) => CARD_MAP[id] && !selectedCardIds.includes(id));

  return (
    <div className="mt-5">
      {!history && (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            load(e.dataTransfer.files[0]);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
            dragging ? 'border-lagoon bg-lagoon/5' : 'border-line/15 bg-field hover:border-lagoon/50'
          }`}
        >
          <input ref={inputRef} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => load(e.target.files?.[0])} />
          <span className="font-display text-base font-semibold text-heading">Import your Atmos points activity</span>
          <span className="text-xs text-slate-soft">
            Drop the CSV from alaskaair.com → <b>Points activity</b> → download, or <span className="font-semibold text-lagoon underline">choose a file</span>
          </span>
        </label>
      )}

      <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-slate-soft">
        <ShieldIcon />
        <span>
          Read on your device only — the file is never uploaded. Names and confirmation codes are discarded, and nothing from the file is saved
          unless you apply it below.
        </span>
      </p>

      {error && <p className="mt-2 rounded-xl bg-hibiscus/10 px-3 py-2 text-xs font-medium text-hibiscus">{error}</p>}

      {history && y && (
        <div className="subcard mt-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-display text-base font-semibold text-heading">Points activity imported</p>
              <p className="text-xs text-slate-soft num">
                {history.rows} entries · {history.firstDate} to {history.lastDate}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {history.years.length > 1 && (
                <select value={year ?? ''} onChange={(e) => { setYear(Number(e.target.value)); setDone({}); }} className="field !w-auto !py-1.5 text-xs">
                  {history.years.map((v) => (
                    <option key={v.year} value={v.year}>
                      {v.year}
                    </option>
                  ))}
                </select>
              )}
              <button
                onClick={() => { setHistory(null); setDone({}); }}
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-slate-soft hover:bg-paper-2 hover:text-ink cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center num">
            <div className="rounded-xl bg-paper-2 px-2 py-3">
              <p className="font-display text-xl font-semibold text-status">{y.statusPoints.toLocaleString()}</p>
              <p className="text-[11px] text-slate-soft">status pts in {y.year}</p>
            </div>
            <div className="rounded-xl bg-paper-2 px-2 py-3">
              <p className="font-display text-xl font-semibold text-points">{y.pointsEarned.toLocaleString()}</p>
              <p className="text-[11px] text-slate-soft">points earned</p>
            </div>
            <div className="rounded-xl bg-paper-2 px-2 py-3">
              <p className="font-display text-xl font-semibold text-heading">{y.pointsRedeemed.toLocaleString()}</p>
              <p className="text-[11px] text-slate-soft">points redeemed</p>
            </div>
          </div>

          {Object.keys(y.statusPointsByCategory).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(Object.entries(y.statusPointsByCategory) as [ImportCategory, number][])
                .sort((a, b) => b[1] - a[1])
                .map(([cat, sp]) => (
                  <span key={cat} className="pill bg-mist text-ink num">
                    {CATEGORY_LABEL[cat]} · {sp.toLocaleString()} SP
                  </span>
                ))}
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2 border-t border-line/8 pt-4">
            {plan?.kind === 'current' && plan.ytdStatusPoints !== null && (
              <>
                <ApplyRow
                  done={done.sp}
                  title={`Use my ${PLAN_YEAR} activity: ${plan.ytdStatusPoints.toLocaleString()} status points so far`}
                  note={
                    plan.flownDestinations.length > 0
                      ? `Also marks the places you’ve flown (${plan.flownDestinations.join(', ')}) in your Community’s Bonus Points Challenge.`
                      : 'Then add only flights you haven’t taken yet — flown flights are already in this total.'
                  }
                  onApply={() => {
                    onApplyCurrentYear(plan.ytdStatusPoints!, plan.flownDestinations);
                    setDone((d) => ({ ...d, sp: true }));
                  }}
                />
                {history.flights.some((f) => f.year === year) && (
                  <p className="text-[11px] text-slate-soft">
                    {history.flights.filter((f) => f.year === year).length} flown flight(s) are already counted above, so they aren’t added
                    again.
                  </p>
                )}
              </>
            )}
            {plan?.kind === 'previous' && (
              <p className="rounded-xl bg-plumeria/15 px-3 py-2 text-[11px] leading-snug text-ink/80">
                These are {y.year} status points. They reset on January 1, so they don’t count toward {PLAN_YEAR} — but they decide the
                status you hold during {PLAN_YEAR}.
              </p>
            )}
            {plan?.kind === 'previous' && plan.eliteTier && (
              <ApplyRow
                done={done.elite}
                title={`Set my elite status to ${tierLabel(plan.eliteTier)}${plan.eliteTier === 'none' ? ' (no status)' : ''}`}
                note={`${y.statusPoints.toLocaleString()} status points in ${y.year} → your ${PLAN_YEAR} status. (Status earned by other means isn’t in this file.)`}
                onApply={() => {
                  onApplyElite(plan.eliteTier!);
                  setDone((d) => ({ ...d, elite: true }));
                }}
              />
            )}
            {flights.length > 0 && (
              <ApplyRow
                done={done.flights}
                title={`Plan the same ${flights.length} flight${flights.length > 1 ? 's' : ''} again in ${PLAN_YEAR}`}
                note={flights.map((f) => `${f.origin}→${f.destination}${f.award ? ' (award)' : ''}`).join(' · ')}
                onApply={() => {
                  onAddFlights(flights);
                  setDone((d) => ({ ...d, flights: true }));
                }}
              />
            )}
            {newCards.length > 0 && (
              <ApplyRow
                done={done.cards}
                title={`Select ${newCards.length === 1 ? 'your card' : 'your cards'}: ${newCards.map((id) => CARD_MAP[id].name).join(', ')}`}
                note="Detected from card activity in the file. Enter your yearly spend in the Cards step."
                onApply={() => {
                  onSelectCards(newCards);
                  setDone((d) => ({ ...d, cards: true }));
                }}
              />
            )}
          </div>
          <p className="mt-3 text-[11px] text-slate-soft">
            Your points <i>balance</i> isn’t in this file (it only lists changes), so enter it above from your account page.
          </p>
        </div>
      )}
    </div>
  );
}

function ApplyRow({ title, note, done, onApply }: { title: string; note: string; done?: boolean; onApply: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="truncate text-[11px] text-slate-soft">{note}</p>
      </div>
      <button
        onClick={onApply}
        disabled={done}
        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
          done ? 'bg-aurora/15 text-status cursor-default' : 'bg-primary text-white hover:bg-primary-hover'
        }`}
      >
        {done ? 'Applied ✓' : 'Apply'}
      </button>
    </div>
  );
}
