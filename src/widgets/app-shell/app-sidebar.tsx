"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, Menu, X } from "@/shared/icons";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { NAV_MORE_OPEN_EVENT } from "@/features/product-tour/storage";
import { NotificationBell } from "@/features/notifications/ui/notification-bell";
import { NavLink } from "@/widgets/app-shell/nav-link";
import { SidebarAccount } from "@/widgets/app-shell/sidebar-account";
import { CompanySwitcher } from "@/widgets/app-shell/company-switcher";
import { BrandLockup } from "@/shared/brand/brand-lockup";
import { LocaleSwitcher } from "@/shared/i18n/ui/locale-switcher";
import { Link, usePathname } from "@/i18n/navigation";
import type { CompanyMembership } from "@/shared/api/types";
import { NAV_CATALOG } from "@/shared/sidebar/nav-catalog";
import {
  groupVisibleNav,
  visibleNavKeys,
  type NavItemKey,
} from "@/shared/sidebar/layout";
import { useSidebarPrefs } from "@/shared/sidebar/prefs";
import { cn } from "@/shared/lib/utils";

function isNavActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavItemLink({
  itemKey,
  pathname,
  onNavigate,
}: {
  itemKey: NavItemKey;
  pathname: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations("Nav");
  const item = NAV_CATALOG[itemKey];
  const active = isNavActive(pathname, item.href);
  const Icon = item.icon;

  return (
    <NavLink
      href={item.href}
      onClick={onNavigate}
      active={active}
      data-tour={`nav-${itemKey}`}
      className={cn(
        "flex h-9 items-center gap-2.5 px-2.5 text-[14px] transition-colors duration-150",
        active
          ? "bg-active font-medium text-ink"
          : "text-muted-foreground hover:bg-raised/80 hover:text-ink",
      )}
    >
      {active ? (
        <span aria-hidden className="absolute inset-y-1.5 left-0 w-0.5 bg-ink" />
      ) : null}
      <Icon className="size-4 shrink-0 opacity-70" strokeWidth={1.5} />
      {t(itemKey)}
    </NavLink>
  );
}

function NavLinks({
  pathname,
  onNavigate,
  isAdmin,
}: {
  pathname: string;
  onNavigate?: () => void;
  isAdmin?: boolean;
}) {
  const t = useTranslations("Nav");
  const { layout } = useSidebarPrefs();
  const grouped = groupVisibleNav(visibleNavKeys(layout, Boolean(isAdmin)));
  const moreActive = grouped.more.some((key) =>
    isNavActive(pathname, NAV_CATALOG[key].href),
  );
  const [moreCollapsed, setMoreCollapsed] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const moreOpen = tourOpen || moreActive || !moreCollapsed;

  useEffect(() => {
    const open = () => setTourOpen(true);
    window.addEventListener(NAV_MORE_OPEN_EVENT, open);
    return () => window.removeEventListener(NAV_MORE_OPEN_EVENT, open);
  }, []);

  return (
    <nav className="flex min-h-0 flex-1 flex-col gap-px overflow-y-auto px-2 pb-2">
      <p className="px-2.5 pt-2 pb-1 text-[10px] font-medium tracking-[0.16em] text-faint uppercase">
        {t("groupWork")}
      </p>
      {grouped.work.map((key) => (
        <NavItemLink
          key={key}
          itemKey={key}
          pathname={pathname}
          onNavigate={onNavigate}
        />
      ))}

      {grouped.more.length > 0 ? (
        <>
          <button
            type="button"
            className="mt-3 flex h-8 items-center justify-between px-2.5 text-[10px] font-medium tracking-[0.16em] text-faint uppercase hover:text-ink"
            aria-expanded={moreOpen}
            onClick={() => {
              setTourOpen(false);
              setMoreCollapsed(moreOpen);
            }}
          >
            {t("groupMore")}
            <ChevronDown
              aria-hidden
              className={cn(
                "size-3 transition-transform duration-200",
                moreOpen ? "rotate-180" : "rotate-0",
              )}
              strokeWidth={1.5}
            />
          </button>
          {moreOpen
            ? grouped.more.map((key) => (
                <NavItemLink
                  key={key}
                  itemKey={key}
                  pathname={pathname}
                  onNavigate={onNavigate}
                />
              ))
            : null}
        </>
      ) : null}

      {grouped.pinned.length > 0 ? (
        <div className="mt-2 border-t border-sidebar-border pt-2">
          {grouped.pinned.map((key) => (
            <NavItemLink
              key={key}
              itemKey={key}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      ) : null}
    </nav>
  );
}

function BrandHeader({
  companyName,
  activeCompanyId,
  companies,
  showBell = true,
}: {
  companyName?: string;
  activeCompanyId?: string;
  companies: CompanyMembership[];
  /** False in the mobile drawer — sticky header already has a bell. */
  showBell?: boolean;
}) {
  return (
    <div className="border-b border-sidebar-border px-3 py-3.5" data-tour="brand">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 overflow-hidden">
          <Link
            href="/dashboard"
            className="block rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ink/25"
          >
            <BrandLockup markSize="md" markVariant="solid" />
          </Link>
          {companyName || companies.length > 0 ? (
            <CompanySwitcher
              companyName={companyName}
              activeCompanyId={activeCompanyId}
              companies={companies}
            />
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <LocaleSwitcher trigger="icon" align="end" side="bottom" />
          {showBell ? <NotificationBell /> : null}
        </div>
      </div>
    </div>
  );
}

export function AppSidebar({
  companyName,
  activeCompanyId,
  companies = [],
  userEmail,
  isAdmin,
}: {
  companyName?: string;
  activeCompanyId?: string;
  companies?: CompanyMembership[];
  userEmail?: string | null;
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const tc = useTranslations("Common");
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();

  return (
    <>
      <div className="sticky top-0 z-40 flex h-12 items-center justify-between gap-2 border-b border-sidebar-border bg-sidebar px-3 md:hidden">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2 text-ink">
          <BrandLockup
            markSize="sm"
            markVariant="solid"
            wordmarkClassName="truncate text-[15px]"
          />
        </Link>
        <div className="flex shrink-0 items-center gap-1.5">
          <LocaleSwitcher trigger="icon" align="end" side="bottom" />
          <NotificationBell />
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-[3px] border border-transparent text-muted-foreground hover:border-sidebar-border hover:bg-raised hover:text-ink"
            aria-expanded={open}
            aria-label={open ? tc("closeMenu") : tc("openMenu")}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-50 md:hidden"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <button
              type="button"
              className="absolute inset-0 bg-ink/25"
              aria-label={tc("closeMenu")}
              onClick={() => setOpen(false)}
            />
            <motion.aside
              className="absolute inset-y-0 left-0 flex w-[min(100%,14rem)] flex-col border-r border-sidebar-border bg-sidebar"
              initial={reduce ? false : { x: -20 }}
              animate={{ x: 0 }}
              exit={{ x: -20 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            >
              <BrandHeader
                companyName={companyName}
                activeCompanyId={activeCompanyId}
                companies={companies}
                showBell={false}
              />
              <NavLinks
                pathname={pathname}
                onNavigate={() => setOpen(false)}
                isAdmin={isAdmin}
              />
              <div className="mt-auto">
                <SidebarAccount email={userEmail} />
              </div>
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <aside className="sticky top-0 hidden h-svh w-[var(--sidebar-width)] shrink-0 flex-col border-r border-sidebar-border bg-sidebar md:flex">
        <BrandHeader
          companyName={companyName}
          activeCompanyId={activeCompanyId}
          companies={companies}
        />
        <NavLinks pathname={pathname} isAdmin={isAdmin} />
        <div className="mt-auto">
          <SidebarAccount email={userEmail} />
        </div>
      </aside>
    </>
  );
}
