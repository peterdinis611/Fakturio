import { getTranslations } from "next-intl/server";
import { getCompany } from "@/features/company/api/company";
import { CompanyNotReadyGate } from "@/features/company/ui/company-not-ready-gate";
import { PageHeader } from "@/widgets/app-shell/page-header";
import {
  listFxPending,
  listPaymentLedger,
} from "@/features/payments/api/payments";
import { FxGapNotice } from "@/features/payments/ui/fx-gap-notice";
import { PaymentImportPanel } from "@/features/payments/ui/payment-import";
import { PaymentsLedgerTable } from "@/features/payments/ui/payments-ledger-table";
import { currentCalendar } from "@/shared/lib/calendar";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("Payments");
  return { title: t("title") };
}

export default async function PaymentImportPage() {
  const t = await getTranslations("Payments");
  const [company, calendar, fxPending, ledger] = await Promise.all([
    getCompany(),
    currentCalendar(),
    listFxPending().catch(() => []),
    listPaymentLedger().catch(() => []),
  ]);

  if (!company.completeness.isReadyToInvoice) {
    return (
      <div>
        <PageHeader title={t("title")} description={t("description")} />
        <CompanyNotReadyGate />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title={t("title")} description={t("description")} />
      <FxGapNotice payments={fxPending} />
      <PaymentImportPanel
        initialFrom={calendar.monthStart}
        initialTo={calendar.today}
        hasFioBankToken={company.hasFioBankToken}
      />
      <PaymentsLedgerTable items={ledger} />
    </div>
  );
}
