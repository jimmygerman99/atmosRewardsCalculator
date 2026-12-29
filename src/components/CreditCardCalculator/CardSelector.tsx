import { CARDS } from '../../engine';

interface Props {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export default function CardSelector({ selectedIds, onChange }: Props) {
  function toggle(id: string) {
    onChange(selectedIds.includes(id) ? selectedIds.filter((s) => s !== id) : [...selectedIds, id]);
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
              const selected = selectedIds.includes(card.id);
              return (
                <button
                  key={card.id}
                  onClick={() => toggle(card.id)}
                  className={`px-3.5 py-1.5 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
                    selected ? 'bg-primary border-primary text-white' : 'bg-field border-line/15 text-ink hover:border-lagoon/60'
                  }`}
                >
                  {card.name}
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
