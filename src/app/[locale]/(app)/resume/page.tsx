import { getTranslations } from "next-intl/server";
import {
  getResumeProfile,
  listResumeEntries,
} from "@/features/resume/api/resume";
import { ResumePanel } from "@/features/resume/ui/resume-panel";
import { PageHeader } from "@/widgets/app-shell/page-header";

export async function generateMetadata() {
  const t = await getTranslations("Resume");
  return { title: t("title") };
}

export default async function ResumePage() {
  const t = await getTranslations("Resume");
  const [profile, entries] = await Promise.all([
    getResumeProfile(),
    listResumeEntries({ pageSize: 100 }),
  ]);

  return (
    <div>
      <PageHeader
        title={t("title")}
        description={t("description")}
        ledger={<span>{entries.totalCount}</span>}
      />
      <ResumePanel profile={profile} entries={entries.items} />
    </div>
  );
}
