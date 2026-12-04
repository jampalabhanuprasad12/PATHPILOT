import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Toast } from '@/components/ui';

function Boom(): never {
  throw new Error('boom');
}

describe('resilience primitives', () => {
  it('contains a render failure and offers a reload without leaking details', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const swallow = (event: ErrorEvent) => event.preventDefault();
    window.addEventListener('error', swallow);
    try {
      render(<ErrorBoundary><Boom /></ErrorBoundary>);

      expect(screen.getByRole('heading', { name: /Something interrupted your journey/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Reload PathPilot/i })).toBeInTheDocument();
      expect(screen.queryByText('boom')).not.toBeInTheDocument();
      expect(errorSpy).toHaveBeenCalled();
    } finally {
      window.removeEventListener('error', swallow);
    }
  });

  it('announces and auto-dismisses a toast', async () => {
    vi.useFakeTimers();
    try {
      const onDismiss = vi.fn();
      render(<Toast message="Saved" onDismiss={onDismiss} />);
      expect(screen.getByRole('status')).toHaveTextContent('Saved');
      vi.advanceTimersByTime(4000);
      expect(onDismiss).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('lets a person dismiss a toast immediately', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(<Toast message="Saved" onDismiss={onDismiss} />);
    await user.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(onDismiss).toHaveBeenCalled();
  });
});
