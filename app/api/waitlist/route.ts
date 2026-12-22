import { NextResponse } from "next/server";
import { WAITLIST_NOTICE } from "@/lib/site-config";
import { clientKey, createRateLimiter } from "@/lib/waitlist/rate-limit";
import { addWaitlistEntry, isWaitlistConfigured } from "@/lib/waitlist/store";
import { looksAutomated, validateWaitlist } from "@/lib/waitlist/validate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 8 * 1024;
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

function reply(status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // non-browser clients; still validated and rate-limited
  try {
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isWaitlistConfigured()) {
    return reply(503, { error: "unavailable", message: "Registration is temporarily unavailable. Please try again later." });
  }
  if (!sameOrigin(request)) {
    return reply(403, { error: "forbidden", message: "Please submit the form from the Equinox website." });
  }
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    return reply(415, { error: "unsupported", message: "Unsupported request." });
  }

  const limit = limiter.check(clientKey(request.headers));
  if (!limit.allowed) {
    return reply(429, { error: "rate_limited", message: "Too many attempts. Please wait a few minutes and try again." }, { "Retry-After": String(limit.retryAfterSeconds) });
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
      return reply(413, { error: "too_large", message: "That submission is too large." });
    }
    body = JSON.parse(text);
  } catch {
    return reply(400, { error: "bad_request", message: "We couldn't read that submission. Please try again." });
  }

  if (looksAutomated(body, Date.now())) {
    return reply(400, { error: "rejected", message: "We couldn't accept that submission. Please wait a moment and try again." });
  }

  const result = validateWaitlist(body);
  if (!result.ok) {
    return reply(422, { error: "invalid", message: "Please check the highlighted fields.", errors: result.errors });
  }

  try {
    // "created" and "exists" deliberately get the same response, so the form never reveals who is registered.
    await addWaitlistEntry(result.value, WAITLIST_NOTICE.version);
    return reply(200, { ok: true });
  } catch (error) {
    const code = (error as { code?: string }).code ?? "unknown";
    console.error(`[waitlist] storage error (${code})`);
    return reply(500, { error: "storage", message: "We couldn't save your registration. Please try again in a moment." });
  }
}
