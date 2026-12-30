import { CARDS } from '../../engine';
import { baseCardId } from './cardInstances';

interface Props {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export default function CardSelector({ selectedIds, onChange }: Props) {
  const countOf = (id: string) => selectedIds.filter((k) => baseCardId(k) === id).length;
  function toggle(id: string) {
    onChange(countOf(id) > 0 ? selectedIds.filter((k) => baseCardId(k) !== id) : [...selectedIds, id]);
  }

  const groups: { title: string; kind: 'credit' | 'debit' }[] = [
    { title: 'Credit cards', kind: 'credit' },
    { title: 'Debit cards', kind: 'debit' },
  ];

  return (
    <div className="mb-6 flex flex-col gap-4">
      {groups.map((g) => (
        <div key={g.kind}>
          <h2 className="text-sm font-semibold text-ink mb-2">{g.title}</h2>
          <div className="flex flex-wrap gap-2">
            {CARDS.filter((c) => c.kind === g.kind).map((card) => {
              const count = countOf(card.id);
              const selected = count > 0;
              return (
                <button
                  key={card.id}
                  onClick={() => toggle(card.id)}
                  className={`px-3.5 py-1.5 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
                    selected ? 'bg-primary border-primary text-white' : 'bg-field border-line/15 text-ink hover:border-lagoon/60'
                  }`}
                >
                  {card.name}
                  {count > 1 && <span className="ml-1.5 rounded-full bg-white/20 px-1.5 text-xs">×{count}</span>}
                  {card.provisional && <span className={`ml-1.5 text-[11px] ${selected ? 'text-amber-300' : 'text-amber-600 dark:text-amber-300'}`}>estimate</span>}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
