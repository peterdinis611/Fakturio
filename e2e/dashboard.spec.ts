import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("dashboard", () => {
  test("overview shows work nav group and cash figures", async ({ page }) => {
    await loginAsDemo(page);
    await page.goto("/sk/dashboard");

    await expect(page.getByRole("heading", { name: /prehľad|overview/i })).toBeVisible({
      timeout: 20_000,
    });

    await page.getByRole("button", { name: /otvoriť menu|open menu/i }).click();
    await expect(page.getByText(/^práca$|^work$/i).first()).toBeVisible();
    await expect(
      page.getByRole("link", { name: /faktúr|invoice/i }).first(),
    ).toBeVisible();

    // CV / resume must stay removed from the shell.
    await expect(page.getByRole("link", { name: /životopis|resume|\bcv\b/i })).toHaveCount(
      0,
    );
  });
});
