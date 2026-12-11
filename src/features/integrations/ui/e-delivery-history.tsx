"use client";

import { useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  listEDeliveriesAction,
  refreshEDeliveryAction,
} from "@/features/integrations/api/integrations";
import type { EDeliveryItem } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { toast } from "@/shared/toast";
import { Button } from "@/shared/ui/button";
import { Spinner } from "@/shared/ui/spinner";

type Props = {
  invoiceId: string;
};

export function EDeliveryHistory({ invoiceId }: Props) {
  const t = useTranslations("Registry");
  const [items, setItems] = useState<EDeliveryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, startTransition] = useTransition();

  function load() {
    startTransition(async () => {
      setLoading(true);
      const result = await listEDeliveriesAction({ invoiceId });
      setLoading(false);
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("edeliveryLoadFailed"));
        return;
      }
      setItems(result.data.items);
    });
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoiceId]);

  function refresh(id: string) {
    startTransition(async () => {
      const result = await refreshEDeliveryAction({ deliveryId: id });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("edeliveryRefreshFailed"));
        return;
      }
      setItems((prev) =>
        prev.map((row) => (row.id === id ? result.data! : row)),
      );
      toast.success(t("edeliveryRefreshed"));
    });
  }

  if (loading && items.length === 0) {
    return (
      <div className="mt-4 text-[13px] text-muted-foreground">
        <Spinner size="sm" label={t("edeliveryLoading")} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <p className="mt-3 text-[13px] text-muted-foreground">{t("edeliveryEmpty")}</p>
    );
  }

  return (
    <div className="mt-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[14px] font-medium text-ink">{t("edeliveryTitle")}</h3>
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={load}>
          {t("edeliveryReload")}
        </Button>
      </div>
      <ul className="divide-y divide-border rounded-md border border-border">
        {items.map((row) => (
          <li
            key={row.id}
            className="flex flex-wrap items-start justify-between gap-2 px-3 py-2 text-[13px]"
          >
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium text-ink">
                {row.channel} · {row.status}
                {row.isTest ? ` · ${t("edeliveryTest")}` : ""}
              </p>
              <p className="text-muted-foreground">
                {row.detail || row.errorMessage || "—"}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {new Date(row.createdAt).toLocaleString()}
                {row.externalId ? ` · ${row.externalId}` : ""}
                {row.participantId ? ` · ${row.participantId}` : ""}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => refresh(row.id)}
            >
              {t("edeliveryRefresh")}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
