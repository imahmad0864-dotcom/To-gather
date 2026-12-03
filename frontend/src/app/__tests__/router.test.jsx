import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ADMIN_PATHS, APP_PATHS, routes } from '../router.jsx';
import { AuthContext } from '../../features/auth/AuthContext.js';
import { DISCLAIMER_TEXT } from '../../lib/constants.js';

function authValue(overrides = {}) {
  return {
    user: null,
    status: 'ready',
    isAuthenticated: false,
    login: vi.fn(),
    logout: vi.fn().mockResolvedValue(undefined),
    refreshUser: vi.fn(),
    ...overrides,
  };
}

const followerAuth = authValue({
  user: { id: 'u1', name: 'Ada', email: 'ada@example.com', role: 'user' },
  isAuthenticated: true,
});

const adminAuth = authValue({
  user: { id: 'u2', name: 'Grace', email: 'grace@example.com', role: 'admin' },
  isAuthenticated: true,
});

function renderAt(path, auth = authValue()) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <AuthContext.Provider value={auth}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
  return router;
}

const AUTH_HEADINGS = {
  '/login': 'Sign in',
  '/register': 'Create account',
  '/verify-email': 'Verify your email',
  '/forgot-password': 'Forgot password',
  '/reset-password': 'Reset link required',
};

describe('router', () => {
  it.each(Object.entries(AUTH_HEADINGS))(
    'renders the %s auth page with the disclaimer for anonymous visitors',
    (path, heading) => {
      renderAt(path);
      expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
      expect(screen.getByRole('note', { name: 'Paper trading disclosure' })).toHaveTextContent(
        DISCLAIMER_TEXT,
      );
      expect(screen.queryByText(/Scaffold — implemented in/)).not.toBeInTheDocument();
    },
  );

  it('redirects an anonymous visitor from an app route to /login', () => {
    const router = renderAt('/dashboard');
    expect(router.state.location.pathname).toBe('/login');
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument();
  });

  it('redirects an anonymous visitor from an admin route to /login', () => {
    const router = renderAt('/admin/users');
    expect(router.state.location.pathname).toBe('/login');
  });

  it.each(APP_PATHS)(
    'renders the signed-in follower shell and scaffold placeholder on %s',
    (path) => {
      renderAt(path, followerAuth);
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
      expect(screen.getByText(/Scaffold — implemented in (FE|BE)-\d+/)).toBeInTheDocument();
      expect(screen.getByRole('note', { name: 'Paper trading disclosure' })).toHaveTextContent(
        DISCLAIMER_TEXT,
      );
    },
  );

  it.each(ADMIN_PATHS)('renders the scaffold placeholder on %s for an admin', (path) => {
    renderAt(path, adminAuth);
    expect(screen.getByText(/Scaffold — implemented in (FE|BE)-\d+/)).toBeInTheDocument();
  });

  it('sends a non-admin follower away from admin routes to the dashboard', () => {
    const router = renderAt('/admin/audit', followerAuth);
    expect(router.state.location.pathname).toBe('/dashboard');
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
  });

  it('redirects the root path to the dashboard for a signed-in user', () => {
    const router = renderAt('/', followerAuth);
    expect(router.state.location.pathname).toBe('/dashboard');
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
  });

  it('redirects the root path to /login for an anonymous visitor', () => {
    const router = renderAt('/');
    expect(router.state.location.pathname).toBe('/login');
  });

  it('renders the not-found page (with the disclaimer) for unknown paths', () => {
    renderAt('/definitely-not-a-route');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('note', { name: 'Paper trading disclosure' })).toHaveTextContent(
      DISCLAIMER_TEXT,
    );
  });
});
