"""Run with python -m unittest -v test_case_study.py from this directory."""
import json
import unittest
from copy import deepcopy
from unittest.mock import patch
from pathlib import Path
from collections import Counter
import analyze as engine
from generate_synthetic_data import generate

ROOT=Path(__file__).resolve().parent

class CaseStudyTests(unittest.TestCase):
    def test_reproducible_and_immutable(self):
        before={p.name:p.read_bytes() for p in (ROOT/"data").glob("*.json")}
        generate()
        self.assertEqual(before,{p.name:p.read_bytes() for p in (ROOT/"data").glob("*.json")})
        self.assertEqual(engine.analyze(),json.loads((ROOT/"expected_results.json").read_text()))
        self.assertEqual(before,{p.name:p.read_bytes() for p in (ROOT/"data").glob("*.json")})
    def test_finance(self):
        result=engine.analyze(); self.assertEqual(sum(result["source_counts"].values()),512)
        t=result["finance"]["total"]
        expected={"completed":116,"eligible":108,"exempt_or_deferred":8,"other_excluded":0,
          "missing_invoice_count":10,"missing_invoice_amount_ngn":93000,"underbilled_count":5,
          "underbilled_difference_ngn":4000,"overbilled_count":2,"overbilled_difference_ngn":2500,
          "matched_count":91,"positive_unreconciled_amount_ngn":97000}
        self.assertEqual(t,expected)
        self.assertEqual(t["eligible"],t["missing_invoice_count"]+t["underbilled_count"]+t["overbilled_count"]+t["matched_count"])
        self.assertNotIn("LAB-0021",[a.get("service_id") for a in result["findings"] if a["category"]=="finance"]) # split invoice summed
        self.assertEqual(result["finance"]["duplicate_export_rows"],1)
        self.assertEqual(result["finance"]["orphan_invoice_lines"],1)
    def test_operational_and_quality_counts(self):
        result=engine.analyze(); lab=result["operations"]["lab_turnaround"]; op=result["operations"]["outpatient_wait"]
        self.assertEqual((lab["records_evaluated"],lab["valid_durations"],lab["delayed_count"],lab["invalid_or_missing"]),(72,70,18,2))
        self.assertEqual((op["records_evaluated"],op["valid_durations"],op["delayed_count"],op["invalid_or_missing"]),(80,78,16,2))
        self.assertEqual(result["data_quality"]["finding_count"],12)
        self.assertEqual(Counter(x["category"] for x in result["findings"]),{"finance":17,"operations":34,"data_quality":12})
    def test_evidence_and_not_auto_merged(self):
        r=engine.analyze()
        finance=next(x for x in r["findings"] if x.get("service_id")=="LAB-0011")
        self.assertEqual((finance["expected_ngn"],finance["posted_ngn"],finance["signed_difference_ngn"]),(9500,0,9500))
        self.assertEqual(finance["source_ids"],["LAB-0011","ENC-0011"])
        candidate=next(x for x in r["findings"] if x["kind"]=="potential_duplicate_patient")
        self.assertEqual(candidate["source_ids"],["PAT-0003","PAT-0073"])
        self.assertEqual(r["patients_registry_rows"],75)
        self.assertEqual(len(set(x["finding_id"] for x in r["findings"])),63)
    def test_change_data_changes_results(self):
        original=engine.read
        finance=deepcopy(original("finance.json"))
        finance["invoice_lines"].append({"invoice_line_id":"LINE-REVIEW-TEST","invoice_id":"INV-0011","encounter_ref":"ENC-0011","service_type":"LAB","service_ref":" lab_0011 ","status":"POSTED","amount_ngn":9500})
        with patch.object(engine,"read",side_effect=lambda file: finance if file=="finance.json" else original(file)):
            r=engine.analyze()
        self.assertEqual(r["finance"]["total"]["missing_invoice_count"],9)
        self.assertEqual(r["finance"]["total"]["positive_unreconciled_amount_ngn"],87500)
if __name__=="__main__":
    unittest.main()
