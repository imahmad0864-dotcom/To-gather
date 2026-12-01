# Implementation Plan

Build in vertical slices. Do not begin with a large dashboard before the trading domain and consistency rules are tested.

## Phase 0 — Repository and engineering foundation

- Create frontend and backend workspaces.
- Configure linting/formatting, environment loading and scripts.
- Configure MongoDB replica-set development environment.
- Add structured logging, request IDs and centralized error handling.
- Add Docker Compose for local MongoDB and application processes.
- Add CI test command.

**Exit gate:** app starts locally; database transactions work; secrets are not committed.

## Phase 1 — Auth and user lifecycle

- User model and role-safe registration.
- Email verification and resend.
- Login/logout/refresh.
- Password reset.
- Auth middleware and ownership helpers.
- Admin bootstrap through a secure seed/operations command.
- Create one simulation account after successful email verification.

**Tests:** duplicate email, unverified login/activation policy, token expiry/rotation, user cannot assign admin role, one account per user.

## Phase 2 — Simulation account and ledger

- Account summary and ledger models.
- Money/quantity precision helpers.
- Transactional ledger posting and cached balance updates.
- Account reset workflow with audit record.
- Reconciliation service.

**Tests:** idempotent ledger posting, concurrent updates, reset history, balance reconciliation.

## Phase 3 — Plans and mock subscriptions

- Admin plan CRUD and activation.
- Mock checkout and payment record.
- Subscription snapshots and history.
- Cancel, expire, repurchase.
- Scheduled expiry job.

**Tests:** expiry blocks new entries; existing positions are retained; plan price edits do not rewrite old subscriptions; duplicate checkout does not create duplicate subscriptions.

## Phase 4 — Market data and paper execution engine

- Market-data provider interface.
- Development/sandbox price source with timestamps and explicit labels.
- Stale-price protection.
- Instrument metadata and precision.
- Market and limit order simulator.
- Slippage configuration.
- Partial-fill model.
- Fill persistence.

**Tests:** stale prices, limit trigger rules, slippage rejection, partial fills, precision rounding.

## Phase 5 — Positions, P/L and risk engine

- Position creation/update/close.
- SL/TP validation and lifecycle.
- Equity, buying power and P/L calculations.
- Risk sizing and portfolio-wide open-risk checks.
- Max positions enforcement.

**Tests:** long-side and short-side formula validation for supported directions (MVP may restrict to long-only); zero-distance SL; quantity rounds to zero; insufficient buying power; total exposure limit; partial close rounding.

## Phase 6 — Master trade and copy-trading orchestration

- Master trade CRUD and publish workflow.
- Durable event/outbox model.
- Agenda worker and idempotent event handlers.
- Follower eligibility evaluation.
- CopyTrade records and follower order creation.
- Master modifications, partial close, close, cancel.
- Retry and reconciliation logic.
- Follower pause and global halt behavior.

**Tests:** no retroactive copying; duplicate event; worker restart; unknown execution outcome; follower-specific fill; pending limit behavior; emergency cancel; global halt; missing follower position mismatch.

## Phase 7 — Notifications and real-time events

- Persist in-app notifications.
- Email adapter and delivery status.
- Socket.IO authenticated rooms.
- Emit events only after committed state changes.

**Tests:** email failure does not erase in-app notice; unauthorized room join rejected; reconnect/refetch consistency.

## Phase 8 — Frontend workflows

- Auth and onboarding.
- Plans and simulated checkout.
- Activation confirmation and risk settings.
- Follower dashboard, positions, history, copy activity, notifications and settings.
- Admin pages and monitoring.
- Responsive and accessible states.

**Tests:** component tests and Playwright end-to-end journeys.

## Phase 9 — Hardening and release

- OpenAPI documentation.
- Security review and dependency audit.
- Load/concurrency tests for event processing.
- Backup/restore test.
- Observability and health checks.
- Docker deployment documentation.
- End-to-end acceptance test on clean environment.

## Critical end-to-end scenarios

1. Verified follower subscribes, configures risk and activates copying.
2. Master publishes a market trade; eligible follower receives an independently priced simulated execution.
3. Master publishes a limit trade; follower order remains pending until its own trigger condition.
4. Master modifies SL/TP; follower positions update exactly once.
5. Master partially closes; follower position reduces proportionally.
6. Master closes; follower positions close and ledger/P&L reconcile.
7. Backend restarts after event creation; processing resumes without duplicate orders.
8. Price feed becomes stale; new entries stop and users are notified.
9. Subscription expires; new entries stop while existing positions continue lifecycle processing.
10. Admin activates global halt; new entries stop, pending copied entry orders cancel, existing positions remain.
