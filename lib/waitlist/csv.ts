// CSV export of waitlist entries, safe to open in spreadsheet software.

import type { WaitlistRow } from "./store";

export const CSV_COLUMNS = ["full_name", "email", "organization", "role", "design_partner_interest", "created_at", "notice_version"] as const;

/** Quote every cell and neutralize leading characters that spreadsheets treat as formulas. */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(rows: WaitlistRow[]): string {
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of rows) {
    lines.push(
      [r.full_name, r.email, r.organization, r.role, r.design_partner_interest ? "yes" : "no", r.created_at.toISOString(), r.notice_version].map(csvCell).join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}
