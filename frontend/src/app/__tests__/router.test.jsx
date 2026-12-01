import { render, screen } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ADMIN_PATHS, APP_PATHS, AUTH_PATHS, routes } from '../router.jsx';
import { DISCLAIMER_TEXT } from '../../lib/constants.js';

function renderAt(path) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
}

const ALL_ROUTE_PATHS = [...AUTH_PATHS, ...APP_PATHS, ...ADMIN_PATHS];

describe('router', () => {
  it.each(ALL_ROUTE_PATHS)('renders the disclaimer and a scaffold placeholder on %s', (path) => {
    renderAt(path);
    expect(screen.getByRole('note', { name: 'Paper trading disclosure' })).toHaveTextContent(
      DISCLAIMER_TEXT,
    );
    expect(screen.getByText(/Scaffold — implemented in (FE|BE)-\d+/)).toBeInTheDocument();
  });

  it('redirects the root path to the dashboard', () => {
    const router = renderAt('/');
    expect(router.state.location.pathname).toBe('/dashboard');
    expect(screen.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
  });

  it('renders the not-found page (with the disclaimer) for unknown paths', () => {
    renderAt('/definitely-not-a-route');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('note', { name: 'Paper trading disclosure' })).toHaveTextContent(
      DISCLAIMER_TEXT,
    );
  });
});
