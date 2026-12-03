# To Gather — Agent State Ledger

> **STOP — read this file before writing any code, in every chat session.**
> This is the single source of truth for *what is done, who owns what, and what is blocked*. The static plan lives in [`IMPLEMENTATION.md`](./IMPLEMENTATION.md). Product specs live in [`specs/`](./specs/) and are read-only.
> Multiple agents may work here from different sessions. Never delete history in this file; append and update surgically.

**Project:** To Gather — simulated (paper) copy-trading platform, stocks & ETFs.
**Ledger initialized:** 2026-11-30 · **Plan version:** 1 · **Tickets:** 37

---

## 1. Mandatory read order (every session)

1. **This file (`state.md`)** — status, ownership, decisions, blockers.
2. **`IMPLEMENTATION.md`** — architecture, conventions, ticket contract.
3. **The spec files listed under "Read first" in your ticket** (in `specs/`).
4. **Existing code + tests** in the module you will touch (read the module's `index.js` and `__tests__/`).

Do not start implementation if you have not done steps 1–3.

---

## 2. Non-negotiables

- Paper trading only: no real money, no broker, no crypto. One `$10,000` USD simulated account per user. Long-only, stocks/ETFs.
- One ticket = one **vertical slice of one side**. Backend tickets and frontend tickets are never combined.
- Module boundaries: cross-module imports go through `<module>/index.js` only. Business logic in services, thin routes.
- Money = integer minor units (USD cents); prices = integer cents; risk = basis points; quantities = scaled integers. **No floats in persisted finance.**
- Server is authoritative for balances, prices, risk, eligibility and execution. Fail closed on stale data or failed checks.
- Never edit `specs/`. Never invent consequential business/risk/trading/billing/security rules — record a decision (see §5) and ask the human.
- Idempotency + transactions for all critical commands. Audit every consequential admin action.
- Frontend must reuse the FE-001 design tokens and `UI_UX.md`; never hardcode metrics, prices or hex colors in features.

---

## 3. How to work a ticket (protocol)

1. **Pick** a ticket in §7 whose status is `READY` (or `BACKLOG` whose blockers are all `DONE` and decisions `APPROVED` — flip it to `READY` first, then claim).
2. **Claim it immediately**: set `Status = IN_PROGRESS`, `Owner = <session id or agent name>`, `Updated = <today>`. If another owner is present, choose a different ticket. One owner per ticket at a time.
3. **Check gates**: all `Blocked by` tickets are `DONE`; all listed `Decisions` are `APPROVED`. If not, set `BLOCKED` with the exact reason and stop.
4. **Implement** exactly the ticket scope. Read the code first. Branch: `ticket/TG-<ID>-<slug>`.
5. **Verify** with the ticket's commands (tests + lint). Add tests for failure paths, idempotency and concurrency where relevant.
6. **Record findings**: if you discover a spec gap or ambiguity, **do not code around it** — add a decision row in §5 (status `OPEN`), set the ticket `BLOCKED`, and surface it to the human.
7. **Finish**: append a session-log row (§8), set `Status = REVIEW` (if manual/E2E checks remain) or `DONE` (all acceptance criteria + tests verified). Update `Notes` with verification evidence (commands + result) and any limitation.
8. **Commit** as `TG-<ID>: <summary>`. Do not touch unrelated code or other tickets' files.

**Status transitions:** `BACKLOG → READY → IN_PROGRESS → REVIEW → DONE`; any → `BLOCKED` (with reason) → back when unblocked. `CANCELLED` only by human.

---

## 4. Status legend

| Status | Meaning |
|---|---|
| `BACKLOG` | Not started; not all gates met (blockers/decisions). |
| `READY` | Gates met; may be claimed. |
| `IN_PROGRESS` | Claimed by `Owner`; do not start. |
| `REVIEW` | Code done; awaiting manual/E2E verification or human check. |
| `BLOCKED` | Cannot proceed; see `Notes` for the exact blocker/decision. |
| `DONE` | Acceptance criteria met, tests + lint green, ledger updated. |
| `CANCELLED` | Dropped by human decision. |

---

## 5. Open decisions (human-owned — agents may propose, never approve)

Full rationale and ticket links are in `IMPLEMENTATION.md §6`. A ticket that lists a decision may not start until its status is `APPROVED`.

| ID | Decision | Proposed default | Blocks | Status | Approved by / date |
|---|---|---|---|---|---|
| D-1 | Market-data source (dev + prod) | Deterministic dev provider + adapter interface; prod source chosen before hardening | BE-301, BE-901 | `APPROVED` | human · 2026-12-01 |
| D-2 | Simulator fill model / reference price | Last-price trigger only (buy limit fills at ≤ limit, sell at ≥ limit) | BE-302 | `APPROVED` | human · 2026-12-01 |
| D-3 | Max slippage threshold | Env-config, default 0.5% for market orders | BE-302 | `APPROVED` | human · 2026-12-01 |
| D-4 | Instrument metadata & precision source | Curated static stock/ETF list, 4-dp quantity precision; unknown symbol rejected | BE-301 | `APPROVED` | human · 2026-12-01 |
| D-5 | Market session/calendar behavior | Simulator ignores sessions; dev feed 24/7 with timestamps | BE-301 | `APPROVED` | human · 2026-12-01 |
| D-6 | Email transport | Adapter interface; dev adapter logs delivery, never secrets | BE-104, BE-202*, BE-601 | `APPROVED` | human · 2026-12-01 |
| D-7 | Unverified-user access policy | Login allowed; trading/subscription gated with `EMAIL_NOT_VERIFIED` | BE-102, FE-101 | `APPROVED` | human · 2026-12-01 |
| D-8 | Copy settings storage (spec gap) | New `CopySettings` collection with documented fields | BE-501, FE-601 | `APPROVED` | human · 2026-12-01 |
| D-9 | Direction scope | Long-only; master `side` accepts only `buy` | BE-503, FE-801 | `APPROVED` | human · 2026-12-01 |
| D-10 | Partial-close fractional rounding | Floor to instrument precision per follower; record residual | BE-505 | `APPROVED` | human · 2026-12-01 |

\* BE-202 can start without D-6; only its notification hook depends on it.

**All ten decisions approved by the human on 2026-12-01, exactly as proposed.** Agents implement the defaults as written. Any deviation, or any new ambiguity, requires a new decision row (status `OPEN`) and human approval before coding.

---

## 6. Progress snapshot

- **DONE:** 8 / 37 · **REVIEW:** 0 · **READY:** 2 · **IN_PROGRESS:** 0 · **BLOCKED:** 0 · **BACKLOG:** 27
- **Active:** `BE-106` (account reset base) and `BE-201` (plans) are `READY`. `FE-102` waits on BE-106; `FE-201` on BE-202 (after BE-201).
- **FE-001 verified in the in-app Browser** (2026-12-01). The ≥1024px sidebar was not visually captured — the Browser panel is fixed at 796px — but the aside is present with 13 links and `hidden lg:block`, and component tests cover it.
- **FE-101 verified end-to-end against a live local stack** (2026-12-01): register → dev-mail verify link → login → account seeded → CSRF refresh → reset (single-use) → logout, plus follower→/admin guard redirect. Live run exposed and fixed an axios `null`-body bug in logout/refresh.
- Update these counts when statuses change.

---

## 7. Ticket ledger

### Phase 0 — Foundation
| ID | Ticket | Type | Blocked by | Decisions | Status | Owner | Updated | Notes |
|---|---|---|---|---|---|---|---|---|
| BE-001 | Backend scaffold & platform kernel | BE | — | — | `DONE` | main-agent | 2026-12-01 | 55/55 backend tests, lint clean. Health/ready/404/envelope, idempotency replay+conflict, tx commit/rollback, worker registry verified. Agenda 6 + @agendajs/mongo-backend. No commit made. |
| FE-001 | Frontend scaffold & design system | FE | — | — | `DONE` | main-agent | 2026-12-01 | In-app Browser pass: /dashboard, /login, /admin, 404 all render; drawer opens and Escape closes; focus ring 2px `#4DA6FF`; computed bg `#121417`, card `#1C1F26`, border `#2A2F3A`; banner on every route. 56/56 tests, lint+prettier clean, build OK. Desktop ≥1024 sidebar not visually captured (panel fixed 796px); present in DOM with 13 links + `hidden lg:block`. |

### Phase 1 — Identity, accounts & audit
| ID | Ticket | Type | Blocked by | Decisions | Status | Owner | Updated | Notes |
|---|---|---|---|---|---|---|---|---|
| BE-101 | Accounts & ledger domain module | BE | BE-001 ✅ | — | `DONE` | main-agent | 2026-12-01 | 73/73 backend tests (18 new), lint clean. Idempotent seed (sequential + concurrent), ledger replay/CONFLICT, 10-way concurrent postings, rollback, exposure injection, reconcile drift, immutability + balance guards. Sign: +credit/−debit. No overdraft guard (BE-402 scope). |
| BE-105 | Audit log module | BE | BE-001 ✅ | — | `DONE` | main-agent | 2026-12-01 | 86/86 backend tests (13 new), lint clean. Append-only AuditLog (4 indexes, update/delete/save guards), `record()` best-effort with recursive redaction, allowlisted `query()` (newest-first, cap 100). Note: `record()` takes no session → BE-106 must use documented ordering (business txn first, audit after) rather than same-txn atomicity. |
| BE-102 | Auth module (register/verify/sessions/middleware) | BE | BE-101 ✅ | D-7 ✅ | `DONE` | main-agent | 2026-12-01 | 106/106 backend tests (20 new), lint clean. bcryptjs cost from env; HS256 access cookie `tg_at` + opaque rotating refresh `tg_rt` (AuthSession internal collection, hashed, revoked-on-rotation, revocation checked per request) + HMAC double-submit CSRF `tg_csrf`. Guards exported for reuse: `requireAuth`, `requireAdmin`, `requireVerified` (D-7 EMAIL_NOT_VERIFIED), `requireCsrf`, `createCsrfToken`. Verify is atomic single-use + `accounts.createForUser`. Dev mail adapter writes to `DEV_MAIL_DIR` (never logs tokens) with in-memory outbox for tests. Suspended checked after password so wrong passwords don't reveal account state. Note: refresh rotation revokes old session before creating replacement (fail-closed if create fails). |
| BE-103 | Account & profile API | BE | BE-101 ✅, BE-102 ✅ | — | `DONE` | main-agent | 2026-12-01 | 117/117 backend tests (11 new route tests), lint clean. `GET/PATCH /users/me` (update allowlisted to `name`; CSRF on PATCH), `GET /accounts/me`, `/summary` (exposure seam ready for BE-401), `/ledger` (page/limit/type allowlist, `meta {page,limit,total}`, newest-first with `_id` tiebreak). Ownership always from session; foreign ids ignored; responses integer cents + currency, no hashes/idempotency keys. Accounts index now also exports `accountsRouter` (interface test updated). |
| BE-104 | Password reset, resend hardening, admin bootstrap | BE | BE-102 ✅ | D-6 ✅ | `DONE` | main-agent | 2026-12-01 | 128/128 backend tests (11 new), lint clean. `POST /auth/forgot-password` (non-enumerating, rate-limited) + `/auth/reset-password` (atomic single-use token, bcrypt rehash, revokes all sessions, clears cookies). Seed-admin: `npm run seed:admin -w backend -- --email … --password …`, idempotent, promotes/repairs existing users without touching passwords, refuses production without `ALLOW_ADMIN_SEED_IN_PRODUCTION=true`, writes `admin.seeded` audit entry. No HTTP admin path (test). Dev adapter now also captures password-reset mails (`DEV_MAIL_DIR`). Limitation: CLI `main()` itself isn't exercised in tests (logic + guard are); script parses `--email/--name/--password/--allow-production` or `SEED_ADMIN_*`. |
| BE-106 | Account reset (base) & reconciliation | BE | BE-101 ✅, BE-105 ✅ | — | `READY` | — | 2026-12-01 | Gates met. Additive reset ledger entry, AccountReset + audit (documented ordering — audit.record is not session-aware), cleanup hook (no-op), reconcile. |
| FE-101 | Auth experience (register/verify/login/reset) | FE | FE-001 ✅, BE-102 ✅, BE-104 ✅ | D-7 | `DONE` | main-agent | 2026-12-01 | Live E2E on a local stack (mongod rs0 :27018, API :4000, Vite :5173): register → dev-mail verify link → verify (account seeded 1,000,000¢) → login → `/accounts/me` → CSRF refresh 200 → forgot/reset (single-use; 2nd use 400; sessions revoked) → logout 200 → reload stays `/login`; follower `/admin` → `/dashboard`; no `localStorage`/`sessionStorage` use. Found & fixed: axios `post(url, null)` serialized a literal `null` body → 400 Malformed JSON, so logout/silent refresh never reached the API; now sends `{}`, regression test added (`api.test.js`). 81/81 FE tests (AuthProvider, pages, api), lint + prettier clean, build OK. Limitation: D-7 gated-action message can't be exercised until a gated FE feature exists — login copy + guards cover the policy; no PR, so the Playwright checklist is replaced by this documented live pass. |
| FE-102 | Account & security settings page | FE | FE-101 ✅, BE-103 ✅, BE-106 | — | `BACKLOG` | — | 2026-12-01 | Profile, status, ledger, typed-confirm reset dialog. |

### Phase 2 — Plans & mock subscriptions
| ID | Ticket | Type | Blocked by | Decisions | Status | Owner | Updated | Notes |
|---|---|---|---|---|---|---|---|---|
| BE-201 | Plans module (admin CRUD) | BE | BE-102 ✅, BE-105 ✅ | — | `READY` | — | 2026-12-01 | Gates met. Plan model + admin CRUD + public list; audited. |
| BE-202 | Subscriptions, mock checkout & expiry job | BE | BE-201, BE-102, BE-105 | D-6* | `BACKLOG` | — | 2026-11-30 | Snapshots, idempotent checkout, cancel/repurchase, Agenda expiry. |
| FE-201 | Plans & mock checkout page | FE | FE-101 ✅, BE-202 | — | `BACKLOG` | — | 2026-12-01 | Data-driven plan cards, no-charge disclosure, subscription state. |

### Phase 3 — Market data & paper execution
| ID | Ticket | Type | Blocked by | Decisions | Status | Owner | Updated | Notes |
|---|---|---|---|---|---|---|---|---|
| BE-301 | Market-data provider & price cache | BE | BE-001 | D-1, D-4, D-5 ✅ | `BACKLOG` | — | 2026-12-01 | Decisions approved 2026-12-01; waiting on BE-001. Provider interface, staleness, instruments, cache. |
| BE-302 | Paper execution engine (orders & fills) | BE | BE-101, BE-301 | D-2, D-3 ✅ | `BACKLOG` | — | 2026-12-01 | Decisions approved 2026-12-01; waiting on BE-101/BE-301. Market/limit, slippage, partial fills, fills persisted. |

### Phase 4 — Portfolio, P/L and risk
| ID | Ticket | Type | Blocked by | Decisions | Status | Owner | Updated | Notes |
|---|---|---|---|---|---|---|---|---|
| BE-401 | Positions & P/L module | BE | BE-101, BE-301, BE-302 | — | `BACKLOG` | — | 2026-11-30 | Position lifecycle, avg entry, MTM equity, realized/unrealized P&L. Must write account equity/unrealized through the accounts service — BE-101 blocks direct balance writes. |
| BE-402 | Risk engine (sizing & exposure) | BE | BE-401 | — | `BACKLOG` | — | 2026-11-30 | Exact sizing formula, exposure/position-count/buying-power gates. |
| BE-403 | Complete account reset (orders/positions cleanup) | BE | BE-106, BE-302, BE-401 | — | `BACKLOG` | — | 2026-11-30 | Wire real cleanup into reset; transactional; idempotent. |

### Phase 5 — Master trades & copy trading
| ID | Ticket | Type | Blocked by | Decisions | Status | Owner | Updated | Notes |
|---|---|---|---|---|---|---|---|---|
| BE-502 | Durable event outbox + Agenda worker framework | BE | BE-001 | — | `BACKLOG` | — | 2026-11-30 | TradingEvent outbox, idempotent handlers, backoff, dead-letter, restart recovery. |
| BE-501 | Copy settings, status & activation API | BE | BE-102, BE-202, BE-402 | D-8 | `BACKLOG` | — | 2026-11-30 | CopySettings model, activation eligibility, pause/resume, activity/failures. |
| BE-503 | Master trades module | BE | BE-301, BE-402, BE-502, BE-105 | D-9 | `BACKLOG` | — | 2026-11-30 | Draft→publish→lifecycle commands, versioned events, audit. |
| BE-504 | Copy orchestration (eligibility→orders) | BE | BE-501, BE-503, BE-302, BE-402, BE-202 | — | `BACKLOG` | — | 2026-11-30 | Publish fan-out, no retroactive copy, per-follower sizing/orders, failures. |
| BE-505 | Lifecycle propagation | BE | BE-504 | D-10 | `BACKLOG` | — | 2026-11-30 | Modify/partial/full close/cancel, mismatch records, exactly-once. |
| BE-506 | Follower trading data API & dashboard aggregates | BE | BE-401, BE-505 | — | `BACKLOG` | — | 2026-11-30 | Orders/positions/history/dashboard summary+performance, ownership scoped. |
| BE-507 | Admin operations, halt control & audit exposure | BE | BE-105, BE-202, BE-301, BE-503, BE-505 | — | `BACKLOG` | — | 2026-11-30 | Admin aggregates, user status, monitor, durable halt/resume, audit list. |

### Phase 6 — Notifications & realtime
| ID | Ticket | Type | Blocked by | Decisions | Status | Owner | Updated | Notes |
|---|---|---|---|---|---|---|---|---|
| BE-601 | Notifications module (in-app + email adapter) | BE | BE-102, BE-105 | D-6 | `BACKLOG` | — | 2026-11-30 | Persist-first notify, separate email status, read state. |
| BE-602 | Socket.IO realtime layer | BE | BE-001, BE-601, BE-505 | — | `BACKLOG` | — | 2026-11-30 | Cookie-auth handshake, room authz, post-commit emits only. |

### Phase 7 — Frontend features
| ID | Ticket | Type | Blocked by | Decisions | Status | Owner | Updated | Notes |
|---|---|---|---|---|---|---|---|---|
| FE-301 | Follower dashboard (overview) | FE | FE-101, FE-102, FE-201, BE-506 | — | `BACKLOG` | — | 2026-11-30 | StatCards, equity/P&L charts, positions preview, copy status, states. |
| FE-401 | Open positions page | FE | FE-301, BE-506 | — | `BACKLOG` | — | 2026-11-30 | Dense table + mobile cards, timestamps, simulated labels. |
| FE-501 | Trade history page | FE | FE-301, BE-506 | — | `BACKLOG` | — | 2026-11-30 | Tabs: closed/orders/fills/copied; server pagination + filters. |
| FE-601 | Copy settings & activation wizard | FE | FE-201, FE-501, BE-501, BE-506 | D-8 | `BACKLOG` | — | 2026-11-30 | Risk inputs, mandatory §5 activation confirmation, failures, pause reason. |
| FE-701 | Notifications center | FE | FE-101, BE-601, BE-602 | — | `BACKLOG` | — | 2026-11-30 | Feed, read state, socket hook with REST refetch. |
| FE-801 | Admin: master trade management | FE | FE-001, BE-503, BE-507 | D-9 | `BACKLOG` | — | 2026-11-30 | Draft/publish/modify/close/cancel/emergency with confirmations. |
| FE-802 | Admin: users, plans & subscriptions | FE | FE-001, BE-507, BE-202 | — | `BACKLOG` | — | 2026-11-30 | User status, plan CRUD UI, subscriptions overview. |
| FE-803 | Admin: monitoring, halt & audit | FE | FE-001, BE-507, BE-301, BE-602 | — | `BACKLOG` | — | 2026-11-30 | Overview, copy monitor, market-data status, halt/resume, audit viewer. |

### Phase 8 — Hardening & QA
| ID | Ticket | Type | Blocked by | Decisions | Status | Owner | Updated | Notes |
|---|---|---|---|---|---|---|---|---|
| BE-901 | OpenAPI, observability & security hardening | BE | all BE-* `DONE` | D-1 | `BACKLOG` | — | 2026-11-30 | Swagger, health/queue checks, dependency audit, load + backup tests. |
| QA-001 | Playwright critical journeys | QA | FE-601, FE-301, FE-501, FE-701, FE-801, FE-803 | — | `BACKLOG` | — | 2026-11-30 | E2E scenarios 1–10 from IMPLEMENTATION_PLAN. |

---

## 8. Session log (append-only — newest at top)

| Date | Session / Agent | Ticket | Change | Verification / Notes |
|---|---|---|---|---|
| 2026-12-01 | main-agent | BE-101 | BE-101 → `DONE`; BE-102 → `READY`; BE-105 claimed. | `npm test -w backend` 73/73 (18 new), lint clean. Flags: +credit/−debit sign; equity must be updated via accounts service (BE-401 note); no overdraft guard by design. |
| 2026-12-01 | main-agent | FE-001 | FE-001 → `DONE` after in-app Browser review. | Verified: banner on /dashboard, /login, /admin, 404; mobile drawer opens (grouped Follower/Admin nav), Escape closes; keyboard focus ring 2px rgb(77,166,255); computed bg rgb(18,20,23), card rgb(28,31,38), border rgb(42,47,58). Dev server 200. Desktop ≥1024 sidebar not captured (panel 796px). |
| 2026-12-01 | main-agent | BE-001, FE-001 | BE-001 → `DONE`; FE-001 → `REVIEW`; BE-101 & BE-105 → `READY`. | BE: `npm test -w backend` 55/55, lint clean, dev-server health/ready OK. FE: 56/56, lint+prettier clean, `npm run build` OK, dev server HTTP 200. In-app Browser tab creation timed out → visual/a11y pass NOT performed; FE-001 needs a browser check before `DONE`. |
| 2026-12-01 | main-agent | BE-001, FE-001 | Human approved D-1…D-10 with proposed defaults. Claimed BE-001 and FE-001 as `IN_PROGRESS`. BE-301/BE-302 flipped from BLOCKED to BACKLOG. | Foundation tickets will run sequentially (shared workspace). Evidence appended on completion. |
| 2026-11-30 | plan-setup | — | Created `state.md`, `IMPLEMENTATION.md`, copied spec pack to `specs/`. 37 tickets defined; D-1…D-10 opened. | No code yet. First actions: approve decisions, then BE-001/FE-001. |

<!-- Append new rows directly below this line. Do not rewrite or remove past rows. -->
| 2026-12-01 | main-agent | FE-101 | FE-101 → `DONE`. No new READY: BE-106 & BE-201 were already READY. | Live stack: register → verify link → login → account 1,000,000¢ → CSRF refresh 200 → reset (single-use, revokes sessions) → logout 200 → reload stays `/login`; follower `/admin` → `/dashboard`; cookies only. Fixed axios `null`-body 400 on logout/refresh (now `{}` + `api.test.js`). FE 81/81, lint/prettier clean, build OK. |
| 2026-12-01 | main-agent | BE-104 | BE-104 → `DONE`; FE-101 → `READY`; claimed FE-101. | `npm test -w backend` 128/128 (11 new), lint clean. Reset revokes all sessions; seed-admin CLI-only + audited + prod-guarded. |
| 2026-12-01 | main-agent | BE-103 | BE-103 → `DONE`; claimed BE-104. | `npm test -w backend` 117/117 (11 new route tests), lint clean. Profile PATCH allowlisted to `name`; account/ledger ownership from session only. |
| 2026-12-01 | main-agent | BE-102 | BE-102 → `DONE`; BE-103, BE-104, BE-201 → `READY`. | `npm test -w backend` 106/106 (20 new auth), lint clean. Hardened login ordering (password before suspended check). New env keys: BCRYPT_ROUNDS, AUTH_RATE_LIMIT_MAX, VERIFICATION_TOKEN_TTL, DEV_MAIL_DIR. Internal `AuthSession` collection for refresh rotation. |
| 2026-12-01 | main-agent | BE-105 | BE-105 → `DONE`; BE-106 → `READY`. | `npm test -w backend` 86/86 (13 new), lint clean. Flags: `record()` is best-effort, never throws; no session param → BE-106 uses documented post-commit ordering for AccountReset + audit. |

---

## 9. Quick map

- Read-only specs: `specs/` (all 10 documents).
- Backend modules: `backend/src/modules/{auth,accounts,audit,billing,marketdata,trading,copytrading,notifications,admin}` — public interface is each `index.js`.
- Frontend features: `frontend/src/features/{auth,settings,plans,dashboard,positions,history,copysettings,notifications,admin}`; shared UI in `frontend/src/components/ui/`.
- Design tokens: `frontend/tailwind.config.js` + `frontend/src/styles/tokens.css` (created in FE-001) — the only place the palette lives.
- Structure, conventions and full acceptance criteria: `IMPLEMENTATION.md §2–7`.

---

## 10. Multi-session coordination rules

- Re-read this file immediately before claiming; another session may have changed status in the last minutes.
- Edit surgically (status, owner, updated, notes, one log row). Never rewrite whole tables or delete other agents' entries.
- Claim atomically: if two sessions race, the later one sees `IN_PROGRESS` and must pick another ticket.
- A ticket is not done because code compiles: acceptance criteria, tests **and** ledger update are all required.
- If you must change plan/tickets, propose it in the session log and get human approval; do not silently renumber or delete tickets.
- Keep evidence short but real in `Notes` (command + pass/fail), e.g. `npm test -w backend -- accounts: 14 passed`.
