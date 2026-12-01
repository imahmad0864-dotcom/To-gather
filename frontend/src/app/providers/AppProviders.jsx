/**
 * AppProviders — the single mount point for cross-cutting providers.
 *
 * FE-001 intentionally provides no state, no session and no fake user data. Later
 * tickets add providers here (order matters: auth outermost so guards and the shell can
 * read it):
 *   - AuthProvider  (FE-101) — cookie session state, 401 handling via setUnauthorizedHandler
 *   - ToastProvider (FE-* notifications)
 */
export function AppProviders({ children }) {
  return <>{children}</>;
}

export default AppProviders;
