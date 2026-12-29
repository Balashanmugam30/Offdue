import { paiseToDecimalString } from "./primitives";
import type {
  AccountSummary,
  CalendarItem,
  EffectiveLedgerEvent,
  GoalSummary,
  LoanSummary,
} from "./types";

/**
 * Neutralizes spreadsheet formula injection (CWE-1236): prefixes values starting with
 * =, +, -, @, \t, or \r with a leading single quote before RFC-4180 quoting.
 */
export function sanitizeCsvCell(raw: string | number | null | undefined): string {
  if (raw === null || raw === undefined) return "";
  let s = String(raw);
  // Mitigate formula triggers in Excel, LibreOffice, and Google Sheets.
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  // Also strip NUL bytes.
  s = s.replace(/\0/g, "");
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildCsvDocument(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const headerLine = headers.map((h) => sanitizeCsvCell(h)).join(",");
  const bodyLines = rows.map((row) => row.map((cell) => sanitizeCsvCell(cell)).join(","));
  return [headerLine, ...bodyLines].join("\r\n") + "\r\n";
}

export function exportLedgerEventsCsv(
  events: EffectiveLedgerEvent[],
  accountNames: Map<string, string>,
  loanNames: Map<string, string>,
  goalNames: Map<string, string>,
  memberNames: Map<string, string>
): string {
  const headers = [
    "Event ID",
    "Date (IST)",
    "Effective Type",
    "Raw Event Type",
    "Amount (INR)",
    "Account",
    "To Account",
    "Category",
    "Loan",
    "Goal",
    "Member",
    "Principal (INR)",
    "Interest (INR)",
    "Fees (INR)",
    "Other (INR)",
    "Unallocated (INR)",
    "Sync State",
    "Status Flags",
    "Reference Event ID",
    "Accepted At (UTC)",
    "Notes",
  ];
  const rows = events.map((ev) => {
    const flags: string[] = [...ev.flags];
    if (ev.isReversed) flags.push("reversed");
    if (ev.isSuperseded) flags.push("superseded");
    if (ev.isCorrection) flags.push("correction");
    return [
      ev.eventId,
      ev.occurredDate,
      ev.effectiveType,
      ev.type,
      paiseToDecimalString(ev.amountPaise),
      ev.accountId ? (accountNames.get(ev.accountId) ?? ev.accountId) : "",
      ev.toAccountId ? (accountNames.get(ev.toAccountId) ?? ev.toAccountId) : "",
      ev.category ?? "",
      ev.loanId ? (loanNames.get(ev.loanId) ?? ev.loanId) : "",
      ev.goalId ? (goalNames.get(ev.goalId) ?? ev.goalId) : "",
      ev.householdMemberId ? (memberNames.get(ev.householdMemberId) ?? ev.householdMemberId) : "",
      ev.allocation ? paiseToDecimalString(ev.allocation.principalPaise) : "",
      ev.allocation ? paiseToDecimalString(ev.allocation.interestPaise) : "",
      ev.allocation ? paiseToDecimalString(ev.allocation.feePaise) : "",
      ev.allocation ? paiseToDecimalString(ev.allocation.otherPaise) : "",
      ev.allocation ? paiseToDecimalString(ev.allocation.unallocatedPaise) : "",
      ev.syncState,
      flags.join("; "),
      ev.referenceEventId ?? "",
      ev.acceptedAt ?? "pending",
      ev.notes ?? "",
    ];
  });
  return buildCsvDocument(headers, rows);
}

export function exportAccountsCsv(accounts: AccountSummary[]): string {
  const headers = [
    "Account ID",
    "Name",
    "Type",
    "Status",
    "Balance (INR)",
    "Confirmed Balance (INR)",
    "Pending Delta (INR)",
    "Inflow (INR)",
    "Outflow (INR)",
    "Negative Balance Warning",
  ];
  const rows = accounts.map((a) => [
    a.account.accountId,
    a.account.name,
    a.account.type,
    a.account.active ? "active" : "archived",
    paiseToDecimalString(a.balancePaise),
    paiseToDecimalString(a.confirmedBalancePaise),
    paiseToDecimalString(a.pendingDeltaPaise),
    paiseToDecimalString(a.inflowPaise),
    paiseToDecimalString(a.outflowPaise),
    a.negativeBalanceWarning ? "yes" : "no",
  ]);
  return buildCsvDocument(headers, rows);
}

export function exportLoansCsv(loans: LoanSummary[]): string {
  const headers = [
    "Loan ID",
    "Name",
    "Lender",
    "Type",
    "Status",
    "Verification",
    "Original Principal (INR)",
    "Outstanding Principal (INR)",
    "Principal Paid (INR)",
    "Interest Paid (INR)",
    "Fees Paid (INR)",
    "Unallocated Paid (INR)",
    "Total Cash Paid (INR)",
    "Next Due Date",
  ];
  const rows = loans.map((l) => [
    l.loan.loanId,
    l.loan.name,
    l.loan.lender,
    l.loan.loanType,
    l.loan.status,
    l.loan.verificationStatus,
    l.loan.originalPrincipalPaise !== null ? paiseToDecimalString(l.loan.originalPrincipalPaise) : "unknown",
    l.outstandingPrincipalPaise !== null ? paiseToDecimalString(l.outstandingPrincipalPaise) : "unknown",
    paiseToDecimalString(l.principalPaidPaise),
    paiseToDecimalString(l.interestPaidPaise),
    paiseToDecimalString(l.feesPaidPaise),
    paiseToDecimalString(l.unallocatedPaidPaise),
    paiseToDecimalString(l.totalCashPaidPaise),
    l.loan.nextDueDate || "unknown",
  ]);
  return buildCsvDocument(headers, rows);
}

export function exportGoalsCsv(goals: GoalSummary[]): string {
  const headers = [
    "Goal ID",
    "Name",
    "Type",
    "Status",
    "Target (INR)",
    "Earmarked (INR)",
    "Remaining (INR)",
    "Target Date",
  ];
  const rows = goals.map((g) => [
    g.goal.goalId,
    g.goal.name,
    g.goal.goalType,
    g.goal.status,
    g.goal.targetAmountPaise !== null ? paiseToDecimalString(g.goal.targetAmountPaise) : "unknown",
    paiseToDecimalString(g.netEarmarkedPaise),
    g.remainingPaise !== null ? paiseToDecimalString(g.remainingPaise) : "unknown",
    g.goal.targetDate || "unknown",
  ]);
  return buildCsvDocument(headers, rows);
}

function escapeIcsText(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/**
 * Generates an RFC-5545 .ics calendar file for dated payment items (synthetic-safe, user-initiated).
 */
export function buildCalendarIcs(items: CalendarItem[]): string {
  const dated = items.filter((item) => /^\d{4}-\d{2}-\d{2}$/.test(item.date));
  const nowStamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Offdue//Family Finance Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  for (const item of dated) {
    const dt = item.date.replace(/-/g, "");
    const amountNote =
      item.amountPaise !== null
        ? `Planned amount: INR ${paiseToDecimalString(item.amountPaise)}`
        : "Amount: unknown";
    lines.push(
      "BEGIN:VEVENT",
      `UID:${escapeIcsText(item.id)}@offdue.local`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${dt}`,
      `SUMMARY:${escapeIcsText(`Offdue: ${item.title}`)}`,
      `DESCRIPTION:${escapeIcsText(`${amountNote} | Status: ${item.status} | Category: ${item.category}`)}`,
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
