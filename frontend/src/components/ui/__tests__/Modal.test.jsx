import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from '../Modal.jsx';

describe('Modal', () => {
  it('renders a labelled, modal dialog and closes on Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Publish master trade">
        <p>Consequences go here.</p>
      </Modal>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Publish master trade' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Consequences go here.')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when the close button is clicked and renders nothing when closed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(<Modal open onClose={onClose} title="Reset simulated account" />);

    await user.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<Modal open={false} onClose={onClose} title="Reset simulated account" />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
