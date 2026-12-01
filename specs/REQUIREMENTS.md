# Functional Requirements and Acceptance Criteria

## 1. Authentication and onboarding

- Register using name, email and password.
- Verify email before activating the account.
- Login/logout and secure session lifecycle using access/refresh token strategy in HttpOnly cookies.
- Forgot-password and reset-password flow using expiring, single-use email tokens.
- Passwords stored only as bcrypt hashes.
- Enforce account status and role on protected operations.
- After email verification, create exactly one active simulation account with $10,000 USD.
- Do not accept `role` or admin status from public registration or profile-update payloads.

**Acceptance:** unverified users cannot activate copy trading; repeat verification callbacks must not create duplicate accounts.

## 2. Simulation account

- One account per user in MVP.
- Starting balance: $10,000 USD.
- Track cash balance, equity, available buying power, realized P/L, unrealized P/L and account status.
- Allow user-requested reset after explicit confirmation.
- Reset closes/clears open simulated positions and pending simulated orders, resets performance and balance, and preserves an immutable reset audit record.
- Never silently reset an account.

**Acceptance:** all displayed balances reconcile with ledger and position records.

## 3. Plans and subscriptions

- Admin can create, edit, activate/deactivate and archive plans.
- Plan fields: name, description, price, currency, billing duration, features, optional limits, active status.
- Mock checkout only. Clearly disclose that no money is charged.
- Preserve purchase price/currency/duration snapshots in each subscription.
- Cancellation stops future renewal but access continues until current period ends.
- Expiration blocks new copy entries and automatically pauses new copying.
- Existing positions remain open and continue receiving safe master lifecycle updates.
- User retains access to login, history, positions, transactions and subscription details after expiry.
- Upgrade/downgrade: cancel current plan and purchase another eligible plan. No proration or refunds in MVP.
- Preserve historical subscriptions.

**Acceptance:** changing a plan's current price must not alter prior subscription purchase snapshots.

## 4. Copy-trading activation and settings

Activation requires:
- Active subscription.
- Available, active simulation account.
- Valid risk and exposure settings.
- No applicable global trading halt or safety block.
- Explicit user confirmation and opt-in.

Follower settings:
- Copy ON/OFF.
- Risk per trade from **0.1% to 2%**, default **1%**.
- Maximum total open risk.
- Maximum number of open copied positions.

Pause behavior:
- Manual pause blocks new entries only.
- Existing copied positions continue receiving master SL/TP changes and close events.
- Safety-related automatic pause requires explicit user resume after the cause is resolved.
- Show a specific pause reason.

## 5. Master trade management

Admin/master can create, validate, publish, modify and close master trades.
- Instruments: stocks and ETFs only.
- Order types: market and limit.
- A valid stop-loss is required before publishing a copyable trade.
- Stop-loss and take-profit are protective parameters, not independent entry order types.
- Publishing only copies to followers eligible at publication time.
- Positions already open before a follower activates are not copied retroactively.
- Master can modify SL/TP, partially close and fully close a trade.
- Master can cancel an unfilled pending limit trade.
- Wrongly published trade can be emergency-cancelled; cancel pending follower entries, but do not automatically close already-open positions.

## 6. Copy execution

- Create one follower-specific copy record for each eligible follower and master trade.
- Each follower executes independently at its own simulated fill price.
- Copy same instrument, direction, and master protective SL/TP levels.
- Calculate follower quantity using follower equity, configured risk and expected entry.
- Market orders use latest valid market price as expected entry; limit orders use limit price.
- Validate actual fill risk and exposure; reject if configured limits would be exceeded.
- Never silently increase risk, borrow funds, use leverage or silently reduce quantity.
- Limit orders remain pending until their own fill condition is met.
- Master cancellation cancels corresponding pending follower orders; master limit-price modification updates follower pending orders.
- Followers' pending orders are not force-filled merely because the master order fills.
- Support partial fills and record each fill.
- Multiple copied trades in the same instrument are independently traceable; aggregate total exposure and risk.
- If a follower has no corresponding open position when a master close event arrives, record and report a mismatch; do not create an unrelated order.

## 7. Market data

- Provider abstraction with provider name and timestamp.
- No hardcoded prices in production behavior.
- Stale or missing prices block new entries.
- Price timestamps and stale thresholds must be visible/validated.
- Do not store every incoming tick in MongoDB; cache latest prices.
- Persist actual execution prices on order/fill records.
- Historical candles may be stored if needed for charts, clearly identifying source and timeframe.

## 8. Errors and notifications

- Track each follower result independently.
- Notify follower and admin of execution failures with specific reason.
- Failure notice includes warning that copying late may not be advisable where relevant.
- In-app notification is persisted even if email delivery fails.
- Notifications include trade success/failure, auto-pause, subscription lifecycle, master trade modification/closure and important account/security events.
- Email delivery status tracked separately.

## 9. Dashboards

Follower dashboard must show actual data:
- Simulated balance, equity, total P/L, ROI, win rate.
- Open positions, closed history and copied activity.
- Failed attempts, copy status and pause reason.
- Risk settings, subscription and account status.
- Equity curve and P/L chart.

Admin dashboard:
- User management.
- Master trade management.
- Copy execution results/failures.
- Plans and subscriptions.
- Market-data and system status.
- Platform statistics.
- Trading halt controls.
- Audit logs.

## 10. Reliability and safety

- Durable event/job queue using MongoDB-backed Agenda.
- On restart, recover unfinished jobs safely.
- Unique event IDs and idempotent handlers.
- Reconcile unknown execution outcomes before retrying.
- Retry temporary failures with bounded backoff.
- Do not retry permanent failures automatically.
- Market-data outage blocks new entries.
- Follower account validation failure automatically pauses new entries.
- Global trading halt stops new entries and cancels pending copied entry orders; preserve existing positions and continue safe protective/closing operations.
- Explicit admin action required to resume global halt.
- All consequential admin actions are audited.

## 11. API conventions

- Version APIs under `/api/v1`.
- REST for commands and queries; Socket.IO for push updates.
- Centralized validation and error format.
- Pagination, filtering and sorting for list endpoints.
- OpenAPI/Swagger documentation.
- Idempotency keys for critical commands.
