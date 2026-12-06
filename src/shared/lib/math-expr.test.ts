import { describe, expect, it } from "vitest";
import { evalMathExpr, formatMathValue, normalizeMathExpr } from "./math-expr";

describe("evalMathExpr", () => {
  it("passes plain numbers and commas", () => {
    expect(evalMathExpr("12")).toBe(12);
    expect(evalMathExpr("12,5")).toBe(12.5);
    expect(evalMathExpr(7.25)).toBe(7.25);
  });

  it("evaluates arithmetic", () => {
    expect(evalMathExpr("8*12.5")).toBe(100);
    expect(evalMathExpr("(100+20)/2")).toBe(60);
    expect(evalMathExpr("2^3")).toBe(8);
    expect(evalMathExpr("sqrt(16)")).toBe(4);
  });

  it("accepts SK decimal commas in expressions", () => {
    expect(evalMathExpr("8*12,5")).toBe(100);
    expect(normalizeMathExpr("8 * 12,5 €")).toBe("8*12.5");
  });

  it("rounds money", () => {
    expect(evalMathExpr("10/3", { decimals: 2 })).toBe(3.33);
  });

  it("rejects negatives when min is 0", () => {
    expect(evalMathExpr("-5", { min: 0 })).toBeNull();
    expect(evalMathExpr("1-3", { min: 0 })).toBeNull();
  });

  it("rejects invalid / unsafe input", () => {
    expect(evalMathExpr("")).toBeNull();
    expect(evalMathExpr("not-a-math")).toBeNull();
    expect(evalMathExpr("import(\"x\")")).toBeNull();
  });
});

describe("formatMathValue", () => {
  it("formats cleanly", () => {
    expect(formatMathValue(10)).toBe("10");
    expect(formatMathValue(10.5)).toBe("10.5");
    expect(formatMathValue(null)).toBe("");
  });
});
