import { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Download, FileText, Sparkles, Target, TrendingUp } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { careerById, careerReadiness, completedChecklistCount, generateWeeklyPlan, nextBestAction, skillGaps, skillProgress, totalChecklistCount } from '@/lib/engine';
import { navigate } from '@/lib/router';
import { Badge, Button, Card, EmptyState, ProgressBar } from '@/components/ui';

export default function Report() {
  const { state, dispatch } = useApp();
  const { notify } = useToast();
  const profile = state.profile;
  const career = careerById(profile?.targetCareerId ?? null);
  const plan = state.weeklyPlans[0];
  const gaps = useMemo(() => profile && career ? skillGaps(profile, state.roadmap, state.progress, career) : [], [profile, career, state.roadmap, state.progress]);
  const skills = useMemo(() => profile && career ? skillProgress(profile, state.roadmap, state.progress, career) : [], [profile, career, state.roadmap, state.progress]);
  const next = nextBestAction(state, career);
  const done = completedChecklistCount(state.roadmap, state.progress);
  const total = totalChecklistCount(state.roadmap);
  const readiness = profile && career ? careerReadiness(profile, state.roadmap, state.progress, career) : 0;

  const report = useMemo(() => {
    const lines = [
      'PATHPILOT — WEEKLY CAREER REPORT',
      `Generated: ${new Date().toISOString().slice(0, 10)}`,
      '',
      `Student: ${profile?.name ?? 'No profile'}`,
      `Goal: ${career?.title ?? 'Not selected'}`,
      `Readiness: ${readiness}% (derived from profile skills and completed work)`,
      `Checklist progress: ${done}/${total}`,
      `Roadmap stages completed: ${state.progress.completedStageIds.length}/${state.roadmap?.stages.length ?? 0}`,
      `Weekly plan completion: ${plan ? `${plan.days.filter((d) => d.done).length}/5 study days` : 'No plan created'}`,
      `Projects in portfolio: ${state.projects.length} (${state.projects.filter((p) => p.status === 'completed').length} completed)`,
      `Opportunities tracked: ${state.applications.length}`,
      '',
      'Skill gaps:',
      ...(gaps.length ? gaps.map((g) => `- ${g.name} (level ${g.level}/3)`) : ['- No major gaps recorded']),
      '',
      'Next best action:',
      `- ${next.title}: ${next.detail}`,
      `Why: ${next.why}`,
      '',
      'Note: This report contains only data recorded in PathPilot. It makes no predictions.',
    ];
    return lines.join('\n');
  }, [profile, career, readiness, done, total, state.progress, state.roadmap, state.projects, state.applications, plan, gaps, next]);

  if (!profile?.onboarded) {
    return <EmptyState title="Your weekly report needs data" description="Once you have a profile and some completed work, PathPilot summarises real progress and gaps." action={<Button onClick={() => navigate('onboarding')}>Start onboarding <ArrowRight size={16} /></Button>} />;
  }

  const download = () => {
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'pathpilot-weekly-report.txt'; link.click();
    URL.revokeObjectURL(url);
    notify('Report downloaded.');
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="kicker mb-2">Weekly Career Report</p><h1 className="display text-3xl text-white sm:text-4xl">A clear look at the week.</h1><p className="mt-2 max-w-2xl text-sm text-slate-400">Generated from your profile, roadmap, checklist, portfolio and applications. No invented numbers.</p></div><div className="flex gap-2"><Button variant="secondary" onClick={download}><Download size={16} /> Download .txt</Button>{!plan && <Button onClick={() => { dispatch({ type: 'weekly/add', plan: generateWeeklyPlan(profile, state.roadmap, state.progress) }); notify('Weekly plan created.'); }}><Sparkles size={16} /> Create plan</Button>}</div></div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Readiness</p><p className="display mt-2 text-3xl text-white">{readiness}%</p><div className="mt-2"><ProgressBar value={readiness} /></div></Card>
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Checklist</p><p className="display mt-2 text-3xl text-white">{done}<span className="text-base text-slate-500">/{total}</span></p></Card>
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Plan completion</p><p className="display mt-2 text-3xl text-white">{plan ? plan.days.filter((d) => d.done).length : 0}<span className="text-base text-slate-500">/5</span></p></Card>
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Portfolio</p><p className="display mt-2 text-3xl text-white">{state.projects.filter((p) => p.status === 'completed').length}<span className="text-base text-slate-500"> shipped</span></p></Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card><div className="flex items-center gap-2"><TrendingUp size={17} className="text-emerald-400" /><h2 className="display text-lg text-white">What moved forward</h2></div>
          <ul className="mt-4 space-y-2 text-sm text-slate-300">
            <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" /> {state.progress.completedChecklistIds.length} checklist items completed in total.</li>
            <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" /> {state.timeline.filter((e) => e.kind === 'milestone').length} milestones recorded in your timeline.</li>
            <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" /> {state.projects.length} project(s) saved, {state.projects.filter((p) => p.status === 'in-progress').length} in progress.</li>
          </ul>
        </Card>
        <Card><div className="flex items-center gap-2"><Target size={17} className="text-amber-400" /><h2 className="display text-lg text-white">Gaps and next steps</h2></div>
          <div className="mt-4 flex flex-wrap gap-2">{gaps.slice(0, 6).map((g) => <Badge key={g.id} tone="amber">{g.name}</Badge>)}{!gaps.length && <Badge tone="green">No major gaps recorded</Badge>}</div>
          <div className="mt-4 rounded-xl border border-electric-400/20 bg-electric-500/[0.06] p-3"><p className="text-xs font-semibold text-white">{next.title}</p><p className="mt-1 text-[11px] text-slate-400">{next.detail}</p><p className="mt-1 text-[11px] text-slate-500">Why: {next.why}</p></div>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => navigate('agent')}>Discuss this with the agent <ArrowRight size={13} /></Button>
        </Card>
      </div>

      <Card><div className="flex items-center gap-2"><FileText size={17} className="text-violet-400" /><h2 className="display text-lg text-white">Skill snapshot</h2></div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{skills.map((s) => <li key={s.id} className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3"><div className="flex items-center justify-between gap-2"><span className="text-xs text-slate-300">{s.name}</span><Badge tone={s.level === 3 ? 'green' : s.level === 0 ? 'amber' : 'blue'}>{s.level}/3</Badge></div><div className="mt-2"><ProgressBar value={(s.level / 3) * 100} tone={s.level === 3 ? 'green' : 'blue'} /></div></li>)}</ul>
      </Card>

      <pre className="glass max-h-80 overflow-auto whitespace-pre-wrap p-5 text-[11px] leading-relaxed text-slate-400" aria-label="Report text preview">{report}</pre>
    </div>
  );
}
