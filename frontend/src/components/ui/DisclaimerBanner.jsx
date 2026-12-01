import { Info } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { DISCLAIMER_TEXT } from '../../lib/constants.js';

/**
 * DisclaimerBanner — the fixed paper-trading disclosure.
 *
 * Rendered by every layout (AppShell, AuthLayout) so no route can omit it.
 * The copy is not configurable: `DISCLAIMER_TEXT` is the approved wording.
 */
export function DisclaimerBanner({ className }) {
  return (
    <div
      role="note"
      aria-label="Paper trading disclosure"
      className={cn(
        'flex items-center justify-center gap-2 border-t border-line bg-surface px-4 py-2 text-center text-xs text-muted',
        className,
      )}
    >
      <Info aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
      <p>{DISCLAIMER_TEXT}</p>
    </div>
  );
}

export default DisclaimerBanner;
