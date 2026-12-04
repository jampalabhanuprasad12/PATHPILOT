import { createContext, useContext, useEffect, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import { careerById, uid, today } from '@/lib/engine';
import { clearState, initialState, loadState, saveState } from '@/lib/storage';
import type { AgentAction, AgentMessage, Application, AppState, Profile, Roadmap, TimelineEvent, UserProject, WeeklyPlan } from '@/types';

export type Action =
  | { type: 'profile/set'; profile: Profile }
  | { type: 'profile/update'; patch: Partial<Profile> }
  | { type: 'career/select'; id: string; roadmap: Roadmap }
  | { type: 'roadmap/set'; roadmap: Roadmap }
  | { type: 'progress/toggleChecklist'; id: string }
  | { type: 'progress/toggleStage'; id: string }
  | { type: 'project/add'; projectId: string; repoUrl?: string }
  | { type: 'project/update'; id: string; patch: Partial<UserProject> }
  | { type: 'application/set'; opportunityId: string; patch: Partial<Application> }
  | { type: 'message/add'; message: AgentMessage }
  | { type: 'action/status'; id: string; status: AgentAction['status'] }
  | { type: 'timeline/add'; event: TimelineEvent }
  | { type: 'weekly/add'; plan: WeeklyPlan }
  | { type: 'weekly/toggle'; planId: string; dayId: string }
  | { type: 'state/reset' };

const event = (title: string, detail: string, kind: TimelineEvent['kind']): TimelineEvent => ({
  id: uid('event'), title, detail, kind, createdAt: today(),
});

export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'profile/set':
      return {
        ...state,
        profile: action.profile,
        timeline: [event('Profile created', `${action.profile.name} started their career journey.`, 'profile'), ...state.timeline],
      };
    case 'profile/update':
      return state.profile ? { ...state, profile: { ...state.profile, ...action.patch } } : state;
    case 'career/select':
      return {
        ...state,
        profile: state.profile ? { ...state.profile, targetCareerId: action.id } : state.profile,
        roadmap: action.roadmap,
        progress: { completedStageIds: [], completedChecklistIds: [] },
        selectedCareerIds: [...new Set([action.id, ...state.selectedCareerIds])],
        timeline: [event('Career direction chosen', `${careerById(action.id)?.title ?? 'A career'} selected. Roadmap generated.`, 'profile'), ...state.timeline],
      };
    case 'roadmap/set':
      return { ...state, roadmap: action.roadmap, progress: { completedStageIds: [], completedChecklistIds: [] } };
    case 'progress/toggleChecklist': {
      const done = state.progress.completedChecklistIds.includes(action.id);
      return { ...state, progress: { ...state.progress, completedChecklistIds: done ? state.progress.completedChecklistIds.filter((id) => id !== action.id) : [...state.progress.completedChecklistIds, action.id] } };
    }
    case 'progress/toggleStage': {
      const done = state.progress.completedStageIds.includes(action.id);
      const stage = state.roadmap?.stages.find((s) => s.id === action.id);
      return {
        ...state,
        progress: { ...state.progress, completedStageIds: done ? state.progress.completedStageIds.filter((id) => id !== action.id) : [...state.progress.completedStageIds, action.id] },
        timeline: done ? state.timeline : [event('Milestone completed', stage?.title ?? 'Roadmap milestone', 'milestone'), ...state.timeline],
      };
    }
    case 'project/add': {
      if (state.projects.some((p) => p.projectId === action.projectId)) return state;
      return {
        ...state,
        projects: [{ id: uid('userproject'), projectId: action.projectId, status: 'planned', createdAt: today(), repoUrl: action.repoUrl ?? '' }, ...state.projects],
        timeline: [event('Project added to portfolio', action.projectId, 'project'), ...state.timeline],
      };
    }
    case 'project/update': {
      const previous = state.projects.find((p) => p.id === action.id);
      const completedNow = action.patch.status === 'completed' && previous?.status !== 'completed';
      return {
        ...state,
        projects: state.projects.map((p) => (p.id === action.id ? { ...p, ...action.patch } : p)),
        timeline: completedNow && previous
          ? [event('Project completed', previous.projectId, 'project'), ...state.timeline]
          : state.timeline,
      };
    }
    case 'application/set': {
      const existing = state.applications.find((a) => a.opportunityId === action.opportunityId);
      const status = action.patch.status ?? existing?.status ?? 'saved';
      const becameApplied = status === 'applied' && existing?.status !== 'applied';
      return {
        ...state,
        applications: existing
          ? state.applications.map((a) => (a.opportunityId === action.opportunityId ? { ...a, ...action.patch, updatedAt: today() } : a))
          : [{ id: uid('application'), opportunityId: action.opportunityId, status, updatedAt: today(), note: '' }, ...state.applications],
        timeline: becameApplied ? [event('Application tracked', action.opportunityId, 'application'), ...state.timeline] : state.timeline,
      };
    }
    case 'message/add':
      return { ...state, messages: [...state.messages, action.message].slice(-40) };
    case 'action/status':
      return { ...state, messages: state.messages.map((m) => ({ ...m, suggestions: m.suggestions?.map((s) => (s.id === action.id ? { ...s, status: action.status } : s)) })) };
    case 'timeline/add':
      return { ...state, timeline: [action.event, ...state.timeline].slice(0, 120) };
    case 'weekly/add':
      return {
        ...state,
        weeklyPlans: [action.plan, ...state.weeklyPlans].slice(0, 8),
        timeline: [event('Weekly plan created', `${action.plan.hoursAvailable} hours per day planned.`, 'plan'), ...state.timeline],
      };
    case 'weekly/toggle':
      return {
        ...state,
        weeklyPlans: state.weeklyPlans.map((plan) => plan.id === action.planId
          ? { ...plan, days: plan.days.map((day) => (day.id === action.dayId ? { ...day, done: !day.done } : day)) }
          : plan),
      };
    case 'state/reset':
      clearState();
      return { ...initialState };
    default:
      return state;
  }
}

interface AppContextValue {
  state: AppState;
  dispatch: Dispatch<Action>;
  reset: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, loadState);

  useEffect(() => { saveState(state); }, [state]);

  const value = useMemo(() => ({ state, dispatch, reset: () => dispatch({ type: 'state/reset' }) }), [state]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
