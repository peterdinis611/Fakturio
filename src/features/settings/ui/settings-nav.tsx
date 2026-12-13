"use client";

import {
  Bell,
  Building2,
  CalendarClock,
  Keyboard,
  Mail,
  Palette,
} from "@/shared/icons";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/shared/lib/utils";

const tabs = [
  { href: "/settings/company", labelKey: "navCompany", icon: Building2 },
  { href: "/settings/appearance", labelKey: "navAppearance", icon: Palette },
  {
    href: "/settings/notifications",
    labelKey: "navNotifications",
    icon: Bell,
  },
  {
    href: "/settings/email-templates",
    labelKey: "navEmailTemplates",
    icon: Mail,
  },
  {
    href: "/settings/email-templates",
    labelKey: "navEmailTemplates",
    icon: Mail,
  },
  { href: "/settings/shortcuts", labelKey: "navShortcuts", icon: Keyboard },
  { href: "/settings/jobs", labelKey: "navAutomation", icon: CalendarClock },
] as const;

export function SettingsNav() {
  const pathname = usePathname();
  const t = useTranslations("Settings");

  return (
    <nav
      aria-label={t("navAria")}
      className="mb-6 grid grid-cols-2 gap-1 rounded-[6px] border border-border bg-raised/35 p-1 sm:grid-cols-3 lg:grid-cols-6"
    >
      {tabs.map((tab) => {
        const active =
          pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        const Icon = tab.icon;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-[4px] px-2 py-2 text-[13px] transition-colors sm:px-3",
              active
                ? "bg-surface font-medium text-ink shadow-sm ring-1 ring-border"
                : "text-muted-foreground hover:bg-surface/60 hover:text-ink",
            )}
          >
            <Icon className="size-3.5 opacity-70" aria-hidden />
            {t(tab.labelKey)}
          </Link>
        );
      })}
    </nav>
  );
}
