import { CARD_MAP, COMMUNITY_MAP, type CalculatorSummary, type CardSpend, type Member } from '../../engine';
import type { FlightLeg } from '../FlightCalculator/flightLeg';

interface Props {
  member: Member;
  legs: FlightLeg[];
  cards: CardSpend[];
  summary: CalculatorSummary;
}

const TIER = { none: 'No status', silver: 'Silver', gold: 'Gold', platinum: 'Platinum', titanium: 'Titanium' } as const;
const METHOD = { distance: 'Distance (1 pt / mile)', price: 'Price paid (5 pts / $1)', segment: 'Segment (500 / flight)' } as const;

/** "Your answers" — one row per step, each with an Edit link back to it. */
export default function ResultsRecap({ member, legs, cards, summary }: Props) {
  const flights = legs.filter((l) => l.origin || l.destination || l.distanceOverride);
  const nonAir = summary.nonAir.total;
  const rows: { label: string; value: string; href: string; pts?: number; sp?: number }[] = [
    { label: 'Status', value: TIER[member.elite], href: '#profile' },
    {
      label: 'Flights',
      value: flights.length ? `${flights.length} flight${flights.length > 1 ? 's' : ''} · ${METHOD[member.earnChoice]}` : `None yet · ${METHOD[member.earnChoice]}`,
      href: '#flights',
      pts: summary.flightTotal.points,
      sp: summary.flightTotal.statusPoints,
    },
    {
      label: 'Community',
      value: member.community === 'none' ? 'Not joined' : `${COMMUNITY_MAP[member.community].name} · ${summary.challenge.count}/10 challenge`,
      href: '#community',
      pts: summary.communityTotal.points,
      sp: summary.communityTotal.statusPoints,
    },
    { label: 'Partners', value: nonAir.points + nonAir.statusPoints > 0 ? 'Added' : 'None yet', href: '#partners', pts: nonAir.points, sp: nonAir.statusPoints },
    {
      label: 'Cards',
      value: cards.length
        ? [...new Set(cards.map((c) => c.cardId))]
            .map((id) => {
              const n = cards.filter((c) => c.cardId === id).length;
              const name = CARD_MAP[id]?.name.replace('Atmos Rewards ', '') ?? id;
              return n > 1 ? `${n}× ${name}` : name;
            })
            .join(', ')
        : 'None selected',
      href: '#cards',
      pts: summary.cardTotal.points,
      sp: summary.cardTotal.statusPoints,
    },
  ];

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between px-5 sm:px-6 pt-5">
        <h3 className="font-display text-lg font-semibold text-heading">Your answers</h3>
        <a href="#profile" className="text-xs font-semibold text-link hover:underline">
          Walk through again
        </a>
      </div>
      <ul className="mt-3 divide-y divide-line/8">
        {rows.map((r) => (
          <li key={r.label} className="flex items-start gap-3 px-5 sm:px-6 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-soft">{r.label}</p>
              <p className="text-sm text-ink">{r.value}</p>
              {r.pts !== undefined && (r.pts > 0 || (r.sp ?? 0) > 0) && (
                <p className="mt-0.5 text-xs num">
                  <b className="text-points">{r.pts.toLocaleString()}</b> <span className="text-slate-soft">pts ·</span>{' '}
                  <b className="text-status">{(r.sp ?? 0).toLocaleString()}</b> <span className="text-slate-soft">SP</span>
                </p>
              )}
            </div>
            <a href={r.href} className="mt-1 shrink-0 rounded-full px-3 py-1 text-xs font-semibold text-link hover:bg-paper-2">
              Edit
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
