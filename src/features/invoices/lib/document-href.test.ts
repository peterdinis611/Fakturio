import { describe, expect, it } from "vitest";
import { newDocumentHref } from "./document-href";

describe("newDocumentHref", () => {
  it("builds a plain invoice create link", () => {
    expect(newDocumentHref("Issued", "Invoice")).toEqual({
      href: "/invoices/new",
      labelKey: "newInvoice",
    });
  });

  it("builds expense create links under /expenses", () => {
    expect(newDocumentHref("Received", "Invoice")).toEqual({
      href: "/expenses/new?flow=Received",
      labelKey: "newExpense",
    });
  });

  it("returns null for credit notes", () => {
    expect(newDocumentHref("Issued", "CreditNote")).toBeNull();
  });

  it("labels proforma by flow", () => {
    expect(newDocumentHref("Issued", "Proforma")?.labelKey).toBe("newProforma");
    expect(newDocumentHref("Received", "Proforma")?.labelKey).toBe(
      "newExpenseProforma",
    );
  });
});
