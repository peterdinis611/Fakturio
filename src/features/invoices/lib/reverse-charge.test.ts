import { describe, expect, it } from "vitest";
import { allItemsZeroVat, isReverseCharge } from "./reverse-charge";

describe("isReverseCharge", () => {
  it("is true for EU B2B cross-border with zero VAT lines", () => {
    expect(
      isReverseCharge({
        sellerIsVatPayer: true,
        sellerCountry: "SK",
        customerCountry: "CZ",
        customerIcDph: "CZ12345678",
        itemsAllZeroVat: true,
      }),
    ).toBe(true);
  });

  it("is false for domestic SK sales", () => {
    expect(
      isReverseCharge({
        sellerIsVatPayer: true,
        sellerCountry: "SK",
        customerCountry: "SK",
        customerIcDph: "SK1234567890",
        itemsAllZeroVat: true,
      }),
    ).toBe(false);
  });

  it("is false without buyer VAT id", () => {
    expect(
      isReverseCharge({
        sellerIsVatPayer: true,
        sellerCountry: "SK",
        customerCountry: "DE",
        customerIcDph: null,
        itemsAllZeroVat: true,
      }),
    ).toBe(false);
  });

  it("is false when lines still carry VAT", () => {
    expect(
      isReverseCharge({
        sellerIsVatPayer: true,
        sellerCountry: "SK",
        customerCountry: "AT",
        customerIcDph: "ATU12345678",
        itemsAllZeroVat: false,
      }),
    ).toBe(false);
  });
});

describe("allItemsZeroVat", () => {
  it("requires at least one item", () => {
    expect(allItemsZeroVat([])).toBe(false);
    expect(allItemsZeroVat(null)).toBe(false);
  });

  it("is true only when every line is 0 %", () => {
    expect(allItemsZeroVat([{ vatRate: 0 }, { vatRate: "0" }])).toBe(true);
    expect(allItemsZeroVat([{ vatRate: 0 }, { vatRate: 23 }])).toBe(false);
  });
});
