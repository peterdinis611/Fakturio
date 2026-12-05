import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/widgets/app-shell/page-header";
import { CustomerForm } from "@/features/customers/ui/customer-form";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("CustomerDetail");
  return { title: t("newTitle") };
}

export default async function NewCustomerPage() {
  const t = await getTranslations("CustomerDetail");

  return (
    <div>
      <PageHeader
        title={t("newTitle")}
        description={t("newDescription")}
      />
      <CustomerForm />
    </div>
  );
}
