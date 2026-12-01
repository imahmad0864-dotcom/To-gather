import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from '../ConfirmDialog.jsx';

describe('ConfirmDialog', () => {
  it('requires the typed confirmation phrase before enabling the confirm action', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onClose={() => {}}
        onConfirm={onConfirm}
        title="Reset simulated account"
        typedConfirmation="RESET"
        confirmLabel="Reset account"
      />,
    );

    const confirmButton = screen.getByRole('button', { name: 'Reset account' });
    expect(confirmButton).toBeDisabled();

    const typedInput = screen.getByLabelText('Type RESET to confirm');
    expect(typedInput).toHaveFocus();

    await user.type(typedInput, 'RESET');
    expect(confirmButton).toBeEnabled();

    await user.click(confirmButton);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('resets the typed phrase when dismissed', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <ConfirmDialog
        open
        onClose={onClose}
        onConfirm={() => {}}
        title="Reset simulated account"
        typedConfirmation="RESET"
        confirmLabel="Reset account"
      />,
    );

    await user.type(screen.getByLabelText('Type RESET to confirm'), 'RESET');
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
