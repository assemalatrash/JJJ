/**
 * JJJ Platform v3.0 — 60 FPS Canvas 2D Physics, Particle FX & Universal Arcade Engine
 * Zero external dependencies • 100% Offline-First • Touch & Desktop Ready
 * Games: "arcade-catcher" | "arcade-shooter" | "arcade-runner"
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function (global) {
  "use strict";

  const prefersReduced = () => {
    try { return global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches; }
    catch (_) { return false; }
  };

  // =========================================================================
  // 1. GLOBAL 60 FPS CANVAS PARTICLE & FLOATING POPUP ENGINE
  // =========================================================================
  let fxCanvas = null, fxCtx = null, fxRaf = 0;
  const particles = [];
  const popups = [];

  function ensureFxCanvas() {
    if (fxCanvas && document.body.contains(fxCanvas)) return fxCanvas;
    fxCanvas = document.createElement("canvas");
    fxCanvas.id = "jjjFxCanvas";
    fxCanvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9998;";
    document.body.appendChild(fxCanvas);
    fxCtx = fxCanvas.getContext("2d");
    const resize = () => {
      const dpr = Math.min(2, global.devicePixelRatio || 1);
      fxCanvas.width = Math.floor(global.innerWidth * dpr);
      fxCanvas.height = Math.floor(global.innerHeight * dpr);
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    global.addEventListener("resize", resize, { passive: true });
    return fxCanvas;
  }

  function stepFx() {
    if (!fxCtx) { fxRaf = 0; return; }
    fxCtx.clearRect(0, 0, global.innerWidth, global.innerHeight);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vy += p.g;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vrot;
      p.life -= p.decay;
      if (p.life <= 0) { particles.splice(i, 1); continue; }

      fxCtx.save();
      fxCtx.globalAlpha = Math.max(0, Math.min(1, p.life));
      fxCtx.translate(p.x, p.y);
      fxCtx.rotate(p.rot);
      fxCtx.fillStyle = p.color;
      if (p.shape === "star") {
        fxCtx.beginPath();
        for (let s = 0; s < 5; s++) {
          const a = (s * 4 * Math.PI) / 5 - Math.PI / 2;
          const r = p.size;
          if (s === 0) fxCtx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else fxCtx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        fxCtx.closePath();
        fxCtx.fill();
      } else if (p.shape === "ring") {
        p.size += 3.2;
        fxCtx.strokeStyle = p.color;
        fxCtx.lineWidth = 3 * p.life;
        fxCtx.beginPath();
        fxCtx.arc(0, 0, p.size, 0, Math.PI * 2);
        fxCtx.stroke();
      } else {
        fxCtx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
      }
      fxCtx.restore();
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const t = popups[i];
      t.y += t.vy;
      t.vy *= 0.94;
      t.life -= 0.022;
      if (t.life <= 0) { popups.splice(i, 1); continue; }
      fxCtx.save();
      fxCtx.globalAlpha = Math.max(0, Math.min(1, t.life));
      fxCtx.font = "900 18px system-ui, -apple-system, sans-serif";
      fxCtx.textAlign = "center";
      fxCtx.lineWidth = 4;
      fxCtx.strokeStyle = "rgba(15,23,42,0.75)";
      fxCtx.strokeText(t.text, t.x, t.y);
      fxCtx.fillStyle = t.color;
      fxCtx.fillText(t.text, t.x, t.y);
      fxCtx.restore();
    }

    if (particles.length || popups.length) {
      fxRaf = requestAnimationFrame(stepFx);
    } else {
      fxRaf = 0;
    }
  }

  function burst(x, y, opts) {
    if (prefersReduced()) return;
    ensureFxCanvas();
    const o = opts || {};
    const count = o.count || 28;
    const colors = o.colors || ["#2563eb", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#38bdf8"];
    particles.push({ x, y, vx: 0, vy: 0, g: 0, drag: 1, rot: 0, vrot: 0, size: 8, life: 0.9, decay: 0.045, color: colors[0], shape: "ring" });
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 2.6 + Math.random() * 6.4;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.2,
        g: 0.16,
        drag: 0.975,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.28,
        size: 5 + Math.random() * 5,
        life: 1,
        decay: 0.016 + Math.random() * 0.012,
        color: colors[i % colors.length],
        shape: i % 3 === 0 ? "star" : "rect"
      });
    }
    if (o.label) {
      popups.push({ x, y: y - 10, vy: -2.4, life: 1.15, text: o.label, color: o.labelColor || "#fde047" });
    }
    if (!fxRaf) fxRaf = requestAnimationFrame(stepFx);
  }

  // =========================================================================
  // 2. UNIVERSAL 60 FPS CANVAS 2D EDUCATIONAL ARCADE GAMES
  //    Modes: "arcade-catcher" | "arcade-shooter" | "arcade-runner"
  // =========================================================================
  function shuffle(arr) {
    const a = (arr || []).slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function wrapCanvasText(ctx, text, x, y, maxW, lineH) {
    const words = String(text || "").split(/\s+/);
    const lines = [];
    let cur = "";
    for (const w of words) {
      const test = cur ? cur + " " + w : w;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    const startY = y - ((lines.length - 1) * lineH) / 2;
    lines.slice(0, 3).forEach((ln, idx) => ctx.fillText(ln, x, startY + idx * lineH));
  }

  function mountArcade(container, config) {
    if (!container) return;
    const questions = Array.isArray(config.questions) && config.questions.length
      ? config.questions
      : [{ prompt: config.prompt || "Doğru seçeneği yakala!", answer: config.answer || "", distractors: config.distractors || [] }];

    let mode = config.mode || "arcade-shooter";
    let qIdx = 0, score = 0, combo = 0, lives = 3, finished = false, rafId = 0;

    container.innerHTML = "";
    const shell = document.createElement("div");
    shell.className = "jjj-arcade-shell";
    shell.style.cssText = "background:linear-gradient(180deg,#0f172a,#1e293b);border-radius:18px;padding:12px;color:#fff;box-shadow:0 12px 30px rgba(15,23,42,.22);";

    const topBar = document.createElement("div");
    topBar.style.cssText = "display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;font-size:.86rem;font-weight:800;";
    const hudLeft = document.createElement("div");
    const modeSwitch = document.createElement("div");
    modeSwitch.style.cssText = "display:flex;gap:5px;flex-wrap:wrap;";
    const modes = [
      { id: "arcade-shooter", label: "🫧 Balon Fiziği" },
      { id: "arcade-catcher", label: "⭐ Yakalayıcı" },
      { id: "arcade-runner",  label: "🏃 Şerit Koşusu" }
    ];
    topBar.appendChild(hudLeft);
    topBar.appendChild(modeSwitch);

    const promptBox = document.createElement("div");
    promptBox.style.cssText = "background:rgba(255,255,255,0.1);border:1px solid rgba(148,163,184,0.35);border-radius:12px;padding:9px 12px;margin-bottom:10px;font-size:.98rem;font-weight:700;line-height:1.5;color:#f8fafc;";

    const canvas = document.createElement("canvas");
    const W = 680, H = 320;
    canvas.width = W;
    canvas.height = H;
    canvas.style.cssText = "width:100%;height:auto;display:block;border-radius:14px;background:radial-gradient(circle at 50% 20%,#1e3a8a,#0f172a);cursor:pointer;touch-action:none;";
    const ctx = canvas.getContext("2d");

    shell.appendChild(topBar);
    shell.appendChild(promptBox);
    shell.appendChild(canvas);
    container.appendChild(shell);

    let items = [];
    let playerX = W / 2, targetX = W / 2;
    let lane = 1, playerY = H / 2;
    let shake = 0;

    function updateHud() {
      hudLeft.textContent = `❤️ ${"●".repeat(Math.max(0, lives))}  •  ⭐ ${score} Puan  •  🔥 ${combo}x  •  Soru ${Math.min(qIdx + 1, questions.length)}/${questions.length}`;
      const q = questions[qIdx];
      promptBox.textContent = finished ? "🎉 Görev Tamamlandı! Harika bir performans!" : (q ? q.prompt : "");
      modeSwitch.innerHTML = "";
      modes.forEach((m) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = m.label;
        b.style.cssText = `padding:4px 9px;border-radius:999px;border:1px solid rgba(255,255,255,.3);font-size:.76rem;font-weight:800;cursor:pointer;background:${mode === m.id ? "#3b82f6" : "rgba(255,255,255,.08)"};color:#fff;`;
        b.onclick = () => { mode = m.id; spawnWave(); updateHud(); };
        modeSwitch.appendChild(b);
      });
    }

    function spawnWave() {
      if (qIdx >= questions.length) {
        finished = true;
        updateHud();
        const r = canvas.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, { count: 48, label: "🏆 GÖREV TAMAM!" });
        if (typeof config.onComplete === "function") config.onComplete({ score, lives });
        return;
      }
      const q = questions[qIdx];
      const opts = shuffle([q.answer, ...(q.distractors || []).slice(0, 3)]).filter(Boolean);
      const colors = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24"];
      items = [];

      if (mode === "arcade-shooter") {
        opts.forEach((txt, i) => {
          const rad = 46;
          items.push({
            txt, ok: txt === q.answer,
            x: 90 + (i * (W - 180)) / Math.max(1, opts.length - 1),
            y: 90 + (i % 2) * 110,
            vx: (Math.random() < 0.5 ? -1 : 1) * (1.2 + Math.random() * 1.1),
            vy: (Math.random() < 0.5 ? -1 : 1) * (1.0 + Math.random() * 1.0),
            r: rad,
            color: colors[i % colors.length]
          });
        });
      } else if (mode === "arcade-catcher") {
        opts.forEach((txt, i) => {
          items.push({
            txt, ok: txt === q.answer,
            x: 95 + (i * (W - 190)) / Math.max(1, opts.length - 1),
            y: -40 - i * 85,
            vy: 1.45 + Math.random() * 0.5,
            r: 42,
            color: colors[i % colors.length]
          });
        });
      } else {
        // arcade-runner: 3 lanes
        const laneOpts = opts.slice(0, 3);
        if (!laneOpts.includes(q.answer)) laneOpts[0] = q.answer;
        const sh = shuffle(laneOpts);
        sh.forEach((txt, li) => {
          items.push({
            txt, ok: txt === q.answer,
            lane: li,
            x: W + 90,
            y: 62 + li * 98,
            vx: -2.4,
            w: 150, h: 66,
            color: colors[li % colors.length]
          });
        });
      }
      updateHud();
    }

    function onHit(item, clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      const bx = clientX ?? (r.left + (item.x / W) * r.width);
      const by = clientY ?? (r.top + (item.y / H) * r.height);
      if (item.ok) {
        combo++;
        score += 10 + combo * 5;
        burst(bx, by, { count: 32, label: combo >= 2 ? `🔥 ${combo}x KOMBO!` : "✨ +15 PUAN!" });
        if (global.JJJFx && global.JJJFx.avatar) global.JJJFx.avatar.react(combo >= 2 ? "ecstatic" : "happy");
        qIdx++;
        spawnWave();
      } else {
        combo = 0;
        lives = Math.max(1, lives - 1);
        shake = 10;
        burst(bx, by, { count: 14, colors: ["#ef4444", "#f97316"], label: "Tekrar Dene!", labelColor: "#fca5a5" });
        if (global.JJJFx && global.JJJFx.avatar) global.JJJFx.avatar.react("angry");
        updateHud();
      }
    }

    function pointerPos(ev) {
      const r = canvas.getBoundingClientRect();
      return {
        x: ((ev.clientX - r.left) / r.width) * W,
        y: ((ev.clientY - r.top) / r.height) * H,
        cx: ev.clientX,
        cy: ev.clientY
      };
    }

    canvas.addEventListener("pointermove", (ev) => {
      if (finished) return;
      const p = pointerPos(ev);
      if (mode === "arcade-catcher") targetX = Math.max(44, Math.min(W - 44, p.x));
    });

    canvas.addEventListener("pointerdown", (ev) => {
      if (finished) { qIdx = 0; score = 0; combo = 0; lives = 3; finished = false; spawnWave(); return; }
      const p = pointerPos(ev);
      if (mode === "arcade-shooter") {
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (Math.hypot(p.x - it.x, p.y - it.y) <= it.r + 6) {
            onHit(it, p.cx, p.cy);
            break;
          }
        }
      } else if (mode === "arcade-catcher") {
        targetX = Math.max(44, Math.min(W - 44, p.x));
      } else if (mode === "arcade-runner") {
        lane = p.y < H / 3 ? 0 : (p.y < (2 * H) / 3 ? 1 : 2);
      }
    });

    function drawLoop() {
      if (!document.body.contains(canvas)) { cancelAnimationFrame(rafId); return; }
      ctx.save();
      if (shake > 0) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        shake *= 0.85;
        if (shake < 0.4) shake = 0;
      }
      ctx.clearRect(0, 0, W, H);

      // Subtle animated starfield background
      const t = performance.now() * 0.001;
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      for (let s = 0; s < 18; s++) {
        const sx = ((s * 97 + t * 18) % W);
        const sy = (s * 53) % H;
        ctx.beginPath();
        ctx.arc(sx, sy, (s % 2) + 1, 0, Math.PI * 2);
        ctx.fill();
      }

      if (finished) {
        ctx.fillStyle = "#f8fafc";
        ctx.font = "900 24px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`🏆 Tebrikler! Skor: ${score} Puan`, W / 2, H / 2 - 12);
        ctx.font = "700 14px system-ui, sans-serif";
        ctx.fillStyle = "#93c5fd";
        ctx.fillText("Tekrar oynamak için sahneye dokun", W / 2, H / 2 + 22);
        ctx.restore();
        rafId = requestAnimationFrame(drawLoop);
        return;
      }

      if (mode === "arcade-shooter") {
        // Elastic wall & bubble-bubble physics
        for (let i = 0; i < items.length; i++) {
          const a = items[i];
          a.x += a.vx; a.y += a.vy;
          if (a.x - a.r < 10) { a.x = a.r + 10; a.vx = Math.abs(a.vx); }
          if (a.x + a.r > W - 10) { a.x = W - a.r - 10; a.vx = -Math.abs(a.vx); }
          if (a.y - a.r < 10) { a.y = a.r + 10; a.vy = Math.abs(a.vy); }
          if (a.y + a.r > H - 10) { a.y = H - a.r - 10; a.vy = -Math.abs(a.vy); }
          for (let j = i + 1; j < items.length; j++) {
            const b = items[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            const d = Math.hypot(dx, dy);
            const minD = a.r + b.r + 4;
            if (d > 0 && d < minD) {
              const nx = dx / d, ny = dy / d;
              const overlap = (minD - d) * 0.5;
              a.x -= nx * overlap; a.y -= ny * overlap;
              b.x += nx * overlap; b.y += ny * overlap;
              const tvx = a.vx, tvy = a.vy;
              a.vx = b.vx; a.vy = b.vy; b.vx = tvx; b.vy = tvy;
            }
          }
          // Draw glossy orb
          const grad = ctx.createRadialGradient(a.x - 14, a.y - 14, 6, a.x, a.y, a.r);
          grad.addColorStop(0, "#ffffff");
          grad.addColorStop(0.25, a.color);
          grad.addColorStop(1, "#0f172a");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.65)";
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.font = "800 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          wrapCanvasText(ctx, a.txt, a.x, a.y, a.r * 1.65, 16);
        }
      } else if (mode === "arcade-catcher") {
        // Spring player paddle
        playerX += (targetX - playerX) * 0.18;
        ctx.fillStyle = "#3b82f6";
        ctx.beginPath();
        ctx.roundRect(playerX - 46, H - 36, 92, 22, 11);
        ctx.fill();
        ctx.strokeStyle = "#93c5fd";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.font = "800 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("⭐ YAKALA", playerX, H - 21);

        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          it.y += it.vy;
          if (it.y - it.r > H) { it.y = -45; }
          // Catch collision
          if (it.y + it.r >= H - 36 && it.y - it.r <= H - 14 && Math.abs(it.x - playerX) <= 56) {
            onHit(it);
            if (!it.ok) it.y = -60;
            break;
          }
          ctx.fillStyle = it.color;
          ctx.beginPath();
          ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = "#0f172a";
          ctx.font = "800 12.5px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          wrapCanvasText(ctx, it.txt, it.x, it.y, it.r * 1.65, 15);
        }
      } else {
        // arcade-runner: 3 horizontal lanes
        for (let l = 1; l < 3; l++) {
          ctx.strokeStyle = "rgba(148,163,184,0.28)";
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(0, l * (H / 3));
          ctx.lineTo(W, l * (H / 3));
          ctx.stroke();
          ctx.setLineDash([]);
        }
        const targetY = 62 + lane * 98;
        playerY += (targetY - playerY) * 0.22;
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(82, playerY, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.font = "900 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🚀", 82, playerY);

        for (let i = 0; i < items.length; i++) {
          const it = items[i];
          it.x += it.vx;
          if (it.x + it.w < 0) it.x = W + 60;
          if (it.x <= 104 && it.x + it.w >= 60 && it.lane === lane) {
            onHit(it);
            if (!it.ok) it.x = W + 120;
            break;
          }
          ctx.fillStyle = it.color;
          ctx.beginPath();
          ctx.roundRect(it.x, it.y - it.h / 2, it.w, it.h, 12);
          ctx.fill();
          ctx.strokeStyle = "#fff";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = "#0f172a";
          ctx.font = "800 12.5px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          wrapCanvasText(ctx, it.txt, it.x + it.w / 2, it.y, it.w - 16, 15);
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(drawLoop);
    }

    spawnWave();
    rafId = requestAnimationFrame(drawLoop);
    return { destroy: () => cancelAnimationFrame(rafId) };
  }

  global.JJJArcade = {
    version: "3.0",
    fx: { burst },
    mount: mountArcade
  };
})(window);
