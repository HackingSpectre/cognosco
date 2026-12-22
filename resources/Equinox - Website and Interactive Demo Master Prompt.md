# Equinox — Master Website & Interactive Demo Development Prompt

Copy this entire prompt into your preferred agentic AI coding tool. Attach the Equinox Developer Brief and selected logo asset when available. Use these assets rather than inventing approved branding or contact information.

## 1. Role and goal

Act as a senior enterprise product designer, UX/UI designer, frontend engineer, data-visualization engineer and technical product strategist. Design and implement a premium public-facing website for Equinox, with a small functional interactive product demonstration, support for a product walkthrough video and a native, branded early-access waitlist and design-partner interest form with secure submission storage.

Build the project, test it and deliver the working source code. Do not produce only a design description. This is a concept-validation website, not a full clinical or enterprise production platform.

The intended audience is hospital executives, administrators, finance and health information managers, IT teams, potential design partners, accelerators, competition judges and investors.

## 2. Confirmed company direction and stage

Equinox is an emerging healthcare data intelligence company designed to transform fragmented institutional data into reliable, actionable intelligence. Our long-term vision is global; we will initially validate in Nigeria, then pursue African and international expansion.

Our first objective is to help individual healthcare institutions get greater value from existing data without replacing the software they use. Healthcare interoperability within an institution is an enabling capability. Governed interoperability between institutions is a long-term ambition, not the immediate product.

Proposed capabilities:
- Connect authorized sources such as EHR/HMS, laboratory, pharmacy, billing, finance, inventory and administrative systems.
- Ingest and preserve source records; standardize, validate, reconcile and link records across systems.
- Identify missing fields, conflicting information, potential duplicate records and unmatched activities.
- Generate financial, operational, patient-flow and data-quality intelligence.
- Show supporting evidence and traceability; help authorized people investigate, review and act on findings.
- In the future, support appropriate access controls, private/cloud deployment options, auditability and governed cross-institutional exchange.

Equinox is currently pre-product and validating customer demand. We have no verified live deployments, customers, outcome metrics or certifications to advertise. Distinguish planned capabilities from the real features of this synthetic demonstration.

Do not position Equinox as a consumer health app, generic chatbot, EHR replacement, hospital management software suite, national exchange or Palantir clone.

## 3. Messaging and calls to action

Use this core homepage direction (refine the language while preserving meaning):

**Hero headline:** Turn fragmented healthcare data into actionable intelligence.

**Supporting copy:** Equinox is building an intelligence layer for healthcare institutions to connect their existing systems, uncover inconsistencies and operational bottlenecks, and make better-informed decisions.

**Primary CTA:** Explore the Demo  
**Secondary CTA:** Join the Waitlist

An optional tertiary action for institutional leaders: Express interest in a design partnership (directs to the same native /waitlist page, where the visitor can indicate design-partner interest).

Use a concise pre-product disclosure near the demo and in the footer: “Equinox is in development. The demonstration uses entirely synthetic data and does not represent actual hospital results.”

Write human, precise copy. No unverifiable benefit claims, invented figures, fabricated endorsements, misleading promises or buzzword-heavy paragraphs. Do not claim improved patient outcomes, prevented losses, AI accuracy, security certification, real integrations or measured ROI unless independently supplied and approved.

## 4. Brand and design system

Use the supplied provisional monochrome eclipse / capital-E logo if the founder gives it to you. Do not recreate or alter the mark unless asked. If it is not supplied, use a clean temporary EQUINOX wordmark and keep the logo replaceable.

- Palette: near-black #090909, white #FFFFFF, graphite #333333, silver #A8A8A8 and neutral borders/surface shades. Use restrained amber/red/green only for meaningful status and data exceptions, with text/icons so color is never the sole indicator.
- Typography: Inter Tight for headings, Inter for body/UI, IBM Plex Mono for data/technical labels. Choose accessible fallbacks if fonts cannot load. No unnecessary font dependencies.
- Marketing visual direction: architectural, minimal, editorial, precise, modern enterprise technology. Strong typography, whitespace, consistent grid, fine borders and deliberate hierarchy. Prefer a light editorial page with purposeful dark hero/product surfaces, or a cohesive monochrome alternative.
- Hero visual: original, understandable diagram or polished preview of fragmented hospital source systems flowing into an intelligence layer and actionable findings. It must not appear to be live customer data. Do not use generic AI robots or gratuitous stock imagery. If photography is used, use licensed/generated professional healthcare infrastructure imagery without representing fictional people as customers.
- Keep motion subtle and meaningful. Respect prefers-reduced-motion. Avoid excessive gradients, glassmorphism, fake network complexity and dense tiny text.
- Design an original interface; do not copy Palantir, Helium Health, or any other proprietary website or product UI.
- Responsive on phones, tablets and desktops; prioritize comfortable desktop use for the demo, with meaningful mobile adaptations and scrollable tables.

## 5. Public website structure

Create a clean, responsive marketing homepage at /, a dedicated interactive demonstration at /demo, and a branded registration page at /waitlist. Use working anchors/routes and persistent, accessible navigation. Build additional pages only when they serve a clear need; do not produce empty routes.

### Homepage

1. **Header:** Equinox logo/wordmark, Platform/How It Works, Demo, About (or section anchors), and Join the Waitlist. Mobile navigation must work.
2. **Hero:** headline, short value proposition, CTA buttons and an original animated or static architecture/product visual.
3. **The problem:** depict disconnected hospital systems; explain that digitizing each department is not sufficient for trustworthy cross-system insight.
4. **How it works:** Connect → Process → Reconcile → Understand → Investigate → Act. Show clear relationships rather than merely listing technology.
5. **Intelligence capabilities:** financial reconciliation, patient-flow/service-delivery insight, data quality, operational performance and traceable recommendations. Use examples that explain the institutional decisions supported.
6. **Interactive product preview:** clearly labeled synthetic example. Include a prominent link to the full /demo workspace. Show one coherent scenario, not a collage of unrelated mockups.
7. **Video:** support a responsive accessible walkthrough video or privacy-conscious embed, with poster, play button, captions/transcript when provided, and no autoplay with sound. Use configurable VIDEO_URL and VIDEO_POSTER or equivalent. If the real recording is not supplied, hide the video player and offer the functioning interactive demo instead. Do not invent a video URL or present stock footage as a real product walkthrough.
8. **Deployment and trust philosophy:** preserving originals, controlled data access, human review, traceability and future deployment options. Describe these as design principles for the planned product, not implemented production security guarantees. No real patient upload.
9. **About:** global vision, Nigerian entry market, development stage and invitation for hospital design partners.
10. **Waitlist:** explain that registering interest is not a binding purchase or pilot agreement. Clearly display “Join the Waitlist” and “Explore a Design Partnership.” Both lead to the same native /waitlist page, without an external redirect.
11. **Footer:** company identity, working navigation, stage disclosure and accessible waitlist/contact route. Use founder-supplied external links only. Provide a concise truthful notice about information collected through the native waitlist and the intended follow-up; no fabricated legal assurances.

### Video and demo placement

Provide BOTH capabilities: the interactive demo is hosted as part of the website at /demo, and the future walkthrough video is embedded in the homepage demo section when supplied. The video is a quick overview; the interactive demo is the deeper proof of concept. The site must work fully without a video.

## 6. Interactive proof of concept

Build a coherent, genuinely interactive browser-based demo using a fictional multispecialty hospital (label it “Illustrative Hospital — synthetic data” rather than suggesting a real institution). Use only synthetic records; no genuine names, identifiers, addresses, health records or live hospital connections, and no visitor file uploads.

A visitor should follow this journey:

**Connect sample systems → process fragmented records → inspect exceptions → explore linked records → investigate evidence → review a proposed action.**

Use four sample inputs:
- Patient registry / encounter records.
- Laboratory orders and results.
- Pharmacy dispensing records.
- Billing / invoicing and payments.

Keep sample data modular so the founder can replace it with the forthcoming unified Equinox case-study datasets. Seed the data deterministically; use enough records (e.g., 60–120 encounters) to make findings meaningful. Generate coherent related IDs and timestamps. Avoid real patient names: use labels such as Synthetic Patient 001 with fictional identifiers. Introduce deliberate known exceptions and ensure tests verify the expected results.

### A. Overview and guided mode

Show the fictional hospital, the demo label, key figures derived from the sample data, source statuses and a clear “Run demo analysis” or guided “Start demo” action. Provide a reset action. On mobile, a guided flow or tabs can replace the full sidebar.

### B. Source systems and processing

Show the four source systems, record counts, source type and simulated synchronization state. Allow the visitor to connect/load sample sources and run the processing pipeline. Display meaningful stages:
- Load source records.
- Profile data.
- Normalize keys and formats.
- Reconcile records and generate potential matches.
- Validate and publish findings.

Implement actual client-side deterministic data-processing logic rather than arbitrary animations or fabricated live counts. Keep raw records immutable; derived normalized records and review decisions are separate. Progress may be animated for the walkthrough, but results must come from real sample calculations. Label connectivity as simulated.

### C. Financial intelligence

Identify completed billable activities with no matching invoice or an inconsistent amount. Display supporting lab/pharmacy and finance record IDs and data values. Compare expected billable amount versus actual billed amount using the fictional tariff and clear assumptions.

Include legitimate exceptions (waivers, packages, pending processing, covered insurance services) and avoid counting them as confirmed lost revenue. Display a value such as “Unreconciled amount — requires review,” not “revenue recovered” or “fraud detected.” Only count eligible unmatched activities; handle duplicates and avoid double-counting.

### D. Patient-flow and operational intelligence

Derive service-wait or laboratory turnaround durations from synthetic order/collection/result or arrival/service timestamps. Clearly define the start and end events and the fictional target. Flag delayed events and show the denominator and relevant records. For example, show the proportion of completed lab results exceeding a demo-configured 120-minute operational target, not a clinical standard. Exclude missing/invalid timestamps from timing metrics and report them separately. Do not offer diagnosis, triage or treatment recommendations.

### E. Data-quality and unified entity view

Identify missing fields, invalid values, unmatched references and duplicate candidates. Distinguish exact duplicate records from different records that might refer to the same patient. If identities do not match with sufficient evidence, leave them unresolved; do not auto-merge patients.

Allow a visitor to inspect related patient, encounter, test, dispensing and invoice data. Show source identifiers and how the relationship was established. An easy-to-understand original relationship diagram is optional but useful. Provide accessible alternative table/list views.

### F. Investigations and decision support

Findings must have a reason, source references, status, suggested next step and displayable calculation where applicable. Provide actions such as “Assign for review,” “Request verification,” “Confirm as reconciled” or “Reject proposed match.” Actions change local demo state and add a timestamped local activity entry. They never change any live hospital system.

The demo may include a small question-and-answer interface with example questions: “Which completed tests are awaiting invoice reconciliation?”, “Which results exceeded the demo turnaround target?”, “Why was this record flagged?” If no genuine, securely configured model is available, implement a clearly labeled data-driven simulated assistant or use simpler question buttons. Answer from the actual synthetic dataset/state and respond transparently if a question is unsupported. Do not add an external AI API merely for the marketing demo. Do not expose credentials or present a simulation as live AI.

### G. Core implementation requirements

- Metrics are reproducible and agree across tables, summaries and detail views.
- Every flag can be traced to the original sample records; avoid misleading probabilities and fabricated predictions.
- Provide filters (category, status, source), record search, evidence drawer and reset.
- Use loading/empty/error states where meaningful.
- Include an “Illustrative only — synthetic data” label prominently on every demo route and any shareable screenshot/report surface.
- No real external healthcare integrations, patient data, clinical recommendations or service promises.

## 7. Native Equinox waitlist and design-partner interest

The waitlist is a core launch requirement. It should be a polished, very short registration experience on Equinox's own website, not a survey. Do not use Google Forms, third-party form embeds, redirects, a multi-step questionnaire, file upload or account creation.

### Visitor experience

When visitors click Join the Waitlist from anywhere on the site, navigate to /waitlist in the same tab and on the same domain. Use the Equinox wordmark/logo and existing monochrome design system. Keep a simple link back to the homepage. The registration page should remain uncluttered, with one narrow, centered form and a short introduction. Use a full-page branded layout rather than a crowded dashboard or a generic external form.

**Heading:** Join the Equinox waitlist

**Supporting text:** Be among the first to explore Equinox as we build the future of healthcare data intelligence.

### Form fields (exactly five)

| Field | Input type | Required? | Guidance |
|---|---|---|---|
| Full name | Text | Yes | The person's full name |
| Email address | Email | Yes | Work or professional email preferred; personal email accepted. Needed so Equinox can follow up. |
| Organization / institution | Text | Yes | Company, hospital or institution name; allow Independent / Not affiliated |
| Role / job title | Text | Yes | E.g., Medical Director, Data Analyst, Finance Manager; allow Independent or Student |
| Interested in becoming an Equinox design partner? | Two-option radio | Yes | Yes, I'd like to learn more / Not right now |

Add one concise explanation under the interest question: “Help shape Equinox by sharing feedback and exploring potential future collaboration.” Selecting Yes is an expression of interest, not a binding partnership or a commitment to provide data.

**Submit button:** Join the Waitlist

Display concise contact/registration notice immediately above the submit button: “By joining, you agree to receive follow-up about early access and, if selected, design-partner opportunities. Do not provide patient or confidential institutional information.” Link to an actual founder-approved privacy notice when supplied; make this configuration easy to update. Do not invent a legal policy or claim compliance without verification.

No phone number, geographic questions, institution category, long descriptions of challenges or other survey questions. Keep completion fast. Conduct detailed customer discovery separately with interested people after they join.

### Real submission and founder access

This is a real lead-capture form, unlike the synthetic product demo. Provide a minimal server-side API and private persistent datastore appropriate to the selected deployment (use an existing approved database when available; otherwise propose a small managed database or persistent server storage and document the choice). Do not store live leads solely in the visitor's browser, a temporary build environment, a public spreadsheet or a repository. Use no unapproved processing service. If a deployment provider requires credentials, cost or account setup, identify that as a founder input before launch. Avoid unnecessary paid dependencies.

Store only: full_name, email, organization, role, design_partner_interest (boolean), created_at, and the registration/contact notice version or timestamp. Keep the data separate from the synthetic demo. Validate and normalize input on the server, require reasonable length limits, prevent basic bot/abuse submissions, rate-limit the endpoint, handle duplicate email submissions without exposing existing records or silently changing someone else's preferences, and protect credentials and data from public access. Keep form inputs populated on recoverable failure and provide clear inline errors. Provide a submitting/loading state to prevent accidental double submissions.

On successful server acceptance, show a branded, in-page confirmation: “You're on the Equinox waitlist. Thank you for your interest — we'll be in touch.” Include a link to explore the demo or return home. For repeat registrations, use a neutral acknowledgement that does not disclose private records. Do not confirm a successful signup when storage failed or the backend is unconfigured.

Provide a simple, secure way for the founder or authorized Equinox team to retrieve the lead list, including the design-partner interest flag (e.g., authenticated database console or protected CSV export). No publicly accessible submissions endpoint, public response list or administrative page. An elaborate CRM or custom admin dashboard is not required in this version.

Test end-to-end using fictional test contacts in a separate development/test datastore; do not insert fake traction into the production waitlist. Verify persistence after reload, validation, mobile usability, duplicate handling, error states and safe authorized export. Include setup details, live deployment requirements and access instructions in README.

## 8. Technical implementation

Inspect existing project/repository before modifying it. Preserve working code and assets. Use a maintainable modern stack (React with TypeScript and Tailwind CSS, or Next.js where suitable). Choose compatible minimal dependencies for icons, accessible UI and charts. Do not require paid services, credentials or a backend to run the synthetic demo.

Organize modules for:
- Site layout, marketing sections and brand tokens.
- Demo components and routes.
- Synthetic data generation and typed schemas.
- Normalization, matching, validation and metric calculations.
- Findings, review-state handling and activity log.
- Native waitlist page, validated server-side submission endpoint, persistent lead storage and authorized export; configuration for video, logo and founder contact links.

Use local application state for the synthetic demo; do not collect actual sensitive records. For the real waitlist only, send the five minimal registration fields to a secure server-side endpoint and persist them in a private datastore. Keep review state session-local or provide a reset if persistence is used. Do not transmit demo data to third parties by default. Do not expose secrets. Avoid unneeded tracking and analytics; any future tracking must be configurable and accurately disclosed. Use semantic HTML, meaningful alt text, focus indicators, keyboard-accessible navigation and contrast checks. Optimize performance and mobile layout; don't rely on heavy animations or a graph library for a simple visual.

Provide metadata, appropriate page titles, favicon using the supplied brand asset where available, relevant SEO descriptions, and previews that truthfully describe a concept-stage platform. Do not invent social profiles or contact channels.

Configuration placeholders must be centralized and documented. No external services silently enabled. Ensure local build and preview work without a video. The synthetic demo must run independently of the waitlist backend. If persistent waitlist storage is not configured in staging, show an honest unavailable state; do not simulate successful live registration.

## 9. Delivery and acceptance criteria

Work in this order:
1. Inspect project and identify available assets.
2. Establish design system and build homepage/navigation.
3. Implement the seeded synthetic dataset and tested processing functions.
4. Build the end-to-end interactive demo and connect it to the site.
5. Build and test the native waitlist page and secure submission endpoint with persistent storage. Configure optional video only if an approved URL is supplied.
6. Test and refine desktop/mobile layouts, accessibility and every important interaction.
7. Provide README, run/build/test instructions, configuration variables, a short feature summary, limitations and a list of what the founder must supply.

Before delivery, verify:
- [ ] Clear pre-product positioning and distinction between intelligence now and interoperability later.
- [ ] Original polished monochrome designs on desktop and mobile.
- [ ] Source records, computed metrics and evidence views agree.
- [ ] At least one financial discrepancy, one operational/patient-flow issue and one data quality issue can be explored through to a review action.
- [ ] Reset works; no real production system is changed.
- [ ] Video plays when configured; no fake player when unconfigured.
- [ ] All CTA/navigation links work. Waitlist CTAs open the branded /waitlist page without leaving the website; the form has exactly five fields, submits to private persistent storage, handles duplicate/invalid submissions and errors gracefully, and confirms success only after server acceptance. Authorized team members can retrieve or export entries without exposing them publicly.
- [ ] No fake customer logos, testimonial claims, case-study results, live AI claims or medical recommendations.
- [ ] No patient uploads, actual health data, secrets, or unnecessary external transmission.
- [ ] Build and tests succeed, and README identifies any unfinished features or pending founder inputs.

Do not simply generate a landing page template or a static dashboard. The website must communicate Equinox's value, make the concept tangible and provide a credible path for interested people/institutions to register interest while we validate demand. If a product detail is missing, use a clearly labeled reversible assumption and document it instead of inventing facts or starting full production-platform development.
