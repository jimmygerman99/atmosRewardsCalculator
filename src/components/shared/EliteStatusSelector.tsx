import type { EliteTier } from '../../engine';

interface Props {
  value: EliteTier;
  onChange: (tier: EliteTier) => void;
}

const TIERS: { tier: EliteTier; label: string; bonus: string }[] = [
  { tier: 'none', label: 'No status', bonus: '' },
  { tier: 'silver', label: 'Silver', bonus: '+25%' },
  { tier: 'gold', label: 'Gold', bonus: '+50%' },
  { tier: 'platinum', label: 'Platinum', bonus: '+100%' },
  { tier: 'titanium', label: 'Titanium', bonus: '+150%' },
];

const TIER_COLORS: Record<EliteTier, string> = {
  none: 'bg-field border-midnight/15 text-slate-soft',
  silver: 'bg-gradient-to-b from-field to-slate-100 border-slate-300 text-slate-700',
  gold: 'bg-gradient-to-b from-field to-amber-50 border-amber-300 text-amber-800',
  platinum: 'bg-gradient-to-b from-field to-sky-50 border-sky-300 text-sky-800',
  titanium: 'bg-gradient-to-b from-field to-violet-50 border-violet-300 text-violet-800',
};

const TIER_SELECTED: Record<EliteTier, string> = {
  none: 'bg-midnight border-midnight text-white',
  silver: 'bg-gradient-to-b from-slate-400 to-slate-600 border-slate-600 text-white',
  gold: 'bg-gradient-to-b from-amber-400 to-amber-600 border-amber-600 text-white',
  platinum: 'bg-gradient-to-b from-sky-500 to-sky-700 border-sky-700 text-white',
  titanium: 'bg-gradient-to-b from-violet-500 to-violet-700 border-violet-700 text-white',
};

export default function EliteStatusSelector({ value, onChange }: Props) {
  return (
    <div>
      <h3 className="font-display text-lg font-semibold text-midnight">Elite status</h3>
      <p className="text-xs text-slate-soft mb-3">
        Bonus on base flight points under every earning method. Redeemable points only — it doesn’t add status points.
      </p>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {TIERS.map(({ tier, label, bonus }) => (
          <button
            key={tier}
            onClick={() => onChange(tier)}
            className={`py-2 px-1 rounded-xl leading-tight border text-sm font-semibold transition-all cursor-pointer text-center ${
              value === tier ? TIER_SELECTED[tier] + ' shadow-md' : TIER_COLORS[tier] + ' hover:-translate-y-px hover:shadow-sm'
            }`}
          >
            {label}
            <span className="block text-[11px] font-medium opacity-75">{bonus || 'base'}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
