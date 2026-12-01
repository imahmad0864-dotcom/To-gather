import { forwardRef } from 'react';
import { cn } from '../../lib/cn.js';

/**
 * Card — the surface primitive (`bg-surface`, 1px `border-line`).
 * `glow` adds the portfolio radial glow (UI_UX.md §1) via the `tg-radial-glow` token utility.
 * `as` lets callers render semantic elements (`section`, `article`, `li`).
 */
export const Card = forwardRef(function Card(
  { as: Component = 'div', glow = false, padded = true, className, children, ...rest },
  ref,
) {
  return (
    <Component
      ref={ref}
      className={cn(
        'rounded-xl border border-line bg-surface',
        padded && 'p-4 sm:p-5',
        glow && 'tg-radial-glow',
        className,
      )}
      {...rest}
    >
      {children}
    </Component>
  );
});

export function CardHeader({ title, description, actions = null, className }) {
  return (
    <div className={cn('mb-4 flex flex-wrap items-start justify-between gap-3', className)}>
      <div>
        <h2 className="text-sm font-semibold text-ink">{title}</h2>
        {description ? <p className="mt-1 text-xs text-muted">{description}</p> : null}
      </div>
      {actions}
    </div>
  );
}

export default Card;
