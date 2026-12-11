import { getTranslations } from "next-intl/server";
import { lookupCustomers } from "@/features/customers/api/customers";
import { getCompany } from "@/features/company/api/company";
import { CompanyNotReadyGate } from "@/features/company/ui/company-not-ready-gate";
import { NewInvoiceNeedsCustomer } from "@/features/invoices/ui/new-invoice-gate";
import { BulkInvoiceForm } from "@/features/invoices/ui/bulk-invoice-form";
import { PageHeader } from "@/widgets/app-shell/page-header";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("Invoices");
  return { title: t("bulkCreateTitle") };
}

export default async function BulkInvoicesPage() {
  const t = await getTranslations("Invoices");
  const [customers, company] = await Promise.all([
    lookupCustomers({ limit: 200 }),
    getCompany(),
  ]);

  if (!company.completeness.isReadyToInvoice) {
    return (
      <div>
        <PageHeader title={t("bulkCreateTitle")} />
        <CompanyNotReadyGate />
      </div>
    );
  }

  if (customers.length === 0) {
    return (
      <div>
        <PageHeader title={t("bulkCreateTitle")} description={t("bulkCreateHint")} />
        <NewInvoiceNeedsCustomer />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={t("bulkCreateTitle")}
        description={t("bulkCreateHint")}
      />
      <BulkInvoiceForm
        customers={customers}
        defaultVatRate={company.defaultVatRate}
        defaultCurrency={company.defaultCurrency}
        isVatPayer={company.isVatPayer}
      />
    </div>
  );
}
