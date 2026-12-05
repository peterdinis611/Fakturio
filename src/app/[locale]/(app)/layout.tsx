import { getLocale } from "next-intl/server";
import { getCompanyStatus, getCompanySummary } from "@/features/company/api/company";
import { getCurrentUser, listCompanies } from "@/features/auth/api/auth";
import { AppSidebar } from "@/widgets/app-shell/app-sidebar";
import { CompanyBanner } from "@/widgets/app-shell/company-banner";
import { ConnectivityBanner } from "@/widgets/app-shell/connectivity-banner";
import {
  ScrollRestoration,
  ScrollToTopButton,
} from "@/widgets/app-shell/scroll-to-top";
import { PageMotion } from "@/shared/ui/motion/page-motion";
import { isOnboardingSkipped } from "@/shared/lib/onboarding";
import { redirect } from "@/i18n/navigation";
import { AppHotkeysProvider } from "@/shared/hotkeys/app-hotkeys-provider";
import { SidebarPrefsProvider } from "@/shared/sidebar/prefs";
import { ProductTourProvider } from "@/features/product-tour/product-tour-provider";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

/**
 * Async layout without an inner Suspense(null) — wrapping the shell in
 * `fallback={null}` remounted sidebar/bell/SignalR on every soft navigation.
 * Page segments still stream via sibling `loading.tsx` files.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();

  const [user, summary, status, skipped, companies] = await Promise.all([
    getCurrentUser(),
    getCompanySummary().catch(() => null),
    getCompanyStatus().catch(() => null),
    isOnboardingSkipped(),
    listCompanies(),
  ]);

  if (!user) {
    redirect({ href: "/sign-in", locale });
  }

  const hasCompanyName = Boolean(summary?.name?.trim());
  if (!hasCompanyName && !skipped) {
    redirect({ href: "/onboarding", locale });
  }

  return (
    <AppHotkeysProvider userId={user!.id}>
      <SidebarPrefsProvider userId={user!.id}>
        <ProductTourProvider userId={user!.id} />
        <div className="flex min-h-full flex-col md:flex-row">
          <ScrollRestoration />
          <AppSidebar
            companyName={summary?.name || undefined}
            activeCompanyId={summary?.id}
            companies={companies}
            userEmail={user!.email}
            isAdmin={Boolean(user!.isAdmin)}
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <ConnectivityBanner />
            {status ? <CompanyBanner status={status} /> : null}
            <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
              <div className="mx-auto w-full max-w-[1152px]">
                <PageMotion>{children}</PageMotion>
              </div>
            </main>
          </div>
          <ScrollToTopButton />
        </div>
      </SidebarPrefsProvider>
    </AppHotkeysProvider>
  );
}
