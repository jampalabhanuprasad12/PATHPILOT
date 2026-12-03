import { useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, Compass, Sparkles } from 'lucide-react';
import { SKILLS, skillName } from '@/data/skills';
import { CAREERS } from '@/data/careers';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { cleanText } from '@/lib/security';
import { today, uid } from '@/lib/engine';
import { navigate } from '@/lib/router';
import type { EducationStage, LearningStyle, Profile } from '@/types';
import { Badge, Button, Card, ProgressBar } from '@/components/ui';

const INTERESTS = ['coding', 'technology', 'problem-solving', 'data', 'numbers', 'design', 'creative', 'business', 'science', 'research', 'people', 'society', 'sports', 'writing', 'reading', 'apps', 'ai', 'finance', 'social', 'leadership'];
const ACTIVITIES = ['building', 'tinkering', 'puzzles', 'designing', 'writing', 'analysing', 'researching', 'organising', 'debating', 'volunteering', 'creating', 'observing'];
const STREAMS = ['Science', 'Commerce', 'Arts', 'Other'];
const LANGUAGES = ['English', 'Hindi', 'Telugu', 'Tamil', 'Bengali', 'Marathi', 'Kannada', 'Other'];
const STAGES: { id: EducationStage; label: string; detail: string }[] = [
  { id: 'class10', label: 'Class 10 completed', detail: 'Choosing a stream or early direction' },
  { id: 'intermediate', label: 'Intermediate / Class 12', detail: 'Choosing a degree and building basics' },
  { id: 'college', label: 'College student', detail: 'Building skills, projects and internships' },
];

function Choice({ selected, onClick, children, sub }: { selected: boolean; onClick: () => void; children: ReactNode; sub?: string }) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick} className={`group rounded-xl border px-4 py-3 text-left text-sm transition ${selected ? 'border-electric-400/60 bg-electric-500/15 text-white shadow-glow' : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:bg-white/[0.06]'}`}>
      <span className="flex items-center justify-between gap-2"><span className="font-medium">{children}</span>{selected && <Check size={15} className="text-electric-400" aria-hidden="true" />}</span>
      {sub && <span className="mt-1 block text-xs text-slate-500">{sub}</span>}
    </button>
  );
}

function Chips({ values, options, onChange }: { values: string[]; options: string[]; onChange: (next: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = values.includes(option);
        return (
          <button key={option} type="button" aria-pressed={selected} onClick={() => onChange(selected ? values.filter((v) => v !== option) : [...values, option])} className={`chip ${selected ? 'chip-active' : 'hover:border-white/25 hover:text-white'}`}>
            {selected && <Check size={12} aria-hidden="true" />}<span className="capitalize">{option}</span>
          </button>
        );
      })}
    </div>
  );
}

const STEP_TITLES = ['Your starting point', 'What energises you', 'What you already have', 'Where you want to go', 'How you learn best'];

export default function Onboarding() {
  const { state, dispatch } = useApp();
  const { notify } = useToast();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const [form, setForm] = useState<Profile>(() => state.profile ?? {
    id: uid('student'), name: '', stage: '', currentClass: '', stream: '', interests: [], activities: [],
    skills: [], careerInterests: [], learningStyle: '', studyHours: 2, goals: '', language: '',
    onboarded: false, isDemo: false, createdAt: today(), targetCareerId: null,
  });

  const patch = (next: Partial<Profile>) => { setForm((f) => ({ ...f, ...next })); setErrors([]); };
  const toggle = (field: 'interests' | 'activities' | 'skills' | 'careerInterests', value: string) => {
    const current = form[field];
    patch({ [field]: current.includes(value) ? current.filter((v) => v !== value) : [...current, value] });
  };

  const validate = (): boolean => {
    const found: string[] = [];
    if (step === 0) {
      if (!form.name.trim() || form.name.trim().length < 2) found.push('Please enter your name (at least 2 characters).');
      if (!form.stage) found.push('Choose your education stage.');
      if (!form.currentClass.trim()) found.push('Enter your current class or year.');
    }
    if (step === 4) {
      if (!form.learningStyle) found.push('Choose how you prefer to learn.');
      if (form.studyHours <= 0 || form.studyHours > 12) found.push('Set realistic daily study time (1–12 hours).');
    }
    setErrors(found);
    return found.length === 0;
  };

  const next = () => {
    if (!validate()) return;
    if (step < STEP_TITLES.length - 1) { setStep(step + 1); return; }
    finish();
  };

  const finish = () => {
    if (!form.name.trim() || form.name.trim().length < 2 || !form.stage || !form.currentClass.trim()) {
      setErrors(['Your name, education stage and current class/year are required before saving.']);
      setStep(0);
      return;
    }
    if (!form.learningStyle || form.studyHours <= 0 || form.studyHours > 12) {
      setErrors(['Choose a learning style and set realistic daily study time before saving.']);
      setStep(4);
      return;
    }
    const profile: Profile = {
      ...form,
      name: cleanText(form.name, 80),
      currentClass: cleanText(form.currentClass, 60),
      stream: cleanText(form.stream, 60),
      goals: cleanText(form.goals, 600),
      onboarded: true,
      isDemo: false,
    };
    if (state.profile) dispatch({ type: 'profile/update', patch: profile });
    else dispatch({ type: 'profile/set', profile });
    notify('Profile saved. Here are directions worth exploring.');
    navigate('discover');
  };

  const skip = () => { setErrors([]); setStep((s) => Math.min(STEP_TITLES.length - 1, s + 1)); };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><p className="kicker mb-2">Student onboarding</p><h1 className="display text-3xl text-white sm:text-4xl">Let's build your starting point.</h1><p className="mt-2 text-sm text-slate-400">Short, skippable questions. You can change everything later.</p></div>
        <Badge tone="violet"><Sparkles size={12} /> About 3 minutes</Badge>
      </div>

      <div className="mb-6">
        <div className="mb-2 flex justify-between text-xs text-slate-400"><span>Step {step + 1} of {STEP_TITLES.length}</span><span>{Math.round(((step + 1) / STEP_TITLES.length) * 100)}%</span></div>
        <ProgressBar value={((step + 1) / STEP_TITLES.length) * 100} />
        <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px]" aria-label="Onboarding progress">
          {STEP_TITLES.map((title, i) => <li key={title} className={i === step ? 'font-semibold text-electric-400' : i < step ? 'text-slate-400' : 'text-slate-600'}>{title}</li>)}
        </ol>
      </div>

      <Card className="min-h-[430px] p-6 sm:p-8">
        <form onSubmit={(e) => { e.preventDefault(); next(); }} noValidate>
          <h2 className="display text-xl text-white">{STEP_TITLES[step]}</h2>
          {errors.length > 0 && <div role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"><ul>{errors.map((error) => <li key={error}>• {error}</li>)}</ul></div>}

          {step === 0 && (
            <div className="mt-6 space-y-6">
              <div><label className="label" htmlFor="student-name">Your name</label><input id="student-name" className="field" value={form.name} maxLength={80} onChange={(e) => patch({ name: e.target.value })} placeholder="e.g. Arjun" autoComplete="name" /></div>
              <fieldset><legend className="label">Where are you in your studies?</legend><div className="grid gap-3 sm:grid-cols-3">{STAGES.map((s) => <Choice key={s.id} selected={form.stage === s.id} onClick={() => patch({ stage: s.id })} sub={s.detail}>{s.label}</Choice>)}</div></fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="current-class">Current class / year</label><input id="current-class" className="field" value={form.currentClass} maxLength={60} onChange={(e) => patch({ currentClass: e.target.value })} placeholder="e.g. 1st year B.Tech" /></div>
                <div><label className="label" htmlFor="stream">Academic stream</label><select id="stream" className="field" value={form.stream} onChange={(e) => patch({ stream: e.target.value })}><option value="">Select (optional)</option>{STREAMS.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="mt-6 space-y-7">
              <div><p className="label">Topics you like thinking about <span className="normal-case tracking-normal text-slate-500">(choose any)</span></p><Chips values={form.interests} options={INTERESTS} onChange={(nextValues) => patch({ interests: nextValues })} /></div>
              <div><p className="label">Activities that feel natural to you</p><Chips values={form.activities} options={ACTIVITIES} onChange={(nextValues) => patch({ activities: nextValues })} /></div>
              <p className="text-xs text-slate-500">There are no right answers. Pick what is genuinely interesting, not what sounds impressive.</p>
            </div>
          )}

          {step === 2 && (
            <div className="mt-6 space-y-6">
              <div><p className="label">Skills you already have (even basic ones)</p><Chips values={form.skills.map(skillName)} options={SKILLS.map((s) => s.name)} onChange={(names) => patch({ skills: names.map((name) => SKILLS.find((s) => s.name === name)?.id ?? name) })} /></div>
              <div><label className="label" htmlFor="goals">Anything you want to achieve? <span className="normal-case tracking-normal text-slate-500">(optional)</span></label><textarea id="goals" className="field min-h-24 resize-y" maxLength={600} value={form.goals} onChange={(e) => patch({ goals: e.target.value })} placeholder="e.g. I want to build useful apps and get an internship by final year." /></div>
            </div>
          )}

          {step === 3 && (
            <div className="mt-6 space-y-6">
              <div><p className="label">Career areas worth exploring</p><div className="grid gap-2 sm:grid-cols-2">{CAREERS.map((career) => <Choice key={career.id} selected={form.careerInterests.includes(career.id)} onClick={() => toggle('careerInterests', career.id)}>{career.title}</Choice>)}</div></div>
              <p className="text-xs text-slate-500">Choosing an area here is not a commitment — it simply makes your suggestions more relevant.</p>
            </div>
          )}

          {step === 4 && (
            <div className="mt-6 space-y-7">
              <fieldset><legend className="label">How do you learn best?</legend><div className="grid gap-3 sm:grid-cols-2">{([['visual', 'Watching / diagrams'], ['reading', 'Reading & notes'], ['practice', 'Doing & building'], ['discussion', 'Talking it through']] as [LearningStyle, string][]).map(([id, label]) => <Choice key={id} selected={form.learningStyle === id} onClick={() => patch({ learningStyle: id })}>{label}</Choice>)}</div></fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="study-hours">Study time per day (hours)</label><input id="study-hours" type="number" min={0.5} max={12} step={0.5} className="field" value={form.studyHours} onChange={(e) => patch({ studyHours: Number(e.target.value) })} /><p className="mt-1 text-xs text-slate-500">We size your weekly plan to this.</p></div>
                <div><label className="label" htmlFor="language">Preferred learning language</label><select id="language" className="field" value={form.language} onChange={(e) => patch({ language: e.target.value })}><option value="">Select (optional)</option>{LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}</select></div>
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-6">
            {step > 0 && <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</Button>}
            {step < STEP_TITLES.length - 1 && <Button type="button" variant="secondary" onClick={skip}>Skip for now</Button>}
            <Button type="submit" className="ml-auto">{step === STEP_TITLES.length - 1 ? 'Save profile & see careers' : 'Continue'} <ArrowRight size={16} /></Button>
          </div>
        </form>
      </Card>
      <p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><Compass size={14} /> Your answers stay on this device unless you deploy with Supabase (documented in the README).</p>
    </div>
  );
}
