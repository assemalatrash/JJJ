# JJJ v2.1 — External Agent Integration & Testing Guide (Antigravity)

**Owner & Copyright:** `© 2026 Assem Alatrash. Tüm hakları saklıdır.`

## Scope & Strict Boundaries

External automation agents (such as **Antigravity**) are responsible **exclusively** for integrating newly generated topic content and running automated verification/smoke tests.

### Forbidden Files (DO NOT MODIFY during content integration)
- `backend/Code.gs`
- `site/js/**` (core engines, router, store, portals, live classroom)
- `site/css/**`
- `schemas/*.schema.json`
- `scripts/verify_platform.py` and `scripts/ingest_topic.py`

## Mandatory 4-Step Content Integration Protocol

1. **Stage incoming files** under `incoming/{topicKey}/` (e.g., `incoming/g09-fizik-u01-k02/`):
   - `lesson.json`, `practice.json`, `quiz.json`, `source-map.json`
   - Optional (when `hasSenaryo: true`): `senaryo-prep.json`, `senaryo-exam.json`
   - `games/*.json` (2–3 games)
   - Raw NotebookLM slide images (`s01.png` / `s01.jpg` / `s01.webp`, etc.)
2. **Dry-run validation (mandatory first):**
   ```bash
   python3 scripts/ingest_topic.py incoming/{topicKey} --dry-run
   ```
   If any check fails (schemaVersion, depth thresholds, banned abbreviations, raw `^`, answer leakage, missing images, duplicate options), **stop and report the exact errors**. Never weaken `verify_platform.py`.
3. **Execute live ingest:**
   ```bash
   python3 scripts/ingest_topic.py incoming/{topicKey}
   ```
   This converts images to `< 150 KB` WebP, re-runs `verify_platform.py`, copies files to `site/data/...`, and safely updates `site/data/manifest.json` and `CHANGELOG.md`.
4. **Browser Smoke Test Checklist (Desktop + Mobile Viewport):**
   - Zero browser console errors and zero `404` asset requests.
   - KaTeX renders all formulas cleanly (no raw `$` or `^`).
   - All `WebP` images and light-theme `SVG` diagrams load and open in Lightbox.
   - Immersive full-screen mode opens and exits cleanly.
   - Cheat sheet (`Özet Bilgi Kartı`) opens in all 5 sections.
