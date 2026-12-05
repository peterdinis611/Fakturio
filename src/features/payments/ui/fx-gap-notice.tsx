"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/shared/toast";
import {
  refreshFxAction,
  type FxPendingPayment,
} from "@/features/payments/api/payments";
import { Button } from "@/shared/ui/button";
import { actionErrorMessage } from "@/shared/lib/action-utils";

export function FxGapNotice({ payments }: { payments: FxPendingPayment[] }) {
  const t = useTranslations("Payments");
  const [rows, setRows] = useState(payments);
  const [pending, startTransition] = useTransition();

  if (rows.length === 0) return null;

  function refresh() {
    startTransition(async () => {
      const stillPending: FxPendingPayment[] = [];
      for (const row of rows) {
        const result = await refreshFxAction({ id: row.id });
        if (!result?.data) {
          stillPending.push(row);
          toast.error(actionErrorMessage(result ?? {}) ?? t("fxGapStill"));
          continue;
        }
        if (result.data.payment.fxPending || result.data.fxWarning) {
          stillPending.push(result.data.payment);
        }
      }
      setRows(stillPending);
      if (stillPending.length === 0) toast.success(t("fxGapCleared"));
      else toast.error(t("fxGapStill"));
    });
  }

  return (
    <section className="mb-8 border border-rule bg-raised/40 px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[14px] font-medium text-ink">
            {t("fxGapTitle", { count: rows.length })}
          </p>
          <p className="mt-1 max-w-xl text-[13px] text-muted-foreground">
            {t("fxGapBody")}
          </p>
        </div>
        <Button type="button" size="sm" disabled={pending} onClick={refresh}>
          {t("fxGapRefresh")}
        </Button>
      </div>
      <ul className="mt-3 divide-y divide-rule border-t border-rule">
        {rows.map((row) => (
          <li
            key={row.id}
            className="flex items-baseline justify-between gap-3 py-2 text-[13px]"
          >
            <span className="text-ink">
              {row.invoiceNumber ?? row.paidAt}
            </span>
            <span className="money text-muted-foreground">
              {row.amount.toFixed(2)} {row.currency}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
