// Hash-based routing for the guided flow: each screen has its own URL (#flights, #results…)
// so the browser Back button works and plain <a href="#results"> links keep working.
import { useCallback, useEffect, useState } from 'react';

export const STEPS = [
  { id: 'profile', title: 'About you', short: 'You', description: 'Your status today, plus your balances (or import your activity).' },
  { id: 'flights', title: 'Flights', short: 'Flights', description: 'Choose how you earn, then add the flights you plan to take in 2027.' },
  { id: 'community', title: 'Atmos Community', short: 'Community', description: 'Pick a Community — we’ll show which one is worth the most for your trips.' },
  { id: 'partners', title: 'Partners', short: 'Partners', description: 'Hotels, cruises, car rentals, Lyft, dining, shopping and transfers.' },
  { id: 'cards', title: 'Credit & debit cards', short: 'Cards', description: 'Select the cards you hold and roughly what you spend in a year.' },
] as const;

export type StepId = (typeof STEPS)[number]['id'];
export type Route = 'home' | StepId | 'results' | 'all';

const ROUTES: Route[] = ['home', ...STEPS.map((s) => s.id), 'results', 'all'];

export function parseHash(hash: string): Route | null {
  const h = hash.replace(/^#\/?/, '');
  return (ROUTES as string[]).includes(h) ? (h as Route) : null;
}

export function stepIndex(route: Route): number {
  return STEPS.findIndex((s) => s.id === route);
}

/**
 * Current route from the URL hash. With no hash, `fallback()` decides
 * (returning visitors → results, new visitors → home).
 */
export function useRoute(fallback: () => Route): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(() => {
    if (typeof window === 'undefined') return fallback();
    return parseHash(window.location.hash) ?? fallback();
  });

  useEffect(() => {
    const onHash = () => {
      const r = parseHash(window.location.hash);
      if (r) {
        setRoute(r);
        window.scrollTo({ top: 0 });
      }
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((r: Route) => {
    if (window.location.hash === `#${r}`) {
      setRoute(r);
      window.scrollTo({ top: 0 });
    } else {
      window.location.hash = r; // fires hashchange → setRoute + scroll
    }
  }, []);

  return [route, navigate];
}
