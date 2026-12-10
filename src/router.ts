import { useEffect, useState } from 'react';

export type Route = 'hub' | 'kim' | 'sprint';

function parse(hash: string): Route {
  const r = hash.replace(/^#\/?/, '');
  return r === 'kim' || r === 'sprint' ? r : 'hub';
}

/** Tiny hash router – works on GitHub Pages without server rewrites. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parse(window.location.hash));
  useEffect(() => {
    const on = () => {
      setRoute(parse(window.location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}
