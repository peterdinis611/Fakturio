import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("gdpr", () => {
  test("profile page shows GDPR export button", async ({ page }) => {
    await loginAsDemo(page);
    await page.goto("/sk/profile");

    await expect(page.getByRole("heading").first()).toBeVisible({
      timeout: 15_000,
    });

    const exportBtn = page.getByRole("button", {
      name: /export|stiahnuť|stáhnout|herunterladen/i,
    });
    await expect(exportBtn.first()).toBeVisible({ timeout: 15_000 });
  });
});
