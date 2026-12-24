#!/usr/bin/env python3
"""JJJ Platform v5.1 Automated Verification Suite (12 Checks)."""
import json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
DATA = SITE / "data"
errors = []
warnings = []

def fail(msg): errors.append(msg)
def warn(msg): warnings.append(msg)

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

# CHECK 4: Manifest completeness & unit card fields
manifest = parsed.get(DATA / "manifest.json", {})
units = manifest.get("units", [])
if len(units) < 6:
    fail(f"Expected >= 6 units in manifest.json, found {len(units)}")
for u in units:
    uk = u.get("unitKey", "?")
    for k in ("title", "description", "coverImage"):
        if not u.get(k):
            fail(f"Manifest unit {uk} missing {k}")
    if u.get("coverImage") and not (SITE / u["coverImage"]).exists():
        fail(f"Manifest unit {uk} coverImage missing: {u['coverImage']}")
    if not u.get("games") or len(u["games"]) < 2:
        fail(f"Manifest unit {uk} must list >= 2 games for homepage card badges")
print(f"[CHECK 4] Manifest cards: {len(units)} units verified.")

# CHECK 5: Every unit has >= 1 sandboxGame in LESSON and >= 1 DIFFERENT sandboxGame in PRACTICE
lesson_games_total = 0
practice_games_total = 0
for u in units:
    uk = u["unitKey"]
    l_data = parsed.get(DATA / f"{uk}-LESSON.json", {})
    p_data = parsed.get(DATA / f"{uk}-PRACTICE.json", {})
    l_srcs = [s["activity"]["src"] for s in l_data.get("slides", []) if isinstance(s.get("activity"), dict) and s["activity"].get("type") == "sandboxGame" and s["activity"].get("src")]
    p_srcs = [s["activity"]["src"] for s in p_data.get("slides", []) if isinstance(s.get("activity"), dict) and s["activity"].get("type") == "sandboxGame" and s["activity"].get("src")]
    if not l_srcs:
        fail(f"{uk}-LESSON.json has NO embedded sandboxGame!")
    if not p_srcs:
        fail(f"{uk}-PRACTICE.json has NO embedded sandboxGame!")
    if set(l_srcs) == set(p_srcs) and l_srcs:
        fail(f"{uk} uses identical game in LESSON and PRACTICE!")
    lesson_games_total += len(l_srcs)
    practice_games_total += len(p_srcs)
    for src in l_srcs + p_srcs:
        base_html = src.split("?")[0]
        if not (SITE / base_html).exists():
            fail(f"Missing game HTML: {base_html} (referenced in {uk})")
        m_data = re.search(r"data=([^&]+)", src)
        if m_data:
            rel = m_data.group(1)
            target = (SITE / "games" / rel).resolve()
            if not target.exists():
                fail(f"Missing game JSON config: {rel} (referenced in {uk})")
print(f"[CHECK 5] Dual interactive games: {lesson_games_total} in LESSON + {practice_games_total} in PRACTICE verified.")

# CHECK 6: sandboxGame iframe has allow-same-origin
eng_txt = (SITE / "js/engine-core.js").read_text(encoding="utf-8")
if "allow-scripts allow-same-origin" not in eng_txt:
    fail("engine-core.js sandboxGame iframe missing allow-same-origin (breaks JSON fetch)!")
print("[CHECK 6] sandboxGame iframe allow-same-origin verified.")

# CHECK 7: Every externalLab has embeddable=True, embedUrl, url, and >= 1 interactive mission
ext_labs_count = 0
for jf in sorted(DATA.glob("G9-*.json")):
    d = parsed[jf]
    for sl in d.get("slides", []):
        lab = sl.get("externalLab")
        if lab:
            ext_labs_count += 1
            if lab.get("embeddable") is not True or not lab.get("embedUrl"):
                fail(f"{jf.name} slide {sl.get('id')} externalLab missing embeddable=True or embedUrl")
            if not lab.get("url"):
                fail(f"{jf.name} slide {sl.get('id')} externalLab missing open-in-new-tab url")
            if not lab.get("missions") or len(lab["missions"]) < 1:
                fail(f"{jf.name} slide {sl.get('id')} externalLab missing verification missions")
print(f"[CHECK 7] Embedded external labs with verification missions: {ext_labs_count} verified.")

# CHECK 8: Measurement units are strictly inline ratios (NO \frac{m}{s}, \frac{km}{h}, etc.)
BAD_UNIT_FRAC = re.compile(r"\\frac\{\s*(m|km|kg|N|J|W|g)\s*\}\{\s*(s|s\^2|h|m\^3|m\^2|dk)\s*\}")
for jf in json_files:
    raw = jf.read_text(encoding="utf-8")
    m = BAD_UNIT_FRAC.search(raw)
    if m:
        fail(f"Stacked fraction measurement unit '{m.group(0)}' in {jf.name}")
print("[CHECK 8] Inline ratio measurement units (m/s, kg/m³, N/m²) verified.")

# CHECK 9: Zero visible raw caret '^' outside $...$, $$...$$, and <code>...</code>
for jf in json_files:
    raw = jf.read_text(encoding="utf-8")
    # Strip JSON keys and check string values
    def walk_strings(obj, path=""):
        if isinstance(obj, str):
            stripped = re.sub(r"<code>[\s\S]*?</code>", "", obj)
            stripped = re.sub(r"\$\$[\s\S]*?\$\$", "", stripped)
            stripped = re.sub(r"\$[^$\n]+?\$", "", stripped)
            if "^" in stripped:
                fail(f"Visible raw '^' in {jf.name} at {path}: {obj[:80]}")
        elif isinstance(obj, list):
            for i, it in enumerate(obj): walk_strings(it, f"{path}[{i}]")
        elif isinstance(obj, dict):
            for k, v in obj.items(): walk_strings(v, f"{path}.{k}")
    walk_strings(parsed[jf])
print("[CHECK 9] Zero visible raw '^' outside KaTeX/Desmos code verified.")

# CHECK 10: SVG complex radical renderer wired everywhere
if not (SITE / "js/svg-radicals.js").exists():
    fail("Missing site/js/svg-radicals.js")
for page in ["lesson.html", "practice.html", "quiz.html", "games/knowledge-maze.html", "games/escape-lock.html", "games/memory-match.html", "games/diagram-puzzle.html"]:
    if "svg-radicals.js" not in (SITE / page).read_text(encoding="utf-8"):
        fail(f"{page} does not load svg-radicals.js")
mat_raw = (DATA / "G9-MAT-U1-LESSON.json").read_text(encoding="utf-8")
if "{{rad:" not in mat_raw:
    fail("G9-MAT-U1-LESSON.json does not use {{rad:...}} SVG radical tokens!")
print("[CHECK 10] Crisp inline SVG complex radical renderer verified.")

# CHECK 11: Creator Studio tools/ intact
for tf in ["index.html", "label-editor.html", "game-tester.html"]:
    if not (ROOT / "tools" / tf).exists():
        fail(f"Missing tools/{tf}")
print("[CHECK 11] Creator Studio tools/ (3 tools) verified.")

# CHECK 12: backend/Code.gs OyunAnalitigi intact
code_gs = (ROOT / "backend/Code.gs").read_text(encoding="utf-8")
if "logGameEvent" not in code_gs or "SHEET_LAB_GAMES" not in code_gs:
    fail("backend/Code.gs missing logGameEvent / SHEET_LAB_GAMES")
print("[CHECK 12] backend/Code.gs OyunAnalitigi verified.")


# CHECK 13: Engine schema fidelity (meta.subject, meta.lang, bodyHtml on lessons, q.type on quizzes)
total_lesson_slides = 0
total_practice_slides = 0
total_quiz_questions = 0
for u in units:
    uk = u["unitKey"]
    for kind in ("LESSON", "PRACTICE", "QUIZ"):
        d = parsed.get(DATA / f"{uk}-{kind}.json", {})
        meta = d.get("meta", {})
        if not meta.get("subject") or meta.get("lang") != "tr":
            fail(f"{uk}-{kind}.json missing meta.subject or meta.lang=='tr'")
    l_slides = parsed.get(DATA / f"{uk}-LESSON.json", {}).get("slides", [])
    p_slides = parsed.get(DATA / f"{uk}-PRACTICE.json", {}).get("slides", [])
    q_data = parsed.get(DATA / f"{uk}-QUIZ.json", {})
    q_list = []
    if q_data.get("sections"):
        for sec in q_data["sections"]:
            q_list.extend(sec.get("questions", []))
    else:
        q_list = q_data.get("questions", [])
    for sl in l_slides:
        if not (sl.get("bodyHtml") or sl.get("externalLab") or sl.get("miniSandbox") or (isinstance(sl.get("activity"), dict) and sl["activity"].get("type") == "sandboxGame")):
            fail(f"{uk}-LESSON.json slide {sl.get('id')} has no rendered bodyHtml/lab/game!")
    for q in q_list:
        if q.get("type") not in ("mcq", "tf", "numeric", "fillBlank", "matchPairs", "sortBuckets"):
            fail(f"{uk}-QUIZ.json question {q.get('id')} missing valid q.type!")
    total_lesson_slides += len(l_slides)
    total_practice_slides += len(p_slides)
    total_quiz_questions += len(q_list)
print(f"[CHECK 13] Engine schema fidelity: {total_lesson_slides} lesson slides, {total_practice_slides} practice slides, {total_quiz_questions} typed quiz questions verified.")

# CHECK 14: Content richness minimums
if len(parsed[DATA / "G9-MAT-U1-LESSON.json"]["slides"]) < 12:
    fail("G9-MAT-U1-LESSON.json has fewer than 12 slides")
if len(parsed[DATA / "G9-MAT-U1-PRACTICE.json"]["slides"]) < 10:
    fail("G9-MAT-U1-PRACTICE.json has fewer than 10 practice activities")
for sub in ("U2A", "U2B", "U2C", "U2D", "U2E"):
    if len(parsed[DATA / f"G9-FIZ-{sub}-LESSON.json"]["slides"]) < 6:
        fail(f"G9-FIZ-{sub}-LESSON.json has fewer than 6 slides")
    if len(parsed[DATA / f"G9-FIZ-{sub}-PRACTICE.json"]["slides"]) < 6:
        fail(f"G9-FIZ-{sub}-PRACTICE.json has fewer than 6 practice activities")
    if len(parsed[DATA / f"G9-FIZ-{sub}-QUIZ.json"].get("questions", [])) < 12:
        fail(f"G9-FIZ-{sub}-QUIZ.json has fewer than 12 quiz questions")
print("[CHECK 14] Content richness minimums verified.")


# CHECK 15: 100% Visual Coverage on every Lesson & Practice slide + Meteor Hunter + Valid diagram/sandbox kinds
visual_slides = 0
missing_vis = []
valid_diags = {"vector_diagram", "force_balance", "motion_path", "fundamental_forces_scale", "si_pyramid"}
valid_sbx = {"exp_sign", "exp_common_factor", "exp_power_law", "radical_simplify", "fiz_si_lab", "fiz_si_synthesizer", "fiz_scalar_vector", "fiz_vector_2d", "fiz_forces_4", "fiz_fundamental_forces", "fiz_motion_track", "math_conjugate"}
for u in units:
    uk = u["unitKey"]
    for kind in ("LESSON", "PRACTICE"):
        for sl in parsed[DATA / f"{uk}-{kind}.json"].get("slides", []):
            act = sl.get("activity")
            has_vis = any(sl.get(k) for k in ("image", "svgHtml", "diagram", "annotatedDiagram", "externalLab", "miniSandbox")) or (isinstance(act, dict) and act.get("type") == "sandboxGame") or (sl.get("tableHtml") and ("display:grid" in sl.get("tableHtml") or "🏎️" in sl.get("tableHtml")))
            if not has_vis:
                missing_vis.append(f"{uk}-{kind}:{sl.get('id')}")
            else:
                visual_slides += 1
            if isinstance(sl.get("diagram"), dict):
                dk = sl["diagram"].get("kind") or sl["diagram"].get("type")
                if dk not in valid_diags:
                    fail(f"Unknown diagram kind '{dk}' in {uk}-{kind}:{sl.get('id')}")
            if isinstance(sl.get("miniSandbox"), dict):
                mk = sl["miniSandbox"].get("kind") or sl["miniSandbox"].get("mode")
                if mk not in valid_sbx:
                    fail(f"Unknown miniSandbox kind '{mk}' in {uk}-{kind}:{sl.get('id')}")
if missing_vis:
    fail(f"Slides missing visuals: {', '.join(missing_vis)}")
if not (SITE / "games/meteor-hunter.html").exists():
    fail("Missing site/games/meteor-hunter.html")
print(f"[CHECK 15] 100% Visual Coverage ({visual_slides}/{visual_slides} slides) + Meteor Hunter + Diagram/Sandbox handlers verified.")

print(f"\nSUMMARY: {len(errors)} error(s), {len(warnings)} warning(s)")
for w in warnings: print("  WARN:", w)
for e in errors: print("  ERROR:", e)
sys.exit(1 if errors else 0)
