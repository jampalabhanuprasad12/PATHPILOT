import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppProvider } from '@/context/AppContext';
import { ToastProvider } from '@/context/ToastContext';
import Agent from '@/pages/Agent';
import Journey from '@/pages/Journey';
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
  });
}

function Providers({ children }: { children: React.ReactNode }) {
  return <AppProvider><ToastProvider>{children}</ToastProvider></AppProvider>;
}

describe('interactive page flows', () => {
  beforeEach(() => {
    window.location.hash = '#/app/dashboard';
    window.localStorage.clear();
    seedDemo();
  });

  it('agent answers locally and lets the student accept an action', async () => {
    const user = userEvent.setup();
    render(<Providers><Agent /></Providers>);

    expect(screen.getByRole('button', { name: /Live Gemini off/i })).toHaveAttribute('aria-pressed', 'false');
    await user.click(screen.getByRole('button', { name: /I know Python basics/i }));

    expect(await screen.findByText('Local engine')).toBeInTheDocument();
    const accept = screen.getAllByRole('button', { name: /Accept/i })[0]!;
    await user.click(accept);

    expect(screen.getByRole('button', { name: /Accepted/i })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent(/Opening|Checklist item completed/i);
  });

  it('validates an achievement before adding it to the timeline', async () => {
    const user = userEvent.setup();
    render(<Providers><Journey /></Providers>);

    await user.click(screen.getByRole('button', { name: /Add achievement/i }));
    const dialog = screen.getByRole('dialog', { name: /Add an achievement/i });
    expect(dialog).toHaveAccessibleDescription();

    await user.type(screen.getByLabelText('Title'), 'AI');
    await user.click(screen.getByRole('button', { name: /Add to timeline/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 3 characters/i);

    await user.clear(screen.getByLabelText('Title'));
    await user.type(screen.getByLabelText('Title'), 'Completed a Python certificate');
    await user.click(screen.getByRole('button', { name: /Add to timeline/i }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Completed a Python certificate')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Added to your journey timeline/i);
  });

  it('filters the timeline without losing the honest-record guardrail', async () => {
    const user = userEvent.setup();
    render(<Providers><Journey /></Providers>);

    await user.click(screen.getByRole('button', { name: /Applications/i }));
    expect(screen.getByRole('button', { name: /Applications/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('Milestone completed')).not.toBeInTheDocument();
    expect(screen.getByText(/PathPilot will not invent certifications/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^All$/i }));
    expect(screen.getByText('Milestone completed')).toBeInTheDocument();
  });
});
