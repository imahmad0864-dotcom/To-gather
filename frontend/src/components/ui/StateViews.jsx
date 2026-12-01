import { AlertTriangle, Inbox, Loader2, PauseCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { PAUSE_REASON_LABELS } from '../../lib/constants.js';
import { Button } from './Button.jsx';

/**
 * Shared data-state views (UI_UX.md §2, §7). Every page that loads data must use these
 * instead of inventing ad-hoc states:
 *
 *   Loading       role="status", polite announcement, no layout jump
 *   EmptyState    explains "nothing here yet", optional call to action
 *   ErrorState    role="alert" + retry affordance
 *   StaleBanner   warns that market data may be stale, with the data timestamp
 *   PausedNotice  copy paused WITH the specific reason (specs/TRADING_RULES.md §8)
 */

export function Loading({ label = 'Loading…', className }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('flex items-center justify-center gap-2 py-10 text-sm text-muted', className)}
    >
      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-bullish" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  title = 'Nothing here yet',
  description = null,
  action = null,
  icon: Icon = Inbox,
  className,
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-line px-6 py-10 text-center',
        className,
      )}
    >
      <Icon aria-hidden="true" className="h-5 w-5 text-muted" />
      <p className="text-sm font-medium text-ink">{title}</p>
      {description ? <p className="max-w-md text-xs text-muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message = null,
  onRetry = null,
  retryLabel = 'Try again',
  className,
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-xl border border-bearish px-6 py-10 text-center',
        className,
      )}
    >
      <ShieldAlert aria-hidden="true" className="h-5 w-5 text-bearish" />
      <p className="text-sm font-medium text-ink">{title}</p>
      {message ? <p className="max-w-md text-xs text-muted">{message}</p> : null}
      {onRetry ? (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          className="mt-2"
          leftIcon={<RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />}
        >
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}

export function StaleBanner({
  updatedAt = null,
  message = 'Market data may be stale. Prices and valuations can differ from the latest quote.',
  className,
}) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-2 rounded-lg border border-bearish px-3 py-2 text-xs',
        className,
      )}
    >
      <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-bearish" />
      <p className="text-muted">
        <span className="font-semibold text-bearish">Stale data. </span>
        {message}
        {updatedAt ? <span className="tg-tabular"> Last update: {updatedAt}.</span> : null}
      </p>
    </div>
  );
}

export function PausedNotice({
  reason,
  reasonLabel = null,
  detail = null,
  action = null,
  className,
}) {
  const label = reasonLabel || PAUSE_REASON_LABELS[reason] || reason || 'Unknown reason';
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col gap-2 rounded-lg border border-bearish bg-surface px-3 py-2 text-xs sm:flex-row sm:items-start sm:justify-between',
        className,
      )}
    >
      <div className="flex items-start gap-2">
        <PauseCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-bearish" />
        <p className="text-muted">
          <span className="font-semibold text-ink">Copying paused — {label}. </span>
          {detail || 'New copied entries are blocked until copying is resumed.'}
          {reason ? <span className="tg-tabular text-muted"> Reason code: {reason}.</span> : null}
        </p>
      </div>
      {action}
    </div>
  );
}

export default Loading;
