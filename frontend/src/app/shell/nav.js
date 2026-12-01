import {
  Activity,
  Bell,
  Briefcase,
  Copy,
  CreditCard,
  History,
  LayoutDashboard,
  ListOrdered,
  ScrollText,
  Settings,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';

/**
 * Sidebar navigation. Follower pages come first; admin pages are a separate group so
 * the two audiences are never visually mixed (UI_UX.md §2, §4).
 */
export const NAV_GROUPS = [
  {
    label: 'Follower',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/positions', label: 'Positions', icon: Briefcase },
      { to: '/history', label: 'History', icon: History },
      { to: '/copy', label: 'Copy trading', icon: Copy },
      { to: '/plans', label: 'Plans', icon: CreditCard },
      { to: '/notifications', label: 'Notifications', icon: Bell },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
  {
    label: 'Admin',
    items: [
      { to: '/admin', label: 'Overview', icon: ShieldCheck, end: true },
      { to: '/admin/master-trades', label: 'Master trades', icon: ListOrdered },
      { to: '/admin/users', label: 'Users', icon: Users },
      { to: '/admin/plans', label: 'Plans & subscriptions', icon: Ticket },
      { to: '/admin/monitoring', label: 'Monitoring', icon: Activity },
      { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
    ],
  },
];
