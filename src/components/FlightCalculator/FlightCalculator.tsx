import type { EarnChoice, EliteTier, FlightResult } from '../../engine';
import FlightLegRow from './FlightLegRow';
import { newLeg, type FlightLeg } from './flightLeg';

interface Props {
  legs: FlightLeg[];
  results: FlightResult[];
  earnChoice: EarnChoice;
  memberElite: EliteTier;
  onChange: (legs: FlightLeg[]) => void;
}

export default function FlightCalculator({ legs, results, earnChoice, memberElite, onChange }: Props) {
  return (
    <section>
      <div className="flex flex-col gap-3">
        {legs.map((leg, i) => (
          <FlightLegRow
            key={leg.id}
            leg={leg}
            result={results[i]}
            index={i}
            earnChoice={earnChoice}
            memberElite={memberElite}
            onChange={(updated) => onChange(legs.map((l) => (l.id === updated.id ? updated : l)))}
            onRemove={() => onChange(legs.filter((l) => l.id !== leg.id))}
          />
        ))}
      </div>
      <button
        onClick={() => onChange([...legs, newLeg()])}
        className="mt-3 flex items-center gap-2 rounded-full border border-dashed border-lagoon/50 bg-field/70 px-4 py-2 text-sm text-link hover:bg-field hover:border-lagoon font-semibold transition-colors cursor-pointer"
      >
        <span className="text-lg leading-none">+</span> Add flight
      </button>
      <p className="mt-2 text-xs text-slate-soft">
        One row per flight number. A connection is two flights; a direct flight with a stop is one.
      </p>
    </section>
  );
}
