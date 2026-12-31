#!/usr/bin/env python3
"""
JJJ Platform v2.2 — Zero-Token Local Importer (scripts/import_temp.py)
© 2026 Assem Alatrassh. Tüm hakları saklıdır.

Runs locally on the owner's PC to offload heavy work from Antigravity:
  1. Reads temp/drop-meta.json (kind: "section" | "senaryo").
  2. Slices NotebookLM Comics PDF(s) (or converts PNG/JPG images) into compressed
     WebP slides: img/s01.webp, img/s02.webp, ... (width <= 1100px, target <= 150 KB).
  3. Copies/moves lesson/practice/quiz/games/source-map or senaryo-prep/senaryo-exam
     JSON files into site/data/{grade}/{subjectId}/{topicKey|examKey}/.
  4. Safely upserts the entry into site/data/manifest.json:
       - kind == "senaryo" (featuredTop: true) -> manifest["featuredExams"]
       - kind == "section"                     -> manifest["sections"]
     Never deletes existing units, sections, or featuredExams.
  5. Archives processed temp/ files into temp_archive/<timestamp>_<key>/ so temp/
     stays clean without risking accidental data loss.

Usage:
  python3 scripts/import_temp.py
  python3 scripts/import_temp.py --keep-temp
  python3 scripts/import_temp.py --dry-run
"""

from __future__ import annotations

import argparse
import datetime
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import List, Tuple

ROOT = Path(__file__).resolve().parent.parent
TEMP_DIR = ROOT / "temp"
ARCHIVE_DIR = ROOT / "temp_archive"
SITE_DIR = ROOT / "site"
DATA_DIR = SITE_DIR / "data"
MANIFEST_PATH = DATA_DIR / "manifest.json"

MAX_WIDTH = 1100
DEFAULT_QUALITY = 82
FALLBACK_QUALITY = 72
TARGET_MAX_BYTES = 150 * 1024  # 150 KB target per slide


def natural_sort_key(text: str):
    return [int(tok) if tok.isdigit() else tok.lower() for tok in re.split(r"(\d+)", text)]


def require_pillow():
    try:
        from PIL import Image  # noqa: F401
        return Image
    except ImportError:
        print(
            "[ERROR] Pillow is required to convert images to WebP.\n"
            "        Install once on your PC: pip install -r scripts/requirements-local.txt",
            file=sys.stderr,
        )
        sys.exit(2)


def save_optimized_webp(pil_img, out_path: Path) -> int:
    """Resize to MAX_WIDTH (preserving aspect ratio) and save as compressed WebP."""
    img = pil_img.convert("RGB")
    if img.width > MAX_WIDTH:
        ratio = MAX_WIDTH / float(img.width)
        new_h = max(1, int(round(img.height * ratio)))
        img = img.resize((MAX_WIDTH, new_h))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(out_path, format="WEBP", quality=DEFAULT_QUALITY, method=6)
    size = out_path.stat().st_size
    if size > TARGET_MAX_BYTES:
        img.save(out_path, format="WEBP", quality=FALLBACK_QUALITY, method=6)
        size = out_path.stat().st_size
    return size


def render_pdf_to_webp(pdf_paths: List[Path], out_img_dir: Path, start_index: int = 1) -> Tuple[int, int]:
    """Render all pages of one or more PDFs in order into s01.webp, s02.webp..."""
    Image = require_pillow()
    count = 0
    total_bytes = 0
    idx = start_index

    # Method 1: pypdfium2 (fast, cross-platform, zero external system binaries)
    try:
        import pypdfium2 as pdfium  # type: ignore

        for pdf_path in pdf_paths:
            doc = pdfium.PdfDocument(str(pdf_path))
            for page_i in range(len(doc)):
                page = doc[page_i]
                bitmap = page.render(scale=2.0)  # ~144 DPI crisp comics
                pil_img = bitmap.to_pil()
                out_file = out_img_dir / f"s{idx:02d}.webp"
                total_bytes += save_optimized_webp(pil_img, out_file)
                idx += 1
                count += 1
            doc.close()
        return count, total_bytes
    except ImportError:
        pass

    # Method 2: pdftoppm fallback (Poppler)
    pdftoppm = shutil.which("pdftoppm")
    if not pdftoppm:
        print(
            "[ERROR] Neither 'pypdfium2' nor 'pdftoppm' is installed to slice PDFs.\n"
            "        Install once on your PC: pip install -r scripts/requirements-local.txt",
            file=sys.stderr,
        )
        sys.exit(2)

    with tempfile.TemporaryDirectory() as tmp:
        tmp_dir = Path(tmp)
        for p_i, pdf_path in enumerate(pdf_paths):
            prefix = tmp_dir / f"pdf{p_i:02d}"
            res = subprocess.run(
                [pdftoppm, "-png", "-r", "150", str(pdf_path), str(prefix)],
                capture_output=True,
                text=True,
            )
            if res.returncode != 0:
                print(f"[ERROR] pdftoppm failed on {pdf_path.name}: {res.stderr.strip()}", file=sys.stderr)
                sys.exit(2)
            pages = sorted(tmp_dir.glob(f"pdf{p_i:02d}-*.png"), key=lambda p: natural_sort_key(p.name))
            for png_path in pages:
                with Image.open(png_path) as pil_img:
                    out_file = out_img_dir / f"s{idx:02d}.webp"
                    total_bytes += save_optimized_webp(pil_img, out_file)
                idx += 1
                count += 1

    return count, total_bytes


def convert_loose_images_to_webp(img_paths: List[Path], out_img_dir: Path, start_index: int = 1) -> Tuple[int, int]:
    """Convert pre-extracted PNG/JPG/WEBP images in natural sort order to s01.webp..."""
    Image = require_pillow()
    count = 0
    total_bytes = 0
    idx = start_index
    for src in img_paths:
        with Image.open(src) as pil_img:
            out_file = out_img_dir / f"s{idx:02d}.webp"
            total_bytes += save_optimized_webp(pil_img, out_file)
        idx += 1
        count += 1
    return count, total_bytes


def load_or_init_manifest() -> dict:
    if MANIFEST_PATH.exists():
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    else:
        manifest = {
            "schemaVersion": "9.5.0",
            "platform": "JJJ",
            "copyright": "© 2026 Assem Alatrassh. Tüm hakları saklıdır.",
            "curriculumYear": "2026",
            "curriculumNote": "TYMM 2026 (1–12. Sınıflar)",
            "totalGrades": 0,
            "totalSubjects": 0,
            "totalUnits": 0,
            "totalSections": 0,
            "totalFeaturedExams": 0,
            "totalModuleFiles": 0,
            "files": [],
            "units": [],
            "sections": [],
            "featuredExams": [],
        }

    manifest.setdefault("units", [])
    manifest.setdefault("sections", [])
    manifest.setdefault("featuredExams", [])
    manifest.setdefault("files", [])
    return manifest


def validate_json_file(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"[ERROR] Invalid JSON in {path.name}: {exc}", file=sys.stderr)
        sys.exit(1)


def copy_drop_files(meta: dict, target_dir: Path, dry_run: bool) -> List[str]:
    """Copy all listed (and any extra JSON) files from temp/ into target_dir."""
    copied_rel: List[str] = []
    declared_files = list(meta.get("files", []))

    # Also auto-include standard JSON files present in temp/ if omitted from meta["files"]
    standard_names = [
        "lesson.json",
        "practice.json",
        "quiz.json",
        "source-map.json",
        "senaryo-prep.json",
        "senaryo-exam.json",
    ]
    for name in standard_names:
        if (TEMP_DIR / name).exists() and name not in declared_files:
            declared_files.append(name)

    games_dir = TEMP_DIR / "games"
    if games_dir.is_dir():
        for gf in sorted(games_dir.glob("*.json"), key=lambda p: natural_sort_key(p.name)):
            rel = f"games/{gf.name}"
            if rel not in declared_files:
                declared_files.append(rel)

    for rel_str in declared_files:
        rel_clean = rel_str.replace("\\", "/").lstrip("/")
        src = TEMP_DIR / rel_clean
        if not src.exists():
            # Allow flat fallback (e.g. game-1.json in temp/ root while listed as games/game-1.json)
            flat_src = TEMP_DIR / Path(rel_clean).name
            if flat_src.exists():
                src = flat_src
            else:
                print(f"[WARN] Listed file not found in temp/: {rel_clean}")
                continue

        if src.suffix.lower() == ".json":
            validate_json_file(src)

        dst = target_dir / rel_clean
        if not dry_run:
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
        copied_rel.append(rel_clean)

    return copied_rel


def upsert_manifest(manifest: dict, meta: dict, rel_base: str, copied_files: List[str], slide_count: int) -> str:
    kind = str(meta.get("kind", "section")).strip().lower()
    grade = str(meta["grade"]).strip()
    subject_id = str(meta["subjectId"]).strip().upper()
    fx_profile = meta.get("fxProfile") or ("kids" if grade.isdigit() and int(grade) <= 4 else "pro")
    title = str(meta.get("title", "")).strip()

    files_set = set(manifest.get("files", []))
    for cf in copied_files:
        files_set.add(f"{rel_base}/{cf}")

    if kind == "senaryo":
        exam_key = str(meta["examKey"]).strip()
        entry = {
            "examKey": exam_key,
            "grade": grade,
            "subjectId": subject_id,
            "title": title,
            "featuredTop": bool(meta.get("featuredTop", True)),
            "fxProfile": fx_profile,
            "basePath": rel_base,
            "prepFile": f"{rel_base}/senaryo-prep.json" if "senaryo-prep.json" in copied_files else "",
            "examFile": f"{rel_base}/senaryo-exam.json" if "senaryo-exam.json" in copied_files else "",
            "slidesCount": slide_count,
            "schemaVersion": str(meta.get("schemaVersion", "2.2")),
            "updatedAt": datetime.datetime.now().strftime("%Y-%m-%d"),
        }
        by_key = {e["examKey"]: e for e in manifest["featuredExams"] if isinstance(e, dict) and "examKey" in e}
        by_key[exam_key] = entry
        manifest["featuredExams"] = sorted(
            by_key.values(),
            key=lambda x: (int(x["grade"]) if str(x.get("grade", "")).isdigit() else 99, str(x.get("subjectId", "")), str(x.get("examKey", ""))),
        )
        key_label = exam_key
    else:
        topic_key = str(meta["topicKey"]).strip()
        games_list = [f"{rel_base}/{f}" for f in copied_files if f.startswith("games/") and f.endswith(".json")]
        entry = {
            "topicKey": topic_key,
            "grade": grade,
            "subjectId": subject_id,
            "title": title,
            "outcomeCodes": meta.get("outcomeCodes", []),
            "fxProfile": fx_profile,
            "basePath": rel_base,
            "lessonFile": f"{rel_base}/lesson.json" if "lesson.json" in copied_files else "",
            "practiceFile": f"{rel_base}/practice.json" if "practice.json" in copied_files else "",
            "quizFile": f"{rel_base}/quiz.json" if "quiz.json" in copied_files else "",
            "sourceMapFile": f"{rel_base}/source-map.json" if "source-map.json" in copied_files else "",
            "gameFiles": games_list,
            "slidesCount": slide_count,
            "coverImage": f"data/{rel_base}/img/s01.webp" if slide_count > 0 else "",
            "schemaVersion": str(meta.get("schemaVersion", "2.2")),
            "updatedAt": datetime.datetime.now().strftime("%Y-%m-%d"),
        }
        by_key = {s["topicKey"]: s for s in manifest["sections"] if isinstance(s, dict) and "topicKey" in s}
        by_key[topic_key] = entry
        manifest["sections"] = sorted(
            by_key.values(),
            key=lambda x: (int(x["grade"]) if str(x.get("grade", "")).isdigit() else 99, str(x.get("subjectId", "")), natural_sort_key(str(x.get("topicKey", "")))),
        )
        key_label = topic_key

    # Recompute global counters across legacy units + new sections + featuredExams
    all_items = list(manifest.get("units", [])) + list(manifest.get("sections", [])) + list(manifest.get("featuredExams", []))
    grades = {str(x.get("grade")) for x in all_items if x.get("grade") is not None}
    subjects = {(str(x.get("grade")), str(x.get("subjectId"))) for x in all_items if x.get("subjectId")}

    manifest["files"] = sorted(files_set)
    manifest["totalGrades"] = len(grades)
    manifest["totalSubjects"] = len(subjects)
    manifest["totalUnits"] = len(manifest.get("units", []))
    manifest["totalSections"] = len(manifest.get("sections", []))
    manifest["totalFeaturedExams"] = len(manifest.get("featuredExams", []))
    manifest["totalModuleFiles"] = len(manifest["files"])
    return key_label


def archive_temp(key_label: str) -> Path:
    stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    dest = ARCHIVE_DIR / f"{stamp}_{key_label}"
    dest.mkdir(parents=True, exist_ok=True)
    for item in list(TEMP_DIR.iterdir()):
        if item.name == ".gitkeep":
            continue
        shutil.move(str(item), str(dest / item.name))
    return dest


def main():
    parser = argparse.ArgumentParser(description="JJJ v2.2 local temp/ importer (zero-token).")
    parser.add_argument("--keep-temp", action="store_true", help="Do not archive/clean temp/ after import.")
    parser.add_argument("--dry-run", action="store_true", help="Validate drop-meta.json without writing files.")
    args = parser.parse_args()

    if not TEMP_DIR.exists():
        TEMP_DIR.mkdir(parents=True, exist_ok=True)
        print("[INFO] Created empty temp/ directory. Drop drop-meta.json + JSONs + NotebookLM PDF(s) inside temp/ first.")
        sys.exit(0)

    meta_path = TEMP_DIR / "drop-meta.json"
    if not meta_path.exists():
        print("[ERROR] temp/drop-meta.json not found. Place the generated drop-meta.json inside temp/.", file=sys.stderr)
        sys.exit(1)

    meta = validate_json_file(meta_path)
    kind = str(meta.get("kind", "section")).strip().lower()
    grade = str(meta.get("grade", "")).strip()
    subject_id = str(meta.get("subjectId", "")).strip().upper()
    key = str(meta.get("examKey" if kind == "senaryo" else "topicKey", "")).strip()

    if not grade or not subject_id or not key:
        print("[ERROR] drop-meta.json must include 'grade', 'subjectId', and 'topicKey' (or 'examKey' for senaryo).", file=sys.stderr)
        sys.exit(1)

    rel_base = f"{grade}/{subject_id}/{key}"
    target_dir = DATA_DIR / rel_base
    out_img_dir = target_dir / "img"

    # 1. Process NotebookLM PDF(s) or loose images into img/s01.webp...
    pdf_names = meta.get("notebookPdfs", [])
    pdf_paths: List[Path] = []
    for name in pdf_names:
        p = TEMP_DIR / name
        if p.exists():
            pdf_paths.append(p)
        else:
            print(f"[WARN] Declared notebookPdf not found in temp/: {name}")

    # Auto-detect PDFs if notebookPdfs omitted
    if not pdf_paths and not pdf_names:
        pdf_paths = sorted(TEMP_DIR.glob("*.pdf"), key=lambda p: natural_sort_key(p.name))

    loose_imgs = sorted(
        [p for p in TEMP_DIR.iterdir() if p.is_file() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}],
        key=lambda p: natural_sort_key(p.name),
    )

    slide_count = 0
    total_img_bytes = 0
    if not args.dry_run:
        if pdf_paths:
            c, b = render_pdf_to_webp(pdf_paths, out_img_dir, start_index=1)
            slide_count += c
            total_img_bytes += b
        elif loose_imgs:
            c, b = convert_loose_images_to_webp(loose_imgs, out_img_dir, start_index=1)
            slide_count += c
            total_img_bytes += b

    expected = meta.get("expectedSlides")
    if isinstance(expected, int) and expected > 0 and not args.dry_run and slide_count != expected:
        print(f"[WARN] Slide count mismatch: extracted {slide_count} WebP images, expectedSlides={expected}.")

    # 2. Copy & validate JSON files
    copied_files = copy_drop_files(meta, target_dir, dry_run=args.dry_run)
    if not copied_files:
        print("[ERROR] No JSON content files were found to import from temp/.", file=sys.stderr)
        sys.exit(1)

    # 3. Safely update manifest.json
    manifest = load_or_init_manifest()
    key_label = upsert_manifest(manifest, meta, rel_base, copied_files, slide_count)
    if not args.dry_run:
        MANIFEST_PATH.parent.mkdir(parents=True, exist_ok=True)
        MANIFEST_PATH.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # 4. Archive temp/
    temp_status = "kept (--keep-temp)"
    if args.dry_run:
        temp_status = "dry-run (no changes)"
    elif not args.keep_temp:
        archived_to = archive_temp(key_label)
        temp_status = f"cleaned (archived -> {archived_to.relative_to(ROOT)})"

    avg_kb = (total_img_bytes / slide_count / 1024.0) if slide_count else 0.0
    print(f"[OK] Imported {kind.upper()} '{meta.get('title', key_label)}' -> site/data/{rel_base}/")
    print(f"[OK] JSON files: {len(copied_files)} ({', '.join(copied_files)})")
    print(f"[OK] WebP slides: {slide_count} (avg {avg_kb:.1f} KB/slide)")
    print(f"[OK] temp/ status: {temp_status}")


if __name__ == "__main__":
    main()
