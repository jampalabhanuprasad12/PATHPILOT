import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, CheckCircle2, ChevronDown, Circle, Clock3, ExternalLink, GitFork, ListChecks, Lock, RotateCcw, Sparkles, Target } from 'lucide-react';
import { CAREERS } from '@/data/careers';
import { RESOURCE_MAP } from '@/data/resources';
import { skillName } from '@/data/skills';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { careerById, generateRoadmap, recommendCareers, stageLabel, stageStatus, totalChecklistCount, completedChecklistCount } from '@/lib/engine';
import { safeExternalUrl } from '@/lib/security';
import { navigate } from '@/lib/router';
import { Badge, Button, Card, EmptyState, Modal, ProgressBar, SectionHeading } from '@/components/ui';

export default function Roadmap() {
  const { state, dispatch } = useApp();
  const { notify } = useToast();
  const reduce = useReducedMotion();
  const [expanded, setExpanded] = useState<string | null>(state.roadmap?.stages[0]?.id ?? null);
  const [changeGoal, setChangeGoal] = useState(false);
  const profile = state.profile;
  const career = careerById(state.roadmap?.careerId ?? profile?.targetCareerId ?? null);
  const roadmap = state.roadmap;

  if (!profile?.onboarded || !career || !roadmap) {
    return <EmptyState title="No active roadmap yet" description="Choose a career direction first and PathPilot will generate a staged plan with resources, assignments and checklists." action={<Button onClick={() => navigate('discover')}>Explore careers <ArrowRight size={16} /></Button>} />;
  }

  const doneCount = completedChecklistCount(roadmap, state.progress);
  const total = totalChecklistCount(roadmap);
  const percent = total ? Math.round((doneCount / total) * 100) : 0;
  const alternatives = recommendCareers(profile, 5).filter((r) => r.career.id !== career.id).slice(0, 3);

  const setGoal = (id: string) => {
    const nextCareer = CAREERS.find((c) => c.id === id);
    if (!nextCareer) return;
    dispatch({ type: 'career/select', id, roadmap: generateRoadmap(profile, nextCareer) });
    setExpanded(null);
    setChangeGoal(false);
    notify(`Roadmap rebuilt for ${nextCareer.title}.`);
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="kicker mb-2">Personalised roadmap</p><h1 className="display text-3xl text-white sm:text-4xl">Your path to {career.title}</h1><p className="mt-2 max-w-2xl text-sm text-slate-400">Built for a {stageLabel(profile.stage)} student with about {profile.studyHours} hours a day. The plan adapts as you complete milestones.</p></div>
        <div className="flex gap-2"><Button variant="secondary" onClick={() => setChangeGoal(true)}><Target size={16} /> Change goal</Button><Button variant="ghost" onClick={() => navigate('agent')}><Sparkles size={16} /> Ask the agent</Button></div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Checklist progress</p><p className="display mt-2 text-3xl text-white">{doneCount}<span className="text-base text-slate-500">/{total}</span></p><div className="mt-3"><ProgressBar value={percent} /></div></Card>
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Roadmap stages</p><p className="display mt-2 text-3xl text-white">{roadmap.stages.length}</p><p className="mt-2 text-xs text-slate-400">{state.progress.completedStageIds.length} completed · {roadmap.stages.length - state.progress.completedStageIds.length} to go</p></Card>
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Estimated total</p><p className="display mt-2 text-3xl text-white">{roadmap.stages.reduce((sum, s) => sum + s.durationWeeks, 0)}<span className="text-base text-slate-500"> weeks*</span></p><p className="mt-2 text-xs text-slate-500">*At your current study time; not a deadline.</p></Card>
      </div>

      <div>
        <SectionHeading kicker="Adaptive pathway" title="The stages" description="Open a stage to see objectives, curated resources, assignments and its completion checklist." />
        <ol className="relative space-y-4 pl-8 sm:pl-12">
          <div className="absolute bottom-4 left-[11px] top-3 w-px bg-gradient-to-b from-electric-400/70 via-violet-400/40 to-white/5 sm:left-[19px]" aria-hidden="true" />
          {roadmap.stages.map((stage, index) => {
            const status = stageStatus(stage, index, roadmap, state.progress);
            const isOpen = expanded === stage.id;
            const stageDone = stage.checklist.filter((c) => state.progress.completedChecklistIds.includes(c.id)).length;
            return (
              <li key={stage.id} className="relative">
                <span className={`absolute -left-8 top-5 grid h-6 w-6 place-items-center rounded-full border text-[10px] font-bold sm:-left-12 ${status === 'done' ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300' : status === 'active' ? 'border-electric-400/70 bg-electric-500/20 text-white' : 'border-white/15 bg-[#0b1124] text-slate-600'}`}>
                  {status === 'done' ? <Check size={13} /> : status === 'locked' ? <Lock size={11} /> : index + 1}
                </span>
                <Card className={`overflow-hidden transition ${status === 'locked' ? 'border-white/[0.05] bg-white/[0.02]' : ''} ${status === 'active' ? 'border-electric-400/30' : ''}`}>
                  <button className="flex w-full items-start gap-4 text-left" onClick={() => setExpanded(isOpen ? null : stage.id)} aria-expanded={isOpen} aria-controls={`stage-${stage.id}`}>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2"><span className="display text-base text-white">{stage.title}</span>{status === 'active' && <Badge tone="blue">Current focus</Badge>}{status === 'done' && <Badge tone="green">Completed</Badge>}{status === 'locked' && <Badge>Locked</Badge>}</span>
                      <span className="mt-1 block text-sm text-slate-400">{stage.objective}</span>
                      <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500"><span className="inline-flex items-center gap-1"><Clock3 size={12} /> ~{stage.durationWeeks} weeks</span><span className="inline-flex items-center gap-1"><ListChecks size={12} /> {stageDone}/{stage.checklist.length} checklist</span><span className="inline-flex items-center gap-1"><GitFork size={12} /> {stage.skills.map(skillName).slice(0, 3).join(', ')}</span></span>
                    </span>
                    <ChevronDown size={18} className={`mt-1 shrink-0 text-slate-500 transition ${isOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div id={`stage-${stage.id}`} initial={reduce ? undefined : { height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={reduce ? undefined : { height: 0, opacity: 0 }} transition={{ duration: 0.28 }} className="overflow-hidden">
                        <div className="mt-5 grid gap-5 border-t border-white/[0.08] pt-5 lg:grid-cols-2">
                          <div>
                            <h3 className="label">Curated resources</h3>
                            <ul className="space-y-2">{stage.resourceIds.map((id) => {
                              const resource = RESOURCE_MAP[id];
                              if (!resource) return null;
                              const href = safeExternalUrl(resource.url);
                              return <li key={id} className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"><p className="text-sm font-medium text-slate-200">{resource.title}</p><p className="mt-0.5 text-[11px] text-slate-500">{resource.provider} · {resource.kind} · <span className="text-emerald-400">curated link</span></p>{href && <a className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-electric-400 hover:underline" href={href} target="_blank" rel="noopener noreferrer">Open resource <ExternalLink size={12} /></a>}</li>;
                            })}</ul>
                            <h3 className="label mt-5">Practice assignments</h3>
                            <ul className="space-y-1.5">{stage.assignments.map((a) => <li key={a} className="flex gap-2 text-xs text-slate-300"><Circle size={10} className="mt-1 shrink-0 text-violet-400" fill="currentColor" />{a}</li>)}</ul>
                          </div>
                          <div>
                            <h3 className="label">Completion checklist</h3>
                            <ul className="space-y-2">{stage.checklist.map((item) => {
                              const checked = state.progress.completedChecklistIds.includes(item.id);
                              return <li key={item.id}><label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 text-xs transition ${checked ? 'border-emerald-400/25 bg-emerald-500/[0.07] text-slate-300' : 'border-white/[0.08] bg-white/[0.02] text-slate-300 hover:border-white/20'}`}><input type="checkbox" className="mt-0.5 accent-emerald-400" checked={checked} onChange={() => dispatch({ type: 'progress/toggleChecklist', id: item.id })} /><span className={checked ? 'line-through decoration-slate-500' : ''}>{item.label}</span></label></li>;
                            })}</ul>
                            <div className="mt-4 rounded-xl border border-violet-400/20 bg-violet-500/[0.07] p-3"><p className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">Project for this stage</p><p className="mt-1 text-xs text-slate-300">{stage.projectIdea}</p></div>
                            <div className="mt-4 flex flex-wrap gap-2">
                              <Button variant={state.progress.completedStageIds.includes(stage.id) ? 'secondary' : 'primary'} size="sm" onClick={() => { dispatch({ type: 'progress/toggleStage', id: stage.id }); notify(state.progress.completedStageIds.includes(stage.id) ? 'Stage reopened.' : 'Milestone complete — dashboard updated.'); }}>
                                {state.progress.completedStageIds.includes(stage.id) ? <><RotateCcw size={14} /> Reopen stage</> : <><CheckCircle2 size={14} /> Mark stage complete</>}
                              </Button>
                              <Button variant="ghost" size="sm" onClick={() => navigate('projects')}>Browse projects <ArrowRight size={14} /></Button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </li>
            );
          })}
        </ol>
      </div>

      <Card>
        <SectionHeading kicker="Alternative pathways" title="Other directions you could test" description="If this goal stops feeling right, explore an adjacent path. Changing goals rebuilds the roadmap — your timeline stays." />
        <ul className="grid gap-3 sm:grid-cols-3">{alternatives.map((alt) => <li key={alt.career.id} className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-4"><p className="text-sm font-semibold text-white">{alt.career.title}</p><p className="mt-1 text-xs text-slate-400">{alt.career.tagline}</p><button className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-electric-400 hover:underline" onClick={() => setGoal(alt.career.id)}>Switch to this path <ArrowRight size={13} /></button></li>)}</ul>
      </Card>

      <Modal open={changeGoal} onClose={() => setChangeGoal(false)} title="Choose a new direction" description="Your roadmap will be regenerated. Completed milestones stay in your journey timeline.">
        <ul className="grid gap-2 sm:grid-cols-2">{CAREERS.map((c) => <li key={c.id}><button className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-left text-sm text-slate-200 hover:border-electric-400/40" onClick={() => setGoal(c.id)}><span className="font-semibold">{c.title}</span><span className="mt-1 block text-xs text-slate-500">{c.tagline}</span></button></li>)}</ul>
      </Modal>
    </div>
  );
}
