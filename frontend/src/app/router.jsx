import { Navigate, createBrowserRouter } from 'react-router-dom';
import { ROUTE_TICKETS, ROUTE_TITLES } from '../lib/constants.js';
import { AdminRoute, ProtectedRoute } from '../features/auth/index.js';
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage.jsx';
import { LoginPage } from '../features/auth/pages/LoginPage.jsx';
import { RegisterPage } from '../features/auth/pages/RegisterPage.jsx';
import { ResetPasswordPage } from '../features/auth/pages/ResetPasswordPage.jsx';
import { VerifyEmailPage } from '../features/auth/pages/VerifyEmailPage.jsx';
import { AuthLayout } from './layouts/AuthLayout.jsx';
import { NotFoundPage, PlaceholderPage } from './pages/PlaceholderPage.jsx';
import { AppShell } from './shell/AppShell.jsx';

/** Unauthenticated routes (FE-101). */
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
  {
    element: <AuthLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/verify-email', element: <VerifyEmailPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password', element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          ...placeholderRoutes(APP_PATHS),
          { element: <AdminRoute />, children: placeholderRoutes(ADMIN_PATHS) },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];

export const router = createBrowserRouter(routes);

export default router;
