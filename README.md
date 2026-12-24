# JJJ Interactive Platform — v5.7.0 Senaryo PRO (Grade 9 & Grade 10 Combined)

Unified package containing:
- **Grade 9 (6 units):** `G9-MAT-U1`, `G9-FIZ-U2A`–`U2E` (unchanged, full v5.5.2 visual coverage & games).
- **Grade 10 Physics Unit 2: Enerji (4 sub-units):** `G10-FIZ-U2A`–`U2D`, aligned to official outcome codes (`FİZ.10.2.1`–`FİZ.10.2.5`) with **+4 worked Senaryo LESSON slides** and **+4 Senaryo PRACTICE slides** (56/56 = 100% visual coverage).
- **NEW Interactive Senaryo Written Exam Mode (`site/senaryo.html` + `site/js/senaryo-engine.js`):**
  - `site/data/G10-FIZ-U2-SENARYO-1.json`: **6 illustrated real-life scenarios**, **16 chained sub-parts**, **6 bespoke SVGs**, **0% MCQ**, exact **100-point `PUANLAMA TABLOSU`**.
  - **Automatic grading across all 4 interactive types:** `numeric` (tolerance + unit), `tableFill` (cell-by-cell partial credit), `graphPlot` (touch/click SVG coordinate plotter with live area shading), and `keywordReasoning` (quick chips + auto concept-group rubric giving `TAM / KISMİ / SIFIR PUAN`).

## Backend Status
- **`backend/Code.gs`:** **Unchanged since v5.0.** `senaryo-engine.js` posts `submitQuiz` directly to the existing `API_URL` (score/100 + per-part JSON summary). No Apps Script re-deploy is required.

© 2026 Assem Alatrassh. Tüm hakları saklıdır.
