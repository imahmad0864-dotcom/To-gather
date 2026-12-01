import { Navigate, createBrowserRouter } from 'react-router-dom';
import { ROUTE_TICKETS, ROUTE_TITLES } from '../lib/constants.js';
import { AuthLayout } from './layouts/AuthLayout.jsx';
import { NotFoundPage, PlaceholderPage } from './pages/PlaceholderPage.jsx';
import { AppShell } from './shell/AppShell.jsx';

/** Unauthenticated routes — owned by FE-101. */
export const AUTH_PATHS = [
  '/login',
  '/register',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
];

/** Follower routes inside the app shell. */
export const APP_PATHS = [
  '/dashboard',
  '/positions',
  '/history',
  '/copy',
  '/plans',
  '/notifications',
  '/settings',
];

/** Admin routes inside the app shell (same chrome, grouped navigation). */
export const ADMIN_PATHS = [
  '/admin',
  '/admin/master-trades',
  '/admin/users',
  '/admin/plans',
  '/admin/monitoring',
  '/admin/audit',
];

function placeholderRoutes(paths) {
  return paths.map((path) => ({
    path,
    element: <PlaceholderPage title={ROUTE_TITLES[path]} ticket={ROUTE_TICKETS[path]} />,
  }));
}

export const routes = [
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  { element: <AuthLayout />, children: placeholderRoutes(AUTH_PATHS) },
  {
    element: <AppShell />,
    children: [...placeholderRoutes(APP_PATHS), ...placeholderRoutes(ADMIN_PATHS)],
  },
  { path: '*', element: <NotFoundPage /> },
];

export const router = createBrowserRouter(routes);

export default router;
