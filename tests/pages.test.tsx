import type { ComponentType } from 'react';
import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppProvider } from '@/context/AppContext';
import { ToastProvider } from '@/context/ToastContext';
import Agent from '@/pages/Agent';
import Dashboard from '@/pages/Dashboard';
import Discover from '@/pages/Discover';
import Journey from '@/pages/Journey';
import Learn from '@/pages/Learn';
import Opportunities from '@/pages/Opportunities';
import Projects from '@/pages/Projects';
import Report from '@/pages/Report';
import Roadmap from '@/pages/Roadmap';
import { createDemoProfile, generateRoadmap, generateWeeklyPlan } from '@/lib/engine';
import { initialState, saveState } from '@/lib/storage';
import { CAREER_MAP } from '@/data/careers';

const profile = createDemoProfile();
const roadmap = generateRoadmap(profile, CAREER_MAP['python-developer']!);
const plan = generateWeeklyPlan(profile, roadmap, { completedStageIds: [], completedChecklistIds: [] });

function seedDemo() {
  saveState({
    ...initialState,
    profile,
    roadmap,
    weeklyPlans: [plan],
    timeline: [{ id: 'event-1', title: 'Milestone completed', detail: 'Foundations', kind: 'milestone', createdAt: new Date().toISOString() }],
    projects: [{ id: 'userproject-1', projectId: 'local-scholarship-finder', status: 'planned', createdAt: new Date().toISOString(), repoUrl: '' }],
    applications: [{ id: 'application-1', opportunityId: 'dir-devpost', status: 'saved', updatedAt: new Date().toISOString(), note: '' }],
  });
}

function Providers({ children }: { children: React.ReactNode }) {
  return <AppProvider><ToastProvider>{children}</ToastProvider></AppProvider>;
}

const CASES: [string, ComponentType, RegExp][] = [
  ['Dashboard', Dashboard, /Welcome back, Arjun/i],
  ['Discover', Discover, /Directions worth exploring, Arjun/i],
  ['Roadmap', Roadmap, /Your path to Python Developer/i],
  ['Learn', Learn, /Learn what moves you forward/i],
  ['Projects', Projects, /Build something someone can use/i],
  ['Opportunities', Opportunities, /Find the right room to grow/i],
  ['Agent', Agent, /Ask what to do next/i],
  ['Journey', Journey, /Proof of progress, not promises/i],
  ['Report', Report, /A clear look at the week/i],
];

describe('every workspace page renders from real seeded state', () => {
  beforeEach(() => {
    window.location.hash = '#/app/dashboard';
    window.localStorage.clear();
    seedDemo();
  });

  it.each(CASES)('%s exposes a single descriptive H1', async (_name, Page, heading) => {
    render(<Providers><Page /></Providers>);
    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });
});
