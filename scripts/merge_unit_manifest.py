#!/usr/bin/env python3
"""
Merges one or more unit sub-manifest files (site/data/unit-manifest-*.json)
into the main platform site/data/manifest.json without overwriting existing units.
Usage:
  python3 scripts/merge_unit_manifest.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "site" / "data"
MAIN_MANIFEST = DATA_DIR / "manifest.json"


def main():
    if MAIN_MANIFEST.exists():
        manifest = json.loads(MAIN_MANIFEST.read_text(encoding="utf-8"))
    else:
        manifest = {
            "platform": "JJJ",
            "schemaVersion": "9.4.0",
            "copyright": "© 2026 Assem Alatrassh. Tüm hakları saklıdır.",
            "curriculumYear": "2026",
            "curriculumNote": "TYMM 2026 (1–12. Sınıflar)",
            "totalGrades": 0,
            "totalSubjects": 0,
            "totalUnits": 0,
            "totalModuleFiles": 0,
            "files": [],
            "units": []
        }

    units_by_key = {u["unitKey"]: u for u in manifest.get("units", []) if "unitKey" in u}
    files_set = set(manifest.get("files", []))

    sub_files = sorted(DATA_DIR.glob("unit-manifest-*.json"))
    if not sub_files:
        print("No unit-manifest-*.json files found in site/data/.")
        return

    merged = 0
    for sf in sub_files:
        sub = json.loads(sf.read_text(encoding="utf-8"))
        entries = sub.get("units") if isinstance(sub, dict) and "units" in sub else ([sub] if isinstance(sub, dict) else sub)
        for u in entries:
            if not isinstance(u, dict) or "unitKey" not in u:
                continue
            units_by_key[u["unitKey"]] = u
            for key in ("lessonFile", "practiceFile", "quizFile", "senaryoFile"):
                if u.get(key):
                    files_set.add(u[key])
            merged += 1
        print(f"Merged: {sf.name}")

    units = sorted(units_by_key.values(), key=lambda x: (int(x.get("grade", 0)), str(x.get("subjectId", "")), int(x.get("unitOrder", 0)), str(x.get("unitKey", ""))))
    grades = {str(u.get("grade")) for u in units if u.get("grade") is not None}
    subjects = {(str(u.get("grade")), str(u.get("subjectId"))) for u in units if u.get("subjectId")}

    manifest["units"] = units
    manifest["files"] = sorted(files_set)
    manifest["totalGrades"] = len(grades)
    manifest["totalSubjects"] = len(subjects)
    manifest["totalUnits"] = len(units)
    manifest["totalModuleFiles"] = len(manifest["files"])

    MAIN_MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Done! Merged {merged} unit entries. Total units in manifest.json: {len(units)}")


if __name__ == "__main__":
    main()
