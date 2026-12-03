import { useState } from 'react';
import { Award, CalendarDays, CheckCircle2, Filter, FolderGit2, Map, Plus, Target, Trophy } from 'lucide-react';
import { PROJECT_MAP } from '@/data/projects';
import { OPPORTUNITY_MAP } from '@/data/opportunities';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { careerById, completedChecklistCount, skillProgress, totalChecklistCount, today, uid } from '@/lib/engine';
import { cleanText } from '@/lib/security';
import type { TimelineEvent } from '@/types';
import { Badge, Button, Card, EmptyState, Modal } from '@/components/ui';

const KINDS: { id: TimelineEvent['kind'] | 'all'; label: string; icon: typeof Award }[] = [
  { id: 'all', label: 'All', icon: Filter }, { id: 'milestone', label: 'Milestones', icon: CheckCircle2 },
  { id: 'project', label: 'Projects', icon: FolderGit2 }, { id: 'skill', label: 'Skills', icon: Award },
  { id: 'application', label: 'Applications', icon: Trophy }, { id: 'plan', label: 'Plans', icon: CalendarDays },
  { id: 'profile', label: 'Profile', icon: Target },
];

export default function Journey() {
  const { state, dispatch } = useApp();
  const { notify } = useToast();
  const [filter, setFilter] = useState<TimelineEvent['kind'] | 'all'>('all');
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<TimelineEvent['kind']>('skill');
  const [detail, setDetail] = useState('');
  const [error, setError] = useState('');

  const events = [...state.timeline].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const visible = filter === 'all' ? events : events.filter((e) => e.kind === filter);
  const career = careerById(state.profile?.targetCareerId ?? null);
  const skills = state.profile && career ? skillProgress(state.profile, state.roadmap, state.progress, career) : [];

  const add = () => {
    if (title.trim().length < 3) { setError('Add a short title (at least 3 characters).'); return; }
    dispatch({ type: 'timeline/add', event: { id: uid('event'), title: cleanText(title, 120), detail: cleanText(detail, 300) || 'Added by you', kind, createdAt: today() } });
    setTitle(''); setDetail(''); setError(''); setOpen(false);
    notify('Added to your journey timeline.');
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="kicker mb-2">Career Journey Timeline</p><h1 className="display text-3xl text-white sm:text-4xl">Proof of progress, not promises.</h1><p className="mt-2 max-w-2xl text-sm text-slate-400">Everything here comes from something you did in PathPilot or added yourself. You can add certifications and participation records manually.</p></div><Button onClick={() => setOpen(true)}><Plus size={16} /> Add achievement</Button></div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Timeline events</p><p className="display mt-2 text-3xl text-white">{events.length}</p></Card>
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Milestones</p><p className="display mt-2 text-3xl text-white">{state.progress.completedStageIds.length}</p><p className="mt-1 text-xs text-slate-500">{completedChecklistCount(state.roadmap, state.progress)}/{totalChecklistCount(state.roadmap)} checklist items</p></Card>
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Projects</p><p className="display mt-2 text-3xl text-white">{state.projects.filter((p) => p.status === 'completed').length}<span className="text-sm text-slate-500">/{state.projects.length}</span></p></Card>
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Skills at level 3</p><p className="display mt-2 text-3xl text-white">{skills.filter((s) => s.level === 3).length}</p></Card>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter timeline">
        {KINDS.map((k) => { const Icon = k.icon; return <button key={k.id} aria-pressed={filter === k.id} className={`chip ${filter === k.id ? 'chip-active' : 'hover:border-white/25'}`} onClick={() => setFilter(k.id)}><Icon size={12} /> {k.label}</button>; })}
      </div>

      {visible.length === 0 ? <EmptyState title="Nothing here yet" description="Complete a roadmap milestone, add a project or record an achievement to start your timeline." /> : (
        <ol className="relative space-y-3 pl-8">
          <div className="absolute bottom-3 left-[9px] top-3 w-px bg-gradient-to-b from-electric-400/60 to-white/5" aria-hidden="true" />
          {visible.map((eventItem, i) => {
            const Icon = KINDS.find((k) => k.id === eventItem.kind)?.icon ?? Award;
            const linkedProject = PROJECT_MAP[eventItem.detail];
            const linkedOpp = OPPORTUNITY_MAP[eventItem.detail];
            return (
              <li key={eventItem.id + i} className="relative">
                <span className="absolute -left-8 top-4 grid h-5 w-5 place-items-center rounded-full border border-electric-400/40 bg-[#0b1124] text-electric-400"><Icon size={11} /></span>
                <Card className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div><h2 className="text-sm font-semibold text-white">{eventItem.title}</h2><p className="mt-1 text-xs text-slate-400">{linkedProject?.title ?? linkedOpp?.title ?? eventItem.detail}</p></div>
                  <div className="flex items-center gap-2"><Badge>{eventItem.kind}</Badge><time className="text-[11px] text-slate-500" dateTime={eventItem.createdAt}>{eventItem.createdAt.slice(0, 10)}</time></div>
                </Card>
              </li>
            );
          })}
        </ol>
      )}

      <Card><div className="flex flex-wrap items-center gap-3"><Map size={18} className="text-violet-400" /><div><h2 className="text-sm font-semibold text-white">Honest records</h2><p className="mt-0.5 text-xs text-slate-400">PathPilot will not invent certifications or competition participation. Add only what you actually completed.</p></div></div></Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Add an achievement" description="Record a certification, workshop, competition or skill you genuinely completed.">
        <div className="space-y-4">
          <div><label className="label" htmlFor="achievement-title">Title</label><input id="achievement-title" className="field" maxLength={120} value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} placeholder="e.g. Completed freeCodeCamp Python certificate" /></div>
          <div><label className="label" htmlFor="achievement-kind">Type</label><select id="achievement-kind" className="field" value={kind} onChange={(e) => setKind(e.target.value as TimelineEvent['kind'])}><option value="skill">Certification / skill</option><option value="project">Project</option><option value="application">Competition / participation</option><option value="milestone">Milestone</option></select></div>
          <div><label className="label" htmlFor="achievement-detail">Details (optional)</label><textarea id="achievement-detail" className="field min-h-20" maxLength={300} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Where, when, and what you learned" /></div>
          {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
          <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={add}>Add to timeline</Button></div>
        </div>
      </Modal>
    </div>
  );
}
