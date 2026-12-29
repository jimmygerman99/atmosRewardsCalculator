import { useState } from 'react';
import type { EarnChoice, EliteTier, FlightResult } from '../../engine';
import FlightLegRow from './FlightLegRow';
import { isBlankLeg, newLeg, type FlightLeg } from './flightLeg';

interface Props {
  legs: FlightLeg[];
  results: FlightResult[];
  earnChoice: EarnChoice;
  memberElite: EliteTier;
  onChange: (legs: FlightLeg[]) => void;
}

export default function FlightCalculator({ legs, results, earnChoice, memberElite, onChange }: Props) {
  // Which rows are expanded. One flight → open; several → filled-in flights start collapsed.
  const [openIds, setOpenIds] = useState<Set<string>>(
    () => new Set(legs.length <= 1 ? legs.map((l) => l.id) : legs.filter(isBlankLeg).map((l) => l.id)),
  );
  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allOpen = legs.length > 0 && legs.every((l) => openIds.has(l.id));

  function addFlight() {
    const leg = newLeg();
    onChange([...legs, leg]);
    setOpenIds(new Set([leg.id])); // focus the new one, fold the rest
  }

  return (
    <section>
      {legs.length >= 3 && (
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-xs text-slate-soft num">{legs.length} flights</p>
          <button
            onClick={() => setOpenIds(allOpen ? new Set() : new Set(legs.map((l) => l.id)))}
            className="text-xs font-semibold text-link hover:underline cursor-pointer"
          >
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      )}
      <div className="flex flex-col gap-2.5">
        {legs.map((leg, i) => (
          <FlightLegRow
            key={leg.id}
            leg={leg}
            result={results[i]}
            index={i}
            earnChoice={earnChoice}
            memberElite={memberElite}
            open={openIds.has(leg.id)}
            onToggle={() => toggle(leg.id)}
            onChange={(updated) => onChange(legs.map((l) => (l.id === updated.id ? updated : l)))}
            onRemove={() => onChange(legs.filter((l) => l.id !== leg.id))}
          />
        ))}
      </div>
      <button
        onClick={addFlight}
        className="mt-3 flex items-center gap-2 rounded-full border border-dashed border-lagoon/50 bg-field/70 px-4 py-2 text-sm text-link hover:bg-field hover:border-lagoon font-semibold transition-colors cursor-pointer"
      >
        <span className="text-lg leading-none">+</span> Add flight
      </button>
      <p className="mt-2 text-xs text-slate-soft">
        One row per flight number. A connection is two flights; a direct flight with a stop is one. Tap a flight to edit it.
      </p>
    </section>
  );
}
