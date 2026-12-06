"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "@/shared/toast";
import {
  cancelInvoiceAction,
  convertDocumentAction,
  createCreditNoteAction,
  deleteInvoiceAction,
  duplicateInvoiceAction,
  finalizeProformaAction,
  issueInvoiceAction,
  markPaidAction,
} from "@/features/invoices/api/invoices";
import { SendInvoiceEmailDialog } from "@/features/emails/ui/send-invoice-email-dialog";
import type { Invoice } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { useBusyTransition } from "@/shared/lib/use-busy-transition";
import { createCancelSchema } from "@/entities/invoice/model/schema";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Spinner } from "@/shared/ui/spinner";

type InvoiceActionsProps = {
  invoice: Invoice;
  emailConfigured?: boolean;
};

export function InvoiceActions({
  invoice,
  emailConfigured = false,
}: InvoiceActionsProps) {
  const t = useTranslations("InvoiceDetail");
  const router = useRouter();
  const { pending, run: runBusy } = useBusyTransition();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);

  const pdfInline = `/api/pdf/${invoice.id}?disposition=inline`;
  const pdfDownload = `/api/pdf/${invoice.id}?disposition=attachment`;
  const isdocDownload = `/api/isdoc/${invoice.id}?disposition=attachment`;
  const docType = invoice.documentType ?? "Invoice";

  function run(
    action: () => Promise<{ data?: unknown; serverError?: string; validationErrors?: unknown }>,
    success: string,
  ) {
    runBusy(async () => {
      const result = await action();
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("operationFailed"));
        return;
      }
      toast.success(success);
      router.refresh();
    });
  }

  function handleIssue() {
    run(() => issueInvoiceAction({ id: invoice.id }), t("issued"));
  }

  function handleMarkPaid() {
    run(
      () => markPaidAction({ id: invoice.id }),
      t("markedPaid"),
    );
  }

  function handleDuplicate() {
    runBusy(async () => {
      const result = await duplicateInvoiceAction({ id: invoice.id });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("duplicateFailed"));
        return;
      }
      toast.success(t("duplicated"));
      router.push(`/invoices/${result.data.id}`);
    });
  }

  function handleCreditNote() {
    if (
      !window.confirm(t("creditConfirm", { number: invoice.number }))
    ) {
      return;
    }
    runBusy(async () => {
      const result = await createCreditNoteAction({ id: invoice.id });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("creditFailed"));
        return;
      }
      toast.success(t("creditCreated"));
      router.push(`/invoices/${result.data.id}`);
    });
  }

  function handleFinalizeProforma() {
    if (
      !window.confirm(t("finalizeConfirm", { number: invoice.number }))
    ) {
      return;
    }
    runBusy(async () => {
      const result = await finalizeProformaAction({ id: invoice.id });
      if (!result?.data) {
        toast.error(
          actionErrorMessage(result ?? {}) ?? t("finalizeFailed"),
        );
        return;
      }
      toast.success(t("finalized"));
      router.push(`/invoices/${result.data.id}`);
    });
  }

  function handleSettleAdvance() {
    if (
      !window.confirm(t("settleConfirm", { number: invoice.number }))
    ) {
      return;
    }
    runBusy(async () => {
      const result = await convertDocumentAction({
        id: invoice.id,
        documentType: "Invoice",
      });
      if (!result?.data) {
        toast.error(
          actionErrorMessage(result ?? {}) ?? t("settleFailed"),
        );
        return;
      }
      toast.success(t("settled"));
      router.push(`/invoices/${result.data.id}`);
    });
  }

  function handleDelete() {
    if (!window.confirm(t("deleteDraftConfirm"))) return;
    runBusy(async () => {
      const result = await deleteInvoiceAction({ id: invoice.id });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("deleteFailed"));
        return;
      }
      toast.success(t("deleted"));
      router.push("/invoices");
    });
  }

  function handleCancel() {
    const parsed = createCancelSchema({
      min: t("cancelMin"),
      max: t("cancelMax"),
    }).safeParse({ reason: cancelReason });
    if (!parsed.success) {
      setCancelError(parsed.error.issues[0]?.message ?? t("invalidReason"));
      return;
    }
    setCancelError(null);

    runBusy(async () => {
      const result = await cancelInvoiceAction({
        id: invoice.id,
        reason: parsed.data.reason,
      });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("cancelFailed"));
        return;
      }
      toast.success(t("cancelled"));
      setCancelOpen(false);
      setCancelReason("");
      router.refresh();
    });
  }

  const canIssue = invoice.status === "Draft";
  const canMarkPaid =
    invoice.status === "Issued" || invoice.status === "Overdue";
  const canCancel =
    invoice.status === "Draft" ||
    invoice.status === "Issued" ||
    invoice.status === "Overdue";
  const canDelete = invoice.status === "Draft";
  const canCreditNote =
    docType === "Invoice" &&
    (invoice.status === "Issued" ||
      invoice.status === "Paid" ||
      invoice.status === "Overdue");
  const canFinalizeProforma =
    // Creates AdvanceTaxDocument (daňový doklad k prijatej platbe), not a full FA.
    docType === "Proforma" &&
    (invoice.status === "Issued" ||
      invoice.status === "Paid" ||
      invoice.status === "Overdue");
  const canSettleAdvance =
    docType === "AdvanceTaxDocument" &&
    (invoice.status === "Issued" ||
      invoice.status === "Paid" ||
      invoice.status === "Overdue");
  const canDuplicate = docType !== "CreditNote";
  const showPdf =
    invoice.status !== "Draft" && invoice.status !== "Cancelled";
  const showIsdoc = invoice.status !== "Cancelled";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {canIssue ? (
        <Button type="button" size="sm" disabled={pending} onClick={handleIssue}>
          {t("issue")}
        </Button>
      ) : null}

      {canMarkPaid ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={pending}
          onClick={handleMarkPaid}
        >
          {t("markPaid")}
        </Button>
      ) : null}

      {canCreditNote ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={handleCreditNote}
        >
          {t("creditNote")}
        </Button>
      ) : null}

      {canFinalizeProforma ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={handleFinalizeProforma}
        >
          {t("taxDocument")}
        </Button>
      ) : null}

      {canSettleAdvance ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={handleSettleAdvance}
        >
          {t("settleInvoice")}
        </Button>
      ) : null}

      {canCancel ? (
        <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
          <DialogTrigger asChild>
            <Button type="button" size="sm" variant="outline" disabled={pending}>
              {t("cancelDoc")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{t("cancelDoc")}</DialogTitle>
              <DialogDescription>
                {t("cancelReasonLead", { number: invoice.number })}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cancel-reason">{t("reason")}</Label>
              <Input
                id="cancel-reason"
                value={cancelReason}
                onChange={(e) => {
                  setCancelReason(e.target.value);
                  if (cancelError) setCancelError(null);
                }}
                placeholder={t("reasonPlaceholder")}
                aria-invalid={!!cancelError}
              />
              {cancelError ? (
                <p className="text-xs text-destructive">{cancelError}</p>
              ) : null}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="destructive"
                disabled={pending}
                onClick={handleCancel}
              >
                {t("confirmCancel")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      {canDuplicate ? (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={handleDuplicate}
        >
          {t("duplicate")}
        </Button>
      ) : null}

      {canDelete ? (
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={handleDelete}
        >
          {t("delete")}
        </Button>
      ) : null}

      {showPdf ? (
        <>
          <SendInvoiceEmailDialog
            invoice={invoice}
            emailConfigured={emailConfigured}
          />
          <Button type="button" size="sm" variant="ghost" asChild>
            <Link href={pdfInline} target="_blank" rel="noopener noreferrer">
              {t("pdfPreview")}
            </Link>
          </Button>
          <Button type="button" size="sm" variant="ghost" asChild>
            <a href={pdfDownload} download>
              {t("downloadPdf")}
            </a>
          </Button>
        </>
      ) : null}
      {showIsdoc ? (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          asChild
          title={t("isdocTitle")}
        >
          <a href={isdocDownload} download>
            {invoice.status === "Draft" ? t("isdocPreview") : t("isdocDownload")}
          </a>
        </Button>
      ) : null}
      {pending ? (
        <span className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <Spinner size="sm" label={t("pending")} />
          {t("pending")}…
        </span>
      ) : null}
    </div>
  );
}
