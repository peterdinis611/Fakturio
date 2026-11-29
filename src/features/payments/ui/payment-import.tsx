"use client";

import { useMemo, useState, useTransition } from "react";
import { FileSpreadsheet, PencilLine } from "@/shared/icons";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { toast } from "@/shared/toast";
import {
  confirmPaymentImportAction,
  previewFioPaymentImportAction,
  previewPaymentImportAction,
  previewPsd2PaymentImportAction,
} from "@/features/payments/api/payments";
import { CsvUploader } from "@/features/payments/ui/csv-uploader";
import { CsvEditorDialog } from "@/widgets/preview/csv-editor-dialog";
import { countCsvDataRows } from "@/widgets/preview/csv-sheet";
import { VirtualList } from "@/shared/ui/virtual-list";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Checkbox } from "@/shared/ui/checkbox";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Separator } from "@/shared/ui/separator";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import type {
  PaymentImportPreviewResponse,
  PaymentImportRowResult,
} from "@/shared/api/types";
import { formatMoney } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import type { AppLocale } from "@/i18n/routing";

function defaultFioFrom(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function PaymentImportPanel() {
  const t = useTranslations("Payments");
  const tv = useTranslations("CsvViewer");
  const tc = useTranslations("Common");
  const locale = useLocale() as AppLocale;
  const [pending, startTransition] = useTransition();
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [fioFrom, setFioFrom] = useState(defaultFioFrom);
  const [fioTo, setFioTo] = useState(todayIso);
  const [psd2From, setPsd2From] = useState(defaultFioFrom);
  const [psd2To, setPsd2To] = useState(todayIso);
  const [preview, setPreview] = useState<PaymentImportPreviewResponse | null>(
    null,
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const rowCount = useMemo(
    () => (csvText.trim() ? countCsvDataRows(csvText) : 0),
    [csvText],
  );
  const hasCsv = Boolean(csvText.trim());

  const statusLabel: Record<PaymentImportRowResult["matchStatus"], string> = {
    matched: t("matched"),
    ambiguous: t("ambiguous"),
    unmatched: t("noInvoice"),
    already_paid: t("alreadyPaid"),
    skipped: t("skipped"),
    currency_mismatch: t("currencyMismatch"),
    partial: t("partial"),
    amount_mismatch: t("amountMismatch"),
  };

  const matchedRows = useMemo(
    () =>
      preview?.rows.filter(
        (r) => r.matchStatus === "matched" && r.invoiceId,
      ) ?? [],
    [preview],
  );

  function applyPreview(data: PaymentImportPreviewResponse) {
    setPreview(data);
    const ids = new Set(
      data.rows
        .filter((r) => r.matchStatus === "matched" && r.invoiceId)
        .map((r) => r.invoiceId!),
    );
    setSelected(ids);
  }

  function runFioPreview() {
    startTransition(async () => {
      const result = await previewFioPaymentImportAction({ from: fioFrom, to: fioTo });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("previewFailed"));
        return;
      }
      applyPreview(result.data);
      toast.success(t("preview"));
    });
  }

  function runPsd2Preview() {
    startTransition(async () => {
      const result = await previewPsd2PaymentImportAction({
        from: psd2From,
        to: psd2To,
      });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("previewFailed"));
        return;
      }
      applyPreview(result.data);
      toast.success(t("preview"));
    });
  }

  function runPreview() {
    startTransition(async () => {
      const result = await previewPaymentImportAction({ csvText });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("previewFailed"));
        return;
      }
      applyPreview(result.data);
      toast.success(t("preview"));
    });
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function confirm() {
    const rows = matchedRows
      .filter(
        (r) =>
          r.invoiceId &&
          selected.has(r.invoiceId) &&
          (r.normalizedVariableSymbol || r.rawVariableSymbol),
      )
      .map((r) => ({
        invoiceId: r.invoiceId!,
        paidAt: r.bookingDate,
        variableSymbol:
          r.normalizedVariableSymbol ?? r.rawVariableSymbol ?? "",
        amount: r.amount ?? r.invoiceTotal ?? null,
      }));

    if (rows.length === 0) {
      toast.error(t("selectMatch"));
      return;
    }

    startTransition(async () => {
      const result = await confirmPaymentImportAction({ rows });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("previewFailed"));
        return;
      }
      toast.success(t("importDone"));
      setPreview(null);
      setSelected(new Set());
      setCsvText("");
      setFileName(null);
    });
  }

  function onFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result ?? ""));
      setFileName(file.name);
      setPreview(null);
      setEditorOpen(true);
    };
    reader.readAsText(file);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card size="sm" className="rounded-[6px] bg-surface ring-border">
        <CardHeader className="border-b border-rule pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="text-[15px]">{t("fioTitle")}</CardTitle>
              <CardDescription className="mt-1 max-w-xl">{t("fioDescription")}</CardDescription>
            </div>
            <Badge variant="outline" className="rounded-[4px] text-[10px]">
              FIO
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 pt-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="fio-from">{t("fioFrom")}</Label>
            <Input
              id="fio-from"
              type="date"
              className="data-num"
              value={fioFrom}
              disabled={pending}
              onChange={(e) => setFioFrom(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fio-to">{t("fioTo")}</Label>
            <Input
              id="fio-to"
              type="date"
              className="data-num"
              value={fioTo}
              disabled={pending}
              onChange={(e) => setFioTo(e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter className="justify-end border-t border-rule bg-raised/20">
          <Button type="button" disabled={pending} onClick={runFioPreview}>
            {t("fioPreview")}
          </Button>
        </CardFooter>
      </Card>

      <Card size="sm" className="rounded-[6px] bg-surface ring-border">
        <CardHeader className="border-b border-rule pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="text-[15px]">{t("psd2Title")}</CardTitle>
              <CardDescription className="mt-1 max-w-xl">
                {t("psd2Description")}
              </CardDescription>
            </div>
            <Badge variant="outline" className="rounded-[4px] text-[10px]">
              PSD2
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 pt-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="psd2-from">{t("psd2From")}</Label>
            <Input
              id="psd2-from"
              type="date"
              className="data-num"
              value={psd2From}
              disabled={pending}
              onChange={(e) => setPsd2From(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="psd2-to">{t("psd2To")}</Label>
            <Input
              id="psd2-to"
              type="date"
              className="data-num"
              value={psd2To}
              disabled={pending}
              onChange={(e) => setPsd2To(e.target.value)}
            />
          </div>
        </CardContent>
        <CardFooter className="justify-end border-t border-rule bg-raised/20">
          <Button type="button" disabled={pending} onClick={runPsd2Preview}>
            {t("psd2Preview")}
          </Button>
        </CardFooter>
      </Card>

      <Card size="sm" className="rounded-[6px] bg-surface ring-border">
        <CardHeader className="border-b border-rule pb-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="text-[15px]">{t("bankCsv")}</CardTitle>
              <CardDescription className="mt-1 max-w-xl">
                {t("description")}
              </CardDescription>
            </div>
            <Badge variant="outline" className="rounded-[4px] text-[10px]">
              {t("vsBadge")}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          <div className="space-y-1.5">
            <Label>{t("fileLabel")}</Label>
            <CsvUploader
              disabled={pending}
              fileName={fileName}
              onFile={onFile}
              onClear={() => {
                setFileName(null);
                setCsvText("");
                setPreview(null);
              }}
            />
          </div>

          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-[11px] font-medium tracking-[0.08em] text-faint uppercase">
              {t("or")}
            </span>
            <Separator className="flex-1" />
          </div>

          <button
            type="button"
            disabled={pending}
            onClick={() => setEditorOpen(true)}
            className={cn(
              "group flex w-full items-center gap-3 rounded-[6px] border border-dashed px-4 py-3.5 text-left transition-colors",
              "hover:border-control hover:bg-raised/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink/20",
              hasCsv ? "border-border bg-surface" : "border-border bg-ground/40",
              pending && "pointer-events-none opacity-50",
            )}
          >
            <span
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-[5px] border transition-colors",
                hasCsv
                  ? "border-ink/20 bg-ink text-primary-foreground"
                  : "border-border bg-raised/50 text-muted-foreground group-hover:border-control group-hover:text-ink",
              )}
              aria-hidden
            >
              {hasCsv ? (
                <FileSpreadsheet className="size-4" strokeWidth={1.75} />
              ) : (
                <PencilLine className="size-4" strokeWidth={1.75} />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-ink">
                {hasCsv ? tv("changeCsv") : t("pasteShort")}
              </span>
              <span className="mt-0.5 block text-[12px] text-muted-foreground">
                {hasCsv
                  ? tv("hasData", { rows: rowCount })
                  : t("pasteLabel")}
              </span>
            </span>
            <Badge
              variant="secondary"
              className="shrink-0 rounded-[4px] text-[10px]"
            >
              {t("openCsvEditor")}
            </Badge>
          </button>
        </CardContent>

        <CardFooter className="justify-end border-t border-rule bg-raised/20">
          <Button
            type="button"
            disabled={pending || !hasCsv}
            onClick={runPreview}
          >
            {t("preview")}
          </Button>
        </CardFooter>
      </Card>

      <CsvEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        value={csvText}
        fileName={fileName}
        onChange={(next) => {
          setCsvText(next);
          setPreview(null);
          if (!next.trim()) setFileName(null);
        }}
      />

      {preview ? (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="rounded-[4px] data-num">
              {t("rowsBadge", { count: preview.totalRows })}
            </Badge>
            <Badge variant="outline" className="rounded-[4px] data-num">
              {t("matched")} {preview.matched}
            </Badge>
            <Badge variant="outline" className="rounded-[4px] data-num">
              {t("ambiguous")} {preview.ambiguous}
            </Badge>
            <Badge variant="outline" className="rounded-[4px] data-num">
              {t("noInvoice")} {preview.unmatched}
            </Badge>
            <Badge variant="outline" className="rounded-[4px] data-num">
              {t("alreadyPaid")} {preview.alreadyPaid}
            </Badge>
            {(preview.currencyMismatch ?? 0) > 0 ? (
              <Badge variant="outline" className="rounded-[4px] data-num">
                {t("currencyMismatch")} {preview.currencyMismatch}
              </Badge>
            ) : null}
            {(preview.partial ?? 0) > 0 ? (
              <Badge variant="outline" className="rounded-[4px] data-num">
                {t("partial")} {preview.partial}
              </Badge>
            ) : null}
            {preview.rows.some((r) => r.matchStatus === "amount_mismatch") ? (
              <Badge variant="outline" className="rounded-[4px] data-num">
                {t("amountMismatch")}{" "}
                {
                  preview.rows.filter((r) => r.matchStatus === "amount_mismatch")
                    .length
                }
              </Badge>
            ) : null}
          </div>

          <div className="panel overflow-hidden">
            <div className="grid grid-cols-[2rem_2.5rem_minmax(5rem,1fr)_minmax(5rem,1fr)_minmax(5rem,1fr)_minmax(5rem,1fr)_minmax(6rem,1.4fr)] gap-2 border-b border-border px-3 py-2 text-[12px] text-muted-foreground">
              <span />
              <span>#</span>
              <span>{t("colVs")}</span>
              <span>{t("colAmount")}</span>
              <span>{t("colInvoice")}</span>
              <span>{t("colStatus")}</span>
              <span>{t("colNote")}</span>
            </div>
            <VirtualList
              items={preview.rows}
              estimateSize={44}
              maxHeight="22rem"
              getItemKey={(row) =>
                `${row.lineNumber}-${row.normalizedVariableSymbol ?? ""}`
              }
              renderItem={(row) => {
                const canSelect =
                  row.matchStatus === "matched" && Boolean(row.invoiceId);
                const checked =
                  canSelect && row.invoiceId
                    ? selected.has(row.invoiceId)
                    : false;
                return (
                  <div className="grid grid-cols-[2rem_2.5rem_minmax(5rem,1fr)_minmax(5rem,1fr)_minmax(5rem,1fr)_minmax(5rem,1fr)_minmax(6rem,1.4fr)] items-center gap-2 border-b border-border/80 px-3 py-2.5 text-[13px]">
                    <span>
                      {canSelect ? (
                        <Checkbox
                          checked={checked}
                          disabled={pending}
                          onCheckedChange={() => toggle(row.invoiceId!)}
                          aria-label={t("selectInvoice", {
                            number: row.invoiceNumber ?? "",
                          })}
                        />
                      ) : null}
                    </span>
                    <span className="data-num">{row.lineNumber}</span>
                    <span className="data-num">
                      {row.normalizedVariableSymbol ?? "—"}
                    </span>
                    <span className="data-num">
                      {row.amount != null
                        ? formatMoney(
                            row.amount,
                            row.paymentCurrency ??
                              row.invoiceCurrency ??
                              "EUR",
                            locale,
                          )
                        : "—"}
                      {row.matchStatus === "currency_mismatch" &&
                      row.paymentCurrency &&
                      row.invoiceCurrency ? (
                        <span className="mt-0.5 block text-[10px] text-signal">
                          {row.paymentCurrency} → {row.invoiceCurrency}
                        </span>
                      ) : null}
                    </span>
                    <span className="font-medium">
                      {row.invoiceId && row.invoiceNumber ? (
                        <Link
                          href={`/invoices/${row.invoiceId}`}
                          className="underline-offset-2 hover:underline"
                        >
                          {row.invoiceNumber}
                        </Link>
                      ) : (
                        (row.invoiceNumber ?? "—")
                      )}
                    </span>
                    <span
                      className={cn(
                        "text-[12px]",
                        row.matchStatus === "matched" && "text-ink",
                        (row.matchStatus === "unmatched" ||
                          row.matchStatus === "amount_mismatch" ||
                          row.matchStatus === "already_paid" ||
                          row.matchStatus === "skipped") &&
                          "text-muted-foreground",
                        row.matchStatus === "ambiguous" && "text-signal",
                        (row.matchStatus === "partial" ||
                          row.matchStatus === "currency_mismatch") &&
                          "text-signal",
                      )}
                    >
                      {statusLabel[row.matchStatus]}
                    </span>
                    <span className="truncate text-[12px] text-muted-foreground">
                      {row.message ?? row.counterparty ?? "—"}
                    </span>
                  </div>
                );
              }}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => {
                setPreview(null);
                setSelected(new Set());
              }}
            >
              {tc("cancel")}
            </Button>
            <Button
              type="button"
              disabled={pending || selected.size === 0}
              onClick={confirm}
            >
              {t("markPaid", { count: selected.size })}
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
