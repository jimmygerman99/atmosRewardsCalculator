import { InfoIcon, MountainIcon, PlaneIcon, WaveIcon } from '../shared/Icons';

const METHODS = [
  {
    icon: <MountainIcon />,
    name: 'Distance',
    rate: '1 pt per mile',
    award: 'Awards: 1 status pt per mile',
    best: 'Long trips in economy — the classic way.',
  },
  {
    icon: <PlaneIcon />,
    name: 'Price paid',
    rate: '5 pts per $1',
    award: 'Awards: 1 status pt per 20 pts redeemed',
    best: 'Premium cabins, paid upgrades and pricier fares.',
  },
  {
    icon: <WaveIcon />,
    name: 'Segment',
    rate: '500 pts per flight',
    award: 'Awards: 500 status pts per flight',
    best: 'Short hops — inter-island or up and down the coast.',
  },
];

const RULES = [
  'Saver fares and partner airlines’ Basic Economy fares don’t earn anything.',
  'No more extra points for pricier fares, and no 500-point minimum on short flights.',
  'Your status bonus (25% to 150% extra) adds to flight points, not to status points.',
  'Partner flights booked on the partner’s own site can’t earn by price paid. They earn a share of the distance instead.',
  'Credit cards and other partners (hotels, Lyft, dining and more) earn the same whichever method you choose.',
  'Status points reset every January 1. Silver 20K · Gold 40K · Platinum 80K · Titanium 135K.',
];

export default function HowItWorks() {
  return (
    <section id="how" className="card scroll-mt-4 overflow-hidden">
      <div className="px-5 sm:px-6 pt-6">
        <p className="eyebrow text-lagoon">How 2027 earning works</p>
        <h2 className="mt-1 font-display text-2xl font-semibold text-heading">Three ways to earn. Pick one per year.</h2>
      </div>
      <div className="grid gap-3 px-5 sm:px-6 py-5 sm:grid-cols-3">
        {METHODS.map((m) => (
          <div key={m.name} className="card-inset">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-field text-lagoon ring-1 ring-line/8">{m.icon}</span>
            <p className="mt-3 font-display text-lg font-semibold text-heading">{m.name}</p>
            <p className="text-sm font-semibold text-points">{m.rate}</p>
            <p className="text-xs text-slate-soft">{m.award}</p>
            <p className="mt-2 text-xs text-ink/80">{m.best}</p>
          </div>
        ))}
      </div>
      <div className="border-t border-line/6 bg-sand/60 px-5 sm:px-6 py-5">
        <ul className="grid gap-2 sm:grid-cols-2">
          {RULES.map((r) => (
            <li key={r} className="flex gap-2 text-xs text-ink/80 leading-relaxed">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sunset" />
              {r}
            </li>
          ))}
        </ul>
        <p className="mt-4 flex items-start gap-2 text-xs text-slate-soft">
          <InfoIcon className="h-4 w-4 shrink-0" />
          <span>
            Every rule in this calculator is sourced from{' '}
            <a className="underline hover:text-ink" href="https://www.alaskaair.com/atmosrewards/content/earn-points/choose-how-you-earn" target="_blank" rel="noopener noreferrer">
              Atmos Rewards’ published terms
            </a>{' '}
            and tested against worked examples. Where Alaska hasn’t published a detail, the calculator uses a clearly documented assumption.
          </span>
        </p>
      </div>
    </section>
  );
}
