#!/usr/bin/env python3
"""JJJ Platform v2.2 Automated Verification Suite (Clean-Slate + Sections + Featured Exams)."""
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
DATA = SITE / "data"
errors = []
warnings = []


def fail(msg):
    errors.append(msg)


def warn(msg):
    warnings.append(msg)


# CHECK 1: All JSON files valid
json_files = sorted(DATA.rglob("*.json"))
parsed = {}
for jf in json_files:
    try:
        parsed[jf] = json.loads(jf.read_text(encoding="utf-8"))
    except Exception as e:
        fail(f"Invalid JSON {jf.relative_to(ROOT)}: {e}")
print(f"[CHECK 1] JSON syntax: {len(json_files)} files checked.")

# CHECK 2: All JS files pass node --check
js_files = sorted((SITE / "js").glob("*.js"))
for jsf in js_files:
    r = subprocess.run(["node", "--check", str(jsf)], capture_output=True, text=True)
    if r.returncode != 0:
        fail(f"JS syntax error in {jsf.name}: {r.stderr.strip()}")
print(f"[CHECK 2] JS syntax (node --check): {len(js_files)} files checked.")

# CHECK 3: Zero banned acronyms
BANNED = re.compile(r"\b(MEB|TTKB|EBA|ÖDSGM|OGM|Devlet Kitapları)\b")
for p in list(SITE.rglob("*.json")) + list(SITE.rglob("*.html")) + list((SITE / "js").glob("*.js")):
    txt = p.read_text(encoding="utf-8", errors="ignore")
    m = BANNED.search(txt)
    if m:
        fail(f"Banned term '{m.group(0)}' in {p.relative_to(ROOT)}")
print("[CHECK 3] Zero banned acronyms checked.")

# CHECK 4: Manifest completeness (legacy units[] + v2.2 sections[] + featuredExams[])
manifest = parsed.get(DATA / "manifest.json", {})
if not manifest:
    fail("Missing or empty site/data/manifest.json")

units = manifest.get("units", [])
sections = manifest.get("sections", [])
featured_exams = manifest.get("featuredExams", [])

if not units and not sections and not featured_exams:
    print("[CHECK 4] Clean-slate mode: 0 units, 0 sections, 0 featuredExams (ready for v2.2 drops).")
else:
    print(f"[CHECK 4] Manifest inventory: {len(units)} legacy units, {len(sections)} v2.2 sections, {len(featured_exams)} featured exams.")

# Validate legacy units (backward compatibility)
for u in units:
    uk = u.get("unitKey", "?")
    for k in ("title", "description", "coverImage"):
        if not u.get(k):
            fail(f"Manifest unit {uk} missing {k}")
    if u.get("coverImage") and not (SITE / u["coverImage"]).exists():
        fail(f"Manifest unit {uk} coverImage missing: {u['coverImage']}")
    for kind in ("LESSON", "PRACTICE", "SENARYO"):
        fp = DATA / f"{uk}-{kind}.json"
        if not fp.exists():
            fail(f"Missing {fp.name}")

# CHECK 5: Validate v2.2 sections[]
for sec in sections:
    tk = sec.get("topicKey", "?")
    base = sec.get("basePath", "")
    base_dir = DATA / base
    for key in ("lessonFile", "practiceFile", "quizFile"):
        rel = sec.get(key)
        if not rel:
            fail(f"Section {tk} missing {key} in manifest.json")
            continue
        fp = DATA / rel
        if not fp.exists():
            fail(f"Section {tk} missing file: site/data/{rel}")
            continue
        obj = parsed.get(fp, {})
        # Verify all NotebookLM slide images exist
        for sl in obj.get("slides", []):
            img_rel = sl.get("image")
            if img_rel and not img_rel.startswith(("http://", "https://", "data:", "assets/")):
                if not (base_dir / img_rel).exists():
                    fail(f"Section {tk} ({fp.name}) missing slide image: {img_rel}")
        for q in obj.get("questions", []):
            img_rel = q.get("image")
            if img_rel and not img_rel.startswith(("http://", "https://", "data:", "assets/")):
                if not (base_dir / img_rel).exists():
                    fail(f"Section {tk} ({fp.name}) missing quiz image: {img_rel}")
    for gf in sec.get("gameFiles", []):
        if not (DATA / gf).exists():
            fail(f"Section {tk} missing game file: site/data/{gf}")
print(f"[CHECK 5] v2.2 sections verified: {len(sections)}.")

# CHECK 6: Validate v2.2 featuredExams[] (4A + 4B 100-pt 0% MCQ)
for ex in featured_exams:
    ek = ex.get("examKey", "?")
    prep_rel = ex.get("prepFile")
    exam_rel = ex.get("examFile")
    if prep_rel and not (DATA / prep_rel).exists():
        fail(f"Featured exam {ek} missing prepFile: site/data/{prep_rel}")
    if not exam_rel or not (DATA / exam_rel).exists():
        fail(f"Featured exam {ek} missing examFile: site/data/{exam_rel}")
        continue
    s_data = parsed.get(DATA / exam_rel, {})
    qs = s_data.get("questions", [])
    pts = sum(int(q.get("points", 0)) for q in qs)
    if pts != 100:
        fail(f"Featured exam {ek} total points = {pts}, expected 100")
    for q in qs:
        parts = q.get("parts", [])
        if parts:
            p_sum = sum(float(p.get("points", 0)) for p in parts)
            if abs(p_sum - float(q.get("points", 0))) > 0.01:
                fail(f"Featured exam {ek} Q{q.get('number')} parts sum={p_sum} != question points={q.get('points')}")
            for p in parts:
                if str(p.get("type", "")).lower() in ("mcq", "multiplechoice", "multiple_choice"):
                    fail(f"Featured exam {ek} Q{q.get('number')} part {p.get('id')} uses forbidden MCQ type in 4B")
print(f"[CHECK 6] v2.2 featured exams (4A/4B) verified: {len(featured_exams)}.")

# CHECK 7: sandboxGame iframe has allow-same-origin
eng_txt = (SITE / "js/engine-core.js").read_text(encoding="utf-8")
if "allow-scripts allow-same-origin" not in eng_txt:
    fail("engine-core.js sandboxGame iframe missing allow-same-origin!")
print("[CHECK 7] sandboxGame iframe allow-same-origin OK.")

# CHECK 8: Key v2.2 scripts & assets exist
for req_file in [
    "scripts/import_temp.py",
    "scripts/requirements-local.txt",
    "site/css/jjj-fx.css",
    "site/js/jjj-fx.js",
    "site/js/senaryo-engine.js",
    "backend/Code.gs",
]:
    if not (ROOT / req_file).exists():
        fail(f"Required platform file missing: {req_file}")
print("[CHECK 8] Core v2.2 platform files OK.")

print("\n" + "=" * 60)
if warnings:
    print(f"WARNINGS ({len(warnings)}):")
    for w in warnings:
        print(f"  [WARN] {w}")
if errors:
    print(f"ERRORS ({len(errors)}):")
    for e in errors:
        print(f"  [FAIL] {e}")
    print(f"\nRESULT: {len(errors)} error(s), {len(warnings)} warning(s)")
    sys.exit(1)

print(f"RESULT: 0 error(s), {len(warnings)} warning(s)")
sys.exit(0)
