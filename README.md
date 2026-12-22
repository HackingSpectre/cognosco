# Equinox

The public website, interactive demo and waitlist for **Equinox**, a healthcare data intelligence company that hasn't built its product yet.

Equinox is in development. The demo runs entirely on synthetic data and does not represent results from any real hospital.

| Route | What it is |
|---|---|
| `/` | Marketing homepage: problem, how it works, capabilities, a live product preview, an optional video, design principles, about, and calls to action |
| `/demo` | Interactive proof of concept on *Illustrative Hospital — synthetic data* |
| `/waitlist` | Native five-field registration page that writes to PostgreSQL |
| `POST /api/waitlist` | Validated, rate-limited submission endpoint |
| `GET /api/waitlist/export` | CSV export protected by a bearer token, for authorized team members |

## Run it

Requires Node 20+ (tested on Node 24). The demo needs no database or credentials.

```bash
npm install
npm run dev            # http://localhost:3000
```

To use the waitlist locally, point it at a PostgreSQL database:

```bash
cp .env.example .env.local          # then set DATABASE_URL
npm run db:migrate                  # creates the waitlist_entries table (safe to re-run)
npm run dev
```

If `DATABASE_URL` is not set, `/waitlist` says registration is unavailable and disables the button. It never shows a success message unless the entry was actually written.

### Build, test and check

```bash
npm run build                      # production build
npm start                          # serve the build
npm run typecheck                  # TypeScript
npm test                           # analysis, demo, waitlist unit tests
TEST_DATABASE_URL=postgres://…/equinox_test npm test   # also runs the PostgreSQL integration test
npm run test:reference             # the original Python reference tests (python3, standard library only)
```

`TEST_DATABASE_URL` must point at a disposable database. The integration test drops and recreates `waitlist_entries` there. Never use the production database for it.

## How it is organized

```
app/                      routes: /, /demo, /waitlist, API routes, metadata, icon, OG image
  globals.css             the design system (tokens, components, layouts)
components/
  brand/logo.tsx          the Equinox mark and wordmark (inline SVG, currentColor)
  site/                   header (with mobile menu) and footer
  home/                   hero illustration and click-to-load video player
  demo/                   demo shell, panels, evidence drawer, guided tour
  waitlist/               the five-field form
lib/
  site-config.ts          all founder-editable settings and copy that may change
  demo/                   typed schemas, normalization, analysis, pipeline, records, evidence, review state, assistant
  waitlist/               validation, rate limiting, PostgreSQL store, CSV export
fixtures/case-study-v1/   the agreed synthetic dataset, unchanged, with the Python reference and expected results
db/schema.sql             waitlist table
scripts/                  db:migrate and waitlist:export
tests/                    node:test suites (run with tsx)
public/brand/             logo files (black and white SVG)
```

## The demo

The demo loads the four JSON extracts in `fixtures/case-study-v1/data`: registry/encounters, laboratory, pharmacy and finance. It then runs the analysis in the browser.

- `lib/demo/analyze.ts` is a line-for-line TypeScript port of `fixtures/case-study-v1/analyze.py`. `tests/analyze.test.ts` checks that its output is **deep-equal to `expected_results.json`**. The tests also confirm that:
  - the repeated export row counts once and split invoices are summed;
  - exception policies are never flagged as missing charges;
  - invalid timings are left out of the denominators;
  - changing an input changes the metrics.
- Results computed from the data: 512 raw records, 80 encounters, 108 eligible services. **₦97,000 is unreconciled** (₦93,000 not posted plus ₦4,000 charged below tariff). ₦2,500 charged above tariff is reported separately. 18 of 70 lab turnarounds are over 120 minutes, 16 of 78 waits are over 60 minutes, and there are 12 data-quality findings, 63 findings in total.
- Raw records are deep-frozen and never change. Review decisions are stored separately, in `sessionStorage`. **Reset demo** restores the initial state.
- The journey: connect sources (simulated) → five real processing stages → findings with filters, search and an evidence drawer (source rows, calculation, suggested next step) → the linked-records view → review actions with a timestamped activity log. A guided tour follows ENC-0011.
- **Ask the data** is a simulated, rule-based assistant. It answers a fixed set of questions from the dataset and declines anything else. It uses no AI service.

**Replacing the dataset:** put new extracts with the same schema in `fixtures/case-study-v1/data` (or change the imports in `lib/demo/dataset.ts`). Regenerate `expected_results.json` with the Python reference, then run `npm test`.

## The waitlist

- It stores exactly these fields: `full_name`, `email` (lowercased, unique), `organization`, `role`, `design_partner_interest`, `created_at`, and `notice_version`.
- Inputs are validated and normalized on the server. Length limits apply both in code and as database constraints.
- Bot checks: a hidden honeypot field and a minimum time to fill in the form.
- Requests are rate-limited to 5 per IP per 10 minutes. Cross-origin browser posts are blocked, and the request body is capped at 8 KB.
- Repeat emails get the same neutral confirmation, and the stored entry is never changed. The form never reveals who is already registered.
- Database errors give an honest "couldn't save" message, and the form keeps the visitor's inputs.

### Getting the leads (authorized team members)

Any of these three works:

1. **CLI** (needs database access): `DATABASE_URL=… npm run waitlist:export -- waitlist.csv`. The file is written with owner-only permissions.
2. **Protected HTTP export:** set `WAITLIST_EXPORT_TOKEN` to a long random secret (`openssl rand -hex 32`), then
   `curl -H "Authorization: Bearer $WAITLIST_EXPORT_TOKEN" https://<site>/api/waitlist/export -o waitlist.csv`.
   The endpoint returns 404 unless the token is set and at least 32 characters long. Failed attempts are rate-limited.
3. **Database console** of your PostgreSQL provider: `SELECT * FROM waitlist_entries ORDER BY created_at;`

The CSV escapes cells so spreadsheets can't run them as formulas. Don't commit exports: `*.csv` is gitignored.

## Configuration

All settings are in `.env.example` and `lib/site-config.ts`:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string for the waitlist (add `?sslmode=require` for managed hosts) |
| `WAITLIST_EXPORT_TOKEN` | Turns on the protected CSV export |
| `WAITLIST_NOTICE_VERSION` | Saved with each entry; change it whenever the registration notice text changes |
| `SITE_URL` | Public origin, used in metadata, robots.txt and the sitemap |
| `CONTACT_EMAIL`, `PRIVACY_NOTICE_URL` | Shown only when set |
| `VIDEO_URL`, `VIDEO_POSTER`, `VIDEO_CAPTIONS_URL`, `VIDEO_TRANSCRIPT_URL` | Walkthrough video. Hidden when `VIDEO_URL` is unset. YouTube and Vimeo embeds load only after the visitor presses play. |

The homepage is static, so `VIDEO_*`, `CONTACT_EMAIL` and `PRIVACY_NOTICE_URL` are read at build time: rebuild after you change them. `DATABASE_URL` and `WAITLIST_EXPORT_TOKEN` are read at request time.

## Brand

The provisional logo is an eclipse crescent wrapped around a disc carved into a capital E. It sits in `components/brand/logo.tsx` (inline, inheriting text colour), in `app/icon.svg` (the favicon, which adapts to dark mode) and in `public/brand/` (black and white SVGs). To replace it, edit those files.

Fonts: Inter Tight (headings), Inter (body) and IBM Plex Mono (data). They are downloaded at build time and served from the site itself, so pages make no font requests to third parties.

## Deployment notes

- It runs on any Node host (`npm run build && npm start`) or on Vercel and similar platforms. Set the environment variables there and run `npm run db:migrate` once against the production database.
- On serverless or multi-instance hosting, the in-memory rate limiter only protects each instance separately. For a hard limit across instances, add one at the edge (for example the platform's firewall or rate-limit rules).
- The build downloads fonts from Google Fonts, so the build machine needs network access.
- Security headers are set in `next.config.ts`. A Content-Security-Policy is not configured yet. Add one once the final hosting and video provider are chosen.

## Limitations

- The demo works on one synthetic, deliberately seeded dataset with exact-key matching. It does not reflect real hospital data, policies or performance.
- Connectivity is simulated: there are no integrations, uploads, AI models or clinical recommendations.
- Demo review decisions are kept only in the visitor's browser session.
- `npm audit` reports advisories in the PostCSS copy bundled with Next.js 15 (build tooling). Fixing them requires the Next.js 16 major upgrade, which is not done here.

## Founders still need to supply

- A production PostgreSQL database (`DATABASE_URL`) and an export token.
- The site's public URL (`SITE_URL`).
- A privacy notice URL and a contact email, if wanted.
- The walkthrough video, poster and captions, once recorded.
- Approval of the provisional logo, or a replacement.
