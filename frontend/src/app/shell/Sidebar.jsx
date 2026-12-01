import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/cn.js';
import { NAV_GROUPS } from './nav.js';

const linkClasses = ({ isActive }) =>
  cn(
    'flex items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bullish',
    isActive
      ? 'bg-app font-medium text-ink shadow-[inset_2px_0_0_var(--tg-bullish)]'
      : 'text-muted hover:text-ink',
  );

/**
 * Sidebar — grouped navigation ("Follower" and "Admin") shared by the desktop fixed rail
 * and the mobile drawer. `onNavigate` lets the drawer close itself after navigation.
 */
export function Sidebar({ onNavigate, className }) {
  return (
    <div className={cn('flex h-full w-full flex-col bg-surface', className)}>
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-4">
        <span className="text-sm font-semibold tracking-tight text-ink">To Gather</span>
        <span className="text-[10px] uppercase tracking-widest text-muted">Simulated</span>
      </div>
      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2 py-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mb-4 last:mb-0">
            <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-widest text-muted">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink to={to} end={end} onClick={onNavigate} className={linkClasses}>
                    <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <p className="shrink-0 border-t border-line px-4 py-3 text-[10px] leading-relaxed text-muted">
        Simulated account · stocks and ETFs only
      </p>
    </div>
  );
}

export default Sidebar;
