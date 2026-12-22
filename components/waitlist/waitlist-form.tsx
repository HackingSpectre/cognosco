"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LIMITS, validateWaitlist, type FieldErrors, type WaitlistField } from "@/lib/waitlist/validate";

type Props = {
  available: boolean;
  notice: string;
  privacyNoticeUrl: string | null;
};

type Values = { fullName: string; email: string; organization: string; role: string; designPartnerInterest: "" | "yes" | "no" };

const EMPTY: Values = { fullName: "", email: "", organization: "", role: "", designPartnerInterest: "" };
const ORDER: WaitlistField[] = ["fullName", "email", "organization", "role", "designPartnerInterest"];

export function WaitlistForm({ available, notice, privacyNoticeUrl }: Props) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const startedAt = useRef<number>(0);
  const honeypot = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  const set = (field: keyof Values) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const focusFirstError = (errs: FieldErrors) => {
    const first = ORDER.find((f) => errs[f]);
    if (!first) return;
    const el = document.getElementById(first === "designPartnerInterest" ? "interest-yes" : first);
    el?.focus();
  };

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting || !available) return;
    setFormError(null);

    const check = validateWaitlist(values);
    if (!check.ok) {
      setErrors(check.errors);
      focusFirstError(check.errors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, website: honeypot.current?.value ?? "", startedAt: startedAt.current }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; errors?: FieldErrors };
      if (res.ok && data.ok === true) {
        setDone(true);
        return;
      }
      if (res.status === 422 && data.errors) {
        setErrors(data.errors);
        focusFirstError(data.errors);
        return;
      }
      setFormError(data.message ?? "We couldn't save your registration. Please try again in a moment.");
      requestAnimationFrame(() => errorRef.current?.focus());
    } catch {
      setFormError("We couldn't reach the server. Check your connection and try again.");
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="waitlist-done" role="status">
        <span className="done-badge" aria-hidden="true">
          <svg viewBox="0 0 52 52" width="64" height="64">
            <circle className="done-ring" cx="26" cy="26" r="23" fill="none" strokeWidth="3" />
            <path className="done-check" d="M15 27l7 7 15-15" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h2 ref={doneRef} tabIndex={-1}>
          You’re on the Equinox waitlist.
        </h2>
        <p>Thank you for your interest. We’ll be in touch.</p>
        <div className="cta-row">
          <Link href="/demo" className="btn btn-primary">
            Explore the demo
          </Link>
          <Link href="/" className="btn btn-outline">
            Return home
          </Link>
        </div>
      </div>
    );
  }

  const filled = [values.fullName.trim(), values.email.trim(), values.organization.trim(), values.role.trim(), values.designPartnerInterest].filter(Boolean).length;

  const describe = (field: WaitlistField, hint?: string) => [hint ? `${field}-hint` : null, errors[field] ? `${field}-error` : null].filter(Boolean).join(" ") || undefined;

  return (
    <form className="waitlist-form" onSubmit={onSubmit} noValidate aria-busy={submitting}>
      <div className="form-progress" aria-hidden="true">
        <span className="form-progress-bar" style={{ width: `${(filled / 5) * 100}%` }} />
      </div>
      <p className="form-progress-label">{filled === 5 ? "All set. Ready to join." : `${filled} of 5 answered`}</p>

      {!available ? (
        <div className="form-alert" role="alert">
          Registration is temporarily unavailable while we finish setting up secure storage. Please check back soon.
        </div>
      ) : null}

      {formError ? (
        <div className="form-alert" role="alert" tabIndex={-1} ref={errorRef}>
          {formError}
        </div>
      ) : null}

      <div className="field">
        <label htmlFor="fullName">Full name</label>
        <input id="fullName" name="fullName" type="text" autoComplete="name" required maxLength={LIMITS.fullName.max} value={values.fullName} onChange={set("fullName")} aria-invalid={!!errors.fullName} aria-describedby={describe("fullName")} />
        {errors.fullName ? (
          <p className="field-error" id="fullName-error">
            {errors.fullName}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="email">Email address</label>
        <p className="field-hint" id="email-hint">
          Work email preferred. Personal is fine.
        </p>
        <input id="email" name="email" type="email" inputMode="email" autoComplete="email" required maxLength={LIMITS.email.max} value={values.email} onChange={set("email")} aria-invalid={!!errors.email} aria-describedby={describe("email", "hint")} />
        {errors.email ? (
          <p className="field-error" id="email-error">
            {errors.email}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="organization">Organization / institution</label>
        <p className="field-hint" id="organization-hint">
          Or “Independent / Not affiliated”.
        </p>
        <input id="organization" name="organization" type="text" autoComplete="organization" required maxLength={LIMITS.organization.max} value={values.organization} onChange={set("organization")} aria-invalid={!!errors.organization} aria-describedby={describe("organization", "hint")} />
        {errors.organization ? (
          <p className="field-error" id="organization-error">
            {errors.organization}
          </p>
        ) : null}
      </div>

      <div className="field">
        <label htmlFor="role">Role / job title</label>
        <p className="field-hint" id="role-hint">
          e.g. Medical Director, Data Analyst, Finance Manager, Student.
        </p>
        <input id="role" name="role" type="text" autoComplete="organization-title" required maxLength={LIMITS.role.max} value={values.role} onChange={set("role")} aria-invalid={!!errors.role} aria-describedby={describe("role", "hint")} />
        {errors.role ? (
          <p className="field-error" id="role-error">
            {errors.role}
          </p>
        ) : null}
      </div>

      <fieldset className="field" aria-describedby={describe("designPartnerInterest", "hint")} aria-invalid={!!errors.designPartnerInterest}>
        <legend>Interested in becoming an Equinox design partner?</legend>
        <p className="field-hint" id="designPartnerInterest-hint">
          Help shape Equinox by sharing feedback and exploring potential future collaboration.
        </p>
        <div className="radio-row">
          <label className="radio">
            <input id="interest-yes" type="radio" name="designPartnerInterest" value="yes" checked={values.designPartnerInterest === "yes"} onChange={set("designPartnerInterest")} />
            <span className="radio-mark" aria-hidden="true" />
            <span className="radio-text">
              <strong>Yes, I’d like to learn more</strong>
              <small>Interest only, no commitment</small>
            </span>
          </label>
          <label className="radio">
            <input type="radio" name="designPartnerInterest" value="no" checked={values.designPartnerInterest === "no"} onChange={set("designPartnerInterest")} />
            <span className="radio-mark" aria-hidden="true" />
            <span className="radio-text">
              <strong>Not right now</strong>
              <small>Just keep me posted</small>
            </span>
          </label>
        </div>
        {errors.designPartnerInterest ? (
          <p className="field-error" id="designPartnerInterest-error">
            {errors.designPartnerInterest}
          </p>
        ) : null}
      </fieldset>

      <div className="hp" aria-hidden="true">
        <label htmlFor="website">Leave this field empty</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" ref={honeypot} defaultValue="" />
      </div>

      <p className="form-notice">
        {notice}
        {privacyNoticeUrl ? (
          <>
            {" "}
            <a href={privacyNoticeUrl}>Privacy notice</a>.
          </>
        ) : null}
      </p>

      <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting || !available}>
        {submitting ? (
          <>
            <span className="spinner" aria-hidden="true" /> Submitting…
          </>
        ) : (
          <>
            Join the Waitlist <span aria-hidden="true">→</span>
          </>
        )}
      </button>
    </form>
  );
}
