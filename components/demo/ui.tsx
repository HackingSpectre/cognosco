import { CATEGORY_LABEL } from "@/lib/demo/format";
import { normKey } from "@/lib/demo/normalize";
import { resolve, SYSTEM_LABEL, TABLE_LABEL, type IndexedRecord } from "@/lib/demo/records";
import { STATUS_LABEL, statusGroup, type ReviewStatus } from "@/lib/demo/review";
import type { FindingCategory } from "@/lib/demo/types";
import { INDEX } from "./model";

const GROUP_GLYPH = { open: "○", in_review: "◐", closed: "●" } as const;

export function StatusPill({ status }: { status: ReviewStatus }) {
  const group = statusGroup(status);
  return (
    <span className={`pill pill-${group}`}>
      <span aria-hidden="true">{GROUP_GLYPH[group]}</span> {STATUS_LABEL[status]}
    </span>
  );
}

export function CategoryTag({ category }: { category: FindingCategory }) {
  return <span className={`tag tag-${category}`}>{CATEGORY_LABEL[category]}</span>;
}

function isRefField(key: string) {
  return key.endsWith("_ref");
}

function display(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "string") return value === "" ? '""' : JSON.stringify(value);
  return String(value);
}

/** Every field of a raw source record, exactly as exported, with reference resolution shown. */
export function RawRecord({ item }: { item: IndexedRecord }) {
  return (
    <div className="raw-record">
      <div className="raw-record-head">
        <span className="mono raw-record-id">{item.id}</span>
        <span>
          {SYSTEM_LABEL[item.system]} · {TABLE_LABEL[item.table]}
        </span>
        {item.rawRows > 1 ? <span className="pill pill-warn">{item.rawRows} identical raw rows</span> : null}
      </div>
      <dl className="kv">
        {Object.entries(item.record).map(([key, value]) => {
          const target = isRefField(key) && typeof value === "string" ? resolve(INDEX, value) : null;
          return (
            <div key={key} className="kv-row">
              <dt className="mono">{key}</dt>
              <dd className="mono">
                <span className={value === null ? "is-null" : undefined}>{display(value)}</span>
                {isRefField(key) && typeof value === "string" ? (
                  <span className="kv-link">
                    {" "}
                    → {normKey(value)} {target ? `= ${target.id}` : "· no matching record"}
                  </span>
                ) : null}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="empty-state">
      <p className="empty-state-title">{title}</p>
      {children}
    </div>
  );
}
