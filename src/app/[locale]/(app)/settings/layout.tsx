import { getTranslations } from "next-intl/server";
import { SettingsNav } from "@/features/settings/ui/settings-nav";
import { PageHeader } from "@/widgets/app-shell/page-header";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("Settings");
  return { title: t("title") };
}

export default async function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = await getTranslations("Settings");

  return (
    <div className="mx-auto w-full max-w-2xl">
      <PageHeader title={t("title")} description={t("description")} />
      <SettingsNav />
      {children}
    </div>
  );
}
