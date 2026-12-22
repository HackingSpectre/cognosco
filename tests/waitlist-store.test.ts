// Integration test against a real PostgreSQL test database.
// Runs only when TEST_DATABASE_URL is set; never point it at production.
//   TEST_DATABASE_URL=postgres://user@localhost:5432/equinox_test npm test

import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Client } from "pg";

const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : "TEST_DATABASE_URL not set";

let store: typeof import("../lib/waitlist/store");

before(async () => {
  if (!url) return;
  process.env.DATABASE_URL = url;
  const client = new Client({ connectionString: url });
  await client.connect();
  await client.query("DROP TABLE IF EXISTS waitlist_entries");
  await client.query(readFileSync(join(__dirname, "..", "db", "schema.sql"), "utf8"));
  await client.query(readFileSync(join(__dirname, "..", "db", "schema.sql"), "utf8")); // idempotent
  await client.end();
  store = await import("../lib/waitlist/store");
});

after(async () => {
  if (store) await store.closeWaitlistPool();
});

const entry = { fullName: "Test Contact One", email: "test.one@example.test", organization: "Fictional Test Org", role: "Tester", designPartnerInterest: true };

test("an entry persists and is exported", { skip }, async () => {
  assert.equal(await store.addWaitlistEntry(entry, "test-v1"), "created");
  const rows = await store.listWaitlistEntries();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].email, "test.one@example.test");
  assert.equal(rows[0].design_partner_interest, true);
  assert.equal(rows[0].notice_version, "test-v1");
  assert.ok(rows[0].created_at instanceof Date);
});

test("a repeat email never changes the stored preferences", { skip }, async () => {
  assert.equal(await store.addWaitlistEntry({ ...entry, fullName: "Someone Else", designPartnerInterest: false }, "test-v2"), "exists");
  const rows = await store.listWaitlistEntries();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].full_name, "Test Contact One");
  assert.equal(rows[0].design_partner_interest, true);
});

test("the database rejects values outside the schema limits", { skip }, async () => {
  await assert.rejects(store.addWaitlistEntry({ ...entry, email: "UPPER@EXAMPLE.TEST" }, "v"));
  await assert.rejects(store.addWaitlistEntry({ ...entry, email: "long@example.test", fullName: "x".repeat(121) }, "v"));
});
