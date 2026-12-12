"use client";

import {
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { DndProvider, useDrag, useDrop } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { useLocale, useTranslations } from "next-intl";
import { GripVertical, LayoutTemplate, RotateCcw } from "@/shared/icons";
import type {
  AgingReport,
  InvoiceListItem,
  InvoiceReminder,
  MonthlyRevenue,
  ReportOverview,
  TopCustomersReport,
  VatReport,
} from "@/shared/api/types";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import type { AppLocale } from "@/i18n/routing";
import { CashflowTrend } from "@/widgets/dashboard/cashflow-trend";
import {
  AgingWidget,
  CustomersChartWidget,
  StatusChartWidget,
  VatChartWidget,
} from "@/widgets/dashboard/dashboard-charts";
import {
  DASHBOARD_WIDGET_SPAN2,
  DEFAULT_DASHBOARD_WIDGET_ORDER,
  isDefaultDashboardWidgetOrder,
  moveDashboardWidget,
  type DashboardWidgetId,
} from "@/widgets/dashboard/layout";
import { RecentInvoices } from "@/widgets/dashboard/recent-invoices";
import { StatusBuckets } from "@/widgets/dashboard/status-buckets";
import {
  buildTodayActions,
  TodayActions,
} from "@/widgets/dashboard/today-actions";
import { UpcomingDue } from "@/widgets/dashboard/upcoming-due";
import {
  getDashboardWidgetOrder,
  setDashboardWidgetOrder,
  subscribeDashboardWidgetOrder,
} from "@/widgets/dashboard/widget-storage";

const DND_TYPE = "fakturio/dashboard-widget";

const WIDGET_LABEL_KEYS = {
  today: "widget_today",
  cashflow: "widget_cashflow",
  aging: "widget_aging",
  statusChart: "widget_statusChart",
  customers: "widget_customers",
  vat: "widget_vat",
  statusBuckets: "widget_statusBuckets",
  upcoming: "widget_upcoming",
  recent: "widget_recent",
} as const;

type DragItem = {
  id: DashboardWidgetId;
  index: number;
};

type WorkspaceProps = {
  userId: string;
  overview: ReportOverview;
  reminders: InvoiceReminder[];
  drafts: InvoiceListItem[];
  recent: InvoiceListItem[];
  monthly: MonthlyRevenue;
  aging: AgingReport;
  topCustomers: TopCustomersReport;
  vat: VatReport;
};

function WidgetShell({
  id,
  index,
  editing,
  order,
  onReorder,
  children,
}: {
  id: DashboardWidgetId;
  index: number;
  editing: boolean;
  order: DashboardWidgetId[];
  onReorder: (from: DashboardWidgetId, to: DashboardWidgetId) => void;
  children: ReactNode;
}) {
  const t = useTranslations("Dashboard");
  const shellRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  const span2 = DASHBOARD_WIDGET_SPAN2.has(id);

  const [{ isDragging }, drag, preview] = useDrag<
    DragItem,
    void,
    { isDragging: boolean }
  >(
    () => ({
      type: DND_TYPE,
      item: () => ({ id, index }),
      canDrag: () => editing,
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    }),
    [id, index, editing],
  );

  const [{ isOver }, drop] = useDrop<DragItem, void, { isOver: boolean }>(
    () => ({
      accept: DND_TYPE,
      canDrop: () => editing,
      hover(item) {
        if (!editing || item.id === id) return;
        onReorder(item.id, id);
        item.index = index;
      },
      collect: (monitor) => ({ isOver: monitor.isOver({ shallow: true }) }),
    }),
    [editing, id, index, onReorder],
  );

  preview(shellRef);
  drop(shellRef);
  drag(handleRef);

  const previous = order[index - 1] ?? null;
  const next = order[index + 1] ?? null;

  function nudge(target: DashboardWidgetId | null) {
    if (!target) return;
    onReorder(id, target);
  }

  return (
    <div
      ref={shellRef}
      data-widget={id}
      className={cn(
        "relative min-w-0",
        span2 && "lg:col-span-2",
        editing &&
          "rounded-[6px] border border-dashed border-border bg-raised/20 p-3",
        editing && isOver && "border-ink/40 bg-raised/50",
        isDragging && "opacity-40",
      )}
    >
      {editing ? (
        <div className="mb-2 flex items-center gap-2">
          <button
            ref={handleRef}
            type="button"
            className="inline-flex size-7 cursor-grab items-center justify-center rounded-[4px] border border-border bg-surface text-muted-foreground hover:text-ink active:cursor-grabbing"
            aria-label={t("widgetDrag", { name: t(WIDGET_LABEL_KEYS[id]) })}
            aria-keyshortcuts="ArrowUp ArrowDown"
            aria-grabbed={isDragging}
            onKeyDown={(event) => {
              if (event.key === "ArrowUp") {
                event.preventDefault();
                nudge(previous);
              } else if (event.key === "ArrowDown") {
                event.preventDefault();
                nudge(next);
              }
            }}
          >
            <GripVertical className="size-3.5" aria-hidden />
          </button>
          <span className="text-[11px] font-medium tracking-[0.08em] text-faint uppercase">
            {t(WIDGET_LABEL_KEYS[id])}
          </span>
        </div>
      ) : null}
      <div className={cn(editing && "pointer-events-none select-none")}>
        {children}
      </div>
    </div>
  );
}

function WorkspaceGrid({
  userId,
  overview,
  reminders,
  drafts,
  recent,
  monthly,
  aging,
  topCustomers,
  vat,
}: WorkspaceProps) {
  const t = useTranslations("Dashboard");
  const locale = useLocale() as AppLocale;
  const [editing, setEditing] = useState(false);

  const getSnapshot = useCallback(
    () => getDashboardWidgetOrder(userId),
    [userId],
  );
  const order = useSyncExternalStore(
    subscribeDashboardWidgetOrder,
    getSnapshot,
    () => DEFAULT_DASHBOARD_WIDGET_ORDER,
  );

  const reorder = useCallback(
    (from: DashboardWidgetId, to: DashboardWidgetId) => {
      const current = getDashboardWidgetOrder(userId);
      const next = moveDashboardWidget(current, from, to);
      if (!next) return;
      setDashboardWidgetOrder(userId, next);
    },
    [userId],
  );

  const reset = useCallback(() => {
    setDashboardWidgetOrder(userId, DEFAULT_DASHBOARD_WIDGET_ORDER);
  }, [userId]);

  const interactive = !editing;

  const widgets = useMemo(() => {
    const map: Record<DashboardWidgetId, ReactNode> = {
      today: (
        <TodayActions
          title={t("todayTitle")}
          actions={buildTodayActions({
            overview,
            reminders,
            drafts,
            locale,
            t,
          })}
        />
      ),
      cashflow: (
        <CashflowTrend
          year={monthly.year}
          currency={monthly.currency}
          months={monthly.months}
          yearPaidTotal={monthly.yearPaidTotal}
          yearIssuedTotal={monthly.yearIssuedTotal}
        />
      ),
      aging: <AgingWidget aging={aging} interactive={interactive} />,
      statusChart: (
        <StatusChartWidget overview={overview} interactive={interactive} />
      ),
      customers: (
        <CustomersChartWidget
          topCustomers={topCustomers}
          interactive={interactive}
        />
      ),
      vat: <VatChartWidget vat={vat} interactive={interactive} />,
      statusBuckets: (
        <StatusBuckets
          overview={overview}
          locale={locale}
          labels={{
            paid: t("paid"),
            unpaid: t("unpaid"),
            drafts: t("draftsTitle"),
            all: t("all"),
          }}
        />
      ),
      upcoming: (
        <UpcomingDue
          reminders={reminders}
          locale={locale}
          t={t}
          labels={{
            title: t("upcomingTitle"),
            empty: t("upcomingEmpty"),
            emptyHint: t("sectionHint"),
            link: t("remindersLink"),
          }}
        />
      ),
      recent: (
        <RecentInvoices
          items={recent}
          locale={locale}
          labels={{
            title: t("recentTitle"),
            all: t("all"),
            empty: t("recentEmpty"),
            emptyHint: t("sectionHint"),
          }}
        />
      ),
    };
    return map;
  }, [
    aging,
    drafts,
    interactive,
    locale,
    monthly,
    overview,
    recent,
    reminders,
    t,
    topCustomers,
    vat,
  ]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-medium tracking-[0.14em] text-faint uppercase">
          {editing ? t("editLayoutTitle") : t("chartsTitle")}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {editing && !isDefaultDashboardWidgetOrder(order) ? (
            <Button type="button" variant="ghost" size="sm" onClick={reset}>
              <RotateCcw className="size-3.5" aria-hidden />
              {t("resetLayout")}
            </Button>
          ) : null}
          <Button
            type="button"
            variant={editing ? "default" : "outline"}
            size="sm"
            onClick={() => setEditing((v) => !v)}
          >
            <LayoutTemplate className="size-3.5" aria-hidden />
            {editing ? t("doneEditing") : t("editLayout")}
          </Button>
        </div>
      </div>

      {editing ? (
        <p className="mb-4 text-[12px] text-muted-foreground">
          {t("editLayoutHint")}
        </p>
      ) : null}

      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
        {order.map((id, index) => (
          <WidgetShell
            key={id}
            id={id}
            index={index}
            editing={editing}
            order={order}
            onReorder={reorder}
          >
            {widgets[id]}
          </WidgetShell>
        ))}
      </div>
    </div>
  );
}

export function DashboardWorkspace(props: WorkspaceProps) {
  return (
    <DndProvider backend={HTML5Backend}>
      <WorkspaceGrid {...props} />
    </DndProvider>
  );
}
