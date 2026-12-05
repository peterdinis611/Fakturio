import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TermsView } from "@/features/legal/ui/terms-view";
import { getSiteLegal } from "@/shared/legal/site-legal";
import {
  languageAlternates,
  localePath,
  ogLocale,
} from "@/i18n/locales";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Meta" });
  const path = localePath(locale, "/terms");

  return {
    title: t("termsTitle"),
    description: t("termsDescription"),
    alternates: {
      canonical: path,
      languages: languageAlternates("/terms"),
    },
    openGraph: {
      title: t("termsTitle"),
      description: t("termsDescription"),
      locale: ogLocale(locale),
      url: path,
      type: "article",
    },
    robots: { index: true, follow: true },
  };
}

export default async function TermsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Meta" });
  const legal = getSiteLegal();
  const path = localePath(locale, "/terms");
  const siteUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ??
    "http://localhost:3000";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TermsOfService",
    name: t("termsTitle"),
    description: t("termsDescription"),
    url: `${siteUrl}${path}`,
    inLanguage: locale,
    dateModified: legal.effectiveDateIso,
    publisher: {
      "@type": "Organization",
      name: legal.controllerName,
      email: legal.contactEmail,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TermsView locale={locale} />
    </>
  );
}
