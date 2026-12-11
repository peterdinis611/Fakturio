"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { sendInvoiceEmailAction } from "@/features/emails/api/emails";
import { deleteBulkInvoicesAction } from "@/features/invoices/api/invoices";
import type { InvoiceListItem } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { toast } from "@/shared/toast";
import { Button } from "@/shared/ui/button";

function csvCell(value: string | number) {
  const text = String(value ?? "");
  if (/[;"\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
  return text;
}

function downloadHref(href: string) {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = "";
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function InvoiceBulkBar({
  items,
  onClear,
}: {
  items: InvoiceListItem[];
  onClear: () => void;
}) {
  const t = useTranslations("Invoices");
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (items.length === 0) return null;

  const printable = items.filter(
    (item) => item.status !== "Draft" && item.status !== "Cancelled",
  );
  const remindable = items.filter(
    (item) => item.status === "Issued" || item.status === "Overdue",
  );
  const deletable = items.filter((item) => item.status === "Draft");

  function downloadPdfs() {
    if (printable.length === 0) {
      toast.error(t("bulkPdfNone"));
      return;
    }
    printable.forEach((item, index) => {
      window.setTimeout(() => {
        downloadHref(`/api/pdf/${item.id}?disposition=attachment`);
      }, index * 250);
    });
    toast.success(t("bulkPdfDone", { count: printable.length }));
  }

  function exportCsv() {
    const header = [
      "number",
      "customer",
      "status",
      "issueDate",
      "dueDate",
      "currency",
      "total",
    ];
    const lines = [
      header.join(";"),
      ...items.map((item) =>
        [
          item.number,
          item.customerName,
          item.status,
          item.issueDate,
          item.dueDate,
          item.currency,
          item.total,
        ]
          .map(csvCell)
          .join(";"),
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join("\n")}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "invoices-selection.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function sendReminders() {
    if (remindable.length === 0) {
      toast.error(t("bulkRemindNone"));
      return;
    }
    if (!window.confirm(t("bulkRemindConfirm", { count: remindable.length }))) {
      return;
    }
    startTransition(async () => {
      let sent = 0;
      let failed = 0;
      for (const item of remindable) {
        const result = await sendInvoiceEmailAction({
          id: item.id,
          to: "",
          subject: "",
          message: "",
          attachPdf: true,
          includePublicLink: true,
        });
        if (result?.data) sent += 1;
        else failed += 1;
      }
      toast.success(t("bulkRemindDone", { sent, failed }));
      router.refresh();
    });
  }

  function deleteDrafts() {
    if (deletable.length === 0) {
      toast.error(t("bulkDeleteNone"));
      return;
    }
    if (deletable.length > 50) {
      toast.error(t("bulkDeleteMax"));
      return;
    }
    const skipped = items.length - deletable.length;
    const confirmMessage =
      skipped > 0
        ? t("bulkDeleteConfirmSkipped", {
            count: deletable.length,
            skipped,
          })
        : t("bulkDeleteConfirm", { count: deletable.length });
    if (!window.confirm(confirmMessage)) {
      return;
    }
    startTransition(async () => {
      const result = await deleteBulkInvoicesAction({
        ids: deletable.map((item) => item.id),
      });
      if (!result?.data) {
        toast.error(
          actionErrorMessage(result ?? {}) ?? t("bulkDeleteFailed"),
        );
        return;
      }
      toast.success(
        t("bulkDeleteDone", {
          deleted: result.data.deleted,
          failed: result.data.failed,
        }),
      );
      onClear();
      router.refresh();
    });
  }

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 border border-ink/15 bg-raised px-3 py-2">
      <span className="mr-1 text-[13px] font-medium text-ink">
        {t("bulkSelected", { count: items.length })}
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8"
        disabled={pending}
        onClick={downloadPdfs}
      >
        {t("bulkPdf")}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8"
        disabled={pending}
        onClick={exportCsv}
      >
        {t("bulkExport")}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8"
        disabled={pending}
        onClick={sendReminders}
      >
        {pending ? t("bulkWorking") : t("bulkRemind")}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-8 text-destructive hover:text-destructive"
        disabled={pending}
        onClick={deleteDrafts}
      >
        {t("bulkDelete")}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-8"
        disabled={pending}
        onClick={onClear}
      >
        {t("bulkClear")}
      </Button>
    </div>
  );
}
