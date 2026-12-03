import { useMemo, useState } from 'react';
import { ArrowRight, BadgeCheck, BookOpen, Info, Layers, RefreshCw, Search, Sparkles } from 'lucide-react';
import { CAREERS, CAREER_MAP } from '@/data/careers';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { skillName } from '@/data/skills';
import { generateRoadmap, recommendCareers, stageLabel } from '@/lib/engine';
import { navigate } from '@/lib/router';
import type { Track } from '@/types';
import { Badge, Button, Card, EmptyState, Modal, ProgressBar } from '@/components/ui';

const CHECKS = [
  { id: 'q1', question: 'A group project has a messy problem and no clear solution. What do you do first?', options: [{ label: 'Break it into smaller questions', track: 'data' as Track }, { label: 'Sketch what the result could look like', track: 'design' as Track }, { label: 'Try a small version immediately', track: 'engineering' as Track }, { label: 'Ask who is affected and why', track: 'product' as Track }] },
  { id: 'q2', question: 'Which feedback makes you most proud?', options: [{ label: '“Your explanation made this simple.”', track: 'product' as Track }, { label: '“Your analysis caught something we missed.”', track: 'data' as Track }, { label: '“It works and it is fast.”', track: 'engineering' as Track }, { label: '“It felt really easy to use.”', track: 'design' as Track }] },
  { id: 'q3', question: 'When a plan fails halfway, your instinct is to…', options: [{ label: 'Look at the evidence and adjust', track: 'data' as Track }, { label: 'Rewrite the steps more clearly', track: 'product' as Track }, { label: 'Debug and test one piece at a time', track: 'engineering' as Track }, { label: 'Show someone and listen', track: 'design' as Track }] },
];

export default function Discover() {
  const { state, dispatch } = useApp();
  const { notify } = useToast();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [query, setQuery] = useState('');
  const [explore, setExplore] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const profile = state.profile;

  const recommendations = useMemo(() => {
    if (!profile) return [];
    const base = recommendCareers(profile, CAREERS.length);
    const trackCounts = Object.values(answers).reduce<Partial<Record<Track, number>>>((acc, track) => { acc[track as Track] = (acc[track as Track] ?? 0) + 1; return acc; }, {});
    return base.map((r) => ({ ...r, score: Math.min(96, r.score + (trackCounts[r.career.track] ?? 0) * 4) })).sort((a, b) => b.score - a.score);
  }, [profile, answers]);

  if (!profile?.onboarded) {
    return <EmptyState title="Your career compass needs a starting point" description="Answer a few short questions so suggestions can reflect your stage, interests and skills." action={<Button onClick={() => navigate('onboarding')}>Start onboarding <ArrowRight size={16} /></Button>} />;
  }

  const select = (id: string) => {
    const career = CAREER_MAP[id];
    if (!career) return;
    const roadmap = generateRoadmap(profile, career);
    dispatch({ type: 'career/select', id, roadmap });
    notify(`${career.title} selected — roadmap generated.`);
    navigate('roadmap');
  };

  const visible = recommendations.filter((r) => `${r.career.title} ${r.career.tagline} ${r.career.requiredSkills.join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  const details = detailsId ? CAREER_MAP[detailsId] : null;
  const answered = Object.keys(answers).length;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="kicker mb-2">AI career discovery · on-device engine</p><h1 className="display text-3xl text-white sm:text-4xl">Directions worth exploring, {profile.name}.</h1><p className="mt-2 max-w-2xl text-sm text-slate-400">These are suggestions based on your answers — not a scientific aptitude result and not a decision. Read the reasons, then choose what you want to try.</p></div>
        <div className="flex gap-2"><Button variant="secondary" onClick={() => setExplore(true)}><Layers size={16} /> Browse all {CAREERS.length}</Button><Button variant="ghost" onClick={() => navigate('onboarding')}><RefreshCw size={15} /> Edit answers</Button></div>
      </div>

      <Card className="border-violet-400/15 bg-gradient-to-r from-violet-500/[0.06] to-transparent">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><h2 className="display text-lg text-white">Optional 3-question check-in</h2><p className="mt-1 text-xs text-slate-400">A light scenario check that slightly adjusts emphasis. It is not a test and has no passing score.</p></div>
          <Badge tone="violet">{answered}/{CHECKS.length} answered</Badge>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {CHECKS.map((check, i) => (
            <fieldset key={check.id}>
              <legend className="mb-2 text-xs font-semibold text-slate-300">{i + 1}. {check.question}</legend>
              <div className="space-y-1.5">{check.options.map((option) => (
                <label key={option.label} className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-xs transition ${answers[check.id] === option.track ? 'border-electric-400/50 bg-electric-500/10 text-white' : 'border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-white/20'}`}>
                  <input type="radio" name={check.id} className="mt-0.5 accent-electric-400" checked={answers[check.id] === option.track} onChange={() => setAnswers((prev) => ({ ...prev, [check.id]: option.track }))} />
                  <span>{option.label}</span>
                </label>
              ))}</div>
            </fieldset>
          ))}
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1"><Search size={15} className="absolute left-3 top-3 text-slate-500" aria-hidden="true" /><label htmlFor="career-search" className="sr-only">Search careers</label><input id="career-search" className="field pl-9" placeholder="Search career paths or skills" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <span className="text-xs text-slate-500">{visible.length} paths</span>
      </div>

      {visible.length === 0 ? <EmptyState title="No matching paths" description="Try a different search term or browse the full catalogue." action={<Button variant="secondary" onClick={() => setQuery('')}>Clear search</Button>} /> : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {visible.slice(0, 8).map((rec, index) => (
            <li key={rec.career.id}>
              <Card className={`flex h-full flex-col p-6 ${index === 0 ? 'border-electric-400/30' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div><div className="flex flex-wrap items-center gap-2"><h2 className="display text-lg text-white">{rec.career.title}</h2>{index === 0 && <Badge tone="blue"><Sparkles size={11} /> Closest match</Badge>}</div><p className="mt-1 text-xs text-slate-500">{stageLabel(profile.stage)} · {rec.career.track} track</p></div>
                  <div className="shrink-0 text-right"><p className="font-display text-2xl font-extrabold text-white">{rec.score}</p><p className="text-[10px] uppercase tracking-wider text-slate-500">fit score</p></div>
                </div>
                <p className="mt-4 text-sm text-slate-400">{rec.career.tagline}</p>
                <div className="mt-4"><ProgressBar value={rec.score} tone={rec.fit === 'strong' ? 'green' : 'blue'} label="Profile overlap (not a prediction)" /></div>
                <ul className="mt-4 space-y-1.5">{rec.reasons.slice(0, 3).map((reason) => <li key={reason} className="flex gap-2 text-xs text-slate-300"><BadgeCheck size={14} className="mt-0.5 shrink-0 text-emerald-400" />{reason}</li>)}</ul>
                <div className="mt-4 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Skills to build</p>
                  <p className="mt-1.5 text-xs text-slate-300">{rec.gaps.slice(0, 4).join(' · ') || 'No major gaps — go deeper with projects.'}</p>
                </div>
                <div className="mt-auto flex flex-wrap gap-2 pt-5">
                  <Button onClick={() => select(rec.career.id)}>Choose & build roadmap <ArrowRight size={15} /></Button>
                  <Button variant="secondary" onClick={() => setDetailsId(rec.career.id)}><BookOpen size={15} /> Details</Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <p className="flex items-start gap-2 text-xs text-slate-500"><Info size={14} className="mt-0.5 shrink-0" /> Fit scores measure overlap with your answers. They are a conversation starter, not a measure of ability or future success.</p>

      <Modal open={explore} onClose={() => setExplore(false)} title="All career paths" description="Compare options beyond your personal matches.">
        <ul className="grid gap-3 sm:grid-cols-2">{CAREERS.map((career) => <li key={career.id} className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4"><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold text-white">{career.title}</h3><Badge>{career.track}</Badge></div><p className="mt-1.5 text-xs text-slate-400">{career.tagline}</p><button className="mt-3 text-xs font-semibold text-electric-400 hover:underline" onClick={() => { setExplore(false); setDetailsId(career.id); }}>View details →</button></li>)}</ul>
      </Modal>

      <Modal open={Boolean(details)} onClose={() => setDetailsId(null)} title={details?.title ?? ''} description={details?.tagline}>
        {details && <div className="space-y-5 text-sm">
          <p className="leading-relaxed text-slate-300">{details.summary}</p>
          <div><h3 className="label">Typical qualifications / routes</h3><ul className="space-y-1.5">{details.qualifications.map((q) => <li key={q} className="flex gap-2 text-slate-400"><span className="text-electric-400">•</span>{q}</li>)}</ul></div>
          <div><h3 className="label">Skills you will need</h3><p className="text-slate-400">{details.requiredSkills.map(skillName).join(' · ')}</p></div>
          <div><h3 className="label">Possible alternatives</h3><p className="text-slate-400">{details.alternatives.join(' · ')}</p></div>
          <div><h3 className="label">First steps</h3><ul className="space-y-1.5">{details.firstSteps.map((s) => <li key={s} className="flex gap-2 text-slate-400"><span className="text-violet-400">•</span>{s}</li>)}</ul></div>
          <Button onClick={() => { const id = details.id; setDetailsId(null); select(id); }}>Choose this direction <ArrowRight size={15} /></Button>
        </div>}
      </Modal>
    </div>
  );
}
