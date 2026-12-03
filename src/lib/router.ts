import { useEffect, useState } from 'react';

export const APP_ROUTES = ['dashboard', 'discover', 'roadmap', 'learn', 'projects', 'opportunities', 'agent', 'journey', 'report'] as const;
export type AppRoute = (typeof APP_ROUTES)[number];

export function currentRoute(): string {
  const hash = typeof window === 'undefined' ? '' : window.location.hash.replace(/^#\/?/, '');
  const path = hash.split('?')[0];
  return !path || path === '/' ? 'landing' : path;
}

export function navigate(route: AppRoute | 'landing' | 'onboarding') {
  window.location.hash = route === 'landing' ? '/' : route === 'onboarding' ? '/onboarding' : `/app/${route}`;
  window.scrollTo({ top: 0, behavior: 'auto' });
}

export function useRoute() {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const onHash = () => setRoute(currentRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return route;
}
