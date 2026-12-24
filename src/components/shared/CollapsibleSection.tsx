import { useState } from 'react';

interface Props {
  id: string;
  step: number;
  icon: React.ReactNode;
  title: string;
  description: string;
  defaultOpen?: boolean;
  points: number;
  statusPoints: number;
  children: React.ReactNode;
}

export default function CollapsibleSection({ id, step, icon, title, description, defaultOpen = true, points, statusPoints, children }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const active = points > 0 || statusPoints > 0;

  return (
    <section id={id} className="card overflow-hidden scroll-mt-4">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="group flex w-full items-center gap-4 px-5 sm:px-6 py-5 text-left cursor-pointer">
        <span
          className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-lg transition-colors ${
            active ? 'bg-gradient-to-br from-lagoon to-midnight-2 text-white' : 'bg-mist text-midnight-2'
          }`}
        >
          {icon}
          <span className="absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-field text-[10px] font-bold text-midnight ring-1 ring-midnight/10">
            {step}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-semibold text-midnight">{title}</span>
          <span className="block text-xs text-slate-soft truncate">{description}</span>
        </span>
        <span className={`hidden sm:block text-right text-xs num ${active ? '' : 'opacity-0'}`}>
          <span className="block">
            <span className="font-bold text-points">{points.toLocaleString()}</span> <span className="text-slate-soft">pts</span>
          </span>
          <span className="block">
            <span className="font-bold text-status">{statusPoints.toLocaleString()}</span> <span className="text-slate-soft">SP</span>
          </span>
        </span>
        <span className={`grid h-8 w-8 place-items-center rounded-full bg-mist text-slate-soft transition-transform group-hover:text-ink ${open ? 'rotate-180' : ''}`}>
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
            <path d="M5.2 7.7a.75.75 0 0 1 1.06.04L10 11.6l3.74-3.86a.75.75 0 1 1 1.08 1.04l-4.28 4.42a.75.75 0 0 1-1.08 0L5.16 8.78a.75.75 0 0 1 .04-1.06Z" />
          </svg>
        </span>
      </button>
      {open && <div className="border-t border-midnight/6 px-5 sm:px-6 py-5 bg-gradient-to-b from-mist/40 to-transparent">{children}</div>}
    </section>
  );
}
