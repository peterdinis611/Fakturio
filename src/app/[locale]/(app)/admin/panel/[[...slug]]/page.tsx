import { getTranslations } from "next-intl/server";
import { AdminPanelClient } from "@/features/admin/ra/admin-panel-client";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("Admin");
  return { title: `${t("title")} · Panel` };
}

export default async function AdminPanelPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const basename =
    locale === "sk" ? "/admin/panel" : `/${locale}/admin/panel`;

  return (
    <div className="-mx-4 -mb-8 min-h-[70vh] overflow-hidden rounded-lg border border-border bg-background sm:-mx-6">
      <AdminPanelClient basename={basename} />
    </div>
  );
}
