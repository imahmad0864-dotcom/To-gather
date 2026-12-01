# Instructions for the AI Coding Agent

You are implementing **To Gather**, a paper-trading copy-trading platform. These rules override convenience-driven assumptions.

## 1. Read before coding

Read all project specification files before implementing a feature:
- `PROJECT.md`
- `REQUIREMENTS.md`
- `TRADING_RULES.md`
- `DATABASE.md`
- `API.md`
- `UI_UX.md`
- `SECURITY.md`
- `IMPLEMENTATION_PLAN.md`

## 2. Do not change approved scope

- MVP is simulated paper trading only.
- Do not add live IBKR/broker execution.
- Do not add real payments.
- Do not add crypto or unsupported instruments.
- Do not introduce microservices, Kafka or unnecessary infrastructure.
- Do not silently change approved business rules.

## 3. Resolve ambiguity safely

If a consequential detail is missing or two documents appear inconsistent:
1. Stop implementation of that decision.
2. Explain the ambiguity and its impact.
3. Offer a recommended default.
4. Ask for approval.
Do not invent financial, risk, execution or subscription behavior.

Examples of unresolved configuration that need explicit decisions before final implementation include numeric slippage threshold, supported instrument precision, exact market-data source, market session/calendar behavior and precise simulator fill model.

## 4. Architecture and code quality

- Use modular monolith structure.
- Keep routes/controllers thin.
- Put business rules in services/domain modules.
- Use explicit DTOs and Zod schemas.
- Avoid circular dependencies.
- Keep database models separate from API response shapes.
- Use dependency injection or clear interfaces for market data and execution adapters.
- Keep the internal simulator as the only MVP execution adapter.
- Use consistent naming and error codes.
- Add comments for non-obvious financial calculations, not for obvious syntax.

## 5. Financial and trading correctness

- Never trust client-supplied price, quantity, balance, equity, P/L, risk result or order status.
- Use a consistent decimal/money strategy; do not use floating-point arithmetic for persisted money.
- Use database transactions for related financial writes.
- Persist immutable fills and ledger entries.
- Use idempotency keys and unique indexes.
- Reconcile unknown outcomes before retrying.
- Never blindly retry a trade execution.
- Preserve history; use compensating records rather than editing historical financial events.
- Block new entries when prices are stale or risk checks cannot complete.

## 6. Security

- Never accept public admin role assignment.
- Enforce ownership and authorization on the backend.
- Keep secrets out of source control and logs.
- Use HttpOnly cookies and appropriate CSRF protections.
- Validate every request.
- Do not expose internal error details to clients.
- Do not store broker credentials in this MVP.

## 7. Testing requirements

For each feature:
- Add unit tests for domain calculations.
- Add integration tests for database and API behavior.
- Add failure-path tests.
- Add idempotency/concurrency tests for critical operations.
- Update end-to-end tests when user journeys change.

Do not claim a feature is complete unless relevant tests pass.

## 8. Work style

Implement one phase or small vertical slice at a time. Before coding, state:
- What files/modules will change.
- What behavior will be added.
- What tests will be added.
After coding, report:
- Files changed.
- API/schema changes.
- Tests run and results.
- Remaining limitations or decisions needed.

Do not rewrite unrelated code or delete existing user work without explicit approval.
