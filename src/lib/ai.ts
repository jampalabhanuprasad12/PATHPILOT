import { z } from 'zod';
import { buildAgentReply } from '@/lib/engine';
import type { AgentMessage, AgentRequest, AppState } from '@/types';

const liveSchema = z.object({
  text: z.string().min(1).max(3000),
  suggestions: z.array(z.object({
    id: z.string().max(80).optional(),
    label: z.string().max(160),
    detail: z.string().max(600),
    kind: z.enum(['learn', 'project', 'opportunity', 'plan', 'milestone']),
    targetId: z.string().max(120).optional(),
    status: z.literal('suggested').optional(),
  })).max(5),
});

export const AI_ENDPOINT = (import.meta.env.VITE_AI_ENDPOINT as string | undefined) || '/api/mentor';

/**
 * Live mode is opt-in. With no configured server key the request fails fast and the
 * clearly-labelled local engine answers. We never present local output as live AI.
 */
export async function askAgent(request: AgentRequest, state: AppState, useLive: boolean): Promise<AgentMessage> {
  if (!useLive) return buildAgentReply(request, state);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(AI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: request.question,
        profile: request.profile,
        careerTitle: request.career?.title ?? null,
        currentStage: request.roadmap?.stages.find((s) => !request.progress.completedStageIds.includes(s.id))?.title ?? null,
        gaps: request.career?.requiredSkills.filter((s) => !request.profile.skills.includes(s)) ?? [],
      }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`AI endpoint returned ${response.status}`);
    const data = liveSchema.parse(await response.json());
    const stamp = Date.now();
    return {
      id: `gemini-${stamp}`,
      role: 'pilot',
      text: data.text,
      createdAt: new Date().toISOString(),
      source: 'gemini',
      suggestions: data.suggestions.map((suggestion, index) => ({
        ...suggestion,
        id: suggestion.id ?? `gemini-action-${stamp}-${index}`,
        status: 'suggested' as const,
      })),
    };
  } catch (error) {
    const local = buildAgentReply(request, state);
    const reason = error instanceof Error && error.name === 'AbortError' ? 'the request timed out' : 'live AI is not configured or is unavailable';
    return {
      ...local,
      text: `Live AI could not answer (${reason}). I used the on-device PathPilot engine instead. ${local.text}`,
      source: 'engine',
    };
  } finally {
    clearTimeout(timer);
  }
}
