"use client";

import { Building2, Check, ChevronsUpDown } from "@/shared/icons";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { switchCompanyAction } from "@/features/auth/api/auth";
import type { CompanyMembership } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { toast } from "@/shared/toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { cn } from "@/shared/lib/utils";

type Props = {
  companyName?: string;
  activeCompanyId?: string;
  companies: CompanyMembership[];
};

export function CompanySwitcher({
  companyName,
  activeCompanyId,
  companies,
}: Props) {
  const t = useTranslations("CompanySwitcher");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const label = companyName?.trim() || t("unnamed");
  const multi = companies.length > 1;

  if (!multi) {
    return (
      <p className="mt-1.5 truncate pl-[1.95rem] text-[11px] leading-snug text-muted-foreground">
        {label}
      </p>
    );
  }

  function switchTo(companyId: string) {
    if (companyId === activeCompanyId || pending) return;
    startTransition(async () => {
      const result = await switchCompanyAction({ companyId });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("switchFailed"));
        return;
      }
      toast.success(t("switched"));
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={pending}
          className={cn(
            "mt-1.5 flex w-full min-w-0 items-center gap-1 rounded-[3px] pl-[1.95rem] pr-1 text-left",
            "text-[11px] leading-snug text-muted-foreground",
            "outline-none transition-colors hover:text-ink",
            "focus-visible:ring-2 focus-visible:ring-ink/20",
            "disabled:opacity-60",
          )}
          aria-label={t("switchAria")}
          data-tour="company-switcher"
        >
          <span className="min-w-0 flex-1 truncate">{label}</span>
          <ChevronsUpDown className="size-3 shrink-0 opacity-60" aria-hidden />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-[12rem]">
        <DropdownMenuLabel className="text-[11px] font-normal text-muted-foreground">
          {t("title")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {companies.map((c) => {
          const active = c.companyId === activeCompanyId;
          const name = c.name?.trim() || t("unnamed");
          return (
            <DropdownMenuItem
              key={c.companyId}
              disabled={pending || active}
              onClick={() => switchTo(c.companyId)}
              className="gap-2"
            >
              <Building2 className="size-3.5 shrink-0 opacity-60" aria-hidden />
              <span className="min-w-0 flex-1 truncate">
                <span className="block truncate text-[13px]">{name}</span>
                <span className="block text-[10px] text-muted-foreground">
                  {c.isOwner ? t("owner") : c.role}
                </span>
              </span>
              {active ? (
                <Check className="size-3.5 shrink-0 text-ink" aria-hidden />
              ) : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
