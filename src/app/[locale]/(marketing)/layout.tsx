import type { Metadata } from "next";
import "./landing.css";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata: Metadata = {
  title: {
    absolute: "Fakturio — fakturácia pre SZČO a freelancerov",
  },
  description:
    "Vystavuj faktúry, sleduj DPH a splatnosti a páruje platby podľa VS. Fakturácia bez balastu pre slovenských freelancerov a SZČO.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Fakturio — fakturácia bez balastu",
    description:
      "Faktúry, DPH a platby podľa VS. Začni zadarmo — nastavenie firmy za pár minút.",
    url: "/",
    type: "website",
  },
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
