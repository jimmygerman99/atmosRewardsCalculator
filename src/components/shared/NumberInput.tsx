interface Props {
  label: string;
  value: number;
  onChange: (n: number) => void;
  prefix?: string;
  suffix?: string;
  hint?: string;
  step?: number;
  integer?: boolean;
  placeholder?: string;
}

/** Numeric field that never goes negative, ignores scroll, and shows blank for 0. */
export default function NumberInput({ label, value, onChange, prefix, suffix, hint, step = 1, integer, placeholder = '0' }: Props) {
  return (
    <div>
      <label className="field-label">{label}</label>
      <div className="relative">
        {prefix && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-soft text-sm">{prefix}</span>}
        <input
          type="number"
          min="0"
          step={step}
          inputMode={integer ? 'numeric' : 'decimal'}
          value={value || ''}
          placeholder={placeholder}
          onKeyDown={(e) => {
            if (['e', 'E', '+', '-'].includes(e.key) || (integer && e.key === '.')) e.preventDefault();
          }}
          onWheel={(e) => e.currentTarget.blur()}
          onChange={(e) => {
            const n = parseFloat(e.target.value);
            onChange(Number.isFinite(n) && n > 0 ? (integer ? Math.floor(n) : n) : 0);
          }}
          className={`field num ${prefix ? 'pl-7' : ''} ${suffix ? 'pr-12' : ''}`}
        />
        {suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-soft text-xs">{suffix}</span>}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}
