import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { DisclaimerBanner } from '../../components/ui/DisclaimerBanner.jsx';
import { ROUTE_TITLES } from '../../lib/constants.js';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';

/**
 * AppShell — the authenticated application frame.
 *
 * - `lg+`: fixed sidebar, sticky topbar, dense content column.
 * - `< lg`: the sidebar becomes an overlay drawer opened from the topbar; Escape and
 *   overlay clicks close it and focus returns to the menu button.
 * - Every route rendered inside the shell also renders the DisclaimerBanner.
 */
export function AppShell() {
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const drawerRef = useRef(null);

  const title = ROUTE_TITLES[location.pathname] || 'To Gather';

  // Escape closes the drawer; focus returns to the trigger.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    drawerRef.current?.focus();
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    menuButtonRef.current?.focus();
  };

  return (
    <div className="flex min-h-screen flex-col bg-app text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:border focus:border-line focus:bg-surface focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>

      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[var(--tg-sidebar-width)] border-r border-line lg:block">
        <Sidebar />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            aria-hidden="true"
            onClick={closeDrawer}
            className="absolute inset-0 bg-overlay backdrop-blur-sm"
          />
          <div
            id="app-sidebar-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            tabIndex={-1}
            className="absolute inset-y-0 left-0 w-64 max-w-[85vw] border-r border-line bg-surface shadow-xl focus:outline-none"
          >
            <div className="flex h-14 items-center justify-end border-b border-line px-2">
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bullish"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
            <div className="h-[calc(100%-3.5rem)]">
              <Sidebar onNavigate={closeDrawer} />
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex min-h-screen flex-1 flex-col lg:pl-[var(--tg-sidebar-width)]">
        <Topbar
          title={title}
          menuOpen={drawerOpen}
          onToggleMenu={() => setDrawerOpen((open) => !open)}
          menuButtonRef={menuButtonRef}
        />
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
        <DisclaimerBanner />
      </div>
    </div>
  );
}

export default AppShell;
