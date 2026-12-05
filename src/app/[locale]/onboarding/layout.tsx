import { getLocale } from "next-intl/server";
import { Suspense } from "react";
import { getCurrentUser } from "@/features/auth/api/auth";
import { ConnectivityBanner } from "@/widgets/app-shell/connectivity-banner";
import { redirect } from "@/i18n/navigation";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

async function Guard({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const user = await getCurrentUser();
  if (!user) redirect({ href: "/sign-in", locale });
  return (
    <>
      <ConnectivityBanner />
      {children}
    </>
  );
}

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={null}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}
