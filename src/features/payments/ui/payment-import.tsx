"use client";

import { useMemo, useState, useTransition } from "react";
import {
  FileSpreadsheet,
  LandmarkIcon,
  PencilLine,
  Wallet,
} from "@/shared/icons";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { toast } from "@/shared/toast";
import {
  confirmPaymentImportAction,
  previewFioPaymentImportAction,
  previewPaymentImportAction,
  previewPsd2PaymentImportAction,
} from "@/features/payments/api/payments";
import { validateBankCsv } from "@/features/payments/lib/bank-csv-validation";
import { CsvUploader } from "@/features/payments/ui/csv-uploader";
import { CsvEditorDialog } from "@/widgets/preview/csv-editor-dialog";
import { countCsvDataRows } from "@/widgets/preview/csv-sheet";
import { VirtualList } from "@/shared/ui/virtual-list";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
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

type ImportSource = "csv" | "fio" | "psd2";

export function PaymentImportPanel({
  initialFrom,
  initialTo,
  hasFioBankToken = false,
}: {
  initialFrom: string;
  initialTo: string;
  hasFioBankToken?: boolean;
}) {
  const t = useTranslations("Payments");
  const tv = useTranslations("CsvViewer");
  const tc = useTranslations("Common");
  const locale = useLocale() as AppLocale;
  const [pending, startTransition] = useTransition();
  const [source, setSource] = useState<ImportSource>("csv");
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [rangeFrom, setRangeFrom] = useState(initialFrom);
  const [rangeTo, setRangeTo] = useState(initialTo);
  const [preview, setPreview] = useState<PaymentImportPreviewResponse | null>(
    null,
  );
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const rowCount = useMemo(
    () => (csvText.trim() ? countCsvDataRows(csvText) : 0),
    [csvText],
  );
  const csvValidation = useMemo(() => validateBankCsv(csvText), [csvText]);
  const hasCsv = Boolean(csvText.trim());
  const csvReady = csvValidation.canApply;
  const rangeOk = Boolean(rangeFrom && rangeTo && rangeFrom <= rangeTo);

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

  function clearPreview() {
    setPreview(null);
    setSelected(new Set());
  }

  function switchSource(next: ImportSource) {
    setSource(next);
    clearPreview();
  }

  function runFioPreview() {
    if (!hasFioBankToken) {
      toast.error(t("fioTokenMissing"));
      return;
    }
    if (!rangeOk) {
      toast.error(t("invalidDateRange"));
      return;
    }
    startTransition(async () => {
      const result = await previewFioPaymentImportAction({
        from: rangeFrom,
        to: rangeTo,
      });
      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("previewFailed"));
        return;
      }
      applyPreview(result.data);
      toast.success(t("preview"));
    });
  }

  function runPsd2Preview() {
    if (!rangeOk) {
      toast.error(t("invalidDateRange"));
      return;
    }
    startTransition(async () => {
      const result = await previewPsd2PaymentImportAction({
        from: rangeFrom,
        to: rangeTo,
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
      clearPreview();
      setCsvText("");
      setFileName(null);
    });
  }

  function onFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result ?? ""));
      setFileName(file.name);
      clearPreview();
      setEditorOpen(true);
    };
    reader.readAsText(file);
  }

  const sources: {
    id: ImportSource;
    label: string;
    icon: typeof Wallet;
  }[] = [
    { id: "csv", label: t("sourceTabCsv"), icon: FileSpreadsheet },
    { id: "fio", label: t("sourceTabFio"), icon: LandmarkIcon },
    { id: "psd2", label: t("sourceTabPsd2"), icon: Wallet },
  ];

  return (
    <div className="space-y-8">
      <section className="panel overflow-hidden" aria-labelledby="payments-import-heading">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule px-5 py-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.14em] text-faint uppercase">
              {t("importSurface")}
            </p>
            <h2
              id="payments-import-heading"
              className="mt-1 text-[17px] font-semibold tracking-tight text-ink"
            >
              {t("importTitle")}
            </h2>
            <p className="mt-1 max-w-xl text-[13px] text-muted-foreground">
              {t("importHint")}
            </p>
          </div>
          <div
            role="tablist"
            aria-label={t("importTitle")}
            className="flex rounded-[4px] border border-border p-0.5"
          >
            {sources.map(({ id, label, icon: Icon }) => {
              const active = source === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  disabled={pending}
                  onClick={() => switchSource(id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-[3px] px-3 py-1.5 text-[12px] font-medium transition-colors",
                    active
                      ? "bg-ink text-primary-foreground"
                      : "text-muted-foreground hover:text-ink",
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-5 px-5 py-5" role="tabpanel">
          {source === "csv" ? (
            <>
              <div className="space-y-1.5">
                <Label>{t("fileLabel")}</Label>
                <CsvUploader
                  disabled={pending}
                  fileName={fileName}
                  onFile={onFile}
                  onClear={() => {
                    setFileName(null);
                    setCsvText("");
                    clearPreview();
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

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule pt-4">
                {hasCsv && !csvReady ? (
                  <p className="text-[12px] text-negative">{tv("applyBlocked")}</p>
                ) : hasCsv && csvValidation.warningCount > 0 ? (
                  <p className="text-[12px] text-signal">
                    {tv("warningsCount", {
                      count: csvValidation.warningCount,
                    })}
                  </p>
                ) : (
                  <p className="text-[12px] text-muted-foreground">
                    {t("csvFooterHint")}
                  </p>
                )}
                <Button
                  type="button"
                  disabled={pending || !csvReady}
                  onClick={runPreview}
                  title={csvReady ? undefined : tv("applyBlocked")}
                >
                  {t("preview")}
                </Button>
              </div>
            </>
          ) : null}

          {source === "fio" || source === "psd2" ? (
            <>
              <p className="text-[13px] text-muted-foreground">
                {source === "fio" ? t("fioDescription") : t("psd2Description")}
              </p>

              {source === "fio" && !hasFioBankToken ? (
                <div className="rounded-[6px] border border-signal/30 bg-signal/[0.06] px-4 py-3 text-[13px] text-ink">
                  <p>{t("fioTokenMissing")}</p>
                  <Link
                    href="/settings/company"
                    className="mt-2 inline-block text-[12px] font-medium underline-offset-2 hover:underline"
                  >
                    {t("fioTokenCta")}
                  </Link>
                </div>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="payments-from">{t("fioFrom")}</Label>
                  <Input
                    id="payments-from"
                    type="date"
                    className="data-num"
                    value={rangeFrom}
                    disabled={pending}
                    onChange={(e) => setRangeFrom(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="payments-to">{t("fioTo")}</Label>
                  <Input
                    id="payments-to"
                    type="date"
                    className="data-num"
                    value={rangeTo}
                    disabled={pending}
                    onChange={(e) => setRangeTo(e.target.value)}
                  />
                </div>
              </div>

              {!rangeOk ? (
                <p className="text-[12px] text-negative">{t("invalidDateRange")}</p>
              ) : null}

              <div className="flex justify-end border-t border-rule pt-4">
                <Button
                  type="button"
                  disabled={
                    pending ||
                    !rangeOk ||
                    (source === "fio" && !hasFioBankToken)
                  }
                  onClick={source === "fio" ? runFioPreview : runPsd2Preview}
                >
                  {source === "fio" ? t("fioPreview") : t("psd2Preview")}
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </section>

      <CsvEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        value={csvText}
        fileName={fileName}
        onChange={(next) => {
          setCsvText(next);
          clearPreview();
          if (!next.trim()) setFileName(null);
        }}
      />

      {preview ? (
        <section className="space-y-4" aria-labelledby="payments-preview-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium tracking-[0.14em] text-faint uppercase">
                {t("previewSurface")}
              </p>
              <h2
                id="payments-preview-heading"
                className="mt-1 text-[17px] font-semibold tracking-tight text-ink"
              >
                {t("previewTitle")}
              </h2>
            </div>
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
                    preview.rows.filter(
                      (r) => r.matchStatus === "amount_mismatch",
                    ).length
                  }
                </Badge>
              ) : null}
            </div>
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
              onClick={clearPreview}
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
