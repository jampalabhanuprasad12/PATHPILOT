import { z } from 'zod';
import type { AppState } from '@/types';

const STORAGE_KEY = 'pathpilot.state.v1';

/** Runtime validation prevents corrupt or hostile localStorage data from entering the app. */
const profileSchema = z.object({
  id: z.string().max(120),
  name: z.string().max(120),
  stage: z.enum(['class10', 'intermediate', 'college', '']),
  currentClass: z.string().max(80),
  stream: z.string().max(80),
  interests: z.array(z.string().max(60)).max(40),
  activities: z.array(z.string().max(60)).max(40),
  skills: z.array(z.string().max(60)).max(60),
  careerInterests: z.array(z.string().max(80)).max(30),
  learningStyle: z.enum(['visual', 'reading', 'practice', 'discussion', '']),
  studyHours: z.number().min(0).max(24),
  goals: z.string().max(600),
  language: z.string().max(60),
  onboarded: z.boolean(),
  isDemo: z.boolean(),
  createdAt: z.string().max(60),
  targetCareerId: z.string().max(80).nullable(),
});

const checklistItemSchema = z.object({
  id: z.string().max(160),
  label: z.string().max(400),
});

const roadmapStageSchema = z.object({
  id: z.string().max(160),
  title: z.string().max(200),
  objective: z.string().max(600),
  durationWeeks: z.number().int().min(0).max(520),
  skills: z.array(z.string().max(80)).max(80),
  resourceIds: z.array(z.string().max(80)).max(40),
  assignments: z.array(z.string().max(400)).max(40),
  projectIdea: z.string().max(600),
  checklist: z.array(checklistItemSchema).max(80),
});

const roadmapSchema = z.object({
  id: z.string().max(160),
  profileId: z.string().max(120),
  careerId: z.string().max(80),
  createdAt: z.string().max(60),
  stages: z.array(roadmapStageSchema).max(30),
});

const userProjectSchema = z.object({
  id: z.string().max(160),
  projectId: z.string().max(80),
  status: z.enum(['planned', 'in-progress', 'completed']),
  createdAt: z.string().max(60),
  repoUrl: z.string().max(500),
});

const applicationSchema = z.object({
  id: z.string().max(160),
  opportunityId: z.string().max(80),
  status: z.enum(['saved', 'applied', 'interview', 'offer', 'closed']),
  updatedAt: z.string().max(60),
  note: z.string().max(1000),
});

const agentActionSchema = z.object({
  id: z.string().max(160),
  label: z.string().max(200),
  detail: z.string().max(600),
  kind: z.enum(['learn', 'project', 'opportunity', 'plan', 'milestone']),
  targetId: z.string().max(160).optional(),
  status: z.enum(['suggested', 'accepted', 'rejected', 'modified']),
});

const agentMessageSchema = z.object({
  id: z.string().max(160),
  role: z.enum(['user', 'pilot']),
  text: z.string().max(4000),
  createdAt: z.string().max(60),
  source: z.enum(['engine', 'gemini', 'demo']),
  suggestions: z.array(agentActionSchema).max(20).optional(),
});

const timelineEventSchema = z.object({
  id: z.string().max(160),
  title: z.string().max(200),
  detail: z.string().max(600),
  kind: z.enum(['milestone', 'project', 'skill', 'application', 'plan', 'profile']),
  createdAt: z.string().max(60),
});

const weeklyPlanSchema = z.object({
  id: z.string().max(160),
  createdAt: z.string().max(60),
  weekOf: z.string().max(20),
  hoursAvailable: z.number().min(0).max(24),
  days: z.array(z.object({
    id: z.string().max(80),
    day: z.string().max(20),
    task: z.string().max(400),
    minutes: z.number().min(0).max(1440),
    done: z.boolean(),
  })).max(7),
});

const stateSchema = z.object({
  version: z.literal(1),
  profile: profileSchema.nullable(),
  roadmap: roadmapSchema.nullable(),
  progress: z.object({
    completedStageIds: z.array(z.string().max(160)).max(60),
    completedChecklistIds: z.array(z.string().max(160)).max(2000),
  }),
  projects: z.array(userProjectSchema).max(200),
  applications: z.array(applicationSchema).max(200),
  messages: z.array(agentMessageSchema).max(80),
  timeline: z.array(timelineEventSchema).max(240),
  weeklyPlans: z.array(weeklyPlanSchema).max(20),
  selectedCareerIds: z.array(z.string().max(80)).max(30),
  rejectedActionIds: z.array(z.string().max(160)).max(200),
});

export const initialState: AppState = {
  version: 1,
  profile: null,
  roadmap: null,
  progress: { completedStageIds: [], completedChecklistIds: [] },
  projects: [],
  applications: [],
  messages: [],
  timeline: [],
  weeklyPlans: [],
  selectedCareerIds: [],
  rejectedActionIds: [],
};

export function loadState(): AppState {
  if (typeof window === 'undefined') return initialState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = stateSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return initialState;
    return parsed.data;
  } catch {
    return initialState;
  }
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable (private mode/quota). The app remains usable in memory.
  }
}

export function clearState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* no-op */
  }
}
