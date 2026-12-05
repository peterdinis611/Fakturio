import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getInvitePreview } from "@/features/company/api/invites";
import { InviteAcceptForm } from "@/features/company/ui/invite-accept-form";
import { BrandLockup } from "@/shared/brand/brand-lockup";
import { Link } from "@/i18n/navigation";
import "@/app/[locale]/(marketing)/landing.css";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

type Props = {
  params: Promise<{ locale: string; token: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Invite" });
  return {
    title: t("title"),
    robots: { index: false, follow: false },
  };
}

export default async function InvitePage({ params }: Props) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Invite");
  const preview = await getInvitePreview(token);

  return (
    <div className="auth-shell">
      <div className="auth-shell-glow" aria-hidden />
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10">
        <Link href="/" className="mb-8 self-start">
          <BrandLockup
            markSize="md"
            markVariant="solid"
            wordmarkClassName="font-[family-name:var(--font-bricolage)] text-[16px]"
          />
        </Link>

        <div className="rounded-[8px] border border-border bg-surface px-5 py-6 shadow-sm">
          <p className="text-[11px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
            {t("eyebrow")}
          </p>
          <h1 className="mt-1.5 text-[22px] font-medium tracking-tight text-ink">
            {t("title")}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">{t("lead")}</p>

          <div className="mt-5">
            {preview ? (
              <InviteAcceptForm token={token} preview={preview} />
            ) : (
              <div className="space-y-3">
                <p className="text-[14px] text-ink">{t("notFound")}</p>
                <Link
                  href="/"
                  className="inline-flex text-[13px] text-ring underline-offset-2 hover:underline"
                >
                  {t("goHome")}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
