// Validation and normalization for the five waitlist fields. Shared by the
// browser (for instant feedback) and the server (the authority).

export type WaitlistInput = {
  fullName: string;
  email: string;
  organization: string;
  role: string;
  designPartnerInterest: boolean;
};

export type WaitlistField = keyof WaitlistInput;
export type FieldErrors = Partial<Record<WaitlistField, string>>;

export const LIMITS = {
  fullName: { min: 2, max: 120 },
  email: { max: 254 },
  organization: { min: 1, max: 160 },
  role: { min: 2, max: 120 },
} as const;

// Pragmatic address check: one @, a dotted domain, no spaces. The real test is the follow-up email.
const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@.]{2,}$/;
const URLISH = /(https?:\/\/|www\.)/i;

/** Trim, apply Unicode NFC, drop control characters and collapse runs of whitespace. */
export function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .normalize("NFC")
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202F\u2060\uFEFF]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeEmail(value: unknown): string {
  return cleanText(value).replace(/\s/g, "").toLowerCase();
}

function parseInterest(value: unknown): boolean | null {
  if (value === true || value === "yes") return true;
  if (value === false || value === "no") return false;
  return null;
}

export type ValidationResult = { ok: true; value: WaitlistInput } | { ok: false; errors: FieldErrors };

export function validateWaitlist(body: unknown): ValidationResult {
  const src = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const fullName = cleanText(src.fullName);
  const email = normalizeEmail(src.email);
  const organization = cleanText(src.organization);
  const role = cleanText(src.role);
  const interest = parseInterest(src.designPartnerInterest);
  const errors: FieldErrors = {};

  if (!fullName) errors.fullName = "Enter your full name.";
  else if (fullName.length < LIMITS.fullName.min) errors.fullName = "Enter your full name.";
  else if (fullName.length > LIMITS.fullName.max) errors.fullName = `Use ${LIMITS.fullName.max} characters or fewer.`;
  else if (URLISH.test(fullName)) errors.fullName = "Enter your name, not a web address.";

  if (!email) errors.email = "Enter your email address.";
  else if (email.length > LIMITS.email.max || !EMAIL.test(email)) errors.email = "Enter a valid email address, like name@example.org.";

  if (!organization) errors.organization = "Enter your organization, or “Independent / Not affiliated”.";
  else if (organization.length > LIMITS.organization.max) errors.organization = `Use ${LIMITS.organization.max} characters or fewer.`;

  if (!role) errors.role = "Enter your role or job title, or “Independent” or “Student”.";
  else if (role.length < LIMITS.role.min) errors.role = "Enter your role or job title.";
  else if (role.length > LIMITS.role.max) errors.role = `Use ${LIMITS.role.max} characters or fewer.`;
  else if (URLISH.test(role)) errors.role = "Enter a role, not a web address.";

  if (interest === null) errors.designPartnerInterest = "Choose one option.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { fullName, email, organization, role, designPartnerInterest: interest as boolean } };
}

/** Minimum time a person plausibly needs to fill in the form. */
export const MIN_FILL_MS = 2500;

/** Basic bot signals: a filled hidden field, or a submission faster than a person could type. */
export function looksAutomated(body: unknown, now: number): boolean {
  const src = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  if (typeof src.website === "string" && src.website.trim() !== "") return true;
  const started = typeof src.startedAt === "number" ? src.startedAt : NaN;
  if (!Number.isFinite(started)) return true;
  const elapsed = now - started;
  return elapsed < MIN_FILL_MS || elapsed > 1000 * 60 * 60 * 24;
}
