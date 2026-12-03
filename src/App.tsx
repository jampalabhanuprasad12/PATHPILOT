import { lazy, Suspense, useEffect } from 'react';
import { AppProvider, useApp } from '@/context/AppContext';
import { ToastProvider } from '@/context/ToastContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { AppShell } from '@/components/AppShell';
import { useRoute, navigate } from '@/lib/router';
import Landing from '@/pages/Landing';
import Onboarding from '@/pages/Onboarding';

const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Discover = lazy(() => import('@/pages/Discover'));
const Roadmap = lazy(() => import('@/pages/Roadmap'));
const Learn = lazy(() => import('@/pages/Learn'));
const Projects = lazy(() => import('@/pages/Projects'));
const Opportunities = lazy(() => import('@/pages/Opportunities'));
const Agent = lazy(() => import('@/pages/Agent'));
const Journey = lazy(() => import('@/pages/Journey'));
const Report = lazy(() => import('@/pages/Report'));

const VALID = ['dashboard', 'discover', 'roadmap', 'learn', 'projects', 'opportunities', 'agent', 'journey', 'report'];
const PROTECTED = ['roadmap', 'learn', 'projects', 'opportunities', 'agent', 'journey', 'report'];

function Shell({ route, children }: { route: string; children: React.ReactNode }) {
  return <AppShell route={route}>{children}</AppShell>;
}

function Loading() {
  return (
    <div className="grid min-h-[50vh] place-items-center" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-sm text-slate-400"><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-electric-400" /> Preparing your workspace…</div>
    </div>
  );
}

function RouterContent() {
  const route = useRoute();
  const { state } = useApp();

  useEffect(() => {
    const hash = window.location.hash.replace(/^#\/?/, '');
    if (!hash || hash === '/') return;
    if (hash.startsWith('app/') && !VALID.includes(hash.replace('app/', ''))) navigate('dashboard');
  }, [route]);

  if (route === 'onboarding') return <Onboarding />;
  if (route === 'landing') return <Landing />;

  const page = route.startsWith('app/') ? route.replace('app/', '') : 'dashboard';

  if (PROTECTED.includes(page) && !state.profile?.onboarded) {
    return (
      <Shell route="discover">
        <div className="glass mx-auto max-w-lg p-8 text-center">
          <h1 className="display text-xl text-white">Finish onboarding first</h1>
          <p className="mt-2 text-sm text-slate-400">This module needs your profile to give relevant guidance.</p>
          <button className="btn-primary mt-5" onClick={() => navigate('onboarding')}>Continue onboarding</button>
        </div>
      </Shell>
    );
  }

  const pages: Record<string, React.ReactNode> = {
    dashboard: <Dashboard />, discover: <Discover />, roadmap: <Roadmap />, learn: <Learn />,
    projects: <Projects />, opportunities: <Opportunities />, agent: <Agent />, journey: <Journey />, report: <Report />,
  };

  return (
    <Shell route={page}>
      <Suspense fallback={<Loading />}>{pages[page] ?? <Dashboard />}</Suspense>
    </Shell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <ToastProvider>
          <RouterContent />
        </ToastProvider>
      </AppProvider>
    </ErrorBoundary>
  );
}
