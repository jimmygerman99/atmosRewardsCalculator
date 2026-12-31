import { useState } from 'react';
import type { EarnChoice } from '../../engine';

interface Props {
  value: EarnChoice;
  onChange: (method: EarnChoice) => void;
}

const OPTIONS: { id: EarnChoice; label: string; rate: string; award: string }[] = [
  { id: 'distance', label: 'Distance', rate: '1 pt / mile', award: 'Awards: 1 status pt per mile' },
  { id: 'price', label: 'Price paid', rate: '5 pts / $1', award: 'Awards: 1 status pt per 20 pts redeemed' },
  { id: 'segment', label: 'Segment', rate: '500 / flight', award: 'Awards: 500 status pts per flight' },
];

export default function EarningMethodSelector({ value, onChange }: Props) {
  const [showInfo, setShowInfo] = useState(false);
  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="eyebrow text-link">How you earn on flights</span>
        <button onClick={() => setShowInfo((v) => !v)} aria-expanded={showInfo} className="text-xs font-semibold text-link hover:underline cursor-pointer">
          {showInfo ? 'Hide details' : 'What’s the difference?'}
        </button>
      </div>
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="How you earn on flights">
        {OPTIONS.map((opt) => (
          <button
            key={opt.id}
            role="radio"
            aria-checked={value === opt.id}
            onClick={() => onChange(opt.id)}
            className={`rounded-xl border px-2 py-2.5 text-center transition-colors cursor-pointer ${
              value === opt.id ? 'bg-primary border-primary text-white shadow-md' : 'bg-field border-line/10 text-heading hover:border-lagoon/50'
            }`}
          >
            <span className="block text-sm font-semibold">{opt.label}</span>
            <span className={`block text-xs ${value === opt.id ? 'text-white/80' : 'text-slate-soft'}`}>{opt.rate}</span>
          </button>
        ))}
      </div>
      {showInfo && (
        <div className="mt-3 space-y-1.5 rounded-xl border border-line/10 bg-paper-2/60 p-3 text-xs text-slate-soft">
          {OPTIONS.map((o) => (
            <p key={o.id}>
              <b className="text-ink">{o.label}:</b> {o.rate.replace('/', 'per')}. {o.award}.
            </p>
          ))}
          <p>
            New for 2027 on Alaska, Hawaiian and partner flights. Existing members default to distance; new members default to price paid. You can
            change it once per calendar year. No class-of-service bonus or 500-point minimum anymore, and Saver/Basic fares earn nothing.
          </p>
        </div>
      )}
    </div>
  );
}
