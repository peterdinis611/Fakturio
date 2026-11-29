import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("company switcher", () => {
  test("visible when multi-company; else skip", async ({ page }) => {
    await loginAsDemo(page);
    await page.goto("/sk/dashboard");

    await expect(page.locator("[data-tour='brand']").first()).toBeVisible({
      timeout: 15_000,
    });

    const switcher = page.locator("[data-tour='company-switcher']");
    if (!(await switcher.isVisible().catch(() => false))) {
      test.skip(true, "Single-company demo — switcher not shown.");
      return;
    }

    await expect(switcher).toBeVisible();
    await switcher.click();
    await expect(
      page.getByRole("menuitem").or(page.getByRole("option")).first(),
    ).toBeVisible({ timeout: 5_000 });
  });
});
