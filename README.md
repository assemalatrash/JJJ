# JJJ Interactive Self-Learning Platform — v4.4 (Grade 9 Math + Physics)

**Copyright:** © 2026 Assem Alatrassh. All rights reserved.

## What Is Included in v4.4
1. **Upgraded Engine (`v4.4.0-JJJ-TR`)**:
   - Cross-subject **Mini Free Sandbox (`site/js/mini-sandbox.js`)** rendered between every rule/concept and its exercise across both Mathematics and Physics.
   - Strict mathematical notation hygiene: zero visible `^` outside Desmos code lines, pure stacked vertical fractions, SVG textbook radicals with horizontal overbars, and clean exponent cards without parenthetical hints.
   - Cache-busting `?v=4.4.0` on CSS/JS assets so updated interactive labs load immediately without stale browser cache.
   - Full v4.3 suite: Lightweight State Machine, Keyboard Accessibility (`1–4`, `Enter`, `H`, `M`), floating Mute FAB, 1-line explanations, Lottie mascots (with offline SVG fallback), and local + Google Sheets (`backend/Code.gs`) / optional PostHog learning telemetry.
2. **Grade 9 Mathematics (`G9-MAT-U1`)**:
   - `1.1 Gerçek Sayıların Üslü ve Köklü Gösterimleri` (`MAT.9.1.1`) — rebuilt with Mini Free Sandboxes, cleaned `Üs Dengesi Atölyesi` (responsive, no clipping, no `(=4)`), pure vertical fraction `Eşlenik Laboratuvarı`, interactive draggable-point SVG graph (`L11`), and Phaser 3 `phaser-radical-runner.html`.
3. **Grade 9 Physics (`G9-FIZ-U2A` – `G9-FIZ-U2E`) — `2. Ünite: Kuvvet ve Hareket` (`FİZ.9.2.1`–`FİZ.9.2.7`)**:
   - `G9-FIZ-U2A`: 2.1 Temel ve Türetilmiş Nicelikler (`FİZ.9.2.1`)
   - `G9-FIZ-U2B`: 2.2 Skaler ve Vektörel Nicelikler (`FİZ.9.2.2`)
   - `G9-FIZ-U2C`: 2.3 Vektörler: Özellikler ve 2B Toplama (`FİZ.9.2.3`, `FİZ.9.2.4`) — includes **Phaser 3.80 `Vektör Pilotu 2D`** (`site/games/phaser-vector-pilot.html`) + PhET Vector Addition Turkish link (strictly Cartesian, zero trigonometry).
   - `G9-FIZ-U2D`: 2.4 Doğadaki Temel Kuvvetler (`FİZ.9.2.5`) — qualitative 4-force comparator (zero formulas).
   - `G9-FIZ-U2E`: 2.5 Hareket ve Hareket Türleri (`FİZ.9.2.6`, `FİZ.9.2.7`) — motion track sandbox & motion types classifier (zero kinematics graphs or acceleration math).

## Quick Deployment (GitHub Pages / Static Hosting)
1. Upload the contents of `site/` to your GitHub Pages repository (or any static host such as Netlify / Cloudflare Pages).
2. *(Optional)* Deploy `backend/Code.gs` as a Google Apps Script Web App to enable cloud progress sync and Google Sheets learning analytics (`OgrenmeAnalitigi` tab).
3. Run `python3 scripts/verify_platform.py` anytime after adding new units to verify all 9 automated quality checks pass with 0 errors.
