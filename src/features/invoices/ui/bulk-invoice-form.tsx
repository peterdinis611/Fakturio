"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { createBulkInvoicesAction } from "@/features/invoices/api/invoices";
import type { BulkCreateInvoiceResult, CustomerLookupItem } from "@/shared/api/types";
import { actionErrorMessage } from "@/shared/lib/action-utils";
import { Link } from "@/i18n/navigation";
import { toast } from "@/shared/toast";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Spinner } from "@/shared/ui/spinner";

type Row = {
  key: string;
  customerId: string;
  description: string;
  quantity: string;
  unitPrice: string;
  vatRate: string;
};

type Props = {
  customers: CustomerLookupItem[];
  defaultVatRate: number;
  defaultCurrency: string;
  isVatPayer: boolean;
};

function emptyRow(vat: number): Row {
  return {
    key: crypto.randomUUID(),
    customerId: "",
    description: "",
    quantity: "1",
    unitPrice: "",
    vatRate: String(vat),
  };
}

export function BulkInvoiceForm({
  customers,
  defaultVatRate,
  defaultCurrency,
  isVatPayer,
}: Props) {
  const t = useTranslations("Invoices");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const vatDefault = isVatPayer ? defaultVatRate : 0;
  const [status, setStatus] = useState<"Draft" | "Issued">("Draft");
  const [issueDate, setIssueDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [currency, setCurrency] = useState(defaultCurrency || "EUR");
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState<Row[]>(() => [
    emptyRow(vatDefault),
    emptyRow(vatDefault),
  ]);
  const [results, setResults] = useState<BulkCreateInvoiceResult[] | null>(null);

  const customerOptions = useMemo(
    () =>
      customers.map((c) => ({
        id: c.id,
        label: c.ico ? `${c.name} (${c.ico})` : c.name,
      })),
    [customers],
  );

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function addRow() {
    if (rows.length >= 50) {
      toast.error(t("bulkCreateMax"));
      return;
    }
    setRows((prev) => [...prev, emptyRow(vatDefault)]);
  }

  function removeRow(key: string) {
    setRows((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.key !== key)));
  }

  function onSubmit() {
    const invalid = rows.find(
      (r) =>
        !r.customerId ||
        !r.description.trim() ||
        !(Number(r.quantity) > 0) ||
        !(Number(r.unitPrice) > 0),
    );
    if (invalid) {
      toast.error(t("bulkCreateInvalid"));
      return;
    }

    startTransition(async () => {
      const result = await createBulkInvoicesAction({
        status,
        documentType: "Invoice",
        flow: "Issued",
        issueDate: issueDate || null,
        dueDate: dueDate || null,
        currency,
        notes: notes || null,
        rows: rows.map((r) => ({
          customerId: r.customerId,
          description: r.description.trim(),
          unit: "ks",
          quantity: Number(r.quantity),
          unitPrice: Number(r.unitPrice),
          vatRate: isVatPayer ? Number(r.vatRate) || 0 : 0,
        })),
      });

      if (!result?.data) {
        toast.error(actionErrorMessage(result ?? {}) ?? t("bulkCreateFailed"));
        return;
      }

      setResults(result.data.results);
      toast.success(
        t("bulkCreateDone", {
          created: result.data.created,
          failed: result.data.failed,
        }),
      );
      if (result.data.failed === 0) {
        router.push("/invoices");
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label htmlFor="bulk-status">{t("bulkCreateStatus")}</Label>
          <Select
            value={status}
            onValueChange={(v) => setStatus(v as "Draft" | "Issued")}
          >
            <SelectTrigger id="bulk-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Draft">{t("bulkCreateDraft")}</SelectItem>
              <SelectItem value="Issued">{t("bulkCreateIssued")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="bulk-issue">{t("bulkCreateIssueDate")}</Label>
          <Input
            id="bulk-issue"
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="bulk-due">{t("bulkCreateDueDate")}</Label>
          <Input
            id="bulk-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="bulk-currency">{t("bulkCreateCurrency")}</Label>
          <Input
            id="bulk-currency"
            className="data-num uppercase"
            maxLength={3}
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
          />
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <Label htmlFor="bulk-notes">{t("bulkCreateNotes")}</Label>
          <Input
            id="bulk-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("bulkCreateNotesHint")}
          />
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border border-border">
        <table className="w-full min-w-[720px] text-left text-[13px]">
          <thead className="border-b border-border bg-surface text-[11px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">#</th>
              <th className="px-3 py-2 font-medium">{t("colCustomer")}</th>
              <th className="px-3 py-2 font-medium">{t("bulkCreateDescription")}</th>
              <th className="px-3 py-2 font-medium">{t("bulkCreateQty")}</th>
              <th className="px-3 py-2 font-medium">{t("bulkCreatePrice")}</th>
              {isVatPayer ? (
                <th className="px-3 py-2 font-medium">{t("bulkCreateVat")}</th>
              ) : null}
              <th className="px-3 py-2 font-medium" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.key} className="border-b border-border last:border-0">
                <td className="data-num px-3 py-2 text-muted-foreground">{index + 1}</td>
                <td className="px-3 py-2">
                  <Select
                    value={row.customerId || undefined}
                    onValueChange={(v) => updateRow(row.key, { customerId: v })}
                  >
                    <SelectTrigger className="w-[220px]">
                      <SelectValue placeholder={t("bulkCreatePickCustomer")} />
                    </SelectTrigger>
                    <SelectContent>
                      {customerOptions.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-3 py-2">
                  <Input
                    value={row.description}
                    onChange={(e) =>
                      updateRow(row.key, { description: e.target.value })
                    }
                    placeholder={t("bulkCreateDescription")}
                  />
                </td>
                <td className="px-3 py-2">
                  <Input
                    className="data-num w-20"
                    value={row.quantity}
                    onChange={(e) =>
                      updateRow(row.key, { quantity: e.target.value })
                    }
                  />
                </td>
                <td className="px-3 py-2">
                  <Input
                    className="data-num w-28"
                    value={row.unitPrice}
                    onChange={(e) =>
                      updateRow(row.key, { unitPrice: e.target.value })
                    }
                  />
                </td>
                {isVatPayer ? (
                  <td className="px-3 py-2">
                    <Input
                      className="data-num w-20"
                      value={row.vatRate}
                      onChange={(e) =>
                        updateRow(row.key, { vatRate: e.target.value })
                      }
                    />
                  </td>
                ) : null}
                <td className="px-3 py-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={rows.length <= 1}
                    onClick={() => removeRow(row.key)}
                  >
                    {t("bulkCreateRemove")}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={addRow}>
          {t("bulkCreateAddRow")}
        </Button>
        <Button type="button" disabled={pending} onClick={onSubmit}>
          {pending ? (
            <Spinner size="sm" label={t("bulkCreateSubmitting")} />
          ) : (
            t("bulkCreateSubmit", { count: rows.length })
          )}
        </Button>
        <Button asChild type="button" variant="ghost" size="sm">
          <Link href="/invoices">{t("bulkCreateCancel")}</Link>
        </Button>
      </div>

      {results && results.some((r) => !r.success) ? (
        <div className="rounded-md border border-border px-4 py-3 text-[13px]">
          <p className="mb-2 font-medium text-ink">{t("bulkCreateErrors")}</p>
          <ul className="space-y-1 text-muted-foreground">
            {results
              .filter((r) => !r.success)
              .map((r) => (
                <li key={r.index}>
                  #{r.index + 1}: {r.error}
                </li>
              ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
