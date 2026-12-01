# API Blueprint

Base path: `/api/v1`

This is an endpoint blueprint, not a final OpenAPI schema. Exact DTO fields, enum values and response examples should be finalized alongside implementation. All routes require Zod validation and centralized error handling.

## 1. Response conventions

Success:
```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be processed.",
    "details": []
  }
}
```

Use appropriate HTTP status codes. Do not leak stack traces, secrets or internal provider errors.

## 2. Authentication

- `POST /auth/register`
- `POST /auth/verify-email`
- `POST /auth/resend-verification`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /auth/me`

Use HttpOnly cookies for tokens. Apply CSRF protections appropriate to cookie-authenticated state-changing requests.

## 3. User and account

- `GET /users/me`
- `PATCH /users/me`
- `GET /accounts/me`
- `GET /accounts/me/summary`
- `POST /accounts/me/reset` — explicit confirmation and idempotency key required.
- `GET /accounts/me/ledger`

The server derives account ownership from authenticated identity.

## 4. Plans and subscriptions

Public/authenticated:
- `GET /plans`
- `GET /subscriptions/me`
- `GET /subscriptions/me/history`
- `POST /subscriptions/checkout` — mock checkout only; idempotency key.
- `POST /subscriptions/me/cancel`
- `POST /subscriptions/me/repurchase`

Admin:
- `POST /admin/plans`
- `PATCH /admin/plans/:planId`
- `POST /admin/plans/:planId/activate`
- `POST /admin/plans/:planId/deactivate`
- `GET /admin/subscriptions`

## 5. Copy settings and activation

- `GET /copy/settings`
- `PATCH /copy/settings`
- `GET /copy/status`
- `POST /copy/activate` — require explicit confirmation payload and server-side eligibility validation.
- `POST /copy/pause`
- `POST /copy/resume` — revalidate all safety conditions.
- `GET /copy/activity`
- `GET /copy/failures`

Never accept a client request to override subscription eligibility, account balance, or server-computed risk.

## 6. Master trade operations (admin only)

- `POST /admin/master-trades`
- `GET /admin/master-trades`
- `GET /admin/master-trades/:tradeId`
- `POST /admin/master-trades/:tradeId/publish`
- `PATCH /admin/master-trades/:tradeId`
- `POST /admin/master-trades/:tradeId/partial-close`
- `POST /admin/master-trades/:tradeId/close`
- `POST /admin/master-trades/:tradeId/cancel`
- `POST /admin/master-trades/:tradeId/emergency-cancel`

All lifecycle-changing commands require idempotency keys and audit records.

## 7. Follower trading data

- `GET /orders`
- `GET /orders/:orderId`
- `GET /positions`
- `GET /positions/:positionId`
- `GET /trades/history`
- `GET /dashboard/summary`
- `GET /dashboard/performance`

Follower endpoints return only records owned by the authenticated user's simulation account.

## 8. Notifications

- `GET /notifications`
- `PATCH /notifications/:notificationId/read`
- `POST /notifications/read-all`

## 9. Admin operations

- `GET /admin/dashboard`
- `GET /admin/users`
- `GET /admin/users/:userId`
- `PATCH /admin/users/:userId/status`
- `GET /admin/copy-executions`
- `GET /admin/market-data/status`
- `GET /admin/system/health`
- `POST /admin/system/trading-halt`
- `POST /admin/system/trading-resume`
- `GET /admin/audit-logs`

Admin actions require role authorization, reason where appropriate, confirmation for dangerous actions and immutable audit logging.

## 10. Query conventions

- Pagination: `page`, `limit` or cursor pagination.
- Filtering: documented allowlisted filters only.
- Sorting: allowlisted fields and explicit direction.
- Use consistent date formats (ISO 8601 UTC).
- Do not expose arbitrary MongoDB query operators from request parameters.

## 11. Socket.IO events

Authenticated user rooms:
- `notification:new`
- `copy:status`
- `copy:execution`
- `order:updated`
- `position:updated`
- `account:summary`

Admin room:
- `admin:copy-execution`
- `admin:system-status`
- `admin:market-data-status`

Authorize room membership server-side. Events are notifications of committed changes; clients should refetch canonical REST resources when needed.

## 12. API documentation

Publish Swagger/OpenAPI docs for all routes, schemas, auth requirements, status codes and idempotency behavior. Never expose internal admin endpoints without authentication.
