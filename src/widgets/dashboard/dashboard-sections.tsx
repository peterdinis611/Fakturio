import { getLocale, getTranslations } from "next-intl/server";
import type {
  AgingReport,
  InvoiceListItem,
  InvoiceReminder,
  MonthlyRevenue,
  ReportOverview,
  TopCustomersReport,
  VatReport,
} from "@/shared/api/types";
import { MotionItem } from "@/shared/ui/motion/page-motion";
import { DashboardWorkspace } from "@/widgets/dashboard/dashboard-workspace";
import { LedgerLead } from "@/widgets/dashboard/ledger-lead";
import { OverdueAlert } from "@/widgets/dashboard/overdue-alert";
import type { AppLocale } from "@/i18n/routing";

type Props = {
  userId: string;
  overview: ReportOverview;
  reminders: InvoiceReminder[];
  drafts: InvoiceListItem[];
  recent: InvoiceListItem[];
  monthly: MonthlyRevenue;
  aging: AgingReport;
  topCustomers: TopCustomersReport;
  vat: VatReport;
  /** Show the Widgety section label (empty ledger onboarding). */
  showSectionLabel?: boolean;
};

/** Prehľad = sklad widget sekcií (nie monolitiná page). */
export async function DashboardSections({
  userId,
  overview,
  reminders,
  drafts,
  recent,
  monthly,
  aging,
  topCustomers,
  vat,
  showSectionLabel = false,
}: Props) {
  const t = await getTranslations("Dashboard");
  const locale = (await getLocale()) as AppLocale;

  const body = (
    <>
      {overview.overdueCount > 0 ? (
        <MotionItem>
          <OverdueAlert
            overview={overview}
            locale={locale}
            message={t("overdueAlert", { count: overview.overdueCount })}
            cta={t("handleReminders")}
          />
        </MotionItem>
      ) : null}

      <MotionItem>
        <LedgerLead
          overview={overview}
          locale={locale}
          labels={{
            unpaidTotal: t("unpaidTotal"),
            cashflowCollected: t("cashflowCollected"),
            issued: t("issued"),
            paid: t("paid"),
            unpaid: t("unpaid"),
          }}
        />
      </MotionItem>

      <MotionItem>
        <DashboardWorkspace
          userId={userId}
          overview={overview}
          reminders={reminders}
          drafts={drafts}
          recent={recent}
          monthly={monthly}
          aging={aging}
          topCustomers={topCustomers}
          vat={vat}
        />
      </MotionItem>
    </>
  );

  if (!showSectionLabel) return body;

  return (
    <section className="pt-10" aria-labelledby="dashboard-widgets-heading">
      <div className="mb-6 flex items-baseline justify-between gap-3 border-b border-rule pb-3">
        <div>
          <p className="text-[11px] font-medium tracking-[0.14em] text-faint uppercase">
            {t("sectionSurface")}
          </p>
          <h2
            id="dashboard-widgets-heading"
            className="mt-1 text-[18px] font-semibold tracking-tight text-ink"
          >
            {t("sectionWidgets")}
          </h2>
        </div>
        <p className="max-w-xs text-right text-[12px] leading-snug text-muted-foreground">
          {t("sectionHint")}
        </p>
      </div>
      {body}
    </section>
  );
}
