# Equinox synthetic case study — Developer data bundle v1

Everything here is fictional. No patient or hospital data was obtained. Use the bundle for the public concept demonstration only, not clinical, accounting or production decisions.

## Contents

- CASE_STUDY.md — explanatory scenario and calculated results for founder and hospital meetings.
- CODEX_HANDOFF.md — copyable implementation instruction for the existing Equinox website.
- data/metadata.json — demo configuration, cutoff, operational targets, timezone, fictional currency and labeling.
- data/hospital_registry.json — 75 registry rows and 80 encounters.
- data/laboratory.json — 80 orders including completed, pending and cancelled statuses.
- data/pharmacy.json — 48 dispensing records.
- data/finance.json — invoices, invoice lines, payments and synthetic tariff catalog.
- generate_synthetic_data.py — deterministic fixture generator.
- analyze.py — reference analysis and finding generation.
- expected_results.json — computed results and 63 evidence-linked findings, for verification.
- test_case_study.py — 5 reference tests including rerun determinism, raw-source preservation, evidence, counts and input change.

Run with Python 3.10+ (standard library only), from the extracted bundle directory:

    python generate_synthetic_data.py
    python analyze.py
    python -m unittest -v test_case_study.py

## Integration and interpretation

The four data files are source-system extracts. All refs may vary in casing, whitespace and separators. Reference normalization strips non-alphanumeric characters and uppercases (for this synthetic schema only). Resolve exact unique identifiers through their entity type. Patient identity-token matches create review candidates rather than merges. Patient/encounter timestamps use timezone offsets.

Reference financial rules: compute from COMPLETED services, STANDARD policy, valid linked encounter, eligible at analysis cutoff after the 24-hour grace period. Other policies use explicit illustrative policy references and are excluded. Expected lab charge is tariff per test; expected pharmacy charge is tariff times quantity. Sum unique POSTED invoice lines keyed by service type and normalized service reference and verify encounter linkage. Deduplicate exact repeated invoice line rows by line ID; sum legitimate different line IDs (e.g. split invoice). Keep orphan line, mismatched references and separate positive/negative differences visible. Conflicting repeat IDs are deliberately not in this fixture; the reference code fails safely if encountered. Production-grade handling is out of scope. Invoice headers and payment records are included for evidence/context only and are NOT used to claim cash recovery or outstanding debt.

The billing_event_at field represents the fictional lab billing event independently of the clinical result timestamp. Two completed labs have timing defects; their billing events are present, so their financial eligibility is evaluated separately. This is intentional.

Timing: evaluate completed lab collection-to-result-release against 120 minutes; evaluate outpatient arrival-to-service-start against 60 minutes. Missing or reversed timestamp durations are excluded and separately flagged. Thresholds are configurable fictional operational targets, not clinical standards.

Findings include IDs, categories, raw source references, reasons, suggested review steps and applicable calculations. A finding is not a distinct patient. 63 findings include 17 financial, 34 operations and 12 data-quality flags. No cause, fraud, diagnosis, confirmed financial loss or actual performance is inferred.

The website should derive its results using the input JSON and equivalent tested processing functions, not simply render expected_results.json as a hardcoded dashboard. Keep reference output as a fixture for regression testing. Where a UX review changes local status, separate original metrics from reviewed/resolved status counts. Do not overwrite raw data; reset restores initial synthetic state. There is no actual live integration or AI service configured. No patient data upload feature.
