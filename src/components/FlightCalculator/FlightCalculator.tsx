import { useMemo, useState } from 'react';
import { AIRLINE_MAP, MONTHS_LONG, type EarnChoice, type EliteTier, type PlannedFlightResult } from '../../engine';
import FlightLegRow from './FlightLegRow';
import { isBlankLeg, newLeg, tripStatus, type FlightLeg } from './flightLeg';

interface Props {
  legs: FlightLeg[];
  results: PlannedFlightResult[];
  earnChoice: EarnChoice;
  memberElite: EliteTier;
  onChange: (legs: FlightLeg[]) => void;
}

type SortKey = 'soonest' | 'latest' | 'added' | 'status';
type FilterKey = 'all' | 'upcoming' | 'completed' | 'undated';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'soonest', label: 'Soonest first' },
  { key: 'latest', label: 'Latest first' },
  { key: 'added', label: 'Order added' },
  { key: 'status', label: 'Most status points' },
];
const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'undated', label: 'No date' },
];

export default function FlightCalculator({ legs, results, earnChoice, memberElite, onChange }: Props) {
  // Which rows are expanded. One flight → open; several → filled-in flights start collapsed.
  const [openIds, setOpenIds] = useState<Set<string>>(
    () => new Set(legs.length <= 1 ? legs.map((l) => l.id) : legs.filter(isBlankLeg).map((l) => l.id)),
  );
  const [sort, setSort] = useState<SortKey>('soonest');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');
  const [byMonth, setByMonth] = useState(true);

  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const allOpen = legs.length > 0 && legs.every((l) => openIds.has(l.id));

  function addFlight() {
    const leg = newLeg();
    onChange([...legs, leg]);
    setOpenIds(new Set([leg.id])); // focus the new one, fold the rest
    setFilter('all');
    setQuery('');
  }

  function duplicate(i: number) {
    const copy = { ...legs[i], id: crypto.randomUUID() };
    onChange([...legs.slice(0, i + 1), copy, ...legs.slice(i + 1)]);
    setOpenIds((prev) => new Set([...prev, copy.id]));
  }

  // Rows to show, as indices into `legs`, after filter / search / sort.
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const firstDate = (i: number) => results[i]?.dates.find((d): d is string => !!d) ?? null;
    let idx = legs.map((_, i) => i).filter((i) => results[i]);
    idx = idx.filter((i) => {
      const s = tripStatus(results[i]);
      if (filter === 'upcoming') return s === 'upcoming' || s === 'partial';
      if (filter === 'completed') return s === 'completed' || s === 'partial';
      if (filter === 'undated') return s === 'undated';
      return true;
    });
    if (q) {
      idx = idx.filter((i) => {
        const l = legs[i];
        const hay = [l.origin, l.destination, l.note, AIRLINE_MAP[l.airlineId]?.name].filter(Boolean).join(' ').toLowerCase();
        return hay.includes(q);
      });
    }
    if (sort === 'status') idx.sort((a, b) => results[b].statusPoints - results[a].statusPoints);
    else if (sort !== 'added') {
      const dir = sort === 'soonest' ? 1 : -1;
      idx.sort((a, b) => {
        const da = firstDate(a);
        const db = firstDate(b);
        if (!da && !db) return a - b;
        if (!da) return 1; // undated last
        if (!db) return -1;
        return da < db ? -dir : da > db ? dir : a - b;
      });
    }
    return idx;
  }, [legs, results, filter, query, sort]);

  const showTools = legs.length >= 2;
  const grouped = showTools && byMonth && (sort === 'soonest' || sort === 'latest');
  const groups = useMemo(() => {
    if (!grouped) return [{ key: 'all', label: '', rows }];
    const out: { key: string; label: string; rows: number[] }[] = [];
    for (const i of rows) {
      const d = results[i].dates.find((x): x is string => !!x);
      const key = d ? d.slice(0, 7) : 'none';
      const label = d ? MONTHS_LONG[+d.slice(5, 7) - 1] : 'No date';
      const g = out.find((x) => x.key === key);
      if (g) g.rows.push(i);
      else out.push({ key, label, rows: [i] });
    }
    return out;
  }, [grouped, rows, results]);


  return (
    <section>
      {showTools && (
        <div className="mb-3 flex flex-col gap-2 rounded-2xl border border-line/10 bg-paper-2/60 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="seg" aria-label="Filter flights">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  aria-pressed={filter === f.key}
                  className={filter === f.key ? 'bg-primary text-white shadow-sm hover:text-white' : ''}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort flights" className="field !w-auto !py-1.5 text-xs">
              {SORTS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
            {(sort === 'soonest' || sort === 'latest') && (
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-soft select-none">
                <input type="checkbox" checked={byMonth} onChange={(e) => setByMonth(e.target.checked)} className="h-3.5 w-3.5 accent-lagoon" />
                Group by month
              </label>
            )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search airport, airline or note"
              aria-label="Search flights"
              className="field !py-1.5 text-xs"
            />
            <button
              onClick={() => setOpenIds(allOpen ? new Set() : new Set(legs.map((l) => l.id)))}
              className="shrink-0 text-xs font-semibold text-link hover:underline cursor-pointer"
            >
              {allOpen ? 'Collapse all' : 'Expand all'}
            </button>
          </div>
        </div>
      )}

      {rows.length === 0 && legs.length > 0 && <p className="card-inset text-sm text-slate-soft">No flights match. Try another filter or search.</p>}

      <div className="flex flex-col gap-4">
        {groups.map((g) => {
          const sub = g.rows.reduce(
            (a, i) => ({ points: a.points + results[i].points, statusPoints: a.statusPoints + results[i].statusPoints }),
            { points: 0, statusPoints: 0 },
          );
          return (
            <div key={g.key}>
              {grouped && (
                <div className="mb-2 flex items-baseline justify-between px-1">
                  <p className="eyebrow text-link">{g.label}</p>
                  <p className="text-xs text-slate-soft num">
                    <b className="text-points">{sub.points.toLocaleString()}</b> pts · <b className="text-status">{sub.statusPoints.toLocaleString()}</b> SP
                  </p>
                </div>
              )}
              <div className="flex flex-col gap-2.5">
                {g.rows.map((i) => {
                  const leg = legs[i];
                  return (
                    <FlightLegRow
                      key={leg.id}
                      leg={leg}
                      result={results[i]}
                      index={i}
                      earnChoice={earnChoice}
                      memberElite={memberElite}
                      open={openIds.has(leg.id)}
                      onToggle={() => toggle(leg.id)}
                      onDuplicate={() => duplicate(i)}
                      onChange={(updated) => onChange(legs.map((l) => (l.id === updated.id ? updated : l)))}
                      onRemove={() => onChange(legs.filter((l) => l.id !== leg.id))}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <button
        onClick={addFlight}
        className="mt-3 flex items-center gap-2 rounded-full border border-dashed border-lagoon/50 bg-field/70 px-4 py-2 text-sm text-link hover:bg-field hover:border-lagoon font-semibold transition-colors cursor-pointer"
      >
        <span className="text-lg leading-none">+</span> Add flight
      </button>
      <p className="mt-2 text-xs text-slate-soft">
        One row per flight number (a connection is two flights). Add dates to see completed vs upcoming flights and your status timeline.
      </p>
    </section>
  );
}
