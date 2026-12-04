import { useMemo } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight, Bot, CalendarClock, CheckCircle2, Circle, FolderGit2, Map, Sparkles, Target, Trophy } from 'lucide-react';
import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts';
import { OPPORTUNITY_MAP } from '@/data/opportunities';
import { PROJECT_MAP } from '@/data/projects';
import { useApp } from '@/context/AppContext';
import { careerById, careerReadiness, completedChecklistCount, matchOpportunities, nextBestAction, skillProgress, stageLabel, stageStatus, totalChecklistCount } from '@/lib/engine';
import { navigate } from '@/lib/router';
import { Badge, Button, Card, EmptyState, ProgressBar } from '@/components/ui';

function activeDays(dates: string[]): number {
  const uniqueDays = new Set(dates.map((d) => d.slice(0, 10)));
  let streak = 0;
  const cursor = new Date();
  for (;;) {
    const key = cursor.toISOString().slice(0, 10);
    if (!uniqueDays.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export default function Dashboard() {
  const { state } = useApp();
  const reduce = useReducedMotion();
  const profile = state.profile;
  const career = careerById(profile?.targetCareerId ?? null);
  const roadmap = state.roadmap;
  const streak = useMemo(() => activeDays(state.timeline.map((e) => e.createdAt)), [state.timeline]);

  const readiness = profile && career ? careerReadiness(profile, roadmap, state.progress, career) : 0;
  const skills = useMemo(() => profile && career ? skillProgress(profile, roadmap, state.progress, career) : [], [profile, career, roadmap, state.progress]);
  const chartData = skills.map((s) => ({ skill: s.name.length > 12 ? `${s.name.slice(0, 11)}…` : s.name, level: s.level * 25 }));
  const activeStageIndex = roadmap?.stages.findIndex((s, i) => stageStatus(s, i, roadmap, state.progress) === 'active') ?? -1;
  const activeStage = activeStageIndex >= 0 ? roadmap?.stages[activeStageIndex] : null;
  const pending = activeStage?.checklist.filter((c) => !state.progress.completedChecklistIds.includes(c.id)).slice(0, 3) ?? [];
  const next = nextBestAction(state, career);
  const nextRoute = next.kind === 'project' ? 'projects' : next.kind === 'opportunity' ? 'opportunities' : next.kind === 'learn' ? 'learn' : next.kind === 'milestone' ? 'roadmap' : /weekly plan|action plan/i.test(next.title) ? 'learn' : /career direction/i.test(next.title) ? 'discover' : 'roadmap';
  const plan = state.weeklyPlans[0];
  const todayTask = plan?.days.find((d) => !d.done && d.minutes > 0);
  const matches = profile && career ? matchOpportunities(profile, career, skills.filter((s) => s.level < 3)).slice(0, 2) : [];
  const recentProjects = state.projects.slice(0, 3);
  const done = completedChecklistCount(roadmap, state.progress);
  const total = totalChecklistCount(roadmap);

  if (!profile) {
    return (
      <div className="space-y-6">
        <div className="glass relative overflow-hidden p-8 sm:p-12">
          <Badge tone="blue"><Sparkles size={12} /> Welcome to PathPilot</Badge>
          <h1 className="display mt-5 max-w-2xl text-3xl leading-tight text-white sm:text-5xl">Your career journey starts with one honest answer: where are you now?</h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-400">Build a profile, compare career directions and follow a roadmap that changes as you learn. Nothing here is decided for you — and no API key is required.</p>
          <div className="mt-7 flex flex-wrap gap-3"><Button onClick={() => navigate('onboarding')}>Start my journey <ArrowRight size={16} /></Button><Button variant="secondary" onClick={() => navigate('landing')}>Back to overview</Button></div>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[{ icon: Target, title: '1 · Understand', body: 'Interests, skills and time — not a personality verdict.' }, { icon: Map, title: '2 · Act', body: 'Roadmap, projects and weekly plans you can finish.' }, { icon: Trophy, title: '3 · Progress', body: 'Every checklist tick updates your real readiness.' }].map((item) => { const Icon = item.icon; return <Card key={item.title}><Icon size={18} className="text-electric-400" /><h2 className="display mt-3 text-base text-white">{item.title}</h2><p className="mt-1.5 text-xs text-slate-400">{item.body}</p></Card>; })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="kicker mb-2">{profile.isDemo ? 'Demonstration profile' : 'Your workspace'}</p><h1 className="display text-3xl text-white sm:text-4xl">Welcome back, {profile.name}.</h1><p className="mt-2 text-sm text-slate-400">{career ? `Working toward ${career.title}` : 'No goal selected yet'} · {stageLabel(profile.stage || 'college')} · {profile.studyHours} h/day</p></div>
        <div className="flex flex-wrap gap-2">{!career && <Button onClick={() => navigate('discover')}>Choose a direction <ArrowRight size={16} /></Button>}<Button variant="secondary" onClick={() => navigate('agent')}><Bot size={16} /> Ask Career Agent</Button></div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card><div className="flex items-center justify-between"><p className="text-xs uppercase tracking-wider text-slate-500">Career readiness</p><Target size={16} className="text-electric-400" /></div><p className="display mt-3 text-4xl text-white">{readiness}<span className="text-lg text-slate-500">%</span></p><div className="mt-3"><ProgressBar value={readiness} /></div><p className="mt-2 text-[11px] text-slate-500">From your skills and completed work.</p></Card>
        <Card><div className="flex items-center justify-between"><p className="text-xs uppercase tracking-wider text-slate-500">Active streak</p><Sparkles size={16} className="text-violet-400" /></div><p className="display mt-3 text-4xl text-white">{streak}<span className="ml-1 text-sm text-slate-500">days</span></p><p className="mt-3 text-[11px] text-slate-500">Consecutive days with a recorded action.</p></Card>
        <Card><div className="flex items-center justify-between"><p className="text-xs uppercase tracking-wider text-slate-500">Roadmap progress</p><Map size={16} className="text-cyan-400" /></div><p className="display mt-3 text-4xl text-white">{done}<span className="text-lg text-slate-500">/{total || 0}</span></p><div className="mt-3"><ProgressBar value={total ? (done / total) * 100 : 0} tone="green" /></div><p className="mt-2 truncate text-[11px] text-slate-500">{activeStage?.title ?? (roadmap ? 'All stages complete' : 'No roadmap')}</p></Card>
        <Card><div className="flex items-center justify-between"><p className="text-xs uppercase tracking-wider text-slate-500">Applications tracked</p><Trophy size={16} className="text-amber-400" /></div><p className="display mt-3 text-4xl text-white">{state.applications.length}</p><p className="mt-3 text-[11px] text-slate-500">{state.applications.filter((a) => a.status === 'applied').length} marked applied</p></Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
        <Card className="border-electric-400/20 bg-gradient-to-br from-electric-500/[0.07] to-transparent">
          <div className="flex items-start justify-between gap-3"><div><p className="kicker mb-2">Next best action</p><h2 className="display text-xl text-white">{next.title}</h2></div><Badge tone="blue">Recommended now</Badge></div>
          <p className="mt-2 text-sm text-slate-300">{next.detail}</p>
          <p className="mt-3 text-xs text-slate-400"><strong className="text-slate-200">Why this:</strong> {next.why}</p>
          <div className="mt-5 flex flex-wrap gap-2"><Button size="sm" onClick={() => navigate(nextRoute)}>Do it now <ArrowRight size={14} /></Button><Button size="sm" variant="secondary" onClick={() => navigate('agent')}>Discuss with agent</Button></div>
        </Card>

        <Card>
          <div className="flex items-center justify-between"><div><p className="kicker mb-2">Career Readiness Map</p><h2 className="display text-lg text-white">Skills against your goal</h2></div>{career && <Badge>{career.title}</Badge>}</div>
          {chartData.length ? (
            <figure className="mt-4">
              <div className="h-52 w-full" role="img" aria-label="Radar chart of skill levels against target career requirements">
                <ResponsiveContainer width="100%" height="100%"><RadarChart data={chartData} outerRadius="70%"><PolarGrid stroke="rgba(148,163,220,.18)" /><PolarAngleAxis dataKey="skill" tick={{ fill: '#9aa5c0', fontSize: 9 }} /><Tooltip contentStyle={{ background: '#111830', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, fontSize: 12 }} formatter={(v) => [`${v}%`, 'Level']} /><Radar dataKey="level" stroke="#5B8CFF" fill="#5B8CFF" fillOpacity={0.24} animationDuration={reduce ? 0 : 700} /></RadarChart></ResponsiveContainer>
              </div>
              <figcaption className="sr-only">Skill levels for {career?.title ?? 'your goal'}: {skills.map((skill) => `${skill.name} ${skill.level * 25} percent`).join(', ')}.</figcaption>
            </figure>
          ) : <p className="mt-6 text-xs text-slate-500">Choose a career to see your readiness map.</p>}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <div className="flex items-center justify-between"><h2 className="display text-lg text-white">Today's actions</h2><Map size={16} className="text-slate-500" /></div>
          {pending.length ? <ul className="mt-4 space-y-2">{pending.map((item) => <li key={item.id} className="flex gap-2 text-xs text-slate-300"><Circle size={11} className="mt-0.5 shrink-0 text-electric-400" />{item.label}</li>)}</ul> : <p className="mt-4 text-xs text-slate-500">No open checklist items in your active stage.</p>}
          {todayTask && <div className="mt-4 rounded-xl border border-white/[0.08] bg-white/[0.025] p-3"><p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Next planned task</p><p className="mt-1 text-xs text-slate-300">{todayTask.task}</p><p className="mt-1 text-[11px] text-slate-500">{todayTask.minutes} minutes</p></div>}
          <Button variant="ghost" size="sm" className="mt-4" onClick={() => navigate('roadmap')}>Open roadmap <ArrowRight size={13} /></Button>
        </Card>

        <Card>
          <div className="flex items-center justify-between"><h2 className="display text-lg text-white">Opportunities</h2><Trophy size={16} className="text-slate-500" /></div>
          {matches.length ? <ul className="mt-4 space-y-3">{matches.map((m) => <li key={m.opportunity.id} className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3"><div className="flex items-start justify-between gap-2"><p className="text-xs font-semibold text-white">{m.opportunity.title}</p><Badge tone="blue">{m.score}</Badge></div><p className="mt-1 text-[11px] text-slate-400">{m.reasons[0]}</p><p className="mt-1 text-[10px] text-slate-500">{m.opportunity.source === 'sample' ? 'DEMO record — not real' : `Source: ${m.opportunity.provider}`}</p></li>)}</ul> : <p className="mt-4 text-xs text-slate-500">Choose a goal to see matched directories.</p>}
          <Button variant="ghost" size="sm" className="mt-4" onClick={() => navigate('opportunities')}>Explore all <ArrowRight size={13} /></Button>
        </Card>

        <Card>
          <div className="flex items-center justify-between"><h2 className="display text-lg text-white">Recent projects</h2><FolderGit2 size={16} className="text-slate-500" /></div>
          {recentProjects.length ? <ul className="mt-4 space-y-3">{recentProjects.map((p) => <li key={p.id} className="flex items-start gap-2"><CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-400" /><div><p className="text-xs font-semibold text-white">{PROJECT_MAP[p.projectId]?.title ?? p.projectId}</p><p className="mt-0.5 text-[11px] capitalize text-slate-500">{p.status.replace('-', ' ')}</p></div></li>)}</ul> : <p className="mt-4 text-xs text-slate-500">No projects saved yet.</p>}
          <Button variant="ghost" size="sm" className="mt-4" onClick={() => navigate('projects')}>Browse briefs <ArrowRight size={13} /></Button>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
        <Card><div className="flex items-center justify-between"><div><p className="kicker mb-2">Weekly summary</p><h2 className="display text-lg text-white">What actually happened</h2></div><CalendarClock size={16} className="text-slate-500" /></div>
          {plan ? <><div className="mt-4"><ProgressBar value={(plan.days.filter((d) => d.done).length / 5) * 100} label="Plan completion" tone="green" /></div><ul className="mt-4 space-y-2 text-xs text-slate-300"><li>• {plan.days.filter((d) => d.done).length} of 5 study days completed</li><li>• {state.progress.completedChecklistIds.length} checklist items completed overall</li><li>• {state.timeline.filter((e) => e.kind === 'milestone').length} {state.timeline.filter((e) => e.kind === 'milestone').length === 1 ? 'milestone' : 'milestones'} in your timeline</li></ul></> : <EmptyState title="No weekly plan yet" description="Generate a plan from your roadmap and track real completion." action={<Button size="sm" onClick={() => navigate('learn')}>Create plan</Button>} />}
        </Card>
        <Card><div className="flex items-center justify-between"><div><p className="kicker mb-2">Upcoming deadlines</p><h2 className="display text-lg text-white">Verified dates only</h2></div><CalendarClock size={16} className="text-slate-500" /></div><ul className="mt-4 space-y-2">{state.applications.filter((a) => a.status !== 'closed').slice(0, 3).map((a) => <li key={a.id} className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3 text-xs text-slate-300"><p className="font-semibold text-white">{OPPORTUNITY_MAP[a.opportunityId]?.title ?? a.opportunityId}</p><p className="mt-1 text-[11px] text-slate-500">No verified deadline stored — check the source page.</p></li>)}</ul>{state.applications.length === 0 && <p className="mt-4 text-xs text-slate-500">Nothing tracked yet. PathPilot never invents a deadline.</p>}</Card>
      </div>
    </div>
  );
}
