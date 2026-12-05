import { expect, test } from "@playwright/test";
import { loginAsDemo } from "./helpers";

/**
 * Money path: issue → PDF → mark paid → credit note.
 * Requires API + seeded demo user with at least one customer.
 */
test.describe("invoice lifecycle", () => {
  test("issue, download pdf, mark paid, create credit note", async ({ page }) => {
    await loginAsDemo(page);
    await page.goto("/sk/invoices/new");

    const gate = page.getByRole("heading", {
      name: /Najprv pridaj zákazníka|Add a customer first/i,
    });
    if (await gate.isVisible().catch(() => false)) {
      test.skip(true, "Demo company has no customers");
    }

    await page
      .getByRole("button", { name: /Vyber zákazníka|Select a customer/i })
      .click();
    await page.getByRole("option").first().click();

    const stamp = Date.now().toString().slice(-6);
    await page.locator("#items-0-description").fill(`E2E položka ${stamp}`);
    await page.locator('input[name="items.0.quantity"]').fill("1");
    await page.locator('input[name="items.0.unitPrice"]').fill("120");

    await page
      .getByRole("button", { name: /Vytvoriť a vystaviť|Create and issue/i })
      .click();

    await page.waitForURL(/\/sk\/invoices\/[0-9a-f-]{36}$/, { timeout: 20_000 });

    const pdf = page.locator('a[href*="/api/pdf/"]').first();
    await expect(pdf).toBeVisible({ timeout: 15_000 });
    const href = await pdf.getAttribute("href");
    expect(href).toBeTruthy();
    const pdfResponse = await page.request.get(href!);
    expect(pdfResponse.ok()).toBeTruthy();
    expect(pdfResponse.headers()["content-type"] ?? "").toMatch(/pdf|octet-stream/i);

    await page
      .getByRole("button", { name: /Označiť ako zaplatenú|Mark as paid/i })
      .click();
    await expect(page.getByText(/Zaplatená|Paid/).first()).toBeVisible({
      timeout: 15_000,
    });

    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: /Dobropis|Credit note/i }).click();
    await page.waitForURL(/\/sk\/invoices\/[0-9a-f-]{36}$/, { timeout: 20_000 });
    await expect(page.getByText(/DOB|Dobropis|Credit note/i).first()).toBeVisible({
      timeout: 15_000,
    });
  });
});
