"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { sendPeppolAction } from "@/features/integrations/api/integrations";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { toast } from "@/shared/toast";
import { Button } from "@/shared/ui/button";
import { Spinner } from "@/shared/ui/spinner";

type Props = {
  invoiceId: string;
  disabled?: boolean;
};

export function PeppolSendButton({ invoiceId, disabled }: Props) {
  const t = useTranslations("Registry");
  const [pending, startTransition] = useTransition();

  function run() {
    startTransition(async () => {
      const result = await sendPeppolAction({ invoiceId });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("peppolSendFailed"));
        return;
      }
      if (result.data.notImplemented) {
        toast.error(t("peppolSendNotReady"));
        return;
      }
      toast.success(
        t("peppolSendOk", { mode: result.data.data.mode || "sandbox" }),
      );
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending || disabled}
      onClick={run}
    >
      {pending ? (
        <Spinner size="sm" label={t("peppolSending")} />
      ) : (
        t("peppolSend")
      )}
    </Button>
  );
}
