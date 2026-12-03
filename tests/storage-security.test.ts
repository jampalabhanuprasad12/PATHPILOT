import { beforeEach, describe, expect, it } from 'vitest';
import { initialState, loadState, saveState, clearState } from '@/lib/storage';
import { cleanText, safeExternalUrl } from '@/lib/security';
import { createDemoProfile, generateRoadmap } from '@/lib/engine';
import { CAREER_MAP } from '@/data/careers';

describe('local persistence', () => {
  beforeEach(() => window.localStorage.clear());

  it('round-trips valid state', () => {
    const profile = createDemoProfile();
    const roadmap = generateRoadmap(profile, CAREER_MAP['python-developer']!);
    saveState({ ...initialState, profile, roadmap });
    const loaded = loadState();
    expect(loaded.profile?.name).toBe('Arjun');
    expect(loaded.roadmap?.stages.length).toBeGreaterThan(0);
  });

  it('rejects corrupt JSON and invalid schemas safely', () => {
    window.localStorage.setItem('pathpilot.state.v1', '{not-json');
    expect(loadState()).toEqual(initialState);
    window.localStorage.setItem('pathpilot.state.v1', JSON.stringify({ version: 1, profile: { name: '<script>' } }));
    expect(loadState()).toEqual(initialState);
  });

  it('rejects nested tampering instead of hydrating a malformed roadmap', () => {
    const profile = createDemoProfile();
    const roadmap = generateRoadmap(profile, CAREER_MAP['python-developer']!);
    saveState({ ...initialState, profile, roadmap });
    const stored = JSON.parse(window.localStorage.getItem('pathpilot.state.v1') ?? '{}') as { roadmap: { stages: { checklist: { label: unknown }[] }[] } };
    stored.roadmap.stages[0]!.checklist[0]!.label = 123;
    window.localStorage.setItem('pathpilot.state.v1', JSON.stringify(stored));
    expect(loadState()).toEqual(initialState);
  });

  it('clears state', () => {
    saveState(initialState);
    clearState();
    expect(loadState()).toEqual(initialState);
  });
});

describe('input safety', () => {
  it('allows only http(s) external links', () => {
    expect(safeExternalUrl('https://example.com')).toContain('https://example.com');
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('data:text/html,<script>')).toBeNull();
    expect(safeExternalUrl('ftp://example.com')).toBeNull();
    expect(safeExternalUrl('/relative-path')).toBeNull();
    expect(safeExternalUrl('github.com/example/repo')).toBeNull();
    expect(safeExternalUrl('https://user:pass@example.com')).toBeNull();
  });

  it('strips control characters and enforces a length cap', () => {
    expect(cleanText('hello\u0000world', 20)).toBe('hello world');
    expect(cleanText('x'.repeat(100), 10)).toHaveLength(10);
  });
});
