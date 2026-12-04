import { afterEach, describe, expect, it, vi } from 'vitest';
import { askAgent } from '@/lib/ai';
import { createDemoProfile, generateRoadmap } from '@/lib/engine';
import { initialState } from '@/lib/storage';
import { CAREER_MAP } from '@/data/careers';
import type { AgentRequest } from '@/types';

const profile = createDemoProfile();
const career = CAREER_MAP['python-developer']!;
const roadmap = generateRoadmap(profile, career);
const state = { ...initialState, profile, roadmap };
const request: AgentRequest = {
  question: 'What should I learn next?',
  profile,
  career,
  roadmap,
  progress: state.progress,
  recentRecommendations: [],
};

function mockFetch(response: { ok: boolean; status?: number; body: unknown }) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: response.ok,
    status: response.status ?? (response.ok ? 200 : 500),
    json: async () => response.body,
  }));
}

describe('live AI client', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('accepts the documented server contract and assigns action ids/status', async () => {
    mockFetch({
      ok: true,
      body: {
        text: 'A useful live answer for testing.',
        suggestions: [{ label: 'Practice SQL', detail: 'One focused session.', kind: 'learn' }],
      },
    });

    const message = await askAgent(request, state, true);

    expect(message.source).toBe('gemini');
    expect(message.text).toBe('A useful live answer for testing.');
    expect(message.suggestions?.[0]?.id).toMatch(/^gemini-action-/);
    expect(message.suggestions?.[0]?.status).toBe('suggested');
  });

  it('labels the local fallback when the live endpoint is unavailable', async () => {
    mockFetch({ ok: false, status: 503, body: { error: 'Live AI is not configured on this deployment.' } });

    const message = await askAgent(request, state, true);

    expect(message.source).toBe('engine');
    expect(message.text).toContain('on-device PathPilot engine');
    expect(message.text).not.toMatch(/Live Gemini/i);
  });

  it('never calls the network when live mode is off', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const message = await askAgent(request, state, false);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(message.source).toBe('engine');
  });

  it('falls back with a clear label when live output violates the schema', async () => {
    mockFetch({ ok: true, body: { text: '', suggestions: [{ label: '', detail: '', kind: 'not-a-kind' }] } });

    const message = await askAgent(request, state, true);

    expect(message.source).toBe('engine');
    expect(message.text).toContain('on-device PathPilot engine');
  });
});
