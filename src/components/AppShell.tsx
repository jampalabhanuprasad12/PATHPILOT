import { useEffect, useState, type ReactNode } from 'react';
import { clsx } from 'clsx';
import {
  Bot, BookOpen, ChartNoAxesCombined, ChevronRight, Compass, FolderKanban,
  LayoutDashboard, LogOut, Map, Menu, Route as RouteIcon, ShieldCheck, Sparkles, Trophy, X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { careerById, careerReadiness, profileCompleteness } from '@/lib/engine';
import { navigate, type AppRoute } from '@/lib/router';
import { Badge, ProgressBar } from '@/components/ui';

const NAV: { id: AppRoute; label: string; icon: typeof LayoutDashboard; group: 'Plan' | 'Grow' | 'Track' }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Plan' },
  { id: 'discover', label: 'Career Discovery', icon: Compass, group: 'Plan' },
  { id: 'roadmap', label: 'My Roadmap', icon: Map, group: 'Plan' },
  { id: 'agent', label: 'Career Agent', icon: Bot, group: 'Plan' },
  { id: 'learn', label: 'Learning Companion', icon: BookOpen, group: 'Grow' },
  { id: 'projects', label: 'Project Builder', icon: FolderKanban, group: 'Grow' },
  { id: 'opportunities', label: 'Opportunities', icon: Trophy, group: 'Grow' },
  { id: 'journey', label: 'Journey Timeline', icon: RouteIcon, group: 'Track' },
  { id: 'report', label: 'Weekly Report', icon: ChartNoAxesCombined, group: 'Track' },
];

function NavList({ active, onNavigate }: { active: string; onNavigate: () => void }) {
  return (
    <nav aria-label="Main navigation" className="space-y-6">
      {(['Plan', 'Grow', 'Track'] as const).map((group) => (
        <div key={group}>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">{group}</p>
          <ul className="space-y-1">
            {NAV.filter((n) => n.group === group).map((item) => {
              const Icon = item.icon;
              const selected = active === item.id;
              return (
                <li key={item.id}>
                  <a
                    href={`#/app/${item.id}`}
                    aria-current={selected ? 'page' : undefined}
                    onClick={onNavigate}
                    className={clsx('group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition', selected ? 'bg-electric-500/15 text-white shadow-[inset_0_0_0_1px_rgba(91,140,255,.22)]' : 'text-slate-400 hover:bg-white/5 hover:text-white')}
                  >
                    <Icon size={17} className={selected ? 'text-electric-400' : 'text-slate-500 group-hover:text-slate-300'} aria-hidden="true" />
                    <span className="font-medium">{item.label}</span>
                    {selected && <ChevronRight size={14} className="ml-auto text-electric-400" aria-hidden="true" />}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function AppShell({ route, children }: { route: string; children: ReactNode }) {
  const { state, reset } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [route]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const career = careerById(state.profile?.targetCareerId ?? null);
  const readiness = state.profile && career ? careerReadiness(state.profile, state.roadmap, state.progress, career) : profileCompleteness(state.profile);

  return (
    <div className="min-h-screen lg:flex">
      <a href="#main-content" className="sr-only-focusable fixed left-4 top-4 z-[70] rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white">Skip to main content</a>

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/[0.07] bg-[#080d1b]/85 px-4 py-6 backdrop-blur-xl lg:flex">
        <button onClick={() => navigate('landing')} className="mb-9 flex items-center gap-2.5 px-2 text-left" aria-label="PathPilot home">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-electric-400 to-violet-500 text-white shadow-glow"><RouteIcon size={19} /></span>
          <span className="display text-lg tracking-tight text-white">Path<span className="text-electric-400">Pilot</span></span>
        </button>
        <div className="flex-1 overflow-y-auto"><NavList active={route} onNavigate={() => undefined} /></div>
        <div className="mt-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-300">Career readiness</span><Badge tone="blue">{state.profile?.isDemo ? 'Demo' : 'Live'}</Badge></div>
          <div className="mt-2.5"><ProgressBar value={readiness} /></div>
          <p className="mt-2 truncate text-[11px] text-slate-500">{career?.title ?? 'No goal selected yet'}</p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#080d1b]/80 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
            <button className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen} aria-controls="mobile-nav" aria-label={menuOpen ? 'Close menu' : 'Open menu'}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <button onClick={() => navigate('landing')} className="flex items-center gap-2 lg:hidden" aria-label="PathPilot home">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-electric-400 to-violet-500 text-white"><RouteIcon size={17} /></span>
              <span className="display text-base">Path<span className="text-electric-400">Pilot</span></span>
            </button>
            <div className="ml-auto flex items-center gap-2 sm:gap-4">
              {state.profile?.isDemo && <Badge tone="violet"><Sparkles size={11} /> Demo profile</Badge>}
              <span className="hidden text-sm text-slate-400 sm:inline">Hi, <strong className="text-white">{state.profile?.name ?? 'Student'}</strong></span>
              <button className="btn-ghost !px-2 !py-2" onClick={() => { if (window.confirm('Reset all PathPilot data on this device? This cannot be undone.')) { reset(); navigate('landing'); } }} aria-label="Reset and sign out"><LogOut size={17} /><span className="hidden sm:inline">Reset</span></button>
            </div>
          </div>
          {menuOpen && <div id="mobile-nav" className="border-t border-white/[0.07] bg-[#0b1124] px-4 py-4 lg:hidden"><NavList active={route} onNavigate={() => setMenuOpen(false)} /></div>}
        </header>

        <main id="main-content" className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9" tabIndex={-1}>
          {children}
        </main>

        <footer className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 pb-8 text-xs text-slate-500 sm:px-6">
          <span>© {new Date().getFullYear()} PathPilot</span>
          <span aria-hidden="true">·</span><span>Suggestions only — you decide your path.</span>
          <span className="ml-auto inline-flex items-center gap-1"><ShieldCheck size={13} /> Local-first data · no credentials required</span>
        </footer>
      </div>
    </div>
  );
}
