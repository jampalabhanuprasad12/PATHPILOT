import { beforeEach, describe, expect, it } from 'vitest';
import { currentRoute, navigate } from '@/lib/router';

describe('hash router', () => {
  beforeEach(() => { window.location.hash = ''; });

  it('treats the bare root as the landing page', () => {
    expect(currentRoute()).toBe('landing');
    window.location.hash = '#/';
    expect(currentRoute()).toBe('landing');
  });

  it('parses workspace and onboarding routes', () => {
    window.location.hash = '#/app/roadmap';
    expect(currentRoute()).toBe('app/roadmap');
    window.location.hash = '#/onboarding';
    expect(currentRoute()).toBe('onboarding');
  });

  it('ignores query strings in the hash', () => {
    window.location.hash = '#/app/learn?from=agent';
    expect(currentRoute()).toBe('app/learn');
  });

  it('writes canonical hashes for each destination', () => {
    navigate('dashboard');
    expect(window.location.hash).toBe('#/app/dashboard');
    navigate('onboarding');
    expect(window.location.hash).toBe('#/onboarding');
    navigate('landing');
    expect(window.location.hash).toBe('#/');
  });
});
