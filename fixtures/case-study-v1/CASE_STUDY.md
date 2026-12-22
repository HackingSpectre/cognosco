# Equinox — From fragmented healthcare data to actionable intelligence

**Case study version:** 1.0  
**Status:** Illustrative proof-of-concept scenario; entirely synthetic data  
**Intended audience:** Hospital executives, operations and finance leaders, health information managers, ICT teams, competition judges and potential design partners.

## Executive summary

Equinox is developing a healthcare data intelligence layer that helps institutions derive actionable insights from their existing, fragmented systems. This fictional scenario demonstrates the proposed first product: connecting, reconciling and interpreting data within one hospital without replacing its existing software.

A seven-day synthetic dataset contains 80 outpatient encounters and 512 source records across a patient registry, laboratory, pharmacy and finance system. Deterministic reference calculations identify 10 completed eligible services with no matching posted charge, 5 with lower-than-expected charges, 2 with higher-than-expected charges, 18 laboratory turnaround durations above a fictional target, 16 outpatient waiting durations above a fictional target, and 12 data-quality exceptions. 

The positive unreconciled charge difference is ₦97,000; a separate ₦2,500 in above-expected charges also requires review. **Neither amount is confirmed financial loss, revenue recoverable, fraud or actual hospital performance.** All figures are calculated from intentionally constructed artificial data. The scenario does not establish demand, efficacy, accuracy on real hospital data, or ROI.

## 1. Hospital scenario

**Institution:** Illustrative Hospital — synthetic data.  
**Observation window:** 1–7 December 2026; analysis cutoff 10 December 2026, 12:00 UTC+01.  
**Facility type:** Fictional multispecialty hospital.  
**Initial use case:** Cross-system financial reconciliation, patient-flow/service-delivery intelligence and data quality.

The hypothetical institution has four independent electronic systems. Each produces useful records, but they use different IDs and export formats, and staff may not have a timely cross-system view. Equinox is intended to help management ask and investigate questions such as:
- Are completed billable services reflected in the finance system?
- Where are outpatient waiting times or lab-result turnaround longer than the institution's chosen operating targets?
- Which records have missing fields, inconsistent timings or potentially duplicate identities?
- What source evidence supports each finding, and what action is required?

These are proposed customer discovery questions, not facts about an actual hospital.

## 2. Source systems

| Source | Contents | Raw rows |
|---|---|---:|
| Registry | 75 patient registry rows, including 3 potential duplicate candidates; 80 encounters | 155 |
| Laboratory | 80 orders and associated result timestamps | 80 |
| Pharmacy | 48 dispensing records | 48 |
| Finance | 64 invoices, 101 invoice lines (including 1 exact repeated export row), 64 payment records | 229 |
| Total | Across the four independent source extracts; excludes metadata and tariff lookup entries | 512 |

The 75 registry rows do not mean 75 distinct individuals. The fixture was deliberately generated with 72 base synthetic identities and three additional candidate aliases; the analytical pipeline does not automatically merge the aliases. Identifiers, items, timestamps, rates and policies are synthetic. Payment records are available for later demonstration only; the analysis below reconciles completed activities to posted invoice lines, not cash collections.

## 3. Proposed intelligence workflow

Connect/load sources → preserve original records → normalize source keys → link related entities → apply data-quality and business rules → calculate findings → present evidence → assign for authorized review → record simulated review outcomes.

An example of source key normalization: ENC-0011 and an exported string with spaces, lower case and an underscore both resolve to the normalized key ENC0011. Shared identity tokens are not sufficient to auto-merge distinct patients. Unmatched references and uncertain identity relationships remain separate findings.

## 4. Intelligence findings

### A. Financial intelligence

Of 116 completed laboratory and pharmacy activities, 8 have explicitly documented illustrative exception policies (waiver, bundled care, externally covered activity or authorized deferment). The remaining 108 are eligible for the fictional reconciliation rules at cutoff. Pending and cancelled activities are excluded. The configured 24-hour processing grace period and demonstration tariffs are assumptions, not hospital policies or market prices.

| Finding | Laboratory | Pharmacy | Total |
|---|---:|---:|---:|
| Eligible completed activities | 68 | 40 | 108 |
| Missing posted charge | 6 | 4 | 10 |
| Missing charge amount | ₦58,000 | ₦35,000 | ₦93,000 |
| Charges below expected tariff | 3 | 2 | 5 |
| Below-expected difference | ₦3,000 | ₦1,000 | ₦4,000 |
| Charges above expected tariff | 1 | 1 | 2 |
| Above-expected difference | ₦1,500 | ₦1,000 | ₦2,500 |
| Matched expected charge | 58 | 33 | 91 |

**₦97,000 = ₦93,000 missing posted charges + ₦4,000 below-expected differences.** Do not offset this amount with the ₦2,500 above-expected differences. Also report an unmatched invoice service reference valued at ₦4,500 separately; it is not included in the positive unreconciled amount. One repeated export line is counted only once; two legitimate split lines on LAB-0021 are summed.

Management value hypothesis: finance teams could focus their review on documented exceptions rather than manually comparing all records. Verify actual policies and amounts before concluding there is a true error or making any correction. No estimate of recoverable revenue or savings is justified by these data.

### B. Operational and patient-flow intelligence

| Metric | Valid observations | Exceeding target | Fictional target | Percentage |
|---|---:|---:|---:|---:|
| Lab turnaround (specimen collection to result release) | 70 of 72 completed orders | 18 | 120 minutes | 25.71% |
| Outpatient wait (arrival to first service start) | 78 of 80 encounters | 16 | 60 minutes | 20.51% |

Exclude two missing/invalid durations from each denominator and flag them separately. Pending and cancelled lab orders do not enter the completed-result metric. The targets are arbitrary operational settings for this demonstration, not medically validated thresholds. Delay does not prove a particular cause or patient harm.

Management value hypothesis: an operations manager can investigate bottlenecks by tracing affected records to event timestamps and checking staffing, handoffs, workflow or system issues. Actual causes and improvements must be established with hospital staff.

### C. Data-quality intelligence

| Exception category | Findings |
|---|---:|
| Potential duplicate patient-record pairs | 3 |
| Missing registry site values | 2 |
| Invalid or missing completed lab timestamps | 2 |
| Invalid or missing outpatient timing fields | 2 |
| Unmatched laboratory encounter reference | 1 |
| Unmatched invoice service reference | 1 |
| Exact repeated invoice export row | 1 |
| Total | 12 |

Preserve originals and keep questionable identity matches separate until authorized review. Finding count is not a count of distinct affected patients. Across all categories there are 63 findings (17 financial, 34 operational, 12 data quality), with potential overlap across the same encounter.

## 5. One complete source-to-decision trace

Follow the fictional encounter ENC-0011 on 1 December:

| Source | Evidence |
|---|---|
| Registry | PAT-0011; encounter ENC-0011; arrival 11:50, service start 13:15 |
| Laboratory | LAB-0011; collection 13:35, result release 16:15; completed; expected billable amount ₦9,500 |
| Pharmacy | DSP-0011; encounter key exported as lower-case with underscore and spaces; quantity 3 of fictional ITEM-B; expected amount ₦12,000 |
| Finance | No posted charge linked to either of those service IDs at cutoff; standard billing policy |

The intelligence layer records an 85-minute outpatient wait, a 160-minute lab turnaround, and a combined ₦21,500 in missing posted charges for these two activities, included in the overall ₦97,000 total. The two operational delays exceed their fictional targets.

A management user can inspect the records, see the calculation, assign the finance findings for review and request verification of the actual charge policy. An operations manager may investigate the timeline. These are distinct issues; their co-occurrence does not prove a causal relationship. In the demo, a review action changes only local state and logs an activity. There is no live write-back or automatic correction.

## 6. How we will use this to validate demand

First speak to decision-makers without presenting leading figures. Ask them to describe existing cross-system workflows, the most recent concrete examples of discrepancies or delays, current software features, time spent reconciling or producing reports, responsible roles and consequences. Then walk through the example above and ask:

1. Which of these forms of institutional intelligence would actually help your organization, if any? Why?
2. Does your existing software already provide the required information and the ability to investigate it?
3. Which of the problems is most important, how regularly does it arise, and what evidence could establish a useful baseline?
4. Who would own a pilot, who controls data access, and how would you assess its value?
5. Would you be willing to review a scoped design-partnership proposal or participate in a subsequent properly authorized pilot?

An expression of interest, a waitlist registration or a synthetic demo reaction is not a paid contract or product validation. Record real feedback and objections separately. Prioritize a use case only after independent customer evidence.

A later authorized pilot could measure reviewer time per reconciliation, confirmed discrepancy rates, resolution time, report timeliness or operational delays; define baseline, denominator, comparison period and success criteria jointly with the institution. Never claim a reduction or financial recovery without measured evidence and approval.

## 7. Pitch deck application

Use the case study on one "How Equinox works" / product-demo slide: four fragmented sources → normalization, reconciliation and traceability → evidence-backed findings. Display the illustrative metrics with their denominators and visible "Synthetic demonstration — not customer results" label. Use a second slide or short real walkthrough video if needed. Keep independently sourced market research, actual interview findings, letters of intent and future pilot outcomes on separate validation or traction slides.

## 8. Available proof-of-concept materials

The companion dataset bundle includes four JSON source extracts, metadata, fictional rates and policies, a deterministic generator and a reference Python analysis, expected results with evidence-linked findings, tests and instructions for the website developer. The demo is based on rule-based computations and synthetic data, not a deployed AI system. These artifacts can be adapted to a browser-based demo without any real patient data or paid AI service.

Key limitations: artificial, intentionally seeded exceptions; simple exact identifier normalization and review rules; no real external integration, clinical prediction, patient outcome analysis, production security/privacy assurance, payment reconciliation or verified commercial value. Actual hospital data access, policy rules, implementation and performance require separate authorized work.
