# To Gather — Implementation Plan & Ticket Board

> **Before doing anything, read [`state.md`](./state.md).** It is the live ledger: current ticket status, decisions awaiting approval, and the session log. This file is the static plan; `state.md` is the mutable truth about progress.
> The approved product specs are in [`specs/`](./specs/) (verbatim copies of the source pack). Specs are the source of truth. **Never edit files in `specs/`.**

---

## 0. How to use this file

1. Read `state.md` → pick a ticket whose blockers are `DONE` and whose decisions are `APPROVED` → claim it in `state.md`.
2. Read every document listed under **Read first** for that ticket.
3. Read the existing code in the module you are touching (public interface + tests) before writing.
4. Implement only the ticket scope. If the specs are ambiguous about a consequential rule, **stop that decision**, add an entry to §6 and `state.md`, propose a default, and ask the human. Do not invent trading, risk, execution, billing or security behavior.
5. Verify with the ticket's commands, update `state.md` (status, notes, session log), and commit as `TG-<ID>: <summary>`.

---

## 1. Scope guardrails (non-negotiable)

- Paper trading only. No real money, no broker/IBKR connectivity, no live orders. One `$10,000` simulated USD account per user.
- Stocks and ETFs only. Long-only in MVP (no short selling, margin, leverage, borrowing). Market and limit entry orders only.
- Mock checkout only; no payment processor. No crypto.
- Modular monolith (Node/Express + MongoDB), separate API and worker processes, Agenda for durable jobs, Socket.IO push only (REST is canonical).
- One admin/master trader, assigned server-side only.
- Frontend and backend work is **never** combined in a single ticket. Backend tickets deliver the full server-side slice (model → service → routes/worker → tests); frontend tickets deliver the full UI slice against a finished API.
- Every ticket is a vertical slice of one side: one capability completed across all its layers within one module, with tests. No "all models first" or "all routes first" tickets.

---

## 2. Architecture — few, deep modules with small interfaces

### 2.1 Process split

- `backend/src/api` — Express API process (`server.js` → `app.js` factory for tests → `routes.js` mounts module routers).
- `backend/src/worker` — separate Agenda worker process. No HTTP.
- `backend/src/platform` — shared kernel: config, db, logger, errors, http helpers, idempotency, time. **No business rules.**
- `backend/src/modules/<name>` — business modules.

### 2.2 Module map (each module is deep; only `index.js` is public)

| Module | Owns | Public interface (small) | Key specs |
|---|---|---|---|
| `auth` | User, credentials, sessions, verification/reset tokens, role checks | `authService.*`, `requireAuth`, `requireAdmin` | REQUIREMENTS §1, SECURITY §1–2 |
| `accounts` | SimulationAccount, LedgerTransaction, money/units helpers, cached balances, reconciliation | `accounts.createForUser`, `accounts.getSummary`, `accounts.postLedger`, `accounts.resetBalances` | DATABASE §1,2,5; REQUIREMENTS §2 |
| `audit` | Append-only AuditLog | `audit.record(event)`, `audit.query(filter)` | DATABASE AuditLog; SECURITY §2,6 |
| `billing` | Plan, Subscription, MockPayment, expiry job | `billing.*` (plans CRUD, checkout, cancel, repurchase, isActiveFor) | REQUIREMENTS §3; DATABASE Plan/Subscription |
| `marketdata` | Price provider abstraction, latest-price cache, staleness, instrument metadata | `marketData.getQuote(symbol)`, `marketData.isFresh(quote)`, `marketData.instrument(symbol)` | REQUIREMENTS §7; TRADING_RULES §5 |
| `trading` | Order/Fill simulator, positions, P/L, risk sizing, exposure checks | `trading.execute`, `trading.applyFillToPosition`, `trading.riskSizing`, `trading.checkExposure`, `trading.closePosition` | TRADING_RULES §4–7; DATABASE Order/Fill/Position |
| `copytrading` | MasterTrade, CopyTrade, outbox event + worker handlers, eligibility, orchestration, pause/halt | `copytrading.*` (admin commands, follower settings, eligibility, handler registry) | TRADING_RULES §2–10; REQUIREMENTS §4–6,10 |
| `notifications` | Notification, email adapter, socket emission | `notifications.notify(userId, event)`, `notifications.list`, `realtime.emitToUser` | REQUIREMENTS §8; API §11 |
| `admin` | Admin read models/operations over other modules, halt control, health | `admin.*` (dashboard, users, monitor, halt/resume, audit listing) | API §9; REQUIREMENTS §9–10 |

**Import rules**
- Routers/controllers import only their module's service; no business logic in routes.
- Modules import other modules **only** via that module's `index.js`. Never import another module's model/schema files.
- `platform/*` must never import from `modules/*`.
- No circular module imports. If two modules need shared math, it lives in `platform` (pure helpers) or the owning module's interface.

### 2.3 Module anatomy (enforced by review)

```
backend/src/modules/<name>/
  index.js            # public interface only
  <name>.model.js     # Mongoose schemas + indexes
  <name>.service.js   # business logic (owns transactions)
  <name>.schemas.js   # Zod DTOs (request/command validation)
  <name>.routes.js    # thin HTTP layer
  <name>.jobs.js      # Agenda handlers (worker registers these)
  __tests__/          # unit + integration tests colocated
```

---

## 3. Repository structure

```
to-gather/
├─ state.md                      # agent ledger — read first
├─ IMPLEMENTATION.md             # this file
├─ specs/                        # approved specs (read-only)
├─ package.json                  # npm workspaces root (private), lint/test scripts
├─ docker-compose.yml            # mongo replica set + api + worker (dev)
├─ .env.example                  # no secrets
├─ backend/
│  ├─ package.json
│  ├─ vitest.config.js
│  └─ src/
│     ├─ api/           server.js · app.js · routes.js
│     ├─ worker/        worker.js · handlers.js (registry)
│     ├─ platform/      config.js · db.js · logger.js · errors.js · http.js ·
│     │                 idempotency.js · time.js · money.js (pure integer helpers)
│     └─ modules/       auth · accounts · audit · billing · marketdata ·
│                       trading · copytrading · notifications · admin
│  └─ scripts/          seed-admin.js (server-side only)
├─ frontend/
│  ├─ package.json
│  ├─ vite.config.js    (dev proxy → API)
│  ├─ tailwind.config.js (design tokens = UI_UX palette)
│  └─ src/
│     ├─ main.jsx · App.jsx
│     ├─ app/           router.jsx · shell/ (Sidebar, Topbar, AppShell) · providers/
│     ├─ api/           client.js · <domain>.api.js  (thin typed-ish wrappers)
│     ├─ components/ui/ Button · Card · StatCard · Table · Badge · Input ·
│     │                 Select · Modal/ConfirmDialog · Tabs · StateViews · DisclaimerBanner
│     ├─ features/      auth · settings · plans · dashboard · positions ·
│     │                 history · copysettings · notifications · admin
│     ├─ lib/           format.js · constants.js · validation.js
│     └─ styles/        tokens.css (CSS vars mirroring tailwind tokens)
└─ e2e/                          # Playwright (QA-001)
```

---

## 4. Engineering conventions (apply to every ticket)

**Money, prices, quantities — no floating point**
- Cash and prices: integer **minor units** (USD cents). Risk percent: integer **basis points** (10–200 = 0.1%–2%).
- Quantities: integer scaled units at instrument precision (default 4 dp → `qty × 10^4`). Instrument precision comes from `marketdata` metadata (D-4).
- Persisted finance uses integers only; helpers in `platform/money.js` (e.g. `mulDivFloor`, BigInt-safe). API responses carry integer minor units plus unit/currency metadata; the frontend formats for display.
- UTC everywhere; ISO-8601 in API responses.

**API**
- Base `/api/v1`. Envelope `{ success, data, meta }` / `{ success, error: { code, message, details } }`.
- Zod validation on body/params/query. Allowlisted filters/sorts. Pagination `page`/`limit` with caps.
- Error codes (shared constant): `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `EMAIL_NOT_VERIFIED`, `MARKET_DATA_STALE`, `RISK_LIMIT_EXCEEDED`, `INSUFFICIENT_BUYING_POWER`, `IDEMPOTENCY_CONFLICT`, `HALT_ACTIVE`, `INTERNAL_ERROR`.
- `Idempotency-Key` required on critical commands (reset, checkout, copy activate/pause/resume, every master lifecycle command, halt/resume). Middleware stores key + request hash + response; replay returns stored response; mismatched reuse → `409 IDEMPOTENCY_CONFLICT`.

**Persistence & safety**
- MongoDB replica set; multi-document transactions for ledger/fill/order/position/account writes.
- Immutable: `Fill`, `LedgerTransaction`, `AuditLog`, `AccountReset`; corrections are compensating records.
- Idempotency keys + unique indexes on `User.email`, `SimulationAccount.userId`, `(CopyTrade.masterTradeId, followerUserId)`, `Order.idempotencyKey`, `TradingEvent.eventId`, fill execution ref.
- Ownership derived from session, never from client-supplied IDs. Roles enforced server-side.
- Fail closed: stale/missing price or failed risk check blocks new entries.

**Code quality**
- Thin routes; services own rules; Zod at all boundaries; no cross-module model imports; no secrets in code/logs; no stack traces to clients.
- Tests: unit for domain math, integration for DB/API/worker, failure paths, idempotency/concurrency for money/trading operations. `npm test -w backend` must be green.

**Git**
- `git init` happens in BE-001. Branch per ticket: `ticket/TG-<ID>-<slug>`. Commit: `TG-<ID>: <summary>`. Do not edit unrelated code or `specs/`.

---

## 5. Global Definition of Done (per ticket)

- [ ] Every acceptance criterion in the ticket is met.
- [ ] Tests added (unit + integration + failure/idempotency where relevant) and green; lint green.
- [ ] Only public module interfaces crossed; no secrets; no floating-point money.
- [ ] Specs untouched. Any ambiguity recorded as a decision (not silently coded).
- [ ] `state.md` updated: status, owner, `Updated` date, notes with verification evidence, session-log entry.
- [ ] Branch/commit follow convention. Limitations listed in the ledger notes.

---

## 6. Open product decisions — must be APPROVED before dependent tickets start

Agents must not invent these. Propose the default, ask the human, then record approval in `state.md`.

| ID | Decision needed | Proposed default (for approval) | Blocks |
|---|---|---|---|
| D-1 | Market-data source (dev + production) | Dev: deterministic in-process provider with timestamps + explicit "simulated feed" label. Production source selected before hardening. Provider interface fixed. | BE-301 |
| D-2 | Simulator fill model + reference price | Last-trade price only (no bid/ask). Buy limit fills when last ≤ limit; sell limit when last ≥ limit. Labeled as simulated, not exchange-grade. | BE-302 |
| D-3 | Maximum slippage threshold | Env-configured, default 0.5% for market orders; reject when actual deviates beyond it. | BE-302 |
| D-4 | Instrument metadata & precision source | Curated static stock/ETF symbol list (symbol, name, 4-dp quantity precision) seeded in `marketdata`; unknown symbol → trade rejected. | BE-301 |
| D-5 | Market session/calendar behavior | Simulator ignores sessions; the dev feed returns prices 24/7 with timestamps; UI shows timestamps so no exchange implication. | BE-301 |
| D-6 | Email transport | Adapter interface; dev adapter logs delivery (never logs secrets); production transport chosen later. Status tracked separately from in-app notification. | BE-104, BE-601 |
| D-7 | Unverified-user access policy | Login allowed; trading/subscription/copy endpoints return `403 EMAIL_NOT_VERIFIED` until verified. Verification creates the sim account. | BE-102 |
| D-8 | Copy settings storage (not defined in DATABASE.md) | New `CopySettings` collection: `userId` unique, `copyEnabled`, `riskPercentBp` (10–200), `maxOpenRiskBp`, `maxOpenPositions`, `pauseState`, `pauseReason`, `activatedAt`, timestamps. | BE-501 |
| D-9 | Direction scope | Long-only. Master `side` accepts only `buy`; no short entries. | BE-503 |
| D-10 | Partial-close fractional rounding | Down to instrument precision per follower (floor), deterministic; record residual quantity in the copy record. | BE-505 |

---

## 7. Tickets

**Rules for every ticket below**
- Type is either **Backend** or **Frontend** — never both.
- Blockers are ticket IDs; a ticket may start only when all blockers are `DONE` (and listed decisions are `APPROVED`).
- "Read first" lists the spec files/sections an agent must read.
- Acceptance criteria are the verification contract. Do not expand scope; log follow-ups as new tickets in `state.md` (ask human first).

---

### Phase 0 — Foundation (scaffolding + structure)

#### TG-BE-001 — Backend scaffold & platform kernel
- **Type:** Backend · **Module:** `platform` (skeleton for all modules) · **Blockers:** none · **Decisions:** —
- **Read first:** `specs/PROJECT.md §5–6`, `specs/IMPLEMENTATION_PLAN.md §Phase 0`, `specs/SECURITY.md §3,6`, `specs/API.md §1`, `specs/AGENT_RULES.md §4`
- **Goal:** A bootable backend skeleton and toolchain that enforces the structure in §2–3.
- **Build:**
  - npm workspaces root (`backend`, `frontend` placeholder later), `git init`, `.gitignore`, `.env.example`, root scripts (`dev`, `test`, `lint`).
  - `platform/config.js` (Zod-validated env), `db.js` (Mongoose + transaction support), `logger.js` (pino + request/correlation ID), `errors.js` (`AppError` + codes), `http.js` (`asyncHandler`, Zod `validate`, success/error envelope), `idempotency.js` (collection + middleware), `time.js`.
  - `api/app.js` factory + `server.js`; `GET /health`, `GET /ready`; 404 + centralized error handler; Helmet, CORS allowlist, cookie-parser, rate-limit base.
  - `worker/worker.js` + empty handler registry (Agenda connects, no jobs yet).
  - `docker-compose.yml`: Mongo replica set, api, worker. `vitest.config.js` + test utils (supertest app factory, mongodb-memory-server replica set, fake clock helper).
- **Interface:** `createApp()`, `config`, `logger`, `AppError/codes`, `validate()`, `idempotency()`, `withTransaction()`.
- **Out of scope:** any domain model or route.
- **Acceptance criteria:**
  - [ ] App boots; `/health` and `/ready` respond in envelope; unknown route → `404` envelope; validation failure → `400 VALIDATION_ERROR` envelope with no internals.
  - [ ] A smoke test proves a multi-document transaction commits and rolls back on a replica-set test DB.
  - [ ] Idempotency middleware test: replay returns stored response; reused key with different body → `409`.
  - [ ] Worker process starts, connects Agenda, and exits cleanly; lint + `npm test -w backend` green; no secrets in repo.

#### TG-FE-001 — Frontend scaffold & design system
- **Type:** Frontend · **Area:** `app/`, `components/ui/`, `styles/` · **Blockers:** none · **Decisions:** —
- **Read first:** `specs/UI_UX.md §1,2,6,7`, `specs/PROJECT.md §5`, `specs/API.md §1`, `specs/SECURITY.md §3`
- **Goal:** A Vite React shell that implements the dark trading design language exactly, with shared primitives every page reuses.
- **Build:**
  - Vite + React (JS), Tailwind config + CSS variables for the exact palette (`#121417`, `#1C1F26`, `#2A2F3A`, `#2B4C7E`, `#4DA6FF`, `#F5A623`, `#FFFFFF`, `#8E95A5`), 1px borders, radial glow token.
  - Primitives: Button, Card, StatCard, Table, Badge, Input, Select, Modal/ConfirmDialog, Tabs, `StateViews` (Loading/Empty/Error/Stale/Paused), global `DisclaimerBanner` ("Paper Trading · Simulated · No real money").
  - `AppShell`: desktop sidebar, topbar (page title, account context slot, notifications access, user menu), responsive drawer/bottom nav, keyboard accessible.
  - React Router with placeholder routes for all follower + admin pages; Not-Found.
  - `api/client.js`: Axios `withCredentials`, envelope unwrap, normalized errors, 401 refresh hook placeholder. `lib/format.js` (USD minor units → display, %, UTC dates), `lib/constants.js` (error codes, enums).
  - Vitest + React Testing Library + ESLint/Prettier.
- **Interface:** `components/ui/*`, `AppShell`, `apiClient`, `formatMoney/formatPct/formatDate`, design tokens.
- **Out of scope:** any real page data/logic (later FE tickets), backend.
- **Acceptance criteria:**
  - [ ] Tokens match the spec hex values from one source (config + CSS vars); no hardcoded hex in feature code.
  - [ ] `DisclaimerBanner` renders on every route; shell is usable via keyboard and at mobile/tablet/desktop widths.
  - [ ] Component tests cover Banner, StateViews, and client error unwrap; lint + tests green.
  - [ ] No metrics or prices are hardcoded anywhere.

---

### Phase 1 — Identity, accounts & audit

#### TG-BE-101 — Accounts & ledger domain module
- **Type:** Backend · **Module:** `accounts` · **Blockers:** `BE-001` · **Decisions:** —
- **Read first:** `specs/DATABASE.md §1,2 (SimulationAccount, LedgerTransaction, AccountReset),5`, `specs/REQUIREMENTS.md §2`, `specs/TRADING_RULES.md §1`, `specs/AGENT_RULES.md §5`
- **Goal:** The financial core: one account per user, immutable ledger, transactional cached balances.
- **Build:** `SimulationAccount` + `LedgerTransaction` models/indexes; `platform/money.js` integer helpers (or module-scoped if platform untouched); `createForUser(userId)` idempotent with one seed `deposit` ledger entry of 1000000 cents; `postLedger(type, amountCents, ref, idempotencyKey)` transactional + cached-balance update; `getSummary(exposureProvider?)` returning cash/equity/buying power/realized P&L (equity = cash until positions exist, via injected exposure function); `reconcile(accountId)` comparing ledger-derived cash vs cached.
- **Interface:** `accounts.createForUser`, `accounts.getByUserId`, `accounts.postLedger`, `accounts.getSummary`, `accounts.reconcile` (exported via `index.js`).
- **Out of scope:** HTTP routes (BE-103), position-based equity (BE-401 wires the provider), reset endpoint (BE-106).
- **Acceptance criteria:**
  - [ ] `createForUser` twice → one account and exactly one seed ledger entry.
  - [ ] `postLedger` idempotent by key; concurrent postings leave ledger sum == cached cash.
  - [ ] Integer-only money; no float arithmetic in persisted paths.
  - [ ] Reconciliation detects a corrupted cached balance in a test; unit + integration tests green.

#### TG-BE-105 — Audit log module
- **Type:** Backend · **Module:** `audit` · **Blockers:** `BE-001` · **Decisions:** —
- **Read first:** `specs/DATABASE.md §2 (AuditLog)`, `specs/SECURITY.md §2,6`, `specs/API.md §9`
- **Goal:** Append-only audit trail used by every consequential action.
- **Build:** `AuditLog` model (actor, action, targetType/id, reason, before/after metadata, correlationId, createdAt) with no update/delete paths; `audit.record(event)` that never throws into callers (log failure instead — documented); `audit.query({filters, page, limit})` with allowlisted filters.
- **Interface:** `audit.record`, `audit.query`.
- **Out of scope:** HTTP route (BE-507 exposes it), UI.
- **Acceptance criteria:**
  - [ ] No code path updates or deletes audit entries; tests assert immutability.
  - [ ] A failed audit write does not roll back the business operation (documented behavior + test).
  - [ ] Query pagination/filter allowlist tests green.

#### TG-BE-102 — Auth module (register, verify, sessions, middleware)
- **Type:** Backend · **Module:** `auth` · **Blockers:** `BE-101` · **Decisions:** **D-7**
- **Read first:** `specs/REQUIREMENTS.md §1`, `specs/SECURITY.md §1,2`, `specs/DATABASE.md §2 (User)`, `specs/API.md §2`, `specs/AGENT_RULES.md §4,6`
- **Goal:** Secure identity lifecycle and role-safe access control; verification creates the simulation account.
- **Build:** `User` model (normalized unique email, bcrypt hash, `role` default `user`, status, `emailVerifiedAt`); hashed expiring single-use verification tokens; JWT access (short) + refresh (rotating, revocable, HttpOnly cookies); routes `register`, `verify-email`, `resend-verification`, `login`, `refresh`, `logout`, `GET /auth/me`; `requireAuth`/`requireAdmin` middleware; rate limits; CSRF protection for cookie-authenticated writes; on successful verification call `accounts.createForUser(userId)`; never accept `role` from payloads; non-enumerating responses.
- **Interface:** `authService.*`, `requireAuth`, `requireAdmin`, `publicUser(user)`.
- **Out of scope:** password reset + admin seed (BE-104), account HTTP (BE-103), email transport (dev log adapter stub is fine).
- **Acceptance criteria:**
  - [ ] Duplicate email rejected; verification resend rate-limited; repeat verification callback creates exactly one account.
  - [ ] Refresh rotation invalidates the old token; logout revokes; expired/reused tokens rejected.
  - [ ] Client-supplied `role`/`status` is ignored (mass-assignment test); unauthenticated → `401`, non-admin → `403`.
  - [ ] Per D-7, unverified users get `EMAIL_NOT_VERIFIED` on trading/subscription endpoints; tests green.

#### TG-BE-103 — Account & profile API
- **Type:** Backend · **Area:** `modules/accounts` routes + `modules/auth` profile route · **Blockers:** `BE-101`, `BE-102` · **Decisions:** —
- **Read first:** `specs/API.md §3`, `specs/DATABASE.md §2`, `specs/SECURITY.md §2`, `specs/REQUIREMENTS.md §2`
- **Goal:** Expose the authenticated user's profile, account, summary and ledger.
- **Build:** `GET/PATCH /users/me` (explicit field mapping only), `GET /accounts/me`, `GET /accounts/me/summary`, `GET /accounts/me/ledger` (pagination, allowlisted filters, sorted by createdAt); all scoped to session user.
- **Interface:** routes only; services via `accounts`/`auth` public interfaces.
- **Out of scope:** reset (BE-106), equity from positions (becomes accurate in BE-401).
- **Acceptance criteria:**
  - [ ] A user can only read their own account/ledger; cross-user IDs are ignored/404 (test).
  - [ ] PATCH cannot change role, status, email-verification, balances (test).
  - [ ] Ledger pagination/filter allowlist and stable sort tested; response uses integer minor units + currency.

#### TG-BE-104 — Password reset, resend hardening & admin bootstrap
- **Type:** Backend · **Module:** `auth` · **Blockers:** `BE-102` · **Decisions:** **D-6**
- **Read first:** `specs/REQUIREMENTS.md §1`, `specs/SECURITY.md §1,2`, `specs/API.md §2`, `specs/AGENT_RULES.md §6`
- **Goal:** Account recovery and a server-side-only admin assignment path.
- **Build:** `forgot-password` + `reset-password` (single-use hashed expiring token, revoke all sessions on reset), resend limits; `scripts/seed-admin.js` — CLI-only, idempotent, refuses production unless explicit env flag, writes an audit entry, logs no secrets; email adapter interface with dev log adapter (never log tokens/secrets).
- **Interface:** auth routes + `scripts/seed-admin.js`.
- **Out of scope:** notifications UI, real email provider (D-6).
- **Acceptance criteria:**
  - [ ] Reset token is single-use and expires; old refresh tokens are invalid after reset.
  - [ ] No endpoint can assign `admin`; the seed script is the only path and is non-HTTP (tests).
  - [ ] Non-enumerating responses for forgot-password; rate limits verified.

#### TG-BE-106 — Account reset (base) & reconciliation job
- **Type:** Backend · **Module:** `accounts` · **Blockers:** `BE-101`, `BE-105` · **Decisions:** —
- **Read first:** `specs/REQUIREMENTS.md §2`, `specs/DATABASE.md §2 (AccountReset),5`, `specs/API.md §3`
- **Goal:** Explicit, auditable, idempotent reset of balances with preserved history.
- **Build:** `POST /accounts/me/reset` requiring confirmation payload + `Idempotency-Key`; compensating ledger entry (never delete/edit history) returning balance to 1,000,000 cents; `AccountReset` record + audit; a `cleanup` hook invoked for positions/orders (no-op now, completed in BE-403); reconciliation service comparing ledger-derived cash vs cached (runs on demand/worker schedule).
- **Interface:** `accounts.resetBalances(accountId, actor, reason, cleanupFn)`, reconciliation job handler.
- **Out of scope:** closing positions/orders (BE-403), daily ledger UI (FE-102).
- **Acceptance criteria:**
  - [ ] Reset is idempotent; omitted confirmation → `400`; no silent reset path exists.
  - [ ] Ledger entries are additive (history preserved); AuditLog + AccountReset written atomically or with documented ordering.
  - [ ] Reconciliation test detects drift and reports it without rewriting history.

#### TG-FE-101 — Auth experience (register, verify, login, reset)
- **Type:** Frontend · **Area:** `features/auth`, `app/providers`, `app/router` · **Blockers:** `FE-001`, `BE-102`, `BE-104` · **Decisions:** **D-7**
- **Read first:** `specs/UI_UX.md §1,2,6`, `specs/API.md §2`, `specs/SECURITY.md §1`, `state.md` decisions
- **Goal:** Complete authentication journey against the live local API.
- **Build:** Register, Login, Verify-email, Forgot-password, Reset-password pages; `AuthProvider` (session bootstrap via `GET /auth/me`, refresh handling, logout); route guards (protected vs admin); client validation mirroring server rules; explicit error/loading/empty states; never store tokens in localStorage; accessible forms.
- **Interface:** `useAuth()`, `ProtectedRoute`, `AdminRoute`, auth API wrappers.
- **Out of scope:** account settings (FE-102), social login (none).
- **Acceptance criteria:**
  - [ ] Full journey works against local API incl. verify link and reset token; cookies used (no token in JS storage).
  - [ ] Unverified users see the D-7 restriction message on gated actions; guards redirect correctly.
  - [ ] Component tests for forms/guards; keyboard + screen-reader labels; manual Playwright checklist in PR notes.

#### TG-FE-102 — Account & security settings page
- **Type:** Frontend · **Area:** `features/settings` · **Blockers:** `FE-101`, `BE-103`, `BE-106` · **Decisions:** —
- **Read first:** `specs/UI_UX.md §3.7,6,7`, `specs/API.md §3`, `specs/REQUIREMENTS.md §2`
- **Goal:** Profile management, account status and a safe reset flow.
- **Build:** Profile edit (name/password where supported), account status/summary, ledger view (paginated), reset-account confirmation dialog requiring explicit typed confirmation and showing consequences; simulated label; success/error states.
- **Interface:** settings feature components consuming `accounts/users` API wrappers.
- **Out of scope:** position cleanup UX (BE-403 makes it complete), admin settings.
- **Acceptance criteria:**
  - [ ] Destructive reset requires the confirmation dialog; UI reflects server idempotency behavior.
  - [ ] Displayed balances/ledger reconcile with API; loading/empty/error states covered; tests green.

---

### Phase 2 — Plans & mock subscriptions

#### TG-BE-201 — Plans module (admin CRUD)
- **Type:** Backend · **Module:** `billing` (plans) · **Blockers:** `BE-102`, `BE-105` · **Decisions:** —
- **Read first:** `specs/REQUIREMENTS.md §3`, `specs/DATABASE.md §2 (Plan)`, `specs/API.md §4`, `specs/AGENT_RULES.md §2`
- **Goal:** Dynamic admin-managed plans.
- **Build:** `Plan` model (name, description, priceCents, currency, duration+unit, features[], optional limits, status active/inactive/archived); admin routes create/update/activate/deactivate (+archive); authenticated `GET /plans` returns purchasable plans; every admin action audited.
- **Interface:** `billing.createPlan/updatePlan/setStatus/listPublic/listAdmin`.
- **Out of scope:** checkout/subscriptions (BE-202), UI (FE-201).
- **Acceptance criteria:**
  - [ ] Archived/inactive plans are not purchasable/listable publicly; validation rejects bad duration/price.
  - [ ] Admin-only enforcement + audit on every mutation; tests green.

#### TG-BE-202 — Subscriptions, mock checkout & expiry job
- **Type:** Backend · **Module:** `billing` (subscriptions) · **Blockers:** `BE-201`, `BE-102`, `BE-105` · **Decisions:** **D-6** (only for expiry notices later — can start)
- **Read first:** `specs/REQUIREMENTS.md §3`, `specs/DATABASE.md §2 (Subscription, MockPayment)`, `specs/API.md §4`, `specs/TRADING_RULES.md §8`
- **Goal:** Purchasing, snapshots, cancellation, repurchase and automatic expiry.
- **Build:** `Subscription` with immutable snapshots, `MockPayment` (`provider: mock`, no charge); `POST /subscriptions/checkout` (idempotency key, one active subscription guard); `GET /subscriptions/me` + `/history`; cancel (access until period end); repurchase/upgrade via cancel+purchase; Agenda expiry job marks expired + exposes a safety-pause signal for `copytrading`; audit on lifecycle changes.
- **Interface:** `billing.checkout`, `billing.cancel`, `billing.repurchase`, `billing.isActiveFor(userId)`, expiry handler.
- **Out of scope:** notifications/email content (BE-601 hooks), UI (FE-201).
- **Acceptance criteria:**
  - [ ] Duplicate checkout with same key → one subscription; concurrent checkout cannot create two active subs.
  - [ ] Plan price edits never mutate existing snapshots; cancel keeps access until `expiresAt`.
  - [ ] Expiry job flips status once and is idempotent; tests with fake clock green.

#### TG-FE-201 — Plans & mock checkout page
- **Type:** Frontend · **Area:** `features/plans` · **Blockers:** `FE-101`, `BE-202` · **Decisions:** —
- **Read first:** `specs/UI_UX.md §3.5,5,7`, `specs/API.md §4`, `specs/REQUIREMENTS.md §3`
- **Goal:** Data-driven plan browsing and simulated purchase.
- **Build:** Plan cards with features/limits; "No money is charged — mock checkout" disclosure; current subscription + expiry/cancel state; checkout flow with confirm; cancel/repurchase dialogs; empty/loading/error states; admin-managed prices only from API.
- **Interface:** plan/subscription API wrappers + components.
- **Out of scope:** real payments, proration.
- **Acceptance criteria:**
  - [ ] Page renders from API only; disclosure visible; states covered.
  - [ ] Checkout/cancel flows reflect server results incl. idempotency retries; tests green.

---

### Phase 3 — Market data & paper execution

#### TG-BE-301 — Market-data provider & price cache
- **Type:** Backend · **Module:** `marketdata` · **Blockers:** `BE-001` · **Decisions:** **D-1**, **D-4**, **D-5**
- **Read first:** `specs/REQUIREMENTS.md §7`, `specs/TRADING_RULES.md §5,9`, `specs/DATABASE.md §2 (MarketPrice)`, `specs/PROJECT.md §6`
- **Goal:** Fresh-price access with an explicit provider boundary; stale prices block entries.
- **Build:** Provider interface `getQuote(symbol) → {symbol, priceCents, provider, observedAt, receivedAt}`; deterministic dev provider (labeled simulated) at D-1; latest-price cache in `MarketPrice` (no tick history), TTL/stale threshold in config; `isFresh`; instrument metadata registry (symbol/name/precision) per D-4; session behavior per D-5; admin market-data status read (consumed by BE-507).
- **Interface:** `marketData.getQuote`, `marketData.isFresh`, `marketData.instrument`, `marketData.status`.
- **Out of scope:** execution (BE-302), UI.
- **Acceptance criteria:**
  - [ ] Stale/unknown symbols return explicit errors; no hardcoded price inside trading logic.
  - [ ] Timestamps and provider name exposed; tests use a fake clock for staleness boundaries.
  - [ ] Prices persisted only as latest cache (no tick flood) — test asserts bounded writes.

#### TG-BE-302 — Paper execution engine (orders & fills)
- **Type:** Backend · **Module:** `trading` · **Blockers:** `BE-101`, `BE-301` · **Decisions:** **D-2**, **D-3**
- **Read first:** `specs/TRADING_RULES.md §5,6,9`, `specs/REQUIREMENTS.md §6,7`, `specs/DATABASE.md §2 (Order, Fill)`, `specs/AGENT_RULES.md §5`
- **Goal:** Deterministic simulated execution with slippage, limit triggers, partial fills and traceability.
- **Build:** `Order` + `Fill` models/indexes; adapter interface `execute(orderCommand)`; market orders use latest valid price with configurable slippage guard (D-3); limit orders stay pending with the deterministic trigger rule (D-2); partial-fill model (configurable fill ratio, multiple fills, weighted average, `partially_filled` until complete); precision rounding (D-4); each fill persisted with unique execution ref; rejections (`MARKET_DATA_STALE`, slippage, invalid); unknown-outcome reconcile hook (no blind retry).
- **Interface:** `trading.execute`, `trading.onPriceTick(symbol)` (fills pending limits), order/fill queries for other modules.
- **Out of scope:** positions/P&L (BE-401), risk sizing (BE-402), copy orchestration (BE-504).
- **Acceptance criteria:**
  - [ ] Stale price → reject; slippage beyond threshold → reject; both tested.
  - [ ] Limit triggers only on the documented rule; master fill never force-fills a follower (covered later, rule unit-tested here).
  - [ ] Partial fills accumulate correctly; weighted average and remaining quantity exact; duplicate fill ref rejected.
  - [ ] Quantity precision rounding tested; no floating-point money.

---

### Phase 4 — Portfolio, P/L and risk

#### TG-BE-401 — Positions & P/L module
- **Type:** Backend · **Module:** `trading` (positions) · **Blockers:** `BE-101`, `BE-301`, `BE-302` · **Decisions:** —
- **Read first:** `specs/TRADING_RULES.md §7`, `specs/REQUIREMENTS.md §2,6`, `specs/DATABASE.md §2 (Position)`, `specs/IMPLEMENTATION_PLAN.md §Phase 5`
- **Goal:** Positions aggregate fills; equity and P/L derive from records.
- **Build:** `Position` model; `applyFillToPosition(fill, link)` (create/merge, weighted avg entry, partial close proportional + residual, close); SL/TP storage + validation for trade direction; mark-to-market equity/unrealized P/L from latest cache; realized P/L on close; buying-power computation; wire `accounts.getSummary` exposure provider to positions; position-derived equity reconciliation.
- **Interface:** `trading.applyFillToPosition`, `trading.closePosition`, `trading.positionsForAccount`, `trading.accountExposure`, `trading.recomputeEquity`.
- **Out of scope:** risk limits (BE-402), follower read API (BE-506), reset cleanup (BE-403).
- **Acceptance criteria:**
  - [ ] Average entry math, partial-close rounding + residual, and realized/unrealized P/L verified against worked examples.
  - [ ] Equity = cash + market value of open longs; zero/one/many positions cases tested.
  - [ ] Position-derived equity reconciles with account snapshot; tests green.

#### TG-BE-402 — Risk engine (sizing & exposure)
- **Type:** Backend · **Module:** `trading` (risk) · **Blockers:** `BE-401` · **Decisions:** —
- **Read first:** `specs/TRADING_RULES.md §4,7`, `specs/REQUIREMENTS.md §4`, `specs/AGENT_RULES.md §3,5`
- **Goal:** The exact sizing formula and hard exposure gates as pure, tested functions.
- **Build:** `riskSizing({equityCents, riskPercentBp, expectedEntryCents, stopLossCents, precision})`: `riskAmount = equity * bp / 10000`; `riskPerShare = |entry - sl|`; `quantity = floor(riskAmount / riskPerShare / unitsPerShare) * unitsPerShare`; reject SL equal to entry, wrong side, zero qty, insufficient buying power. `checkExposure(account, candidate)` enforcing max total open risk, max open positions, buying power; settings range validation 10–200 bp. No silent quantity reduction.
- **Interface:** `trading.riskSizing`, `trading.checkExposure`, `trading.validateRiskSettings`.
- **Out of scope:** the copy flow that calls these (BE-504), settings persistence (BE-501).
- **Acceptance criteria:**
  - [ ] Formula matches spec with known-value unit tests (incl. floor-to-precision and zero-qty rejection).
  - [ ] Each exposure limit rejects with a specific error code; no borrow/leverage paths exist.
  - [ ] Boundary values 0.1% and 2% and invalid SL side are tested.

#### TG-BE-403 — Complete account reset (orders/positions cleanup)
- **Type:** Backend · **Module:** `accounts` + `trading` hook · **Blockers:** `BE-106`, `BE-302`, `BE-401` · **Decisions:** —
- **Read first:** `specs/REQUIREMENTS.md §2`, `specs/TRADING_RULES.md §1`, `specs/DATABASE.md §2 (AccountReset, Position, Order)`
- **Goal:** Reset now also clears simulated holdings safely and audibly.
- **Build:** Wire the BE-106 cleanup hook to: cancel pending `Order`s, close/clear `Position`s with compensating ledger entries where cash is affected, preserve frozen `AccountReset` audit, keep idempotency. All inside a transaction per account.
- **Interface:** `accounts.resetBalances` with a real `cleanupFn` from `trading`.
- **Out of scope:** UI (FE-102 already reads the result).
- **Acceptance criteria:**
  - [ ] After reset: no open positions, no pending orders, cash = 1,000,000 cents, ledger additive throughout.
  - [ ] Reset idempotent under retry; concurrent reset attempts cannot double-post.
  - [ ] Reconciliation passes post-reset; audit + AccountReset present; tests green.

---

### Phase 5 — Master trades & copy trading

#### TG-BE-502 — Durable event outbox + Agenda worker framework
- **Type:** Backend · **Module:** `copytrading` (events) · **Blockers:** `BE-001` · **Decisions:** —
- **Read first:** `specs/REQUIREMENTS.md §10`, `specs/DATABASE.md §2 (TradingEvent/JobOutbox),4`, `specs/TRADING_RULES.md §9`, `specs/SECURITY.md §6`
- **Goal:** No committed business event is ever lost; handlers are idempotent and restart-safe.
- **Build:** `TradingEvent` model (unique `eventId`, type, aggregate, sequence, payload, status, attempts, nextRetryAt, lastError); outbox writer called inside the business transaction; Agenda poller dispatches ready events; handler registry with idempotency per event; bounded exponential backoff; permanent vs temporary classification; dead-letter/manual-review state; startup recovery; `copytrading.events` public helpers.
- **Interface:** `copytrading.events.append(tx, event)`, `copytrading.events.registerHandler(type, fn)`, `copytrading.events.enqueuePending()`.
- **Out of scope:** any concrete master-trade handler (BE-503+).
- **Acceptance criteria:**
  - [ ] A committed event survives a simulated crash between DB write and dispatch (outbox poll test).
  - [ ] Duplicate dispatch is a no-op; handler idempotency test.
  - [ ] Retry/backoff/dead-letter classification tested; restart resumes unfinished events.

#### TG-BE-501 — Copy settings, status & activation API
- **Type:** Backend · **Module:** `copytrading` (settings/eligibility) · **Blockers:** `BE-102`, `BE-202`, `BE-402` · **Decisions:** **D-8**
- **Read first:** `specs/REQUIREMENTS.md §4`, `specs/TRADING_RULES.md §3,8`, `specs/API.md §5`, `state.md` D-8
- **Goal:** Follower risk configuration, activation gating and pause semantics.
- **Build:** `CopySettings` model per D-8 (unique userId, `riskPercentBp` 10–200 default 100, max open risk, max open positions, pause state/reason); `GET/PATCH /copy/settings`; `GET /copy/status`; `POST /copy/activate` (explicit confirmation payload + full eligibility: active verified user, active subscription, active account, valid settings, no halt/safety pause); `POST /copy/pause` (manual: blocks new entries only); `POST /copy/resume` (revalidates everything); `GET /copy/activity`, `GET /copy/failures`; shared `evaluateEligibility(userId)` used by BE-504.
- **Interface:** `copytrading.settings.get/update`, `copytrading.activate/pause/resume`, `copytrading.evaluateEligibility`.
- **Out of scope:** copy creation itself (BE-504), UI (FE-601).
- **Acceptance criteria:**
  - [ ] Activation fails closed with specific reasons for each unmet condition; confirmation payload required.
  - [ ] Resume revalidates subscription/account/halt; manual pause does not cancel positions.
  - [ ] Risk settings out of 10–200 bp rejected; settings are idempotent; tests green.

#### TG-BE-503 — Master trades module (draft → publish → lifecycle commands)
- **Type:** Backend · **Module:** `copytrading` (master trades) · **Blockers:** `BE-301`, `BE-402`, `BE-502`, `BE-105` · **Decisions:** **D-9**
- **Read first:** `specs/REQUIREMENTS.md §5`, `specs/TRADING_RULES.md §2,10`, `specs/API.md §6`, `specs/DATABASE.md §2 (MasterTrade)`
- **Goal:** Admin-only master trade control emitting versioned, immutable domain events.
- **Build:** `MasterTrade` model with `version`/`sequence`, instrument (stock/ETF, long-only per D-9), side, order type, entry/limit, required SL, TP; admin CRUD for drafts; `publish` (full validation, writes `MASTER_TRADE_PUBLISHED` via outbox in the same transaction); `PATCH` (SL/TP or pending limit price) → `MASTER_ORDER_MODIFIED`/`MASTER_SLTP_MODIFIED`; partial-close/close/cancel/emergency-cancel events; immutable event IDs, monotonic sequence; audit + reasons; list/detail.
- **Interface:** `copytrading.masterTrades.*` (create/update/publish/modify/partialClose/close/cancel/emergencyCancel/list/get).
- **Out of scope:** follower copy effects (BE-504/505), UI (FE-801).
- **Acceptance criteria:**
  - [ ] Publishing without a valid SL is rejected; only `published` creates copy events.
  - [ ] Every lifecycle command requires an idempotency key; replays are no-ops; sequence strictly increases.
  - [ ] Emergency-cancel records actor/reason and does not close positions; audit written; tests green.

#### TG-BE-504 — Copy orchestration (eligibility → sizing → follower orders)
- **Type:** Backend · **Module:** `copytrading` (engine) · **Blockers:** `BE-501`, `BE-503`, `BE-302`, `BE-402`, `BE-202` · **Decisions:** —
- **Read first:** `specs/TRADING_RULES.md §3,4,5,6,8`, `specs/REQUIREMENTS.md §4,6`, `specs/DATABASE.md §2 (CopyTrade),4`, `specs/API.md §9`
- **Goal:** At publication time, create one independent simulated entry per eligible follower.
- **Build:** Handler for `MASTER_TRADE_PUBLISHED` fan-out; eligibility snapshot at publication (no retroactive copies on later activation); per-follower `CopyTrade` (unique pair + per-event idempotency key), risk sizing via `trading.riskSizing`, exposure checks, market order → execute now, limit → pending follower-specific order; record rejection reasons/failures; respect manual/safety pause and global halt; notifications hook; never alter quantity silently.
- **Interface:** event handler registration; `copytrading.copyRecordsFor(masterTradeId)` for admin reads.
- **Out of scope:** modify/close propagation (BE-505), UI (FE-801/803).
- **Acceptance criteria:**
  - [ ] Followers who activate after publication are not copied (test).
  - [ ] Duplicate event never creates duplicate CopyTrade/Order; each follower fills independently.
  - [ ] Limit copies stay pending until their own trigger; risk rejections are recorded with reasons.
  - [ ] Halt/pause blocks new entries; concurrency test on simultaneous publish + eligibility change.

#### TG-BE-505 — Lifecycle propagation (modify, partial close, close, cancel, mismatch)
- **Type:** Backend · **Module:** `copytrading` (engine) · **Blockers:** `BE-504` · **Decisions:** **D-10**
- **Read first:** `specs/TRADING_RULES.md §5,7,8,10`, `specs/REQUIREMENTS.md §6`, `specs/DATABASE.md §4`
- **Goal:** Apply master lifecycle events exactly once to each linked follower order/position.
- **Build:** Handlers for `MASTER_SLTP_MODIFIED`, `MASTER_ORDER_MODIFIED`, `MASTER_PARTIAL_CLOSE`, `MASTER_TRADE_CLOSED`, `MASTER_TRADE_CANCELLED`; update pending follower limit orders; propagate SL/TP to open positions; proportional partial close with D-10 rounding + residual record; full close; cancel pending; missing-position → mismatch record (never create an order); process lifecycle for paused/expired followers' open positions; idempotent per event+copy.
- **Interface:** handler registry entries; `copytrading.mismatches` query for admin.
- **Out of scope:** UI (FE-803), notifications content (BE-601 hook call only).
- **Acceptance criteria:**
  - [ ] Each master event applied exactly once per follower (replay test).
  - [ ] Partial close proportional quantities + residual documented and tested; full close leaves zero qty and reconciles ledger/P&L.
  - [ ] Missing position yields a mismatch record + admin/follower failure notice, no stray order.
  - [ ] Paused/expired followers still receive lifecycle updates; tests green.

#### TG-BE-506 — Follower trading data API & dashboard aggregates
- **Type:** Backend · **Module:** read APIs over `trading`/`copytrading` · **Blockers:** `BE-401`, `BE-505` · **Decisions:** —
- **Read first:** `specs/API.md §7,10`, `specs/REQUIREMENTS.md §9`, `specs/UI_UX.md §3`, `specs/DATABASE.md §6`
- **Goal:** Everything a follower dashboard/history page needs, scoped to the session account.
- **Build:** `GET /orders`, `/orders/:id`, `/positions`, `/positions/:id`, `/trades/history` (closed trades/orders/fills, filters+sort+pagination allowlists), `GET /dashboard/summary` (balance, equity, total P&L, ROI, win rate, open counts, copy status/pause reason, plan/account status), `GET /dashboard/performance` (equity curve points + P/L series derived from records), copy activity/failures endpoints if not already exposed by BE-501.
- **Interface:** HTTP only; composes public module interfaces.
- **Out of scope:** any UI, admin variants (BE-507).
- **Acceptance criteria:**
  - [ ] Cross-user access impossible (tests); metrics derived from records, never stored as display-only truth.
  - [ ] Pagination/filter allowlists and ISO dates enforced.
  - [ ] Summary handles no-activity and paused accounts; tests green.

#### TG-BE-507 — Admin operations, halt control & audit exposure
- **Type:** Backend · **Module:** `admin` · **Blockers:** `BE-105`, `BE-202`, `BE-301`, `BE-503`, `BE-505` · **Decisions:** —
- **Read first:** `specs/API.md §9`, `specs/REQUIREMENTS.md §9,10`, `specs/SECURITY.md §2,6`, `specs/TRADING_RULES.md §8`
- **Goal:** The operator's control surface with durable safety controls.
- **Build:** `GET /admin/dashboard` aggregates; `GET /admin/users`, `/admin/users/:userId`, `PATCH /admin/users/:userId/status`; `GET /admin/copy-executions` (+ mismatch/retry/reconcile status); `GET /admin/market-data/status`; `GET /admin/system/health`; `POST /admin/system/trading-halt` and `/trading-resume` (durable in DB, cancels pending copied entry orders, preserves positions, explicit admin action, audited with reason); `GET /admin/audit-logs`; all role-guarded and audited.
- **Interface:** `admin.*`.
- **Out of scope:** admin UI (FE-801/802/803), plans CRUD (BE-201 exists).
- **Acceptance criteria:**
  - [ ] Halt persists across process restart and blocks new entries while continuing safe lifecycle processing.
  - [ ] Halt cancels pending copied entry orders but leaves open positions; resume requires explicit action.
  - [ ] Every admin mutation writes an audit entry with actor/reason; non-admins get `403`; tests green.

---

### Phase 6 — Notifications & realtime

#### TG-BE-601 — Notifications module (in-app + email adapter)
- **Type:** Backend · **Module:** `notifications` · **Blockers:** `BE-102`, `BE-105` · **Decisions:** **D-6**
- **Read first:** `specs/REQUIREMENTS.md §8`, `specs/DATABASE.md §2 (Notification)`, `specs/API.md §8`, `specs/SECURITY.md §4,5`
- **Goal:** Persisted in-app notices independent of email success.
- **Build:** `Notification` model; `notify(userId, {type,title,message,related})` persists first, then attempts email (adapter per D-6) with separate delivery status; routes `GET /notifications` (pagination), `PATCH /notifications/:id/read`, `POST /notifications/read-all`; wire notification types for trade success/failure, auto-pause, subscription lifecycle, master modifications/closure, security events.
- **Interface:** `notifications.notify`, `notifications.list`, `notifications.markRead`.
- **Out of scope:** socket push (BE-602), UI (FE-701).
- **Acceptance criteria:**
  - [ ] Email failure never deletes/rolls back the in-app notification; status tracked separately.
  - [ ] Read/unread state + ownership scoping tested; logs never contain secrets/tokens.
  - [ ] Notification types enumerated and covered by tests.

#### TG-BE-602 — Socket.IO realtime layer
- **Type:** Backend · **Module:** `notifications` (realtime) · **Blockers:** `BE-001`, `BE-601`, `BE-505` · **Decisions:** —
- **Read first:** `specs/API.md §11`, `specs/REQUIREMENTS.md §10`, `specs/SECURITY.md §2`
- **Goal:** Authenticated push of committed changes only.
- **Build:** Socket.IO attached to the API process; cookie-based auth handshake; server-side room authorization (user room, admin room); emit only after commit via hooks (`notification:new`, `copy:status`, `copy:execution`, `order:updated`, `position:updated`, `account:summary`, admin channels); reconnect guidance (clients refetch REST).
- **Interface:** `realtime.emitToUser`, `realtime.emitToAdmins`.
- **Out of scope:** frontend socket client (FE-701), any business logic.
- **Acceptance criteria:**
  - [ ] Unauthenticated/unauthorized room joins rejected (tests).
  - [ ] Events emitted only post-commit (test with a rollback case producing no event).
  - [ ] Admin channel isolated from follower channel; reconnect does not replay stale state as truth.

---

### Phase 7 — Frontend features (each blocked on finished APIs)

#### TG-FE-301 — Follower dashboard (overview)
- **Type:** Frontend · **Area:** `features/dashboard` · **Blockers:** `FE-101`, `FE-102`, `FE-201`, `BE-506` · **Decisions:** —
- **Read first:** `specs/UI_UX.md §3.1,2,6,7`, `specs/API.md §7`, `specs/REQUIREMENTS.md §9`
- **Build:** StatCards (simulated balance, equity, total P/L, ROI, win rate), equity-curve + P/L charts (Recharts), open positions preview, copy status/pause-reason card, plan + account status, data timestamp/stale indicators, full state coverage.
- **Acceptance criteria:**
  - [ ] All metrics from `/dashboard/*`; simulated labels everywhere; no hardcoded numbers.
  - [ ] Loading/empty/error/stale/paused states; charts accessible (labels/fallback table); component tests green.

#### TG-FE-401 — Open positions page
- **Type:** Frontend · **Area:** `features/positions` · **Blockers:** `FE-301`, `BE-506` · **Decisions:** —
- **Read first:** `specs/UI_UX.md §3.2,7`, `specs/API.md §7`, `specs/REQUIREMENTS.md §9`
- **Build:** Dense positions table (instrument, side, qty, avg entry, current price + timestamp, SL/TP, unrealized P/L), sort/filter, compact mobile cards, simulated labels.
- **Acceptance criteria:** [ ] Renders from API only; mobile card layout; states covered; tests green.

#### TG-FE-501 — Trade history page
- **Type:** Frontend · **Area:** `features/history` · **Blockers:** `FE-301`, `BE-506` · **Decisions:** —
- **Read first:** `specs/UI_UX.md §3.3,7`, `specs/API.md §7,10`
- **Build:** Closed positions/orders/fills/copied history tabs with server pagination, allowlisted filters/sorting, status badges (pending/partial/filled/rejected/cancelled/closed), detail links.
- **Acceptance criteria:** [ ] Server-driven pagination/filtering; distinct state styling uses label+icon, not color alone; tests green.

#### TG-FE-601 — Copy settings & activation wizard
- **Type:** Frontend · **Area:** `features/copysettings` · **Blockers:** `FE-201`, `FE-501`, `BE-501`, `BE-506` · **Decisions:** **D-8**
- **Read first:** `specs/UI_UX.md §3.4,5,7` (activation confirmation is mandatory), `specs/API.md §5`, `specs/REQUIREMENTS.md §4`
- **Build:** Copy ON/OFF + pause control, risk per trade (0.1–2%), max total open risk, max open positions; activation review screen listing subscription/expiry, balance, risk, limits, market+limit meaning, differing simulated fills, pause/expiry behavior, no retroactive copying, explicit confirm; failure history; specific pause reasons.
- **Acceptance criteria:**
  - [ ] Confirmation screen contains every §5 disclosure; client validation matches server; pause/resume reflect server truth.
  - [ ] Activation disabled with reason when ineligible; tests for validation + wizard steps.

#### TG-FE-701 — Notifications center
- **Type:** Frontend · **Area:** `features/notifications` · **Blockers:** `FE-101`, `BE-601`, `BE-602` · **Decisions:** —
- **Read first:** `specs/UI_UX.md §3.6,7`, `specs/API.md §8,11`
- **Build:** In-app feed (read/unread, related-record links), mark one/all read, topbar badge, socket `notification:new` integration with REST refetch, empty/loading/error states.
- **Acceptance criteria:** [ ] Persisted feed matches REST after refresh; socket updates never replace canonical data; read state persists; tests green.

#### TG-FE-801 — Admin: master trade management
- **Type:** Frontend · **Area:** `features/admin/masterTrades` · **Blockers:** `FE-001`, `BE-503`, `BE-507` · **Decisions:** **D-9**
- **Read first:** `specs/UI_UX.md §4,6,7`, `specs/API.md §6,9`, `specs/REQUIREMENTS.md §5`
- **Build:** Admin-only area: list/detail/create draft, publish, modify SL/TP + pending limit price, partial/full close, cancel, emergency-cancel; confirmation dialogs with consequences + reason; validation mirroring server; audit-aware messaging.
- **Acceptance criteria:** [ ] Admin guard enforced client + server; every destructive action confirmed with reason; errors surfaced; tests green.

#### TG-FE-802 — Admin: users, plans & subscriptions
- **Type:** Frontend · **Area:** `features/admin/users`, `features/admin/plans` · **Blockers:** `FE-001`, `BE-507`, `BE-202` · **Decisions:** —
- **Read first:** `specs/UI_UX.md §4,7`, `specs/API.md §4,9`, `specs/REQUIREMENTS.md §3,9`
- **Build:** Users list/detail/status changes; plan create/edit/activate/deactivate/archive; subscriptions overview; confirmation + reason where destructive.
- **Acceptance criteria:** [ ] All mutations confirmed + reflected from API; plan price edits visibly do not alter subscription snapshots; tests green.

#### TG-FE-803 — Admin: monitoring, halt & audit
- **Type:** Frontend · **Area:** `features/admin/monitoring` · **Blockers:** `FE-001`, `BE-507`, `BE-301`, `BE-602` · **Decisions:** —
- **Read first:** `specs/UI_UX.md §4,6,7`, `specs/API.md §9,11`, `specs/REQUIREMENTS.md §9,10`
- **Build:** Admin overview stats, copy-execution monitor (success/failure/mismatch/retry states), market-data status + timestamps, system health, global halt/resume with strong confirmation + reason, audit log viewer with filters.
- **Acceptance criteria:** [ ] Halt state reflects durable server truth after refresh; dangerous controls require confirmation + reason; realtime admin events refetch REST; tests green.

---

### Phase 8 — Hardening & release

#### TG-BE-901 — OpenAPI, observability & security hardening
- **Type:** Backend · **Area:** cross-cutting · **Blockers:** all `BE-*` tickets `DONE` · **Decisions:** D-1 (prod source sign-off)
- **Read first:** `specs/API.md §12`, `specs/SECURITY.md §3,6`, `specs/IMPLEMENTATION_PLAN.md §Phase 9`
- **Build:** OpenAPI/Swagger for all routes incl. auth, status codes, idempotency; structured logs + correlation IDs audit; health/readiness + queue-lag/failed-job/market-data-freshness checks; dependency audit; backup/restore test doc; load test for event processing; Docker deployment docs.
- **Acceptance criteria:** [ ] Docs cover every route; health endpoints used by compose; dependency audit clean or documented; load test shows no duplicate events under replay; clean-environment boot documented.

#### TG-QA-001 — Playwright critical journeys
- **Type:** QA (E2E) · **Area:** `e2e/` · **Blockers:** `FE-601`, `FE-301`, `FE-501`, `FE-701`, `FE-801`, `FE-803` · **Decisions:** —
- **Read first:** `specs/IMPLEMENTATION_PLAN.md §Critical end-to-end scenarios`, `specs/UI_UX.md §5,7`
- **Build:** E2E tests for scenarios 1–10 in `IMPLEMENTATION_PLAN.md`, on a clean seeded environment (mock email sink, deterministic feed).
- **Acceptance criteria:** [ ] All ten scenarios pass reproducibly; halt/expiry/restart scenarios asserted against DB where UI is not enough.

---

## 8. Spec → ticket coverage map (IMPLEMENTATION_PLAN phases)

| Spec phase | Our tickets |
|---|---|
| Phase 0 foundation | BE-001, FE-001 |
| Phase 1 auth | BE-101, BE-102, BE-103, BE-104, BE-105, FE-101, FE-102 |
| Phase 2 ledger | BE-101, BE-106, BE-403 |
| Phase 3 plans | BE-201, BE-202, FE-201 |
| Phase 4 market/execution | BE-301, BE-302 |
| Phase 5 positions/risk | BE-401, BE-402 |
| Phase 6 master/copy | BE-501, BE-502, BE-503, BE-504, BE-505, BE-506, BE-507 |
| Phase 7 notifications/realtime | BE-601, BE-602, FE-701 |
| Phase 8 frontend | FE-301, FE-401, FE-501, FE-601, FE-801, FE-802, FE-803 |
| Phase 9 hardening | BE-901, QA-001 |

Critical scenarios (IMPLEMENTATION_PLAN §Critical) are owned by: 1 → BE-504/FE-601 · 2 → BE-504 · 3 → BE-302/505 · 4 → BE-505 · 5 → BE-505 · 6 → BE-505/506 · 7 → BE-502 · 8 → BE-301/501 · 9 → BE-202/505 · 10 → BE-507.

---

## 9. Board maintenance

- `state.md` is the only place progress is recorded. **Never** mark a ticket done in this file; update the ledger.
- New tickets are added here (and to the ledger) only with human approval; keep IDs monotonic.
- Decisions (§6) are owned by the human. Agents may propose changes, never approve them.
- When a blocker is discovered mid-ticket, stop, set the ticket `BLOCKED` in `state.md`, and describe the blocker precisely.
