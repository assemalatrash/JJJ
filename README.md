# JJJ Interactive Platform — v6.0 Clean Architecture (Grades 5–12 Ready)

Complete clean-slate rebuild of the JJJ Platform featuring:
1. **All Old G9/G10 Content Removed:** Clean foundation ready for Grades 5–12 under the **3-Source Gate** (Official Outcomes + Textbook + Official Senaryo Exam).
2. **3 Brand-New Master Prompts (`prompts/`):**
   - `Prompt-1-Hazirlik-ve-Ders-LESSON.txt`
   - `Prompt-2-Alistirma-ve-Senaryo-Hazirlik-PRACTICE.txt`
   - `Prompt-3-Senaryo-Yazili-100Puan-EXAM.txt`
3. **100% Auto-Graded Senaryo Written Exam Engine (`site/senaryo.html` + `site/js/senaryo-engine.js`):**
   - 2-column split layout (Problem + SVG Left, Interactive Solution Right), 0% MCQ, exact 100-point live `PUANLAMA TABLOSU`.
   - 6 fully auto-graded interactive components: `stepProof3` (3-line proof with drag/tap tiles, `±` sign, unit), `tableReverse`, `stepGraph` (step-function + linear touch SVG plotter), `dataPredict`, `sentenceProof` (tile-based reasoning), and `symbolCompare`.
4. **Browser-Verified Labs:**
   - Custom native HTML5/SVG lab (`site/labs/work-power-lab.html`) with 3 live auto-verified missions.
   - External labs (PhET Energy Forms & Changes TR, PhET Energy Skate Park Basics TR, Desmos Scientific TR) with interactive Mission Checkpoints rendered by `engine-core.js`.
5. **First Clean Subject Built from Scratch — Grade 10 Physics Unit 2 (`Enerji`):**
   - 4 sub-units (`G10-FIZ-U2A`–`U2D`) with LESSON, PRACTICE, 8 zero-spoiler games, and **4 Unit-Level 100-Point Senaryo Exams**.
   - **Home Page Dedicated «Ortak Yazılı Simülasyonları» Section:** `G10-FIZ-D1Y2-SENARYO.json` (7 questions, 14 parts, exact 100 pts modeled on `1. Dönem 2. Yazılı`).

## Backend Status
- **`backend/Code.gs`:** **Unchanged since v5.0.** Compatible with `submitQuiz` from `senaryo-engine.js` (no Apps Script re-deploy required).

© 2026 Assem Alatrassh. Tüm hakları saklıdır.
