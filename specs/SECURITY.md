# Security and Operational Safety

## 1. Authentication

- Hash passwords with bcrypt using a current, appropriate work factor.
- Use short-lived access tokens and refresh-token rotation/revocation strategy.
- Store tokens in HttpOnly cookies with Secure in HTTPS environments and appropriate SameSite settings.
- Implement CSRF protection for cookie-authenticated state-changing requests.
- Use single-use, expiring email verification and password-reset tokens; store token hashes where practical.
- Rate-limit login, registration, verification resend and password reset endpoints.
- Avoid account enumeration in auth responses.

## 2. Authorization

- Default role is `user`.
- Admin assignment only through a trusted server-side bootstrap/seed/operations process.
- Never trust a client-supplied role.
- Enforce role and ownership in backend middleware/services, not just frontend route guards.
- Scope follower account, order, position, ledger and notification queries to authenticated user.
- Log privileged actions.

## 3. Input and application security

- Validate request bodies, params and query strings with Zod.
- Use Helmet and restrictive CORS allowlists.
- Configure cookie domain, Secure, SameSite and credentials carefully.
- Sanitize/validate user-generated text where rendered.
- Prevent mass assignment; explicitly map allowed fields.
- Do not expose raw database errors or stack traces.
- Keep secrets in environment variables or a secret manager, never in source control.
- Use dependency scanning and keep dependencies updated.

## 4. Trading integrity

- Client never determines authoritative balance, equity, fill price, quantity, risk, order status or P/L.
- Server computes risk, quantity, eligibility and simulated execution.
- Use idempotency keys for all critical commands.
- Use database transactions for ledger, balance, fill, order and position consistency.
- Reconcile unknown outcomes before retrying.
- Stale/missing market data blocks new entries.
- Admin halt and emergency cancellation are server-enforced.
- Record all important trading and admin actions in append-only audit logs.

## 5. Data protection

- Never log passwords, tokens, reset links, secrets or full sensitive session cookies.
- Minimize personal data.
- Protect email addresses and account data from unauthorized access.
- Apply retention and backup policies appropriate to the deployment.
- Avoid storing broker credentials in MVP because no broker is connected.

## 6. Operational safety

- Separate API and worker processes.
- Add health/readiness endpoints.
- Monitor queue lag, failed jobs, market-data freshness and database connectivity.
- Use structured logs with request/correlation IDs.
- Configure bounded retries and dead-letter/manual-review state for repeatedly failing jobs.
- Back up database and test restoration.
- Use environment-specific configuration.
- Global halt must remain effective across restarts; store it durably in database/config state, not only in process memory.

## 7. Product disclosure

The UI and documentation must clearly say:
- Paper trading only.
- Simulated balance and fills.
- No real money is charged for mock checkout.
- No live broker connection or real trade execution.
- Simulated results do not guarantee real-world results.
