# Trading and Copy-Execution Rules

## 1. Simulation boundary

All execution is internal paper trading. No broker is connected. No real money, real holdings or live orders are involved.

MVP instruments: stocks and ETFs. Supported entry order types: market and limit. No margin, leverage, borrowing or short selling unless explicitly added in a future approved scope.

## 2. Master trade lifecycle

Suggested lifecycle states:
- `draft`
- `published`
- `partially_filled`
- `filled`
- `partially_closed`
- `closed`
- `cancelled`
- `rejected`

Validate instrument, side, order type, entry parameters and required stop-loss before publishing. Only published trades create follower-copy events.

A master event should have a unique immutable event ID and monotonically increasing version or sequence for that master trade. Event types include:
- `MASTER_TRADE_PUBLISHED`
- `MASTER_ORDER_MODIFIED`
- `MASTER_SLTP_MODIFIED`
- `MASTER_PARTIAL_CLOSE`
- `MASTER_TRADE_CLOSED`
- `MASTER_TRADE_CANCELLED`

## 3. Follower eligibility

At the moment a new master trade is published, a follower is eligible only if:
- User account is active and verified.
- Subscription is active and within its period.
- Simulation account is active and available.
- Copying is explicitly enabled.
- No manual or safety pause blocks new entries.
- Global trading halt is off.
- Risk settings are valid.
- Market data is valid and fresh.
- Position count and total open-risk limits permit the trade.

Do not copy a master position retroactively when a follower activates after publication.

## 4. Risk sizing

Default risk per trade: 1%. Allowed configuration: 0.1%–2%.

For each follower:
`riskAmount = followerEquity * riskPercent / 100`

`riskPerShare = abs(expectedEntryPrice - stopLossPrice)`

`quantity = floorToInstrumentPrecision(riskAmount / riskPerShare)`

- Market order expected entry: latest valid market price at evaluation time.
- Limit order expected entry: limit price.
- Round quantity down to instrument-supported precision.
- Reject if quantity is zero, buying power is insufficient, or risk/exposure/position-count limits are exceeded.
- Reject if SL equals expected entry or is on an invalid side for the trade direction.
- No silent quantity reduction and no borrowing/leverage.

### Actual fill validation

After a fill, recalculate realized entry risk using actual fill price. If slippage causes risk to exceed configured limits, do not increase exposure further. Apply the configured slippage guard before fill; if the actual outcome still breaches the risk ceiling due to partial-fill or price movement, record the breach and trigger the approved safety handling. Do not silently rewrite historical fills.

## 5. Market and limit orders

### Market
- Use the latest valid price with timestamp.
- Apply configured maximum slippage from expected price.
- Reject if price is stale or slippage exceeds threshold.
- Record requested and actual fill prices, timestamps and quantity.

### Limit
- Create follower-specific pending order using the copied limit price.
- Each follower's order fills independently when simulator fill conditions are met.
- Master fill does not force follower fill.
- Master cancel cancels corresponding unfilled follower orders.
- Master limit-price modification updates corresponding pending follower orders, subject to validation.
- Define a deterministic fill rule in the simulator (e.g. buy limit fills when market price is at or below limit; sell limit fills when market price is at or above limit). Document whether the model uses last price, bid/ask or candle data; do not imply exchange-grade execution.

## 6. Slippage and partial fills

- Configure a maximum permitted deviation between expected and actual fill price.
- Reject when deviation exceeds the configured limit.
- The initial numeric slippage threshold is a product configuration decision and must be explicitly set before production-like testing; do not invent it silently.
- Support multiple fills per order.
- Persist each fill with quantity, price, timestamp and execution reference.
- Update filled quantity and weighted average price.
- Keep order `partially_filled` until filled quantity reaches requested quantity or remaining quantity is cancelled.

## 7. Positions and lifecycle

A position represents a holding, not an order.
- Orders describe instructions and fills.
- Positions aggregate the resulting holding quantity and average entry.
- Keep copied position linked to its master trade and follower copy record.
- Master SL/TP modifications propagate to associated open follower positions.
- Partial closes close the corresponding proportional fraction of each follower position, respecting quantity precision. If exact proportional quantity is not representable, apply a documented deterministic rounding rule and record any residual.
- Full close closes the remaining follower position.
- A follower position remains open when follower manually pauses copying or subscription expires; lifecycle events continue to be processed.
- A missing follower position during a master close is a mismatch event, not a reason to create an order.

## 8. Pause and halt semantics

### Follower manual pause
- Blocks new copy entries.
- Does not cancel existing pending orders by default unless explicitly specified in a future decision.
- Existing open positions continue to receive master lifecycle events.

### Subscription expiry
- Blocks new entries and automatically pauses copying.
- Existing positions remain open and receive lifecycle events.
- User retains access to historical and account information.

### Safety pause
Triggers include inactive/expired subscription, unavailable/deactivated account, invalid risk/account safety validation, market-data health failure and platform maintenance/trading halt.
- Display exact reason.
- Require explicit user resume after resolving safety conditions, except where the global halt is controlled by admin.

### Global trading halt
- Stops all new copied entries.
- Cancels pending copied entry orders.
- Preserves existing positions.
- Continue safe SL/TP updates and master close processing where possible.
- Resume only through explicit admin action after health checks.

## 9. Error classes and retries

- Temporary: transient service error; retry with bounded exponential backoff.
- Permanent: invalid order, insufficient buying power, risk limit breach; record and do not automatically retry.
- Unknown outcome: timeout after submission; reconcile order/fill records before retrying.
- Never blindly retry an execution.
- Every event, attempt, order, fill and failure must be traceable.

## 10. Emergency wrong-trade cancellation

Admin can emergency-cancel a published master trade:
- Prevent further follower execution.
- Cancel unfilled follower entry orders.
- Do not automatically close already-open follower positions.
- Record actor, reason, affected follower count and action results.
- Notify affected followers.
- Any decision to close open positions is a separate explicit action.
