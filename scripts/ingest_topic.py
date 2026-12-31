#!/usr/bin/env python3
"""
JJJ v2.1 One-Command Topic Ingest Pipeline (scripts/ingest_topic.py)
© 2026 Assem Alatrash. Tüm hakları saklıdır.

Usage:
  python3 scripts/ingest_topic.py incoming/g09-fizik-u01-k02 --dry-run
  python3 scripts/ingest_topic.py incoming/g09-fizik-u01-k02
"""

import argparse
import datetime
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    Image = None

MAX_WIDTH = 1000
MAX_BYTES = 150 * 1024
GRADE_TITLES = {i: f"{i}. Sınıf" for i in range(1, 13)}


def get_band(grade: int) -> str:
    if grade <= 4:
        return "primary"
    if grade <= 8:
        return "middle"
    return "high"


def convert_images_to_webp(topic_dir: Path, dry_run: bool):
    img_dir = topic_dir / "img"
    img_dir.mkdir(exist_ok=True)
    raw_exts = {".png", ".jpg", ".jpeg", ".webp"}
    candidates = [p for p in list(topic_dir.iterdir()) + list(img_dir.iterdir()) if p.is_file() and p.suffix.lower() in raw_exts]

    for src in candidates:
        dst = img_dir / (src.stem + ".webp")
        if src == dst and src.stat().st_size <= MAX_BYTES:
            continue
        if dry_run:
            print(f"[DRY-RUN] Would convert/compress {src.name} -> img/{dst.name}")
            continue
        if Image is None:
            print(f"[WARN] Pillow not installed; skipping conversion of {src.name}")
            continue
        with Image.open(src) as im:
            im = im.convert("RGB")
            if im.width > MAX_WIDTH:
                ratio = MAX_WIDTH / im.width
                im = im.resize((MAX_WIDTH, int(im.height * ratio)), Image.LANCZOS)
            quality = 82
            while quality >= 40:
                im.save(dst, "WEBP", quality=quality, method=6)
                if dst.stat().st_size <= MAX_BYTES:
                    break
                quality -= 10
        if src != dst:
            src.unlink()
        print(f"[OK] Compressed img/{dst.name} ({dst.stat().st_size // 1024} KB)")


def update_manifest(repo_root: Path, lesson: dict, rel_base: str, has_senaryo: bool, has_source_map: bool):
    manifest_p = repo_root / "site" / "data" / "manifest.json"
    if manifest_p.exists():
        manifest = json.loads(manifest_p.read_text(encoding="utf-8"))
    else:
        manifest = {"schemaVersion": "2.1", "platformVersion": "2.1.0", "updatedAt": "", "grades": []}

    grade = int(lesson["grade"])
    subject_id = lesson["subjectId"]
    topic_key = lesson["topicKey"]
    m = re.search(r"-(u\d+)-(k\d+)$", topic_key)
    unit_id = m.group(1) if m else "u01"

    g_obj = next((g for g in manifest["grades"] if g["grade"] == grade), None)
    if not g_obj:
        g_obj = {"grade": grade, "band": get_band(grade), "title": GRADE_TITLES.get(grade, f"{grade}. Sınıf"), "subjects": []}
        manifest["grades"].append(g_obj)
        manifest["grades"].sort(key=lambda x: x["grade"])

    s_obj = next((s for s in g_obj["subjects"] if s["subjectId"] == subject_id), None)
    if not s_obj:
        s_obj = {"subjectId": subject_id, "title": subject_id.capitalize(), "icon": "📘", "units": []}
        g_obj["subjects"].append(s_obj)

    u_obj = next((u for u in s_obj["units"] if u["unitId"] == unit_id), None)
    if not u_obj:
        u_obj = {"unitId": unit_id, "title": f"Ünite {unit_id[1:]}", "topics": []}
        s_obj["units"].append(u_obj)

    files = {
        "lesson": f"{rel_base}/lesson.json",
        "practice": f"{rel_base}/practice.json",
        "quiz": f"{rel_base}/quiz.json",
    }
    if has_senaryo:
        files["senaryoPrep"] = f"{rel_base}/senaryo-prep.json"
        files["senaryoExam"] = f"{rel_base}/senaryo-exam.json"
    if has_source_map:
        files["sourceMap"] = f"{rel_base}/source-map.json"

    topic_entry = {
        "topicKey": topic_key,
        "title": lesson["title"],
        "contentVersion": lesson.get("contentVersion", "1.0.0"),
        "outcomeCodes": lesson.get("outcomeCodes", []),
        "hasSenaryo": has_senaryo,
        "files": files,
    }

    u_obj["topics"] = [t for t in u_obj["topics"] if t["topicKey"] != topic_key]
    u_obj["topics"].append(topic_entry)
    manifest["updatedAt"] = datetime.datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")
    manifest_p.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description="JJJ v2.1 Topic Ingest Pipeline")
    parser.add_argument("incoming_dir", type=Path, help="Path to incoming/{topicKey}")
    parser.add_argument("--dry-run", action="store_true", help="Validate without modifying site/data/")
    parser.add_argument("--repo-root", type=Path, default=Path("."), help="Repository root")
    args = parser.parse_args()

    src_dir = args.incoming_dir.resolve()
    if not src_dir.exists():
        sys.exit(f"ERROR: Directory not found: {src_dir}")

    # Step 1: Convert & compress images
    convert_images_to_webp(src_dir, args.dry_run)

    # Step 2: Run strict verify_platform.py gate
    verifier = args.repo_root / "scripts" / "verify_platform.py"
    res = subprocess.run([sys.executable, str(verifier), "--topic-dir", str(src_dir)])
    if res.returncode != 0:
        sys.exit("ABORTED: verify_platform.py rejected this topic.")

    lesson = json.loads((src_dir / "lesson.json").read_text(encoding="utf-8"))
    topic_key = lesson["topicKey"]
    grade_str = f"g{int(lesson['grade']):02d}"
    subject_id = lesson["subjectId"]
    m = re.search(r"-(u\d+)-(k\d+)$", topic_key)
    unit_id, konu_id = (m.group(1), m.group(2)) if m else ("u01", "k01")
    rel_base = f"{grade_str}/{subject_id}/{unit_id}/{konu_id}"
    dest_dir = args.repo_root / "site" / "data" / rel_base

    if args.dry_run:
        print(f"[DRY-RUN PASSED] Topic '{topic_key}' is valid and ready to ingest into {dest_dir}")
        return

    if dest_dir.exists():
        shutil.rmtree(dest_dir)
    shutil.copytree(src_dir, dest_dir)

    has_senaryo = (dest_dir / "senaryo-prep.json").exists() and (dest_dir / "senaryo-exam.json").exists()
    has_source_map = (dest_dir / "source-map.json").exists()
    update_manifest(args.repo_root, lesson, rel_base, has_senaryo, has_source_map)

    changelog = args.repo_root / "CHANGELOG.md"
    if changelog.exists():
        today = datetime.date.today().isoformat()
        with changelog.open("a", encoding="utf-8") as fh:
            fh.write(f"\n- [{today}] Ingested topic `{topic_key}` ({lesson['title']})\n")

    print(f"SUCCESS: Ingested '{topic_key}' into {dest_dir} and updated manifest.json.")


if __name__ == "__main__":
    main()
