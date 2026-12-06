import { all, create } from "mathjs";

const math = create(all, {
  number: "number",
  precision: 14,
});

const limitedEvaluate = math.evaluate.bind(math);

math.import(
  {
    import: () => {
      throw new Error("import is disabled");
    },
    createUnit: () => {
      throw new Error("createUnit is disabled");
    },
    reviver: () => {
      throw new Error("reviver is disabled");
    },
    evaluate: () => {
      throw new Error("evaluate is disabled");
    },
    parse: () => {
      throw new Error("parse is disabled");
    },
    simplify: () => {
      throw new Error("simplify is disabled");
    },
    derivative: () => {
      throw new Error("derivative is disabled");
    },
    resolve: () => {
      throw new Error("resolve is disabled");
    },
  },
  { override: true },
);

/** Normalize SK/CZ decimal commas and strip currency noise before mathjs. */
export function normalizeMathExpr(raw: string): string {
  return raw
    .trim()
    .replace(/\s+/g, "")
    .replace(/€|eur/gi, "")
    .replace(/,/g, ".");
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "bigint") return Number(value);
  if (value && typeof value === "object" && "toNumber" in value) {
    try {
      const n = (value as { toNumber: () => number }).toNumber();
      return Number.isFinite(n) ? n : null;
    } catch {
      return null;
    }
  }
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export type EvalMathOptions = {
  /** Round result (e.g. 2 for money). */
  decimals?: number;
  /** Reject values below min (prices/qty). */
  min?: number;
  max?: number;
};

const PLAIN_NUMBER = /^-?\d+([.,]\d+)?$/;

/**
 * Evaluate a math expression (`12*3.5`, `(100+20)/2`, `2^3`).
 * Plain numbers pass through. Returns null when invalid / non-finite.
 */
export function evalMathExpr(
  raw: string | number | null | undefined,
  options: EvalMathOptions = {},
): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? clampRound(raw, options) : null;
  }

  const text = String(raw).trim();
  if (!text) return null;

  if (PLAIN_NUMBER.test(text)) {
    return clampRound(Number(text.replace(",", ".")), options);
  }

  const expr = normalizeMathExpr(text);
  if (!expr) return null;

  try {
    const result = limitedEvaluate(expr);
    if (
      result &&
      typeof result === "object" &&
      ("isComplex" in result || "size" in result)
    ) {
      return null;
    }
    if (Array.isArray(result)) return null;
    const n = toFiniteNumber(result);
    if (n === null) return null;
    return clampRound(n, options);
  } catch {
    return null;
  }
}

function clampRound(value: number, options: EvalMathOptions): number | null {
  let n = value;
  if (options.min !== undefined && n < options.min) return null;
  if (options.max !== undefined && n > options.max) return null;
  if (options.decimals !== undefined) {
    const f = 10 ** options.decimals;
    n = Math.round(n * f) / f;
  }
  return Number.isFinite(n) ? n : null;
}

/** Format a stored number for the expression input. */
export function formatMathValue(
  value: number | null | undefined,
  decimals = 2,
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "";
  if (Number.isInteger(value)) return String(value);
  const rounded = Number(value.toFixed(decimals));
  return String(rounded);
}
