import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Tabs } from '../Tabs.jsx';

const TABS = [
  { id: 'closed', label: 'Closed', content: <p>Closed positions</p> },
  { id: 'orders', label: 'Orders', content: <p>Order rows</p> },
  { id: 'fills', label: 'Fills', content: <p>Fill rows</p> },
];

describe('Tabs', () => {
  it('exposes a tablist with a single selected tab and roving tabindex', () => {
    render(<Tabs tabs={TABS} label="Trade history sections" />);

    expect(screen.getByRole('tablist', { name: 'Trade history sections' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Closed' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Closed' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('tab', { name: 'Orders' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Closed positions');
  });

  it('moves between tabs with arrow keys', async () => {
    const user = userEvent.setup();
    render(<Tabs tabs={TABS} label="Trade history sections" />);

    screen.getByRole('tab', { name: 'Closed' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Orders' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Order rows');

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Closed' })).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Fills' })).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Closed' })).toHaveAttribute('aria-selected', 'true');
  });
});
