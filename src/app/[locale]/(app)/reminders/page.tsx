import Link from "next/link";
import { AlertCircle, Clock3, Mail } from "@/shared/icons";
import { getLocale, getTranslations } from "next-intl/server";
import { getReminders } from "@/features/invoices/api/invoices";
import { PageHeader } from "@/widgets/app-shell/page-header";
import { FadeIn } from "@/shared/ui/motion/page-motion";
import {
  MarkReminderSentButton,
  SyncOverdueButton,
} from "@/features/reminders/ui/reminder-actions";
import { StatusBadge } from "@/shared/ui/status-badge";
import { Button } from "@/shared/ui/button";
import type { InvoiceReminder } from "@/shared/api/types";
import { formatDate, formatDateTime, formatMoney } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import type { AppLocale } from "@/i18n/routing";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("Reminders");
  return { title: t("title") };
}

const HORIZONS = [7, 14, 30] as const;

type RemindersT = Awaited<ReturnType<typeof getTranslations<"Reminders">>>;

function daysLabel(r: InvoiceReminder, tr: RemindersT) {
  if (r.isOverdue) {
    const days = Math.abs(r.daysUntilDue);
    return days === 0
      ? tr("overdueToday")
      : tr("overdueByDays", { count: days });
  }
  if (r.daysUntilDue === 0) return tr("dueToday");
  if (r.daysUntilDue === 1) return tr("tomorrow");
  return tr("dueInDays", { count: r.daysUntilDue });
}

function ReminderRow({
  r,
  locale,
  tr,
}: {
  r: InvoiceReminder;
  locale: AppLocale;
  tr: RemindersT;
}) {
  return (
    <li
      className={cn(
        "flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between",
        r.isOverdue && "bg-pill-negative-bg/40",
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden
          className={cn(
            "stamp mt-0.5 shrink-0",
            r.isOverdue
              ? "border-negative text-negative"
              : "border-ink text-ink",
          )}
        >
          {r.isOverdue ? "!" : "F"}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link
              href={`/invoices/${r.id}`}
              className="data-num font-medium text-ink hover:underline"
            >
              {r.number}
            </Link>
            <StatusBadge status={r.status} />
          </div>
          <p className="mt-0.5 truncate text-[14px] text-ink">
            {r.customerName}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted-foreground">
            <span>
              {tr("dueDateLabel", { date: formatDate(r.dueDate, locale) })}
            </span>
            {r.customerEmail ? (
              <span className="inline-flex items-center gap-1 truncate">
                <Mail className="size-3" aria-hidden />
                {r.customerEmail}
              </span>
            ) : null}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
        <div className="min-w-[7rem] text-left sm:text-right">
          <p
            className={cn(
              "text-[13px] font-medium",
              r.isOverdue ? "text-negative" : "text-ink",
            )}
          >
            {daysLabel(r, tr)}
          </p>
          <p className="money text-[15px] text-ink">
            {formatMoney(r.amountOutstanding ?? r.total, r.currency, locale)}
          </p>
          {(r.amountPaid ?? 0) > 0 ? (
            <p className="mt-0.5 text-[11px] text-faint">
              {tr("alreadyPaid", {
                amount: formatMoney(r.amountPaid, r.currency, locale),
              })}
            </p>
          ) : null}
          <p className="mt-0.5 text-[11px] text-faint">
            {r.reminderCount > 0
              ? `${tr("sentTimes", { count: r.reminderCount })}${
                  r.lastReminderSentAt
                    ? ` · ${formatDateTime(r.lastReminderSentAt, locale)}`
                    : ""
                }`
              : tr("notSentYet")}
          </p>
        </div>
        <MarkReminderSentButton invoiceId={r.id} />
      </div>
    </li>
  );
}

function ReminderGroup({
  title,
  hint,
  tone,
  items,
  locale,
  tr,
}: {
  title: string;
  hint: string;
  tone: "danger" | "neutral";
  items: InvoiceReminder[];
  locale: AppLocale;
  tr: RemindersT;
}) {
  if (items.length === 0) return null;

  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2
          className={cn(
            "flex items-center gap-1.5 text-[13px] font-medium tracking-wide uppercase",
            tone === "danger" ? "text-negative" : "text-muted-foreground",
          )}
        >
          {tone === "danger" ? (
            <AlertCircle className="size-3.5" aria-hidden />
          ) : (
            <Clock3 className="size-3.5" aria-hidden />
          )}
          {title}
        </h2>
        <span className="text-[12px] text-faint">{hint}</span>
      </div>
      <ul className="panel divide-y divide-rule overflow-hidden">
        {items.map((r) => (
          <ReminderRow key={r.id} r={r} locale={locale} tr={tr} />
        ))}
      </ul>
    </section>
  );
}

export default async function RemindersPage({
  searchParams,
}: {
  searchParams: Promise<{ within?: string; overdue?: string }>;
}) {
  const t = await getTranslations("Reminders");
  const locale = (await getLocale()) as AppLocale;
  const sp = await searchParams;
  const withinRaw = Number(sp.within);
  const withinDays = HORIZONS.includes(withinRaw as (typeof HORIZONS)[number])
    ? withinRaw
    : 7;
  const onlyOverdue = sp.overdue === "1";
  const reminders = await getReminders({ withinDays, onlyOverdue });

  const overdue = reminders.filter((r) => r.isOverdue);
  const upcoming = reminders.filter((r) => !r.isOverdue);
  const openAmount = (r: InvoiceReminder) => r.amountOutstanding ?? r.total;
  const overdueSum = overdue.reduce((s, r) => s + openAmount(r), 0);
  const upcomingSum = upcoming.reduce((s, r) => s + openAmount(r), 0);
  const currency = reminders[0]?.currency ?? "EUR";

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/settings/notifications">
                <Mail className="size-3.5" aria-hidden />
                {t("configureNotifications")}
              </Link>
            </Button>
            <SyncOverdueButton />
          </div>
        }
        ledger={
          reminders.length > 0 ? (
            <>
              <span className="data-num">
                {t("itemsCount", { count: reminders.length })}
              </span>
              {overdue.length > 0 ? (
                <span className="text-negative">
                  {t("overdueCount", { count: overdue.length })} ·{" "}
                  <span className="money">
                    {formatMoney(overdueSum, currency, locale)}
                  </span>
                </span>
              ) : (
                <span className="text-positive">{t("nothingOverdue")}</span>
              )}
              {!onlyOverdue && upcoming.length > 0 ? (
                <span>
                  {t("upcomingCount", { count: upcoming.length })} ·{" "}
                  <span className="money">
                    {formatMoney(upcomingSum, currency, locale)}
                  </span>
                </span>
              ) : null}
            </>
          ) : undefined
        }
      />

      <FadeIn delay={0.04}>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-border">
          <div className="flex flex-wrap gap-1">
            {HORIZONS.map((d) => (
              <Link
                key={d}
                href={`/reminders?within=${d}${onlyOverdue ? "&overdue=1" : ""}`}
                className={cn(
                  "relative -mb-px border-b-2 px-2.5 py-2.5 text-[13px] font-medium",
                  withinDays === d
                    ? "border-ink text-ink"
                    : "border-transparent text-muted-foreground hover:text-ink",
                )}
              >
                {t("withinDays", { count: d })}
              </Link>
            ))}
          </div>
          <Link
            href={
              onlyOverdue
                ? `/reminders?within=${withinDays}`
                : `/reminders?within=${withinDays}&overdue=1`
            }
            className={cn(
              "mb-2 inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors",
              onlyOverdue
                ? "border-negative/40 bg-pill-negative-bg text-negative"
                : "border-border text-muted-foreground hover:border-control hover:text-ink",
            )}
          >
            <AlertCircle className="size-3.5" aria-hidden />
            {t("onlyOverdue")}
          </Link>
        </div>
      </FadeIn>

      {reminders.length === 0 ? (
        <FadeIn delay={0.08}>
          <div className="border-t border-rule pt-8">
            <div className="flex items-start gap-3">
              <span
                aria-hidden
                className="stamp mt-0.5 border-muted text-muted-foreground"
              >
                ✓
              </span>
              <div>
                <p className="text-[16px] font-medium text-ink">
                  {onlyOverdue ? t("emptyOverdue") : t("emptyHorizon")}
                </p>
                <p className="mt-1 max-w-md text-[14px] text-muted-foreground">
                  {onlyOverdue
                    ? t("emptyAllOk")
                    : t("emptyHorizonBody", { count: withinDays })}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild>
                    <Link href="/invoices">{t("goInvoices")}</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/invoices?status=Issued">{t("goIssued")}</Link>
                  </Button>
                </div>
              </div>
            </div>

            <ul className="mt-8 grid gap-2 text-[13px] sm:grid-cols-3">
              <li className="border border-dashed border-border px-3 py-3">
                <p className="text-faint">{t("horizon")}</p>
                <p className="mt-0.5 font-medium text-ink">
                  {t("withinDays", { count: withinDays })}
                </p>
              </li>
              <li className="border border-dashed border-border px-3 py-3">
                <p className="text-faint">{t("filter")}</p>
                <p className="mt-0.5 font-medium text-ink">
                  {onlyOverdue ? t("onlyOverdue") : t("upcoming")}
                </p>
              </li>
              <li className="border border-dashed border-border px-3 py-3">
                <p className="text-faint">{t("action")}</p>
                <p className="mt-0.5 font-medium text-ink">
                  {t("refreshOverdue")}
                </p>
              </li>
            </ul>
          </div>
        </FadeIn>
      ) : (
        <FadeIn delay={0.08} className="space-y-8">
          {onlyOverdue ? (
            <ReminderGroup
              title={t("onlyOverdue")}
              hint={`${overdue.length} · ${formatMoney(overdueSum, currency, locale)}`}
              tone="danger"
              items={overdue}
              locale={locale}
              tr={t}
            />
          ) : (
            <>
              <ReminderGroup
                title={t("onlyOverdue")}
                hint={`${overdue.length} · ${formatMoney(overdueSum, currency, locale)}`}
                tone="danger"
                items={overdue}
                locale={locale}
                tr={t}
              />
              <ReminderGroup
                title={t("upcoming")}
                hint={`${upcoming.length} · ${formatMoney(upcomingSum, currency, locale)}`}
                tone="neutral"
                items={upcoming}
                locale={locale}
                tr={t}
              />
            </>
          )}
        </FadeIn>
      )}
    </div>
  );
}
