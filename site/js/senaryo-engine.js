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
  const normText = norm;

  // --- JJJ v2.4: Smart Unit Selector, Smart ± Sign & Scannable Stem Helpers ---
  const UNIT_FAMILIES = [
    ["kWh/sa.", "kWh", "sa.", "W"],
    ["kWh", "kWh/sa.", "sa.", "J"],
    ["sa.", "dk.", "s", "kWh"],
    ["dk.", "sa.", "s", "km/sa."],
    ["°C", "K", "S", "°F"],
    ["TL", "TL/adet", "%", "adet"],
    ["mL", "L", "cm³", "g"],
    ["L", "mL", "kg", "sa."],
    ["km/sa.", "km", "sa.", "m/s"],
    ["km", "m", "km/sa.", "sa."],
    ["m/s", "m/s²", "m", "s"],
    ["m/s²", "m/s", "N", "s"],
    ["m", "cm", "km", "m²"],
    ["cm", "m", "mm", "cm²"],
    ["N", "J", "W", "kg"],
    ["J", "N", "W", "kWh"],
    ["W", "J", "N", "kWh"],
    ["kg", "g", "N", "L"],
    ["g", "kg", "mL", "mg"],
    ["%", "TL", "adet", "sa."]
  ];

  function extractUnitAndDistractors(label, explicitUnit, explicitUnits, noUnit) {
    const rawLabel = String(label || "");
    if (noUnit === true) {
      return { cleanLabel: rawLabel, unitAnswer: "", units: [] };
    }
    let unitAns = typeof explicitUnit === "string" ? explicitUnit.trim() : "";
    let cleanLabel = rawLabel;

    // Detect trailing parenthetical unit like (kWh/sa.), (sa.), (TL), (mL), (km/sa.), (°C)
    if (!unitAns) {
      const m = rawLabel.match(/\s*\((kWh\/sa\.|kWh|km\/sa\.|m\/s²|m\/s|°C|TL|mL|sa\.|dk\.|km|cm|mm|kg|mg|N|J|W|L|g|s|m|%)\)\s*$/);
      if (m) {
        unitAns = m[1];
        cleanLabel = rawLabel.slice(0, m.index).trim();
      } else {
        // Also detect pattern like ($x_0$, mL) or ($t$, saat)
        const m2 = rawLabel.match(/,\s*(kWh\/sa\.|kWh|km\/sa\.|m\/s²|m\/s|°C|TL|mL|sa\.|saat|dk\.|km|cm|kg|N|J|W|L|g|s|m)\)\s*$/);
        if (m2) {
          unitAns = m2[1] === "saat" ? "sa." : m2[1];
          cleanLabel = rawLabel.replace(/,\s*(kWh\/sa\.|kWh|km\/sa\.|m\/s²|m\/s|°C|TL|mL|sa\.|saat|dk\.|km|cm|kg|N|J|W|L|g|s|m)\)\s*$/, ")").trim();
        }
      }
    }

    if (Array.isArray(explicitUnits) && explicitUnits.length) {
      return { cleanLabel, unitAnswer: unitAns || explicitUnits[0], units: explicitUnits.slice() };
    }
    if (!unitAns) {
      return { cleanLabel, unitAnswer: "", units: [] };
    }

    const fam = UNIT_FAMILIES.find((f) => f[0] === unitAns) || [unitAns, "m", "s", "kg"];
    const set = Array.from(new Set([unitAns, ...fam])).slice(0, 4);
    return { cleanLabel, unitAnswer: unitAns, units: set };
  }

  function inferAllowSign(text, answer, explicitAllowSign) {
    if (explicitAllowSign === true) return true;
    if (explicitAllowSign === false) return false;
    const num = Number(answer);
    if (!Number.isNaN(num) && num < 0) return true;
    const t = norm(text || "");
    const signedWords = ["eğim", "sıcaklık", "°c", "öteleme", "koordinat", "işaretli", "ivme", "yer değiştirme", "net kuvvet", "negatif", "pozitif", "h(-", "f(-", "g(-"];
    const nonNegWords = ["süre", "zaman", "dolum", "kaç tane", "kaç saat", "adet", "fiyat", "maliyet", "gelir", "tutar", "kapasite", "hacim", "sapma miktarı", "büyüklüğü", "uzunluk", "alan", "mesafe", "hızı", "toplamı", "tl", "ml", "kwh", "sa.", "dk.", "km/sa."];
    const hasSigned = signedWords.some((w) => t.includes(w));
    const hasNonNeg = nonNegWords.some((w) => t.includes(w));
    if (hasSigned && !hasNonNeg) return true;
    if (hasNonNeg) return false;
    return false;
  }

  function formatReadableStem(raw) {
    const str = String(raw || "").trim();
    if (!str) return "";
    if (/<(p|div|ul|ol|table|blockquote)\b/i.test(str)) return str;
    // Split sentences cleanly while protecting $...$ math expressions
    const placeholders = [];
    const masked = str.replace(/\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g, (m) => {
      placeholders.push(m);
      return `@@MATH${placeholders.length - 1}@@`;
    });
    const parts = masked.split(/(?<=[.!?])\s+(?=[A-ZÇĞİÖŞÜ0-9@])/).map((s) =>
      s.replace(/@@MATH(\d+)@@/g, (_, idx) => placeholders[Number(idx)] || "")
    ).filter(Boolean);
    if (parts.length <= 1) {
      return `<div class="sn-stem-lines"><p class="sn-stem-line">${str}</p></div>`;
    }
    const html = parts.map((sent, idx) => {
      const isCallout = idx === parts.length - 1 && parts.length >= 2 && (/^(Bilgi|Not|İpucu|Kural|Ölçüm|Bir öğrenci|Şarj|Başlangıçta)/i.test(sent) || sent.includes("$"));
      return isCallout
        ? `<div class="sn-stem-callout">${sent}</div>`
        : `<p class="sn-stem-line">${sent}</p>`;
    }).join("");
    return `<div class="sn-stem-lines">${html}</div>`;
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
        slot.innerHTML = val ? esc(val) : "?";
        if (val) renderKatexIn(slot);
        slot.classList.toggle("is-filled", Boolean(val));
        slot.classList.remove("slot-ok", "slot-bad");
        saveState();
        if (onChange) onChange();
      };

      // Restore
      if (slotAnswersObj[key]) {
        slot.innerHTML = esc(slotAnswersObj[key]);
        renderKatexIn(slot);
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
    const maxPts = part.points || 10;

    // Mode A: 3-step constructive proof with steps: [{ label, expected, distractors }]
    if (Array.isArray(part.steps) && part.steps.length) {
      const choices = ans.stepChoices || {};
      const stepStatus = {};
      let ok = 0;
      part.steps.forEach((st, idx) => {
        const expected = st.expected ?? st.answer ?? "";
        const isOk = norm(choices[idx]) === norm(expected);
        stepStatus[idx] = isOk;
        if (isOk) ok++;
      });
      const total = part.steps.length;
      const earned = roundHalf((ok / total) * maxPts);
      const tier = ok === total ? "TAM PUAN" : ok > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
      return {
        earned, max: maxPts, tier, stepStatus,
        feedback: `${total} ispat adımından ${ok} tanesi doğru oluşturuldu (${earned}/${maxPts} puan).`
      };
    }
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


  // ===========================================================================
  // JJJ v2.3 HELPERS: Local KaTeX, Exam Normalization, Flat v2.2 Adapter & Mode
  // ===========================================================================
  let examModeType = "guided"; // "guided" | "real"
  let examTimerSec = 40 * 60;
  let examTimerId = null;

  function renderKatexIn(container) {
    if (!container) return;
    if (typeof window.renderMathInElement === "function") {
      try {
        window.renderMathInElement(container, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false
        });
        return;
      } catch (_) {}
    }
    if (!window.katex || typeof window.katex.renderToString !== "function") return;
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue && (n.nodeValue.includes("$") || n.nodeValue.includes("\\(") || n.nodeValue.includes("\\["))) {
        const pTag = n.parentElement && n.parentElement.tagName;
        if (pTag && !["SCRIPT", "STYLE", "CODE", "PRE", "TEXTAREA", "INPUT"].includes(pTag)) {
          nodes.push(n);
        }
      }
    }
    nodes.forEach((txtNode) => {
      const val = txtNode.nodeValue;
      const re = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([^)\n]+?)\\\)/g;
      if (!re.test(val)) return;
      re.lastIndex = 0;
      const frag = document.createDocumentFragment();
      let last = 0, m;
      while ((m = re.exec(val)) !== null) {
        if (m.index > last) frag.appendChild(document.createTextNode(val.slice(last, m.index)));
        const displayMode = (m[1] !== undefined || m[2] !== undefined);
        const expr = (m[1] ?? m[2] ?? m[3] ?? m[4] ?? "").trim();
        const span = document.createElement("span");
        try {
          span.innerHTML = window.katex.renderToString(expr, { displayMode, throwOnError: false });
        } catch (_) {
          span.textContent = m[0];
        }
        frag.appendChild(span);
        last = re.lastIndex;
      }
      if (last < val.length) frag.appendChild(document.createTextNode(val.slice(last)));
      if (txtNode.parentNode) txtNode.parentNode.replaceChild(frag, txtNode);
    });
  }

  function niceStep(span) {
    if (!span || span <= 0) return 1;
    const raw = span / 6;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    if (norm <= 1.5) return mag;
    if (norm <= 3) return 2 * mag;
    if (norm <= 7) return 5 * mag;
    return 10 * mag;
  }

  function buildPartsFromComponent(q, qi) {
    const comp = q.component;
    const cd = q.componentData || {};
    const pid = `q${q.number || (qi + 1)}p1`;
    const base = {
      id: pid,
      label: `${q.number || (qi + 1)}.1`,
      points: q.points || 10,
      prompt: q.prompt || q.title || "",
      wrongHint: q.wrongHint || "",
      modelAnswer: q.modelAnswer || "",
      rubricList: Array.isArray(q.rubric) ? q.rubric : null,
      rubric: (!Array.isArray(q.rubric) && q.rubric) ? q.rubric : null
    };

    if (comp === "sentenceProof") {
      return [{
        ...base,
        type: "sentenceProof",
        templateHtml: cd.templateHtml || cd.template || "",
        tiles: cd.tiles || cd.wordBank || [],
        slots: cd.slots || cd.blanks || []
      }];
    }
    if (comp === "stepProof3") {
      return [{
        ...base,
        type: "stepProof3",
        formulaTemplate: cd.formulaTemplate || "",
        formulaTiles: cd.formulaTiles || [],
        formulaSlots: cd.formulaSlots || [],
        subTemplate: cd.subTemplate || (cd.subBoxes ? cd.subBoxes.map(b => `{{${b.key}}}`).join(" , ") : ""),
        subBoxes: cd.subBoxes || [],
        finalAnswer: cd.finalAnswer,
        tolerance: cd.tolerance ?? 0.2,
        allowSign: cd.allowSign,
        finalPrefix: cd.finalPrefix || "",
        units: cd.units || [],
        unitAnswer: cd.unitAnswer || "",
        noUnit: cd.noUnit
      }];
    }
    if (comp === "stepGraph") {
      const gPts = Math.round(base.points * 0.4);
      const sPts = base.points - gPts;
      const pts = cd.targetPoints || cd.points || [];
      const xs = pts.map(p => Number(p.x)).filter(v => !Number.isNaN(v));
      const ys = pts.map(p => Number(p.y)).filter(v => !Number.isNaN(v));
      const xMin = cd.xMin ?? (xs.length ? Math.min(0, ...xs) : 0);
      const xMax = cd.xMax ?? (xs.length ? Math.max(...xs) + niceStep(Math.max(...xs) - xMin) : 10);
      const yMin = cd.yMin ?? (ys.length ? Math.min(0, ...ys) : 0);
      const yMax = cd.yMax ?? (ys.length ? Math.max(...ys) + niceStep(Math.max(...ys) - yMin) : 10);
      const out = [{
        ...base,
        id: `${pid}_g`,
        label: `${q.number || (qi + 1)}.a`,
        points: cd.steps && cd.steps.length ? gPts : base.points,
        type: "stepGraph",
        graph: {
          mode: cd.mode || "linear",
          xMin, xMax, xStep: cd.xStep || niceStep(xMax - xMin),
          yMin, yMax, yStep: cd.yStep || niceStep(yMax - yMin),
          targetPoints: pts,
          targetSteps: cd.targetSteps || []
        }
      }];
      if (Array.isArray(cd.steps) && cd.steps.length) {
        out.push({
          ...base,
          id: `${pid}_s`,
          label: `${q.number || (qi + 1)}.b`,
          points: sPts,
          prompt: cd.stepsPrompt || "Çözüm adımlarını doğru sıraya diziniz:",
          type: "stepOrder",
          steps: cd.steps
        });
      }
      return out;
    }
    if (comp === "labelDiagram" || comp === "stepOrder") {
      return [{ ...base, type: comp, ...cd }];
    }
    // tableReverse, symbolCompare, dataPredict -> multiField adapter
    const fields = [];
    if (Array.isArray(cd.fields)) {
      cd.fields.forEach((f, fi) => fields.push({ key: f.key || `f${fi}`, ...f }));
    } else if (Array.isArray(cd.cells)) {
      cd.cells.forEach((c, ci) => fields.push({ key: c.key || `c${ci}`, label: c.label || c.key, inputType: c.inputType || (c.options ? "select" : "number"), options: c.options, answer: c.answer, tolerance: c.tolerance }));
    } else if (Array.isArray(cd.rows)) {
      cd.rows.forEach((r, ri) => {
        if (r && typeof r === "object" && "answer" in r) {
          fields.push({ key: `r${ri}`, label: r.label || r.name || `Satır ${ri + 1}`, inputType: r.options ? "select" : "number", options: r.options, answer: r.answer, tolerance: r.tolerance });
        }
      });
    }
    if (fields.length) {
      return [{ ...base, type: "multiField", fields }];
    }
    return [{ ...base, type: comp || "dataPredict", ...cd }];
  }

  function normalizePart(p, q, qi, pi) {
    let np = Object.assign({}, p || {});
    if (!np.id && np.partId) np.id = np.partId;
    if (!np.id) np.id = `q${q.number || (qi + 1)}p${pi + 1}`;
    if (!np.label) np.label = `${q.number || (qi + 1)}.${pi + 1}`;
    if (np.points === undefined) np.points = q.points || 10;

    // Unwrap nested componentData if present; otherwise promote np.component -> np.type directly
    if (np.componentData && typeof np.componentData === "object") {
      const built = buildPartsFromComponent({
        number: q.number || (qi + 1),
        points: np.points,
        prompt: np.prompt || "",
        title: q.title || "",
        wrongHint: np.wrongHint || q.wrongHint || "",
        modelAnswer: np.modelAnswer || q.modelAnswer || "",
        rubric: np.rubric || q.rubric,
        component: np.type || np.component,
        componentData: np.componentData
      }, qi);
      if (built && built.length) {
        np = Object.assign({}, np, built[0], {
          id: np.id,
          label: np.label,
          points: np.points,
          prompt: np.prompt || built[0].prompt
        });
      }
    } else if (np.component && !np.type) {
      np.type = np.component;
    }

    // Alias common type names
    const tLow = String(np.type || "").trim();
    const typeAlias = {
      numeric: "dataPredict",
      number: "dataPredict",
      shortNumber: "dataPredict",
      shortAnswer: "dataPredict",
      openEnded: "dataPredict",
      fillBlank: "sentenceProof",
      fillBlanks: "sentenceProof",
      cloze: "sentenceProof",
      order: "stepOrder",
      sequence: "stepOrder",
      sequenceOrder: "stepOrder",
      diagram: "labelDiagram",
      label: "labelDiagram",
      essay: "aiEssay",
      openEssay: "aiEssay",
      aiGraded: "aiEssay",
      literatureEssay: "aiEssay",
      writtenEssay: "aiEssay"
    };
    if (typeAlias[tLow]) np.type = typeAlias[tLow];
    if (!np.type) np.type = "dataPredict";

    // --- Component-specific schema normalization ---
    if (np.type === "dataPredict") {
      if (np.answer === undefined && np.expectedValue !== undefined) np.answer = np.expectedValue;
      if (np.answer === undefined && np.expected !== undefined) np.answer = np.expected;
      const uInfo = extractUnitAndDistractors(np.prompt || "", np.unitAnswer || np.unit || "", np.units, np.noUnit);
      if (uInfo.unitAnswer && uInfo.units.length) {
        np.unitAnswer = uInfo.unitAnswer;
        np.units = uInfo.units;
      }
      np.allowSign = inferAllowSign((np.prompt || "") + " " + (np.unitAnswer || ""), np.answer, np.allowSign);
    } else if (np.type === "sentenceProof") {
      if (!np.templateHtml && np.template) np.templateHtml = np.template;
      if (!np.slots && np.blanks) np.slots = np.blanks;
      if (Array.isArray(np.slots)) {
        np.slots = np.slots.map((s, si) => ({
          key: s.key || s.id || `SLOT${si + 1}`,
          answer: s.answer ?? s.expected ?? "",
          accept: s.accept
        }));
        // Convert [SLOT1] placeholders matching known slot keys into {{SLOT1}} without touching math intervals like [0, 24]
        if (np.templateHtml) {
          np.slots.forEach((s) => {
            const escapedKey = String(s.key).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            np.templateHtml = np.templateHtml.replace(new RegExp(`\\[${escapedKey}\\]`, "g"), `{{${s.key}}}`);
          });
        }
      }
      if (!np.tiles && np.wordBank) np.tiles = np.wordBank;
      if (!Array.isArray(np.tiles) || !np.tiles.length) {
        const expectedTiles = (np.slots || []).map((s) => s.answer).filter(Boolean);
        const dist = Array.isArray(np.distractors) ? np.distractors : [];
        np.tiles = Array.from(new Set([...expectedTiles, ...dist]));
      }
    } else if (np.type === "stepOrder") {
      if (!np.steps && Array.isArray(np.orderedSteps)) np.steps = np.orderedSteps;
      if (!np.steps && Array.isArray(np.correctOrder)) np.steps = np.correctOrder;
      if (!np.steps && Array.isArray(np.items)) np.steps = np.items;
    } else if (np.type === "labelDiagram") {
      if (!np.targets && Array.isArray(np.slots)) np.targets = np.slots;
      if (Array.isArray(np.targets)) {
        np.targets = np.targets.map((t, ti) => ({
          id: t.id || t.key || `t${ti + 1}`,
          label: t.label || t.name || t.id || `Etiket ${ti + 1}`,
          answer: t.answer ?? t.expected ?? ""
        }));
      }
      if (!np.labels && Array.isArray(np.wordBank)) np.labels = np.wordBank;
      if (!np.labels && Array.isArray(np.bank)) np.labels = np.bank;
      if (!Array.isArray(np.labels) || !np.labels.length) {
        const expectedLabels = (np.targets || []).map((t) => t.answer).filter(Boolean);
        const dist = Array.isArray(np.distractors) ? np.distractors : [];
        np.labels = Array.from(new Set([...expectedLabels, ...dist]));
      }
    } else if (np.type === "tableReverse") {
      // Support flat object rows: [{ label, expected, tolerance, options?, unit?, units?, noUnit?, allowSign? }]
      if (Array.isArray(np.rows) && np.rows.length && !Array.isArray(np.rows[0]) && typeof np.rows[0] === "object") {
        np.type = "multiField";
        np.fields = np.rows.map((r, ri) => {
          const isSel = Array.isArray(r.options) && r.options.length > 0;
          const ansVal = r.answer ?? r.expected;
          const uInfo = isSel ? { cleanLabel: r.label || r.name || `Satır ${ri + 1}`, unitAnswer: "", units: [] }
            : extractUnitAndDistractors(r.label || r.name || `Satır ${ri + 1}`, r.unitAnswer || r.unit || "", r.units, r.noUnit);
          return {
            key: r.key || r.id || `r${ri}`,
            label: uInfo.cleanLabel,
            inputType: isSel ? "select" : (r.inputType || "number"),
            options: r.options,
            answer: ansVal,
            tolerance: r.tolerance ?? 0.2,
            unitAnswer: uInfo.unitAnswer,
            units: uInfo.units,
            allowSign: isSel ? false : inferAllowSign((r.label || "") + " " + uInfo.unitAnswer, ansVal, r.allowSign)
          };
        });
      }
    } else if (np.type === "stepGraph") {
      // Support checkpoint-based graph reading/analysis: checkpoints: [{ label, expected, tolerance, unit?, units?, noUnit?, allowSign? }]
      if (Array.isArray(np.checkpoints) && np.checkpoints.length && !np.graph && !np.targetPoints && !np.targetSteps) {
        np.type = "multiField";
        np.fields = np.checkpoints.map((c, ci) => {
          const isSel = Array.isArray(c.options) && c.options.length > 0;
          const ansVal = c.answer ?? c.expected;
          const uInfo = isSel ? { cleanLabel: c.label || c.name || `Değer ${ci + 1}`, unitAnswer: "", units: [] }
            : extractUnitAndDistractors(c.label || c.name || `Değer ${ci + 1}`, c.unitAnswer || c.unit || "", c.units, c.noUnit);
          return {
            key: c.key || c.id || `cp${ci}`,
            label: uInfo.cleanLabel,
            inputType: isSel ? "select" : (c.inputType || "number"),
            options: c.options,
            answer: ansVal,
            tolerance: c.tolerance ?? 0.2,
            unitAnswer: uInfo.unitAnswer,
            units: uInfo.units,
            allowSign: isSel ? false : inferAllowSign((c.label || "") + " " + uInfo.unitAnswer, ansVal, c.allowSign)
          };
        });
      }
    } else if (np.type === "symbolCompare") {
      // Support statement verification items: items: [{ statement, expected, options }]
      if (Array.isArray(np.items) && np.items.length && !np.templateHtml) {
        np.type = "multiField";
        np.fields = np.items.map((it, ii) => ({
          key: it.key || it.id || `it${ii}`,
          label: it.statement || it.label || it.prompt || `Önerme ${ii + 1}`,
          inputType: "select",
          options: Array.isArray(it.options) && it.options.length ? it.options : ["Doğru", "Yanlış"],
          answer: it.answer ?? it.expected ?? ""
        }));
      }
    } else if (np.type === "stepProof3") {
      if (!np.subTemplate && Array.isArray(np.subBoxes)) {
        np.subTemplate = np.subBoxes.map(b => `{{${b.key}}}`).join(" , ");
      }
    }

    if (Array.isArray(np.rubric) && !np.rubricList) {
      np.rubricList = np.rubric;
      np.rubric = null;
    }
    if (np.type === "aiEssay" && !np.rubricList && Array.isArray(q.rubric)) {
      np.rubricList = q.rubric;
    }
    return np;
  }

  function normalizeExamBase(raw, examMeta) {
    const out = Object.assign({}, raw || {});
    if (!out.meta || typeof out.meta !== "object") {
      out.meta = {
        title: out.title || (examMeta && examMeta.title) || "Yazılı Sınav Simülasyonu (100 Puan)",
        subtitle: out.subtitle || out.curriculumNote || "100 Puan • %0 MCQ • Otomatik Kısmi Puanlama",
        totalPoints: out.totalPoints || 100
      };
    }
    out.questions = (out.questions || []).map((q, qi) => {
      const nq = Object.assign({}, q);
      if (!nq.storyHtml) nq.storyHtml = nq.stem || nq.prompt || "";
      if (!Array.isArray(nq.parts) || !nq.parts.length) {
        nq.parts = buildPartsFromComponent(nq, qi);
      } else {
        nq.parts = nq.parts.map((p, pi) => normalizePart(p, nq, qi, pi));
      }
      return nq;
    });
    return out;
  }

  function gradeMultiField(part) {
    const maxPts = part.points || 10;
    const ans = state.answers[part.id] || { vals: {}, units: {}, signs: {} };
    const fields = part.fields || [];
    let scoreSum = 0;
    let fullOk = 0;
    let unitWarn = 0;
    const details = {};
    fields.forEach((f) => {
      const rawGot = (ans.vals && ans.vals[f.key]) ?? "";
      let valOk = false;
      if (f.inputType === "select" || typeof f.answer === "string") {
        valOk = normText(rawGot) === normText(f.answer);
      } else {
        const gnRaw = parseNum(rawGot);
        const sMult = (ans.signs && ans.signs[f.key] === "-") ? -1 : 1;
        const gn = Number.isNaN(gnRaw) ? NaN : (gnRaw < 0 ? gnRaw : sMult * gnRaw);
        const en = Number(f.answer);
        valOk = !Number.isNaN(gn) && Math.abs(gn - en) <= (f.tolerance ?? 0.2);
      }
      const needUnit = Array.isArray(f.units) && f.units.length > 0 && f.unitAnswer;
      const gotUnit = (ans.units && ans.units[f.key]) || "";
      const unitOk = !needUnit || gotUnit === f.unitAnswer;

      if (valOk && unitOk) {
        scoreSum += 1;
        fullOk++;
        details[f.key] = true;
      } else if (valOk && !unitOk) {
        scoreSum += 0.75;
        unitWarn++;
        details[f.key] = false;
      } else {
        details[f.key] = false;
      }
    });
    const total = fields.length || 1;
    const earned = roundHalf((scoreSum / total) * maxPts);
    const tier = fullOk === total ? "TAM PUAN" : earned > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    const unitMsg = unitWarn > 0 ? ` (${unitWarn} alanda sayı doğru, ancak ölçü birimi hatalı/eksik → %75 kısmi puan)` : "";
    return {
      earned, max: maxPts, tier, details,
      feedback: `${total} alandan ${fullOk} tanesi tam doğru (${earned}/${maxPts} puan).${unitMsg}`
    };
  }

  async function gradeAiEssayAsync(part, q) {
    const maxPts = part.points || 10;
    const ans = state.answers[part.id] || { text: "" };
    const text = String(ans.text || "").trim();
    if (!text) {
      return {
        earned: 0, max: maxPts, tier: "SIFIR PUAN",
        feedback: "Henüz bir yanıt yazılmadı.",
        breakdown: []
      };
    }
    const api = (window.PLATFORM_CONFIG || {}).API_URL;
    if (!navigator.onLine || !api || !/^https?:\/\//.test(api)) {
      return {
        earned: 0, max: maxPts, tier: "SIFIR PUAN",
        feedback: "🌐 Yapay zekâ değerlendirmesi için internet bağlantısı gereklidir. Bağlantınızı kontrol edip tekrar deneyin.",
        breakdown: [],
        aiError: true
      };
    }
    try {
      const resp = await fetch(api, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "gradeEssay",
          question: (q && q.title ? q.title + " — " : "") + (part.prompt || ""),
          studentAnswer: text,
          modelAnswer: part.modelAnswer || (q && q.modelAnswer) || "",
          rubric: part.rubricList || (q && Array.isArray(q.rubric) ? q.rubric : []),
          maxPoints: maxPts
        })
      });
      const data = await resp.json();
      if (!data || !data.ok) {
        return {
          earned: 0, max: maxPts, tier: "SIFIR PUAN",
          feedback: "⚠️ " + ((data && data.message) || "Yapay zekâ değerlendirmesi şu an yapılamadı."),
          breakdown: [],
          aiError: true
        };
      }
      return {
        earned: Number(data.earned || 0),
        max: Number(data.max || maxPts),
        tier: data.tier || "KISMİ PUAN",
        feedback: data.feedback || "Yapay zekâ değerlendirmesi tamamlandı.",
        breakdown: Array.isArray(data.breakdown) ? data.breakdown : []
      };
    } catch (_) {
      return {
        earned: 0, max: maxPts, tier: "SIFIR PUAN",
        feedback: "🌐 Yapay zekâ sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.",
        breakdown: [],
        aiError: true
      };
    }
  }

  function gradePart(part) {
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
      case "multiField": res = gradeMultiField(part); break;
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
    if (part.type === "stepProof3" && Array.isArray(part.steps) && part.steps.length) {
      if (!state.answers[part.id] || !state.answers[part.id].stepChoices) {
        state.answers[part.id] = { stepChoices: {} };
      }
      const ans = state.answers[part.id];
      part.steps.forEach((st, idx) => {
        const box = el("div", { className: "sn-line-box", "data-step-idx": String(idx) });
        box.appendChild(el("div", { className: "sn-line-tag" }, esc(st.label || `${idx + 1}. Adım`)));
        const optsWrap = el("div", { style: "display:grid;gap:8px;margin-top:6px;" });
        const allOpts = shuffleArr([st.expected ?? st.answer ?? "", ...(Array.isArray(st.distractors) ? st.distractors : [])].filter(Boolean));
        allOpts.forEach((optTxt) => {
          const isPicked = ans.stepChoices[idx] === optTxt;
          const btn = el("button", {
            type: "button",
            className: "sn-tile sn-tile-text" + (isPicked ? " is-picked" : ""),
            style: "text-align:left;width:100%;padding:10px 12px;line-height:1.45;white-space:normal;font-weight:600;" + (isPicked ? "background:#dbeafe;border-color:#2563eb;color:#1e3a8a;" : "")
          }, esc(optTxt));
          btn.addEventListener("click", () => {
            ans.stepChoices[idx] = optTxt;
            saveState();
            optsWrap.querySelectorAll("button").forEach((b) => {
              b.classList.remove("is-picked");
              b.style.background = "";
              b.style.borderColor = "";
              b.style.color = "";
            });
            btn.classList.add("is-picked");
            btn.style.background = "#dbeafe";
            btn.style.borderColor = "#2563eb";
            btn.style.color = "#1e3a8a";
            box.classList.remove("slot-ok", "slot-bad");
          });
          optsWrap.appendChild(btn);
        });
        box.appendChild(optsWrap);
        body.appendChild(box);
      });
    } else if (part.type === "stepProof3") {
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
      } else if (!part.noUnit && part.unitLabel) {
        row.appendChild(el("span", { className: "sn-eq-prefix", style: "font-weight:800;color:#334155;" }, esc(part.unitLabel)));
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
        renderKatexIn(box);
      };
      drawOrder();
      body.appendChild(box);
    } else if (part.type === "multiField") {
      if (!state.answers[part.id]) state.answers[part.id] = { vals: {} };
      const ans = state.answers[part.id];
      const wrap = el("div", { className: "sn-table-wrap" });
      const tbl = el("table", { className: "sn-table" });
      tbl.innerHTML = "<thead><tr><th>Bileşen / İfade</th><th>Yanıtın</th></tr></thead>";
      const tb = el("tbody");
      (part.fields || []).forEach((f) => {
        const tr = el("tr");
        tr.appendChild(el("td", { style: "text-align:left;font-weight:700;" }, esc(f.label || f.key)));
        const td = el("td", { className: "sn-cell-edit", "data-cell-key": f.key });
        if (f.inputType === "select" && Array.isArray(f.options) && f.options.length <= 4) {
          const pillWrap = el("div", { style: "display:flex;gap:6px;flex-wrap:wrap;justify-content:center;" });
          const keepOrder = f.options.length <= 3;
          (keepOrder ? f.options : shuffleArr(f.options)).forEach((o) => {
            const isSel = ans.vals[f.key] === o;
            const pb = el("button", {
              type: "button",
              className: isSel ? "btn btn-sm btn-primary" : "btn btn-sm btn-outline",
              style: "min-height:38px;min-width:74px;font-weight:700;"
            }, esc(o));
            pb.addEventListener("click", () => {
              ans.vals[f.key] = o;
              saveState();
              pillWrap.querySelectorAll("button").forEach((b) => { b.className = "btn btn-sm btn-outline"; });
              pb.className = "btn btn-sm btn-primary";
              td.classList.remove("cell-ok", "cell-bad");
            });
            pillWrap.appendChild(pb);
          });
          td.appendChild(pillWrap);
        } else if (f.inputType === "select" && Array.isArray(f.options)) {
          const sel = el("select", { className: "sn-select sn-table-ctrl" });
          sel.appendChild(el("option", { value: "" }, "Seç…"));
          shuffleArr(f.options).forEach((o) => {
            const opt = el("option", { value: o }, o);
            if (ans.vals[f.key] === o) opt.selected = true;
            sel.appendChild(opt);
          });
          sel.addEventListener("change", () => { ans.vals[f.key] = sel.value; saveState(); });
          td.appendChild(sel);
        } else {
          if (!ans.units) ans.units = {};
          if (!ans.signs) ans.signs = {};
          const flex = el("div", { className: "sn-field-flex" });
          if (f.allowSign) {
            if (!ans.signs[f.key]) ans.signs[f.key] = "+";
            const sBtn = el("button", { type: "button", className: "sn-sign-btn", style: "width:34px;height:34px;font-size:1rem;" }, ans.signs[f.key] === "-" ? "−" : "+");
            sBtn.addEventListener("click", () => {
              ans.signs[f.key] = ans.signs[f.key] === "-" ? "+" : "-";
              sBtn.textContent = ans.signs[f.key] === "-" ? "−" : "+";
              saveState();
            });
            flex.appendChild(sBtn);
          }
          const inp = el("input", { type: "text", inputmode: "decimal", className: "sn-input sn-table-ctrl", style: "width:90px;flex:1;min-width:74px;text-align:center;", placeholder: "?", value: ans.vals[f.key] || "" });
          inp.addEventListener("input", () => { ans.vals[f.key] = inp.value; saveState(); });
          flex.appendChild(inp);
          if (Array.isArray(f.units) && f.units.length) {
            const usel = el("select", { className: "sn-select sn-unit-ctrl" });
            usel.appendChild(el("option", { value: "" }, "Birim…"));
            shuffleArr(f.units).forEach((u) => {
              const opt = el("option", { value: u }, u);
              if (ans.units[f.key] === u) opt.selected = true;
              usel.appendChild(opt);
            });
            usel.addEventListener("change", () => { ans.units[f.key] = usel.value; saveState(); });
            flex.appendChild(usel);
          }
          td.appendChild(flex);
        }
        tr.appendChild(td);
        tb.appendChild(tr);
      });
      tbl.appendChild(tb);
      wrap.appendChild(tbl);
      body.appendChild(wrap);
    } else if (part.type === "aiEssay") {
      if (!state.answers[part.id]) state.answers[part.id] = { text: "" };
      const ans = state.answers[part.id];
      const rubList = Array.isArray(part.rubricList) ? part.rubricList : [];
      if (rubList.length) {
        const rubBox = el("div", { className: "sn-ai-rubric-box" }, `
          <strong>🤖 Yapay Zekâ Değerlendirme Ölçütleri (${part.points} Puan)</strong>
          <ul>${rubList.map((r) => `<li><strong>${esc(r.criterion || r.part || "Ölçüt")}:</strong> ${esc(String(r.maxPoints ?? r.points ?? ""))} puan</li>`).join("")}</ul>
        `);
        body.appendChild(rubBox);
      }
      const ta = el("textarea", {
        className: "sn-ai-textarea",
        placeholder: part.placeholder || "Yanıtınızı açık, düzenli ve gerekçeli biçimde buraya yazınız…"
      });
      ta.value = ans.text || "";
      const wc = el("div", { style: "font-size:.82rem;color:#475569;margin-top:5px;text-align:right;font-weight:700;" });
      const updateWc = () => {
        const words = (ta.value || "").trim().split(/\s+/).filter(Boolean).length;
        wc.textContent = `Kelime sayısı: ${words}`;
      };
      updateWc();
      ta.addEventListener("input", () => {
        ans.text = ta.value;
        updateWc();
        saveState();
      });
      body.appendChild(ta);
      body.appendChild(wc);
    } else {
      if (!state.answers[part.id]) state.answers[part.id] = { sign: "+", value: "", unit: "" };
      const ans = state.answers[part.id];
      const row = el("div", { className: "sn-num-row" });
      const inp = el("input", { type: "text", className: "sn-input", style: "flex:1;min-width:180px;", placeholder: "Yanıtınızı yazınız…", value: ans.value || "" });
      inp.addEventListener("input", () => { ans.value = inp.value; saveState(); });
      row.appendChild(inp);
      body.appendChild(row);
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
    if (res.stepStatus) {
      wrap.querySelectorAll("[data-step-idx]").forEach((box) => {
        const k = box.getAttribute("data-step-idx");
        box.classList.remove("slot-ok", "slot-bad");
        if (k in res.stepStatus) {
          box.classList.add(res.stepStatus[k] ? "slot-ok" : "slot-bad");
          box.style.borderColor = res.stepStatus[k] ? "#10b981" : "#ef4444";
          box.style.background = res.stepStatus[k] ? "#f0fdf4" : "#fef2f2";
        }
      });
    }
  }

  function tierClass(tier) {
    if (tier === "TAM PUAN") return "sn-badge-full";
    if (tier === "KISMİ PUAN") return "sn-badge-partial";
    return "sn-badge-zero";
  }

  function renderFeedback(part, fbBox, res) {
    if (!res) { fbBox.innerHTML = ""; return; }
    const rubricItemsHtml = Array.isArray(part.rubricList) && part.rubricList.length
      ? `<ul style="margin:6px 0 0;padding-left:18px;">${part.rubricList.map(r => `<li><strong>${esc(r.part || r.criterion || "Ölçüt")}:</strong> ${esc(String(r.maxPoints ?? r.points ?? ""))} puan</li>`).join("")}</ul>`
      : "";
    const rubric = (part.rubric || rubricItemsHtml || part.modelAnswer) ? `
      <details class="sn-rubric">
        <summary>📋 Örnek Yanıt ve Puanlama Anahtarı (${part.points} Puan)</summary>
        <div class="sn-rubric-body" style="white-space:pre-line;">
          ${part.modelAnswer ? `<p><strong>Örnek Yanıt:</strong> ${esc(part.modelAnswer)}</p>` : ""}
          ${part.rubric && part.rubric.full ? `<p><span class="sn-badge sn-badge-full">TAM PUAN</span> ${esc(part.rubric.full)}</p>` : ""}
          ${part.rubric && part.rubric.partial ? `<p><span class="sn-badge sn-badge-partial">KISMİ PUAN</span> ${esc(part.rubric.partial)}</p>` : ""}
          ${part.rubric && part.rubric.zero ? `<p><span class="sn-badge sn-badge-zero">SIFIR PUAN</span> ${esc(part.rubric.zero)}</p>` : ""}
          ${rubricItemsHtml}
        </div>
      </details>` : "";
    fbBox.innerHTML = `
      <div class="sn-feedback ${tierClass(res.tier)}">
        <div class="sn-fb-head">
          <span class="sn-badge ${tierClass(res.tier)}">${esc(res.tier)}</span>
          <strong>${res.earned} / ${res.max} Puan</strong>
        </div>
        <p style="margin:4px 0;">${esc(res.feedback)}</p>
        ${Array.isArray(res.breakdown) && res.breakdown.length ? `<ul class="sn-ai-breakdown">${res.breakdown.map((b) => `<li><strong>${esc(b.criterion || "Ölçüt")} (${esc(String(b.earned ?? 0))}/${esc(String(b.max ?? ""))} p):</strong> ${esc(b.note || "")}</li>`).join("")}</ul>` : ""}
        ${(res.tier !== "TAM PUAN" && part.wrongHint) ? `<div class="sn-hint-box"><strong>💡 İpucu:</strong> ${esc(part.wrongHint)}</div>` : ""}
        ${rubric}
      </div>
    `;
    renderKatexIn(fbBox);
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
        const cleanLbl = String(p.label || "").replace(/\)$/, "").trim();
        const qNum = String(q.number || "");
        const displayId = (qNum && !cleanLbl.startsWith(qNum)) ? `${qNum}.${cleanLbl}` : cleanLbl;
        cells.push(`<div class="sn-score-cell ${cls}" data-jump-part="${esc(p.id)}" title="Soru ${esc(displayId)}"><div class="sn-sc-id">${esc(displayId)}</div><div class="sn-sc-val">${sc ? e : "–"}/${p.points}</div></div>`);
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
    sb.querySelectorAll("[data-jump-part]").forEach((cell) => {
      cell.addEventListener("click", () => {
        const target = document.getElementById("part-" + cell.getAttribute("data-jump-part"));
        if (target) target.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
  }

  function renderExam() {
    const root = document.getElementById("senaryoRoot");
    if (!root || !state.exam) return;
    document.getElementById("senaryoTitle").textContent = state.exam.meta.title;
    document.getElementById("senaryoSub").textContent = state.exam.meta.subtitle || "";

    root.innerHTML = "";
    state.exam.questions.forEach((q) => {
      const card = el("section", { className: "card sn-q-card" });
      card.appendChild(el("div", { className: "sn-q-meta" }, `
        <span class="sn-q-num">SORU ${q.number}</span>
        <span class="sn-q-outcome">${esc(q.outcomeCode)}</span>
        ${q.skill ? `<span class="sn-q-skill">${esc(q.skill)}</span>` : ""}
        <span class="sn-q-pts">${q.points} Puan</span>
      `));

      // 2-Column split layout (Problem + SVG Left, Interactive Parts Right)
      const split = el("div", { className: "sn-split" });
      const left = el("div", { className: "sn-col-left" });
      left.appendChild(el("h2", { className: "sn-q-title" }, esc(q.title)));
      left.appendChild(el("div", { className: "sn-q-story" }, formatReadableStem(q.storyHtml)));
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
        const isAi = p.type === "aiEssay";
        const btn = el("button", { type: "button", className: "btn btn-primary btn-sm" }, isAi ? "🤖 Yapay Zekâ ile Değerlendir" : "✅ Kontrol Et");
        btn.addEventListener("click", async () => {
          let res;
          if (isAi) {
            btn.disabled = true;
            btn.textContent = "⏳ Değerlendiriliyor…";
            res = await gradeAiEssayAsync(p, q);
            btn.disabled = false;
            btn.textContent = "🤖 Yapay Zekâ ile Değerlendir";
            if (!res.aiError) {
              state.scores[p.id] = res;
              state.checked[p.id] = true;
              saveState();
            }
          } else {
            res = gradePart(p);
          }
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
      const scratch = el("details", { style: "margin-top:10px;font-size:.84rem;" }, '<summary style="cursor:pointer;font-weight:700;color:#475569;">✏️ Karalama Alanı (Puanlanmaz)</summary><textarea class="sn-input" rows="2" style="width:100%;margin-top:6px;font-weight:500;" placeholder="Kendi işlem notlarını buraya yazabilirsin…"></textarea>');
      card.appendChild(scratch);
      root.appendChild(card);
    });

    updateScoreboard();
    renderKatexIn(root);
  }

  async function submitAll() {
    if (!state.exam) return;
    let earned = 0, max = 0;
    const summary = {};
    const submitBtn = document.getElementById("senaryoSubmitAll");
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "⏳ Değerlendiriliyor…"; }
    for (const q of state.exam.questions) {
      for (const p of q.parts) {
        let res;
        if (p.type === "aiEssay") {
          res = await gradeAiEssayAsync(p, q);
          if (!res.aiError) {
            state.scores[p.id] = res;
            state.checked[p.id] = true;
            saveState();
          }
        } else {
          res = gradePart(p);
        }
        earned += res.earned;
        max += p.points;
        summary[`${q.number}.${String(p.label || "").replace(/\)$/, "")}`] = `${res.earned}/${p.points}`;
        const wrap = document.getElementById(`part-${p.id}`);
        if (wrap) {
          applyVisualHighlights(wrap, res);
          renderFeedback(p, wrap.querySelector(".sn-fb-box"), res);
        }
      }
    }
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "🏁 Tüm Sınavı Değerlendir ve Kaydet (100 Puan)"; }
    earned = roundHalf(earned);
    state.submitted = true;
    clearInterval(examTimerId);
    const _sb = document.getElementById("senaryoScoreboard"); if (_sb) _sb.style.display = "";
    document.querySelectorAll(".sn-part-actions, .sn-feedback, .sn-ai-rubric-box").forEach(el => { el.style.display = ""; });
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
            unitKey: state.exam.meta.unitKey || state.examId,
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

  function buildPrepSlideModels(prepData, examMeta) {
    const basePath = (examMeta && examMeta.basePath) || "";
    const metaCount = Number((examMeta && examMeta.slidesCount) || 0);

    // Native v2.4 per-slide array: prepData.slides[]
    if (Array.isArray(prepData.slides) && prepData.slides.length) {
      return prepData.slides.map((s, idx) => {
        const num = String(s.slideNumber || (idx + 1)).padStart(2, "0");
        const imgUrl = s.image || (basePath ? `data/${basePath}/img/s${num}.webp` : "");
        const hasLab = Boolean(s.lab && (s.lab.url || s.lab.embedUrl));
        const layout = s.layout || (hasLab ? "studio" : "split");
        return {
          idx,
          title: s.title || `Slayt ${idx + 1}`,
          outcomeCode: s.outcomeCode || "",
          layout,
          imgUrl,
          summaryBullets: Array.isArray(s.summaryBullets) ? s.summaryBullets : (s.summary ? [s.summary] : []),
          traps: Array.isArray(s.traps) ? s.traps : (Array.isArray(s.fatalMistakes) ? s.fatalMistakes : []),
          lab: s.lab || null,
          guidedProblem: s.guidedProblem || null,
          mission: s.mission || s.similarProblem || null
        };
      });
    }

    // Backward-compatible adapter for legacy quickFoundation[] + patterns[]
    const qfList = Array.isArray(prepData.quickFoundation) ? prepData.quickFoundation : [];
    const patterns = Array.isArray(prepData.patterns) ? prepData.patterns : (Array.isArray(prepData.topics) ? prepData.topics : []);
    const total = Math.max(metaCount, patterns.length, qfList.length, 1);
    const slides = [];
    for (let i = 0; i < total; i++) {
      const num = String(i + 1).padStart(2, "0");
      const imgUrl = basePath ? `data/${basePath}/img/s${num}.webp` : "";
      const pat = patterns.length ? patterns[Math.min(patterns.length - 1, Math.floor((i * patterns.length) / total))] : null;
      const qf = qfList.length ? qfList[Math.min(qfList.length - 1, Math.floor((i * qfList.length) / total))] : null;
      const bullets = [];
      if (qf && qf.summary) bullets.push(qf.summary);
      if (qf && Array.isArray(qf.keyRules) && qf.keyRules.length) {
        bullets.push(qf.keyRules[i % qf.keyRules.length]);
      }
      if (pat && pat.whatIsAsked) bullets.push(pat.whatIsAsked);
      const traps = (pat && Array.isArray(pat.commonTraps) && pat.commonTraps.length)
        ? pat.commonTraps.slice(0, 2)
        : (qf && Array.isArray(qf.fatalMistakes) ? qf.fatalMistakes.slice(0, 2) : []);
      slides.push({
        idx: i,
        title: (pat && pat.title) || (qf && qf.title) || `Slayt ${i + 1}`,
        outcomeCode: (pat && pat.outcomeCode) || (qf && qf.outcomeCode) || "",
        layout: "split",
        imgUrl,
        summaryBullets: bullets,
        traps,
        lab: null,
        guidedProblem: (pat && pat.guidedProblem) || null,
        mission: (pat && pat.similarProblem) || null
      });
    }
    return slides;
  }

  function renderPrepMode(prepData, examMeta) {
    const titleEl = document.getElementById("senaryoTitle");
    const subEl = document.getElementById("senaryoSub");
    const sb = document.getElementById("senaryoScoreboard");
    const modeBar = document.getElementById("senaryoExamModeBar");
    const submitBar = document.querySelector(".sn-bottom-bar");
    if (sb) sb.style.display = "none";
    if (modeBar) modeBar.style.display = "none";
    if (submitBar) submitBar.style.display = "none";
    if (titleEl) titleEl.textContent = (prepData.title || (examMeta && examMeta.title) || "Yazılı Sınav Hazırlık (4A)");
    if (subEl) subEl.textContent = prepData.subtitle || "Her slayt = 1 odaklanmış alt sayfa • Özet + Etkileşimli Laboratuvar / Görev";

    const root = document.getElementById("senaryoRoot");
    if (!root) return;
    root.innerHTML = "";

    const slides = buildPrepSlideModels(prepData, examMeta);
    const totalSlides = slides.length;
    const examKey = (examMeta && examMeta.examKey) || "prep";
    const doneKey = "jjj_prep_done_" + examKey;
    let doneMap = {};
    try { doneMap = JSON.parse(localStorage.getItem(doneKey) || "{}") || {}; } catch (_) {}
    const saveDone = () => { try { localStorage.setItem(doneKey, JSON.stringify(doneMap)); } catch (_) {} };

    // Read initial ?slide=N from URL
    const initSlideParam = Number(new URLSearchParams(window.location.search).get("slide") || "1");
    let curSlide = (Number.isFinite(initSlideParam) && initSlideParam >= 1 && initSlideParam <= totalSlides) ? (initSlideParam - 1) : 0;

    // Top Navigation Strip with Dots + Full-Body Avatar
    const navCard = el("section", { className: "card sn-q-card", style: "padding:14px 16px;" });
    navCard.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
        <span class="tag" style="background:#dbeafe;color:#1d4ed8;font-weight:800;">🎞️ Etkileşimli Hazırlık Slaytları (4A)</span>
        <span id="prepSlideCounter" style="font-weight:800;color:#0f172a;font-size:.95rem;">Slayt 1 / ${totalSlides}</span>
      </div>
      <div id="prepSlideDots" style="display:flex;gap:7px;flex-wrap:wrap;justify-content:center;"></div>
    `;
    root.appendChild(navCard);

    const stageHost = el("div", { id: "prepSlideStage" });
    root.appendChild(stageHost);

    const dotsHost = navCard.querySelector("#prepSlideDots");
    const cntEl = navCard.querySelector("#prepSlideCounter");

    const syncUrlSlide = (idx) => {
      try {
        const u = new URL(window.location.href);
        u.searchParams.set("slide", String(idx + 1));
        window.history.replaceState(null, "", u.toString());
      } catch (_) {}
    };

    const renderDots = () => {
      dotsHost.querySelectorAll("[data-prep-jump]").forEach((b, bi) => {
        const isDone = Boolean(doneMap[bi]);
        const isActive = bi === curSlide;
        b.className = isActive ? "btn btn-sm btn-primary slide-dot active" : "btn btn-sm btn-outline slide-dot";
        if (isDone && !isActive) {
          b.style.background = "#dcfce7";
          b.style.borderColor = "#16a34a";
          b.style.color = "#14532d";
        } else {
          b.style.background = "";
          b.style.borderColor = "";
          b.style.color = "";
        }
        b.textContent = isDone ? `${bi + 1} ✓` : String(bi + 1);
      });
    };

    const buildMissionCard = (slide, slideIdx) => {
      const m = slide.mission;
      const gp = slide.guidedProblem;
      const wrap = el("div", { style: "display:grid;gap:12px;" });

      if (gp) {
        const gpBox = el("div", { className: "sn-part", style: "background:#eff6ff;border-color:#bfdbfe;" });
        gpBox.innerHTML = `<h3 style="margin:0 0 8px;font-size:1.02rem;color:#1e3a8a;">🧩 Rehberli Örnek</h3>${formatReadableStem(gp.question || gp.prompt || "")}${gp.svgHtml ? `<div class="sn-q-svg" style="margin:8px 0;">${gp.svgHtml}</div>` : ""}`;
        const hints = Array.isArray(gp.hints) ? gp.hints : [];
        if (hints.length) {
          let shown = 0;
          const hintOut = el("div", { style: "display:grid;gap:6px;margin-bottom:8px;" });
          const hintBtn = el("button", { type: "button", className: "btn btn-sm btn-outline" }, `💡 İpucu Göster (0/${hints.length})`);
          hintBtn.addEventListener("click", () => {
            if (shown < hints.length) {
              const hDiv = el("div", { className: "sn-hint-box" }, `<strong>İpucu ${shown + 1}:</strong> ${esc(hints[shown])}`);
              hintOut.appendChild(hDiv);
              renderKatexIn(hDiv);
              shown++;
              hintBtn.textContent = shown < hints.length ? `💡 Sonraki İpucu (${shown}/${hints.length})` : "✅ Tüm İpuçları Açıldı";
              if (shown >= hints.length) hintBtn.disabled = true;
            }
          });
          gpBox.appendChild(hintOut);
          gpBox.appendChild(hintBtn);
        }
        const solText = gp.solution || gp.modelAnswer || gp.answer;
        if (solText) {
          gpBox.appendChild(el("details", { className: "sn-rubric", style: "margin-top:8px;" }, `<summary>✅ Adım Adım Çözümü Gör</summary><div class="sn-rubric-body" style="white-space:pre-line;">${esc(solText)}</div>`));
        }
        wrap.appendChild(gpBox);
      }

      if (m) {
        const spBox = el("div", { className: "sn-part", style: "background:#f0fdf4;border-color:#86efac;" });
        spBox.innerHTML = `<h3 style="margin:0 0 8px;font-size:1.03rem;color:#14532d;">🎯 Anlama Görevi (Slayt ${slideIdx + 1})</h3>${formatReadableStem(m.question || m.prompt || "")}`;

        const fb = el("div", { style: "margin-top:8px;font-size:.92rem;" });
        const markSolved = (msg) => {
          doneMap[slideIdx] = true;
          saveDone();
          renderDots();
          fb.innerHTML = `<div class="sn-feedback sn-badge-full">🎉 ${esc(msg || "Harika! Bu slaytın hedefini başardın.")}</div>`;
          renderKatexIn(fb);
          if (window.JJJFx && JJJFx.avatar) JJJFx.avatar.react("ecstatic");
        };

        if (Array.isArray(m.options) && m.options.length) {
          const modeRow = el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;" });
          const arcadeHost = el("div", { style: "display:none;margin-top:8px;" });
          if (window.JJJArcade && window.JJJArcade.mount) {
            const playBtn = el("button", { type: "button", className: "btn btn-sm btn-primary", style: "background:linear-gradient(135deg,#6366f1,#2563eb);border:none;" }, "🎮 60 FPS Oyun Modunda Çöz");
            let playing = false;
            playBtn.addEventListener("click", () => {
              playing = !playing;
              arcadeHost.style.display = playing ? "block" : "none";
              optsBox.style.display = playing ? "none" : "grid";
              playBtn.textContent = playing ? "📋 Klasik Seçeneklere Dön" : "🎮 60 FPS Oyun Modunda Çöz";
              if (playing) {
                const exp = m.answer ?? m.expected ?? m.options[0];
                const dist = m.options.filter((o) => norm(o) !== norm(exp));
                window.JJJArcade.mount(arcadeHost, {
                  mode: m.gameType || "arcade-shooter",
                  questions: [{ prompt: (m.question || m.prompt || "").replace(/\$/g, ""), answer: exp, distractors: dist }],
                  onComplete: () => markSolved(m.explanation || "60 FPS oyun görevini başarıyla tamamladın!")
                });
              }
            });
            modeRow.appendChild(playBtn);
            spBox.appendChild(modeRow);
            spBox.appendChild(arcadeHost);
          }
          const optsBox = el("div", { style: "display:grid;gap:8px;margin-top:8px;" });
          shuffleArr(m.options).forEach((optTxt) => {
            const ob = el("button", { type: "button", className: "sn-tile sn-tile-text", style: "width:100%;padding:10px 12px;" }, esc(optTxt));
            ob.addEventListener("click", () => {
              const exp = m.answer ?? m.expected ?? "";
              if (norm(optTxt) === norm(exp)) {
                markSolved(m.explanation || "Doğru seçim! Slayt tamamlandı.");
              } else {
                fb.innerHTML = `<div class="sn-feedback sn-badge-partial"><div class="sn-hint-box"><strong>💡 İpucu:</strong> ${esc(m.hint || "Slayttaki kuralı tekrar inceleyip dene.")}</div></div>`;
                renderKatexIn(fb);
                if (window.JJJFx && JJJFx.avatar) JJJFx.avatar.react("angry");
              }
            });
            optsBox.appendChild(ob);
          });
          spBox.appendChild(optsBox);
        } else {
          const row = el("div", { className: "sn-num-row", style: "margin-top:8px;" });
          const inp = el("input", { type: "text", className: "sn-input", placeholder: "Yanıtını yaz…", style: "flex:1;min-width:160px;" });
          const chk = el("button", { type: "button", className: "btn btn-sm btn-success" }, "✅ Kontrol Et");
          chk.addEventListener("click", () => {
            const val = normText(inp.value);
            const expectedRaw = String(m.answer ?? m.expected ?? m.modelAnswer ?? "");
            const exp = normText(expectedRaw);
            if (!val) { fb.innerHTML = `<div class="sn-hint-box">Lütfen önce yanıtını yaz.</div>`; return; }
            const numVal = parseNum(val), numExp = parseNum(expectedRaw);
            const numMatch = !Number.isNaN(numVal) && !Number.isNaN(numExp) && Math.abs(numVal - numExp) <= 0.1;
            if (numMatch || (exp && (val === exp || val.includes(exp)))) {
              markSolved(m.explanation || "Doğru yanıt! Slayt tamamlandı.");
            } else {
              fb.innerHTML = `<div class="sn-feedback sn-badge-partial">${m.hint ? `<div class="sn-hint-box"><strong>💡 İpucu:</strong> ${esc(m.hint)}</div>` : ""}${expectedRaw ? `<details class="sn-rubric"><summary>Doğru Yanıtı Gör</summary><div class="sn-rubric-body" style="white-space:pre-line;">${esc(expectedRaw)} ${m.explanation ? "— " + esc(m.explanation) : ""}</div></details>` : ""}</div>`;
              renderKatexIn(fb);
              if (window.JJJFx && JJJFx.avatar) JJJFx.avatar.react("angry");
            }
          });
          row.appendChild(inp);
          row.appendChild(chk);
          spBox.appendChild(row);
        }
        spBox.appendChild(fb);
        wrap.appendChild(spBox);
      } else {
        const doneBtn = el("button", { type: "button", className: "btn btn-success btn-sm" }, doneMap[slideIdx] ? "✅ Bu Slayt Tamamlandı" : "✔️ Bu Slaytı Anladım (İşaretle)");
        doneBtn.addEventListener("click", () => {
          doneMap[slideIdx] = true;
          saveDone();
          renderDots();
          doneBtn.textContent = "✅ Bu Slayt Tamamlandı";
          if (window.JJJFx && JJJFx.avatar) JJJFx.avatar.react("happy");
        });
        wrap.appendChild(doneBtn);
      }
      return wrap;
    };

    const renderCurrentSlide = () => {
      const slide = slides[curSlide];
      syncUrlSlide(curSlide);
      const doneCount = Object.keys(doneMap).filter((k) => doneMap[k]).length;
      cntEl.textContent = `Slayt ${curSlide + 1} / ${totalSlides} • Tamamlanan: ${doneCount}/${totalSlides}`;
      renderDots();

      stageHost.innerHTML = "";
      const card = el("section", { className: "card sn-q-card" });
      card.appendChild(el("div", { className: "sn-q-meta" }, `
        <span class="sn-q-num">SLAYT ${curSlide + 1}</span>
        ${slide.outcomeCode ? `<span class="sn-q-outcome">${esc(slide.outcomeCode)}</span>` : ""}
        <span class="sn-q-pts" style="background:#dbeafe;color:#1d4ed8;">${slide.layout === "studio" ? "🔬 Stüdyo Modu" : slide.layout === "focus" ? "🎮 Odak Modu" : "📖 Bölünmüş Sahne"}</span>
      `));
      card.appendChild(el("h2", { className: "sn-q-title", style: "margin-bottom:12px;" }, esc(slide.title)));

      const imgBlock = el("div", {});
      if (slide.imgUrl) {
        const box = el("div", { className: "slide-img-box", style: "cursor:zoom-in;" });
        const im = el("img", { src: slide.imgUrl, alt: `Slayt ${curSlide + 1}`, loading: "lazy", style: "width:100%;height:auto;border-radius:12px;display:block;" });
        im.addEventListener("click", () => {
          if (window.JJJFx && JJJFx.openZoom) JJJFx.openZoom(slide.imgUrl, `Slayt ${curSlide + 1}`);
        });
        box.appendChild(im);
        imgBlock.appendChild(box);
      }
      if (slide.summaryBullets.length) {
        imgBlock.appendChild(el("div", { className: "sn-prep-summary-box" }, `
          <strong style="color:#1e3a8a;">📌 Kısa ve Net Özet</strong>
          <ul>${slide.summaryBullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
        `));
      }
      if (slide.traps.length) {
        imgBlock.appendChild(el("div", { className: "sn-prep-trap-box" }, `
          <strong>⚠️ Dikkat Edilecek Tuzaklar</strong>
          <ul style="margin:6px 0 0;padding-left:18px;">${slide.traps.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
        `));
      }

      const missionBlock = buildMissionCard(slide, curSlide);

      if (slide.layout === "studio" && slide.lab && (slide.lab.url || slide.lab.embedUrl)) {
        const grid = el("div", { className: "jjj-layout-studio" });
        const leftCol = el("div", { style: "display:grid;gap:12px;" });
        leftCol.appendChild(imgBlock);
        leftCol.appendChild(missionBlock);
        const rightCol = el("div", { className: "card", style: "padding:10px;min-height:460px;display:flex;flex-direction:column;" });
        const labUrl = slide.lab.embedUrl || slide.lab.url;
        rightCol.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="color:#0f172a;">🔬 ${esc(slide.lab.title || "Sanal Laboratuvar")}</strong>
            <a href="${esc(labUrl)}" target="_blank" rel="noopener" class="btn btn-sm btn-outline">↗️ Yeni Sekmede Aç</a>
          </div>
          <iframe src="${esc(labUrl)}" title="${esc(slide.lab.title || "Laboratuvar")}" style="width:100%;flex:1;min-height:420px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;" allowfullscreen loading="lazy"></iframe>
        `;
        grid.appendChild(leftCol);
        grid.appendChild(rightCol);
        card.appendChild(grid);
      } else if (slide.layout === "focus") {
        const det = el("details", { open: "", style: "margin-bottom:12px;" });
        det.appendChild(el("summary", { style: "cursor:pointer;font-weight:800;color:#1d4ed8;margin-bottom:8px;" }, "🖼️ Slayt Görseli ve Özeti (Gizle / Göster)"));
        det.appendChild(imgBlock);
        card.appendChild(det);
        card.appendChild(missionBlock);
      } else {
        const grid = el("div", { className: "jjj-layout-split" });
        grid.appendChild(imgBlock);
        grid.appendChild(missionBlock);
        card.appendChild(grid);
      }

      // Bottom Prev / Next / Go to 4B bar
      const footer = el("div", { style: "display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:16px;padding-top:12px;border-top:1px solid #e2e8f0;" });
      const prevBtn = el("button", { type: "button", className: "btn btn-outline btn-sm" }, "← Önceki Slayt");
      prevBtn.disabled = curSlide === 0;
      prevBtn.addEventListener("click", () => { if (curSlide > 0) { curSlide--; renderCurrentSlide(); window.scrollTo({ top: 0, behavior: "smooth" }); } });

      const nextBtn = curSlide < totalSlides - 1
        ? el("button", { type: "button", className: "btn btn-primary btn-sm" }, "Sonraki Slayt →")
        : (examMeta && examMeta.examFile
          ? el("a", { className: "btn btn-warning btn-sm", href: `senaryo.html?mode=exam&exam=${encodeURIComponent(examMeta.examKey)}`, style: "background:linear-gradient(135deg,#d97706,#b45309);color:#fff;border:none;padding:9px 18px;" }, "🚀 Hazırım! 100 Puanlık Yazılı Sınavına Geç (4B)")
          : el("button", { type: "button", className: "btn btn-primary btn-sm", disabled: "true" }, "✅ Son Slayt"));

      if (curSlide < totalSlides - 1) {
        nextBtn.addEventListener("click", () => { curSlide++; renderCurrentSlide(); window.scrollTo({ top: 0, behavior: "smooth" }); });
      }
      footer.appendChild(prevBtn);
      footer.appendChild(nextBtn);
      card.appendChild(footer);
      stageHost.appendChild(card);

      renderKatexIn(stageHost);
      requestAnimationFrame(() => {
        if (window.JJJFx && JJJFx.avatar) JJJFx.avatar.moveTo(dotsHost, curSlide);
      });
    };

    for (let i = 0; i < totalSlides; i++) {
      const db = el("button", { type: "button", className: "btn btn-sm btn-outline slide-dot", "data-prep-jump": String(i) }, String(i + 1));
      db.addEventListener("click", () => { curSlide = i; renderCurrentSlide(); });
      dotsHost.appendChild(db);
    }
    renderCurrentSlide();
  }

  function setupRealVsGuidedBar() {
    const bar = document.getElementById("senaryoExamModeBar");
    if (!bar) return;
    bar.style.display = "flex";
    const fmtTime = (sec) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
    const applyModeUI = () => {
      const isReal = examModeType === "real" && !state.submitted;
      document.querySelectorAll(".sn-part-actions").forEach(el => { el.style.display = isReal ? "none" : "flex"; });
      document.querySelectorAll(".sn-feedback, .sn-ai-rubric-box").forEach(el => { el.style.display = isReal ? "none" : ""; });
      const sb = document.getElementById("senaryoScoreboard");
      if (sb) sb.style.display = isReal ? "none" : "";
    };
    const renderBar = () => {
      bar.innerHTML = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <button type="button" id="btnModeGuided" class="btn btn-sm ${examModeType === "guided" ? "btn-primary" : "btn-outline"}" style="color:#fff;border-color:rgba(255,255,255,0.35);">🧭 Rehberli Mod (Anlık Kontrol)</button>
          <button type="button" id="btnModeReal" class="btn btn-sm ${examModeType === "real" ? "btn-warning" : "btn-outline"}" style="${examModeType === "real" ? "background:#f59e0b;color:#0f172a;font-weight:800;" : "color:#fff;border-color:rgba(255,255,255,0.35);"}">🎯 Gerçek Sınav Modu (40 dk • İpuçsuz)</button>
        </div>
        <div id="senaryoTimerBadge" style="font-weight:900;font-size:1rem;color:${examModeType === "real" ? "#fde047" : "#94a3b8"};">⏱️ ${fmtTime(examTimerSec)}</div>
      `;
      bar.querySelector("#btnModeGuided").addEventListener("click", () => {
        examModeType = "guided";
        clearInterval(examTimerId);
        renderBar();
        applyModeUI();
      });
      bar.querySelector("#btnModeReal").addEventListener("click", () => {
        examModeType = "real";
        clearInterval(examTimerId);
        examTimerId = setInterval(() => {
          if (state.submitted) { clearInterval(examTimerId); return; }
          if (examTimerSec > 0) {
            examTimerSec--;
            const tb = document.getElementById("senaryoTimerBadge");
            if (tb) tb.textContent = "⏱️ " + fmtTime(examTimerSec);
          } else {
            clearInterval(examTimerId);
            submitAll();
          }
        }, 1000);
        renderBar();
        applyModeUI();
      });
    };
    renderBar();
    setTimeout(applyModeUI, 60);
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
        document.documentElement.dataset.examLocked = "1";
        state.exam = normalizeExamBase(await er.json(), ex);
        renderExam();
        setupRealVsGuidedBar();
        renderKatexIn(document.getElementById("senaryoRoot"));
      } else {
        state.examId = legacyId || "G9-BIY-D1Y2-SENARYO";
        loadState();
        const res = await fetch(`data/${state.examId}.json?v=${Date.now()}`);
        if (!res.ok) throw new Error("Sınav dosyası bulunamadı: " + state.examId);
        document.documentElement.dataset.examLocked = "1";
        state.exam = normalizeExamBase(await res.json(), null);
        renderExam();
        setupRealVsGuidedBar();
        renderKatexIn(document.getElementById("senaryoRoot"));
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
