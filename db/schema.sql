-- Equinox waitlist storage (PostgreSQL). Apply with: npm run db:migrate
-- Stores only the five registration fields, the time of registration and the
-- version of the notice shown above the submit button. Safe to run repeatedly.

CREATE TABLE IF NOT EXISTS waitlist_entries (
  id                      BIGSERIAL PRIMARY KEY,
  full_name               TEXT        NOT NULL CHECK (char_length(full_name) BETWEEN 1 AND 120),
  email                   TEXT        NOT NULL CHECK (char_length(email) BETWEEN 3 AND 254 AND email = lower(email)),
  organization            TEXT        NOT NULL CHECK (char_length(organization) BETWEEN 1 AND 160),
  role                    TEXT        NOT NULL CHECK (char_length(role) BETWEEN 1 AND 120),
  design_partner_interest BOOLEAN     NOT NULL,
  notice_version          TEXT        NOT NULL CHECK (char_length(notice_version) BETWEEN 1 AND 64),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT waitlist_entries_email_key UNIQUE (email)
);
