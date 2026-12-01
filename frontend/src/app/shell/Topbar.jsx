import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ChevronDown, Menu, UserRound } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { SimulatedBadge } from '../../components/ui/Badge.jsx';

const iconButton =
  'inline-flex h-9 w-9 items-center justify-center rounded-md border border-line text-muted transition-colors hover:text-ink ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bullish';

/**
 * Topbar — mobile menu button, page title, simulated marker, notifications access and
 * the account menu. The account menu is a disclosure (aria-expanded + aria-controls)
 * that closes on Escape and on outside click. Sign out stays a disabled placeholder
 * until authentication exists (FE-101).
 */
export function Topbar({ title, menuOpen = false, onToggleMenu, menuButtonRef = null }) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [userMenuOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-app px-4 sm:px-6">
      <button
        ref={menuButtonRef}
        type="button"
        onClick={onToggleMenu}
        aria-expanded={menuOpen}
        aria-controls="app-sidebar-drawer"
        aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
        className={cn(iconButton, 'lg:hidden')}
      >
        <Menu aria-hidden="true" className="h-4 w-4" />
      </button>

      <h1 className="min-w-0 flex-1 truncate text-base font-semibold text-ink">{title}</h1>

      <SimulatedBadge className="hidden sm:inline-flex" />

      <Link to="/notifications" aria-label="Notifications" className={iconButton}>
        <Bell aria-hidden="true" className="h-4 w-4" />
      </Link>

      <div ref={userMenuRef} className="relative">
        <button
          type="button"
          onClick={() => setUserMenuOpen((open) => !open)}
          aria-expanded={userMenuOpen}
          aria-controls="user-menu"
          aria-haspopup="true"
          className={cn(iconButton, 'gap-1 px-2')}
        >
          <UserRound aria-hidden="true" className="h-4 w-4" />
          <ChevronDown aria-hidden="true" className="h-3 w-3" />
          <span className="sr-only">Account menu</span>
        </button>
        {userMenuOpen ? (
          <div
            id="user-menu"
            className="absolute right-0 z-40 mt-2 w-48 rounded-lg border border-line bg-surface p-1 shadow-xl"
          >
            <Link
              to="/settings"
              onClick={() => setUserMenuOpen(false)}
              className="block rounded-md px-3 py-2 text-sm text-ink hover:bg-app focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bullish"
            >
              Settings
            </Link>
            <button
              type="button"
              disabled
              title="Sign out becomes available with authentication (FE-101)"
              className="block w-full rounded-md px-3 py-2 text-left text-sm text-muted opacity-60"
            >
              Sign out
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}

export default Topbar;
