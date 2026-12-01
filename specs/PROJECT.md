# Project Definition

## 1. Product overview

**Name:** To Gather  
**Product type:** Web-based copy-trading simulator  
**Primary purpose:** Demonstrate a realistic, safety-conscious copy-trading workflow using simulated money.

A trusted master trader creates and manages stock/ETF trades. Followers subscribe to a plan, configure risk limits, explicitly enable copying, and receive independent simulated executions. Followers can inspect their own orders, positions, performance, failures and subscription status.

## 2. MVP scope

### Included
- User registration, email verification, login/logout and password recovery.
- One simulated USD account per verified user, initially funded with **$10,000**.
- One master trader/admin, assigned through a trusted server-side process.
- Dynamic admin-managed subscription plans and simulated checkout.
- Explicit follower opt-in and configurable risk settings.
- Master trade creation, publishing, modification and closure.
- Copying of stock and ETF market and limit orders.
- Independent follower execution, risk sizing, partial fills and failure reporting.
- Positions, orders, cash ledger, performance analytics and history.
- In-app notifications and email notifications.
- Admin monitoring, global trading halt and audit logs.
- Durable background processing, recovery and idempotency.
- Responsive dark trading-dashboard UI.

### Excluded from MVP
- Real-money execution.
- IBKR or any live broker connection.
- Crypto, forex, options, futures, short selling and margin/borrowing.
- Real payment processing, refunds, proration and complex renewals.
- Multiple accounts per user.
- Public master-trader marketplace or multiple master traders.
- Advanced order types such as stop-entry, trailing-stop and bracket-order workflows.
- Microservices, Kafka and other unnecessary distributed infrastructure.

## 3. Users and roles

### Follower (`user`)
Can manage their own profile, simulation account, subscription, copy settings, notifications, orders, positions and history.

### Master trader / administrator (`admin`)
The single trusted operator who also acts as the master trader. Can publish and manage master trades, manage users and plans, inspect copy execution, view system health, trigger safety controls and review audit logs.

There is no public admin registration. Role assignment is server-side only.

## 4. Core user journey

1. Register with name, email and password.
2. Verify email.
3. Log in.
4. Backend creates one $10,000 USD paper account.
5. User reviews plans and completes simulated checkout.
6. User configures risk percentage and exposure limits.
7. User reviews an activation confirmation describing the account, plan, settings and copy behavior.
8. User explicitly enables copying.
9. When the master publishes a new eligible trade, the platform evaluates the follower and creates an independent simulated order.
10. Follower monitors execution, positions, P/L and notifications.

Existing master positions are **not copied retroactively** when a follower activates.

## 5. Approved technology

| Layer | Choice |
|---|---|
| Frontend | React, Vite, JavaScript |
| Routing / API | React Router, Axios |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Icons | Lucide |
| Backend | Node.js, Express.js |
| Architecture | Modular monolith |
| Database | MongoDB, Mongoose |
| Background jobs | Agenda with MongoDB |
| Real-time | Socket.IO |
| Validation | Zod |
| Password hashing | bcrypt |
| Security middleware | Helmet, express-rate-limit, cookie-parser |
| Tests | Vitest, Supertest, React Testing Library, Playwright |
| Deployment | Docker-ready; API and worker processes |

Use a MongoDB replica set for multi-document transactions.

## 6. Architecture principles

- Modular monolith, not microservices.
- Separate API process and background worker process from one codebase.
- Keep business logic in services, not route handlers.
- Use a broker/execution adapter interface; MVP implementation is the internal simulator.
- REST is the source of truth; Socket.IO only pushes updates.
- Durable event records and idempotent job handlers.
- Ledger entries are immutable; account balances are cached snapshots.
- Validate all trading rules on the server.
- Fail closed when prices, account state or risk checks are unavailable.
- Never claim simulated prices or executions are live broker data.

## 7. High-level components

- Auth and user management
- Simulation account and ledger
- Plans, mock payments and subscriptions
- Master trade management
- Market-data provider abstraction
- Paper execution engine
- Copy-trading orchestrator
- Risk and exposure engine
- Orders and positions
- Durable event/job processing
- Notifications and email delivery
- Admin operations and audit logging
- Analytics and dashboard aggregation
