import { useEffect, useState } from 'react';
import { gameById, type GameId } from './core/games';

export type Route =
  | { name: 'home' }
  | { name: 'game'; id: GameId }
  | { name: 'play'; id: GameId };

export function parseRoute(hash: string): Route {
  const [a, b] = hash.replace(/^#\/?/, '').split('/');
  const g = b ? gameById(b) : undefined;
  if (g && a === 'hra') return { name: 'game', id: g.id };
  if (g && a === 'hraj') return { name: 'play', id: g.id };
  return { name: 'home' };
}

export const href = {
  home: '#/',
  game: (id: GameId) => `#/hra/${id}`,
  play: (id: GameId) => `#/hraj/${id}`,
};

export function go(to: string) {
  window.location.hash = to.replace(/^#/, '');
}

/** Tiny hash router – works on GitHub Pages without server rewrites. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parseRoute(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
