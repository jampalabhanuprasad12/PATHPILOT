import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Bot, Check, MessageSquareText, Pencil, Send, Sparkles, ThumbsDown, WandSparkles } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { askAgent } from '@/lib/ai';
import { careerById, nextBestAction, skillGaps } from '@/lib/engine';
import { cleanText } from '@/lib/security';
import { APP_ROUTES, navigate, type AppRoute } from '@/lib/router';
import type { AgentAction } from '@/types';
import { Badge, Button, Card, EmptyState } from '@/components/ui';

const PROMPTS = [
  "I know Python basics but don't know what to learn next.",
  'Suggest a project I can finish in two weeks.',
  'Which hackathons or internships fit me?',
  'Make a weekly action plan for me.',
  'What skills am I missing for my goal?',
];

const ROUTE_FOR: Record<AgentAction['kind'], AppRoute> = { learn: 'learn', project: 'projects', opportunity: 'opportunities', plan: 'dashboard', milestone: 'roadmap' };

export default function Agent() {
  const { state, dispatch } = useApp();
  const { notify } = useToast();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const profile = state.profile;
  const career = careerById(profile?.targetCareerId ?? null);
  const gaps = profile && career ? skillGaps(profile, state.roadmap, state.progress, career) : [];
  const next = nextBestAction(state, career);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' }); }, [state.messages.length, busy]);

  if (!profile?.onboarded) {
    return <EmptyState title="Your Career Agent is waiting" description="It uses your profile, roadmap and completed milestones to suggest the next useful action — and always tells you why." action={<Button onClick={() => navigate('onboarding')}>Create profile <ArrowRight size={16} /></Button>} />;
  }

  const send = async (question: string) => {
    const text = question.trim();
    if (!text || busy) return;
    if (text.length > 1200) { notify('Please keep your question under 1200 characters.'); return; }
    setInput('');
    const safe = cleanText(text, 1200);
    dispatch({ type: 'message/add', message: { id: `user-${Date.now()}`, role: 'user', text: safe, createdAt: new Date().toISOString(), source: 'engine' } });
    setBusy(true);
    const reply = await askAgent({ question: safe, profile, career, roadmap: state.roadmap, progress: state.progress, recentRecommendations: state.selectedCareerIds }, state, live);
    dispatch({ type: 'message/add', message: reply });
    setBusy(false);
  };

  const accept = (messageId: string, action: AgentAction) => {
    const isChecklistItem = action.kind === 'milestone' && action.targetId
      && state.roadmap?.stages.some((s) => s.checklist.some((c) => c.id === action.targetId));
    if (isChecklistItem && action.targetId) {
      if (state.progress.completedChecklistIds.includes(action.targetId)) {
        notify('That checklist item is already complete.');
      } else {
        dispatch({ type: 'progress/toggleChecklist', id: action.targetId });
        notify('Checklist item completed — dashboard updated.');
      }
    } else {
      const targetRoute = APP_ROUTES.find((route) => route === action.targetId) ?? ROUTE_FOR[action.kind];
      notify(`Opening ${action.kind} module.`);
      navigate(targetRoute);
    }
    dispatch({ type: 'action/status', id: action.id, status: 'accepted' });
    void messageId;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="kicker mb-2">AI Career Agent</p><h1 className="display text-3xl text-white sm:text-4xl">Ask what to do next.</h1><p className="mt-2 max-w-3xl text-sm text-slate-400">The agent reads your profile, active goal, roadmap and completed milestones. It suggests actions and explains why — you accept, reject or modify them.</p></div>
        <Button variant={live ? 'primary' : 'secondary'} onClick={() => setLive((v) => !v)} aria-pressed={live}><WandSparkles size={15} /> Live Gemini {live ? 'on (if configured)' : 'off'}</Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <Card className="flex min-h-[560px] flex-col p-0">
          <div className="flex items-center gap-2 border-b border-white/[0.08] px-5 py-4"><span className="grid h-8 w-8 place-items-center rounded-xl bg-electric-500/15 text-electric-400"><Bot size={17} /></span><div><p className="text-sm font-semibold text-white">PathPilot Agent</p><p className="text-[11px] text-slate-500">{live ? 'Attempts live Gemini; falls back with clear label' : 'On-device reasoning engine · no API key needed'}</p></div><Badge tone={live ? 'violet' : 'blue'} className="ml-auto">{live ? 'Opt-in live' : 'Local'}</Badge></div>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5" style={{ maxHeight: '52vh' }} aria-live="polite" aria-label="Conversation">
            <div className="rounded-2xl border border-electric-400/20 bg-electric-500/[0.07] p-4 text-sm text-slate-200">
              <p className="flex items-center gap-2 font-semibold text-white"><Sparkles size={15} className="text-electric-400" /> Your next best action</p>
              <p className="mt-2 text-sm">{next.title}</p><p className="mt-1 text-xs text-slate-400">{next.detail} <strong className="text-slate-300">Why:</strong> {next.why}</p>
            </div>
            {state.messages.length === 0 && <div className="grid gap-2 pt-2">{PROMPTS.map((p) => <button key={p} className="rounded-xl border border-white/[0.08] bg-white/[0.025] px-4 py-3 text-left text-xs text-slate-300 transition hover:border-electric-400/30 hover:bg-electric-500/[0.06]" onClick={() => send(p)}><MessageSquareText size={13} className="mr-2 inline text-electric-400" />{p}</button>)}</div>}
            {state.messages.map((message) => (
              <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm ${message.role === 'user' ? 'bg-electric-500/20 text-white' : 'border border-white/[0.08] bg-white/[0.035] text-slate-200'}`}>
                  {message.role === 'pilot' && <div className="mb-2 flex items-center gap-2"><Badge tone={message.source === 'gemini' ? 'violet' : 'blue'}>{message.source === 'gemini' ? 'Live Gemini' : message.source === 'demo' ? 'Demo' : 'Local engine'}</Badge></div>}
                  <p className="leading-relaxed">{message.text}</p>
                  {message.suggestions && message.suggestions.length > 0 && <ul className="mt-3 space-y-2">{message.suggestions.map((action) => (
                    <li key={action.id} className="rounded-xl border border-white/[0.08] bg-[#0b1124]/70 p-3">
                      {editing === action.id ? (
                        <div className="space-y-2"><label className="sr-only" htmlFor={`edit-${action.id}`}>Modify suggestion</label><input id={`edit-${action.id}`} className="field" value={editText} onChange={(e) => setEditText(e.target.value)} /><div className="flex gap-2"><Button size="sm" onClick={() => { dispatch({ type: 'action/status', id: action.id, status: 'modified' }); setEditing(null); notify('Suggestion marked as modified — it is your decision.'); }}>Save modification</Button><Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div></div>
                      ) : (
                        <>
                          <p className="text-xs font-semibold text-white">{action.label}</p><p className="mt-1 text-[11px] text-slate-400">{action.detail}</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            <Button size="sm" variant="secondary" disabled={action.status !== 'suggested'} onClick={() => accept(message.id, action)}><Check size={12} /> {action.status === 'accepted' ? 'Accepted' : 'Accept'}</Button>
                            <Button size="sm" variant="ghost" disabled={action.status !== 'suggested'} onClick={() => { dispatch({ type: 'action/status', id: action.id, status: 'rejected' }); notify('Suggestion rejected.'); }}><ThumbsDown size={12} /> Reject</Button>
                            <Button size="sm" variant="ghost" disabled={action.status !== 'suggested'} onClick={() => { setEditing(action.id); setEditText(action.label); }}><Pencil size={12} /> Modify</Button>
                            {action.status === 'modified' && <Badge tone="amber">Modified</Badge>}
                          </div>
                        </>
                      )}
                    </li>
                  ))}</ul>}
                </div>
              </div>
            ))}
            {busy && <div className="flex items-center gap-2 text-xs text-slate-400"><span className="h-3 w-3 animate-spin rounded-full border-2 border-white/20 border-t-electric-400" /> Thinking…</div>}
            <div ref={endRef} />
          </div>

          <form className="flex gap-2 border-t border-white/[0.08] p-4" onSubmit={(e) => { e.preventDefault(); void send(input); }}>
            <label className="sr-only" htmlFor="agent-input">Ask the Career Agent</label>
            <input id="agent-input" className="field" value={input} onChange={(e) => setInput(e.target.value)} maxLength={1200} placeholder="Ask about skills, projects, opportunities or your next step…" />
            <Button type="submit" disabled={!input.trim() || busy} aria-label="Send message"><Send size={16} /></Button>
          </form>
        </Card>

        <div className="space-y-4">
          <Card><p className="kicker mb-3">Agent context</p><dl className="space-y-3 text-xs"><div><dt className="text-slate-500">Student</dt><dd className="mt-0.5 text-slate-200">{profile.name} · {profile.currentClass}</dd></div><div><dt className="text-slate-500">Current goal</dt><dd className="mt-0.5 text-slate-200">{career?.title ?? 'Not selected'}</dd></div><div><dt className="text-slate-500">Roadmap stage</dt><dd className="mt-0.5 text-slate-200">{state.roadmap?.stages.find((s) => !state.progress.completedStageIds.includes(s.id))?.title ?? (state.roadmap ? 'All stages complete' : 'None')}</dd></div><div><dt className="text-slate-500">Completed checklists</dt><dd className="mt-0.5 text-slate-200">{state.progress.completedChecklistIds.length}</dd></div><div><dt className="text-slate-500">Largest gaps</dt><dd className="mt-0.5 text-slate-200">{gaps.slice(0, 3).map((g) => g.name).join(', ') || 'None recorded'}</dd></div></dl></Card>
          <Card className="border-violet-400/15 bg-violet-500/[0.05]"><h2 className="display text-sm text-white">Boundaries</h2><ul className="mt-3 space-y-2 text-[11px] text-slate-400"><li>• Suggestions are not decisions.</li><li>• No scientific aptitude claims.</li><li>• No invented opportunities or dates.</li><li>• Live mode is labelled and opt-in.</li></ul></Card>
        </div>
      </div>
    </div>
  );
}
