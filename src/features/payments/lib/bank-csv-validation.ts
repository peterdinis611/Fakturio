import { parseCsv, type CsvTable } from "@/shared/lib/preview/parse-csv";

/** Mirrors backend PaymentImportService header aliases (normalized). */
const VS_HEADERS = [
  "vs",
  "variabilnysymbol",
  "variabilny",
  "variablesymbol",
  "reference",
  "poznamka",
  "sprava",
] as const;

const AMOUNT_HEADERS = [
  "suma",
  "amount",
  "castka",
  "ciastka",
  "credit",
  "kredit",
  "prijem",
  "objem",
] as const;

const DATE_HEADERS = [
  "datum",
  "date",
  "bookingdate",
  "valuedate",
  "datumpohybu",
  "datumzauctovania",
  "datumvaluty",
] as const;

const COUNTERPARTY_HEADERS = [
  "protistrana",
  "partner",
  "nazov",
  "counterparty",
  "meno",
  "odberatel",
  "platca",
] as const;

export const PAYMENT_CSV_SAMPLE =
  "Date;VS;Amount;Counterparty\n12.03.2026;20260001;120.00;Acme Ltd.";

export type BankCsvIssueCode =
  | "empty"
  | "no_rows"
  | "missing_vs_column"
  | "missing_amount_column"
  | "missing_date_column"
  | "empty_vs"
  | "invalid_amount"
  | "invalid_date"
  | "ragged_row";

export type BankCsvIssue = {
  level: "error" | "warning";
  code: BankCsvIssueCode;
  /** 0-based data row index (not including header). */
  rowIndex?: number;
  /** 0-based column index. */
  colIndex?: number;
};

export type BankCsvColumnRole = "vs" | "amount" | "date" | "counterparty" | null;

export type BankCsvValidation = {
  table: CsvTable;
  issues: BankCsvIssue[];
  errorCount: number;
  warningCount: number;
  canApply: boolean;
  roles: BankCsvColumnRole[];
  vsCol: number;
  amountCol: number;
  dateCol: number;
};

function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function findColumn(headers: string[], aliases: readonly string[]): number {
  const normalized = headers.map(normalizeHeader);
  for (let i = 0; i < normalized.length; i++) {
    if (aliases.includes(normalized[i] ?? "")) return i;
  }
  return -1;
}

/** Same rules as PaymentImportMatcher.ParseAmount. */
export function parseBankAmount(raw: string | null | undefined): number | null {
  if (!raw || !raw.trim()) return null;
  let cleaned = raw
    .trim()
    .replace(/€/g, "")
    .replace(/EUR/gi, "")
    .replace(/\s/g, "")
    .replace(/\u00a0/g, "");

  if (cleaned.includes(",") && cleaned.includes(".")) {
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  } else if (cleaned.includes(",")) {
    cleaned = cleaned.replace(",", ".");
  }

  const amount = Number.parseFloat(cleaned);
  return Number.isFinite(amount) ? amount : null;
}

const DATE_FORMATS = [
  /^(\d{4})-(\d{1,2})-(\d{1,2})$/,
  /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/,
  /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,
  /^(\d{1,2})\.(\d{1,2})\.(\d{2})$/,
];

/** Same formats as PaymentImportMatcher.ParseDate (best-effort). */
export function parseBankDate(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  const trimmed = raw.trim().replace(/^\+/, "");

  for (const re of DATE_FORMATS) {
    const m = trimmed.match(re);
    if (!m) continue;
    let y: number;
    let mo: number;
    let d: number;
    if (re.source.startsWith("^(\\d{4})")) {
      y = Number(m[1]);
      mo = Number(m[2]);
      d = Number(m[3]);
    } else if (m[3]!.length === 2) {
      d = Number(m[1]);
      mo = Number(m[2]);
      y = 2000 + Number(m[3]);
    } else {
      d = Number(m[1]);
      mo = Number(m[2]);
      y = Number(m[3]);
    }
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) {
      return null;
    }
    return `${String(y).padStart(4, "0")}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  const native = Date.parse(trimmed);
  if (!Number.isNaN(native)) {
    const dt = new Date(native);
    if (!Number.isNaN(dt.getTime())) {
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    }
  }
  return null;
}

function cellMarkKey(rowIndex: number, colIndex: number) {
  return `${rowIndex}:${colIndex}`;
}

export function validateBankCsv(text: string, maxRows = 250): BankCsvValidation {
  const trimmed = text.trim();
  const table = trimmed
    ? parseCsv(text, maxRows)
    : { headers: [], rows: [], delimiter: ";" as const };

  const issues: BankCsvIssue[] = [];

  if (!trimmed) {
    issues.push({ level: "error", code: "empty" });
    return {
      table,
      issues,
      errorCount: 1,
      warningCount: 0,
      canApply: false,
      roles: [],
      vsCol: -1,
      amountCol: -1,
      dateCol: -1,
    };
  }

  if (table.rows.length === 0) {
    issues.push({ level: "error", code: "no_rows" });
  }

  const vsCol = findColumn(table.headers, VS_HEADERS);
  const amountCol = findColumn(table.headers, AMOUNT_HEADERS);
  const dateCol = findColumn(table.headers, DATE_HEADERS);
  const partyCol = findColumn(table.headers, COUNTERPARTY_HEADERS);

  if (vsCol < 0) {
    issues.push({ level: "error", code: "missing_vs_column" });
  }
  if (amountCol < 0) {
    issues.push({ level: "warning", code: "missing_amount_column" });
  }
  if (dateCol < 0) {
    issues.push({ level: "warning", code: "missing_date_column" });
  }

  const roles: BankCsvColumnRole[] = table.headers.map((_, i) => {
    if (i === vsCol) return "vs";
    if (i === amountCol) return "amount";
    if (i === dateCol) return "date";
    if (i === partyCol) return "counterparty";
    return null;
  });

  const colCount = table.headers.length;
  for (let r = 0; r < table.rows.length; r++) {
    const row = table.rows[r] ?? [];
    if (row.length !== colCount) {
      issues.push({
        level: "warning",
        code: "ragged_row",
        rowIndex: r,
      });
    }

    if (vsCol >= 0) {
      const vs = (row[vsCol] ?? "").trim();
      if (!vs) {
        issues.push({
          level: "warning",
          code: "empty_vs",
          rowIndex: r,
          colIndex: vsCol,
        });
      }
    }

    if (amountCol >= 0) {
      const raw = (row[amountCol] ?? "").trim();
      if (raw && parseBankAmount(raw) == null) {
        issues.push({
          level: "warning",
          code: "invalid_amount",
          rowIndex: r,
          colIndex: amountCol,
        });
      }
    }

    if (dateCol >= 0) {
      const raw = (row[dateCol] ?? "").trim();
      if (raw && parseBankDate(raw) == null) {
        issues.push({
          level: "warning",
          code: "invalid_date",
          rowIndex: r,
          colIndex: dateCol,
        });
      }
    }
  }

  const errorCount = issues.filter((i) => i.level === "error").length;
  const warningCount = issues.filter((i) => i.level === "warning").length;

  return {
    table,
    issues,
    errorCount,
    warningCount,
    canApply: errorCount === 0 && table.rows.length > 0,
    roles,
    vsCol,
    amountCol,
    dateCol,
  };
}

export function buildCellIssueMap(
  issues: BankCsvIssue[],
): Map<string, "error" | "warning"> {
  const map = new Map<string, "error" | "warning">();
  for (const issue of issues) {
    if (issue.rowIndex == null || issue.colIndex == null) continue;
    const key = cellMarkKey(issue.rowIndex, issue.colIndex);
    const prev = map.get(key);
    if (prev === "error") continue;
    map.set(key, issue.level);
  }
  return map;
}

export { cellMarkKey };
