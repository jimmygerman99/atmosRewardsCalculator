import type { EarnChoice } from '../../engine';

interface Props {
  value: EarnChoice;
  onChange: (method: EarnChoice) => void;
}

const OPTIONS: { id: EarnChoice; label: string; description: string; award: string }[] = [
  { id: 'distance', label: 'Distance', description: '1 pt per mile flown', award: 'Awards: 1 SP per mile' },
  { id: 'price', label: 'Price paid', description: '5 pts per $1 (before taxes)', award: 'Awards: 1 SP per 20 pts redeemed' },
  { id: 'segment', label: 'Segment', description: '500 pts per flight', award: 'Awards: 500 SP per flight' },
];

export default function EarningMethodSelector({ value, onChange }: Props) {
  return (
    <div className="mb-5 rounded-2xl border border-lagoon/20 bg-gradient-to-br from-glacier/20 via-paper to-plumeria/10 p-4">
      <div className="flex items-center gap-2 mb-2">
        <span className="eyebrow text-lagoon-dark">How you earn on flights</span>
        <span className="pill bg-sunset text-white">New for 2027</span>
      </div>
      <p className="text-xs text-slate-soft mb-3">
        Applies to Alaska, Hawaiian and partner flights from Jan 1, 2027. Existing members default to distance; members who join in 2027
        default to price paid. You can change it once per calendar year.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {OPTIONS.map((opt) => (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            className={`text-left px-3.5 py-3 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
              value === opt.id
                ? 'bg-midnight border-midnight text-white shadow-lg shadow-midnight/20'
                : 'bg-field border-midnight/10 text-midnight hover:border-lagoon/50'
            }`}
          >
            <p className="font-display text-base font-semibold mb-0.5">{opt.label}</p>
            <p className={`font-normal leading-tight ${value === opt.id ? 'text-glacier' : 'text-points'}`}>{opt.description}</p>
            <p className={`font-normal leading-tight mt-0.5 ${value === opt.id ? 'text-white/60' : 'text-slate-soft'}`}>{opt.award}</p>
          </button>
        ))}
      </div>
      <p className="text-[11px] text-slate-soft mt-3">
        No class-of-service bonus or 500-point minimum anymore. Saver and Basic Economy fares earn nothing under any method.
      </p>
    </div>
  );
}
