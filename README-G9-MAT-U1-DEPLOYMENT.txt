================================================================================
JJJ PLATFORM v4.0 — UNIT PACKAGE DEPLOYMENT & JSON MERGE GUIDE (ENGLISH)
Unit: G9-MAT-U1 (Grade 9 Mathematics — Theme 1.1: Exponents & Radicals)
Curriculum Outcome: MAT.9.1.1 | Language: Turkish (lang: "tr")
© 2026 Assem Alatrassh. Tüm hakları saklıdır.
================================================================================

1. PACKAGE CONTENTS
--------------------------------------------------------------------------------
G9-MAT-U1-Package.zip
├── data/
│   ├── G9-MAT-U1-LESSON.json              (18 interactive slides: Stage A + Stage B)
│   ├── G9-MAT-U1-PRACTICE.json            (16 varied exercises + 3 sandboxGames + Performans Görevi)
│   ├── G9-MAT-U1-QUIZ.json                (10 questions, EXACT total = 100 pts, maxAttempts: 4)
│   ├── G9-MAT-U1-BLUEPRINT.json           (Exercise-by-exercise architectural blueprint)
│   └── unit-manifest-G9-MAT-U1.json       (Conflict-free unit sub-manifest for merging)
├── assets/
│   └── img/
│       ├── g9_mat_u1_l01_scale.webp           (1280x720, text-free Isometric 2.5D)
│       ├── g9_mat_u1_l04_cube_root.webp       (1280x720, text-free Isometric 2.5D)
│       ├── g9_mat_u1_l08_scientific.webp      (1280x720, text-free Isometric 2.5D)
│       ├── g9_mat_u1_l13_radicals_ops.webp    (1280x720, text-free Isometric 2.5D)
│       ├── g9_mat_u1_l17_solar_farm.webp      (1280x720, text-free Isometric 2.5D — reused in Quiz Q10)
│       ├── g9_mat_u1_p07_datacenter.webp      (1280x720, text-free Isometric 2.5D)
│       ├── g9_mat_u1_p11_bridge_beams.webp    (1280x720, text-free Isometric 2.5D)
│       ├── g9_mat_u1_p13_agri_drone.webp      (1280x720, text-free Isometric 2.5D)
│       └── g9_mat_u1_p16_green_campus.webp    (1280x720, text-free Isometric 2.5D)
└── README-DEPLOYMENT.txt                  (This guide)

2. WHERE TO COPY FILES INSIDE YOUR JJJ WEBSITE
--------------------------------------------------------------------------------
Copy the folders from this ZIP directly into your JJJ platform `site/` folder:
  - Copy `data/*.json`       -->  `<JJJ-Platform-v4>/site/data/`
  - Copy `assets/img/*.webp` -->  `<JJJ-Platform-v4>/site/assets/img/`

IMPORTANT:
  - Do NOT overwrite `<JJJ-Platform-v4>/site/data/manifest.json` manually with
    `unit-manifest-G9-MAT-U1.json`. Keep both files inside `site/data/` so the
    merge script can safely combine multiple units without conflicts.
  - Keep the exact lowercase `.webp` filenames; JSON paths reference
    `assets/img/<filename>.webp` relative to `site/`.

3. HOW TO MERGE INTO `site/data/manifest.json` (RECOMMENDED: AUTOMATIC)
--------------------------------------------------------------------------------
From the root folder of your JJJ Platform v4.0 project, run:

    python3 scripts/merge_unit_manifest.py

This script reads every `site/data/unit-manifest-*.json` file, inserts or
updates entries by `unitKey` (without deleting other existing units), sorts
units by `(grade, subjectId, unitOrder, unitKey)`, and recalculates:
  - `files`
  - `totalGrades`, `totalSubjects`, `totalUnits`, `totalModuleFiles`

4. MANUAL MERGE / ADDING JSON ELEMENTS (IF EDITING BY HAND)
--------------------------------------------------------------------------------
If you prefer to merge manually into `site/data/manifest.json`:
  A) Open `data/unit-manifest-G9-MAT-U1.json` and copy the entire JSON object
     into the `"units": [ ... ]` array of `site/data/manifest.json`.
  B) Add these three relative paths to the `"files": [ ... ]` array:
       "data/G9-MAT-U1-LESSON.json",
       "data/G9-MAT-U1-PRACTICE.json",
       "data/G9-MAT-U1-QUIZ.json"
  C) Update the count fields (`totalGrades`, `totalSubjects`, `totalUnits`,
     `totalModuleFiles`) to match the updated arrays.

Notes when adding or editing slides/questions inside unit JSON files:
  - Math notation: Use offline KaTeX LaTeX (`$2^5$`, `$\frac{3}{4}$`,
    `$\sqrt{x}$`, `$\sqrt[3]{27}$`). Escape backslashes (`\\`) in raw JSON.
  - Vertical Arithmetic Board: Do NOT set `"showVerticalBoard": true` on
    Grade 9 algebraic/exponential questions. It is reserved for elementary
    vertical arithmetic only.
  - Labeled Scientific Diagrams: Keep `.webp` illustrations 100% text-free.
    Use inline `svgHtml` (with generous `viewBox` padding) or interactive
    `sandboxGame` hotspots whenever text labels, arrows, or measurements are
    needed.
  - Embedded External Labs (`externalLab`): Always include a `missions[]`
    array (2-3 verifiable tasks using `numeric`, `mcq`, or `confirm`).
  - Interactive Games (`sandboxGame`): Must emit `JJJ_MISSION_STEP`,
    `JJJ_MISSION_COMPLETE`, and `JJJ_RESIZE` via `window.parent.postMessage`.
  - Quiz Integrity: Keep total `points` across `questions[]` equal to EXACTLY
    `100` and `meta.maxAttempts` equal to `4`.
  - Optional blueprint file: `G9-MAT-U1-BLUEPRINT.json` is included for
    editorial reference only; you may leave it in `site/data/` or remove it
    before deploying to GitHub Pages.

5. VERIFY BEFORE PUBLISHING TO GITHUB PAGES
--------------------------------------------------------------------------------
Run the automated 6-point platform verification suite from the project root:

    python3 scripts/verify_platform.py

Expected result: `0 error(s), 0 warning(s)` and `ALL 6 AUTOMATED CHECKS PASSED 100%!`.
Then commit and push `site/` to your GitHub repository / GitHub Pages branch.
