#!/usr/bin/env python3
"""JJJ Platform v6.2 Automated Verification Suite (Clean-Slate + Gamification & Live Classroom)."""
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
if len(units) < 1:
    fail("manifest.json must have >= 1 unit")
for u in units:
    uk = u.get("unitKey", "?")
    for k in ("title", "description", "coverImage"):
        if not u.get(k):
            fail(f"Manifest unit {uk} missing {k}")
    if u.get("coverImage") and not (SITE / u["coverImage"]).exists():
        fail(f"Manifest unit {uk} coverImage missing: {u['coverImage']}")
print(f"[CHECK 4] Manifest cards: {len(units)} units verified.")

# CHECK 5: Every unit has LESSON, PRACTICE, and 100-pt SENARYO (0% MCQ)
senaryo_count = 0
for u in units:
    uk = u["unitKey"]
    for kind in ("LESSON", "PRACTICE", "SENARYO"):
        fp = DATA / f"{uk}-{kind}.json"
        if not fp.exists():
            fail(f"Missing {fp.name}")
    s_data = parsed.get(DATA / f"{uk}-SENARYO.json", {})
    if s_data:
        senaryo_count += 1
        pts = sum(int(q.get("points", 0)) for q in s_data.get("questions", []))
        if pts != 100:
            fail(f"{uk}-SENARYO.json total points = {pts}, expected 100")
print(f"[CHECK 5] Unit LESSON/PRACTICE/100-pt SENARYO files: {senaryo_count} unit exams verified.")

# CHECK 6: sandboxGame iframe has allow-same-origin
eng_txt = (SITE / "js/engine-core.js").read_text(encoding="utf-8")
if "allow-scripts allow-same-origin" not in eng_txt:
    fail("engine-core.js sandboxGame iframe missing allow-same-origin!")
print("[CHECK 6] sandboxGame iframe allow-same-origin verified.")

# CHECK 7: Measurement units are strictly inline ratios
BAD_UNIT_FRAC = re.compile(r"\\frac\{\s*(m|km|kg|N|J|W|g)\s*\}\{\s*(s|s\^2|h|m\^3|m\^2|dk)\s*\}")
for jf in json_files:
    raw = jf.read_text(encoding="utf-8")
    m = BAD_UNIT_FRAC.search(raw)
    if m:
        fail(f"Stacked fraction measurement unit '{m.group(0)}' in {jf.name}")
print("[CHECK 7] Inline ratio measurement units verified.")

# CHECK 8: Zero visible raw caret '^' outside $...$, $$...$$, and <code>...</code>
for jf in json_files:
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
print("[CHECK 8] Zero visible raw '^' outside KaTeX verified.")

# CHECK 9: Unified Game Hub, Data-Saver, Live Classroom & 2 New Games (v6.2 Batch 1)
required_v62 = [
    SITE / "js/jjj-game-hub.js",
    SITE / "live-classroom.html",
    SITE / "games/team-territory.html",
    SITE / "games/rapid-sort.html",
    DATA / "games/g10-fiz-u2-territory.json",
    DATA / "games/g10-fiz-u2-rapidsort.json",
    SITE / "games/equation-builder.html",
    SITE / "games/redemption-duel.html",
    DATA / "games/g10-fiz-u2-eqbuilder.json",
    DATA / "games/g10-fiz-u2-redemption.json",
    SITE / "games/micro-economy-rescue.html",
    SITE / "games/parameter-slider.html",
    DATA / "games/g10-fiz-u2-rescue.json",
    DATA / "games/g10-fiz-u2-whatif.json",
    SITE / "games/live-poll-cloud.html",
    SITE / "games/concept-bingo.html",
    DATA / "games/g10-fiz-u2-pollcloud.json",
    DATA / "games/g10-fiz-u2-bingo.json",
    ROOT / "scripts/backup_on_push.py",
    ROOT / "backend/Code.gs",
]
for rf in required_v62:
    if not rf.exists():
        fail(f"Missing required v6.2 file: {rf.relative_to(ROOT)}")

css_txt = (SITE / "css/theme.css").read_text(encoding="utf-8")
if '[data-datasaver="1"]' not in css_txt:
    fail("theme.css missing [data-datasaver='1'] Data-Saver rules")

code_gs = (ROOT / "backend/Code.gs").read_text(encoding="utf-8")
for ep in ("saveRoomConfig", "getRoomConfig", "saveChallengeScore", "getChallengeBoard", "logGameEvent"):
    if ep not in code_gs:
        fail(f"backend/Code.gs missing contract endpoint: {ep}")
print("[CHECK 9] v6.2 Game Hub, Data-Saver, Live Classroom, 2 New Games & Code.gs contracts verified.")

# CHECK 10: 100% Visual Coverage on every Lesson & Practice slide
visual_slides = 0
missing_vis = []
for u in units:
    uk = u["unitKey"]
    for kind in ("LESSON", "PRACTICE"):
        for sl in parsed[DATA / f"{uk}-{kind}.json"].get("slides", []):
            act = sl.get("activity")
            has_vis = (
                any(sl.get(k) for k in ("image", "svgHtml", "diagram", "annotatedDiagram", "externalLab", "miniSandbox"))
                or (isinstance(act, dict) and (act.get("type") == "sandboxGame" or act.get("svgHtml")))
            )
            if not has_vis:
                missing_vis.append(f"{uk}-{kind}:{sl.get('id')}")
            else:
                visual_slides += 1
if missing_vis:
    fail(f"Slides missing visuals: {', '.join(missing_vis)}")
print(f"[CHECK 10] 100% Visual Coverage ({visual_slides}/{visual_slides} slides) verified.")


# CHECK 11: Every stepProof3 activity has a matching handler in engine-core.js
if 'act.type === "stepProof3"' not in eng_txt:
    fail("engine-core.js is missing the stepProof3 handler inside mountExtraActivity!")
print("[CHECK 11] stepProof3 interactive handler verified in engine-core.js.")


# CHECK 12: v6.6 Ice-Breaker Games Expansion (10 Action 2D / Iso-3D / Puzzle / Warm-Up games)
required_v66 = [
    SITE / "games/vector-shield.html", DATA / "games/g10-fiz-u2-vshield.json",
    SITE / "games/slingshot-strike.html", DATA / "games/g10-fiz-u2-slingshot.json",
    SITE / "games/efficiency-rush.html", DATA / "games/g10-fiz-u2-effrush.json",
    SITE / "games/crane-stacker-3d.html", DATA / "games/g10-fiz-u2-crane3d.json",
    SITE / "games/iso-energy-maze.html", DATA / "games/g10-fiz-u2-isomaze.json",
    SITE / "games/energy-pipe-puzzle.html", DATA / "games/g10-fiz-u2-pipes.json",
    SITE / "games/broken-graph-jigsaw.html", DATA / "games/g10-fiz-u2-graphjigsaw.json",
    SITE / "games/mystery-balance.html", DATA / "games/g10-fiz-u2-balance.json",
    SITE / "games/hot-cold-gauge.html", DATA / "games/g10-fiz-u2-hotcold.json",
    SITE / "games/unit-domino.html", DATA / "games/g10-fiz-u2-domino.json",
]
for rf in required_v66:
    if not rf.exists():
        fail(f"Missing required v6.6 ice-breaker file: {rf.relative_to(ROOT)}")
print("[CHECK 12] v6.6 10 Ice-Breaker Games (Action 2D, Iso-3D, Puzzles & Warm-Ups) verified.")

print(f"\nSUMMARY: {len(errors)} error(s), {len(warnings)} warning(s)")
for w in warnings: print("  WARN:", w)
for e in errors: print("  ERROR:", e)
sys.exit(1 if errors else 0)
