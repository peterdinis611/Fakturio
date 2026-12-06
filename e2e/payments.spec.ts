import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

test.describe("payments", () => {
  test("import page shows CSV or FIO or PSD2", async ({ page }) => {
    await loginAsDemo(page);
    await page.goto("/sk/payments/import");

    const heading = page.getByRole("heading").first();
    await expect(heading).toBeVisible({ timeout: 15_000 });

    const fio = page.getByText(/\bFIO\b/i).first();
    const psd2 = page.getByText(/\bPSD2\b/i).first();
    const csv = page.getByText(/CSV|bankový|bankov|výpis|import/i).first();

    const hasFio = await fio.isVisible().catch(() => false);
    const hasPsd2 = await psd2.isVisible().catch(() => false);
    const hasCsv = await csv.isVisible().catch(() => false);

    expect(hasFio || hasPsd2 || hasCsv).toBeTruthy();

    // Optional FX gap banner when foreign-currency payments lack a rate.
    const fxGap = page.getByText(/bez kurzu|without a rate|ohne Kurs/i);
    if (await fxGap.isVisible().catch(() => false)) {
      await expect(
        page.getByRole("button", {
          name: /doplniť kurz|fill in the rate|kurs ergänzen/i,
        }),
      ).toBeVisible();
    }
  });
});
