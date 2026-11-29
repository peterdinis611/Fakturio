import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

/**
 * Smoke: sign-in → invoices → export affordance.
 * Requires API + seeded demo user (Development) and a built frontend.
 * Set PLAYWRIGHT_SKIP_WEBSERVER=1 if the app is already running.
 */
test.describe("smoke", () => {
  test("login → invoices → export link", async ({ page }) => {
    await loginAsDemo(page);

    await page.goto("/sk/invoices");
    await expect(page.getByRole("heading").first()).toBeVisible({
      timeout: 15_000,
    });

    const exportLink = page.locator('a[href*="/api/exports/invoices"]').first();
    await expect(exportLink).toBeVisible({ timeout: 15_000 });
  });
});
