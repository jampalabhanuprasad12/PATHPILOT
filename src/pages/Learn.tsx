import { useMemo } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight, BookOpen, CalendarDays, Clock3, ExternalLink, Filter, Sparkles, Target } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { RESOURCES, RESOURCE_MAP } from '@/data/resources';
import { skillName } from '@/data/skills';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { careerById, generateWeeklyPlan, skillGaps, skillProgress } from '@/lib/engine';
import { safeExternalUrl } from '@/lib/security';
import { navigate } from '@/lib/router';
import { Badge, Button, Card, EmptyState, ProgressBar, SectionHeading } from '@/components/ui';

export default function Learn() {
  const { state, dispatch } = useApp();
  const { notify } = useToast();
  const reduce = useReducedMotion();
  const profile = state.profile;
  const career = careerById(profile?.targetCareerId ?? null);

  const gaps = useMemo(() => profile && career ? skillGaps(profile, state.roadmap, state.progress, career) : [], [profile, career, state.roadmap, state.progress]);
  const skills = useMemo(() => profile && career ? skillProgress(profile, state.roadmap, state.progress, career) : [], [profile, career, state.roadmap, state.progress]);
  const skillData = useMemo(() => skills.map((s) => ({ name: s.name.length > 14 ? `${s.name.slice(0, 12)}…` : s.name, level: s.level * 25 })), [skills]);

  if (!profile?.onboarded || !career) {
    return <EmptyState title="Your learning plan needs a goal" description="Pick a career direction and PathPilot will turn your skill gaps into a focused plan." action={<Button onClick={() => navigate('discover')}>Discover careers <ArrowRight size={16} /></Button>} />;
  }

  const plan = state.weeklyPlans[0];
  const createPlan = () => {
    dispatch({ type: 'weekly/add', plan: generateWeeklyPlan(profile, state.roadmap, state.progress) });
    notify('Weekly plan created from your current roadmap.');
  };

  const gapIds = gaps.slice(0, 5).map((g) => g.id);
  const recommended = RESOURCES.filter((r) => r.skillIds.some((id) => gapIds.includes(id))).slice(0, 8);
  const doneDays = plan?.days.filter((d) => d.done).length ?? 0;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="kicker mb-2">AI learning companion · on-device engine</p><h1 className="display text-3xl text-white sm:text-4xl">Learn what moves you forward.</h1><p className="mt-2 max-w-2xl text-sm text-slate-400">A plan built around {career.title}, your existing skills and {profile.studyHours} hours a day. Curated resources are labelled; engine-generated prompts are never presented as verified links.</p></div>
        <Button onClick={createPlan}><CalendarDays size={16} /> {plan ? 'Regenerate weekly plan' : 'Create weekly plan'}</Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <Card>
          <SectionHeading kicker="Skill-gap analysis" title="Where to focus" description="Levels come from your profile and completed roadmap work — not from a test." />
          <figure>
            <div className="h-64 w-full" role="img" aria-label="Bar chart of current skill levels for your target career">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillData} margin={{ top: 5, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,220,.12)" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#8f9ab5', fontSize: 10 }} axisLine={false} tickLine={false} interval={0} />
                  <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: '#8f9ab5', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(91,140,255,.08)' }} contentStyle={{ background: '#111830', border: '1px solid rgba(255,255,255,.1)', borderRadius: 12, color: '#eef2ff', fontSize: 12 }} formatter={(v) => [`${v}%`, 'Current level']} />
                  <Bar dataKey="level" fill="#5B8CFF" radius={[6, 6, 0, 0]} animationDuration={reduce ? 0 : 700} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <figcaption className="sr-only">Current skill levels for {career.title}: {skills.map((skill) => `${skill.name} ${skill.level * 25} percent`).join(', ')}.</figcaption>
          </figure>
          <div className="mt-4 flex flex-wrap gap-2">{gaps.slice(0, 6).map((g) => <Badge key={g.id} tone="amber">{g.name}</Badge>)}</div>
        </Card>

        <Card>
          <div className="flex items-start justify-between gap-3"><div><p className="kicker mb-2">Daily learning tasks</p><h2 className="display text-xl text-white">This week's schedule</h2></div>{plan && <Badge tone="blue">{doneDays}/5 done</Badge>}</div>
          {!plan ? <div className="mt-6 rounded-xl border border-dashed border-white/15 p-6 text-center"><p className="text-sm text-slate-400">No plan yet. Generate one sized to your available time.</p><Button className="mt-4" onClick={createPlan}>Create plan</Button></div> : (
            <>
              <div className="mt-5"><ProgressBar value={(doneDays / 5) * 100} label="Weekly completion" tone="green" /></div>
              <ul className="mt-5 space-y-2">{plan.days.map((day) => (
                <li key={day.id}>
                  <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-xs transition ${day.done ? 'border-emerald-400/25 bg-emerald-500/[0.07]' : 'border-white/[0.08] bg-white/[0.02] hover:border-white/20'}`}>
                    <input type="checkbox" className="mt-0.5 accent-emerald-400" checked={day.done} onChange={() => dispatch({ type: 'weekly/toggle', planId: plan.id, dayId: day.id })} aria-label={`Mark ${day.day} task complete`} />
                    <span className="flex-1"><span className={`block font-semibold ${day.done ? 'text-slate-500 line-through' : 'text-slate-200'}`}>{day.day}</span><span className="mt-0.5 block text-slate-400">{day.task}</span></span>
                    {day.minutes > 0 && <span className="shrink-0 text-[11px] text-slate-500">{day.minutes}m</span>}
                  </label>
                </li>
              ))}</ul>
              <p className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-500"><Clock3 size={12} /> Week of {plan.weekOf} · {plan.hoursAvailable} h/day. Rest days are intentional.</p>
            </>
          )}
        </Card>
      </div>

      <div>
        <SectionHeading kicker="Recommended resources" title="Curated, free starting points" description="Selected to close your biggest gaps. Always confirm availability on the provider's site." />
        <div className="mb-4 flex items-center gap-2 text-xs text-slate-500"><Filter size={13} /> {recommended.length} resources matched to: {gapIds.map(skillName).slice(0, 4).join(', ')}</div>
        {recommended.length === 0 ? <EmptyState title="No curated match yet" description="Your skill gaps may be outside the curated catalogue. Your roadmap still includes practice prompts and project work." /> : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recommended.map((resource) => {
              const href = safeExternalUrl(resource.url);
              return (
                <li key={resource.id}>
                  <Card className="h-full p-5">
                    <div className="flex items-start justify-between gap-2"><Badge tone={resource.verified ? 'green' : 'amber'}>{resource.verified ? 'Curated link' : 'Generated prompt'}</Badge><BookOpen size={15} className="text-slate-500" /></div>
                    <h3 className="display mt-3 text-sm leading-snug text-white">{resource.title}</h3>
                    <p className="mt-1.5 text-xs text-slate-500">{resource.provider}</p>
                    <p className="mt-3 text-[11px] text-slate-400">{resource.skillIds.slice(0, 3).map(skillName).join(' · ')}</p>
                    {href ? <a className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-electric-400 hover:underline" href={href} target="_blank" rel="noopener noreferrer">Open <ExternalLink size={12} /></a> : <span className="mt-4 block text-xs text-slate-500">Add this as a practice session in your roadmap.</span>}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <Card className="border-cyan-400/15 bg-gradient-to-r from-cyan-400/[0.06] to-transparent">
        <div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="display text-lg text-white">Practice challenges</h2><p className="mt-1 text-sm text-slate-400">Generated study prompts — clearly not external verified resources.</p></div><Button variant="secondary" onClick={() => navigate('projects')}>Find a project <ArrowRight size={15} /></Button></div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {gaps.slice(0, 3).map((gap, i) => <li key={gap.id} className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4"><p className="flex items-center gap-2 text-xs font-semibold text-cyan-300"><Target size={13} /> Challenge {i + 1}</p><p className="mt-2 text-sm text-slate-200">Spend 45 minutes with {skillName(gap.id)}: make one small thing, write what broke, and fix one issue.</p></li>)}
        </ul>
        <p className="mt-4 flex items-center gap-2 text-[11px] text-slate-500"><Sparkles size={12} /> {RESOURCE_MAP['dsa-visual'] ? 'Curated reference: VisuAlgo is available in your roadmap resources.' : 'Practice prompts are generated locally.'}</p>
      </Card>
    </div>
  );
}
