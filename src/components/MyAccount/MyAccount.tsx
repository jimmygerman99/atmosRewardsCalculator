import { PLAN_YEAR, type Balances, type EliteTier } from '../../engine';
import type { ImportedFlight } from '../../import/atmosHistory';
import NumberInput from '../shared/NumberInput';
import ImportHistory from './ImportHistory';

interface Props {
  balances: Balances;
  onChange: (b: Balances) => void;
  selectedCardIds: string[];
  onAddFlights: (flights: ImportedFlight[]) => void;
  onSelectCards: (cardIds: string[]) => void;
  onApplyElite: (tier: EliteTier) => void;
  onFlownDestinations: (codes: string[]) => void;
}

export default function MyAccount({ balances, onChange, selectedCardIds, onAddFlights, onSelectCards, onApplyElite, onFlownDestinations }: Props) {
  return (
    <div>
      <h3 className="font-display text-lg font-semibold text-heading">My Account <span className="pill ml-1 bg-field text-slate-soft ring-1 ring-line/10 align-middle">optional</span></h3>
      <p className="text-xs text-slate-soft mb-3">
        Copy these from your Atmos Rewards account so the totals show where you’ll end up. Saved only in this browser.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <NumberInput
          label="Points balance"
          integer
          step={1000}
          value={balances.currentPoints}
          onChange={(n) => onChange({ ...balances, currentPoints: n })}
          hint="Your redeemable points today"
        />
        <NumberInput
          label="Status points so far"
          integer
          step={1000}
          value={balances.ytdStatusPoints}
          onChange={(n) => onChange({ ...balances, ytdStatusPoints: n })}
          hint={`Earned in ${PLAN_YEAR} to date`}
        />
        <NumberInput
          label="Rollover status points"
          integer
          step={1000}
          value={balances.rolloverStatusPoints}
          onChange={(n) => onChange({ ...balances, rolloverStatusPoints: n })}
          hint="From a milestone choice last year"
        />
      </div>
      <ImportHistory
        selectedCardIds={selectedCardIds}
        onApplyCurrentYear={(sp, codes) => {
          onChange({ ...balances, ytdStatusPoints: sp });
          onFlownDestinations(codes);
        }}
        onAddFlights={onAddFlights}
        onApplyElite={onApplyElite}
        onSelectCards={onSelectCards}
      />
    </div>
  );
}
