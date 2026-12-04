import { beforeEach, describe, expect, it } from 'vitest';
import { appReducer, type Action } from '@/context/AppContext';
import { CAREER_MAP } from '@/data/careers';
import { createDemoProfile, generateRoadmap, generateWeeklyPlan } from '@/lib/engine';
import { initialState } from '@/lib/storage';
import type { AppState, Roadmap } from '@/types';

const profile = createDemoProfile();
const roadmap = generateRoadmap(profile, CAREER_MAP['python-developer']!);

function state(overrides: Partial<AppState> = {}): AppState {
  return { ...initialState, profile, roadmap, ...overrides };
}

function run(current: AppState, action: Action) {
  return appReducer(current, action);
}

describe('application state reducer', () => {
  let base: AppState;

  beforeEach(() => {
    base = state();
  });

  it('returns the same state for an unknown action', () => {
    const unknown = { type: 'not-a-real-action' } as unknown as Action;
    expect(run(base, unknown)).toBe(base);
  });

  it('records a profile and a timeline event', () => {
    const next = run(initialState, { type: 'profile/set', profile });
    expect(next.profile).toEqual(profile);
    expect(next.timeline[0]).toMatchObject({ kind: 'profile', title: 'Profile created' });
  });

  it('patches a profile only when one exists', () => {
    expect(run(state({ profile: null }), { type: 'profile/update', patch: { name: 'X' } }).profile).toBeNull();
    expect(run(base, { type: 'profile/update', patch: { name: 'Meera' } }).profile?.name).toBe('Meera');
  });

  it('selecting a career resets progress and deduplicates selections', () => {
    const previous = state({ progress: { completedStageIds: ['stage-1'], completedChecklistIds: ['item-1'] }, selectedCareerIds: ['python-developer'] });
    const next = run(previous, { type: 'career/select', id: 'python-developer', roadmap });
    expect(next.roadmap).toEqual(roadmap);
    expect(next.progress).toEqual({ completedStageIds: [], completedChecklistIds: [] });
    expect(next.selectedCareerIds).toEqual(['python-developer']);
    expect(next.timeline[0]).toMatchObject({ title: 'Career direction chosen' });
  });

  it('replacing a roadmap clears recorded progress', () => {
    const previous = state({ progress: { completedStageIds: ['stage-1'], completedChecklistIds: ['item-1'] } });
    const next = run(previous, { type: 'roadmap/set', roadmap });
    expect(next.roadmap).toEqual(roadmap);
    expect(next.progress).toEqual({ completedStageIds: [], completedChecklistIds: [] });
  });

  it('toggles checklist items on and off', () => {
    const done = run(base, { type: 'progress/toggleChecklist', id: 'item-1' });
    expect(done.progress.completedChecklistIds).toContain('item-1');
    const undone = run(done, { type: 'progress/toggleChecklist', id: 'item-1' });
    expect(undone.progress.completedChecklistIds).not.toContain('item-1');
  });

  it('records a milestone when a stage is completed, but not when reopened', () => {
    const stageId = roadmap.stages[0]!.id;
    const done = run(base, { type: 'progress/toggleStage', id: stageId });
    expect(done.progress.completedStageIds).toContain(stageId);
    expect(done.timeline[0]).toMatchObject({ kind: 'milestone', title: 'Milestone completed', detail: roadmap.stages[0]!.title });

    const reopened = run(done, { type: 'progress/toggleStage', id: stageId });
    expect(reopened.progress.completedStageIds).not.toContain(stageId);
    expect(reopened.timeline).toHaveLength(done.timeline.length);
  });

  it('adds a project once and records completion', () => {
    const added = run(base, { type: 'project/add', projectId: 'project-1', repoUrl: 'https://github.com/me/project' });
    expect(added.projects).toHaveLength(1);
    expect(added.projects[0]?.repoUrl).toBe('https://github.com/me/project');
    expect(added.timeline[0]).toMatchObject({ kind: 'project' });

    expect(run(added, { type: 'project/add', projectId: 'project-1' }).projects).toHaveLength(1);

    const id = added.projects[0]!.id;
    const updated = run(added, { type: 'project/update', id, patch: { status: 'in-progress' } });
    expect(updated.timeline).toHaveLength(added.timeline.length);

    const completed = run(updated, { type: 'project/update', id, patch: { status: 'completed' } });
    expect(completed.projects[0]?.status).toBe('completed');
    expect(completed.timeline[0]).toMatchObject({ title: 'Project completed' });
  });

  it('creates and updates applications with timeline events', () => {
    const saved = run(base, { type: 'application/set', opportunityId: 'opp-1', patch: { status: 'saved' } });
    expect(saved.applications[0]).toMatchObject({ opportunityId: 'opp-1', status: 'saved' });
    expect(saved.timeline).toHaveLength(base.timeline.length);

    const applied = run(saved, { type: 'application/set', opportunityId: 'opp-1', patch: { status: 'applied' } });
    expect(applied.applications).toHaveLength(1);
    expect(applied.applications[0]?.status).toBe('applied');
    expect(applied.timeline[0]).toMatchObject({ title: 'Application tracked' });

    const again = run(applied, { type: 'application/set', opportunityId: 'opp-1', patch: { note: 'Interview booked' } });
    expect(again.applications[0]?.status).toBe('applied');
    expect(again.applications[0]?.note).toBe('Interview booked');
  });

  it('keeps only the latest forty messages and updates suggestion status', () => {
    const messages = Array.from({ length: 41 }, (_, index) => ({
      id: `m-${index}`, role: 'user' as const, text: `Message ${index}`, createdAt: new Date().toISOString(), source: 'engine' as const,
    }));
    const full = run(base, { type: 'message/add', message: messages[0]! });
    const trimmed = run(state({ messages }), { type: 'message/add', message: messages[0]! });
    expect(full.messages).toHaveLength(1);
    expect(trimmed.messages).toHaveLength(40);
    expect(trimmed.messages[0]?.id).toBe('m-2');

    const withSuggestions = state({
      messages: [{
        id: 'm', role: 'pilot', text: 'Try this', createdAt: new Date().toISOString(), source: 'engine',
        suggestions: [{ id: 'a-1', label: 'Learn SQL', detail: 'One session', kind: 'learn', status: 'suggested' }],
      }],
    });
    const accepted = run(withSuggestions, { type: 'action/status', id: 'a-1', status: 'accepted' });
    expect(accepted.messages[0]?.suggestions?.[0]?.status).toBe('accepted');
  });

  it('caps the timeline at 120 events', () => {
    const timeline = Array.from({ length: 120 }, (_, index) => ({
      id: `e-${index}`, title: `Event ${index}`, detail: '', kind: 'milestone' as const, createdAt: new Date().toISOString(),
    }));
    const next = run(state({ timeline }), {
      type: 'timeline/add',
      event: { id: 'new', title: 'Newest', detail: '', kind: 'skill', createdAt: new Date().toISOString() },
    });
    expect(next.timeline).toHaveLength(120);
    expect(next.timeline[0]?.id).toBe('new');
    expect(next.timeline.at(-1)?.id).toBe('e-118');
  });

  it('stores at most eight weekly plans and toggles a day', () => {
    const plan = generateWeeklyPlan(profile, roadmap, { completedStageIds: [], completedChecklistIds: [] });
    const plans = Array.from({ length: 8 }, (_, index) => ({ ...plan, id: `plan-${index}` }));
    const next = run(state({ weeklyPlans: plans }), { type: 'weekly/add', plan });
    expect(next.weeklyPlans).toHaveLength(8);
    expect(next.weeklyPlans[0]?.id).toBe(plan.id);

    const dayId = plan.days[0]!.id;
    const toggled = run(state({ weeklyPlans: [plan] }), { type: 'weekly/toggle', planId: plan.id, dayId });
    expect(toggled.weeklyPlans[0]?.days[0]?.done).toBe(!plan.days[0]!.done);
  });

  it('reset clears the stored state and returns a clean slate', () => {
    const next = run(base, { type: 'state/reset' });
    expect(next).toEqual(initialState);
  });

  it('handles optional roadmap data defensively', () => {
    const withoutRoadmap = state({ roadmap: null as Roadmap | null });
    const next = run(withoutRoadmap, { type: 'progress/toggleStage', id: 'missing' });
    expect(next.progress.completedStageIds).toContain('missing');
    expect(next.timeline[0]).toMatchObject({ title: 'Milestone completed', detail: 'Roadmap milestone' });
  });
});
