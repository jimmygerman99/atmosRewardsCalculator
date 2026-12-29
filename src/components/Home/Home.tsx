import { CommunityIcon, InfoIcon, PlaneIcon, SparkIcon } from '../shared/Icons';

const FEATURES = [
  {
    icon: <PlaneIcon />,
    title: 'Choose how you earn',
    body: 'Distance, price paid or segments — see which of the three 2027 earning methods pays you the most.',
  },
  {
    icon: <CommunityIcon />,
    title: 'Find your Community',
    body: 'Huakaʻi, Club 49, Global Locals and more. We show what each one is worth for your trips.',
  },
  {
    icon: <SparkIcon />,
    title: 'Import your history',
    body: 'Drop in your Points Activity download to fill in status points and flights in one click.',
  },
];

/** Homepage content under the hero. */
export default function Home({ hasSavedData }: { hasSavedData: boolean }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-3 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="card p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-lagoon/15 text-link">{f.icon}</span>
            <p className="mt-3 font-display text-lg font-semibold text-heading">{f.title}</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-soft">{f.body}</p>
          </div>
        ))}
      </div>

      <div className="card flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-lg font-semibold text-heading">{hasSavedData ? 'Welcome back' : 'Takes about two minutes'}</p>
          <p className="text-sm text-slate-soft">
            {hasSavedData
              ? 'Your answers are saved in this browser. Jump to your results or walk through the steps again.'
              : 'Five short steps: about you, flights, Community, partners and cards. Skip anything that doesn’t apply.'}
          </p>
        </div>
        <a href={hasSavedData ? '#results' : '#profile'} className="shrink-0 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-primary-hover">
          {hasSavedData ? 'See my results →' : 'Start now →'}
        </a>
      </div>

      <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-slate-soft">
        <InfoIcon className="h-4 w-4 shrink-0" />
        Everything stays on your device — nothing you enter or import is uploaded. Not affiliated with Alaska Airlines, Hawaiian Airlines or Atmos
        Rewards.
      </p>
    </div>
  );
}
