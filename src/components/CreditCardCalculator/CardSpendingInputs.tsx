import { BILT_RENT_ANNUAL_CAP, type Card, type CardResult, type CardSpend } from '../../engine';
import NumberInput from '../shared/NumberInput';

interface Props {
  card: Card;
  spend: CardSpend;
  result: CardResult;
  onChange: (spend: CardSpend) => void;
  /** 1-based position among accounts of the same card, and how many there are (CC-MULTI-01). */
  instanceNumber?: number;
  instanceCount?: number;
  onAddAnother?: () => void;
  onRemoveInstance?: () => void;
}

function Toggle({ checked, onChange, title, badge, note }: { checked: boolean; onChange: (v: boolean) => void; title: string; badge?: string; note?: string }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer select-none">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 w-4 h-4 rounded accent-lagoon cursor-pointer" />
      <div>
        <span className="text-sm text-ink font-medium">{title}</span>
        {badge && <span className="ml-2 text-xs text-status font-semibold">{badge}</span>}
        {note && <p className="text-xs text-slate-soft">{note}</p>}
      </div>
    </label>
  );
}

export default function CardSpendingInputs({ card, spend, result, onChange, instanceNumber = 1, instanceCount = 1, onAddAnother, onRemoveInstance }: Props) {
  const spLabel = card.statusPointDivisor > 0 ? `1 status pt per $${card.statusPointDivisor}` : 'No status points';
  const hasAnniversary = card.anniversaryStatusPoints > 0 || card.anniversaryPointTiers.length > 0;

  return (
    <div className="subcard sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-heading">
            {card.name}
            {instanceCount > 1 && <span className="pill ml-2 bg-mist text-slate-soft align-middle">Card {instanceNumber}</span>}
          </h3>
          <p className="text-xs text-slate-soft">
            {card.issuer}
            {card.annualFee !== null && ` · $${card.annualFee}/yr`} · {spLabel}
            {card.monthlyPointsCap !== null && ` · max ${card.monthlyPointsCap.toLocaleString()} pts/month`}
          </p>
          {card.provisional && (
            <p className="text-xs text-amber-600 dark:text-amber-300 mt-1">Pre-launch estimate — Alaska hasn’t published final earning rates.</p>
          )}
        </div>
        <div className="text-right text-xs">
          <p>
            <span className="font-semibold text-points">{result.points.toLocaleString()}</span> <span className="text-slate-soft">pts</span>
          </p>
          <p>
            <span className="font-semibold text-status">{result.statusPoints.toLocaleString()}</span> <span className="text-slate-soft">SP</span>
          </p>
        </div>
      </div>

      <p className="text-xs text-slate-soft mb-3">Enter annual spend. Status points count every dollar the same — bonus categories don’t add extra status points.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {card.categories.map((cat) => (
          <NumberInput
            key={cat.id}
            label={cat.label}
            prefix="$"
            value={spend.categorySpend[cat.id] ?? 0}
            onChange={(n) => onChange({ ...spend, categorySpend: { ...spend.categorySpend, [cat.id]: n } })}
            hint={`${cat.multiplier}× points`}
          />
        ))}
        <NumberInput
          label="All other purchases"
          prefix="$"
          value={spend.otherSpend}
          onChange={(n) => onChange({ ...spend, otherSpend: n })}
          hint={`${card.otherRate}× points`}
        />
        {card.biltRent && (
          <NumberInput
            label="Rent paid through Bilt"
            prefix="$"
            value={spend.biltRent}
            onChange={(n) => onChange({ ...spend, biltRent: n })}
            hint={`3× points up to $${BILT_RENT_ANNUAL_CAP.toLocaleString()}/yr, plus status points`}
          />
        )}
      </div>

      {(card.boaBonus || hasAnniversary || card.spendThresholdStatusPoints.length > 0) && (
        <div className="mt-4 pt-4 border-t border-line/8 flex flex-col gap-3">
          {card.boaBonus && (
            <Toggle
              checked={spend.boaPreferred}
              onChange={(v) => onChange({ ...spend, boaPreferred: v })}
              title="I have an eligible Bank of America account"
              badge={result.boaBonusPoints > 0 ? `+${result.boaBonusPoints.toLocaleString()} pts` : '+10% points'}
              note="10% bonus on all points earned from card purchases"
            />
          )}
          {hasAnniversary && (
            <Toggle
              checked={spend.includeAnniversary}
              onChange={(v) => onChange({ ...spend, includeAnniversary: v })}
              title="Include my card anniversary this year"
              badge={
                card.anniversaryStatusPoints > 0
                  ? `+${card.anniversaryStatusPoints.toLocaleString()} SP`
                  : result.anniversaryBonusPoints > 0
                    ? `+${result.anniversaryBonusPoints.toLocaleString()} pts`
                    : undefined
              }
              note={
                card.anniversaryPointTiers.length > 0
                  ? card.anniversaryPointTiers.map((t) => `${t.points.toLocaleString()} pts at $${t.minSpend.toLocaleString()}+`).join(' · ')
                  : 'Awarded once per year on your account anniversary'
              }
            />
          )}
          {card.spendThresholdStatusPoints.length > 0 && (
            <p className="text-xs text-slate-soft">
              +10,000 status points at $100,000 and again at $200,000 in annual spend
              {result.totalSpend >= 100_000 && <span className="text-status font-semibold"> · reached</span>}
            </p>
          )}
        </div>
      )}
      {(card.kind === 'credit' && onAddAnother) || (instanceCount > 1 && onRemoveInstance) ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/8 pt-3">
          {card.kind === 'credit' && onAddAnother && instanceNumber === instanceCount ? (
            <button
              onClick={onAddAnother}
              className="flex items-center gap-2 rounded-full border border-dashed border-lagoon/50 bg-field/70 px-4 py-2 text-sm font-semibold text-link transition-colors hover:border-lagoon hover:bg-field cursor-pointer"
            >
              <span className="text-lg leading-none">+</span> Add {instanceCount > 1 ? 'another' : 'a second'} {card.name.replace('Atmos Rewards ', '')}
            </button>
          ) : (
            <span />
          )}
          {instanceCount > 1 && onRemoveInstance && (
            <button onClick={onRemoveInstance} className="text-xs font-semibold text-hibiscus/90 hover:text-hibiscus cursor-pointer">
              Remove this card
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
