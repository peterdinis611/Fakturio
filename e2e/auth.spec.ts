import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("auth", () => {
  test("demo login works", async ({ page }) => {
    await loginAsDemo(page);
    await expect(page.getByRole("navigation").or(page.locator("[data-tour='brand']")).first()).toBeVisible({
      timeout: 15_000,
    });
  });
});
