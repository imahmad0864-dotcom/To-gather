import { cn } from '../../lib/cn.js';

const TONES = {
  neutral: 'border-line bg-app text-muted',
  positive: 'border-bullish bg-app text-bullish',
  negative: 'border-bearish bg-app text-bearish',
  warning: 'border-bearish bg-app text-bearish',
  info: 'border-glow bg-app text-bullish',
};

/**
 * Badge — status marker. The visible text ALWAYS states the status, so the badge never
 * communicates by color alone (UI_UX.md §1, §7); the dot is decorative.
 */
export function Badge({ tone = 'neutral', children, className, title }) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-5',
        TONES[tone] || TONES.neutral,
        className,
      )}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
      <span>{children}</span>
    </span>
  );
}

/** Always-visible "simulated" marker for account, order, fill and P/L contexts. */
export function SimulatedBadge({ className, label = 'Simulated' }) {
  return (
    <Badge tone="info" className={cn('uppercase tracking-wide', className)}>
      {label}
    </Badge>
  );
}

export default Badge;
