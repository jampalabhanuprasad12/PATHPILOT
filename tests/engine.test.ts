import { describe, expect, it } from 'vitest';
import {
  buildAgentReply, careerReadiness, createDemoProfile, generateRoadmap, generateWeeklyPlan,
  matchOpportunities, nextBestAction, profileCompleteness, recommendCareers, skillGaps, stageStatus,
} from '@/lib/engine';
import { initialState } from '@/lib/storage';
import { CAREER_MAP } from '@/data/careers';
import { OPPORTUNITIES } from '@/data/opportunities';
import type { AppState, Profile } from '@/types';

const profile = createDemoProfile();
const career = CAREER_MAP['python-developer']!;
const roadmap = generateRoadmap(profile, career);

const state: AppState = { ...initialState, profile, roadmap };

describe('career recommendations', () => {
  it('ranks the explicit interest highly and always explains why', () => {
    const recs = recommendCareers(profile, 5);
    expect(recs).toHaveLength(5);
    expect(recs.some((r) => r.career.id === 'python-developer')).toBe(true);
    expect(recs[0]!.reasons.length).toBeGreaterThan(0);
  });

  it('reports missing skills without claiming the student cannot do the job', () => {
    const rec = recommendCareers(profile, 8).find((r) => r.career.id === 'ai-ml-engineer')!;
    expect(rec.gaps).toContain('Machine learning');
    expect(rec.score).toBeGreaterThanOrEqual(8);
    expect(rec.score).toBeLessThanOrEqual(96);
  });

  it('produces a completeness score from real profile fields', () => {
    expect(profileCompleteness(null)).toBe(0);
    expect(profileCompleteness(profile)).toBe(100);
    expect(profileCompleteness({ ...profile, skills: [] } as Profile)).toBeLessThan(100);
  });
});

describe('roadmap generation', () => {
  it('creates ordered stages with objectives, skills, resources and checklists', () => {
    expect(roadmap.stages.length).toBeGreaterThanOrEqual(6);
    const first = roadmap.stages[0]!;
    expect(first.objective.length).toBeGreaterThan(10);
    expect(first.skills.length).toBeGreaterThan(0);
    expect(first.checklist.length).toBeGreaterThan(0);
    expect(first.resourceIds.every((id) => typeof id === 'string')).toBe(true);
    expect(new Set(roadmap.stages.flatMap((s) => s.checklist.map((c) => c.id))).size).toBe(roadmap.stages.flatMap((s) => s.checklist).length);
  });

  it('sizes stages to available study time (less time = longer estimate)', () => {
    const fast = generateRoadmap({ ...profile, studyHours: 6 }, career);
    const slow = generateRoadmap({ ...profile, studyHours: 1 }, career);
    const total = (r: typeof roadmap) => r.stages.reduce((s, x) => s + x.durationWeeks, 0);
    expect(total(slow)).toBeGreaterThanOrEqual(total(fast));
  });

  it('unlocks the second stage only after the first is nearly complete', () => {
    expect(stageStatus(roadmap.stages[0]!, 0, roadmap, { completedStageIds: [], completedChecklistIds: [] })).toBe('active');
    expect(stageStatus(roadmap.stages[1]!, 1, roadmap, { completedStageIds: [], completedChecklistIds: [] })).toBe('locked');
    const first = roadmap.stages[0]!;
    const done = first.checklist.slice(0, first.checklist.length - 1).map((c) => c.id);
    expect(stageStatus(roadmap.stages[1]!, 1, roadmap, { completedStageIds: [], completedChecklistIds: done })).toBe('active');
  });
});

describe('readiness and gaps', () => {
  it('increases readiness when a stage is completed — never fake progress', () => {
    const before = careerReadiness(profile, roadmap, { completedStageIds: [], completedChecklistIds: [] }, career);
    const after = careerReadiness(profile, roadmap, { completedStageIds: [roadmap.stages[0]!.id], completedChecklistIds: roadmap.stages[0]!.checklist.map((c) => c.id) }, career);
    expect(after).toBeGreaterThan(before);
    expect(before).toBeGreaterThanOrEqual(0);
    expect(after).toBeLessThanOrEqual(100);
  });

  it('lists only skills below the demonstrated level', () => {
    const gaps = skillGaps(profile, roadmap, { completedStageIds: [], completedChecklistIds: [] }, career);
    expect(gaps.every((g) => g.level < 3)).toBe(true);
    expect(gaps.some((g) => g.id === 'sql')).toBe(true);
  });
});

describe('opportunities', () => {
  it('never invents deadlines and labels sample records', () => {
    expect(OPPORTUNITIES.every((o) => o.source === 'live-directory' || o.deadline === null)).toBe(true);
    expect(OPPORTUNITIES.filter((o) => o.source === 'sample').every((o) => o.title.startsWith('DEMO'))).toBe(true);
    expect(OPPORTUNITIES.filter((o) => o.source === 'live-directory').every((o) => o.url.startsWith('https://'))).toBe(true);
  });

  it('explains matches and always includes a caution', () => {
    const matches = matchOpportunities(profile, career, []);
    expect(matches.length).toBe(OPPORTUNITIES.length);
    expect(matches[0]!.reasons.length).toBeGreaterThan(0);
    expect(matches[0]!.cautions.some((c) => c.includes('not a selection probability'))).toBe(true);
  });
});

describe('weekly plan and next action', () => {
  it('creates exactly seven days sized to the student time', () => {
    const plan = generateWeeklyPlan(profile, roadmap, { completedStageIds: [], completedChecklistIds: [] });
    expect(plan.days).toHaveLength(7);
    expect(plan.hoursAvailable).toBe(2);
    expect(plan.days.slice(0, 5).every((d) => d.minutes > 0)).toBe(true);
  });

  it('recommends onboarding before a goal, and a checklist step after', () => {
    expect(nextBestAction({ ...initialState, profile: null }, null).title).toContain('profile');
    const action = nextBestAction(state, career);
    expect(action.why.length).toBeGreaterThan(0);
    expect(action.title.length).toBeGreaterThan(3);
  });
});

describe('agent', () => {
  it('answers with the on-device engine and actionable suggestions', () => {
    const reply = buildAgentReply({ question: 'I know Python basics. What should I learn next?', profile, career, roadmap, progress: { completedStageIds: [], completedChecklistIds: [] }, recentRecommendations: [] }, state);
    expect(reply.source).toBe('engine');
    expect(reply.text).toMatch(/suggest|next|Python|skill/i);
    expect(reply.suggestions?.length).toBeGreaterThan(0);
    expect(reply.suggestions?.every((s) => s.status === 'suggested')).toBe(true);
  });

  it('does not pretend opportunities have dates', () => {
    const reply = buildAgentReply({ question: 'Find me a hackathon with a deadline', profile, career, roadmap, progress: { completedStageIds: [], completedChecklistIds: [] }, recentRecommendations: [] }, state);
    expect(reply.text).toMatch(/not your chance of selection|check the source/i);
  });
});
