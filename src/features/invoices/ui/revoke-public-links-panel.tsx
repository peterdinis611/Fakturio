"use client";

import { useState, useTransition } from "react";
import { Unlink } from "@/shared/icons";
import { useTranslations } from "next-intl";
import { toast } from "@/shared/toast";
import { revokeAllPublicLinksAction } from "@/features/invoices/api/public";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { Button } from "@/shared/ui/button";

export function RevokePublicLinksPanel() {
  const t = useTranslations("PublicLink");
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  function revokeAll() {
    startTransition(async () => {
      const result = await revokeAllPublicLinksAction();
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("revokeAllFailed"));
        return;
      }
      toast.success(
        t("revokeAllDone", { count: result.data.revokedCount }),
      );
      setConfirmOpen(false);
    });
  }

  return (
    <div className="space-y-3 rounded-[6px] border border-border bg-surface px-4 py-4">
      <div>
        <h2 className="text-[15px] font-medium text-ink">{t("revokeAllTitle")}</h2>
        <p className="mt-1 text-[12px] text-muted-foreground">
          {t("revokeAllHint")}
        </p>
      </div>

      {!confirmOpen ? (
        <Button
          type="button"
          variant="outline"
          onClick={() => setConfirmOpen(true)}
        >
          <Unlink className="size-3.5" aria-hidden />
          {t("revokeAll")}
        </Button>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={revokeAll}
          >
            {pending ? t("revokeAllPending") : t("revokeAllConfirm")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => setConfirmOpen(false)}
          >
            {t("revokeAllCancel")}
          </Button>
        </div>
      )}
    </div>
  );
}
