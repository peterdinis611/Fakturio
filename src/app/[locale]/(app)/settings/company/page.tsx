import { getTranslations } from "next-intl/server";
import { listCompanies } from "@/features/auth/api/auth";
import { getCompany } from "@/features/company/api/company";
import { listCompanyInvites } from "@/features/company/api/invites";
import { CompanyForm } from "@/features/company/ui/company-form";
import { EInvoiceSettings } from "@/features/company/ui/einvoice-settings";
import { TeamInvitesPanel } from "@/features/company/ui/team-invites-panel";
import { RevokePublicLinksPanel } from "@/features/invoices/ui/revoke-public-links-panel";
import { Badge } from "@/shared/ui/badge";
import { Progress } from "@/shared/ui/progress";
import { cn } from "@/shared/lib/utils";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export async function generateMetadata() {
  const t = await getTranslations("Company");
  return { title: t("title") };
}

export default async function CompanySettingsPage() {
  const t = await getTranslations("Company");
  const [company, companies, invites] = await Promise.all([
    getCompany(),
    listCompanies(),
    listCompanyInvites(),
  ]);
  const c = company.completeness;
  const missing = c.items.filter((i) => i.isRequired && !i.isComplete);
  const membership = companies.find((m) => m.companyId === company.id);
  const canManageInvites =
    Boolean(membership?.isOwner) || membership?.role === "Admin";

  return (
    <div className="space-y-4">
      <div className="rounded-[6px] border border-border bg-surface px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="text-[15px] font-medium text-ink">{t("title")}</h2>
            <Badge
              variant="outline"
              className={cn(
                "rounded-[4px]",
                c.isReadyToInvoice
                  ? "border-positive/35 text-positive"
                  : "border-border text-muted-foreground",
              )}
            >
              {c.isReadyToInvoice ? t("ready") : t("incomplete")}
            </Badge>
          </div>
          <p className="data-num text-[12px] text-muted-foreground">
            {c.completedRequired}/{c.totalRequired} · {c.percentComplete}%
          </p>
        </div>

        <Progress value={c.percentComplete} className="mt-2.5 h-1" />

        {!c.isReadyToInvoice && missing.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {missing.map((i) => (
              <Badge
                key={i.key}
                variant="secondary"
                className="rounded-[4px] font-normal text-muted-foreground"
              >
                {i.label}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-[12px] text-muted-foreground">
            {t("description")}
          </p>
        )}
      </div>

      <CompanyForm initial={company} mode="settings" />

      <EInvoiceSettings />

      <TeamInvitesPanel initial={invites} canManage={canManageInvites} />

      <RevokePublicLinksPanel />
    </div>
  );
}
