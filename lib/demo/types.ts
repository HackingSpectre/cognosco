// Typed schemas for the synthetic Equinox case-study extracts.
// Raw records mirror the JSON files in fixtures/case-study-v1/data exactly.
// Everything in these files is fictional.

export type Metadata = {
  dataset_id: string;
  hospital_label: string;
  synthetic: true;
  currency: string;
  timezone: string;
  period_start: string;
  period_end: string;
  as_of: string;
  lab_target_minutes: number;
  outpatient_wait_target_minutes: number;
  billing_grace_hours: number;
  note: string;
};

export type Patient = {
  patient_id: string;
  display_label: string;
  identity_token: string;
  registration_site_code: string | null;
};

export type Encounter = {
  encounter_id: string;
  patient_ref: string;
  department: string;
  arrival_at: string | null;
  service_started_at: string | null;
};

export type Registry = { source: string; patients: Patient[]; encounters: Encounter[] };

export type LabOrder = {
  lab_order_id: string;
  encounter_ref: string;
  test_code: string;
  order_status: string;
  ordered_at: string | null;
  collected_at: string | null;
  result_released_at: string | null;
  billing_policy: string;
  policy_ref: string | null;
  billing_event_at: string | null;
};

export type Laboratory = { source: string; orders: LabOrder[] };

export type Dispense = {
  dispense_id: string;
  encounter_ref: string;
  item_code: string;
  quantity: number;
  dispense_status: string;
  dispensed_at: string | null;
  billing_policy: string;
  policy_ref: string | null;
};

export type Pharmacy = { source: string; dispenses: Dispense[] };

export type Invoice = { invoice_id: string; encounter_ref: string; status: string; total_ngn: number };

export type InvoiceLine = {
  invoice_line_id: string;
  invoice_id: string;
  encounter_ref: string;
  service_type: ServiceType;
  service_ref: string;
  status: string;
  amount_ngn: number;
};

export type Payment = { payment_id: string; invoice_ref: string; amount_ngn: number; status: string };

export type Finance = {
  source: string;
  tariffs_ngn: Record<string, number>;
  invoices: Invoice[];
  invoice_lines: InvoiceLine[];
  payments: Payment[];
};

export type Dataset = {
  metadata: Metadata;
  registry: Registry;
  laboratory: Laboratory;
  pharmacy: Pharmacy;
  finance: Finance;
};

export type ServiceType = "LAB" | "PHARMACY";

export type FindingCategory = "finance" | "operations" | "data_quality";

export type FindingKind =
  | "missing_registration_site"
  | "potential_duplicate_patient"
  | "unmatched_patient"
  | "invalid_lab_timestamp"
  | "lab_turnaround_delay"
  | "invalid_encounter_timestamp"
  | "outpatient_wait_delay"
  | "unmatched_service_encounter"
  | "duplicate_invoice_export_row"
  | "unmatched_invoice_service"
  | "invoice_encounter_conflict"
  | "missing_invoice"
  | "underbilled_service"
  | "overbilled_service";

export type Finding = {
  finding_id: string;
  kind: FindingKind;
  category: FindingCategory;
  source_ids: string[];
  reason: string;
  suggested_next_step: string;
  status: "OPEN";
  duration_minutes?: number;
  target_minutes?: number;
  posted_amount_ngn?: number;
  expected_ngn?: number;
  posted_ngn?: number;
  signed_difference_ngn?: number;
  service_type?: ServiceType;
  service_id?: string;
  encounter_id?: string;
};

export type DurationResult = {
  records_evaluated: number;
  valid_durations: number;
  delayed_count: number;
  invalid_or_missing: number;
  target_minutes: number;
  delayed_pct: number | null;
  delayed_ids: string[];
  excluded_ids: string[];
};

export type FinanceTally = {
  completed: number;
  eligible: number;
  exempt_or_deferred: number;
  other_excluded: number;
  missing_invoice_count: number;
  missing_invoice_amount_ngn: number;
  underbilled_count: number;
  underbilled_difference_ngn: number;
  overbilled_count: number;
  overbilled_difference_ngn: number;
  matched_count: number;
};

export type AnalysisResult = {
  dataset_id: string;
  synthetic: true;
  source_counts: { registry: number; laboratory: number; pharmacy: number; finance: number };
  patients_registry_rows: number;
  encounters: number;
  lab_orders: number;
  dispenses: number;
  invoice_lines_raw: number;
  invoice_lines_unique: number;
  invoices: number;
  payments: number;
  finance: {
    by_service_type: Partial<Record<ServiceType, FinanceTally>>;
    total: FinanceTally & { positive_unreconciled_amount_ngn: number };
    duplicate_export_rows: number;
    orphan_invoice_lines: number;
  };
  operations: { lab_turnaround: DurationResult; outpatient_wait: DurationResult };
  data_quality: { by_kind: Partial<Record<FindingKind, number>>; finding_count: number };
  findings: Finding[];
};
