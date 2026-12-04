import { useMemo, useState } from 'react';
import { ArrowRight, Bookmark, CalendarClock, CheckCircle2, ExternalLink, Filter, Info, Search, ShieldCheck } from 'lucide-react';
import { OPPORTUNITIES } from '@/data/opportunities';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { careerById, matchOpportunities, skillGaps } from '@/lib/engine';
import { safeExternalUrl } from '@/lib/security';
import { navigate } from '@/lib/router';
import type { Application } from '@/types';
import { Badge, Button, Card, EmptyState, Modal } from '@/components/ui';

const CATEGORIES = ['all', 'hackathon', 'internship', 'buildathon', 'competition', 'workshop', 'scholarship', 'fellowship', 'open-source'] as const;
const MODES = ['all', 'online', 'offline', 'hybrid', 'varies'] as const;
const STATUSES: Application['status'][] = ['saved', 'applied', 'interview', 'offer', 'closed'];

export default function Opportunities() {
  const { state, dispatch } = useApp();
  const { notify } = useToast();
  const profile = state.profile;
  const career = careerById(profile?.targetCareerId ?? null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('all');
  const [mode, setMode] = useState<(typeof MODES)[number]>('all');
  const [onlySaved, setOnlySaved] = useState(false);
  const [detailsId, setDetailsId] = useState<string | null>(null);

  const matches = useMemo(() => {
    if (!profile) return OPPORTUNITIES.map((opportunity) => ({ opportunity, score: 0, reasons: [] as string[], cautions: [] as string[] }));
    if (!career) {
      return OPPORTUNITIES.map((opportunity) => ({
        opportunity,
        score: 0,
        reasons: ['Choose a career direction to see a personalised match reason.'],
        cautions: ['This directory is shown for browsing only; no profile match has been calculated.'],
      }));
    }
    return matchOpportunities(profile, career, skillGaps(profile, state.roadmap, state.progress, career));
  }, [profile, career, state.roadmap, state.progress]);

  if (!profile?.onboarded) {
    return <EmptyState title="Opportunity matching needs your profile" description="Your stage and skills determine which listings are worth your time. No fake listings here — we link to real directories." action={<Button onClick={() => navigate('onboarding')}>Start onboarding <ArrowRight size={16} /></Button>} />;
  }

  const visible = matches.filter((m) => {
    const o = m.opportunity;
    const text = `${o.title} ${o.provider} ${o.description}`.toLowerCase();
    return (category === 'all' || o.category === category) && (mode === 'all' || o.mode === mode || o.mode === 'varies') && (!onlySaved || state.applications.some((a) => a.opportunityId === o.id)) && text.includes(query.toLowerCase());
  });
  const details = matches.find((m) => m.opportunity.id === detailsId);
  const tracked = state.applications.length;
  const applied = state.applications.filter((a) => ['applied', 'interview', 'offer'].includes(a.status)).length;
  const verifiedDates = OPPORTUNITIES.map((o) => o.verifiedOn).filter((value): value is string => Boolean(value)).sort();
  const lastChecked = verifiedDates[verifiedDates.length - 1];

  const track = (id: string, status: Application['status'] = 'saved') => {
    dispatch({ type: 'application/set', opportunityId: id, patch: { status } });
    notify(status === 'saved' ? 'Saved to your opportunity tracker.' : `Application marked ${status}.`);
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="kicker mb-2">Opportunities hub</p><h1 className="display text-3xl text-white sm:text-4xl">Find the right room to grow.</h1><p className="mt-2 max-w-3xl text-sm text-slate-400">PathPilot links to real public directories and labels every sample record. We never invent a deadline, eligibility rule or organiser.</p></div>
        <div className="flex gap-2"><Badge tone="green"><ShieldCheck size={12} /> Verified directories</Badge><Badge tone="amber">Sample data labelled</Badge></div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Directories available</p><p className="display mt-2 text-3xl text-white">{OPPORTUNITIES.filter((o) => o.source === 'live-directory').length}</p><p className="mt-1 text-xs text-slate-500">{lastChecked ? `Last checked ${lastChecked}` : 'Verification dates not recorded'}</p></Card>
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Saved by you</p><p className="display mt-2 text-3xl text-white">{tracked}</p><p className="mt-1 text-xs text-slate-500">Stored on this device</p></Card>
        <Card><p className="text-xs uppercase tracking-wider text-slate-500">Applications tracked</p><p className="display mt-2 text-3xl text-white">{applied}</p><p className="mt-1 text-xs text-slate-500">You control every status</p></Card>
      </div>

      <Card className="border-amber-400/15 bg-amber-400/[0.04]">
        <div className="flex gap-3"><Info size={17} className="mt-0.5 shrink-0 text-amber-300" /><div><h2 className="text-sm font-semibold text-white">How to use match scores</h2><p className="mt-1 text-xs leading-relaxed text-slate-400">A score only measures overlap between your profile and a listing's tags. It is not a chance of selection. Open the source page to confirm current deadlines, eligibility and availability. “DEMO” entries are illustrative and have no live link.</p></div></div>
      </Card>

      <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative"><Search size={15} className="absolute left-3 top-3 text-slate-500" aria-hidden="true" /><label className="sr-only" htmlFor="opp-search">Search opportunities</label><input id="opp-search" className="field pl-9" placeholder="Search directories, categories, providers" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <div><label className="sr-only" htmlFor="opp-category">Category</label><select id="opp-category" className="field" value={category} onChange={(e) => setCategory(e.target.value as typeof category)}>{CATEGORIES.map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}</select></div>
        <div><label className="sr-only" htmlFor="opp-mode">Location mode</label><select id="opp-mode" className="field" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>{MODES.map((m) => <option key={m} value={m}>{m}</option>)}</select></div>
        <Button variant={onlySaved ? 'primary' : 'secondary'} onClick={() => setOnlySaved(!onlySaved)} aria-pressed={onlySaved}><Bookmark size={15} fill={onlySaved ? 'currentColor' : 'none'} /> Saved</Button>
      </div>

      <p className="flex items-center gap-2 text-xs text-slate-500"><Filter size={13} /> {visible.length} results · {category === 'all' ? 'all categories' : category} · {mode === 'all' ? 'any mode' : mode}</p>

      {visible.length === 0 ? <EmptyState title="No listings match those filters" description="Try clearing the search or choosing a different category." action={<Button variant="secondary" onClick={() => { setQuery(''); setCategory('all'); setMode('all'); setOnlySaved(false); }}>Reset filters</Button>} /> : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {visible.map((match) => {
            const o = match.opportunity;
            const saved = state.applications.find((a) => a.opportunityId === o.id);
            const href = safeExternalUrl(o.url);
            return (
              <li key={o.id}>
                <Card className="flex h-full flex-col p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><div className="flex flex-wrap items-center gap-2"><h2 className="display text-base text-white">{o.title}</h2>{o.source === 'sample' && <Badge tone="amber">DEMO · not real</Badge>}{o.source === 'live-directory' && <Badge tone="green">Verified directory</Badge>}</div><p className="mt-1 text-xs text-slate-500">{o.provider} · {o.category} · {o.mode}</p></div>
                    <div className="shrink-0 rounded-xl border border-electric-400/20 bg-electric-500/[0.08] px-3 py-2 text-center"><p className="font-display text-xl font-extrabold text-white">{career ? match.score : '—'}</p><p className="text-[9px] uppercase tracking-wider text-slate-500">match</p></div>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-slate-400">{o.description}</p>
                  <ul className="mt-3 space-y-1">{match.reasons.slice(0, 2).map((reason) => <li key={reason} className="flex gap-2 text-[11px] text-slate-300"><CheckCircle2 size={12} className="mt-0.5 shrink-0 text-emerald-400" />{reason}</li>)}</ul>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500"><span>{o.location}</span><span aria-hidden="true">·</span><span>Deadline: check source</span><span aria-hidden="true">·</span><span>{o.verifiedOn ? `Checked ${o.verifiedOn}` : 'No verification date'}</span></div>
                  <div className="mt-auto flex flex-wrap gap-2 pt-5">
                    <Button size="sm" variant="secondary" onClick={() => setDetailsId(o.id)}>Why this matches</Button>
                    {href && <a className="btn-primary !px-3 !py-1.5 !text-xs" href={href} target="_blank" rel="noopener noreferrer">Open source <ExternalLink size={13} /></a>}
                    <Button size="sm" variant="ghost" onClick={() => track(o.id, saved?.status === 'saved' ? 'applied' : 'saved')}><Bookmark size={13} fill={saved ? 'currentColor' : 'none'} /> {saved ? saved.status : 'Save'}</Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Card>
        <h2 className="display text-lg text-white">Deadline reminders</h2>
        <p className="mt-1 text-xs text-slate-400">We only store dates we can verify. PathPilot has no verified deadlines in its curated set, so nothing is invented here.</p>
        <EmptyState title="No verified deadlines to remind you about" description="Open a source directory, check the organiser's date, then save the opportunity above and add the date to your own calendar." />
      </Card>

      <Modal open={Boolean(details)} onClose={() => setDetailsId(null)} title={details?.opportunity.title ?? ''} description={`${details?.opportunity.provider} · ${details?.opportunity.category}`}>
        {details && <div className="space-y-5 text-sm">
          <div><h3 className="label">Match explanation</h3><ul className="space-y-2">{details.reasons.map((r) => <li key={r} className="flex gap-2 text-slate-300"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" />{r}</li>)}</ul></div>
          <div><h3 className="label">Cautions</h3><ul className="space-y-2">{details.cautions.map((r) => <li key={r} className="flex gap-2 text-xs text-amber-200/90"><Info size={14} className="mt-0.5 shrink-0" />{r}</li>)}</ul></div>
          <div><h3 className="label">Eligibility information</h3><ul className="text-slate-400">{details.opportunity.eligibility.map((e) => <li key={e}>• {e}</li>)}</ul></div>
          <div><h3 className="label">Application tracking</h3><div className="flex flex-wrap items-center gap-2"><label className="sr-only" htmlFor="application-status">Application status</label><select id="application-status" className="field max-w-48" value={state.applications.find((a) => a.opportunityId === details.opportunity.id)?.status ?? 'saved'} onChange={(e) => dispatch({ type: 'application/set', opportunityId: details.opportunity.id, patch: { status: e.target.value as Application['status'] } })}>{STATUSES.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}</select><Button variant="secondary" onClick={() => setDetailsId(null)}>Done</Button></div></div>
          {details.opportunity.source === 'live-directory' && (() => {
            const sourceHref = safeExternalUrl(details.opportunity.url);
            return <p className="flex items-center gap-2 text-xs text-emerald-300"><CalendarClock size={14} /> Verify current dates on the source page: {sourceHref ? <a className="font-semibold text-electric-400 hover:underline" href={sourceHref} target="_blank" rel="noopener noreferrer">{details.opportunity.provider}</a> : <span>{details.opportunity.provider}</span>}</p>;
          })()}
        </div>}
      </Modal>
    </div>
  );
}
