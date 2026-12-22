"""Reference computations for demo fixtures only. No AI model or medical advice."""
import json
import re
from datetime import datetime,timedelta
from pathlib import Path
from collections import defaultdict,Counter

ROOT=Path(__file__).resolve().parent
def read(name):
    return json.loads((ROOT/"data"/name).read_text())
def norm(s):
    return re.sub(r"[^A-Z0-9]","",s.upper()) if isinstance(s,str) else ""
def dt(s):
    try: return datetime.fromisoformat(s)
    except (ValueError,TypeError): return None
def analyze():
    m=read("metadata.json"); h=read("hospital_registry.json"); l=read("laboratory.json"); p=read("pharmacy.json"); f=read("finance.json")
    findings=[]
    def flag(kind,category,source_ids,reason,suggested,**extra):
        findings.append({"finding_id":f"F-{len(findings)+1:03d}","kind":kind,"category":category,"source_ids":source_ids,
             "reason":reason,"suggested_next_step":suggested,"status":"OPEN",**extra})
    patient_index={norm(x["patient_id"]):x for x in h["patients"]}
    enc={norm(x["encounter_id"]):x for x in h["encounters"]}
    identity=defaultdict(list)
    for x in h["patients"]:
        identity[x["identity_token"]].append(x)
        if not x["registration_site_code"]:
            flag("missing_registration_site","data_quality",[x["patient_id"]],"Registration site missing.","Verify source registry.")
    for token,group in identity.items():
        if len(group)>1:
            flag("potential_duplicate_patient","data_quality",[x["patient_id"] for x in group],
                 f"Shared fictitious identity token {token}; distinct source patient IDs.","Review identity evidence; do not merge automatically.")
    for x in h["encounters"]:
        if norm(x["patient_ref"]) not in patient_index:
            flag("unmatched_patient","data_quality",[x["encounter_id"],x["patient_ref"]],"Unknown patient reference.","Verify source reference.")
    def duration(records,idkey,startkey,endkey,target,category,delay_kind,invalid_kind):
        valid=[]; delayed=[]; missing=[]
        for x in records:
            a,b=dt(x[startkey]),dt(x[endkey])
            if a is None or b is None or b<a:
                missing.append(x[idkey])
                flag(invalid_kind,"data_quality",[x[idkey]],f"{startkey} / {endkey} missing or invalid.","Verify original timestamps; exclude from duration metric.")
                continue
            minutes=int((b-a).total_seconds()/60)
            valid.append(minutes)
            if minutes>target:
                delayed.append(x[idkey])
                flag(delay_kind,category,[x[idkey]],f"{minutes} minutes exceeds fictional {target}-minute target.","Review queue, staffing and handoff timestamps; investigate the cause.",duration_minutes=minutes,target_minutes=target)
        return {"records_evaluated":len(records),"valid_durations":len(valid),"delayed_count":len(delayed),"invalid_or_missing":len(missing),"target_minutes":target,
                "delayed_pct":round(100*len(delayed)/len(valid),2) if valid else None,"delayed_ids":delayed,"excluded_ids":missing}
    lab_times=duration([x for x in l["orders"] if x["order_status"]=="COMPLETED"],"lab_order_id","collected_at","result_released_at",m["lab_target_minutes"],"operations","lab_turnaround_delay","invalid_lab_timestamp")
    encounter_times=duration(h["encounters"],"encounter_id","arrival_at","service_started_at",m["outpatient_wait_target_minutes"],"operations","outpatient_wait_delay","invalid_encounter_timestamp")
    services={}
    for source,records,idkey,statuskey,timekey,code,qtykey in [
        ("LAB",l["orders"],"lab_order_id","order_status","billing_event_at","test_code",None),
        ("PHARMACY",p["dispenses"],"dispense_id","dispense_status","dispensed_at","item_code","quantity")]:
        for x in records:
            k=(source,norm(x[idkey]))
            linked=enc.get(norm(x["encounter_ref"]))
            if not linked:
                flag("unmatched_service_encounter","data_quality",[x[idkey],x["encounter_ref"]],"Encounter reference does not resolve.","Verify source key.")
            services[k]={"id":x[idkey],"type":source,"encounter_id":linked["encounter_id"] if linked else None,
             "status":x[statuskey],"event_at":x[timekey],"policy":x["billing_policy"],"policy_ref":x["policy_ref"],
             "expected_ngn":f["tariffs_ngn"][x[code]]*(x[qtykey] if qtykey else 1)}
    lines=defaultdict(list); seen={}; duplicate_rows=0; orphan_lines=0
    for row in f["invoice_lines"]:
        rid=row["invoice_line_id"]
        if rid in seen:
            if row!=seen[rid]: raise ValueError("Conflicting duplicate invoice-line IDs require manual review")
            duplicate_rows+=1
            flag("duplicate_invoice_export_row","data_quality",[rid,row["invoice_id"]],"Exact repeated export row; counted only once.","Verify source export; preserve raw rows.")
            continue
        seen[rid]=row
        if row["status"]!="POSTED": continue
        k=(row["service_type"],norm(row["service_ref"]))
        if k not in services:
            orphan_lines+=1
            flag("unmatched_invoice_service","data_quality",[rid,row["invoice_id"],row["service_ref"]],"No matching lab order or dispense; excluded from reconciliation amount.","Investigate unknown service reference.",posted_amount_ngn=row["amount_ngn"])
            continue
        if services[k]["encounter_id"] is None or norm(row["encounter_ref"])!=norm(services[k]["encounter_id"]):
            flag("invoice_encounter_conflict","data_quality",[rid,services[k]["id"]],"Invoice and service encounter differ.","Verify records; do not reconcile automatically.")
            # Exclude from numeric reconciliation rather than imply underbilling.
            services[k]["conflict"]=True
            continue
        lines[k].append(row)
    by_type=defaultdict(lambda:{"completed":0,"eligible":0,"exempt_or_deferred":0,"other_excluded":0,"missing_invoice_count":0,
         "missing_invoice_amount_ngn":0,"underbilled_count":0,"underbilled_difference_ngn":0,"overbilled_count":0,"overbilled_difference_ngn":0,"matched_count":0})
    asof=dt(m["as_of"])
    for k,s in services.items():
        z=by_type[s["type"]]
        if s["status"]!="COMPLETED": continue
        z["completed"]+=1
        if s["policy"]!="STANDARD":
            z["exempt_or_deferred"]+=1
            continue
        d=dt(s["event_at"])
        if not s["encounter_id"] or s.get("conflict") or not d or asof-d<timedelta(hours=m["billing_grace_hours"]):
            z["other_excluded"]+=1
            continue
        z["eligible"]+=1
        matched=lines[k]; actual=sum(v["amount_ngn"] for v in matched); expected=s["expected_ngn"]
        refs=[s["id"],s["encounter_id"]]+[v["invoice_line_id"] for v in matched]
        extra={"expected_ngn":expected,"posted_ngn":actual,"signed_difference_ngn":expected-actual,"service_type":s["type"],"service_id":s["id"],"encounter_id":s["encounter_id"]}
        if not matched:
            z["missing_invoice_count"]+=1;z["missing_invoice_amount_ngn"]+=expected
            flag("missing_invoice","finance",refs,"Completed eligible service has no matching posted charge after the fictional grace period.","Verify charge, policy and external billing records before any correction.",**extra)
        elif actual<expected:
            z["underbilled_count"]+=1;z["underbilled_difference_ngn"]+=expected-actual
            flag("underbilled_service","finance",refs,"Posted amounts below fictional expected tariff.","Verify tariff, discounts and billing policy.",**extra)
        elif actual>expected:
            z["overbilled_count"]+=1;z["overbilled_difference_ngn"]+=actual-expected
            flag("overbilled_service","finance",refs,"Posted amounts above fictional expected tariff.","Review charge and authorization; do not offset against other patients.",**extra)
        else: z["matched_count"]+=1
    total={k:sum(x[k] for x in by_type.values()) for k in next(iter(by_type.values()))}
    total["positive_unreconciled_amount_ngn"]=total["missing_invoice_amount_ngn"]+total["underbilled_difference_ngn"]
    quality=Counter(x["kind"] for x in findings if x["category"]=="data_quality")
    source_counts={"registry":len(h["patients"])+len(h["encounters"]),"laboratory":len(l["orders"]),"pharmacy":len(p["dispenses"]),"finance":len(f["invoices"])+len(f["invoice_lines"])+len(f["payments"])}
    return {"dataset_id":m["dataset_id"],"synthetic":True,"source_counts":source_counts,
            "patients_registry_rows":len(h["patients"]),"encounters":len(h["encounters"]),
            "lab_orders":len(l["orders"]),"dispenses":len(p["dispenses"]),
            "invoice_lines_raw":len(f["invoice_lines"]),"invoice_lines_unique":len(seen),"invoices":len(f["invoices"]),"payments":len(f["payments"]),
            "finance":{"by_service_type":dict(by_type),"total":total,"duplicate_export_rows":duplicate_rows,"orphan_invoice_lines":orphan_lines},
            "operations":{"lab_turnaround":lab_times,"outpatient_wait":encounter_times},"data_quality":{"by_kind":dict(quality),"finding_count":sum(quality.values())},
            "findings":findings}
if __name__=="__main__":
    result=analyze()
    (ROOT/"expected_results.json").write_text(json.dumps(result,indent=2,ensure_ascii=False)+"\n")
    print(json.dumps({k:v for k,v in result.items() if k!="findings"},indent=2))
