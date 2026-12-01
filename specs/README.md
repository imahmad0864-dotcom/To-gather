# To Gather — Project Specification Pack

This folder contains the approved product and engineering specifications for the **To Gather** copy-trading portfolio project.

## Product boundary

The MVP is a **paper-trading simulation platform** for stocks and ETFs. One trusted master trader publishes trades; eligible followers can opt in and receive simulated copies based on their own account equity and risk settings.

- No real-money trading or broker connectivity in the MVP.
- No IBKR integration in the MVP. Keep a future broker-adapter boundary.
- No cryptocurrency functionality.
- Mock checkout only; no real payments.
- One simulation account per user in the MVP.
- The master trader also has admin permissions, assigned only through a trusted server-side process.

## Documents

1. `PROJECT.md` — product purpose, scope, stack, architecture.
2. `REQUIREMENTS.md` — functional requirements and acceptance criteria.
3. `TRADING_RULES.md` — simulation, copy execution, risk, order and position lifecycle.
4. `DATABASE.md` — collections, ownership, indexes, consistency and ledger rules.
5. `API.md` — REST API conventions and endpoint blueprint.
6. `UI_UX.md` — pages, workflows, visual design and responsive behavior.
7. `SECURITY.md` — authentication, authorization, validation and operational safety.
8. `IMPLEMENTATION_PLAN.md` — phased build sequence and testing gates.
9. `AGENT_RULES.md` — instructions for an AI coding agent.

## Source of truth

These documents reflect the decisions accepted during requirements rounds 1–9. If an implementation detail is not specified, the coding agent must not invent a consequential business rule. It should identify the gap, propose a default, and ask for approval.

## Important implementation note

This is a portfolio project and a simulated trading product, not a financial service. Use clear labels such as **Paper Trading**, **Simulated**, and **No real money** throughout the UI. Never imply that orders are routed to a live broker.
