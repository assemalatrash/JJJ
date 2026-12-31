/**
 * JJJ Platform v6.0 — 100% Auto-Graded Senaryo Written Exam Engine (0% MCQ)
 * Supports all 6 interactive components:
 *  1. stepProof3    : 3-Line Proof (LINE 1 Formula Tiles -> LINE 2 Substitution -> LINE 3 ± Value + Unit)
 *  2. tableReverse  : Interactive reverse-calculation & sign table (cell-by-cell auto partial credit)
 *  3. stepGraph     : Touch/click SVG graph plotter supporting BOTH step-function (F-x bars) & linear graphs
 *  4. dataPredict   : Data table + SVG -> predict target value (± + number + unit)
 *  5. sentenceProof : Tile-based scientific justification & pros/cons builder (100% fair auto-grading)
 *  6. symbolCompare : Symbolic tile expression builder + relation (=, >, <) + ratio
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function () {
  "use strict";

  const state = {
    exam: null,
    answers: {},
    scores: {},
    checked: {},
    submitted: false,
    examId: "G10-FIZ-D1Y2-SENARYO",
    activeTile: null // for tap-to-place accessibility on mobile
  };

  function el(tag, attrs, html) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (k === "className") node.className = v;
        else if (k === "style") node.setAttribute("style", v);
        else node.setAttribute(k, v);
      }
    }
    if (html !== undefined) node.innerHTML = html;
    return node;
  }

  function shuffleArr(arr) {
    const a = Array.isArray(arr) ? arr.slice() : [];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function norm(s) {
    return String(s ?? "")
      .toLocaleLowerCase("tr-TR")
      .replace(/\s+/g, " ")
      .trim();
  }

  function parseNum(v) {
    if (v === null || v === undefined) return NaN;
    const c = String(v).trim().replace(/\s+/g, "").replace(",", ".");
    if (!c) return NaN;
    return Number(c);
  }

  function roundHalf(n) {
    return Math.round(n * 2) / 2;
  }

  function storageKey() {
    return "jjj_v6_senaryo_" + state.examId;
  }

  function saveState() {
    try {
      localStorage.setItem(storageKey(), JSON.stringify({
        answers: state.answers,
        scores: state.scores,
        checked: state.checked,
        submitted: state.submitted
      }));
    } catch (_) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(storageKey());
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && typeof d === "object") {
        state.answers = d.answers || {};
        state.scores = d.scores || {};
        state.checked = d.checked || {};
        state.submitted = !!d.submitted;
      }
    } catch (_) {}
  }

  // ---------------------------------------------------------------------------
  // REUSABLE DRAG + TAP TILE SYSTEM (Desktop Drag & Mobile Tap!)
  // ---------------------------------------------------------------------------
  function wireTileGroup(container, partId, slotAnswersObj, onChange) {
    let selectedTile = null;

    const clearTileSelection = () => {
      container.querySelectorAll(".sn-tile.is-picked").forEach((t) => t.classList.remove("is-picked"));
      selectedTile = null;
    };

    container.querySelectorAll(".sn-tile").forEach((tile) => {
      const val = tile.getAttribute("data-tile-val");
      tile.setAttribute("draggable", "true");

      tile.addEventListener("dragstart", (e) => {
        e.dataTransfer.setData("text/plain", val);
        tile.classList.add("is-dragging");
      });
      tile.addEventListener("dragend", () => tile.classList.remove("is-dragging"));

      tile.addEventListener("click", () => {
        if (selectedTile === val) {
          clearTileSelection();
          return;
        }
        clearTileSelection();
        selectedTile = val;
        tile.classList.add("is-picked");
      });
    });

    container.querySelectorAll(".sn-slot").forEach((slot) => {
      const key = slot.getAttribute("data-slot-key");

      const fillSlot = (val) => {
        slotAnswersObj[key] = val;
        slot.textContent = val || "?";
        slot.classList.toggle("is-filled", Boolean(val));
        slot.classList.remove("slot-ok", "slot-bad");
        saveState();
        if (onChange) onChange();
      };

      // Restore
      if (slotAnswersObj[key]) {
        slot.textContent = slotAnswersObj[key];
        slot.classList.add("is-filled");
      }

      slot.addEventListener("dragover", (e) => {
        e.preventDefault();
        slot.classList.add("is-over");
      });
      slot.addEventListener("dragleave", () => slot.classList.remove("is-over"));
      slot.addEventListener("drop", (e) => {
        e.preventDefault();
        slot.classList.remove("is-over");
        const val = e.dataTransfer.getData("text/plain");
        if (val) fillSlot(val);
      });

      slot.addEventListener("click", () => {
        if (selectedTile) {
          fillSlot(selectedTile);
          clearTileSelection();
        } else if (slotAnswersObj[key]) {
          fillSlot("");
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 6 AUTO-GRADERS (100% DETERMINISTIC & FAIR PARTIAL CREDIT)
  // ---------------------------------------------------------------------------
  function gradeStepProof3(part) {
    const ans = state.answers[part.id] || {};
    const maxPts = part.points;
    const w1 = part.line1Points ?? Math.floor(maxPts * 0.35);
    const w2 = part.line2Points ?? Math.floor(maxPts * 0.30);
    const w3 = maxPts - w1 - w2;

    // Line 1: formula tiles
    const fSlots = part.formulaSlots || [];
    let fOk = 0;
    const slotStatus = {};
    fSlots.forEach((s) => {
      const ok = norm((ans.formula || {})[s.key]) === norm(s.answer);
      slotStatus[s.key] = ok;
      if (ok) fOk++;
    });
    const p1 = fSlots.length ? roundHalf((fOk / fSlots.length) * w1) : w1;

    // Line 2: substitution numbers
    const subBoxes = part.subBoxes || [];
    let sOk = 0;
    const subStatus = {};
    subBoxes.forEach((b) => {
      const n = parseNum((ans.sub || {})[b.key]);
      const ok = !Number.isNaN(n) && Math.abs(n - b.answer) <= (b.tolerance ?? 0.2);
      subStatus[b.key] = ok;
      if (ok) sOk++;
    });
    const p2 = subBoxes.length ? roundHalf((sOk / subBoxes.length) * w2) : w2;

    // Line 3: final ± value + unit
    const rawVal = parseNum(ans.finalValue);
    const signMult = ans.sign === "-" ? -1 : 1;
    const signedVal = Number.isNaN(rawVal) ? NaN : (rawVal < 0 ? rawVal : signMult * rawVal);
    const valOk = !Number.isNaN(signedVal) && Math.abs(signedVal - part.finalAnswer) <= (part.tolerance ?? 0.5);
    const needUnit = !part.noUnit && Array.isArray(part.units) && part.units.length > 0 && part.unitAnswer;
    const unitOk = !needUnit || ans.unit === part.unitAnswer;

    let p3 = 0;
    if (valOk && unitOk) p3 = w3;
    else if (valOk && !unitOk) p3 = roundHalf(w3 * 0.75);

    const earned = Math.min(maxPts, roundHalf(p1 + p2 + p3));
    const tier = earned >= maxPts ? "TAM PUAN" : earned > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned, max: maxPts, tier, slotStatus, subStatus, valOk, unitOk,
      feedback: `Satır 1 (Formül): ${p1}/${w1}p • Satır 2 (Yerine Koyma): ${p2}/${w2}p • Satır 3 (Sonuç & Birim): ${p3}/${w3}p`
    };
  }

  function gradeTableReverse(part) {
    const ans = state.answers[part.id] || {};
    const cells = part.cells || [];
    const maxPts = part.points;
    let okCount = 0;
    const details = {};

    cells.forEach((c) => {
      const v = ans[c.key];
      let ok = false;
      if (c.inputType === "number") {
        const n = parseNum(v);
        ok = !Number.isNaN(n) && Math.abs(n - c.answer) <= (c.tolerance ?? 0.25);
      } else {
        ok = norm(v) === norm(c.answer);
      }
      details[c.key] = ok;
      if (ok) okCount++;
    });

    const earned = cells.length ? roundHalf((okCount / cells.length) * maxPts) : 0;
    const tier = okCount === cells.length ? "TAM PUAN" : okCount > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned, max: maxPts, tier, details,
      feedback: `${cells.length} hücreden ${okCount} tanesi doğru (${earned}/${maxPts} puan).`
    };
  }

  function gradeStepGraph(part) {
    const ans = state.answers[part.id] || {};
    const maxPts = part.points;
    const mode = (part.graph && part.graph.mode) || "linear";

    if (mode === "step") {
      // Student sets step bar heights for each interval
      const intervals = part.targetSteps || [];
      const userSteps = ans.steps || {};
      let ok = 0;
      const stepStatus = {};
      intervals.forEach((iv, idx) => {
        const uv = userSteps[idx];
        const hit = uv !== undefined && uv !== null && Math.abs(Number(uv) - iv.y) <= (part.tolY ?? 1.5);
        stepStatus[idx] = hit;
        if (hit) ok++;
      });
      const earned = intervals.length ? roundHalf((ok / intervals.length) * maxPts) : 0;
      const tier = ok === intervals.length ? "TAM PUAN" : ok > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
      return {
        earned, max: maxPts, tier, stepStatus,
        feedback: `${intervals.length} basamak aralığından ${ok} tanesi doğru çizildi (${earned}/${maxPts} puan).`
      };
    }

    // Linear point-to-point plotter
    const pts = ans.points || [];
    const target = part.targetPoints || [];
    if (!pts.length) {
      return { earned: 0, max: maxPts, tier: "SIFIR PUAN", feedback: "Grafik üzerine henüz nokta işaretlenmedi." };
    }
    const tolX = part.tolX ?? 1;
    const tolY = part.tolY ?? 5;
    let ok = 0;
    target.forEach((tp) => {
      if (pts.some((up) => Math.abs(up.x - tp.x) <= tolX && Math.abs(up.y - tp.y) <= tolY)) ok++;
    });
    const extraPen = Math.max(0, pts.length - target.length - 1) * 0.12;
    const earned = roundHalf(Math.max(0, (ok / target.length) - extraPen) * maxPts);
    const tier = ok === target.length && extraPen === 0 ? "TAM PUAN" : earned > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned, max: maxPts, tier,
      feedback: `${target.length} kritik noktadan ${ok} tanesi doğru işaretlendi (${earned}/${maxPts} puan).`
    };
  }

  function gradeDataPredict(part) {
    const ans = state.answers[part.id] || {};
    const maxPts = part.points;
    const raw = parseNum(ans.value);
    const signMult = ans.sign === "-" ? -1 : 1;
    const signedVal = Number.isNaN(raw) ? NaN : (raw < 0 ? raw : signMult * raw);
    if (Number.isNaN(signedVal)) {
      return { earned: 0, max: maxPts, tier: "SIFIR PUAN", feedback: "Tahmin değeri girilmedi." };
    }
    const valOk = Math.abs(signedVal - part.answer) <= (part.tolerance ?? 0.5);
    const needUnit = !part.noUnit && Array.isArray(part.units) && part.units.length > 0 && part.unitAnswer;
    const unitOk = !needUnit || ans.unit === part.unitAnswer;

    if (valOk && unitOk) return { earned: maxPts, max: maxPts, tier: "TAM PUAN", feedback: `Doğru tahmin: ${part.answer}${part.unitAnswer ? " " + part.unitAnswer : ""}!` };
    if (valOk && !unitOk) return { earned: roundHalf(maxPts * 0.75), max: maxPts, tier: "KISMİ PUAN", feedback: `Sayı doğru (${part.answer}), ancak birim "${part.unitAnswer}" olmalıydı.` };
    return { earned: 0, max: maxPts, tier: "SIFIR PUAN", feedback: `Beklenen değer: ${part.answer}${part.unitAnswer ? " " + part.unitAnswer : ""}.` };
  }

  function gradeSentenceProof(part) {
    const ans = state.answers[part.id] || {};
    const slots = part.slots || [];
    const maxPts = part.points;
    let ok = 0;
    const slotStatus = {};
    slots.forEach((s) => {
      const userVal = norm((ans.slots || {})[s.key]);
      const validList = Array.isArray(s.accept) ? s.accept.map(norm) : [norm(s.answer)];
      const hit = validList.includes(userVal);
      slotStatus[s.key] = hit;
      if (hit) ok++;
    });
    const earned = slots.length ? roundHalf((ok / slots.length) * maxPts) : 0;
    const tier = ok === slots.length ? "TAM PUAN" : ok > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned, max: maxPts, tier, slotStatus,
      feedback: `${slots.length} bilimsel gerekçe boşluğundan ${ok} tanesi doğru yerleştirildi (${earned}/${maxPts} puan).`
    };
  }

  function gradeSymbolCompare(part) {
    const ans = state.answers[part.id] || {};
    const slots = part.slots || [];
    const maxPts = part.points;
    let totalChecks = slots.length + (part.relationAnswer ? 1 : 0) + (part.ratioAnswer !== undefined ? 1 : 0);
    let ok = 0;
    const slotStatus = {};

    slots.forEach((s) => {
      const hit = norm((ans.slots || {})[s.key]) === norm(s.answer);
      slotStatus[s.key] = hit;
      if (hit) ok++;
    });
    let relOk = true;
    if (part.relationAnswer) {
      relOk = ans.relation === part.relationAnswer;
      if (relOk) ok++;
    }
    let ratioOk = true;
    if (part.ratioAnswer !== undefined) {
      const rn = parseNum(ans.ratio);
      ratioOk = !Number.isNaN(rn) && Math.abs(rn - part.ratioAnswer) <= (part.ratioTolerance ?? 0.1);
      if (ratioOk) ok++;
    }

    const earned = totalChecks ? roundHalf((ok / totalChecks) * maxPts) : 0;
    const tier = ok === totalChecks ? "TAM PUAN" : ok > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned, max: maxPts, tier, slotStatus, relOk, ratioOk,
      feedback: `${totalChecks} sembolik adımdan ${ok} tanesi doğru (${earned}/${maxPts} puan).`
    };
  }


  function gradeLabelDiagram(part) {
    const maxPts = part.points || 10;
    const ans = state.answers[part.id] || { slots: {} };
    const targets = part.targets || [];
    let ok = 0;
    const slotStatus = {};
    targets.forEach((t) => {
      const got = normText(ans.slots && ans.slots[t.id]);
      const exp = normText(t.answer);
      const isOk = !!got && got === exp;
      slotStatus[t.id] = isOk;
      if (isOk) ok++;
    });
    const total = targets.length || 1;
    const earned = roundHalf((ok / total) * maxPts);
    const tier = ok === total ? "TAM PUAN" : ok > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned, max: maxPts, tier, slotStatus,
      feedback: `${total} diyagram etiketinden ${ok} tanesi doğru (${earned}/${maxPts} puan).`
    };
  }

  function gradeStepOrder(part) {
    const maxPts = part.points || 10;
    const correctSteps = part.steps || [];
    const ans = state.answers[part.id] || { order: [] };
    const cur = Array.isArray(ans.order) ? ans.order : [];
    let ok = 0;
    correctSteps.forEach((stepTxt, i) => {
      if (cur[i] === stepTxt) ok++;
    });
    const total = correctSteps.length || 1;
    const earned = roundHalf((ok / total) * maxPts);
    const tier = ok === total ? "TAM PUAN" : ok > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned, max: maxPts, tier,
      feedback: `${total} çözüm adımından ${ok} tanesi doğru sırada (${earned}/${maxPts} puan).`
    };
  }

  function gradePart(part) {
    if (part.type === "multiField") {
      const r = gradeMultiField(part);
      state.scores[part.id] = r;
      state.checked[part.id] = true;
      saveState();
      return r;
    }
    let res;
    switch (part.type) {
      case "stepProof3": res = gradeStepProof3(part); break;
      case "tableReverse": res = gradeTableReverse(part); break;
      case "stepGraph": res = gradeStepGraph(part); break;
      case "dataPredict": res = gradeDataPredict(part); break;
      case "sentenceProof": res = gradeSentenceProof(part); break;
      case "symbolCompare": res = gradeSymbolCompare(part); break;
      case "labelDiagram": res = gradeLabelDiagram(part); break;
      case "stepOrder": res = gradeStepOrder(part); break;
      default: res = gradeDataPredict(part);
    }
    state.scores[part.id] = res;
    state.checked[part.id] = true;
    saveState();
    return res;
  }

  // ---------------------------------------------------------------------------
  // RENDERERS FOR ALL 6 INTERACTIVE COMPONENTS
  // ---------------------------------------------------------------------------
  function renderStepGraph(part, container) {
    const cfg = part.graph || {};
    const mode = cfg.mode || "linear";
    const xMin = cfg.xMin ?? 0, xMax = cfg.xMax ?? 45, xStep = cfg.xStep ?? 5;
    const yMin = cfg.yMin ?? -10, yMax = cfg.yMax ?? 20, yStep = cfg.yStep ?? 10;
    const W = 580, H = 250, padL = 54, padR = 24, padT = 26, padB = 38;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const toPxX = (x) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
    const toPxY = (y) => padT + ((yMax - y) / (yMax - yMin)) * plotH;
    const fromPxX = (px) => xMin + ((px - padL) / plotW) * (xMax - xMin);
    const fromPxY = (py) => yMax - ((py - padT) / plotH) * (yMax - yMin);

    if (!state.answers[part.id]) state.answers[part.id] = { points: [], steps: {}, showModel: false };

    const svgNS = "http://www.w3.org/2000/svg";
    const wrap = el("div", { className: "sn-graph-wrap" });
    const toolbar = el("div", { className: "sn-graph-toolbar" });
    const info = el("span", { className: "sn-graph-info" });
    const clearBtn = el("button", { type: "button", className: "btn btn-sm btn-outline" }, "🗑️ Temizle");
    const modelBtn = el("button", { type: "button", className: "btn btn-sm btn-outline" }, "👁️ Örnek Grafik");
    toolbar.appendChild(clearBtn);
    toolbar.appendChild(modelBtn);
    toolbar.appendChild(info);

    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("class", "sn-graph-svg");

    function draw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      const add = (tag, attrs, text) => {
        const n = document.createElementNS(svgNS, tag);
        for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
        if (text !== undefined) n.textContent = text;
        svg.appendChild(n);
        return n;
      };
      add("rect", { x: 0, y: 0, width: W, height: H, rx: 12, fill: "#f8fafc", stroke: "#cbd5e1" });

      const zeroY = toPxY(Math.max(yMin, Math.min(yMax, 0)));
      const zeroX = toPxX(Math.max(xMin, Math.min(xMax, 0)));

      for (let x = xMin; x <= xMax + 0.001; x += xStep) {
        const px = toPxX(x);
        add("line", { x1: px, y1: padT, x2: px, y2: H - padB, stroke: "#e2e8f0", "stroke-width": 1 });
        add("text", { x: px, y: Math.min(H - 8, zeroY + 16), "text-anchor": "middle", fill: "#475569", "font-size": 10.5, "font-weight": 700 }, String(Number(x.toFixed(1))));
      }
      for (let y = yMin; y <= yMax + 0.001; y += yStep) {
        const py = toPxY(y);
        add("line", { x1: padL, y1: py, x2: W - padR, y2: py, stroke: "#e2e8f0", "stroke-width": 1 });
        add("text", { x: padL - 7, y: py + 4, "text-anchor": "end", fill: "#475569", "font-size": 10.5, "font-weight": 700 }, String(Number(y.toFixed(1))));
      }

      add("line", { x1: padL, y1: zeroY, x2: W - padR + 8, y2: zeroY, stroke: "#0f172a", "stroke-width": 2.2 });
      add("line", { x1: zeroX, y1: padT - 8, x2: zeroX, y2: H - padB, stroke: "#0f172a", "stroke-width": 2.2 });
      add("text", { x: W - padR, y: zeroY - 7, "text-anchor": "end", fill: "#0f172a", "font-size": 11.5, "font-weight": 800 }, cfg.xLabel || "x (m)");
      add("text", { x: padL + 6, y: padT - 10, fill: "#0f172a", "font-size": 11.5, "font-weight": 800 }, cfg.yLabel || "F (N)");

      const ans = state.answers[part.id];

      if (mode === "step") {
        const intervals = part.targetSteps || [];
        const uSteps = ans.steps || {};
        // Draw interactive vertical highlight zones + user bars
        intervals.forEach((iv, idx) => {
          const x1 = toPxX(iv.x1), x2 = toPxX(iv.x2);
          add("line", { x1: x2, y1: padT, x2: x2, y2: H - padB, stroke: "#94a3b8", "stroke-dasharray": "4 4", "stroke-width": 1.2 });
          const uy = uSteps[idx];
          if (uy !== undefined && uy !== null) {
            const py = toPxY(uy);
            const top = Math.min(zeroY, py), h = Math.abs(zeroY - py);
            const pos = uy >= 0;
            add("rect", {
              x: x1, y: top, width: Math.max(2, x2 - x1), height: Math.max(2, h),
              fill: pos ? "#38bdf8" : "#fb7185", "fill-opacity": 0.38,
              stroke: pos ? "#0284c7" : "#e11d48", "stroke-width": 2.5
            });
            const area = Math.round(uy * (iv.x2 - iv.x1));
            add("text", {
              x: (x1 + x2) / 2, y: pos ? top + h / 2 + 4 : top + h / 2 + 4,
              "text-anchor": "middle", fill: pos ? "#0c4a6e" : "#881337", "font-size": 11, "font-weight": 800
            }, `${uy > 0 ? "+" : ""}${uy} N (${area > 0 ? "+" : ""}${area} J)`);
          }
          if (ans.showModel) {
            const mpy = toPxY(iv.y);
            add("line", { x1, y1: mpy, x2, y2: mpy, stroke: "#10b981", "stroke-width": 3.2, "stroke-dasharray": "6 4" });
          }
        });
        const filled = Object.keys(uSteps).length;
        info.textContent = `Aralık: ${filled} / ${intervals.length} (Her aralığın içine dokunup F değerini seç)`;
      } else {
        const pts = ans.points || [];
        if (ans.showModel && (part.targetPoints || []).length >= 2) {
          const tp = part.targetPoints;
          add("path", { d: tp.map((p, i) => `${i ? "L" : "M"}${toPxX(p.x)},${toPxY(p.y)}`).join(" "), fill: "none", stroke: "#10b981", "stroke-width": 3, "stroke-dasharray": "6 4" });
        }
        if (pts.length >= 2) {
          const areaD = `M${toPxX(pts[0].x)},${zeroY} ` + pts.map((p) => `L${toPxX(p.x)},${toPxY(p.y)}`).join(" ") + ` L${toPxX(pts[pts.length - 1].x)},${zeroY} Z`;
          add("path", { d: areaD, fill: "#38bdf8", "fill-opacity": 0.25 });
          add("path", { d: pts.map((p, i) => `${i ? "L" : "M"}${toPxX(p.x)},${toPxY(p.y)}`).join(" "), fill: "none", stroke: "#0284c7", "stroke-width": 3.2 });
        }
        pts.forEach((p) => {
          add("circle", { cx: toPxX(p.x), cy: toPxY(p.y), r: 6.5, fill: "#2563eb", stroke: "#fff", "stroke-width": 2 });
          add("text", { x: toPxX(p.x), y: toPxY(p.y) - 10, "text-anchor": "middle", fill: "#1e3a8a", "font-size": 10.5, "font-weight": 800 }, `(${p.x},${p.y})`);
        });
        info.textContent = `Nokta: ${pts.length} / ${(part.targetPoints || []).length}`;
      }
    }

    svg.addEventListener("pointerdown", (ev) => {
      const rect = svg.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / rect.width) * W;
      const py = ((ev.clientY - rect.top) / rect.height) * H;
      if (px < padL - 8 || px > W - padR + 8 || py < padT - 8 || py > H - padB + 8) return;
      const rx = fromPxX(px);
      const sy = cfg.snapY ?? 5;
      const ry = Math.max(yMin, Math.min(yMax, Math.round(fromPxY(py) / sy) * sy));

      if (mode === "step") {
        const intervals = part.targetSteps || [];
        const idx = intervals.findIndex((iv) => rx >= iv.x1 && rx <= iv.x2);
        if (idx >= 0) {
          state.answers[part.id].steps[idx] = ry;
          saveState();
          draw();
        }
      } else {
        const sx = cfg.snapX ?? 5;
        const snappedX = Math.max(xMin, Math.min(xMax, Math.round(rx / sx) * sx));
        state.answers[part.id].points.push({ x: snappedX, y: ry });
        saveState();
        draw();
      }
    });

    clearBtn.addEventListener("click", () => {
      state.answers[part.id].points = [];
      state.answers[part.id].steps = {};
      saveState();
      draw();
    });
    modelBtn.addEventListener("click", () => {
      state.answers[part.id].showModel = !state.answers[part.id].showModel;
      modelBtn.textContent = state.answers[part.id].showModel ? "🙈 Gizle" : "👁️ Örnek Grafik";
      draw();
    });

    wrap.appendChild(toolbar);
    wrap.appendChild(svg);
    wrap.appendChild(el("div", { className: "sn-hint-note" }, mode === "step"
      ? "💡 Her yer değiştirme aralığının içine dokunarak sabit kuvvet (F) seviyesini belirleyin; alan (W) otomatik hesaplanır."
      : "💡 Kritik noktalara sırayla dokunarak grafiği oluşturun."));
    container.appendChild(wrap);
    draw();
  }

  function renderPartBody(part, body) {
    if (part.type === "stepProof3") {
      if (!state.answers[part.id]) {
        state.answers[part.id] = { formula: {}, sub: {}, sign: "+", finalValue: "", unit: "" };
      }
      const ans = state.answers[part.id];

      // LINE 1: Formula / Law with tile slots
      const l1 = el("div", { className: "sn-line-box" });
      l1.appendChild(el("div", { className: "sn-line-tag" }, "SATIR 1 • FORMÜL / YASA"));
      const fRow = el("div", { className: "sn-eq-row" },
        (part.formulaTemplate || "").replace(/\{\{(.+?)\}\}/g, (_, k) => `<button type="button" class="sn-slot" data-slot-key="${esc(k)}">?</button>`)
      );
      l1.appendChild(fRow);
      l1.appendChild(el("div", { className: "sn-tile-hint" }, "Karoyu sürükle veya karoya dokunup kutuya yerleştir (temizlemek için kutuya dokun):"));
      const tray = el("div", { className: "sn-tile-tray" });
      (part.formulaTiles || []).forEach((t) => {
        tray.appendChild(el("button", { type: "button", className: "sn-tile", "data-tile-val": t }, esc(t)));
      });
      l1.appendChild(tray);
      body.appendChild(l1);
      wireTileGroup(l1, part.id, ans.formula);

      // LINE 2: Substitution
      const l2 = el("div", { className: "sn-line-box" });
      l2.appendChild(el("div", { className: "sn-line-tag" }, "SATIR 2 • YERİNE KOYMA"));
      const sRow = el("div", { className: "sn-eq-row" },
        (part.subTemplate || "").replace(/\{\{(.+?)\}\}/g, (_, k) => `<input type="text" inputmode="decimal" class="sn-sub-inp" data-sub-key="${esc(k)}" placeholder="?" value="${esc((ans.sub || {})[k] || "")}" />`)
      );
      sRow.querySelectorAll(".sn-sub-inp").forEach((inp) => {
        const k = inp.getAttribute("data-sub-key");
        inp.addEventListener("input", () => { ans.sub[k] = inp.value; saveState(); });
      });
      l2.appendChild(sRow);
      body.appendChild(l2);

      // LINE 3: Final Answer ± Value + Unit
      const l3 = el("div", { className: "sn-line-box" });
      l3.appendChild(el("div", { className: "sn-line-tag" }, "SATIR 3 • SONUÇ VE BİRİM"));
      const finRow = el("div", { className: "sn-num-row" });
      if (part.finalPrefix) finRow.appendChild(el("span", { className: "sn-eq-prefix" }, part.finalPrefix));
      if (part.allowSign !== false) {
        const sBtn = el("button", { type: "button", className: "sn-sign-btn" }, ans.sign === "-" ? "−" : "+");
        sBtn.addEventListener("click", () => {
          ans.sign = ans.sign === "-" ? "+" : "-";
          sBtn.textContent = ans.sign === "-" ? "−" : "+";
          saveState();
        });
        finRow.appendChild(sBtn);
      }
      const finInp = el("input", { type: "text", inputmode: "decimal", className: "sn-input sn-fin-inp", placeholder: "?", value: ans.finalValue || "" });
      finInp.addEventListener("input", () => { ans.finalValue = finInp.value; saveState(); });
      finRow.appendChild(finInp);

      if (!part.noUnit && Array.isArray(part.units) && part.units.length) {
        const sel = el("select", { className: "sn-select" });
        sel.appendChild(el("option", { value: "" }, "-- Birim --"));
        part.units.forEach((u) => {
          const opt = el("option", { value: u }, u);
          if (ans.unit === u) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener("change", () => { ans.unit = sel.value; saveState(); });
        finRow.appendChild(sel);
      }
      l3.appendChild(finRow);
      body.appendChild(l3);

    } else if (part.type === "tableReverse") {
      if (!state.answers[part.id]) state.answers[part.id] = {};
      const ans = state.answers[part.id];
      const cellMap = {};
      (part.cells || []).forEach((c) => { cellMap[c.key] = c; });
      const tblWrap = el("div", { className: "sn-table-wrap" });
      const tbl = el("table", { className: "sn-table" });
      const thead = el("thead"), thr = el("tr");
      (part.headers || []).forEach((h) => thr.appendChild(el("th", {}, esc(h))));
      thead.appendChild(thr); tbl.appendChild(thead);

      const tbody = el("tbody");
      (part.rows || []).forEach((r) => {
        const tr = el("tr");
        r.forEach((val) => {
          const m = typeof val === "string" ? val.match(/^\{\{(.+?)\}\}$/) : null;
          if (m && cellMap[m[1]]) {
            const c = cellMap[m[1]];
            const td = el("td", { className: "sn-cell-edit", "data-cell-key": c.key });
            if (c.inputType === "select") {
              const sel = el("select", { className: "sn-select sn-table-ctrl" });
              sel.appendChild(el("option", { value: "" }, "Seç…"));
              const fixedOpts = (c.options || []).length <= 2 || JSON.stringify(c.options) === JSON.stringify(["=", ">", "<"]);
              (fixedOpts ? (c.options || []) : shuffleArr(c.options || [])).forEach((o) => {
                const opt = el("option", { value: o }, o);
                if (ans[c.key] === o) opt.selected = true;
                sel.appendChild(opt);
              });
              sel.addEventListener("change", () => { ans[c.key] = sel.value; saveState(); });
              td.appendChild(sel);
            } else {
              const inp = el("input", { type: "text", inputmode: "decimal", className: "sn-input sn-table-ctrl", placeholder: c.placeholder || "?", value: ans[c.key] || "" });
              inp.addEventListener("input", () => { ans[c.key] = inp.value; saveState(); });
              td.appendChild(inp);
            }
            tr.appendChild(td);
          } else {
            tr.appendChild(el("td", {}, esc(val)));
          }
        });
        tbody.appendChild(tr);
      });
      tbl.appendChild(tbody); tblWrap.appendChild(tbl); body.appendChild(tblWrap);

    } else if (part.type === "stepGraph") {
      renderStepGraph(part, body);

    } else if (part.type === "dataPredict") {
      if (!state.answers[part.id]) state.answers[part.id] = { sign: "+", value: "", unit: "" };
      const ans = state.answers[part.id];
      if (part.dataTable) {
        const tw = el("div", { className: "sn-table-wrap", style: "margin-bottom:10px;" });
        const tbl = el("table", { className: "sn-table" });
        const th = el("thead"), tr = el("tr");
        part.dataTable.headers.forEach((h) => tr.appendChild(el("th", {}, esc(h))));
        th.appendChild(tr); tbl.appendChild(th);
        const tb = el("tbody");
        part.dataTable.rows.forEach((r) => {
          const rtr = el("tr");
          r.forEach((v) => rtr.appendChild(el("td", {}, esc(v))));
          tb.appendChild(rtr);
        });
        tbl.appendChild(tb); tw.appendChild(tbl); body.appendChild(tw);
      }
      const row = el("div", { className: "sn-num-row" });
      if (part.prefix) row.appendChild(el("span", { className: "sn-eq-prefix" }, part.prefix));
      if (part.allowSign !== false) {
        const sBtn = el("button", { type: "button", className: "sn-sign-btn" }, ans.sign === "-" ? "−" : "+");
        sBtn.addEventListener("click", () => {
          ans.sign = ans.sign === "-" ? "+" : "-";
          sBtn.textContent = ans.sign === "-" ? "−" : "+";
          saveState();
        });
        row.appendChild(sBtn);
      }
      const inp = el("input", { type: "text", inputmode: "decimal", className: "sn-input sn-fin-inp", placeholder: "?", value: ans.value || "" });
      inp.addEventListener("input", () => { ans.value = inp.value; saveState(); });
      row.appendChild(inp);
      if (!part.noUnit && Array.isArray(part.units) && part.units.length) {
        const sel = el("select", { className: "sn-select" });
        sel.appendChild(el("option", { value: "" }, "-- Birim --"));
        part.units.forEach((u) => {
          const opt = el("option", { value: u }, u);
          if (ans.unit === u) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener("change", () => { ans.unit = sel.value; saveState(); });
        row.appendChild(sel);
      }
      body.appendChild(row);

    } else if (part.type === "sentenceProof") {
      if (!state.answers[part.id]) state.answers[part.id] = { slots: {} };
      const ans = state.answers[part.id];
      const box = el("div", { className: "sn-line-box" });
      const sent = el("div", { className: "sn-sentence-flow" },
        (part.templateHtml || "").replace(/\{\{(.+?)\}\}/g, (_, k) => `<button type="button" class="sn-slot sn-slot-wide" data-slot-key="${esc(k)}">?</button>`)
      );
      box.appendChild(sent);
      box.appendChild(el("div", { className: "sn-tile-hint" }, "Doğru kavram karolarını boşluklara sürükle veya dokunarak yerleştir:"));
      const tray = el("div", { className: "sn-tile-tray" });
      shuffleArr(part.tiles || []).forEach((t) => {
        tray.appendChild(el("button", { type: "button", className: "sn-tile sn-tile-text", "data-tile-val": t }, esc(t)));
      });
      box.appendChild(tray);
      body.appendChild(box);
      wireTileGroup(box, part.id, ans.slots);

    } else if (part.type === "symbolCompare") {
      if (!state.answers[part.id]) state.answers[part.id] = { slots: {}, relation: "", ratio: "" };
      const ans = state.answers[part.id];
      const box = el("div", { className: "sn-line-box" });
      const expr = el("div", { className: "sn-eq-row sn-sym-stack" },
        (part.templateHtml || "").replace(/\{\{(.+?)\}\}/g, (_, k) => `<button type="button" class="sn-slot" data-slot-key="${esc(k)}">?</button>`)
      );
      box.appendChild(expr);
      const tray = el("div", { className: "sn-tile-tray" });
      shuffleArr(part.tiles || []).forEach((t) => {
        tray.appendChild(el("button", { type: "button", className: "sn-tile", "data-tile-val": t }, esc(t)));
      });
      box.appendChild(tray);

      const cmpRow = el("div", { className: "sn-num-row", style: "margin-top:10px;" });
      if (part.relationAnswer) {
        cmpRow.appendChild(el("span", { className: "sn-eq-prefix" }, part.relationPrefix || "İlişki:"));
        const sel = el("select", { className: "sn-select" });
        sel.appendChild(el("option", { value: "" }, "Seç…"));
        (part.relationOptions || ["=", ">", "<"]).forEach((o) => {
          const opt = el("option", { value: o }, o);
          if (ans.relation === o) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener("change", () => { ans.relation = sel.value; saveState(); });
        cmpRow.appendChild(sel);
      }
      if (part.ratioAnswer !== undefined) {
        cmpRow.appendChild(el("span", { className: "sn-eq-prefix" }, part.ratioPrefix || "Oran ="));
        const rinp = el("input", { type: "text", inputmode: "decimal", className: "sn-input sn-fin-inp", placeholder: "?", value: ans.ratio || "" });
        rinp.addEventListener("input", () => { ans.ratio = rinp.value; saveState(); });
        cmpRow.appendChild(rinp);
      }
      box.appendChild(cmpRow);
      body.appendChild(box);
      wireTileGroup(box, part.id, ans.slots);

    } else if (part.type === "multiField") {
      renderMultiField(part, body);

    } else if (part.type === "labelDiagram") {
      if (!state.answers[part.id]) state.answers[part.id] = { slots: {} };
      const ans = state.answers[part.id];
      const box = el("div", { className: "sn-line-box" });
      if (part.svgHtml) {
        box.appendChild(el("div", { className: "sn-q-svg", style: "margin-bottom:10px;" }, part.svgHtml));
      }
      const list = el("div", { style: "display:grid;gap:8px;margin-bottom:10px;" });
      (part.targets || []).forEach((t, ti) => {
        const row = el("div", { style: "display:flex;align-items:center;gap:8px;flex-wrap:wrap;" });
        row.appendChild(el("span", { className: "sn-line-tag", style: "margin:0;" }, `${ti + 1}. ${esc(t.label || t.id)}`));
        row.appendChild(el("button", { type: "button", className: "sn-slot sn-slot-wide", "data-slot-key": t.id }, "?"));
        list.appendChild(row);
      });
      box.appendChild(list);
      const labels = part.labels || (part.targets || []).map(t => t.answer);
      const tray = el("div", { className: "sn-tile-tray" });
      shuffleArr(labels).forEach((lb) => {
        tray.appendChild(el("button", { type: "button", className: "sn-tile sn-tile-text", "data-tile-val": lb }, esc(lb)));
      });
      box.appendChild(tray);
      body.appendChild(box);
      wireTileGroup(box, part.id, ans.slots);

    } else if (part.type === "stepOrder") {
      const baseSteps = part.steps || [];
      if (!state.answers[part.id] || !Array.isArray(state.answers[part.id].order) || state.answers[part.id].order.length !== baseSteps.length) {
        state.answers[part.id] = { order: shuffleArr(baseSteps) };
      }
      const ans = state.answers[part.id];
      const box = el("div", { className: "sn-line-box" });
      const drawOrder = () => {
        box.innerHTML = "";
        ans.order.forEach((stepTxt, i) => {
          const row = el("div", { style: "display:flex;align-items:center;gap:8px;padding:8px 10px;border:1.5px solid #cbd5e1;border-radius:10px;background:#f8fafc;margin-bottom:6px;" });
          row.appendChild(el("span", { className: "sn-q-num" }, String(i + 1)));
          row.appendChild(el("span", { style: "flex:1;font-weight:700;font-size:.9rem;color:#0f172a;" }, esc(stepTxt)));
          const upBtn = el("button", { type: "button", className: "btn btn-sm btn-outline", title: "Yukarı" }, "▲");
          const dnBtn = el("button", { type: "button", className: "btn btn-sm btn-outline", title: "Aşağı" }, "▼");
          upBtn.disabled = i === 0;
          dnBtn.disabled = i === ans.order.length - 1;
          upBtn.addEventListener("click", () => {
            if (i > 0) {
              [ans.order[i - 1], ans.order[i]] = [ans.order[i], ans.order[i - 1]];
              saveState();
              drawOrder();
            }
          });
          dnBtn.addEventListener("click", () => {
            if (i < ans.order.length - 1) {
              [ans.order[i + 1], ans.order[i]] = [ans.order[i], ans.order[i + 1]];
              saveState();
              drawOrder();
            }
          });
          row.appendChild(upBtn);
          row.appendChild(dnBtn);
          box.appendChild(row);
        });
      };
      drawOrder();
      body.appendChild(box);
    }
  }

  function applyVisualHighlights(wrap, res) {
    if (!res) return;
    if (res.details) {
      wrap.querySelectorAll("[data-cell-key]").forEach((td) => {
        const k = td.getAttribute("data-cell-key");
        td.classList.remove("cell-ok", "cell-bad");
        if (k in res.details) td.classList.add(res.details[k] ? "cell-ok" : "cell-bad");
      });
    }
    if (res.slotStatus) {
      wrap.querySelectorAll("[data-slot-key]").forEach((sl) => {
        const k = sl.getAttribute("data-slot-key");
        sl.classList.remove("slot-ok", "slot-bad");
        if (k in res.slotStatus) sl.classList.add(res.slotStatus[k] ? "slot-ok" : "slot-bad");
      });
    }
    if (res.subStatus) {
      wrap.querySelectorAll("[data-sub-key]").forEach((inp) => {
        const k = inp.getAttribute("data-sub-key");
        inp.classList.remove("slot-ok", "slot-bad");
        if (k in res.subStatus) inp.classList.add(res.subStatus[k] ? "slot-ok" : "slot-bad");
      });
    }
  }

  function tierClass(tier) {
    if (tier === "TAM PUAN") return "sn-badge-full";
    if (tier === "KISMİ PUAN") return "sn-badge-partial";
    return "sn-badge-zero";
  }

  function renderFeedback(part, fbBox, res) {
    renderFeedbackBase(part, fbBox, res);
    if (!res) return;
    fbBox.querySelectorAll(".sn-rubric-body p").forEach((p) => { p.style.whiteSpace = "pre-line"; });
    if (Array.isArray(part.rubric) && part.rubric.length) {
      const sum = fbBox.querySelector("summary");
      if (sum) sum.textContent = `📋 Örnek Yanıt ve Puanlama Anahtarı (Soru: ${part.qPoints || part.points} Puan)`;
      const body = fbBox.querySelector(".sn-rubric-body");
      if (body) {
        body.appendChild(el("ul", { style: "margin:6px 0 0;padding-left:20px;" },
          part.rubric.map((r) => `<li>${esc(r.part)} — <strong>${esc(r.maxPoints)} puan</strong></li>`).join("")));
      }
    }
    renderKatexIn(fbBox);
  }

  function renderFeedbackBase(part, fbBox, res) {
    if (!res) { fbBox.innerHTML = ""; return; }
    const rubric = part.rubric ? `
      <details class="sn-rubric">
        <summary>📋 Örnek Yanıt ve Puanlama Anahtarı (${part.points} Puan)</summary>
        <div class="sn-rubric-body">
          ${part.modelAnswer ? `<p><strong>Örnek Yanıt:</strong> ${esc(part.modelAnswer)}</p>` : ""}
          ${part.rubric.full ? `<p><span class="sn-badge sn-badge-full">TAM PUAN</span> ${esc(part.rubric.full)}</p>` : ""}
          ${part.rubric.partial ? `<p><span class="sn-badge sn-badge-partial">KISMİ PUAN</span> ${esc(part.rubric.partial)}</p>` : ""}
          ${part.rubric.zero ? `<p><span class="sn-badge sn-badge-zero">SIFIR PUAN</span> ${esc(part.rubric.zero)}</p>` : ""}
        </div>
      </details>` : "";
    fbBox.innerHTML = `
      <div class="sn-feedback ${tierClass(res.tier)}">
        <div class="sn-fb-head">
          <span class="sn-badge ${tierClass(res.tier)}">${esc(res.tier)}</span>
          <strong>${res.earned} / ${res.max} Puan</strong>
        </div>
        <p style="margin:4px 0;">${esc(res.feedback)}</p>
        ${(res.tier !== "TAM PUAN" && part.wrongHint) ? `<div style="margin:6px 0;padding:8px 10px;border-radius:10px;background:#fef3c7;border:1px solid #f59e0b;color:#78350f;font-size:.86rem;"><strong>💡 İpucu:</strong> ${esc(part.wrongHint)}</div>` : ""}
        ${rubric}
      </div>
    `;
  }

  function updateScoreboard() {
    const sb = document.getElementById("senaryoScoreboard");
    if (!sb || !state.exam) return;
    let earned = 0, max = 0;
    const cells = [];
    state.exam.questions.forEach((q) => {
      q.parts.forEach((p) => {
        max += p.points;
        const sc = state.scores[p.id];
        const e = sc ? sc.earned : 0;
        earned += e;
        const cls = sc ? (e >= p.points ? "is-full" : e > 0 ? "is-part" : "is-zero") : "";
        cells.push(`<div class="sn-score-cell ${cls}"><div class="sn-sc-id">${esc(p.label)}</div><div class="sn-sc-val">${sc ? e : "–"}/${p.points}</div></div>`);
      });
    });
    earned = roundHalf(earned);
    sb.innerHTML = `
      <div class="sn-sb-top">
        <div><strong>PUANLAMA TABLOSU</strong> <span class="sn-muted">(%100 Otomatik • Kısmi Puanlı)</span></div>
        <div class="sn-sb-total">${earned} <span>/ ${max} Puan</span></div>
      </div>
      <div class="sn-sb-grid">${cells.join("")}</div>
    `;
  }

  function renderKatexIn(container) {
    if (!container) return;
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(container, {
          delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }],
          throwOnError: false
        });
      } catch (_) {}
      return;
    }
    if (!window.katex || typeof window.katex.renderToString !== "function") return;
    const skipTags = new Set(["SCRIPT", "STYLE", "SVG", "TEXTAREA", "INPUT", "CODE", "PRE", "OPTION"]);
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
    const textNodes = [];
    let node;
    while ((node = walker.nextNode())) {
      const val = node.nodeValue;
      if (!val || !val.includes("$")) continue;
      let p = node.parentNode;
      let skip = false;
      while (p && p !== container) {
        if (skipTags.has(p.tagName) || (p.classList && p.classList.contains("katex"))) {
          skip = true;
          break;
        }
        p = p.parentNode;
      }
      if (!skip) textNodes.push(node);
    }
    const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
    textNodes.forEach((tn) => {
      const txt = tn.nodeValue;
      if (!re.test(txt)) return;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0;
      let m;
      while ((m = re.exec(txt))) {
        if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
        const displayMode = m[1] !== undefined;
        const expr = displayMode ? m[1] : m[2];
        const span = document.createElement("span");
        try {
          span.innerHTML = window.katex.renderToString(expr, { displayMode, throwOnError: false });
        } catch (_) {
          span.textContent = m[0];
        }
        frag.appendChild(span);
        last = m.index + m[0].length;
      }
      if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
      tn.parentNode.replaceChild(frag, tn);
    });
  }

  // ---------------------------------------------------------------------------
  // v2.2 CONTRACT ADAPTER: question.component + componentData  ->  engine parts[]
  // ---------------------------------------------------------------------------
  function niceStep(span) {
    const raw = span / 6;
    const cands = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
    return cands.find((c) => c >= raw) || 1000;
  }

  function buildPartsFromComponent(q, qi) {
    const cd = q.componentData || {};
    const n = q.number || (qi + 1);
    const pts = Number(q.points) || 0;
    const base = (suffix) => ({
      id: `q${n}${suffix || ""}`,
      label: suffix ? `Soru ${n}${suffix}` : `Soru ${n}`,
      prompt: "",
      wrongHint: q.wrongHint || "",
      qPoints: pts,
      points: pts
    });
    const attachModel = (parts) => {
      const last = parts[parts.length - 1];
      last.modelAnswer = q.modelAnswer || "";
      last.rubric = Array.isArray(q.rubric) ? q.rubric : [];
      return parts;
    };

    switch (q.component) {
      case "sentenceProof": {
        const p = Object.assign({}, cd, base(), { type: "sentenceProof" });
        p.templateHtml = p.templateHtml || esc(cd.template || "");
        p.tiles = cd.tiles || cd.wordBank || [];
        p.slots = cd.slots || (cd.blanks || []).map((b) => ({ key: b.key, answer: b.answer }));
        return attachModel([p]);
      }
      case "stepProof3": {
        const p = Object.assign({}, cd, base(), { type: "stepProof3" });
        if (!p.subTemplate && Array.isArray(cd.subBoxes)) {
          p.subTemplate = cd.subBoxes.map((b) => `<span style="font-weight:700;">${esc(b.label || b.key)}:</span> {{${b.key}}}`).join("<br>");
        }
        return attachModel([p]);
      }
      case "tableReverse": {
        if (Array.isArray(cd.rows) && cd.rows.length && !Array.isArray(cd.rows[0])) {
          const p = Object.assign({}, base(), {
            type: "multiField",
            headers: cd.headers || ["Madde", "Yanıtın"],
            fields: cd.rows.map((r, i) => ({ key: `r${i + 1}`, label: r.label, answer: r.answer, options: r.choices || r.options, tolerance: r.tolerance }))
          });
          return attachModel([p]);
        }
        return attachModel([Object.assign({}, cd, base(), { type: "tableReverse" })]);
      }
      case "symbolCompare": {
        if (Array.isArray(cd.items)) {
          const p = Object.assign({}, base(), {
            type: "multiField",
            headers: ["İfade", "Seçimin"],
            fields: cd.items.map((it, i) => ({ key: it.id || `c${i + 1}`, label: it.statement, answer: it.answer, options: it.options }))
          });
          return attachModel([p]);
        }
        return attachModel([Object.assign({}, cd, base(), { type: "symbolCompare" })]);
      }
      case "stepGraph": {
        if (Array.isArray(cd.keyPoints) && Array.isArray(cd.steps)) {
          const xr = cd.xRange || [0, 10], yr = cd.yRange || [0, 10];
          const xStep = niceStep(xr[1] - xr[0]), yStep = niceStep(yr[1] - yr[0]);
          const aligned = (v, s, o) => Math.abs(((v - o) / s) - Math.round((v - o) / s)) < 1e-9;
          const snapOk = cd.keyPoints.every((k) => aligned(k.x, xStep, xr[0]) && aligned(k.y, yStep, 0));
          const snapX = snapOk ? xStep : 1, snapY = snapOk ? yStep : 1;
          const plotPts = Math.max(1, Math.round(pts * 0.4));
          const plot = Object.assign({}, base("a"), {
            type: "stepGraph",
            points: plotPts,
            prompt: "Grafiği çiz: kritik noktaları sırayla işaretle.",
            graph: { mode: "linear", xMin: xr[0], xMax: xr[1], xStep, yMin: yr[0], yMax: yr[1], yStep, snapX, snapY, xLabel: cd.xLabel || "x", yLabel: cd.yLabel || "y" },
            targetPoints: cd.keyPoints.map((k) => ({ x: k.x, y: k.y })),
            tolX: snapX * 0.5, tolY: snapY * 0.5
          });
          const choose = Object.assign({}, base("b"), {
            type: "multiField",
            points: pts - plotPts,
            headers: ["Adım", "Seçimin"],
            fields: cd.steps.map((s, i) => ({ key: `s${i + 1}`, label: s.prompt, answer: s.answer, options: s.options }))
          });
          return attachModel([plot, choose]);
        }
        return attachModel([Object.assign({}, cd, base(), { type: "stepGraph" })]);
      }
      case "dataPredict": {
        if (Array.isArray(cd.fields)) {
          const p = Object.assign({}, base(), {
            type: "multiField",
            headers: ["Büyüklük", "Yanıtın"],
            fields: cd.fields.map((f) => ({ key: f.key, label: f.label, answer: f.answer, options: f.options, tolerance: f.tolerance }))
          });
          return attachModel([p]);
        }
        return attachModel([Object.assign({}, cd, base(), { type: "dataPredict" })]);
      }
      default:
        return attachModel([Object.assign({}, cd, base(), { type: q.component })]);
    }
  }

  function gradeMultiField(part) {
    const ans = state.answers[part.id] || {};
    const fields = part.fields || [];
    let ok = 0;
    const details = {};
    fields.forEach((f) => {
      const v = ans[f.key];
      let hit;
      if (Array.isArray(f.options) && f.options.length) {
        hit = norm(v) === norm(f.answer);
      } else {
        const num = parseNum(v);
        hit = !Number.isNaN(num) && Math.abs(num - Number(f.answer)) <= (f.tolerance ?? 0.1);
      }
      details[f.key] = hit;
      if (hit) ok++;
    });
    const total = fields.length || 1;
    const earned = Math.min(part.points, roundHalf((ok / total) * part.points));
    const tier = ok === total ? "TAM PUAN" : ok > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned, max: part.points, tier, details,
      feedback: `${total} maddeden ${ok} tanesi doğru (${earned}/${part.points} puan).`
    };
  }

  function renderMultiField(part, body) {
    if (!state.answers[part.id]) state.answers[part.id] = {};
    const ans = state.answers[part.id];
    const tw = el("div", { className: "sn-table-wrap" });
    const tbl = el("table", { className: "sn-table" });
    const thead = el("thead"), thr = el("tr");
    (part.headers && part.headers.length ? part.headers : ["Madde", "Yanıtın"]).forEach((h) => thr.appendChild(el("th", {}, esc(h))));
    thead.appendChild(thr);
    tbl.appendChild(thead);
    const tbody = el("tbody");
    (part.fields || []).forEach((f) => {
      const tr = el("tr");
      tr.appendChild(el("td", {}, esc(f.label)));
      const td = el("td", { className: "sn-cell-edit", "data-cell-key": f.key });
      if (Array.isArray(f.options) && f.options.length) {
        const sel = el("select", { className: "sn-select sn-table-ctrl" });
        sel.appendChild(el("option", { value: "" }, "Seç…"));
        (f.options.length <= 2 ? f.options : shuffleArr(f.options)).forEach((o) => {
          const opt = el("option", { value: o }, esc(o));
          if (ans[f.key] === o) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener("change", () => { ans[f.key] = sel.value; saveState(); });
        td.appendChild(sel);
      } else {
        const inp = el("input", { type: "text", inputmode: "decimal", className: "sn-input sn-table-ctrl", placeholder: "?", value: ans[f.key] || "" });
        inp.addEventListener("input", () => { ans[f.key] = inp.value; saveState(); });
        td.appendChild(inp);
      }
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    tw.appendChild(tbl);
    body.appendChild(tw);
  }

  function normalizeExam(raw) {
    raw = normalizeExamBase(raw);
    if (raw && Array.isArray(raw.questions)) {
      raw.questions.forEach((q, qi) => {
        if (q && q.component && q.componentData) q.parts = buildPartsFromComponent(q, qi);
      });
    }
    return raw;
  }

  function normalizeExamBase(raw) {
    if (!raw || typeof raw !== "object") return raw;
    if (!raw.meta) {
      raw.meta = {
        title: raw.title || raw.examKey || "Yazılı Sınav",
        subtitle: raw.subtitle || raw.curriculumNote || "",
        unitKey: raw.examKey || state.examId || ""
      };
    }
    if (Array.isArray(raw.questions)) {
      raw.questions.forEach((q, qi) => {
        if (!q.storyHtml && q.prompt) {
          q.storyHtml = esc(q.prompt).replace(/\n/g, "<br>");
        }
        if (!Array.isArray(q.parts) && q.component) {
          const cd = q.componentData || {};
          const part = Object.assign({}, cd, {
            id: q.id || `q${q.number || (qi + 1)}a`,
            type: q.component,
            label: q.label || `Soru ${q.number || (qi + 1)}`,
            prompt: q.partPrompt || "",
            points: q.points || 0,
            wrongHint: q.wrongHint || "",
            modelAnswer: q.modelAnswer || "",
            rubric: q.rubric || []
          });
          if (part.type === "sentenceProof") {
            if (!part.templateHtml && part.template) part.templateHtml = part.template;
            if (!part.tiles && Array.isArray(part.wordBank)) part.tiles = part.wordBank;
            if (!part.answers && Array.isArray(part.blanks)) {
              part.answers = {};
              part.blanks.forEach((b) => { if (b && b.key) part.answers[b.key] = b.answer; });
            }
          } else if (part.type === "stepProof3") {
            if (!part.formulaAnswers && Array.isArray(part.formulaSlots)) {
              part.formulaAnswers = {};
              part.formulaSlots.forEach((s) => { if (s && s.key) part.formulaAnswers[s.key] = s.answer; });
            }
            if (!part.subTemplate && Array.isArray(part.subBoxes) && part.subBoxes.length) {
              part.subTemplate = part.subBoxes.map((b) => `${esc(b.label || "")} {{${esc(b.key)}}}`).join(" &nbsp;|&nbsp; ");
              part.subAnswers = {};
              part.subBoxes.forEach((b) => { if (b && b.key) part.subAnswers[b.key] = b.answer; });
            }
          }
          q.parts = [part];
        } else if (!Array.isArray(q.parts)) {
          q.parts = [];
        }
      });
    }
    return raw;
  }

  function renderExam() {
    const root = document.getElementById("senaryoRoot");
    if (!root || !state.exam) return;
    document.getElementById("senaryoTitle").textContent = (state.exam.meta && state.exam.meta.title) || state.exam.title || state.examId || "Yazılı Sınav";
    document.getElementById("senaryoSub").textContent = (state.exam.meta && state.exam.meta.subtitle) || state.exam.subtitle || state.exam.curriculumNote || "";

    root.innerHTML = "";
    state.exam.questions.forEach((q) => {
      const card = el("section", { className: "card sn-q-card" });
      card.appendChild(el("div", { className: "sn-q-meta" }, `
        <span class="sn-q-num">SORU ${q.number}</span>
        <span class="sn-q-outcome">${esc(q.outcomeCode)}</span>
        <span class="sn-q-skill">${esc(q.skill || "")}</span>
        <span class="sn-q-pts">${q.points} Puan</span>
      `));

      // 2-Column split layout (Problem + SVG Left, Interactive Parts Right)
      const split = el("div", { className: "sn-split" });
      const left = el("div", { className: "sn-col-left" });
      left.appendChild(el("h2", { className: "sn-q-title" }, esc(q.title)));
      left.appendChild(el("div", { className: "sn-q-story" }, q.storyHtml));
      if (q.svgHtml) left.appendChild(el("div", { className: "sn-q-svg" }, q.svgHtml));

      const right = el("div", { className: "sn-col-right" });
      q.parts.forEach((p) => {
        const pWrap = el("div", { className: "sn-part", id: `part-${p.id}` });
        pWrap.appendChild(el("div", { className: "sn-part-head" }, `
          <span class="sn-part-label">${esc(p.label)}</span>
          <span class="sn-part-prompt">${p.prompt}</span>
          <span class="sn-part-pts">${p.points} Puan</span>
        `));
        const pBody = el("div", { className: "sn-part-body" });
        renderPartBody(p, pBody);
        pWrap.appendChild(pBody);

        const fbBox = el("div", { className: "sn-fb-box" });
        const act = el("div", { className: "sn-part-actions" });
        const btn = el("button", { type: "button", className: "btn btn-primary btn-sm" }, "✅ Kontrol Et");
        btn.addEventListener("click", () => {
          const res = gradePart(p);
          applyVisualHighlights(pWrap, res);
          renderFeedback(p, fbBox, res);
          updateScoreboard();
        });
        act.appendChild(btn);
        pWrap.appendChild(act);
        pWrap.appendChild(fbBox);

        if (state.checked[p.id] && state.scores[p.id]) {
          applyVisualHighlights(pWrap, state.scores[p.id]);
          renderFeedback(p, fbBox, state.scores[p.id]);
        }
        right.appendChild(pWrap);
      });

      split.appendChild(left);
      split.appendChild(right);
      card.appendChild(split);
      root.appendChild(card);
    });

    updateScoreboard();
    renderKatexIn(root);
  }

  async function submitAll() {
    if (!state.exam) return;
    let earned = 0, max = 0;
    const summary = {};
    state.exam.questions.forEach((q) => {
      q.parts.forEach((p) => {
        const res = gradePart(p);
        earned += res.earned;
        max += p.points;
        summary[p.label] = `${res.earned}/${p.points}`;
        const wrap = document.getElementById(`part-${p.id}`);
        if (wrap) {
          applyVisualHighlights(wrap, res);
          renderFeedback(p, wrap.querySelector(".sn-fb-box"), res);
        }
      });
    });
    earned = roundHalf(earned);
    state.submitted = true;
    saveState();
    updateScoreboard();

    const banner = document.getElementById("senaryoResultBanner");
    banner.style.display = "block";
    banner.innerHTML = `
      <h3>🎉 Senaryo Yazılı Değerlendirmesi Tamamlandı!</h3>
      <p class="sn-big-score">${earned} / ${max} Puan</p>
      <p>Tüm bölümler otomatik değerlendirildi. Her sorunun altında örnek yanıtı ve kısmi puan dağılımını inceleyebilirsin.</p>
    `;
    banner.scrollIntoView({ behavior: "smooth", block: "center" });

    const api = (window.PLATFORM_CONFIG || {}).API_URL;
    if (api && /^https?:\/\//.test(api)) {
      try {
        const studentName = (document.getElementById("senaryoStudentName")?.value || "Anonim").trim();
        await fetch(api, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "submitQuiz",
            unitKey: (state.exam.meta && state.exam.meta.unitKey) || state.exam.examKey || state.examId,
            studentName,
            score: earned,
            maxScore: max,
            details: JSON.stringify(summary),
            timestamp: new Date().toISOString()
          })
        });
      } catch (_) {}
    }
  }

  function resetExam() {
    if (!confirm("Tüm yanıtlar ve puanlar sıfırlanacak. Devam edilsin mi?")) return;
    state.answers = {};
    state.scores = {};
    state.checked = {};
    state.submitted = false;
    try { localStorage.removeItem(storageKey()); } catch (_) {}
    const b = document.getElementById("senaryoResultBanner");
    if (b) b.style.display = "none";
    renderExam();
  }

  function renderPrepMode(prepData, examMeta) {
    const titleEl = document.getElementById("senaryoTitle");
    const subEl = document.getElementById("senaryoSub");
    const sb = document.getElementById("senaryoScoreboard");
    const submitBar = document.querySelector(".sn-bottom-bar");
    if (sb) sb.style.display = "none";
    if (submitBar) submitBar.style.display = "none";
    if (titleEl) titleEl.textContent = (prepData.title || (examMeta && examMeta.title) || "Yazılı Sınav Hazırlık (4A)");
    if (subEl) subEl.textContent = prepData.subtitle || "Sıfırdan konu temeli, adım adım soru kalıpları ve Benzer Soru pratiği";

    const root = document.getElementById("senaryoRoot");
    if (!root) return;
    root.innerHTML = "";

    // 1) NotebookLM WebP Slides Viewer (auto-loaded from manifest slidesCount + basePath)
    const slidesCount = Number((examMeta && examMeta.slidesCount) || 0);
    const basePath = (examMeta && examMeta.basePath) ? String(examMeta.basePath).replace(/\/+$/, "") : "";
    if (slidesCount > 0 && basePath) {
      let curSlide = 1;
      const slideUrl = (n) => `data/${basePath}/img/s${String(n).padStart(2, "0")}.webp`;
      const slideCard = el("section", { className: "card sn-q-card", id: "snNotebookSlidesCard" });
      slideCard.innerHTML = `
        <div class="sn-q-meta" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <span class="sn-q-num">🎞️ Özet Slaytları (NotebookLM)</span>
          <span class="sn-q-outcome" id="snSlideCounter">Slayt 1 / ${slidesCount}</span>
        </div>
        <div style="margin-top:10px;text-align:center;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:10px;">
          <a id="snSlideLink" href="${slideUrl(1)}" target="_blank" rel="noopener" title="Tam boyutta aç">
            <img id="snSlideImg" src="${slideUrl(1)}" alt="Slayt 1" style="width:100%;max-width:1000px;height:auto;border-radius:10px;display:block;margin:0 auto;box-shadow:0 4px 14px rgba(15,23,42,.08);" />
          </a>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-outline" id="snSlidePrev">⬅ Önceki Slayt</button>
          <div id="snSlideDots" style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;"></div>
          <button type="button" class="btn btn-sm btn-primary" id="snSlideNext">Sonraki Slayt ➡</button>
        </div>
      `;
      root.appendChild(slideCard);

      const imgEl = slideCard.querySelector("#snSlideImg");
      const linkEl = slideCard.querySelector("#snSlideLink");
      const counterEl = slideCard.querySelector("#snSlideCounter");
      const prevBtn = slideCard.querySelector("#snSlidePrev");
      const nextBtn = slideCard.querySelector("#snSlideNext");
      const dotsWrap = slideCard.querySelector("#snSlideDots");

      const updateSlide = (n) => {
        curSlide = Math.max(1, Math.min(slidesCount, n));
        const url = slideUrl(curSlide);
        imgEl.src = url;
        imgEl.alt = `Slayt ${curSlide}`;
        linkEl.href = url;
        counterEl.textContent = `Slayt ${curSlide} / ${slidesCount}`;
        prevBtn.disabled = curSlide <= 1;
        nextBtn.disabled = curSlide >= slidesCount;
        dotsWrap.querySelectorAll("button").forEach((b, i) => {
          const active = (i + 1) === curSlide;
          b.className = active ? "btn btn-sm btn-primary" : "btn btn-sm btn-outline";
          b.style.minWidth = "34px";
          b.style.padding = "4px 8px";
        });
      };

      for (let i = 1; i <= slidesCount; i++) {
        const dot = el("button", { type: "button", className: i === 1 ? "btn btn-sm btn-primary" : "btn btn-sm btn-outline" }, String(i));
        dot.style.minWidth = "34px";
        dot.style.padding = "4px 8px";
        dot.addEventListener("click", () => updateSlide(i));
        dotsWrap.appendChild(dot);
      }
      prevBtn.addEventListener("click", () => updateSlide(curSlide - 1));
      nextBtn.addEventListener("click", () => updateSlide(curSlide + 1));
      updateSlide(1);
    }

    // 2) Quick Foundation cards (Sıfırdan Konu Temeli)
    const foundations = Array.isArray(prepData.quickFoundation) ? prepData.quickFoundation : [];
    if (foundations.length) {
      const fHeader = el("div", { style: "margin:18px 0 8px;padding:12px 16px;border-radius:14px;background:linear-gradient(135deg,#eef2ff,#f0f9ff);border:1.5px solid #c7d2fe;" },
        `<h2 style="margin:0;font-size:1.15rem;color:#1e3a8a;">📚 Sıfırdan Konu Temeli (${foundations.length} Başlık)</h2>`
      );
      root.appendChild(fHeader);

      foundations.forEach((fnd, idx) => {
        const fCard = el("section", { className: "card sn-q-card" });
        fCard.innerHTML = `
          <div class="sn-q-meta">
            <span class="sn-q-num">Temel ${idx + 1}</span>
            ${fnd.outcomeCode ? `<span class="sn-q-outcome">${esc(fnd.outcomeCode)}</span>` : ""}
          </div>
          <h3 class="sn-q-title">${esc(fnd.title || "Konu Özeti")}</h3>
          ${fnd.summary ? `<p class="sn-q-story">${esc(fnd.summary)}</p>` : ""}
          ${fnd.svgHtml ? `<div style="margin:10px 0;text-align:center;overflow-x:auto;background:#ffffff;border-radius:12px;padding:6px;">${fnd.svgHtml}</div>` : ""}
          ${Array.isArray(fnd.keyRules) && fnd.keyRules.length ? `
            <div class="sn-part" style="background:#f0fdf4;border-color:#bbf7d0;">
              <strong>✅ Temel Kurallar:</strong>
              <ul style="margin:6px 0 0;padding-left:20px;">${fnd.keyRules.map(r => `<li>${esc(r)}</li>`).join("")}</ul>
            </div>` : ""}
          ${Array.isArray(fnd.fatalMistakes) && fnd.fatalMistakes.length ? `
            <div class="sn-part" style="background:#fef2f2;border-color:#fecaca;">
              <strong>⚠️ Sık Yapılan Hatalar:</strong>
              <ul style="margin:6px 0 0;padding-left:20px;">${fnd.fatalMistakes.map(m => `<li>${esc(m)}</li>`).join("")}</ul>
            </div>` : ""}
        `;
        root.appendChild(fCard);
      });
    }

    // 3) Question Patterns
    const patterns = prepData.patterns || prepData.topics || [];
    if (!patterns.length) {
      if (!slidesCount && !foundations.length) {
        root.innerHTML = `<div class="card"><p>Bu hazırlık paketinde henüz kalıp bulunmuyor.</p></div>`;
      }
      return;
    }

    patterns.forEach((pat, idx) => {
      const card = el("section", { className: "card sn-q-card" });
      card.innerHTML = `
        <div class="sn-q-meta">
          <span class="sn-q-num">Kalıp ${idx + 1}</span>
          ${pat.outcomeCode ? `<span class="sn-q-outcome">${esc(pat.outcomeCode)}</span>` : ""}
        </div>
        <h2 class="sn-q-title">${esc(pat.title || "Soru Kalıbı")}</h2>
        ${pat.whatIsAsked ? `<p class="sn-q-story"><strong>🎯 Ne Sorulur?</strong> ${esc(pat.whatIsAsked)}</p>` : ""}
        ${Array.isArray(pat.thinkingSteps) && pat.thinkingSteps.length ? `
          <div class="sn-part">
            <strong>🧭 Çözüm Adımları:</strong>
            <ol style="margin:6px 0 0;padding-left:20px;">${pat.thinkingSteps.map(s => `<li>${esc(String(s).replace(/^\s*\d+[.)]\s*/, ""))}</li>`).join("")}</ol>
          </div>` : ""}
        ${Array.isArray(pat.commonTraps) && pat.commonTraps.length ? `
          <div class="sn-part" style="background:#fef2f2;border-color:#fecaca;">
            <strong>⚠️ Dikkat Edilecek Tuzaklar:</strong>
            <ul style="margin:6px 0 0;padding-left:20px;">${pat.commonTraps.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
          </div>` : ""}
      `;

      // Guided Problem with 3 progressive hints
      if (pat.guidedProblem) {
        const gp = pat.guidedProblem;
        const gpBox = el("div", { className: "sn-part", style: "background:#eff6ff;border-color:#bfdbfe;" });
        gpBox.innerHTML = `<h3 style="margin:0 0 6px;font-size:1rem;">🧩 Rehberli Örnek Soru</h3><p style="margin:0 0 10px;">${esc(gp.question || gp.prompt || "")}</p>`;
        const hints = Array.isArray(gp.hints) ? gp.hints : [];
        if (hints.length) {
          let shown = 0;
          const hintOut = el("div", { style: "display:grid;gap:6px;margin-bottom:8px;" });
          const hintBtn = el("button", { type: "button", className: "btn btn-sm btn-outline" }, `💡 İpucu Göster (0/${hints.length})`);
          hintBtn.addEventListener("click", () => {
            if (shown < hints.length) {
              hintOut.appendChild(el("div", { style: "padding:6px 10px;border-radius:8px;background:#fffbeb;border:1px solid #fcd34d;font-size:.88rem;" }, `<strong>İpucu ${shown + 1}:</strong> ${esc(hints[shown])}`));
              shown++;
              hintBtn.textContent = shown < hints.length ? `💡 Sonraki İpucu (${shown}/${hints.length})` : "✅ Tüm İpuçları Açıldı";
              if (shown >= hints.length) hintBtn.disabled = true;
            }
          });
          gpBox.appendChild(hintOut);
          gpBox.appendChild(hintBtn);
        }
        if (gp.solution || gp.answer) {
          gpBox.appendChild(el("details", { className: "sn-rubric", style: "margin-top:8px;" }, `<summary>✅ Adım Adım Çözümü Gör</summary><div class="sn-rubric-body">${esc(gp.solution || gp.answer)}</div>`));
        }
        card.appendChild(gpBox);
      }

      // Interactive Benzer Soru (similarProblem)
      if (pat.similarProblem) {
        const sp = pat.similarProblem;
        const spBox = el("div", { className: "sn-part", style: "background:#f0fdf4;border-color:#bbf7d0;" });
        spBox.innerHTML = `<h3 style="margin:0 0 6px;font-size:1rem;">✍️ Benzer Soru (Şimdi Sen Dene!)</h3><p style="margin:0 0 8px;">${esc(sp.question || sp.prompt || "")}</p>`;
        const row = el("div", { className: "sn-num-row" });
        const inp = el("input", { type: "text", className: "sn-input", placeholder: "Yanıtını yaz…", style: "flex:1;min-width:180px;" });
        const chk = el("button", { type: "button", className: "btn btn-sm btn-success" }, "Kontrol Et");
        const fb = el("div", { style: "margin-top:8px;font-size:.88rem;" });
        chk.addEventListener("click", () => {
          const val = normText(inp.value);
          const exp = normText(sp.answer || "");
          if (!val) { fb.innerHTML = `<span style="color:#b45309;">Lütfen önce bir yanıt yaz.</span>`; return; }
          if (exp && (val === exp || val.includes(exp))) {
            fb.innerHTML = `<div class="sn-feedback sn-badge-full">🎉 Harika! Doğru yanıt. ${sp.explanation ? esc(sp.explanation) : ""}</div>`;
            if (window.JJJFx) window.JJJFx.playCorrect();
          } else {
            fb.innerHTML = `<div class="sn-feedback sn-badge-partial">💡 Tekrar kontrol et! ${sp.hint ? "İpucu: " + esc(sp.hint) : ""} ${sp.answer ? `<details class="sn-rubric"><summary>Doğru Yanıtı Gör</summary><div class="sn-rubric-body">${esc(sp.answer)} ${sp.explanation ? "— " + esc(sp.explanation) : ""}</div></details>` : ""}</div>`;
            if (window.JJJFx) window.JJJFx.playSoftError();
          }
        });
        row.appendChild(inp);
        row.appendChild(chk);
        spBox.appendChild(row);
        spBox.appendChild(fb);
        card.appendChild(spBox);
      }

      root.appendChild(card);
    });

    if (examMeta && examMeta.examFile) {
      const goExam = el("div", { style: "text-align:center;margin-top:18px;" });
      goExam.innerHTML = `<a class="btn btn-warning" href="senaryo.html?mode=exam&exam=${encodeURIComponent(examMeta.examKey)}" style="background:linear-gradient(135deg,#d97706,#b45309);color:#fff;border:none;padding:12px 22px;font-size:1rem;">🚀 Hazırım! 100 Puanlık Yazılı Sınavına Geç (4B)</a>`;
      root.appendChild(goExam);
    }
    renderKatexIn(root);
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    const examKey = (params.get("exam") || "").trim();
    const mode = (params.get("mode") || "exam").trim().toLowerCase();
    const legacyId = (params.get("id") || "").trim();

    try {
      if (examKey) {
        const mfRes = await fetch(`data/manifest.json?v=${Date.now()}`);
        if (!mfRes.ok) throw new Error("manifest.json yüklenemedi.");
        const mf = await mfRes.json();
        const ex = (mf.featuredExams || []).find(x => x.examKey === examKey);
        if (!ex) throw new Error("Yazılı sınav paketi bulunamadı: " + examKey);
        if (window.JJJFx) window.JJJFx.setProfile(ex.fxProfile || (Number(ex.grade) <= 4 ? "kids" : "pro"));

        const tabs = document.getElementById("senaryoModeTabs");
        if (tabs && ex.prepFile && ex.examFile) {
          tabs.style.display = "flex";
          tabs.innerHTML = `
            <a class="btn btn-sm ${mode === "prep" ? "btn-primary" : "btn-outline"}" href="senaryo.html?mode=prep&exam=${encodeURIComponent(examKey)}">📘 1. Sıfırdan Hazırlık (4A)</a>
            <a class="btn btn-sm ${mode !== "prep" ? "btn-primary" : "btn-outline"}" href="senaryo.html?mode=exam&exam=${encodeURIComponent(examKey)}">📝 2. Yazılı Sınav (4B • 100 Puan)</a>
          `;
        }

        if (mode === "prep" && ex.prepFile) {
          const pr = await fetch(`data/${ex.prepFile}?v=${Date.now()}`);
          if (!pr.ok) throw new Error("Hazırlık dosyası bulunamadı: " + ex.prepFile);
          const prepData = await pr.json();
          renderPrepMode(prepData, ex);
          return;
        }

        state.examId = examKey;
        loadState();
        const er = await fetch(`data/${ex.examFile}?v=${Date.now()}`);
        if (!er.ok) throw new Error("Sınav dosyası bulunamadı: " + ex.examFile);
        state.exam = normalizeExam(await er.json());
        renderExam();
      } else {
        state.examId = legacyId || "G9-BIY-D1Y2-SENARYO";
        loadState();
        const res = await fetch(`data/${state.examId}.json?v=${Date.now()}`);
        if (!res.ok) throw new Error("Sınav dosyası bulunamadı: " + state.examId);
        state.exam = normalizeExam(await res.json());
        renderExam();
      }
    } catch (err) {
      document.getElementById("senaryoRoot").innerHTML = `<div class="card"><p>⚠️ ${esc(err.message)}</p><a href="index.html" class="btn btn-primary">Ana Sayfaya Dön</a></div>`;
    }
    document.getElementById("senaryoSubmitAll")?.addEventListener("click", submitAll);
    document.getElementById("senaryoResetBtn")?.addEventListener("click", resetExam);
    document.getElementById("senaryoPrintBtn")?.addEventListener("click", () => window.print());
  }

  document.addEventListener("DOMContentLoaded", init);
})();
