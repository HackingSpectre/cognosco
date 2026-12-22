// Key and timestamp normalization for the synthetic schema only.

/** Uppercase and strip every non-alphanumeric character: " enc_0011 " -> "ENC0011". */
export function normKey(value: unknown): string {
  return typeof value === "string" ? value.toUpperCase().replace(/[^A-Z0-9]/g, "") : "";
}

const ISO_WITH_OFFSET = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?([+-])(\d{2}):(\d{2})$/;

/**
 * Parse an ISO-8601 timestamp with an explicit UTC offset into epoch milliseconds.
 * Returns null for missing or malformed values, so they can be excluded and flagged.
 */
export function parseTimestamp(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const m = ISO_WITH_OFFSET.exec(value);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, sign, oh, om] = m;
  const local = Date.UTC(+y, +mo - 1, +d, +h, +mi, s ? +s : 0);
  const check = new Date(local);
  if (check.getUTCFullYear() !== +y || check.getUTCMonth() !== +mo - 1 || check.getUTCDate() !== +d || +h > 23 || +mi > 59) return null;
  const offset = (+oh * 60 + +om) * 60_000 * (sign === "+" ? 1 : -1);
  return local - offset;
}

/** Whole minutes between two instants, truncated toward zero (matches the reference). */
export function minutesBetween(start: number, end: number): number {
  return Math.trunc((end - start) / 60_000);
}
