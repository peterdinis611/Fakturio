import {
  BarChart3,
  Bell,
  BookOpen,
  FileText,
  LayoutDashboard,
  NotebookPen,
  Receipt,
  Repeat,
  ScrollText,
  Search,
  Settings,
  Shield,
  UserRound,
  Users,
  Wallet,
  type PulsoIcon,
} from "@/shared/icons";
import type { NavItemKey } from "@/shared/sidebar/layout";

export const NAV_CATALOG: Record<
  NavItemKey,
  { href: string; icon: PulsoIcon }
> = {
  dashboard: { href: "/dashboard", icon: LayoutDashboard },
  admin: { href: "/admin", icon: Shield },
  invoices: { href: "/invoices", icon: FileText },
  expenses: { href: "/expenses", icon: Receipt },
  customers: { href: "/customers", icon: Users },
  services: { href: "/services", icon: BookOpen },
  recurring: { href: "/recurring", icon: Repeat },
  notes: { href: "/notes", icon: NotebookPen },
  payments: { href: "/payments/import", icon: Wallet },
  reminders: { href: "/reminders", icon: Bell },
  logs: { href: "/logs", icon: ScrollText },
  reports: { href: "/reports", icon: BarChart3 },
  search: { href: "/search", icon: Search },
  profile: { href: "/profile", icon: UserRound },
  settings: { href: "/settings", icon: Settings },
};
