"use client";

import { useState, type ReactNode } from "react";
import { Maximize2 } from "@/shared/icons";
import { useLocale, useTranslations } from "next-intl";
import { AgingChart } from "@/features/reports/ui/aging-chart";
import { StatusChart } from "@/features/reports/ui/status-chart";
import { TopCustomersChart } from "@/features/reports/ui/top-customers-chart";
import { VatChart } from "@/features/reports/ui/vat-chart";
import type {
  AgingReport,
  ReportOverview,
  TopCustomersReport,
  VatReport,
} from "@/shared/api/types";
import { formatMoney, formatPercent } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import type { AppLocale } from "@/i18n/routing";

function ChartFrame({
  title,
  meta,
  description,
  expandLabel,
  compact,
  expanded,
  wide = false,
  className,
  interactive = true,
}: {
  title: string;
  meta: ReactNode;
  description: string;
  expandLabel: string;
  compact: ReactNode;
  expanded: ReactNode;
  wide?: boolean;
  className?: string;
  /** When false, expand/zoom interactions are disabled (edit mode). */
  interactive?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <section className={className}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[15px] font-medium text-ink">{title}</h2>
          {interactive ? (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="text-muted-foreground hover:text-ink"
              aria-label={expandLabel}
              title={expandLabel}
              onClick={() => setOpen(true)}
            >
              <Maximize2 />
            </Button>
          ) : null}
        </div>
        <div className="text-[12px] text-muted-foreground">{meta}</div>
      </div>
      <div
        className={
          interactive
            ? "cursor-zoom-in border-t border-rule pt-3 transition-colors hover:border-chart"
            : "border-t border-rule pt-3"
        }
        onClick={interactive ? () => setOpen(true) : undefined}
        title={interactive ? expandLabel : undefined}
      >
        {compact}
      </div>

      {interactive ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className={wide ? "sm:max-w-5xl" : "sm:max-w-3xl"}>
            <DialogHeader>
              <DialogTitle>{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </DialogHeader>
            <div className="border-t border-rule pt-3">
              {open ? expanded : null}
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </section>
  );
}

export function AgingWidget({
  aging,
  interactive = true,
}: {
  aging: AgingReport;
  interactive?: boolean;
}) {
  const t = useTranslations("Dashboard");
  const locale = useLocale() as AppLocale;
  return (
    <ChartFrame
      title={t("chartAging")}
      expandLabel={t("chartExpand")}
      description={`${t("unpaid")} ${formatMoney(aging.totalOutstanding, aging.currency, locale)}`}
      meta={
        <span className="money text-negative">
          {formatMoney(aging.totalOutstanding, aging.currency, locale)}
        </span>
      }
      interactive={interactive}
      compact={
        <AgingChart
          currency={aging.currency}
          buckets={aging.buckets}
          className="h-[180px]"
        />
      }
      expanded={
        <AgingChart
          currency={aging.currency}
          buckets={aging.buckets}
          className="h-[min(58vh,420px)]"
        />
      }
    />
  );
}

export function StatusChartWidget({
  overview,
  interactive = true,
}: {
  overview: ReportOverview;
  interactive?: boolean;
}) {
  const t = useTranslations("Dashboard");
  const reports = useTranslations("Reports");
  const locale = useLocale() as AppLocale;
  return (
    <ChartFrame
      title={t("chartStatus")}
      expandLabel={t("chartExpand")}
      description={`${reports("invoices")} · ${formatPercent(overview.collectionRatePercent, locale)}`}
      meta={
        <span className="data-num">
          {formatPercent(overview.collectionRatePercent, locale)}
        </span>
      }
      interactive={interactive}
      compact={
        <StatusChart
          currency={overview.currency}
          rows={overview.byStatus}
          size="compact"
        />
      }
      expanded={
        <StatusChart
          currency={overview.currency}
          rows={overview.byStatus}
          size="large"
          className="h-[min(58vh,420px)]"
        />
      }
    />
  );
}

export function CustomersChartWidget({
  topCustomers,
  interactive = true,
}: {
  topCustomers: TopCustomersReport;
  interactive?: boolean;
}) {
  const t = useTranslations("Dashboard");
  const reports = useTranslations("Reports");
  return (
    <ChartFrame
      wide
      title={t("chartCustomers")}
      expandLabel={t("chartExpand")}
      description={`${reports("topCustomers")} · ${topCustomers.customers.length}`}
      meta={
        <span className="data-num text-faint">
          {topCustomers.customers.length}
        </span>
      }
      interactive={interactive}
      compact={
        <TopCustomersChart
          currency={topCustomers.currency}
          customers={topCustomers.customers}
          className="h-[180px]"
        />
      }
      expanded={
        <TopCustomersChart
          currency={topCustomers.currency}
          customers={topCustomers.customers}
          className="h-[min(58vh,420px)]"
        />
      }
    />
  );
}

export function VatChartWidget({
  vat,
  interactive = true,
}: {
  vat: VatReport;
  interactive?: boolean;
}) {
  const t = useTranslations("Dashboard");
  const locale = useLocale() as AppLocale;
  return (
    <ChartFrame
      title={t("chartVat")}
      expandLabel={t("chartExpand")}
      description={`${t("chartVat")} ${formatMoney(vat.vatTotal, vat.currency, locale)}`}
      meta={
        <span className="money text-chart">
          {formatMoney(vat.vatTotal, vat.currency, locale)}
        </span>
      }
      interactive={interactive}
      compact={
        <VatChart currency={vat.currency} rows={vat.byRate} size="compact" />
      }
      expanded={
        <VatChart
          currency={vat.currency}
          rows={vat.byRate}
          size="large"
          className="h-[min(58vh,420px)]"
        />
      }
    />
  );
}

/** @deprecated Prefer individual chart widgets for reorderable layout. */
export function DashboardCharts({
  overview,
  aging,
  topCustomers,
  vat,
}: {
  overview: ReportOverview;
  aging: AgingReport;
  topCustomers: TopCustomersReport;
  vat: VatReport;
}) {
  const t = useTranslations("Dashboard");

  return (
    <div className="mb-10">
      <p className="mb-4 text-[11px] font-medium tracking-[0.14em] text-faint uppercase">
        {t("chartsTitle")}
      </p>
      <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        <AgingWidget aging={aging} />
        <StatusChartWidget overview={overview} />
        <CustomersChartWidget topCustomers={topCustomers} />
        <VatChartWidget vat={vat} />
      </div>
    </div>
  );
}
