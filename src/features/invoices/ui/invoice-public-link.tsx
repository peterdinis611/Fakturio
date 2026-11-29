"use client";

import { useState, useTransition } from "react";
import { Copy, Link2, RotateCcw } from "@/shared/icons";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "@/shared/toast";
import {
  rotateInvoicePublicLinkAction,
  setInvoicePublicLinkAction,
} from "@/features/invoices/api/public";
import type { PublicLink } from "@/shared/api/types";
import type { InvoiceStatus } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { cn } from "@/shared/lib/utils";
import type { AppLocale } from "@/i18n/routing";

const TTL_OPTIONS = [7, 30, 90, 365] as const;

type Props = {
  invoiceId: string;
  invoiceStatus: InvoiceStatus;
  initial: PublicLink;
};

export function InvoicePublicLink({ invoiceId, invoiceStatus, initial }: Props) {
  const locale = useLocale() as AppLocale;
  const t = useTranslations("PublicLink");
  const [pending, startTransition] = useTransition();
  const [link, setLink] = useState(initial);
  const [ttlDays, setTtlDays] = useState<number>(90);

  const canEnable =
    invoiceStatus !== "Draft" && invoiceStatus !== "Cancelled";

  function publicUrl(): string | null {
    if (!link.enabled || !link.token) return null;
    if (typeof window === "undefined") return null;
    return `${window.location.origin}/${locale}/p/${link.token}`;
  }

  function toggle(enabled: boolean) {
    startTransition(async () => {
      const result = await setInvoicePublicLinkAction({
        id: invoiceId,
        enabled,
        expiresInDays: enabled ? ttlDays : undefined,
      });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("saveFailed"));
        return;
      }
      setLink(result.data);
      toast.success(enabled ? t("enabled") : t("disabled"));
    });
  }

  function applyTtl(days: number) {
    setTtlDays(days);
    if (!link.enabled) return;
    startTransition(async () => {
      const result = await setInvoicePublicLinkAction({
        id: invoiceId,
        enabled: true,
        expiresInDays: days,
      });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("saveFailed"));
        return;
      }
      setLink(result.data);
      toast.success(t("ttlUpdated"));
    });
  }

  async function copyUrl() {
    const url = publicUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  }

  function rotateToken() {
    if (!window.confirm(t("rotateConfirm"))) return;
    startTransition(async () => {
      const result = await rotateInvoicePublicLinkAction({ id: invoiceId });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("rotateFailed"));
        return;
      }
      setLink(result.data);
      toast.success(t("rotated"));
    });
  }

  if (!canEnable) return null;

  return (
    <div className="panel space-y-3 px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link2 aria-hidden className="size-4 text-muted-foreground" />
            <h2 className="text-[14px] font-medium text-ink">{t("title")}</h2>
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <CardToggle
          id="public-link"
          checked={link.enabled}
          disabled={pending}
          onCheckedChange={toggle}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor="public-link-ttl" className="text-[12px] text-muted-foreground">
          {t("ttlLabel")}
        </Label>
        <select
          id="public-link-ttl"
          className="h-8 rounded-[4px] border border-border bg-raised px-2 text-[12px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
          value={ttlDays}
          disabled={pending}
          onChange={(e) => applyTtl(Number(e.target.value))}
        >
          {TTL_OPTIONS.map((d) => (
            <option key={d} value={d}>
              {t("ttlDays", { days: d })}
            </option>
          ))}
        </select>
      </div>

      {link.enabled && link.token ? (
        <div className="space-y-2 border-t border-rule pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <code
              className={cn(
                "data-num min-w-0 flex-1 truncate rounded-[4px] bg-raised px-2 py-1.5 text-[12px]",
              )}
            >
              {publicUrl() ?? `/${locale}${link.publicPath ?? `/p/${link.token}`}`}
            </code>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={copyUrl}
            >
              <Copy className="size-3.5" aria-hidden />
              {t("copy")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={rotateToken}
            >
              <RotateCcw className="size-3.5" aria-hidden />
              {t("rotate")}
            </Button>
          </div>
          <p className="text-[12px] text-muted-foreground">
            {link.expiresAt
              ? t("expires", {
                  date: new Date(link.expiresAt).toLocaleDateString(locale),
                })
              : t("noExpiry")}
            {typeof link.viewCount === "number"
              ? ` · ${t("views", { count: link.viewCount })}`
              : null}
            {link.lastViewedAt
              ? ` · ${t("lastViewed", {
                  date: new Date(link.lastViewedAt).toLocaleString(locale),
                })}`
              : null}
          </p>
        </div>
      ) : null}
    </div>
  );
}

function CardToggle({
  id,
  checked,
  disabled,
  onCheckedChange,
}: {
  id: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (next: boolean) => void;
}) {
  const t = useTranslations("PublicLink");
  return (
    <div className="flex items-center gap-2">
      <Switch
        id={id}
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
      />
      <Label htmlFor={id} className="sr-only">
        {t("title")}
      </Label>
    </div>
  );
}
