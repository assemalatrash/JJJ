/**
 * JJJ Platform — Grade 9 Mathematics (Term 1) Custom Interactive Virtual Labs
 * Registers 5 high-school interactive HTML5 Canvas simulations with verifiable missions
 * via AssemLiveSims.registerScene(name, factoryFn).
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function () {
  "use strict";

  function registerAll() {
    if (!window.AssemLiveSims || typeof window.AssemLiveSims.registerScene !== "function") {
      return;
    }

    function createCanvas(container, h) {
      var wrap = document.createElement("div");
      wrap.style.cssText = "position:relative;width:100%;border-radius:14px;overflow:hidden;background:#0f172a;border:1px solid rgba(148,163,184,0.22);";
      var canvas = document.createElement("canvas");
      canvas.width = 760;
      canvas.height = h || 310;
      canvas.style.cssText = "display:block;width:100%;height:auto;";
      wrap.appendChild(canvas);
      container.appendChild(wrap);
      return { wrap: wrap, canvas: canvas, ctx: canvas.getContext("2d") };
    }

    function createControlsBar(container) {
      var bar = document.createElement("div");
      bar.style.cssText = "display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px;padding:12px;border-radius:12px;background:rgba(15,23,42,0.06);border:1px solid rgba(148,163,184,0.25);font-size:13px;";
      container.appendChild(bar);
      return bar;
    }

    function createSlider(parent, label, min, max, step, value, onChange) {
      var box = document.createElement("label");
      box.style.cssText = "display:flex;flex-direction:column;gap:4px;min-width:120px;flex:1;font-weight:600;";
      var top = document.createElement("div");
      top.style.cssText = "display:flex;justify-content:space-between;gap:6px;";
      var lbl = document.createElement("span");
      lbl.textContent = label;
      var valSpan = document.createElement("span");
      valSpan.style.cssText = "color:#d97706;font-family:monospace;";
      valSpan.textContent = String(value);
      top.appendChild(lbl);
      top.appendChild(valSpan);
      var input = document.createElement("input");
      input.type = "range";
      input.min = String(min);
      input.max = String(max);
      input.step = String(step);
      input.value = String(value);
      input.style.cssText = "width:100%;accent-color:#f59e0b;cursor:pointer;";
      input.addEventListener("input", function () {
        var v = parseFloat(input.value);
        valSpan.textContent = String(v);
        onChange(v);
      });
      box.appendChild(top);
      box.appendChild(input);
      parent.appendChild(box);
      return { input: input, valSpan: valSpan };
    }

    function createButton(parent, text, onClick, primary) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = text;
      btn.style.cssText = primary
        ? "padding:8px 14px;border:none;border-radius:10px;background:#f59e0b;color:#0f172a;font-weight:700;cursor:pointer;"
        : "padding:7px 12px;border:1px solid rgba(148,163,184,0.4);border-radius:10px;background:#fff;color:#0f172a;font-weight:600;cursor:pointer;";
      btn.addEventListener("click", onClick);
      parent.appendChild(btn);
      return btn;
    }

    function createStatusBanner(container, missionPrompt) {
      var box = document.createElement("div");
      box.style.cssText = "margin-top:8px;padding:10px 14px;border-radius:10px;background:rgba(245,158,11,0.12);border:1px solid rgba(245,158,11,0.38);font-size:13px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;";
      var text = document.createElement("span");
      text.textContent = missionPrompt ? ("🎯 Görev: " + missionPrompt) : "🧪 Parametreleri değiştirerek modeli incele.";
      var badge = document.createElement("span");
      badge.style.cssText = "font-weight:700;color:#b45309;";
      badge.textContent = "Devam ediyor";
      box.appendChild(text);
      box.appendChild(badge);
      container.appendChild(box);
      return {
        box: box,
        badge: badge,
        markDone: function (msg) {
          box.style.background = "rgba(16,185,129,0.14)";
          box.style.borderColor = "rgba(16,185,129,0.5)";
          badge.style.color = "#047857";
          badge.textContent = "✅ " + (msg || "Görev Tamamlandı!");
        }
      };
    }

    /* =====================================================================
     * 1. G9-MAT-U1: Real Number Interval & Absolute Value Range Lab
     * ===================================================================== */
    window.AssemLiveSims.registerScene("g9_interval_lab", function (container, cfg, api) {
      container.innerHTML = "";
      var mission = (cfg && cfg.mission) || {};
      var targetA = typeof mission.targetCenter === "number" ? mission.targetCenter : 2;
      var targetB = typeof mission.targetRadius === "number" ? mission.targetRadius : 3;
      var targetClosed = mission.targetClosed !== false;
      var done = false;

      var state = { a: 0, b: 2, closed: false };
      var cObj = createCanvas(container, 270);
      var ctx = cObj.ctx;
      var bar = createControlsBar(container);
      var status = createStatusBanner(container, mission.prompt || ("|x - " + targetA + "| ≤ " + targetB + " aralığını oluştur."));

      createSlider(bar, "Merkez (a)", -5, 5, 1, state.a, function (v) { state.a = v; draw(); });
      createSlider(bar, "Yarıçap (b)", 1, 5, 1, state.b, function (v) { state.b = v; draw(); });
      var toggleBtn = createButton(bar, "Uçlar: Açık ( < )", function () {
        state.closed = !state.closed;
        toggleBtn.textContent = state.closed ? "Uçlar: Kapalı ( ≤ )" : "Uçlar: Açık ( < )";
        draw();
      });

      function checkMission() {
        if (done) return;
        if (state.a === targetA && state.b === targetB && state.closed === targetClosed) {
          done = true;
          status.markDone("Harika! Doğru aralığı kurdun.");
          if (api && typeof api.completeMission === "function") api.completeMission();
        }
      }

      function xToPx(x) { return 380 + x * 32; }

      function draw() {
        ctx.clearRect(0, 0, 760, 270);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, 760, 270);

        var left = state.a - state.b;
        var right = state.a + state.b;
        var sym = state.closed ? "≤" : "<";
        var brL = state.closed ? "[" : "(";
        var brR = state.closed ? "]" : ")";

        // Header formulas
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 18px system-ui, sans-serif";
        var aTxt = state.a === 0 ? "|x|" : (state.a > 0 ? "|x - " + state.a + "|" : "|x + " + Math.abs(state.a) + "|");
        ctx.fillText("Mutlak Değer Gösterimi:  " + aTxt + " " + sym + " " + state.b, 26, 38);
        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 16px system-ui, sans-serif";
        ctx.fillText("Aralık:  " + brL + left + ", " + right + brR + "    |    Eşitsizlik:  " + left + " " + sym + " x " + sym + " " + right, 26, 68);

        // Number line
        var y = 165;
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(30, y);
        ctx.lineTo(730, y);
        ctx.stroke();

        // Ticks -10..10
        ctx.font = "12px monospace";
        ctx.textAlign = "center";
        for (var i = -10; i <= 10; i++) {
          var px = xToPx(i);
          ctx.strokeStyle = i === 0 ? "#cbd5e1" : "#475569";
          ctx.lineWidth = i === 0 ? 2.5 : 1.5;
          ctx.beginPath();
          ctx.moveTo(px, y - 8);
          ctx.lineTo(px, y + 8);
          ctx.stroke();
          ctx.fillStyle = i === 0 ? "#f8fafc" : "#94a3b8";
          ctx.fillText(String(i), px, y + 26);
        }

        // Highlight interval
        var pL = xToPx(left);
        var pR = xToPx(right);
        var pC = xToPx(state.a);
        ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
        ctx.fillRect(pL, y - 22, pR - pL, 44);
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(pL, y);
        ctx.lineTo(pR, y);
        ctx.stroke();

        // Radius arcs
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(pC, y - 46);
        ctx.lineTo(pC, y + 4);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 12px system-ui, sans-serif";
        ctx.fillText("Merkez a=" + state.a, pC, y - 54);
        ctx.fillText("← b=" + state.b + " →", (pL + pC) / 2, y - 30);
        ctx.fillText("← b=" + state.b + " →", (pR + pC) / 2, y - 30);

        // Endpoints
        [pL, pR].forEach(function (px) {
          ctx.beginPath();
          ctx.arc(px, y, 8, 0, Math.PI * 2);
          ctx.fillStyle = state.closed ? "#f59e0b" : "#0f172a";
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = "#f59e0b";
          ctx.stroke();
        });
        ctx.textAlign = "left";
        checkMission();
      }
      draw();
    });

    /* =====================================================================
     * 2. G9-MAT-U2: Geometric Algebraic Identity Area Lab
     * ===================================================================== */
    window.AssemLiveSims.registerScene("g9_identity_tiles", function (container, cfg, api) {
      container.innerHTML = "";
      var mission = (cfg && cfg.mission) || {};
      var targetA = typeof mission.targetA === "number" ? mission.targetA : 6;
      var targetB = typeof mission.targetB === "number" ? mission.targetB : 2;
      var targetMode = mission.targetMode || "sum";
      var done = false;

      var state = { a: 5, b: 2, mode: "sum" };
      var cObj = createCanvas(container, 300);
      var ctx = cObj.ctx;
      var bar = createControlsBar(container);
      var status = createStatusBanner(container, mission.prompt || ("a = " + targetA + " ve b = " + targetB + " için özdeşlik modelini kur."));

      createSlider(bar, "Kenar a", 3, 8, 1, state.a, function (v) { state.a = v; if (state.b >= state.a) state.b = state.a - 1; draw(); });
      createSlider(bar, "Kenar b", 1, 5, 1, state.b, function (v) { state.b = Math.min(v, state.a - 1); draw(); });
      createButton(bar, "(a + b)²", function () { state.mode = "sum"; draw(); });
      createButton(bar, "a² − b²", function () { state.mode = "diff"; draw(); });

      function checkMission() {
        if (done) return;
        if (state.a === targetA && state.b === targetB && state.mode === targetMode) {
          done = true;
          status.markDone("Özdeşlik alanı doğrulandı!");
          if (api && typeof api.completeMission === "function") api.completeMission();
        }
      }

      function draw() {
        ctx.clearRect(0, 0, 760, 300);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, 760, 300);

        var a = state.a, b = state.b;
        var scale = 22;
        var ox = 48, oy = 46;

        if (state.mode === "sum") {
          var aw = a * scale, bw = b * scale;
          // a^2
          ctx.fillStyle = "#0284c7";
          ctx.fillRect(ox, oy, aw, aw);
          // ab right
          ctx.fillStyle = "#10b981";
          ctx.fillRect(ox + aw + 2, oy, bw, aw);
          // ab bottom
          ctx.fillStyle = "#10b981";
          ctx.fillRect(ox, oy + aw + 2, aw, bw);
          // b^2
          ctx.fillStyle = "#f59e0b";
          ctx.fillRect(ox + aw + 2, oy + aw + 2, bw, bw);

          ctx.fillStyle = "#fff";
          ctx.font = "bold 14px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("a² = " + (a * a), ox + aw / 2, oy + aw / 2 + 5);
          ctx.fillText("ab=" + (a * b), ox + aw + 2 + bw / 2, oy + aw / 2 + 5);
          ctx.fillText("ab=" + (a * b), ox + aw / 2, oy + aw + 2 + bw / 2 + 5);
          ctx.fillText("b²=" + (b * b), ox + aw + 2 + bw / 2, oy + aw + 2 + bw / 2 + 5);

          ctx.textAlign = "left";
          ctx.fillStyle = "#f8fafc";
          ctx.font = "bold 19px system-ui, sans-serif";
          ctx.fillText("Tam Kare Özdeşliği: (a + b)²", 340, 72);
          ctx.fillStyle = "#38bdf8";
          ctx.font = "bold 16px monospace";
          ctx.fillText("(" + a + " + " + b + ")² = " + ((a + b) * (a + b)), 340, 114);
          ctx.fillStyle = "#cbd5e1";
          ctx.fillText("= a² + 2·a·b + b²", 340, 148);
          ctx.fillStyle = "#f59e0b";
          ctx.fillText("= " + (a * a) + " + 2·(" + (a * b) + ") + " + (b * b) + " = " + ((a + b) * (a + b)), 340, 182);
        } else {
          var aw2 = a * scale, bw2 = b * scale;
          ctx.fillStyle = "#0284c7";
          ctx.fillRect(ox, oy, aw2, aw2);
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(ox + aw2 - bw2, oy, bw2, bw2);
          ctx.strokeStyle = "#f43f5e";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(ox + aw2 - bw2, oy, bw2, bw2);
          ctx.setLineDash([]);

          ctx.fillStyle = "#fff";
          ctx.font = "bold 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("Kalan Alan = a² − b²", ox + aw2 / 2, oy + aw2 - 18);
          ctx.fillStyle = "#fda4af";
          ctx.fillText("−b²", ox + aw2 - bw2 / 2, oy + bw2 / 2 + 4);

          ctx.textAlign = "left";
          ctx.fillStyle = "#f8fafc";
          ctx.font = "bold 19px system-ui, sans-serif";
          ctx.fillText("İki Kare Farkı: a² − b²", 340, 72);
          ctx.fillStyle = "#38bdf8";
          ctx.font = "bold 16px monospace";
          ctx.fillText(a + "² − " + b + "² = " + (a * a - b * b), 340, 114);
          ctx.fillStyle = "#cbd5e1";
          ctx.fillText("= (a − b)·(a + b)", 340, 148);
          ctx.fillStyle = "#f59e0b";
          ctx.fillText("= (" + (a - b) + ")·(" + (a + b) + ") = " + ((a - b) * (a + b)), 340, 182);
        }
        checkMission();
      }
      draw();
    });

    /* =====================================================================
     * 3. G9-MAT-U3: Linear Function Transformation & Qualitative Lab
     * ===================================================================== */
    window.AssemLiveSims.registerScene("g9_linear_explorer", function (container, cfg, api) {
      container.innerHTML = "";
      var mission = (cfg && cfg.mission) || {};
      var targetSlope = typeof mission.targetSlope === "number" ? mission.targetSlope : -2;
      var targetIntercept = typeof mission.targetIntercept === "number" ? mission.targetIntercept : 4;
      var done = false;

      var state = { a: 1, b: 0 };
      var cObj = createCanvas(container, 310);
      var ctx = cObj.ctx;
      var bar = createControlsBar(container);
      var status = createStatusBanner(container, mission.prompt || ("Eğimi " + targetSlope + " ve y-eksenini kestiği nokta " + targetIntercept + " olan g(x) doğrusunu çiz."));

      createSlider(bar, "Eğim / Katsayı (a)", -3, 3, 0.5, state.a, function (v) { state.a = v; draw(); });
      createSlider(bar, "Dikey Kayma (b)", -5, 5, 1, state.b, function (v) { state.b = v; draw(); });

      function checkMission() {
        if (done) return;
        if (Math.abs(state.a - targetSlope) < 0.01 && Math.abs(state.b - targetIntercept) < 0.01) {
          done = true;
          status.markDone("Doğrusal fonksiyon hedefle birebir eşleşti!");
          if (api && typeof api.completeMission === "function") api.completeMission();
        }
      }

      function draw() {
        ctx.clearRect(0, 0, 760, 310);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, 760, 310);

        var cx = 230, cy = 155, sc = 24;
        // Grid
        ctx.strokeStyle = "rgba(148,163,184,0.16)";
        ctx.lineWidth = 1;
        for (var i = -7; i <= 7; i++) {
          ctx.beginPath(); ctx.moveTo(cx + i * sc, 20); ctx.lineTo(cx + i * sc, 290); ctx.stroke();
        }
        for (var j = -5; j <= 5; j++) {
          ctx.beginPath(); ctx.moveTo(40, cy - j * sc); ctx.lineTo(420, cy - j * sc); ctx.stroke();
        }
        // Axes
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(40, cy); ctx.lineTo(420, cy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, 20); ctx.lineTo(cx, 290); ctx.stroke();

        // Reference f(x) = x
        ctx.strokeStyle = "rgba(148,163,184,0.55)";
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 5.5 * sc, cy + 5.5 * sc);
        ctx.lineTo(cx + 5.5 * sc, cy - 5.5 * sc);
        ctx.stroke();
        ctx.setLineDash([]);

        // g(x) = ax + b
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        var x1 = -7, y1 = state.a * x1 + state.b;
        var x2 = 7, y2 = state.a * x2 + state.b;
        ctx.moveTo(cx + x1 * sc, cy - y1 * sc);
        ctx.lineTo(cx + x2 * sc, cy - y2 * sc);
        ctx.stroke();

        // Highlight intercepts
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath(); ctx.arc(cx, cy - state.b * sc, 6, 0, Math.PI * 2); ctx.fill();
        var zeroText = "Yok";
        if (Math.abs(state.a) > 0.001) {
          var zx = -state.b / state.a;
          zeroText = "x = " + (Math.round(zx * 100) / 100);
          if (Math.abs(zx) <= 7) {
            ctx.fillStyle = "#10b981";
            ctx.beginPath(); ctx.arc(cx + zx * sc, cy, 6, 0, Math.PI * 2); ctx.fill();
          }
        }

        // Info panel
        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 18px system-ui, sans-serif";
        var bStr = state.b >= 0 ? (" + " + state.b) : (" − " + Math.abs(state.b));
        ctx.fillText("g(x) = " + state.a + "x" + bStr, 455, 66);

        var mono = state.a > 0 ? "Artan (↗)" : (state.a < 0 ? "Azalan (↘)" : "Sabit (→)");
        ctx.font = "15px system-ui, sans-serif";
        ctx.fillStyle = "#38bdf8";
        ctx.fillText("• y-ekseni kesimi: (0, " + state.b + ")", 455, 110);
        ctx.fillStyle = "#10b981";
        ctx.fillText("• Fonksiyonun sıfırı: " + zeroText, 455, 144);
        ctx.fillStyle = "#f59e0b";
        ctx.fillText("• Değişim yönü: " + mono, 455, 178);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillText("• Kesikli çizgi: f(x) = x referansı", 455, 212);
        checkMission();
      }
      draw();
    });

    /* =====================================================================
     * 4. G9-MAT-U4: Absolute Value Function & Equation/Inequality Lab
     * ===================================================================== */
    window.AssemLiveSims.registerScene("g9_abs_value_lab", function (container, cfg, api) {
      container.innerHTML = "";
      var mission = (cfg && cfg.mission) || {};
      var targetH = typeof mission.targetH === "number" ? mission.targetH : 2;
      var targetC = typeof mission.targetC === "number" ? mission.targetC : -1;
      var targetK = typeof mission.targetK === "number" ? mission.targetK : 3;
      var done = false;

      var state = { h: 0, c: 0, k: 2 };
      var cObj = createCanvas(container, 310);
      var ctx = cObj.ctx;
      var bar = createControlsBar(container);
      var status = createStatusBanner(container, mission.prompt || ("m(x) = |x − " + targetH + "| + (" + targetC + ") fonksiyonunu y = " + targetK + " doğrusu ile kesiştir."));

      createSlider(bar, "Yatay Kayma (h)", -4, 4, 1, state.h, function (v) { state.h = v; draw(); });
      createSlider(bar, "Dikey Kayma (c)", -4, 4, 1, state.c, function (v) { state.c = v; draw(); });
      createSlider(bar, "Hedef Seviye (y = k)", -2, 5, 1, state.k, function (v) { state.k = v; draw(); });

      function checkMission() {
        if (done) return;
        if (state.h === targetH && state.c === targetC && state.k === targetK) {
          done = true;
          status.markDone("Tepe noktası ve kesişim kökleri doğrulandı!");
          if (api && typeof api.completeMission === "function") api.completeMission();
        }
      }

      function draw() {
        ctx.clearRect(0, 0, 760, 310);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, 760, 310);

        var cx = 230, cy = 175, sc = 24;
        ctx.strokeStyle = "rgba(148,163,184,0.16)";
        ctx.lineWidth = 1;
        for (var i = -7; i <= 7; i++) { ctx.beginPath(); ctx.moveTo(cx + i * sc, 20); ctx.lineTo(cx + i * sc, 290); ctx.stroke(); }
        for (var j = -4; j <= 6; j++) { ctx.beginPath(); ctx.moveTo(40, cy - j * sc); ctx.lineTo(420, cy - j * sc); ctx.stroke(); }

        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(40, cy); ctx.lineTo(420, cy); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, 20); ctx.lineTo(cx, 290); ctx.stroke();

        // y = k line
        ctx.strokeStyle = "#38bdf8";
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(40, cy - state.k * sc); ctx.lineTo(420, cy - state.k * sc); ctx.stroke();
        ctx.setLineDash([]);

        // V graph m(x) = |x - h| + c
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        for (var px = -7; px <= 7; px += 0.25) {
          var py = Math.abs(px - state.h) + state.c;
          var sx = cx + px * sc, sy = cy - py * sc;
          if (px === -7) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Vertex
        ctx.fillStyle = "#f43f5e";
        ctx.beginPath(); ctx.arc(cx + state.h * sc, cy - state.c * sc, 6, 0, Math.PI * 2); ctx.fill();

        // Roots for |x - h| + c = k  => |x - h| = k - c
        var rhs = state.k - state.c;
        var solStr = "Çözüm yok (∅)";
        if (rhs === 0) {
          solStr = "Tek kök: x = " + state.h;
          ctx.fillStyle = "#10b981";
          ctx.beginPath(); ctx.arc(cx + state.h * sc, cy - state.k * sc, 7, 0, Math.PI * 2); ctx.fill();
        } else if (rhs > 0) {
          var r1 = state.h - rhs, r2 = state.h + rhs;
          solStr = "x₁ = " + r1 + ",  x₂ = " + r2;
          [r1, r2].forEach(function (rx) {
            ctx.fillStyle = "#10b981";
            ctx.beginPath(); ctx.arc(cx + rx * sc, cy - state.k * sc, 7, 0, Math.PI * 2); ctx.fill();
          });
        }

        ctx.fillStyle = "#f8fafc";
        ctx.font = "bold 17px system-ui, sans-serif";
        var hPart = state.h === 0 ? "|x|" : (state.h > 0 ? "|x − " + state.h + "|" : "|x + " + Math.abs(state.h) + "|");
        var cPart = state.c === 0 ? "" : (state.c > 0 ? " + " + state.c : " − " + Math.abs(state.c));
        ctx.fillText("m(x) = " + hPart + cPart, 448, 66);
        ctx.font = "15px system-ui, sans-serif";
        ctx.fillStyle = "#f43f5e";
        ctx.fillText("• Tepe noktası: T(" + state.h + ", " + state.c + ")", 448, 108);
        ctx.fillStyle = "#38bdf8";
        ctx.fillText("• Yatay doğru: y = " + state.k, 448, 142);
        ctx.fillStyle = "#10b981";
        ctx.fillText("• m(x) = k kökü: " + solStr, 448, 176);
        ctx.fillStyle = "#cbd5e1";
        ctx.fillText("• Simetri ekseni: x = " + state.h, 448, 210);
        checkMission();
      }
      draw();
    });

    /* =====================================================================
     * 5. G9-MAT-U5: Triangle Inequality & Angle-Side Explorer
     * ===================================================================== */
    window.AssemLiveSims.registerScene("g9_triangle_inequality", function (container, cfg, api) {
      container.innerHTML = "";
      var mission = (cfg && cfg.mission) || {};
      var targetA = typeof mission.targetA === "number" ? mission.targetA : 7;
      var targetB = typeof mission.targetB === "number" ? mission.targetB : 5;
      var targetC = typeof mission.targetC === "number" ? mission.targetC : 4;
      var done = false;

      var state = { a: 8, b: 3, c: 4 };
      var cObj = createCanvas(container, 310);
      var ctx = cObj.ctx;
      var bar = createControlsBar(container);
      var status = createStatusBanner(container, mission.prompt || ("Kenarları a=" + targetA + ", b=" + targetB + ", c=" + targetC + " olan geçerli bir üçgen oluştur."));

      createSlider(bar, "Taban a", 2, 10, 1, state.a, function (v) { state.a = v; draw(); });
      createSlider(bar, "Kenar b", 2, 10, 1, state.b, function (v) { state.b = v; draw(); });
      createSlider(bar, "Kenar c", 2, 10, 1, state.c, function (v) { state.c = v; draw(); });

      function checkMission() {
        if (done) return;
        if (state.a === targetA && state.b === targetB && state.c === targetC) {
          done = true;
          status.markDone("Üçgen eşitsizliği ve açı-kenar ilişkisi doğrulandı!");
          if (api && typeof api.completeMission === "function") api.completeMission();
        }
      }

      function draw() {
        ctx.clearRect(0, 0, 760, 310);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, 760, 310);

        var a = state.a, b = state.b, c = state.c;
        var valid = (a + b > c) && (a + c > b) && (b + c > a);
        var sc = 28;
        var xB = 90, yB = 240;
        var xC = xB + a * sc, yC = yB;

        // Base rod a
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(xB, yB); ctx.lineTo(xC, yC); ctx.stroke();

        if (valid) {
          // Law of cosines for angle B (between a and c)
          var cosB = (a * a + c * c - b * b) / (2 * a * c);
          var angB = Math.acos(Math.max(-1, Math.min(1, cosB)));
          var xA = xB + c * sc * Math.cos(angB);
          var yA = yB - c * sc * Math.sin(angB);

          var angC = Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - c * c) / (2 * a * b))));
          var degB = Math.round(angB * 180 / Math.PI);
          var degC = Math.round(angC * 180 / Math.PI);
          var degA = 180 - degB - degC;

          ctx.fillStyle = "rgba(16,185,129,0.16)";
          ctx.beginPath(); ctx.moveTo(xB, yB); ctx.lineTo(xC, yC); ctx.lineTo(xA, yA); ctx.closePath(); ctx.fill();

          ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(xB, yB); ctx.lineTo(xA, yA); ctx.stroke();
          ctx.strokeStyle = "#10b981"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(xC, yC); ctx.lineTo(xA, yA); ctx.stroke();

          ctx.fillStyle = "#f8fafc";
          ctx.font = "bold 14px system-ui, sans-serif";
          ctx.fillText("A (" + degA + "°)", xA - 20, yA - 12);
          ctx.fillText("B (" + degB + "°)", xB - 18, yB + 22);
          ctx.fillText("C (" + degC + "°)", xC - 10, yC + 22);

          ctx.fillStyle = "#10b981";
          ctx.font = "bold 18px system-ui, sans-serif";
          ctx.fillText("✅ Geçerli Üçgen!", 455, 68);
          ctx.fillStyle = "#cbd5e1";
          ctx.font = "15px system-ui, sans-serif";
          ctx.fillText("• İç açılar toplamı: " + degA + "°+" + degB + "°+" + degC + "° = 180°", 455, 108);
          ctx.fillText("• Aralık: |" + b + "−" + c + "| < " + a + " < " + b + "+" + c, 455, 142);
          ctx.fillStyle = "#f59e0b";
          ctx.fillText("• Büyük açı karşısında uzun kenar!", 455, 178);
        } else {
          // Draw rods failing to meet
          ctx.strokeStyle = "#f43f5e"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(xB, yB); ctx.lineTo(xB + c * sc * 0.88, yB - c * sc * 0.45); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(xC, yC); ctx.lineTo(xC - b * sc * 0.88, yC - b * sc * 0.45); ctx.stroke();

          ctx.fillStyle = "#f43f5e";
          ctx.font = "bold 18px system-ui, sans-serif";
          ctx.fillText("❌ Üçgen Oluşmuyor!", 455, 68);
          ctx.fillStyle = "#fda4af";
          ctx.font = "15px system-ui, sans-serif";
          ctx.fillText("İki kenarın toplamı üçüncüden", 455, 108);
          ctx.fillText("kesinlikle büyük olmalıdır.", 455, 132);
          ctx.fillStyle = "#cbd5e1";
          ctx.fillText("b + c = " + (b + c) + "  vs  a = " + a, 455, 172);
        }
        checkMission();
      }
      draw();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", registerAll);
  } else {
    registerAll();
  }
})();
