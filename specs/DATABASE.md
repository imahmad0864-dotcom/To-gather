# Database Design

## 1. General principles

Use MongoDB with Mongoose. Use a replica set for multi-document transactions. Keep financial data auditable and avoid embedding unbounded histories in user documents.

Use UTC timestamps. Store money as integer minor units (e.g. cents) or a carefully selected Decimal128 strategy; do not use binary floating point for persisted monetary balances. Store quantities and prices with a defined decimal precision strategy. Document currency per account and transaction.

## 2. Collections

### User
- `name`
- `email` (normalized, unique)
- `passwordHash`
- `role` (`user` or `admin`; server-controlled)
- `status` (e.g. pending verification, active, suspended)
- `emailVerifiedAt`
- `createdAt`, `updatedAt`

### SimulationAccount
- `userId` (unique ref to User)
- `currency` (`USD`)
- `startingBalance`
- `cashBalance`
- `equity`
- `availableBuyingPower`
- `realizedPnL`
- `unrealizedPnL`
- `status`
- `createdAt`, `updatedAt`
- reset metadata should be represented by audit/reset records, not erased history.

### Plan
- `name`, `description`
- `price`, `currency`
- `billingDuration` and unit
- `features`
- optional limits
- `status` (`active` / `inactive` / archived)
- timestamps

### Subscription
- `userId`, `planId`
- immutable purchase snapshot: `planNameSnapshot`, `priceSnapshot`, `currencySnapshot`, `durationSnapshot`, feature/limit snapshot if relevant
- `startsAt`, `expiresAt`
- `status` (`active`, `cancelled`, `expired`)
- `cancelledAt`
- mock payment/transaction reference
- timestamps

### MasterTrade
- master user reference
- instrument symbol, instrument metadata
- side/direction
- order type
- requested entry/limit price
- stop-loss and take-profit
- lifecycle status
- current version/sequence
- published/closed timestamps
- timestamps

### CopyTrade
One follower-specific relationship/attempt for a master trade:
- `masterTradeId`
- `followerUserId`
- `simulationAccountId`
- state/status
- follower risk percentage and risk amount snapshots
- expected entry and resulting average fill price
- follower-specific quantity
- SL/TP
- error code/message
- pause/rejection reason
- timestamps

### Order
- account reference
- optional masterTradeId and copyTradeId
- instrument, side, order type
- requested price, requested quantity
- filled quantity, remaining quantity
- average fill price
- status and rejection reason
- idempotency key
- timestamps

### Fill
Recommended separate collection for partial-fill traceability:
- `orderId`
- quantity, price, timestamp
- execution reference
- fee/slippage metadata if simulated
- unique idempotency reference

### Position
- account reference
- optional masterTradeId and copyTradeId
- instrument, direction
- quantity, average entry price
- current price and price timestamp (or calculate from price cache)
- stop-loss, take-profit
- realized/unrealized P/L
- status
- timestamps

### LedgerTransaction
Immutable cash ledger:
- `accountId`
- type (deposit/reset allocation, buy debit, sell credit, fee, adjustment, etc.)
- amount and currency
- reference type/id (order, fill, reset, mock payment, admin adjustment)
- idempotency key
- createdAt
Never edit or delete posted ledger entries; use compensating entries for corrections.

### Notification
- `userId`
- type, title, message
- related entity type/id
- read status and `readAt`
- email delivery metadata/status
- createdAt

### MarketPrice
Do not persist every tick in MongoDB. Store/cache latest price per instrument with:
- symbol
- price
- provider
- observedAt
- receivedAt
- market/session metadata if available

### TradingEvent / JobOutbox
Durable event record:
- unique `eventId`
- event type
- aggregate ID (master trade, order, account)
- sequence/version
- payload
- processing status
- attempts, next retry time
- last error
- timestamps

Agenda jobs should process durable events. Design event creation and business-state update so a committed business event cannot be lost between DB write and job enqueue; use an outbox/polling pattern or equivalent durable enqueue guarantee.

### AuditLog
Append-only:
- actor user/system ID
- action
- target type/id
- reason
- before/after metadata where safe
- request/correlation ID
- timestamp

### AccountReset
- accountId, actorId
- previous and new balance snapshots
- reset reason
- reset timestamp
- related cleanup references

### MockPayment
- userId, subscriptionId
- amount, currency
- simulated status
- provider label such as `mock`
- createdAt

## 3. Relationships

- User 1—1 SimulationAccount (unique userId).
- User 1—many Subscription.
- Plan 1—many Subscription.
- MasterTrade 1—many CopyTrade.
- User 1—many CopyTrade.
- CopyTrade 1—many Order and optionally many Position over lifecycle.
- Order 1—many Fill.
- SimulationAccount 1—many Orders, Positions and LedgerTransactions.
- User 1—many Notifications and AuditLog actor entries.

## 4. Critical indexes and constraints

- `User.email`: unique.
- `SimulationAccount.userId`: unique.
- `CopyTrade(masterTradeId, followerUserId)`: unique for the initial follower copy relationship.
- `Order.idempotencyKey`: unique where present.
- `TradingEvent.eventId`: unique.
- `Fill` execution idempotency reference: unique.
- Common indexes on user/account IDs, statuses, createdAt, symbol and masterTradeId.

Do not rely only on a unique CopyTrade pair for all lifecycle operations. Use a distinct idempotency key per operation/event so publish, modify, partial close and close actions are independently deduplicated.

## 5. Financial consistency

- Write ledger entries and cached account balance changes atomically in MongoDB transactions.
- Persist fills and update orders/positions/account snapshots consistently.
- Use idempotency keys to make retried operations safe.
- Reconciliation jobs should compare ledger-derived cash and position-derived equity with cached snapshots.
- Never overwrite historical executions to make a dashboard look correct.
- Use compensating ledger entries for corrections.

## 6. Ownership and access

Every follower-owned query must be scoped by authenticated user/account ID from the server session, not a client-supplied owner ID alone. Admin access must be checked server-side. Never trust user-provided role, balance, fill price, P/L or execution status.
