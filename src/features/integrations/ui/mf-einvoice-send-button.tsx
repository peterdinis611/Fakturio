"use client";

import { useTranslations } from "next-intl";
import { sendMfEinvoiceAction } from "@/features/integrations/api/integrations";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { useBusyTransition } from "@/shared/lib/use-busy-transition";
import { toast } from "@/shared/toast";
import { Button } from "@/shared/ui/button";
import { Spinner } from "@/shared/ui/spinner";

type Props = {
  invoiceId: string;
  disabled?: boolean;
  test?: boolean;
};

export function MfEinvoiceSendButton({ invoiceId, disabled, test }: Props) {
  const t = useTranslations("Registry");
  const { pending, run } = useBusyTransition();

  function onClick() {
    run(async () => {
      const result = await sendMfEinvoiceAction({ invoiceId, test: !!test });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("mfSendFailed"));
        return;
      }
      toast.success(
        t("mfSendOk", {
          mode: result.data.mode || (test ? "mf-test" : "mf"),
        }),
      );
    });
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pending || disabled}
      onClick={onClick}
    >
      {pending ? (
        <Spinner size="sm" label={t("mfSending")} />
      ) : test ? (
        t("mfSendTest")
      ) : (
        t("mfSend")
      )}
    </Button>
  );
}
