# UI / UX Specification

## 1. Visual direction

Sleek, dark-mode trading dashboard aesthetic. The interface may borrow visual language from crypto trading platforms, but the product supports stocks and ETFs only. Do not display crypto assets or imply exchange connectivity.

### Palette
- App background: `#121417` obsidian.
- Cards: `#1C1F26`.
- Borders: `#2A2F3A`, 1px.
- Subtle radial glow behind main portfolio value card: `#2B4C7E`.
- Bullish/positive accent: `#4DA6FF`.
- Bearish/negative accent: `#F5A623`.
- Primary text / tabular numbers: `#FFFFFF`.
- Muted labels: `#8E95A5`.

Use crisp typography, readable dense data, restrained decoration, clear spacing and consistent number formatting. Do not use color alone to communicate positive/negative or status; pair with labels/icons.

## 2. Shared shell

- Desktop-first sidebar navigation.
- Top bar with page title, account context, notification access and user menu.
- Bento-grid cards with responsive breakpoints.
- Clear loading, empty, error, stale-data and paused states.
- Every trading page must clearly identify that values and executions are simulated.

## 3. Follower pages

1. **Dashboard / Overview**
   - Balance, equity, total P/L, ROI, win rate.
   - Equity curve and P/L visualization.
   - Open positions preview.
   - Copy status and pause reason.
   - Current plan and account status.
2. **Open Positions**
   - Instrument, side, quantity, average entry, current price/time, SL/TP, unrealized P/L.
3. **Trade History**
   - Closed positions, orders, fills and copied trade history.
   - Filters, sorting and pagination.
4. **Copy Trading**
   - Enable/pause control.
   - Risk per trade, max total open risk, max open positions.
   - Activation review and confirmation.
   - Failure history and pause reason.
5. **Plans / Subscription**
   - Dynamic plan cards, features, simulated checkout disclosure, current subscription, expiry/cancellation state.
6. **Notifications**
   - Persisted in-app feed with read/unread state and related record links.
7. **Account Settings**
   - Profile, security, password, account status and simulation account reset with explicit confirmation.

## 4. Admin pages

- Admin overview.
- Master trade creation and management.
- Open master trades and lifecycle controls.
- Followers/users management.
- Plans and subscriptions.
- Copy execution monitor, failures and retries/reconciliation status.
- Market-data health and timestamps.
- System status, global trading halt/resume.
- Notifications/system events.
- Audit logs.

Dangerous actions require a confirmation dialog, reason where appropriate and visible consequences.

## 5. Activation confirmation

Before enabling copy trading, show:
- Current subscription and expiry.
- Simulation account balance.
- Risk percentage.
- Maximum total open risk.
- Maximum open positions.
- What market and limit copying means.
- That followers can receive different simulated fill prices.
- Manual pause and subscription-expiry behavior.
- Existing master trades are not copied retroactively.
- Explicit confirmation checkbox/button.

## 6. Responsive behavior

- Desktop: full sidebar and dense tables.
- Tablet: collapsible sidebar and reduced card columns.
- Mobile: drawer or bottom navigation; compact cards instead of overly wide tables.
- Tables may horizontally scroll when needed.
- All controls must be keyboard accessible and usable on small screens.

## 7. Data presentation rules

- Show price and market-data timestamp.
- Show clear `Simulated` labels on account, order, fill and P/L views.
- Show stale or unavailable market-data warnings.
- Distinguish pending, partially filled, filled, rejected, cancelled and closed states.
- Never hardcode dashboard metrics; derive them from backend records.
- Use consistent currency, quantity and date formatting.
