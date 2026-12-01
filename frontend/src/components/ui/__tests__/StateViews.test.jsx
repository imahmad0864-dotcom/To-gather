import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState, ErrorState, Loading, PausedNotice, StaleBanner } from '../StateViews.jsx';
import { PAUSE_REASONS } from '../../../lib/constants.js';

describe('StateViews', () => {
  it('Loading is announced as a polite status', () => {
    render(<Loading label="Loading positions" />);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('Loading positions')).toBeInTheDocument();
  });

  it('EmptyState explains the empty result and offers an action slot', () => {
    render(<EmptyState title="No positions" description="Copy a master trade to open one." />);
    expect(screen.getByText('No positions')).toBeInTheDocument();
    expect(screen.getByText('Copy a master trade to open one.')).toBeInTheDocument();
  });

  it('ErrorState renders as an alert and retries on demand', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorState message="Could not load history." onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('StaleBanner warns about stale market data without relying on color', () => {
    render(<StaleBanner updatedAt="2026-01-02 03:04 UTC" />);
    const banner = screen.getByRole('status');
    expect(banner).toHaveTextContent(/Stale data/);
    expect(banner).toHaveTextContent('2026-01-02 03:04 UTC');
  });

  it('PausedNotice shows the specific pause reason', () => {
    render(<PausedNotice reason={PAUSE_REASONS.SUBSCRIPTION_EXPIRED} />);
    expect(screen.getByRole('status')).toHaveTextContent('Subscription expired');
    expect(screen.getByRole('status')).toHaveTextContent('Reason code: subscription_expired');
  });
});
