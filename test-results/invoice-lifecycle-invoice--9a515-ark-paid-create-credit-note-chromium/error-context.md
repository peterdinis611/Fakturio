# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: invoice-lifecycle.spec.ts >> invoice lifecycle >> issue, download pdf, mark paid, create credit note
- Location: e2e/invoice-lifecycle.spec.ts:9:3

# Error details

```
Error: browserType.launch: Executable doesn't exist at /var/folders/xb/vrgmk5s507z8kxzn4b2c_3tr0000gn/T/cursor-sandbox-cache/802112a0d15576b4780b13c76ba70964/playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell
╔════════════════════════════════════════════════════════════╗
║ Looks like Playwright was just installed or updated.       ║
║ Please run the following command to download new browsers: ║
║                                                            ║
║     npx playwright install                                 ║
║                                                            ║
║ <3 Playwright Team                                         ║
╚════════════════════════════════════════════════════════════╝
```