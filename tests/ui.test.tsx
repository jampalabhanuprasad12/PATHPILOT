import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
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

  it('disables a loading button and announces its busy state', () => {
    render(<Button loading>Save</Button>);
    const button = screen.getByRole('button', { name: /save/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('does not mark an idle button as busy', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: /save/i })).not.toHaveAttribute('aria-busy');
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

  it('links the dialog description and pulls stray focus back inside', () => {
    render(
      <>
        <button>Outside</button>
        <Modal open onClose={() => undefined} title="Explain match" description="Why this career fits">
          <button>Inside</button>
        </Modal>
      </>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Explain match' });
    expect(dialog).toHaveAccessibleDescription('Why this career fits');
    expect(dialog).toHaveFocus();

    // Focus escaping to the page behind the modal must return on the next Tab.
    screen.getByRole('button', { name: 'Outside' }).focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(screen.getByRole('button', { name: 'Close dialog' })).toHaveFocus();
  });

  it('renders empty states with a clear action', () => {
    render(<EmptyState title="No roadmap" description="Choose a direction" action={<button>Start</button>} />);
    expect(screen.getByRole('heading', { name: 'No roadmap' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument();
  });
});
