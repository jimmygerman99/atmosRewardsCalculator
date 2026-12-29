import { COMMUNITIES, type CommunityId, type CommunityValue } from '../../engine';
import { FlowerIcon, ForkIcon, GlobeIcon, HeartIcon, MountainIcon, TreeIcon } from './Icons';

interface Props {
  value: CommunityId;
  onChange: (c: CommunityId) => void;
  /** What each Community adds to the current plan. */
  values?: CommunityValue[];
  /** Hide the heading when the surrounding step already titles the section. */
  hideHeading?: boolean;
}

/** Accent per Community — swatch gradient + icon. */
const ACCENT: Record<Exclude<CommunityId, 'none'>, { swatch: string; icon: React.ReactNode }> = {
  huakai: { swatch: 'from-sunset to-plumeria', icon: <FlowerIcon /> },
  club49: { swatch: 'from-midnight-2 to-glacier', icon: <MountainIcon /> },
  globalLocals: { swatch: 'from-lagoon to-midnight-2', icon: <GlobeIcon /> },
  families: { swatch: 'from-plumeria to-aurora', icon: <HeartIcon /> },
  culinary: { swatch: 'from-hibiscus to-sunset', icon: <ForkIcon /> },
  active: { swatch: 'from-aurora to-lagoon', icon: <TreeIcon /> },
};

export default function CommunitySelector({ value, onChange, values = [], hideHeading = false }: Props) {
  const byId = Object.fromEntries(values.map((v) => [v.id, v]));
  // Best = most status points, then most points. Only shown once the plan has something in it.
  const ranked = [...values].filter((v) => v.points + v.statusPoints > 0).sort((a, b) => b.statusPoints - a.statusPoints || b.points - a.points);
  const best = ranked[0]?.id;
  return (
    <div>
      {!hideHeading && <h3 className="font-display text-lg font-semibold text-heading">Atmos Community</h3>}
      <p className="text-xs text-slate-soft mb-3">
        Free to join. Pick one and you can switch once a year. Every Community has a 10-destination challenge worth up to 10,000 points and
        10,000 status points.{' '}
        {values.some((v) => v.points + v.statusPoints > 0)
          ? 'The green numbers show what each one adds to the trips and spending you’ve entered.'
          : 'Add flights or spending and we’ll show what each one is worth to you.'}
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {COMMUNITIES.map((c) => {
          const selected = value === c.id;
          const a = ACCENT[c.id];
          return (
            <button
              key={c.id}
              onClick={() => onChange(selected ? 'none' : c.id)}
              aria-pressed={selected}
              className={`group flex items-start gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                selected ? 'border-lagoon bg-lagoon/5 ring-4 ring-lagoon/10' : 'border-line/10 bg-field hover:border-lagoon/40'
              }`}
            >
              <span className={`mt-0.5 h-9 w-9 shrink-0 rounded-lg bg-gradient-to-br ${a.swatch} grid place-items-center text-white`}>
                {a.icon}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-heading">
                  {c.name}
                  {selected && <span className="pill bg-lagoon text-white">Joined</span>}
                </span>
                {c.residency && (
                  <span className="block text-xs font-medium text-sunset">{c.residency === 'AK' ? 'Alaska residents only' : 'Hawaiʻi residents only'}</span>
                )}
                <span className="block text-xs leading-snug text-slate-soft">{c.earningPerk}</span>
                {byId[c.id] && byId[c.id].points + byId[c.id].statusPoints > 0 && (
                  <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="pill bg-aurora/15 text-status num">
                      +{byId[c.id].points.toLocaleString()} pts · +{byId[c.id].statusPoints.toLocaleString()} SP for your plan
                    </span>
                    {best === c.id && <span className="pill bg-sunset text-white">Best for you</span>}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {value !== 'none' && (
        <button onClick={() => onChange('none')} className="mt-2 text-xs font-semibold text-slate-soft underline hover:text-ink cursor-pointer">
          Leave Community
        </button>
      )}
    </div>
  );
}
