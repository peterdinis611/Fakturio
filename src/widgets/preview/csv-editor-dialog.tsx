"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Braces,
  Check,
  Eraser,
  FileSpreadsheet,
  Plus,
  Table2,
} from "@/shared/icons";
import { useTranslations } from "next-intl";
import {
  buildCellIssueMap,
  PAYMENT_CSV_SAMPLE,
  validateBankCsv,
  type BankCsvColumnRole,
  type BankCsvIssueCode,
} from "@/features/payments/lib/bank-csv-validation";
import { serializeCsv } from "@/shared/lib/preview/parse-csv";
import {
  countCsvDataRows,
  CsvSheet,
} from "@/widgets/preview/csv-sheet";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Textarea } from "@/shared/ui/textarea";
import { cn } from "@/shared/lib/utils";
import { toast } from "@/shared/toast";

type CsvEditorDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string;
  onChange: (value: string) => void;
  fileName?: string | null;
  title?: string;
  description?: string;
};

/**
 * Full-screen-ish dialog: editable ledger table + raw text with live bank-CSV validation.
 */
export function CsvEditorDialog({
  open,
  onOpenChange,
  value,
  onChange,
  fileName,
  title,
  description,
}: CsvEditorDialogProps) {
  const t = useTranslations("CsvViewer");
  const tc = useTranslations("Common");
  const [draft, setDraft] = useState(value);
  const [mode, setMode] = useState<"table" | "raw">("table");

  useEffect(() => {
    if (open) {
      setDraft(value);
      setMode(value.trim() ? "table" : "raw");
    }
  }, [open, value]);

  const validation = useMemo(() => validateBankCsv(draft, 250), [draft]);
  const cellMarks = useMemo(
    () => buildCellIssueMap(validation.issues),
    [validation.issues],
  );
  const totalRows = draft.trim() ? countCsvDataRows(draft) : 0;

  const structuralIssues = validation.issues.filter(
    (i) => i.rowIndex == null && i.colIndex == null,
  );
  const rowIssues = validation.issues.filter(
    (i) => i.rowIndex != null,
  );
  const shownIssues = [...structuralIssues, ...rowIssues].slice(0, 5);

  function issueMessage(code: BankCsvIssueCode, rowIndex?: number) {
    const row = rowIndex != null ? rowIndex + 1 : undefined;
    return t(`issue_${code}` as `issue_${BankCsvIssueCode}`, {
      row: row ?? 0,
    });
  }

  function roleHint(role: BankCsvColumnRole): string | null {
    if (!role) return null;
    return t(`role_${role}` as `role_${Exclude<BankCsvColumnRole, null>}`);
  }

  function apply() {
    if (!validation.canApply) {
      toast.error(t("applyBlocked"));
      return;
    }
    onChange(draft);
    onOpenChange(false);
  }

  function insertSample() {
    setDraft(PAYMENT_CSV_SAMPLE);
    setMode("table");
  }

  function clearDraft() {
    setDraft("");
    setMode("raw");
  }

  async function pasteClipboard() {
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        toast.error(t("clipboardEmpty"));
        return;
      }
      setDraft(text);
      setMode(text.trim() ? "table" : "raw");
      toast.success(t("clipboardPasted"));
    } catch {
      toast.error(t("clipboardDenied"));
    }
  }

  function updateCell(rowIndex: number, colIndex: number, value: string) {
    const { headers, rows, delimiter } = validation.table;
    const nextRows = rows.map((row, ri) => {
      if (ri !== rowIndex) return row;
      const copy = [...row];
      while (copy.length <= colIndex) copy.push("");
      copy[colIndex] = value;
      return copy;
    });
    setDraft(serializeCsv(headers, nextRows, delimiter));
  }

  function updateHeader(colIndex: number, value: string) {
    const { headers, rows, delimiter } = validation.table;
    const nextHeaders = [...headers];
    nextHeaders[colIndex] = value;
    setDraft(serializeCsv(nextHeaders, rows, delimiter));
  }

  function addRow() {
    const { headers, rows, delimiter } = validation.table;
    if (headers.length === 0) {
      setDraft(PAYMENT_CSV_SAMPLE);
      setMode("table");
      return;
    }
    const empty = headers.map(() => "");
    setDraft(serializeCsv(headers, [...rows, empty], delimiter));
    setMode("table");
  }

  const columnHints = validation.roles.map(roleHint);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex max-h-[min(92vh,820px)] w-[min(96vw,64rem)] max-w-none flex-col gap-0 overflow-hidden p-0 sm:max-w-none"
        showCloseButton
      >
        <DialogHeader className="gap-1 border-b border-rule px-5 py-4">
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[5px] border border-border bg-raised/60 text-ink"
              aria-hidden
            >
              <FileSpreadsheet className="size-4" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-[16px]">
                {title ?? t("editorTitle")}
              </DialogTitle>
              <DialogDescription className="mt-1">
                {description ??
                  (fileName
                    ? t("editorFile", { name: fileName })
                    : t("editorHint"))}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2 border-b border-rule px-5 py-2.5">
          <div className="flex rounded-[4px] border border-border p-0.5">
            <button
              type="button"
              onClick={() => setMode("table")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium transition-colors",
                mode === "table"
                  ? "bg-ink text-primary-foreground"
                  : "text-muted-foreground hover:text-ink",
              )}
            >
              <Table2 className="size-3" aria-hidden />
              {t("table")}
            </button>
            <button
              type="button"
              onClick={() => setMode("raw")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-medium transition-colors",
                mode === "raw"
                  ? "bg-ink text-primary-foreground"
                  : "text-muted-foreground hover:text-ink",
              )}
            >
              <Braces className="size-3" aria-hidden />
              {t("raw")}
            </button>
          </div>

          {draft.trim() ? (
            <span className="font-mono text-[11px] text-faint tabular-nums">
              {t("meta", {
                cols: validation.table.headers.length,
                rows: Math.min(validation.table.rows.length, totalRows),
              })}
              {totalRows > validation.table.rows.length ? "+" : ""}
            </span>
          ) : null}

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={pasteClipboard}
            >
              {t("pasteClipboard")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={insertSample}
            >
              {t("insertSample")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={addRow}
            >
              <Plus className="size-3.5" aria-hidden />
              {t("addRow")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!draft.trim()}
              onClick={clearDraft}
            >
              <Eraser className="size-3.5" aria-hidden />
              {t("clear")}
            </Button>
          </div>
        </div>

        {draft.trim() || validation.errorCount > 0 ? (
          <div
            className={cn(
              "flex flex-wrap items-start gap-3 border-b border-rule px-5 py-2.5",
              validation.errorCount > 0 && "bg-negative/[0.06]",
              validation.errorCount === 0 &&
                validation.warningCount > 0 &&
                "bg-signal/[0.07]",
              validation.errorCount === 0 &&
                validation.warningCount === 0 &&
                draft.trim() &&
                "bg-raised/40",
            )}
            role="status"
            aria-live="polite"
          >
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {validation.errorCount > 0 ? (
                <Badge
                  variant="secondary"
                  className="gap-1 rounded-[4px] border border-negative/30 bg-pill-negative-bg text-negative"
                >
                  <AlertTriangle className="size-3" aria-hidden />
                  {t("errorsCount", { count: validation.errorCount })}
                </Badge>
              ) : null}
              {validation.warningCount > 0 ? (
                <Badge
                  variant="secondary"
                  className="gap-1 rounded-[4px] border border-signal/30 text-signal"
                >
                  <AlertTriangle className="size-3" aria-hidden />
                  {t("warningsCount", { count: validation.warningCount })}
                </Badge>
              ) : null}
              {validation.errorCount === 0 && validation.warningCount === 0 && draft.trim() ? (
                <Badge
                  variant="secondary"
                  className="gap-1 rounded-[4px] border border-border text-ink"
                >
                  <Check className="size-3" aria-hidden />
                  {t("validationOk")}
                </Badge>
              ) : null}
            </div>
            {shownIssues.length > 0 ? (
              <ul className="min-w-0 flex-1 space-y-0.5 text-[12px] text-muted-foreground">
                {shownIssues.map((issue, idx) => (
                  <li
                    key={`${issue.code}-${issue.rowIndex ?? "x"}-${idx}`}
                    className={cn(
                      issue.level === "error" && "text-negative",
                      issue.level === "warning" && "text-signal",
                    )}
                  >
                    {issueMessage(issue.code, issue.rowIndex)}
                  </li>
                ))}
                {validation.issues.length > shownIssues.length ? (
                  <li className="text-faint">
                    {t("moreIssues", {
                      count: validation.issues.length - shownIssues.length,
                    })}
                  </li>
                ) : null}
              </ul>
            ) : (
              <p className="text-[12px] text-muted-foreground">
                {t("validationOkHint")}
              </p>
            )}
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-auto p-4">
          {mode === "table" ? (
            draft.trim() ? (
              <CsvSheet
                table={validation.table}
                totalRows={totalRows}
                maxHeight="min(52vh, 480px)"
                columnHints={columnHints}
                cellMarks={cellMarks}
                editable
                onCellChange={updateCell}
                onHeaderChange={updateHeader}
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-[6px] border border-dashed border-border px-6 py-16 text-center">
                <p className="text-[14px] text-muted-foreground">{t("empty")}</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={insertSample}
                  >
                    {t("insertSample")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setMode("raw")}
                  >
                    {t("editRaw")}
                  </Button>
                </div>
              </div>
            )
          ) : (
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={18}
              spellCheck={false}
              aria-invalid={validation.errorCount > 0}
              className={cn(
                "min-h-[min(52vh,480px)] resize-y font-mono text-[12px] leading-5",
                validation.errorCount > 0 && "border-negative",
              )}
              placeholder={t("pastePlaceholder")}
              autoFocus
            />
          )}
        </div>

        <DialogFooter className="gap-2 border-t border-rule bg-raised/25 px-5 py-3 sm:justify-between">
          <p className="hidden max-w-[28rem] text-[12px] text-muted-foreground sm:block">
            {validation.canApply
              ? validation.warningCount > 0
                ? t("editorFooterWarnings")
                : t("editorFooter")
              : t("editorFooterBlocked")}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
            >
              {tc("cancel")}
            </Button>
            <Button
              type="button"
              disabled={!validation.canApply}
              onClick={apply}
              title={
                validation.canApply ? undefined : t("applyBlocked")
              }
            >
              {t("apply")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
