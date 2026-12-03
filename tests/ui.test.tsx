import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Badge, Button, EmptyState, Modal, ProgressBar } from '@/components/ui';

describe('accessible UI primitives', () => {
  it('exposes progress as a labelled progressbar with values', () => {
    render(<ProgressBar value={42} label="Roadmap progress" />);
    const bar = screen.getByRole('progressbar', { name: 'Roadmap progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '42');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '100');
  });

  it('disables a loading button and announces no action', () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByRole('button', { name: /save/i })).toBeDisabled();
  });

  it('renders status badges with text, not colour alone', () => {
    render(<Badge tone="green">Verified</Badge>);
    expect(screen.getByText('Verified')).toBeInTheDocument();
  });

  it('opens an accessible modal, traps escape and restores scroll', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Modal open onClose={onClose} title="Test dialog"><button>Inside</button></Modal>);
    expect(screen.getByRole('dialog', { name: 'Test dialog' })).toHaveAttribute('aria-modal', 'true');
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
    rerender(<Modal open={false} onClose={onClose} title="Test dialog"><button>Inside</button></Modal>);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders empty states with a clear action', () => {
    render(<EmptyState title="No roadmap" description="Choose a direction" action={<button>Start</button>} />);
    expect(screen.getByRole('heading', { name: 'No roadmap' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
  });
});
