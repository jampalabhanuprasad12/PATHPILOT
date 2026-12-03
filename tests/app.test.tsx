import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { createDemoProfile, generateRoadmap } from '@/lib/engine';
import { initialState, saveState } from '@/lib/storage';
import { CAREER_MAP } from '@/data/careers';

function seedDemo() {
  const profile = createDemoProfile();
  const roadmap = generateRoadmap(profile, CAREER_MAP['python-developer']!);
  saveState({ ...initialState, profile, roadmap });
}

describe('application workflows', () => {
  beforeEach(() => {
    window.location.hash = '#/';
    window.localStorage.clear();
  });

  it('renders the landing page with the core problem and CTAs', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: /Your Future Doesn't Need Guesswork/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start My Career Journey/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Explore Career Paths/i })).toBeInTheDocument();
  });

  it('opens onboarding from the landing CTA', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /Start My Career Journey/i }));
    expect(await screen.findByRole('heading', { name: "Let's build your starting point." })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/onboarding');
  });

  it('validates onboarding and creates a real profile', async () => {    const user = userEvent.setup();
    window.location.hash = '#/onboarding';
    render(<App />);
    expect(await screen.findByRole('heading', { name: "Let's build your starting point." })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Continue/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/enter your name/i);

    await user.type(screen.getByLabelText(/your name/i), 'Meera');
    await user.click(screen.getByRole('button', { name: /Class 10 completed/i }));
    await user.type(screen.getByLabelText(/current class \/ year/i), 'Class 11');
    await user.click(screen.getByRole('button', { name: /Continue/i }));

    // Step 2: choose interests, then skip the rest of the optional steps.
    await user.click(screen.getByRole('button', { name: 'design' }));
    await user.click(screen.getByRole('button', { name: /Skip for now/i }));
    await user.click(screen.getByRole('button', { name: /Skip for now/i }));
    await user.click(screen.getByRole('button', { name: /Skip for now/i }));

    // Final step requires learning style and time.
    await user.click(screen.getByRole('button', { name: /Doing & building/i }));
    await user.click(screen.getByRole('button', { name: /Save profile & see careers/i }));

    await waitFor(() => expect(window.location.hash).toBe('#/app/discover'));
    const saved = JSON.parse(window.localStorage.getItem('pathpilot.state.v1') ?? '{}') as { profile?: { name: string; onboarded: boolean } };
    expect(saved.profile?.name).toBe('Meera');
    expect(saved.profile?.onboarded).toBe(true);
  });

  it('shows the demo dashboard with real derived state', async () => {
    seedDemo();
    window.location.hash = '#/app/dashboard';
    render(<App />);
    expect(await screen.findByRole('heading', { name: /Welcome back, Arjun/i }, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getAllByText(/Career readiness/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Working toward Python Developer/i)).toBeInTheDocument();
  });

  it('labels demo opportunities and blocks fake deadlines', async () => {
    seedDemo();
    window.location.hash = '#/app/opportunities';
    render(<App />);
    expect(await screen.findByRole('heading', { name: /Find the right room to grow/i })).toBeInTheDocument();
    expect(screen.getAllByText(/DEMO · not real/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Verified directory/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/No verified deadlines to remind you about/i)).toBeInTheDocument();
    const first = screen.getAllByRole('button', { name: /Why this matches/i })[0]!;
    await userEvent.setup().click(first);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/not a selection probability/i)).toBeInTheDocument();
  });

  it('completes a roadmap stage and updates progress', async () => {
    seedDemo();
    window.location.hash = '#/app/roadmap';
    render(<App />);
    expect(await screen.findByRole('heading', { name: /Your path to Python Developer/i })).toBeInTheDocument();
    const complete = screen.getAllByRole('button', { name: /Mark stage complete/i })[0]!;
    await userEvent.setup().click(complete);
    await waitFor(() => expect(screen.getByText(/Milestone complete/i)).toBeInTheDocument());
    const saved = JSON.parse(window.localStorage.getItem('pathpilot.state.v1') ?? '{}') as { progress?: { completedStageIds: string[] } };
    expect(saved.progress?.completedStageIds.length).toBe(1);
  });
});
