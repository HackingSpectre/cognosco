// Central, documented site configuration. Every value that the founders may need
// to change lives here or in environment variables (see .env.example).
// Server-only: read in server components and route handlers.

function env(name: string): string | null {
  const value = process.env[name];
  return value && value.trim() ? value.trim() : null;
}

export const SITE = {
  name: "Equinox",
  /** Public origin, used for metadata and absolute links. */
  url: env("SITE_URL") ?? "http://localhost:3000",
  title: "Equinox | Healthcare data intelligence",
  description:
    "Equinox is building an intelligence layer that helps healthcare institutions connect their existing systems, uncover inconsistencies and operational bottlenecks, and make better-informed decisions.",

  /** Shown near the demo and in the footer. */
  stageDisclosure: "Equinox is in development.",

  /** Founder-approved contact address. Leave unset to route contact through the waitlist. */
  contactEmail: env("CONTACT_EMAIL"),

  /** Founder-approved privacy notice. Leave unset until one exists; no link is shown. */
  privacyNoticeUrl: env("PRIVACY_NOTICE_URL"),

  /** Walkthrough video. When VIDEO_URL is unset the player is hidden and the demo is offered instead. */
  video: {
    url: env("VIDEO_URL"),
    poster: env("VIDEO_POSTER"),
    captionsUrl: env("VIDEO_CAPTIONS_URL"),
    transcriptUrl: env("VIDEO_TRANSCRIPT_URL"),
    title: "Equinox walkthrough",
  },
} as const;

/** The registration notice shown above the waitlist submit button. Bump the version when the text changes. */
export const WAITLIST_NOTICE = {
  version: env("WAITLIST_NOTICE_VERSION") ?? "2026-12-22",
  text: "By joining, you agree to receive follow-up about early access and, if selected, design-partner opportunities. Do not provide patient or confidential institutional information.",
} as const;
