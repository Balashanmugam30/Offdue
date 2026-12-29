export const MAX_PAISE = Number.MAX_SAFE_INTEGER;
export const MIN_SIGNED_PAISE = -Number.MAX_SAFE_INTEGER;
export const APP_TIMEZONE = "Asia/Kolkata";
export const MAX_BASIS_POINTS = 10000; // 100.00% p.a.

/**
 * Parses a strict non-negative rupee decimal string (e.g. "1250", "1250.5", "1250.75")
 * into exact integer paise using BigInt arithmetic. Rejects negative, leading zeros
 * ("01.00"), whitespace, scientific notation, commas, or >2 decimal places.
 */
export function decimalRupeesToPaise(input: string): number {
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(input)) {
    throw new Error(
      "Amount must be a non-negative rupee amount with at most two decimal places."
    );
  }
  const [rupees, fraction = ""] = input.split(".");
  const paise = BigInt(rupees) * 100n + BigInt((fraction + "00").slice(0, 2));
  if (paise > BigInt(MAX_PAISE)) {
    throw new Error("Amount exceeds the safe integer limit.");
  }
  return Number(paise);
}

/**
 * Parses a user-facing signed rupee string (e.g. "-500.25" or "500.25") for planning deltas.
 */
export function signedDecimalRupeesToPaise(input: string): number {
  const trimmed = input.trim();
  if (trimmed.startsWith("-")) {
    const abs = decimalRupeesToPaise(trimmed.slice(1));
    return abs === 0 ? 0 : -abs;
  }
  return decimalRupeesToPaise(trimmed);
}

/**
 * Parses a percentage string (e.g. "10.5", "8.75", "12") into integer basis points (1050, 875, 1200).
 */
export function percentToBasisPoints(input: string): number {
  const trimmed = input.trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(trimmed)) {
    throw new Error("Interest rate must be a non-negative percentage with at most two decimals.");
  }
  const [whole, fraction = ""] = trimmed.split(".");
  const bps = BigInt(whole) * 100n + BigInt((fraction + "00").slice(0, 2));
  if (bps > BigInt(MAX_BASIS_POINTS)) {
    throw new Error("Interest rate cannot exceed 100%.");
  }
  return Number(bps);
}

export function formatBasisPoints(bps: number | null | undefined): string {
  if (bps === null || bps === undefined || !Number.isSafeInteger(bps) || bps < 0) {
    return "Unknown";
  }
  const whole = Math.floor(bps / 100);
  const frac = String(bps % 100).padStart(2, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}%` : `${whole}%`;
}

/**
 * Parses grams string (e.g. "8", "12.345") to integer milligrams to avoid floating-point drift.
 */
export function gramsToMilligrams(input: string): number {
  const trimmed = input.trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(trimmed)) {
    throw new Error("Weight must be a non-negative gram value with at most three decimals.");
  }
  const [whole, fraction = ""] = trimmed.split(".");
  const mg = BigInt(whole) * 1000n + BigInt((fraction + "000").slice(0, 3));
  if (mg <= 0n || mg > 10_000_000n) {
    throw new Error("Weight must be between 0.001 g and 10,000 g.");
  }
  return Number(mg);
}

export function formatWeight(weightMilligrams: number, unit: "g" | "sovereign"): string {
  if (!Number.isSafeInteger(weightMilligrams) || weightMilligrams <= 0) {
    return "Unknown";
  }
  const gWhole = Math.floor(weightMilligrams / 1000);
  const gFrac = String(weightMilligrams % 1000).padStart(3, "0").replace(/0+$/, "");
  const gramsStr = gFrac ? `${gWhole}.${gFrac} g` : `${gWhole} g`;
  if (unit === "sovereign") {
    // 1 sovereign (pavan) = 8 grams = 8000 mg
    const sovHundredths = Math.round((weightMilligrams * 100) / 8000);
    const sWhole = Math.floor(sovHundredths / 100);
    const sFrac = String(sovHundredths % 100).padStart(2, "0").replace(/0+$/, "");
    const sovStr = sFrac ? `${sWhole}.${sFrac} sov` : `${sWhole} sov`;
    return `${sovStr} (${gramsStr})`;
  }
  return gramsStr;
}

/**
 * Formats safe non-negative integer paise as Indian Rupees with Indian digit grouping.
 */
export function formatPaiseINR(paise: number, locale = "en-IN"): string {
  if (!Number.isSafeInteger(paise) || paise < 0) {
    throw new Error("Paise must be a safe non-negative integer.");
  }
  return formatPaiseWithSign(paise, locale);
}

/**
 * Formats safe signed integer paise (e.g. shortfalls, net cash flow, negative recorded balance).
 */
export function formatSignedPaiseINR(paise: number, locale = "en-IN"): string {
  if (!Number.isSafeInteger(paise)) {
    throw new Error("Paise must be a safe integer.");
  }
  if (paise < 0) {
    return `-${formatPaiseWithSign(Math.abs(paise), locale)}`;
  }
  return formatPaiseWithSign(paise, locale);
}

function formatPaiseWithSign(absPaise: number, locale: string): string {
  const rupees = Math.floor(absPaise / 100);
  const fraction = absPaise % 100;
  // Format integer rupees using Intl to keep Indian digit grouping exact even near MAX_SAFE_INTEGER.
  const formattedRupees = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: fraction === 0 ? 2 : 2,
    maximumFractionDigits: 2,
  }).format(rupees + fraction / 100);
  return formattedRupees;
}

/**
 * Safe integer addition using BigInt overflow verification.
 */
export function addPaise(a: number, b: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
    throw new Error("Cannot add non-safe integer paise values.");
  }
  const sum = BigInt(a) + BigInt(b);
  if (sum > BigInt(MAX_PAISE) || sum < BigInt(MIN_SIGNED_PAISE)) {
    throw new Error("Paise arithmetic overflow.");
  }
  return Number(sum);
}

/**
 * Safe integer subtraction using BigInt overflow verification.
 */
export function subtractPaise(a: number, b: number): number {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
    throw new Error("Cannot subtract non-safe integer paise values.");
  }
  const diff = BigInt(a) - BigInt(b);
  if (diff > BigInt(MAX_PAISE) || diff < BigInt(MIN_SIGNED_PAISE)) {
    throw new Error("Paise arithmetic overflow.");
  }
  return Number(diff);
}

/**
 * Converts integer paise back to plain decimal string for inputs/CSV (e.g. 125050 -> "1250.50").
 */
export function paiseToDecimalString(paise: number): string {
  if (!Number.isSafeInteger(paise)) {
    throw new Error("Paise must be a safe integer.");
  }
  const negative = paise < 0;
  const abs = BigInt(Math.abs(paise));
  const rupees = abs / 100n;
  const frac = (abs % 100n).toString().padStart(2, "0");
  return `${negative ? "-" : ""}${rupees.toString()}.${frac}`;
}

export function formatKolkataDate(date: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: APP_TIMEZONE,
  }).format(date);
}

/**
 * Returns the YYYY-MM-DD calendar date in Asia/Kolkata for a given Date instant.
 */
export function toKolkataDateString(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "";
  const month = parts.find((p) => p.type === "month")?.value ?? "";
  const day = parts.find((p) => p.type === "day")?.value ?? "";
  return `${year}-${month}-${day}`;
}

export function todayKolkataDateString(): string {
  return toKolkataDateString(new Date());
}

/**
 * Returns YYYY-MM month key in Asia/Kolkata from a YYYY-MM-DD string or Date.
 */
export function toMonthKey(dateOrStr: Date | string): string {
  if (typeof dateOrStr === "string") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOrStr)) {
      throw new Error(`Invalid date string: ${dateOrStr}`);
    }
    return dateOrStr.slice(0, 7);
  }
  return toKolkataDateString(dateOrStr).slice(0, 7);
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) {
    throw new Error(`Invalid month key: ${monthKey}`);
  }
  const [y, m] = monthKey.split("-").map(Number);
  const totalMonths = y * 12 + (m - 1) + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = (totalMonths % 12) + 1;
  return `${String(nextYear).padStart(4, "0")}-${String(nextMonth).padStart(2, "0")}`;
}

export function formatMonthLabel(monthKey: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
  const [y, m] = monthKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 15));
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: APP_TIMEZONE,
  }).format(dt);
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return "Unknown date";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: APP_TIMEZONE,
  }).format(dt);
}

export function daysInMonth(year: number, month1To12: number): number {
  return new Date(Date.UTC(year, month1To12, 0)).getUTCDate();
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (m < 1 || m > 12) return false;
  return d >= 1 && d <= daysInMonth(y, m);
}

/**
 * Computes exact integer percentage (0..100) clamped safely, or null when denominator is invalid/unknown.
 */
export function safePercent(numerator: number, denominator: number | null | undefined): number | null {
  if (denominator === null || denominator === undefined || !Number.isSafeInteger(denominator) || denominator <= 0) {
    return null;
  }
  if (!Number.isSafeInteger(numerator)) return null;
  const pct = Number((BigInt(numerator) * 100n) / BigInt(denominator));
  return Math.max(0, Math.min(100, pct));
}

export function newEventId(): string {
  return crypto.randomUUID();
}

export type SyncState = "pending" | "confirmed" | "rejected" | "reconciliation-required";

/**
 * Preserved Phase 1 LedgerEvent shape for backwards-compatible imports.
 * Full canonical event schema lives in ./types.ts.
 */
export type LedgerEvent = {
  schemaVersion: 1;
  eventId: string;
  workspaceId: string;
  type:
    | "opening-balance"
    | "income"
    | "expense"
    | "transfer"
    | "loan-disbursement"
    | "loan-payment"
    | "goal-allocation"
    | "goal-withdrawal"
    | "correction"
    | "reversal";
  amountPaise: number;
  actorUid: string;
  occurredAt: string;
  occurredDate?: string;
  acceptedAt: string | null;
  state: SyncState;
  referenceEventId?: string;
};
