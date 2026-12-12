import { cacheLife, cacheTag } from "next/cache";
import { getLocale, getTranslations } from "next-intl/server";
import { getCurrentUser } from "@/features/auth/api/auth";
import { getAccessToken, withAccessToken } from "@/shared/auth/session";
import { getCompanySummary } from "@/features/company/api/company";
import { InvoiceReadyLink } from "@/features/company/ui/invoice-ready-link";
import { getReminders, listInvoices } from "@/features/invoices/api/invoices";
import {
  getAgingReport,
  getMonthlyRevenue,
  getReportOverview,
  getTopCustomers,
  getVatReport,
} from "@/features/reports/api/reports";
import { DashboardEmpty } from "@/widgets/dashboard/dashboard-empty";
import { DashboardSections } from "@/widgets/dashboard/dashboard-sections";
import { MotionItem } from "@/shared/ui/motion/page-motion";
import { currentCalendarYear } from "@/shared/lib/calendar";
import { formatDate, formatMoney } from "@/shared/lib/format";
import type { AppLocale } from "@/i18n/routing";

export type DashboardData = Awaited<ReturnType<typeof loadDashboard>>;

async function loadDashboardCached(accessToken: string, year: number) {
  "use cache";
  cacheTag("reports", "invoices", "reminders");
  try {
    const data = await withAccessToken(accessToken || null, () =>
    Promise.all([
      getReportOverview(),
      listInvoices({ page: 1, pageSize: 8 }),
      getReminders({ withinDays: 14 }),
      getMonthlyRevenue(year),
      listInvoices({ page: 1, pageSize: 5, status: "Draft" }),
      getCompanySummary().catch(() => null),
      getAgingReport(8),
      getTopCustomers({ limit: 8 }),
      getVatReport(),
    ]).then(
      ([
        overview,
        recent,
        reminders,
        monthly,
        draftsPage,
        company,
        aging,
        topCustomers,
        vat,
      ]) => ({
        overview,
        recent,
        reminders,
        monthly,
        drafts: draftsPage.items,
        company,
        aging,
        topCustomers,
        vat,
      }),
    ),
    );
    cacheLife("hours");
    return data;
  } catch (error) {
    cacheLife({ stale: 0, revalidate: 30, expire: 60 });
    throw error;
  }
}

/** Kick off all dashboard fetches in parallel (safe to start before Suspense). */
export async function loadDashboard(year?: number) {
  const [accessToken, resolvedYear] = await Promise.all([
    getAccessToken(),
    year === undefined ? currentCalendarYear() : Promise.resolve(year),
  ]);
  return loadDashboardCached(accessToken ?? "", resolvedYear);
}

export async function DashboardBody({
  dataPromise,
}: {
  dataPromise: Promise<DashboardData>;
}) {
  const t = await getTranslations("Dashboard");
  const locale = (await getLocale()) as AppLocale;
  const [{ overview, recent, reminders, monthly, drafts, company, aging, topCustomers, vat }, user] =
    await Promise.all([dataPromise, getCurrentUser()]);

  const isEmpty = overview.totalInvoices === 0;
  const ready = company?.isReadyToInvoice ?? false;
  const userId = user?.id ?? "anonymous";

  const finding = isEmpty
    ? t("emptyFinding")
    : overview.overdueCount > 0
      ? t("overdueFinding", {
          count: overview.overdueCount,
          amount: formatMoney(
            overview.overdueAmount,
            overview.currency,
            locale,
          ),
        })
      : reminders.length > 0
        ? t("remindersFinding", { count: reminders.length })
        : t("defaultFinding", {
            date: formatDate(overview.asOf, locale),
            count: overview.totalInvoices,
          });

  return (
    <>
      <div className="-mt-3 mb-5 flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-2xl text-[14px] text-muted-foreground">{finding}</p>
        {isEmpty ? null : (
          <InvoiceReadyLink href="/invoices/new" ready={ready}>
            {t("newInvoice")}
          </InvoiceReadyLink>
        )}
      </div>

      {isEmpty ? (
        <MotionItem>
          <DashboardEmpty />
        </MotionItem>
      ) : null}

      <DashboardSections
        userId={userId}
        overview={overview}
        reminders={reminders}
        drafts={drafts}
        recent={recent.items}
        monthly={monthly}
        aging={aging}
        topCustomers={topCustomers}
        vat={vat}
        showSectionLabel={isEmpty}
      />
    </>
  );
}
