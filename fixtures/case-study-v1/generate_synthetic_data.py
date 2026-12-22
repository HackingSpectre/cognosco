"""Deterministic fictional hospital fixture. Standard library only; no real patient data."""
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
TZ = timezone(timedelta(hours=1))
START = datetime(2026, 12, 1, 8, tzinfo=TZ)
AS_OF = datetime(2026, 12, 10, 12, tzinfo=TZ)

def ts(d):
    return d.isoformat(timespec="minutes")

def out(name, obj):
    (DATA / name).write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n")

def ref(prefix, i):
    return f"{prefix}-{i:04d}"

def varied(code, i):
    return f" {code.lower().replace('-', '_')} " if i % 3 == 0 else (code.lower().replace('-', '') if i % 3 == 1 else code)

def generate():
    DATA.mkdir(exist_ok=True)
    patients = [{"patient_id":ref("PAT",i),"display_label":f"Synthetic Patient {i:03d}",
                 "identity_token":f"DEMO-IDENTITY-{i:04d}", "registration_site_code":None if i in (23, 42) else "SITE-DEMO"}
                for i in range(1,73)]
    # Potential duplicate registry records: distinct IDs, shared fictitious referral token.
    for j, source in enumerate((3,19,54),73):
        patients.append({**patients[source-1],"patient_id":ref("PAT",j),"display_label":f"Synthetic Registry Alias {j:03d}"})
    encounters = []
    labs = []
    pharmacy = []
    for i in range(1,81):
        arrival = START + timedelta(days=(i-1)//12, minutes=((i-1)%12)*23)
        wait = 75+(i%5)*10 if i<=16 else 15+(i%5)*7
        service = arrival + timedelta(minutes=wait)
        patient_num = (i-1)%72+1
        encounters.append({"encounter_id":ref("ENC",i),"patient_ref":varied(ref("PAT",patient_num),i),
            "department":"Outpatient","arrival_at":ts(arrival),
            "service_started_at":None if i==79 else ts(arrival-timedelta(minutes=10) if i==80 else service)})
        ordered = service+timedelta(minutes=5)
        collected = ordered+timedelta(minutes=15)
        status = "COMPLETED" if i<=72 else ("PENDING" if i<=77 else "CANCELLED")
        tat = 145+(i%5)*15 if i<=18 else 35+(i%6)*12
        released = collected+timedelta(minutes=tat)
        policy = {2:"WAIVED",4:"BUNDLED",6:"COVERED_EXTERNALLY",8:"DEFERRED_BY_POLICY"}.get(i,"STANDARD")
        labs.append({"lab_order_id":ref("LAB",i),"encounter_ref":"ENC-UNMATCHED-DEMO" if i==77 else varied(ref("ENC",i),i),
             "test_code":("LAB-A","LAB-B","LAB-C")[(i-1)%3],
             "order_status":status,"ordered_at":ts(ordered),"collected_at":ts(collected) if status=="COMPLETED" else None,
             "result_released_at":(None if i==71 else ts(collected-timedelta(minutes=10) if i==72 else released)) if status=="COMPLETED" else None,
             "billing_policy":policy,"policy_ref":f"DEMO-LAB-EXEMPT-{i}" if policy!="STANDARD" else None,
             "billing_event_at":ts(released) if status=="COMPLETED" else None})
        if i<=48:
            policy={2:"WAIVED",4:"BUNDLED",6:"COVERED_EXTERNALLY",8:"DEFERRED_BY_POLICY"}.get(i,"STANDARD")
            pharmacy.append({"dispense_id":ref("DSP",i),"encounter_ref":varied(ref("ENC",i),i+1),
                "item_code":("ITEM-A","ITEM-B","ITEM-C")[(i-1)%3],"quantity":1+(i%3),
                "dispense_status":"COMPLETED" if i<=44 else "PENDING",
                "dispensed_at":ts(service+timedelta(minutes=30)) if i<=44 else None,
                "billing_policy":policy,"policy_ref":f"DEMO-DSP-EXEMPT-{i}" if policy!="STANDARD" else None})

    tariffs={"LAB-A":7000,"LAB-B":9500,"LAB-C":12500,"ITEM-A":2500,"ITEM-B":4000,"ITEM-C":6000}
    lines=[]
    def line(service_id, service_type, i, amount):
        lines.append({"invoice_line_id":f"LINE-{len(lines)+1:04d}",
            "invoice_id":ref("INV",i),"encounter_ref":varied(ref("ENC",i),i+2),
            "service_type":service_type,"service_ref":varied(service_id,i),"status":"POSTED","amount_ngn":amount})
    for i, lab in enumerate(labs,1):
        if lab["order_status"]!="COMPLETED" or lab["billing_policy"]!="STANDARD" or 11<=i<=16: continue
        amount=tariffs[lab["test_code"]]
        if i in (17,18,19): amount-=1000
        if i==20: amount+=1500
        if i==21:
            line(lab["lab_order_id"],"LAB",i,3000)
            line(lab["lab_order_id"],"LAB",i,amount-3000)
        else: line(lab["lab_order_id"],"LAB",i,amount)
    for i,dsp in enumerate(pharmacy,1):
        if dsp["dispense_status"]!="COMPLETED" or dsp["billing_policy"]!="STANDARD" or 11<=i<=14: continue
        amount=tariffs[dsp["item_code"]]*dsp["quantity"]
        if i in (15,16): amount-=500
        if i==17: amount+=1000
        line(dsp["dispense_id"],"PHARMACY",i,amount)
    # Orphan posted charge: never attribute this to a service or include its amount in discrepancy sum.
    line("LAB-UNMATCHED-DEMO","LAB",65,4500)
    # Exact duplicate of an exported invoice-line row; count once, preserve both raw copies.
    lines.append(dict(lines[0]))
    sums={}
    seen=set()
    for l in lines:
        if l["invoice_line_id"] in seen: continue
        seen.add(l["invoice_line_id"])
        sums[l["invoice_id"]]=sums.get(l["invoice_id"],0)+l["amount_ngn"]
    invoices=[{"invoice_id":i,"encounter_ref":i.replace("INV","ENC"),"status":"POSTED","total_ngn":a} for i,a in sorted(sums.items())]
    payments=[{"payment_id":f"PAY-{i:04d}","invoice_ref":varied(inv["invoice_id"],i),
        "amount_ngn":inv["total_ngn"]//2 if i%7==0 else inv["total_ngn"],"status":"POSTED"}
        for i,inv in enumerate(invoices,1)]
    metadata={"dataset_id":"EQUINOX-SYNTHETIC-V1","hospital_label":"Illustrative Hospital — synthetic data",
        "synthetic":True,"currency":"NGN","timezone":"UTC+01:00","period_start":"2026-12-01",
        "period_end":"2026-12-07","as_of":ts(AS_OF),"lab_target_minutes":120,"outpatient_wait_target_minutes":60,
        "billing_grace_hours":24,"note":"All rates, policies, identifiers, episodes and targets are artificial. No real patient data or clinical standards."}
    out("metadata.json",metadata)
    out("hospital_registry.json",{"source":"Patient registry / encounters","patients":patients,"encounters":encounters})
    out("laboratory.json",{"source":"Laboratory","orders":labs})
    out("pharmacy.json",{"source":"Pharmacy","dispenses":pharmacy})
    out("finance.json",{"source":"Finance","tariffs_ngn":tariffs,"invoices":invoices,"invoice_lines":lines,"payments":payments})
if __name__=="__main__":
    generate()
