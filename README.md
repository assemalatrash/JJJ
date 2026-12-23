# JJJ Interactive Self-Learning Platform — v5.0 (Clean Rebuild: Grade 9 Math + Physics)

**Copyright:** © 2026 Assem Alatrassh. All rights reserved.

## What Is New in v5.0
1. **Universal Visual & Diagram Engine**:
   - `site/js/diagrams.js`: Parametric scientific SVG generator (2D Cartesian vectors, force balance, motion paths, 4 fundamental forces scale, KISA MUZ SI pyramid).
   - `site/js/annotated-diagram.js`: Universal interactive **Annotated Diagram** engine for **all subjects** (Biology, Physics, Math, Geography, History, Literature, Religion) with Explore, Show/Hide Labels, and Interactive Label Quiz modes.
   - `site/js/mini-sandbox.js`: Cross-subject Mini Free Sandbox placed between rules and exercises.
2. **6 Interactive Game Templates (`site/games/`)**:
   - `knowledge-maze.html` (Phaser 3.80 + offline Canvas 2D fallback, JSON-driven)
   - `escape-lock.html` (3-Vault Escape Room, JSON-driven)
   - `memory-match.html` (3D Flip Cards, JSON-driven)
   - `diagram-puzzle.html` (Interactive Concept/Diagram Puzzle, JSON-driven)
   - `phaser-radical-runner.html` & `phaser-vector-pilot.html` (Phaser 3.80 + offline Canvas 2D fallback)
   - All 6 games emit `JJJ_GAME_TELEMETRY` (`gameType`, `score`, `durationSec`, `mistakes`, `missionsDone`).
3. **Local Creator Studio (`tools/` — do NOT upload to students)**:
   - `tools/index.html`: Studio dashboard
   - `tools/label-editor.html`: Point-and-click `annotatedDiagram` JSON generator for any image/SVG
   - `tools/game-tester.html`: Live JSON editor & tester for all 4 reusable game templates
4. **Updated Backend (`backend/Code.gs`) — ACTION REQUIRED**:
   - Added `OyunAnalitigi` sheet tab + `POST logGameEvent` + `GET getGameAnalytics` endpoints (100% backward-compatible with v4.3).
   - **To update:** Paste `backend/Code.gs` into your Google Apps Script project and click **Deploy → Manage deployments → Edit → New version → Deploy**.

## Publishing
- Upload only the contents of `site/` to GitHub Pages (or Netlify / Cloudflare Pages).
- Keep `tools/` locally on your computer for authoring future units.
- Run `python3 scripts/verify_platform.py` to validate all 10 automated quality checks.
