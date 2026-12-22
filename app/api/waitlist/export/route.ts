import { createHash, timingSafeEqual } from "node:crypto";
import { toCsv } from "@/lib/waitlist/csv";
import { clientKey, createRateLimiter } from "@/lib/waitlist/rate-limit";
import { isWaitlistConfigured, listWaitlistEntries } from "@/lib/waitlist/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Protected CSV export for authorized Equinox team members.
// Disabled (404) unless WAITLIST_EXPORT_TOKEN is set to a long random secret.
// Usage: curl -H "Authorization: Bearer $WAITLIST_EXPORT_TOKEN" https://<site>/api/waitlist/export -o waitlist.csv

const MIN_TOKEN_LENGTH = 32;
const failures = createRateLimiter({ limit: 10, windowMs: 15 * 60 * 1000 });

const PRIVATE_HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

function notFound() {
  return new Response("Not found", { status: 404, headers: PRIVATE_HEADERS });
}

export async function GET(request: Request) {
  const token = process.env.WAITLIST_EXPORT_TOKEN?.trim() ?? "";
  if (token.length < MIN_TOKEN_LENGTH || !isWaitlistConfigured()) return notFound();

  const key = clientKey(request.headers);
  const header = request.headers.get("authorization") ?? "";
  const supplied = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!supplied || !timingSafeEqual(digest(supplied), digest(token))) {
    const limit = failures.check(key);
    if (!limit.allowed) return new Response("Too many attempts", { status: 429, headers: { ...PRIVATE_HEADERS, "Retry-After": String(limit.retryAfterSeconds) } });
    return new Response("Unauthorized", { status: 401, headers: { ...PRIVATE_HEADERS, "WWW-Authenticate": "Bearer" } });
  }

  try {
    const rows = await listWaitlistEntries();
    const stamp = new Date().toISOString().slice(0, 10);
    return new Response(toCsv(rows), {
      status: 200,
      headers: {
        ...PRIVATE_HEADERS,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="equinox-waitlist-${stamp}.csv"`,
      },
    });
  } catch (error) {
    console.error(`[waitlist-export] storage error (${(error as { code?: string }).code ?? "unknown"})`);
    return new Response("Export failed", { status: 500, headers: PRIVATE_HEADERS });
  }
}
