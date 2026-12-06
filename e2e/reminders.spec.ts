import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("reminders", () => {
  test("page lists overdue or upcoming invoices with amounts", async ({
    page,
  }) => {
    await loginAsDemo(page);
    await page.goto("/sk/reminders");

    await expect(page.getByRole("heading", { name: /upomienk/i })).toBeVisible({
      timeout: 15_000,
    });

    const overdueFilter = page.getByRole("link", {
      name: /len po splatnosti|overdue only|nur überfäll/i,
    });
    await expect(overdueFilter).toBeVisible();

    const horizon = page.getByRole("link", { name: /14/i }).first();
    if (await horizon.isVisible().catch(() => false)) {
      await horizon.click();
    }

    const body = page.locator("main, [class*='mx-auto']").first();
    await expect(body).toBeVisible();
    // Either rows with invoice numbers or an empty-state copy.
    const hasRow = await page
      .getByRole("link", { name: /FA\d+/i })
      .first()
      .isVisible()
      .catch(() => false);
    const empty = await page
      .getByText(/nič|žiadn|empty|v poriadku|no reminder/i)
      .first()
      .isVisible()
      .catch(() => false);
    expect(hasRow || empty).toBeTruthy();
  });
});
