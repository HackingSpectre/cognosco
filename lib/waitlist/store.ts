// Private, persistent waitlist storage in PostgreSQL.
// Configure with DATABASE_URL. The table is created by `npm run db:migrate` (db/schema.sql).
// Server-only: never import this module from client components.

import { Pool } from "pg";
import type { WaitlistInput } from "./validate";

export type WaitlistRow = {
  full_name: string;
  email: string;
  organization: string;
  role: string;
  design_partner_interest: boolean;
  created_at: Date;
  notice_version: string;
};

export function isWaitlistConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

const globalForPool = globalThis as unknown as { __equinoxPool?: Pool };

function pool(): Pool {
  if (!isWaitlistConfigured()) throw new Error("DATABASE_URL is not configured");
  if (!globalForPool.__equinoxPool) {
    globalForPool.__equinoxPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: Number(process.env.DATABASE_POOL_MAX ?? 5),
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 30_000,
    });
  }
  return globalForPool.__equinoxPool;
}

/**
 * Store an entry. A repeat email is left untouched (no one can change another
 * person's preferences); the caller gives the same neutral response either way.
 */
export async function addWaitlistEntry(input: WaitlistInput, noticeVersion: string): Promise<"created" | "exists"> {
  const result = await pool().query(
    `INSERT INTO waitlist_entries (full_name, email, organization, role, design_partner_interest, notice_version)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (email) DO NOTHING
     RETURNING id`,
    [input.fullName, input.email, input.organization, input.role, input.designPartnerInterest, noticeVersion],
  );
  return result.rowCount === 1 ? "created" : "exists";
}

export async function listWaitlistEntries(): Promise<WaitlistRow[]> {
  const result = await pool().query<WaitlistRow>(
    `SELECT full_name, email, organization, role, design_partner_interest, created_at, notice_version
     FROM waitlist_entries
     ORDER BY created_at ASC, id ASC`,
  );
  return result.rows;
}

export async function closeWaitlistPool(): Promise<void> {
  if (globalForPool.__equinoxPool) {
    await globalForPool.__equinoxPool.end();
    globalForPool.__equinoxPool = undefined;
  }
}
