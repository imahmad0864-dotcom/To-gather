import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from '../AppShell.jsx';
import { AuthContext } from '../../../features/auth/AuthContext.js';
import { DISCLAIMER_TEXT } from '../../../lib/constants.js';

const authValue = {
  user: { id: 'u1', name: 'Ada Lovelace', email: 'ada@example.com', role: 'user' },
  status: 'ready',
  isAuthenticated: true,
  login: vi.fn(),
  logout: vi.fn().mockResolvedValue(undefined),
  refreshUser: vi.fn(),
};

function renderShell(initialPath = '/dashboard') {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<p>Dashboard body</p>} />
            <Route path="/positions" element={<p>Positions body</p>} />
          </Route>
          <Route path="/login" element={<p>Login body</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('AppShell', () => {
  it('renders the page title, grouped navigation and the disclaimer on every route', () => {
    renderShell('/positions');

    expect(screen.getByRole('heading', { level: 1, name: 'Open positions' })).toBeInTheDocument();
    expect(screen.getByText('Positions body')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('href', '/dashboard');
    expect(screen.getByRole('link', { name: 'Copy trading' })).toHaveAttribute('href', '/copy');
    expect(screen.getByRole('link', { name: 'Master trades' })).toHaveAttribute(
      'href',
      '/admin/master-trades',
    );
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();

    expect(screen.getByRole('note', { name: 'Paper trading disclosure' })).toHaveTextContent(
      DISCLAIMER_TEXT,
    );
  });

  it('marks the active route with aria-current', () => {
    renderShell('/positions');
    expect(screen.getByRole('link', { name: 'Positions' })).toHaveAttribute('aria-current', 'page');
  });

  it('toggles the mobile navigation drawer via aria-expanded', async () => {
    const user = userEvent.setup();
    renderShell('/dashboard');

    const toggle = screen.getByRole('button', { name: 'Open navigation' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();

    await user.click(toggle);

    const openToggle = screen.getByRole('button', { name: 'Close navigation' });
    expect(openToggle).toHaveAttribute('aria-expanded', 'true');
    expect(openToggle).toHaveAttribute('aria-controls', 'app-sidebar-drawer');

    const drawer = screen.getByRole('dialog', { name: 'Navigation' });
    expect(within(drawer).getByRole('link', { name: 'History' })).toHaveAttribute(
      'href',
      '/history',
    );

    await user.click(openToggle);
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();
  });

  it('closes the drawer with Escape', async () => {
    const user = userEvent.setup();
    renderShell('/dashboard');

    await user.click(screen.getByRole('button', { name: 'Open navigation' }));
    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument();
  });

  it('exposes an account menu with the signed-in user and an active sign-out', async () => {
    const user = userEvent.setup();
    renderShell('/dashboard');

    const accountMenu = screen.getByRole('button', { name: 'Account menu' });
    expect(accountMenu).toHaveAttribute('aria-expanded', 'false');

    await user.click(accountMenu);

    expect(accountMenu).toHaveAttribute('aria-expanded', 'true');

    const menuRegion = accountMenu.parentElement;
    expect(within(menuRegion).getByText('Ada Lovelace')).toBeInTheDocument();
    expect(within(menuRegion).getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings',
    );

    await user.click(within(menuRegion).getByRole('button', { name: 'Sign out' }));
    expect(authValue.logout).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('Login body')).toBeInTheDocument();
  });
});
