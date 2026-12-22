// Export waitlist entries as CSV for authorized team members.
// Usage: DATABASE_URL=postgres://... npm run waitlist:export -- waitlist.csv
//        (omit the file name to print to stdout)
import { writeFileSync } from "node:fs";
import { toCsv } from "../lib/waitlist/csv";
import { closeWaitlistPool, listWaitlistEntries } from "../lib/waitlist/store";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }
  const rows = await listWaitlistEntries();
  const csv = toCsv(rows);
  const out = process.argv[2];
  if (out) {
    writeFileSync(out, csv, { mode: 0o600 });
    console.error(`Wrote ${rows.length} entries to ${out}`);
  } else {
    process.stdout.write(csv);
  }
}

main()
  .catch((error) => {
    console.error(`Export failed: ${(error as Error).message}`);
    process.exitCode = 1;
  })
  .finally(() => closeWaitlistPool());
