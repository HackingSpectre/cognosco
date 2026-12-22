import { test } from "node:test";
import assert from "node:assert/strict";
import { csvCell, toCsv } from "../lib/waitlist/csv";
import { createRateLimiter } from "../lib/waitlist/rate-limit";
import { cleanText, looksAutomated, MIN_FILL_MS, validateWaitlist } from "../lib/waitlist/validate";

const valid = { fullName: "  Ada   Test ", email: " Ada.Test@Example.ORG ", organization: "Independent / Not affiliated", role: "Student", designPartnerInterest: "yes" };

test("valid input is normalized", () => {
  const r = validateWaitlist(valid);
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.deepStrictEqual(r.value, { fullName: "Ada Test", email: "ada.test@example.org", organization: "Independent / Not affiliated", role: "Student", designPartnerInterest: true });
  const no = validateWaitlist({ ...valid, designPartnerInterest: "no" });
  assert.ok(no.ok && no.value.designPartnerInterest === false);
});

test("every field is required", () => {
  const r = validateWaitlist({});
  assert.ok(!r.ok);
  if (r.ok) return;
  assert.deepStrictEqual(Object.keys(r.errors).sort(), ["designPartnerInterest", "email", "fullName", "organization", "role"]);
});

test("invalid values are rejected with field messages", () => {
  for (const [patch, field] of [
    [{ email: "not-an-email" }, "email"],
    [{ email: "a@b" }, "email"],
    [{ fullName: "x".repeat(121) }, "fullName"],
    [{ fullName: "https://spam.example" }, "fullName"],
    [{ organization: "o".repeat(161) }, "organization"],
    [{ role: "r".repeat(121) }, "role"],
    [{ designPartnerInterest: "maybe" }, "designPartnerInterest"],
  ] as const) {
    const r = validateWaitlist({ ...valid, ...patch });
    assert.ok(!r.ok, JSON.stringify(patch));
    if (!r.ok) assert.ok(r.errors[field], `expected error on ${field}`);
  }
});

test("only the five fields are kept", () => {
  const r = validateWaitlist({ ...valid, phone: "123", admin: true });
  assert.ok(r.ok);
  if (r.ok) assert.deepStrictEqual(Object.keys(r.value).sort(), ["designPartnerInterest", "email", "fullName", "organization", "role"]);
});

test("control characters are stripped", () => {
  assert.equal(cleanText("A\u0000B\u200B  C\n"), "A B C");
});

test("bot signals: honeypot, too fast, missing timestamp", () => {
  const now = 1_000_000;
  assert.equal(looksAutomated({ website: "", startedAt: now - MIN_FILL_MS - 1 }, now), false);
  assert.equal(looksAutomated({ website: "http://x", startedAt: now - 60_000 }, now), true);
  assert.equal(looksAutomated({ website: "", startedAt: now - 500 }, now), true);
  assert.equal(looksAutomated({ website: "" }, now), true);
});

test("rate limiter allows the limit, then blocks until the window passes", () => {
  const rl = createRateLimiter({ limit: 3, windowMs: 1000 });
  assert.ok(rl.check("a", 0).allowed);
  assert.ok(rl.check("a", 10).allowed);
  assert.ok(rl.check("a", 20).allowed);
  const blocked = rl.check("a", 30);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSeconds >= 1);
  assert.ok(rl.check("b", 30).allowed);
  assert.ok(rl.check("a", 1001).allowed);
});

test("CSV export quotes cells and neutralizes formulas", () => {
  assert.equal(csvCell('He said "hi"'), '"He said ""hi"""');
  assert.equal(csvCell("=HYPERLINK(1)"), `"'=HYPERLINK(1)"`);
  const csv = toCsv([
    { full_name: "Ada Test", email: "ada@example.org", organization: "Org, Inc", role: "+Role", design_partner_interest: true, created_at: new Date("2026-12-22T10:00:00Z"), notice_version: "2026-12-22" },
  ]);
  assert.equal(csv, 'full_name,email,organization,role,design_partner_interest,created_at,notice_version\r\n"Ada Test","ada@example.org","Org, Inc","\'+Role","yes","2026-12-22T10:00:00.000Z","2026-12-22"\r\n');
});
