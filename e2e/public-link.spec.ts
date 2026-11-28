import { expect, test } from "@playwright/test";

/**
 * Public invoice link: login → open issued invoice → enable link → open /p/{token}.
 * Needs Development demo seed + running API.
 */
test.describe("public link", () => {
  test("enable link and open public page", async ({ page, context }) => {
    await page.goto("/sk/sign-in");
    const demo = page.getByRole("button", { name: /demo|ukážka|vzor/i });
    if (await demo.isVisible().catch(() => false)) {
      await demo.click();
    } else {
      await page.getByLabel(/e-?mail/i).fill("demo@fakturio.sk");
      await page.getByLabel(/heslo|password/i).fill("Demo123!");
      await page
        .getByRole("button", { name: /prihlásiť|sign in|anmelden|přihlásit/i })
        .click();
    }
    await page.waitForURL(/\/(sk|en|cs|de)\/(dashboard|invoices)/, {
      timeout: 30_000,
    });

    await page.goto("/sk/invoices");
    await expect(page.getByRole("heading").first()).toBeVisible({
      timeout: 15_000,
    });

    // Open first non-draft looking row / link to detail.
    const detail = page.locator('a[href*="/invoices/"]').first();
    await detail.click();
    await page.waitForURL(/\/invoices\//, { timeout: 15_000 });

    const toggle = page.locator("#public-link");
    if (!(await toggle.isVisible().catch(() => false))) {
      test.skip(true, "Invoice has no public-link control (draft/cancelled).");
      return;
    }

    const wasChecked = await toggle.isChecked().catch(() => false);
    if (!wasChecked) await toggle.click();

    const urlBox = page.locator("code").filter({ hasText: /\/p\// }).first();
    await expect(urlBox).toBeVisible({ timeout: 10_000 });
    const text = (await urlBox.innerText()).trim();
    const match = text.match(/\/p\/([a-f0-9]+)/i);
    expect(match).toBeTruthy();
    const token = match![1];

    const publicPage = await context.newPage();
    await publicPage.goto(`/sk/p/${token}`);
    await expect(publicPage.getByText(/ISDOC|PDF|EUR|€/i).first()).toBeVisible({
      timeout: 15_000,
    });
  });
});
