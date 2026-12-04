import { Suspense, lazy, useEffect, useState } from 'react';
import { useReducedMotion, motion } from 'framer-motion';
import {
  ArrowRight, Bot, ChartNoAxesCombined, Compass, FolderKanban, GraduationCap,
  Map, Route as RouteIcon, ShieldCheck, Sparkles, Target, Trophy, BookOpen,
} from 'lucide-react';
import { CAREERS, CAREER_MAP } from '@/data/careers';
import { useApp } from '@/context/AppContext';
import { createDemoProfile, generateRoadmap, generateWeeklyPlan, uid, today } from '@/lib/engine';
import { navigate } from '@/lib/router';
import { Badge, Button, Card, Reveal } from '@/components/ui';
import { CareerSceneStatic } from '@/components/three/CareerFallback';

const CareerScene = lazy(() => import('@/components/three/CareerScene'));

/**
 * Keep the ~977 kB Three.js chunk off the critical path. The static illustration
 * renders immediately; the WebGL scene is only requested once the browser is idle,
 * and never when the visitor prefers reduced motion.
 */
function DeferredCareerScene() {
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (reduce) return;
    const idleWindow = window as Window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number;
    if (typeof idleWindow.requestIdleCallback === 'function') {
      idleId = idleWindow.requestIdleCallback(() => setReady(true), { timeout: 1500 });
    } else {
      idleId = window.setTimeout(() => setReady(true), 900);
    }
    return () => {
      if (typeof idleWindow.cancelIdleCallback === 'function') idleWindow.cancelIdleCallback(idleId);
      else window.clearTimeout(idleId);
    };
  }, [reduce]);

  return <Suspense fallback={<CareerSceneStatic />}>{reduce || !ready ? <CareerSceneStatic /> : <CareerScene />}</Suspense>;
}

const FEATURES = [
  { icon: Compass, title: 'Career discovery', body: 'Compare paths against your interests, skills and stage — with reasons, not verdicts.' },
  { icon: Map, title: 'Adaptive roadmap', body: 'A staged plan with objectives, resources, assignments and checklists that evolves with you.' },
  { icon: BookOpen, title: 'Learning companion', body: 'Curated free resources, skill-gap analysis and a weekly schedule sized to your time.' },
  { icon: FolderKanban, title: 'Project builder', body: 'Real-world project briefs with milestones, technologies and GitHub guidance.' },
  { icon: Trophy, title: 'Opportunities hub', body: 'Verified directories, honest match explanations, bookmarks and application tracking.' },
  { icon: Bot, title: 'Career agent', body: 'One place to ask “what next?” — with accepted, rejected and modified suggestions.' },
];

const STEPS = [
  { n: '01', title: 'Tell us where you are', body: 'A short, skippable onboarding captures your stage, interests and time — not your whole life story.' },
  { n: '02', title: 'See directions, not verdicts', body: 'Compare suggested careers with transparent reasons, required skills and alternatives.' },
  { n: '03', title: 'Follow a living roadmap', body: 'Work through stages, tick checklists and watch your readiness map update automatically.' },
  { n: '04', title: 'Turn learning into evidence', body: 'Pick a project, save a real opportunity and get a weekly plan you can actually finish.' },
];

export default function Landing() {
  const reduce = useReducedMotion();
  const { dispatch } = useApp();

  const startDemo = () => {
    const profile = createDemoProfile();
    const career = CAREER_MAP['python-developer']!;
    const roadmap = generateRoadmap(profile, career);
    const plan = generateWeeklyPlan(profile, roadmap, { completedStageIds: [], completedChecklistIds: [] });
    dispatch({ type: 'state/reset' });
    dispatch({ type: 'profile/set', profile });
    dispatch({ type: 'career/select', id: career.id, roadmap });
    dispatch({ type: 'project/add', projectId: 'local-scholarship-finder' });
    dispatch({ type: 'weekly/add', plan });
    dispatch({ type: 'timeline/add', event: { id: uid('event'), title: 'Demo journey loaded', detail: 'Arjun — first-year B.Tech CSE, Python fundamentals, 2 hours/day.', kind: 'profile', createdAt: today() } });
    navigate('dashboard');
  };

  return (
    <div className="min-h-screen overflow-hidden">
      <a href="#main" className="sr-only-focusable fixed left-4 top-4 z-[70] rounded-lg bg-electric-500 px-4 py-2 text-sm font-semibold text-white">Skip to content</a>

      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#070a14]/75 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3.5 sm:px-6">
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2.5" aria-label="PathPilot home">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-electric-400 to-violet-500 text-white shadow-glow"><RouteIcon size={19} /></span>
            <span className="display text-lg tracking-tight">Path<span className="text-electric-400">Pilot</span></span>
          </button>
          <nav aria-label="Landing navigation" className="ml-auto hidden items-center gap-7 text-sm text-slate-400 md:flex">
            <a className="transition hover:text-white" href="#how">How it works</a>
            <a className="transition hover:text-white" href="#features">Features</a>
            <a className="transition hover:text-white" href="#paths">Career paths</a>
            <a className="transition hover:text-white" href="#why">Why PathPilot</a>
          </nav>
          <button className="btn-secondary ml-auto !px-3 !py-2 md:ml-0" onClick={() => navigate('dashboard')}>Open workspace</button>
        </div>
      </header>

      <main id="main">
        <section className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 pb-10 pt-14 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-16 lg:pt-20">
          <div>
            <motion.div initial={reduce ? undefined : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <Badge tone="blue"><Sparkles size={12} /> A personal career operating system</Badge>
              <h1 className="display mt-6 max-w-2xl text-[2.65rem] leading-[1.05] text-white sm:text-6xl">
                Your Future Doesn't{' '}<br />Need <span className="bg-gradient-to-r from-electric-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">Guesswork.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
                PathPilot helps students after Class 10, Intermediate and in college move from “what should I do?” to a clear roadmap: the right skills, projects, opportunities and a next action you can take today.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button onClick={() => navigate('onboarding')}>Start My Career Journey <ArrowRight size={17} /></Button>
                <Button variant="secondary" onClick={() => document.getElementById('paths')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })}>Explore Career Paths</Button>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-400" /> No account or API key needed</span>
                <span className="inline-flex items-center gap-1.5"><GraduationCap size={14} className="text-electric-400" /> Built for 3 education stages</span>
              </div>
            </motion.div>
          </div>
          <div className="relative">
            <div className="absolute inset-x-8 top-1/2 h-44 -translate-y-1/2 rounded-full bg-electric-500/10 blur-3xl" aria-hidden="true" />
            <div className="relative rounded-3xl border border-white/[0.07] bg-white/[0.02] p-2 shadow-glass">
              <DeferredCareerScene />
              <div className="pointer-events-none absolute inset-x-6 bottom-5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                <span>Explore</span><span>Build</span><span>Apply</span><span>Grow</span>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <Reveal><div className="mb-10 flex flex-wrap items-end justify-between gap-4"><div><p className="kicker mb-3">How PathPilot works</p><h2 className="display text-3xl text-white sm:text-4xl">From confusion to a plan you can follow</h2></div><p className="max-w-md text-sm text-slate-400">Every module feeds the next one. Complete a milestone and your dashboard, readiness map and agent all see the change.</p></div></Reveal>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <Reveal key={step.n} delay={i * 0.08}>
                <Card className="relative h-full overflow-hidden p-6">
                  <span className="font-display text-5xl font-extrabold text-white/[0.07]">{step.n}</span>
                  <h3 className="display mt-2 text-lg text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{step.body}</p>
                  <div className="mt-5 h-px w-full bg-gradient-to-r from-electric-400/60 to-transparent" />
                </Card>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <Reveal><p className="kicker mb-3">One system, six connected modules</p><h2 className="display max-w-2xl text-3xl text-white sm:text-4xl">Everything a career decision needs, in one place</h2></Reveal>
          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, i) => {
              const Icon = feature.icon;
              return (
                <Reveal key={feature.title} delay={i * 0.05}>
                  <Card className="group h-full transition hover:border-electric-400/25 hover:bg-white/[0.055]">
                    <span className="grid h-11 w-11 place-items-center rounded-xl border border-electric-400/20 bg-electric-500/10 text-electric-400"><Icon size={20} /></span>
                    <h3 className="display mt-5 text-base text-white">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{feature.body}</p>
                  </Card>
                </Reveal>
              );
            })}
          </div>
        </section>

        <section id="paths" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <Reveal><div className="mb-9 flex flex-wrap items-end justify-between gap-4"><div><p className="kicker mb-3">Explore career paths</p><h2 className="display text-3xl text-white sm:text-4xl">Directions worth investigating</h2></div><Button variant="secondary" onClick={() => navigate('onboarding')}>Get personal matches <ArrowRight size={16} /></Button></div></Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CAREERS.slice(0, 4).map((career) => (
              <Reveal key={career.id}>
                <Card className="h-full">
                  <Badge tone={career.track === 'design' ? 'violet' : career.track === 'data' ? 'blue' : 'neutral'}>{career.track}</Badge>
                  <h3 className="display mt-4 text-lg text-white">{career.title}</h3>
                  <p className="mt-2 text-sm text-slate-400">{career.tagline}</p>
                  <p className="mt-4 line-clamp-2 text-xs text-slate-500">{career.summary}</p>
                </Card>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="demo" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <Reveal>
            <Card className="relative overflow-hidden border-electric-400/20 bg-gradient-to-br from-electric-500/[0.09] via-violet-500/[0.05] to-transparent p-7 sm:p-10">
              <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_.9fr]">
                <div>
                  <Badge tone="violet">Demonstration profile · Arjun</Badge>
                  <h2 className="display mt-5 text-3xl text-white sm:text-4xl">Watch one student go from stuck to shipping</h2>
                  <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300">Arjun is a first-year B.Tech CSE student who knows Python fundamentals and has two hours a day. Load his clearly-labelled demo profile to see onboarding, career suggestions, a roadmap, learning tasks, a project, matched opportunities, a weekly plan and a milestone that updates the dashboard.</p>
                  <div className="mt-6 flex flex-wrap gap-3"><Button onClick={startDemo}>Run Arjun's demo journey <ArrowRight size={17} /></Button><Button variant="secondary" onClick={() => navigate('onboarding')}>Create my own profile</Button></div>
                </div>
                <ul className="space-y-2.5" aria-label="Demo journey steps">
                  {['Onboarding completed · 2 hours/day', 'Goal selected · Python Developer', 'Roadmap generated · 8 stages', 'Project chosen · Scholarship Finder', 'Weekly plan + milestone tracking'].map((item) => (
                    <li key={item} className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#0b1124]/60 px-4 py-3 text-sm text-slate-300"><span className="h-1.5 w-1.5 rounded-full bg-electric-400" />{item}</li>
                  ))}
                </ul>
              </div>
            </Card>
          </Reveal>
        </section>

        <section id="why" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <Reveal><div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr]">
            <div><p className="kicker mb-3">Why PathPilot</p><h2 className="display text-3xl text-white sm:text-4xl">Honest guidance beats confident guesses</h2><p className="mt-4 text-sm leading-relaxed text-slate-400">Short assessments cannot determine a future. PathPilot shows why a path fits, what it would take to try it and what you can do this week. You keep the decision.</p></div>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { icon: Target, title: 'Transparent reasons', body: 'Every suggestion links back to your answers.' },
                { icon: ChartNoAxesCombined, title: 'Real progress', body: 'Readiness comes from your own completed work.' },
                { icon: ShieldCheck, title: 'Clear boundaries', body: 'Demo data is labelled. Live AI is opt-in and identified.' },
              ].map((item) => { const Icon = item.icon; return <Card key={item.title}><Icon size={19} className="text-cyan-400" /><h3 className="display mt-4 text-sm text-white">{item.title}</h3><p className="mt-2 text-xs leading-relaxed text-slate-400">{item.body}</p></Card>; })}
            </div>
          </div></Reveal>
        </section>
      </main>

      <footer className="border-t border-white/[0.07] bg-[#070a14]/60">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div><div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-electric-400 to-violet-500"><RouteIcon size={17} /></span><span className="display text-base">Path<span className="text-electric-400">Pilot</span></span></div><p className="mt-3 max-w-xs text-xs leading-relaxed text-slate-500">A personal career operating system for students who want clarity without someone deciding for them.</p></div>
          <div><h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Product</h3><ul className="mt-3 space-y-2 text-xs text-slate-500"><li><a href="#features" className="hover:text-white">Features</a></li><li><a href="#how" className="hover:text-white">How it works</a></li><li><a href="#paths" className="hover:text-white">Career paths</a></li></ul></div>
          <div><h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Workspace</h3><ul className="mt-3 space-y-2 text-xs text-slate-500"><li><button onClick={() => navigate('dashboard')} className="hover:text-white">Dashboard</button></li><li><button onClick={() => navigate('agent')} className="hover:text-white">Career Agent</button></li><li><button onClick={() => navigate('opportunities')} className="hover:text-white">Opportunities</button></li></ul></div>
          <div><h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Get started</h3><ul className="mt-3 space-y-2 text-xs text-slate-500"><li><button onClick={() => navigate('onboarding')} className="hover:text-white">Create a profile</button></li><li><button onClick={startDemo} className="hover:text-white">Run the demo</button></li><li><button onClick={() => navigate('dashboard')} className="hover:text-white">Open workspace</button></li></ul></div>
        </div>
        <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 pb-8 text-[11px] text-slate-600 sm:px-6"><span>© {new Date().getFullYear()} PathPilot. Built for students, not algorithms.</span><span className="ml-auto">No fake listings · No fake statistics · No forced decisions.</span></div>
      </footer>
    </div>
  );
}
