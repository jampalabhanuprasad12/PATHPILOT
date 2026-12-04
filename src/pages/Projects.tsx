import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Filter, FolderGit2, GitBranch, Lightbulb, ListOrdered, Target } from 'lucide-react';
import { PROJECTS } from '@/data/projects';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { careerById, recommendProjects } from '@/lib/engine';
import { safeExternalUrl } from '@/lib/security';
import { navigate } from '@/lib/router';
import type { Difficulty } from '@/types';
import { Badge, Button, Card, EmptyState, Modal } from '@/components/ui';

const TONES: Record<Difficulty, 'green' | 'amber' | 'violet'> = { beginner: 'green', intermediate: 'amber', advanced: 'violet' };

export default function Projects() {
  const { state, dispatch } = useApp();
  const { notify } = useToast();
  const profile = state.profile;
  const career = careerById(profile?.targetCareerId ?? null);
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [repoDraft, setRepoDraft] = useState('');
  const [repoError, setRepoError] = useState('');

  const ranked = useMemo(() => {
    if (!profile || !career) return PROJECTS;
    const gaps = career.requiredSkills.filter((s) => !profile.skills.includes(s)).map((id) => ({ id, name: id, level: 0 as const }));
    return recommendProjects(profile, career, gaps, PROJECTS.length);
  }, [profile, career]);

  if (!profile?.onboarded) {
    return <EmptyState title="Project recommendations need a profile" description="Tell PathPilot your skills and goal to get project briefs matched to your next step." action={<Button onClick={() => navigate('onboarding')}>Start onboarding <ArrowRight size={16} /></Button>} />;
  }

  const visible = ranked.filter((p) => difficulty === 'all' || p.difficulty === difficulty);
  const details = PROJECTS.find((p) => p.id === detailsId) ?? null;

  const addProject = (id: string) => {
    dispatch({ type: 'project/add', projectId: id });
    notify('Project added to your portfolio. Update its status as you progress.');
  };

  const saveRepo = (projectId: string) => {
    const clean = repoDraft.trim();
    if (clean && !safeExternalUrl(clean)) { setRepoError('Enter a valid http(s) repository URL.'); return; }
    const userProject = state.projects.find((p) => p.projectId === projectId);
    if (userProject) dispatch({ type: 'project/update', id: userProject.id, patch: { repoUrl: clean } });
    else dispatch({ type: 'project/add', projectId, repoUrl: clean });
    setRepoError('');
    setRepoDraft('');
    notify(clean ? 'Repository link saved to your portfolio.' : 'Project saved to your portfolio.');
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="kicker mb-2">Project builder</p><h1 className="display text-3xl text-white sm:text-4xl">Build something someone can use.</h1><p className="mt-2 max-w-2xl text-sm text-slate-400">Real problem statements with objectives, milestones and publishing guidance — ranked for {career?.title ?? 'your profile'}.</p></div>
        <div className="flex items-center gap-2 text-xs text-slate-500"><Filter size={14} /> {visible.length} project briefs</div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects by difficulty">
        {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((value) => <button key={value} aria-pressed={difficulty === value} onClick={() => setDifficulty(value)} className={`chip capitalize ${difficulty === value ? 'chip-active' : 'hover:border-white/25'}`}>{value}</button>)}
      </div>

      <ul className="grid gap-4 lg:grid-cols-2">
        {visible.map((project, index) => {
          const saved = state.projects.find((p) => p.projectId === project.id);
          return (
            <li key={project.id}>
              <Card className="flex h-full flex-col p-6">
                <div className="flex items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><h2 className="display text-lg text-white">{project.title}</h2>{index === 0 && <Badge tone="blue"><Target size={11} /> Best fit</Badge>}</div><p className="mt-1 text-[11px] uppercase tracking-wider text-slate-500">{project.technologies.join(' · ')}</p></div><Badge tone={TONES[project.difficulty]}>{project.difficulty}</Badge></div>
                <p className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 text-xs leading-relaxed text-slate-300"><Lightbulb size={13} className="mb-1.5 text-amber-300" /><span className="font-semibold text-white">Problem: </span>{project.problem}</p>
                <div className="mt-4 grid flex-1 gap-4 sm:grid-cols-2">
                  <div><h3 className="label">Objectives</h3><ul className="space-y-1 text-xs text-slate-400">{project.objectives.map((o) => <li key={o}>• {o}</li>)}</ul></div>
                  <div><h3 className="label">Suggested features</h3><ul className="space-y-1 text-xs text-slate-400">{project.features.slice(0, 4).map((f) => <li key={f}>• {f}</li>)}</ul></div>
                </div>
                <div className="mt-5 flex flex-wrap gap-2">
                  {saved ? (
                    <label className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/[0.08] px-3 py-2 text-xs text-emerald-200"><CheckCircle2 size={14} /> Saved
                      <select className="ml-1 rounded-lg border border-white/10 bg-[#0b1124] px-2 py-1 text-xs text-white" value={saved.status} onChange={(e) => dispatch({ type: 'project/update', id: saved.id, patch: { status: e.target.value as 'planned' | 'in-progress' | 'completed' } })} aria-label={`Status for ${project.title}`}>
                        <option value="planned">Planned</option><option value="in-progress">In progress</option><option value="completed">Completed</option>
                      </select>
                    </label>
                  ) : <Button size="sm" onClick={() => addProject(project.id)}><FolderGit2 size={14} /> Add to portfolio</Button>}
                  <Button size="sm" variant="secondary" onClick={() => { setDetailsId(project.id); setRepoDraft(saved?.repoUrl ?? ''); setRepoError(''); }}><ListOrdered size={14} /> Full brief</Button>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>

      <Modal open={Boolean(details)} onClose={() => setDetailsId(null)} title={details?.title ?? ''} description={details?.problem}>
        {details && <div className="space-y-5 text-sm">
          <div><h3 className="label">Development milestones</h3><ol className="space-y-2">{details.milestones.map((m, i) => <li key={m} className="flex gap-2 text-slate-300"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-electric-500/20 text-[10px] font-bold text-electric-300">{i + 1}</span>{m}</li>)}</ol></div>
          <div><h3 className="label">Publishing guidance</h3><p className="leading-relaxed text-slate-400">{details.githubGuidance}</p></div>
          <div><label className="label" htmlFor="repo-url">Repository link</label><div className="flex flex-wrap gap-2"><input id="repo-url" className="field max-w-sm" value={repoDraft} maxLength={500} onChange={(e) => { setRepoDraft(e.target.value); setRepoError(''); }} placeholder="https://github.com/you/project" aria-describedby="repo-help" /><Button onClick={() => saveRepo(details.id)}>Save link</Button></div>{repoError && <p role="alert" className="mt-1 text-xs text-rose-300">{repoError}</p>}<p id="repo-help" className="mt-1 text-xs text-slate-500">Only http(s) links are accepted. Leave blank to save the project without a link.</p></div>
          <div className="rounded-xl border border-violet-400/20 bg-violet-500/[0.07] p-4"><p className="flex items-center gap-2 text-xs font-semibold text-violet-200"><GitBranch size={14} /> Portfolio integration</p><p className="mt-1.5 text-xs text-slate-300">Completed projects appear in your Journey Timeline and Weekly Report. Mark a project “Completed” in your portfolio once it is genuinely shipped.</p></div>
          {details && <div className="flex flex-wrap gap-2">{details.technologies.map((tech) => <Badge key={tech}>{tech}</Badge>)}</div>}
        </div>}
      </Modal>
    </div>
  );
}
