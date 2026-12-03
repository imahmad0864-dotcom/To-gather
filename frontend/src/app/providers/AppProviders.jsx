import { AuthProvider } from '../../features/auth/index.js';

/**
 * AppProviders — the single mount point for cross-cutting providers.
 *
 * AuthProvider is outermost so route guards and the shell can read the cookie
 * session (FE-101). Later tickets add providers here (e.g. a toast provider).
 */
export function AppProviders({ children }) {
  return <AuthProvider>{children}</AuthProvider>;
}

export default AppProviders;
