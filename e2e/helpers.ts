import { expect, type Page } from "@playwright/test";

/** Demo login used across e2e specs. Needs Development seed + running API. */
export async function loginAsDemo(page: Page) {
  await page.goto("/sk/sign-in");

  const demo = page.getByRole("button", { name: /demo|ukážka|vzor/i });
  if (await demo.isVisible().catch(() => false)) {
    await demo.click();
  } else {
    await page.getByLabel(/e-?mail/i).fill("demo@fakturio.sk");
    await page.getByLabel(/heslo|password/i).fill("Demo123!");
    await page
      .getByRole("button", {
        name: /prihlásiť|sign in|anmelden|přihlásit/i,
      })
      .click();
  }

  await page.waitForURL(/\/(sk|en|cs|de)\/(dashboard|invoices)/, {
    timeout: 30_000,
  });
  await expect(page).toHaveURL(/\/(sk|en|cs|de)\//);
}
