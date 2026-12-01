import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { Card } from './Card.jsx';
import { SimulatedBadge } from './Badge.jsx';

const TRENDS = {
  up: { Icon: TrendingUp, text: 'text-bullish', sr: 'Increase' },
  down: { Icon: TrendingDown, text: 'text-bearish', sr: 'Decrease' },
  flat: { Icon: Minus, text: 'text-muted', sr: 'No change' },
};

function inferTrend(delta) {
  if (typeof delta !== 'string' || delta.trim() === '') return 'flat';
  if (delta.trim().startsWith('-')) return 'down';
  if (delta.trim().startsWith('+')) return 'up';
  return 'flat';
}

/**
 * StatCard — a single headline figure (balance, equity, P/L, ROI, win rate).
 *
 * The `value` must already be formatted by `lib/format.js` — never hardcode metrics here.
 * `delta` must carry its sign (e.g. "+1.23%") and `deltaLabel` names the basis
 * (e.g. "since open"). Direction is conveyed by sign, icon AND screen-reader word,
 * never by color alone (UI_UX.md §1).
 */
export function StatCard({
  label,
  value,
  delta = null,
  deltaLabel = null,
  trend,
  simulated = false,
  glow = false,
  footer = null,
  className,
}) {
  const direction = TRENDS[trend] ? trend : inferTrend(delta);
  const { Icon, text, sr } = TRENDS[direction];

  return (
    <Card glow={glow} className={cn('flex flex-col justify-between', className)}>
      <div>
        <div className="flex items-start justify-between gap-2">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</p>
          {simulated ? <SimulatedBadge /> : null}
        </div>
        <p className="tg-tabular mt-2 break-words text-2xl font-semibold leading-tight text-ink">
          {value}
        </p>
        {delta ? (
          <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs">
            <Icon aria-hidden="true" className={cn('h-3.5 w-3.5 shrink-0', text)} />
            <span className={cn('tg-tabular font-medium', text)}>{delta}</span>
            <span className="sr-only">{sr}</span>
            {deltaLabel ? <span className="text-muted">{deltaLabel}</span> : null}
          </p>
        ) : null}
      </div>
      {footer ? (
        <div className="mt-4 border-t border-line pt-3 text-xs text-muted">{footer}</div>
      ) : null}
    </Card>
  );
}

export default StatCard;
