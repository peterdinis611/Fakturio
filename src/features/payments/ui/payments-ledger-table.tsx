"use client";

import { useMemo } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/shared/ui/badge";
import { EmptyState } from "@/shared/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { formatDate, formatMoney } from "@/shared/lib/format";
import type { AppLocale } from "@/i18n/routing";
import type { PaymentLedgerItem } from "@/features/payments/api/payments";

export function PaymentsLedgerTable({ items }: { items: PaymentLedgerItem[] }) {
  const t = useTranslations("Payments");
  const locale = useLocale() as AppLocale;

  const stats = useMemo(() => {
    const unallocated = items.filter((i) => i.unallocated).length;
    const matched = items.length - unallocated;
    const total = items.reduce((sum, i) => sum + i.amount, 0);
    const currency = items[0]?.currency ?? "EUR";
    return { unallocated, matched, total, currency };
  }, [items]);

  function sourceLabel(source: string) {
    const labels: Record<string, string> = {
      import: t("source_import"),
      manual: t("source_manual"),
      overpayment: t("source_overpayment"),
      backfill: t("source_backfill"),
      fio: t("source_fio"),
      psd2: t("source_psd2"),
    };
    return labels[source] ?? source;
  }

  return (
    <section className="mt-12 space-y-4" aria-labelledby="payments-ledger-heading">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-rule pb-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.14em] text-faint uppercase">
            {t("ledgerSurface")}
          </p>
          <h2
            id="payments-ledger-heading"
            className="mt-1 text-[17px] font-semibold tracking-tight text-ink"
          >
            {t("ledgerTitle")}
          </h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {t("ledgerDescription")}
          </p>
        </div>
        {items.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary" className="rounded-[4px] data-num">
              {t("ledgerCount", { count: items.length })}
            </Badge>
            <Badge variant="outline" className="rounded-[4px] data-num">
              {t("statusAllocated")} {stats.matched}
            </Badge>
            <Badge variant="outline" className="rounded-[4px] data-num">
              {t("statusUnallocated")} {stats.unallocated}
            </Badge>
            <Badge variant="outline" className="rounded-[4px] money">
              {formatMoney(stats.total, stats.currency, locale)}
            </Badge>
          </div>
        ) : null}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title={t("ledgerEmpty")}
          description={t("ledgerEmptyBody")}
          tone="open"
        />
      ) : (
        <div className="panel overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-[12px] text-muted-foreground">
                  {t("colDate")}
                </TableHead>
                <TableHead className="text-[12px] text-muted-foreground">
                  {t("colVs")}
                </TableHead>
                <TableHead className="text-right text-[12px] text-muted-foreground">
                  {t("colAmount")}
                </TableHead>
                <TableHead className="text-[12px] text-muted-foreground">
                  {t("colCounterparty")}
                </TableHead>
                <TableHead className="text-[12px] text-muted-foreground">
                  {t("colSource")}
                </TableHead>
                <TableHead className="text-[12px] text-muted-foreground">
                  {t("colInvoice")}
                </TableHead>
                <TableHead className="text-[12px] text-muted-foreground">
                  {t("colStatus")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((row) => (
                <TableRow key={row.id} className="h-11">
                  <TableCell className="data-num whitespace-nowrap">
                    {formatDate(row.paidAt, locale)}
                  </TableCell>
                  <TableCell className="font-mono text-[13px]">
                    {row.variableSymbol || "—"}
                  </TableCell>
                  <TableCell className="money whitespace-nowrap text-right">
                    {formatMoney(row.amount, row.currency, locale)}
                  </TableCell>
                  <TableCell className="max-w-[14rem] truncate text-[13px]">
                    {row.counterparty || row.note || "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{sourceLabel(row.source)}</Badge>
                  </TableCell>
                  <TableCell className="text-[13px]">
                    {row.invoiceId && row.invoiceNumber ? (
                      <Link
                        href={`/invoices/${row.invoiceId}`}
                        className="text-ink underline-offset-2 hover:underline"
                      >
                        {row.invoiceNumber}
                      </Link>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.unallocated ? "secondary" : "outline"}>
                      {row.unallocated
                        ? t("statusUnallocated")
                        : t("statusAllocated")}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
