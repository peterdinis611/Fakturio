import { getTranslations } from "next-intl/server";
import { listEmailTemplates } from "@/features/email-templates/api/email-templates";
import { EmailTemplatesWorkspace } from "@/features/email-templates/ui/email-templates-workspace";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("EmailTemplates");
  return { title: t("title") };
}

export default async function EmailTemplatesSettingsPage() {
  const t = await getTranslations("EmailTemplates");
  let templates: Awaited<ReturnType<typeof listEmailTemplates>> = [];
  let loadFailed = false;
  try {
    templates = await listEmailTemplates();
  } catch {
    loadFailed = true;
  }

  return (
    <div className="space-y-4">
      <div className="border-l-[3px] border-ink pl-3">
        <h2 className="text-[15px] font-medium text-ink">{t("title")}</h2>
        <p className="mt-0.5 max-w-prose text-[13px] text-muted-foreground">
          {t("description")}
        </p>
      </div>
      <EmailTemplatesWorkspace initial={templates} loadFailed={loadFailed} />
    </div>
  );
}
