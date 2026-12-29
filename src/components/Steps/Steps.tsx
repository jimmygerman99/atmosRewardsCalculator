import { STEPS, type Route, type StepId } from '../route';

/** Clickable progress bar: You → Flights → Community → Partners → Cards → Results. */
export function Stepper({ current, done }: { current: Route; done: Partial<Record<StepId, boolean>> }) {
  const idx = STEPS.findIndex((s) => s.id === current);
  const pct = current === 'results' ? 100 : idx < 0 ? 0 : ((idx + 1) / (STEPS.length + 1)) * 100;
  return (
    <nav aria-label="Steps" className="card px-3 sm:px-4 py-3">
      <ol className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none]">
        {STEPS.map((s, i) => {
          const active = s.id === current;
          return (
            <li key={s.id} className="shrink-0">
              <a
                href={`#${s.id}`}
                aria-current={active ? 'step' : undefined}
                className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active ? 'bg-primary text-white' : 'text-slate-soft hover:bg-paper-2 hover:text-ink'
                }`}
              >
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${
                    active ? 'bg-white/20' : done[s.id] ? 'bg-aurora/20 text-status' : 'bg-mist text-slate-soft'
                  }`}
                >
                  {done[s.id] && !active ? '✓' : i + 1}
                </span>
                {s.short}
              </a>
            </li>
          );
        })}
        <li className="shrink-0">
          <a
            href="#results"
            aria-current={current === 'results' ? 'step' : undefined}
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              current === 'results' ? 'bg-sunset text-white' : 'text-slate-soft hover:bg-paper-2 hover:text-ink'
            }`}
          >
            <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] ${current === 'results' ? 'bg-white/20' : 'bg-mist'}`}>★</span>
            Results
          </a>
        </li>
      </ol>
      <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-mist">
        <div className="h-full rounded-full bg-gradient-to-r from-lagoon to-aurora transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
    </nav>
  );
}

/** One step on screen: header, content, and Back / Next. */
export function StepFrame({
  step,
  icon,
  points,
  statusPoints,
  children,
}: {
  step: StepId;
  icon: React.ReactNode;
  points: number;
  statusPoints: number;
  children: React.ReactNode;
}) {
  const i = STEPS.findIndex((s) => s.id === step);
  const info = STEPS[i];
  const prev = i === 0 ? 'home' : STEPS[i - 1].id;
  const next = i === STEPS.length - 1 ? 'results' : STEPS[i + 1].id;
  const active = points > 0 || statusPoints > 0;

  return (
    <section className="card overflow-hidden" aria-labelledby={`step-${step}`}>
      <header className="flex items-start gap-4 border-b border-line/8 px-5 sm:px-7 pt-6 pb-5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-lagoon to-midnight-2 text-white">{icon}</span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow text-link">
            Step {i + 1} of {STEPS.length}
          </p>
          <h2 id={`step-${step}`} className="mt-0.5 font-display text-2xl sm:text-3xl font-semibold text-heading">
            {info.title}
          </h2>
          <p className="mt-1 text-sm text-slate-soft">{info.description}</p>
        </div>
        <div className={`hidden sm:block shrink-0 text-right text-xs num ${active ? '' : 'opacity-0'}`}>
          <p>
            <b className="text-points">{points.toLocaleString()}</b> <span className="text-slate-soft">pts</span>
          </p>
          <p>
            <b className="text-status">{statusPoints.toLocaleString()}</b> <span className="text-slate-soft">SP</span>
          </p>
        </div>
      </header>

      <div className="px-5 sm:px-7 py-6">{children}</div>

      <footer className="flex items-center justify-between gap-3 border-t border-line/8 bg-paper-2/60 px-5 sm:px-7 py-4">
        <a href={`#${prev}`} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-soft transition-colors hover:bg-paper hover:text-ink">
          ← {i === 0 ? 'Home' : 'Back'}
        </a>
        <div className="flex items-center gap-3">
          {next !== 'results' && (
            <a href="#results" className="hidden text-xs font-semibold text-slate-soft underline-offset-2 hover:text-ink hover:underline sm:inline">
              Skip to results
            </a>
          )}
          <a
            href={`#${next}`}
            className={`rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-colors ${
              next === 'results' ? 'bg-sunset hover:bg-sunset/90' : 'bg-primary hover:bg-primary-hover'
            }`}
          >
            {next === 'results' ? 'See my results →' : `Next: ${STEPS[i + 1].short} →`}
          </a>
        </div>
      </footer>
    </section>
  );
}
