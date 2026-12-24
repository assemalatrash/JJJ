/**
 * JJJ Platform — Interactive Senaryo Exam Engine (v5.7.0)
 * Supports open-ended Turkish Ministry Senaryo-style assessments (0% MCQ):
 *  - numeric          : Chained numeric calculation + optional unit selector (auto-graded)
 *  - tableFill        : Interactive dropdown / numeric cells (cell-by-cell partial credit)
 *  - graphPlot        : Touch/Click SVG coordinate plotter with live line + area shading (auto-graded)
 *  - keywordReasoning : Open-ended justification + quick chips + concept-group auto-rubric (TAM/KISMİ/SIFIR)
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
    examId: "G10-FIZ-U2-SENARYO-1"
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

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function storageKey() {
    return "jjj_senaryo_" + state.examId;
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

  function normalizeText(s) {
    return String(s || "")
      .toLocaleLowerCase("tr-TR")
      .replace(/[.,;:!?()[\]{}"'“”‘’]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function parseTrNum(val) {
    if (val === null || val === undefined) return NaN;
    const cleaned = String(val).trim().replace(/\s+/g, "").replace(",", ".");
    if (cleaned === "") return NaN;
    return Number(cleaned);
  }

  // ---------------------------------------------------------------------------
  // AUTO-GRADERS FOR ALL 4 INTERACTIVE TYPES
  // ---------------------------------------------------------------------------
  function gradeNumeric(part) {
    const ans = state.answers[part.id] || {};
    const num = parseTrNum(ans.value);
    const tol = part.tolerance ?? 0.5;
    const maxPts = part.points;
    if (Number.isNaN(num)) {
      return { earned: 0, max: maxPts, tier: "SIFIR PUAN", feedback: "Sayısal değer girilmedi." };
    }
    const numOk = Math.abs(num - part.answer) <= tol;
    const needUnit = Array.isArray(part.units) && part.units.length > 0 && part.unitAnswer;
    const unitOk = !needUnit || (ans.unit === part.unitAnswer);

    if (numOk && unitOk) {
      return { earned: maxPts, max: maxPts, tier: "TAM PUAN", feedback: `Harika! Doğru sonuç: ${part.answer}${part.unitAnswer ? " " + part.unitAnswer : ""}.` };
    }
    if (numOk && !unitOk) {
      const partial = Math.max(1, Math.round(maxPts * 0.75 * 2) / 2);
      return { earned: partial, max: maxPts, tier: "KISMİ PUAN", feedback: `Sayısal değer doğru (${part.answer}), ancak birim "${part.unitAnswer}" olmalıydı.` };
    }
    return { earned: 0, max: maxPts, tier: "SIFIR PUAN", feedback: `Beklenen cevap: ${part.answer}${part.unitAnswer ? " " + part.unitAnswer : ""}.` };
  }

  function gradeTableFill(part) {
    const ans = state.answers[part.id] || {};
    const maxPts = part.points;
    const cells = part.cells || [];
    let correct = 0;
    const details = {};

    cells.forEach((cell) => {
      const userVal = ans[cell.key];
      let ok = false;
      if (cell.inputType === "number") {
        const n = parseTrNum(userVal);
        ok = !Number.isNaN(n) && Math.abs(n - cell.answer) <= (cell.tolerance ?? 0.2);
      } else {
        ok = normalizeText(userVal) === normalizeText(cell.answer);
      }
      details[cell.key] = ok;
      if (ok) correct++;
    });

    const earned = cells.length ? Math.round((correct / cells.length) * maxPts * 2) / 2 : 0;
    const tier = correct === cells.length ? "TAM PUAN" : correct > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned,
      max: maxPts,
      tier,
      details,
      feedback: `${cells.length} hücreden ${correct} tanesi doğru (${earned}/${maxPts} puan).`
    };
  }

  function gradeGraphPlot(part) {
    const pts = (state.answers[part.id] && state.answers[part.id].points) || [];
    const target = part.targetPoints || [];
    const maxPts = part.points;
    if (!pts.length) {
      return { earned: 0, max: maxPts, tier: "SIFIR PUAN", matched: [], feedback: "Grafik üzerine henüz nokta işaretlenmedi." };
    }
    const tolX = part.tolX ?? 0.6;
    const tolY = part.tolY ?? 2.5;
    let matchedCount = 0;
    const matched = target.map((tp) => {
      const hit = pts.some((up) => Math.abs(up.x - tp.x) <= tolX && Math.abs(up.y - tp.y) <= tolY);
      if (hit) matchedCount++;
      return hit;
    });

    // Penalize extra stray points lightly if more than target + 1
    const extraPenalty = Math.max(0, pts.length - target.length - 1) * 0.1;
    const ratio = Math.max(0, (matchedCount / target.length) - extraPenalty);
    const earned = Math.round(ratio * maxPts * 2) / 2;
    const tier = matchedCount === target.length && extraPenalty === 0 ? "TAM PUAN" : earned > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned,
      max: maxPts,
      tier,
      matched,
      feedback: `${target.length} kritik noktadan ${matchedCount} tanesi doğru işaretlendi (${earned}/${maxPts} puan).`
    };
  }

  function gradeKeywordReasoning(part) {
    const raw = (state.answers[part.id] && state.answers[part.id].text) || "";
    const text = normalizeText(raw);
    const maxPts = part.points;
    const groups = part.conceptGroups || [];
    if (!text) {
      return { earned: 0, max: maxPts, tier: "SIFIR PUAN", matchedGroups: [], feedback: "Açıklama metni boş bırakıldı." };
    }
    let earned = 0;
    const matchedGroups = groups.map((g) => {
      const hit = (g.keywords || []).some((kw) => text.includes(normalizeText(kw)));
      if (hit) earned += g.points;
      return { label: g.label, hit, points: g.points };
    });
    earned = Math.min(maxPts, Math.round(earned * 2) / 2);
    const tier = earned >= maxPts ? "TAM PUAN" : earned > 0 ? "KISMİ PUAN" : "SIFIR PUAN";
    return {
      earned,
      max: maxPts,
      tier,
      matchedGroups,
      feedback: `Kavram rubriğinden otomatik hesaplanan puan: ${earned}/${maxPts}.`
    };
  }

  function gradePart(part) {
    let res;
    if (part.type === "numeric") res = gradeNumeric(part);
    else if (part.type === "tableFill") res = gradeTableFill(part);
    else if (part.type === "graphPlot") res = gradeGraphPlot(part);
    else res = gradeKeywordReasoning(part);

    state.scores[part.id] = res;
    state.checked[part.id] = true;
    saveState();
    return res;
  }

  // ---------------------------------------------------------------------------
  // INTERACTIVE SVG GRAPH PLOTTER
  // ---------------------------------------------------------------------------
  function buildGraphPlotter(part, container) {
    const cfg = part.graph || {};
    const xMin = cfg.xMin ?? 0, xMax = cfg.xMax ?? 14, xStep = cfg.xStep ?? 2;
    const yMin = cfg.yMin ?? -10, yMax = cfg.yMax ?? 20, yStep = cfg.yStep ?? 10;
    const W = 600, H = 260, padL = 56, padR = 26, padT = 26, padB = 40;
    const plotW = W - padL - padR, plotH = H - padT - padB;

    const toPxX = (x) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
    const toPxY = (y) => padT + ((yMax - y) / (yMax - yMin)) * plotH;
    const fromPxX = (px) => xMin + ((px - padL) / plotW) * (xMax - xMin);
    const fromPxY = (py) => yMax - ((py - padT) / plotH) * (yMax - yMin);

    const snapX = (v) => Math.round(v / (cfg.snapX ?? 1)) * (cfg.snapX ?? 1);
    const snapY = (v) => Math.round(v / (cfg.snapY ?? 5)) * (cfg.snapY ?? 5);

    if (!state.answers[part.id]) state.answers[part.id] = { points: [], showModel: false };

    const svgNS = "http://www.w3.org/2000/svg";
    const svgWrap = el("div", { className: "sn-graph-wrap" });
    const toolbar = el("div", { className: "sn-graph-toolbar" });
    const infoSpan = el("span", { className: "sn-graph-info" });
    const undoBtn = el("button", { type: "button", className: "btn btn-sm btn-outline" }, "↩️ Son Noktayı Sil");
    const clearBtn = el("button", { type: "button", className: "btn btn-sm btn-outline" }, "🗑️ Temizle");
    const modelBtn = el("button", { type: "button", className: "btn btn-sm btn-outline" }, "👁️ Örnek Grafiği Göster");

    toolbar.appendChild(undoBtn);
    toolbar.appendChild(clearBtn);
    toolbar.appendChild(modelBtn);
    toolbar.appendChild(infoSpan);

    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("class", "sn-graph-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", part.prompt || "Etkileşimli grafik çizim alanı");

    function renderSvg() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      const add = (tag, attrs, text) => {
        const n = document.createElementNS(svgNS, tag);
        for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
        if (text !== undefined) n.textContent = text;
        svg.appendChild(n);
        return n;
      };

      add("rect", { x: 0, y: 0, width: W, height: H, rx: 12, fill: "#f8fafc", stroke: "#cbd5e1" });

      // Grid lines
      for (let x = xMin; x <= xMax + 0.001; x += xStep) {
        const px = toPxX(x);
        add("line", { x1: px, y1: padT, x2: px, y2: H - padB, stroke: "#e2e8f0", "stroke-width": 1 });
        add("text", { x: px, y: toPxY(0) + 16 > H - 8 ? H - 8 : toPxY(0) + 16, "text-anchor": "middle", fill: "#475569", "font-size": 11, "font-weight": 700 }, String(Number(x.toFixed(1))));
      }
      for (let y = yMin; y <= yMax + 0.001; y += yStep) {
        const py = toPxY(y);
        add("line", { x1: padL, y1: py, x2: W - padR, y2: py, stroke: "#e2e8f0", "stroke-width": 1 });
        add("text", { x: padL - 8, y: py + 4, "text-anchor": "end", fill: "#475569", "font-size": 11, "font-weight": 700 }, String(Number(y.toFixed(1))));
      }

      // Main axes
      const zeroY = toPxY(Math.max(yMin, Math.min(yMax, 0)));
      const zeroX = toPxX(Math.max(xMin, Math.min(xMax, 0)));
      add("line", { x1: padL, y1: zeroY, x2: W - padR + 8, y2: zeroY, stroke: "#0f172a", "stroke-width": 2.4 });
      add("line", { x1: zeroX, y1: padT - 8, x2: zeroX, y2: H - padB, stroke: "#0f172a", "stroke-width": 2.4 });
      add("text", { x: W - padR, y: zeroY - 8, "text-anchor": "end", fill: "#0f172a", "font-size": 12, "font-weight": 800 }, cfg.xLabel || "x (m)");
      add("text", { x: padL + 6, y: padT - 10, fill: "#0f172a", "font-size": 12, "font-weight": 800 }, cfg.yLabel || "F (N)");

      // Optional model graph overlay
      const ans = state.answers[part.id];
      if (ans.showModel && (part.targetPoints || []).length >= 2) {
        const tp = part.targetPoints;
        const pathD = tp.map((p, i) => `${i === 0 ? "M" : "L"}${toPxX(p.x)},${toPxY(p.y)}`).join(" ");
        add("path", { d: pathD, fill: "none", stroke: "#10b981", "stroke-width": 3, "stroke-dasharray": "7 5", opacity: 0.9 });
        tp.forEach((p) => {
          add("circle", { cx: toPxX(p.x), cy: toPxY(p.y), r: 5, fill: "#10b981", stroke: "#fff", "stroke-width": 1.5 });
        });
      }

      // User plotted segments + shaded area under F-x
      const pts = ans.points || [];
      if (pts.length >= 2) {
        const areaD = `M${toPxX(pts[0].x)},${zeroY} ` +
          pts.map((p) => `L${toPxX(p.x)},${toPxY(p.y)}`).join(" ") +
          ` L${toPxX(pts[pts.length - 1].x)},${zeroY} Z`;
        add("path", { d: areaD, fill: "#38bdf8", "fill-opacity": 0.28, stroke: "none" });
        const lineD = pts.map((p, i) => `${i === 0 ? "M" : "L"}${toPxX(p.x)},${toPxY(p.y)}`).join(" ");
        add("path", { d: lineD, fill: "none", stroke: "#0284c7", "stroke-width": 3.5, "stroke-linecap": "round", "stroke-linejoin": "round" });
      }
      pts.forEach((p, idx) => {
        const cx = toPxX(p.x), cy = toPxY(p.y);
        add("circle", { cx, cy, r: 7, fill: "#2563eb", stroke: "#ffffff", "stroke-width": 2.2 });
        add("text", { x: cx, y: cy - 11, "text-anchor": "middle", fill: "#1e3a8a", "font-size": 11, "font-weight": 800 }, `(${p.x}, ${p.y})`);
      });

      infoSpan.textContent = `İşaretlenen nokta: ${pts.length} / ${(part.targetPoints || []).length}`;
    }

    svg.addEventListener("pointerdown", (ev) => {
      const rect = svg.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / rect.width) * W;
      const py = ((ev.clientY - rect.top) / rect.height) * H;
      if (px < padL - 10 || px > W - padR + 10 || py < padT - 10 || py > H - padB + 10) return;
      const rx = Math.max(xMin, Math.min(xMax, snapX(fromPxX(px))));
      const ry = Math.max(yMin, Math.min(yMax, snapY(fromPxY(py))));
      state.answers[part.id].points.push({ x: rx, y: ry });
      saveState();
      renderSvg();
    });

    undoBtn.addEventListener("click", () => {
      state.answers[part.id].points.pop();
      saveState();
      renderSvg();
    });
    clearBtn.addEventListener("click", () => {
      state.answers[part.id].points = [];
      saveState();
      renderSvg();
    });
    modelBtn.addEventListener("click", () => {
      state.answers[part.id].showModel = !state.answers[part.id].showModel;
      modelBtn.textContent = state.answers[part.id].showModel ? "🙈 Örnek Grafiği Gizle" : "👁️ Örnek Grafiği Göster";
      renderSvg();
    });

    svgWrap.appendChild(toolbar);
    svgWrap.appendChild(svg);
    svgWrap.appendChild(el("div", { className: "sn-hint-note" }, "💡 Grafik üzerinde ilgili noktalara dokunarak/tıklayarak sırayla işaretleyin. Çizgiler ve alan otomatik oluşur."));
    container.appendChild(svgWrap);
    renderSvg();
  }

  // ---------------------------------------------------------------------------
  // RENDERING THE EXAM
  // ---------------------------------------------------------------------------
  function tierBadgeClass(tier) {
    if (tier === "TAM PUAN") return "sn-badge-full";
    if (tier === "KISMİ PUAN") return "sn-badge-partial";
    return "sn-badge-zero";
  }

  function updateScoreboard() {
    const sb = document.getElementById("senaryoScoreboard");
    if (!sb || !state.exam) return;
    let totalEarned = 0, totalMax = 0;
    const cells = [];

    state.exam.questions.forEach((q) => {
      q.parts.forEach((p) => {
        totalMax += p.points;
        const sc = state.scores[p.id];
        const e = sc ? sc.earned : 0;
        totalEarned += e;
        const cls = sc ? (e >= p.points ? "is-full" : e > 0 ? "is-part" : "is-zero") : "";
        cells.push(`<div class="sn-score-cell ${cls}"><div class="sn-sc-id">${esc(p.label)}</div><div class="sn-sc-val">${sc ? e : "–"}/${p.points}</div></div>`);
      });
    });

    totalEarned = Math.round(totalEarned * 2) / 2;
    sb.innerHTML = `
      <div class="sn-sb-top">
        <div><strong>PUANLAMA TABLOSU</strong> <span class="sn-muted">(Otomatik Kısmi Puanlı)</span></div>
        <div class="sn-sb-total">${totalEarned} <span>/ ${totalMax} Puan</span></div>
      </div>
      <div class="sn-sb-grid">${cells.join("")}</div>
    `;
  }

  function renderFeedback(part, fbBox, res) {
    if (!res) { fbBox.innerHTML = ""; return; }
    let extra = "";
    if (res.matchedGroups && res.matchedGroups.length) {
      extra = `<div class="sn-kw-list">` + res.matchedGroups.map((g) =>
        `<span class="sn-kw-pill ${g.hit ? "ok" : "miss"}">${g.hit ? "✅" : "○"} ${esc(g.label)} (${g.hit ? g.points : 0}/${g.points}p)</span>`
      ).join("") + `</div>`;
    }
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
      <div class="sn-feedback ${tierBadgeClass(res.tier)}">
        <div class="sn-fb-head">
          <span class="sn-badge ${tierBadgeClass(res.tier)}">${esc(res.tier)}</span>
          <strong>${res.earned} / ${res.max} Puan</strong>
        </div>
        <p>${esc(res.feedback)}</p>
        ${extra}
        ${rubric}
      </div>
    `;
  }

  function renderPart(part) {
    const wrap = el("div", { className: "sn-part", id: `part-${part.id}` });
    wrap.appendChild(el("div", { className: "sn-part-head" }, `
      <span class="sn-part-label">${esc(part.label)}</span>
      <span class="sn-part-prompt">${part.prompt}</span>
      <span class="sn-part-pts">${part.points} Puan</span>
    `));

    const body = el("div", { className: "sn-part-body" });
    wrap.appendChild(body);
    const fbBox = el("div", { className: "sn-fb-box" });

    if (part.type === "numeric") {
      if (!state.answers[part.id]) state.answers[part.id] = { value: "", unit: (part.units && part.units[0]) || "" };
      const row = el("div", { className: "sn-num-row" });
      const inp = el("input", {
        type: "text", inputmode: "decimal", className: "sn-input",
        placeholder: "Sayısal sonuç…", value: state.answers[part.id].value || ""
      });
      inp.addEventListener("input", () => { state.answers[part.id].value = inp.value; saveState(); });
      row.appendChild(inp);

      if (Array.isArray(part.units) && part.units.length) {
        const sel = el("select", { className: "sn-select" });
        part.units.forEach((u) => {
          const opt = el("option", { value: u }, u);
          if (state.answers[part.id].unit === u) opt.selected = true;
          sel.appendChild(opt);
        });
        sel.addEventListener("change", () => { state.answers[part.id].unit = sel.value; saveState(); });
        row.appendChild(sel);
      }
      body.appendChild(row);
    } else if (part.type === "tableFill") {
      if (!state.answers[part.id]) state.answers[part.id] = {};
      const cellMap = {};
      (part.cells || []).forEach((c) => { cellMap[c.key] = c; });
      const tblWrap = el("div", { className: "sn-table-wrap" });
      const tbl = el("table", { className: "sn-table" });
      const thead = el("thead");
      const thr = el("tr");
      (part.headers || []).forEach((h) => thr.appendChild(el("th", {}, esc(h))));
      thead.appendChild(thr);
      tbl.appendChild(thead);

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
              sel.appendChild(el("option", { value: "" }, "Seçiniz…"));
              (c.options || []).forEach((optTxt) => {
                const opt = el("option", { value: optTxt }, optTxt);
                if (state.answers[part.id][c.key] === optTxt) opt.selected = true;
                sel.appendChild(opt);
              });
              sel.addEventListener("change", () => { state.answers[part.id][c.key] = sel.value; saveState(); });
              td.appendChild(sel);
            } else {
              const inp = el("input", {
                type: "text", inputmode: "decimal", className: "sn-input sn-table-ctrl",
                placeholder: c.placeholder || "?", value: state.answers[part.id][c.key] || ""
              });
              inp.addEventListener("input", () => { state.answers[part.id][c.key] = inp.value; saveState(); });
              td.appendChild(inp);
            }
            tr.appendChild(td);
          } else {
            tr.appendChild(el("td", {}, esc(val)));
          }
        });
        tbody.appendChild(tr);
      });
      tbl.appendChild(tbody);
      tblWrap.appendChild(tbl);
      body.appendChild(tblWrap);
    } else if (part.type === "graphPlot") {
      buildGraphPlotter(part, body);
    } else if (part.type === "keywordReasoning") {
      if (!state.answers[part.id]) state.answers[part.id] = { text: "" };
      if (Array.isArray(part.quickChips) && part.quickChips.length) {
        const chips = el("div", { className: "sn-chips" });
        chips.appendChild(el("span", { className: "sn-chip-label" }, "Hızlı kavram ekle:"));
        part.quickChips.forEach((txt) => {
          const b = el("button", { type: "button", className: "sn-chip" }, `+ ${txt}`);
          b.addEventListener("click", () => {
            const ta = wrap.querySelector("textarea");
            ta.value = (ta.value ? ta.value + " " : "") + txt;
            state.answers[part.id].text = ta.value;
            saveState();
          });
          chips.appendChild(b);
        });
        body.appendChild(chips);
      }
      const ta = el("textarea", {
        className: "sn-textarea", rows: "3",
        placeholder: part.placeholder || "Gerekçenizi ve fiziksel açıklamanızı buraya yazınız…"
      });
      ta.value = state.answers[part.id].text || "";
      ta.addEventListener("input", () => { state.answers[part.id].text = ta.value; saveState(); });
      body.appendChild(ta);
    }

    const actions = el("div", { className: "sn-part-actions" });
    const checkBtn = el("button", { type: "button", className: "btn btn-primary btn-sm" }, "✅ Bu Bölümü Değerlendir");
    checkBtn.addEventListener("click", () => {
      const res = gradePart(part);
      highlightTableCells(wrap, res);
      renderFeedback(part, fbBox, res);
      updateScoreboard();
    });
    actions.appendChild(checkBtn);
    wrap.appendChild(actions);
    wrap.appendChild(fbBox);

    if (state.checked[part.id] && state.scores[part.id]) {
      highlightTableCells(wrap, state.scores[part.id]);
      renderFeedback(part, fbBox, state.scores[part.id]);
    }
    return wrap;
  }

  function highlightTableCells(wrap, res) {
    if (!res || !res.details) return;
    wrap.querySelectorAll("[data-cell-key]").forEach((td) => {
      const k = td.getAttribute("data-cell-key");
      td.classList.remove("cell-ok", "cell-bad");
      if (k in res.details) td.classList.add(res.details[k] ? "cell-ok" : "cell-bad");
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
        <span class="sn-q-skill">${esc(q.skill || "")}</span>
        <span class="sn-q-pts">${q.points} Puan</span>
      `));
      card.appendChild(el("h2", { className: "sn-q-title" }, esc(q.title)));
      card.appendChild(el("div", { className: "sn-q-story" }, q.storyHtml));
      if (q.svgHtml) {
        const fig = el("div", { className: "sn-q-svg" }, q.svgHtml);
        card.appendChild(fig);
      }
      q.parts.forEach((p) => card.appendChild(renderPart(p)));
      root.appendChild(card);
    });

    updateScoreboard();
    if (window.renderMathInElement) {
      try {
        window.renderMathInElement(root, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false
        });
      } catch (_) {}
    }
  }

  async function submitAll() {
    if (!state.exam) return;
    let totalEarned = 0, totalMax = 0;
    const summary = {};
    state.exam.questions.forEach((q) => {
      q.parts.forEach((p) => {
        const res = gradePart(p);
        totalEarned += res.earned;
        totalMax += res.max;
        summary[p.label] = `${res.earned}/${res.max}`;
        const wrap = document.getElementById(`part-${p.id}`);
        if (wrap) {
          highlightTableCells(wrap, res);
          renderFeedback(p, wrap.querySelector(".sn-fb-box"), res);
        }
      });
    });
    totalEarned = Math.round(totalEarned * 2) / 2;
    state.submitted = true;
    saveState();
    updateScoreboard();

    const banner = document.getElementById("senaryoResultBanner");
    banner.style.display = "block";
    banner.innerHTML = `
      <h3>🎉 Senaryo Yazılı Değerlendirmesi Tamamlandı!</h3>
      <p class="sn-big-score">${totalEarned} / ${totalMax} Puan</p>
      <p>Her bölümün altında <strong>TAM / KISMİ / SIFIR PUAN</strong> dağılımını ve örnek yanıtı inceleyebilirsin.</p>
    `;
    banner.scrollIntoView({ behavior: "smooth", block: "center" });

    // Optional sync to existing Apps Script backend (compatible with v5.0 Code.gs!)
    const cfg = window.PLATFORM_CONFIG || {};
    const api = cfg.API_URL;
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
            score: totalEarned,
            maxScore: totalMax,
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
    const banner = document.getElementById("senaryoResultBanner");
    if (banner) banner.style.display = "none";
    renderExam();
  }

  async function init() {
    const params = new URLSearchParams(window.location.search);
    state.examId = params.get("id") || "G10-FIZ-U2-SENARYO-1";
    loadState();

    try {
      const res = await fetch(`data/${state.examId}.json?v=${Date.now()}`);
      if (!res.ok) throw new Error("Dosya bulunamadı: " + state.examId);
      state.exam = await res.json();
      renderExam();
    } catch (err) {
      document.getElementById("senaryoRoot").innerHTML = `<div class="card"><p>⚠️ Sınav yüklenemedi: ${esc(err.message)}</p></div>`;
    }

    document.getElementById("senaryoSubmitAll")?.addEventListener("click", submitAll);
    document.getElementById("senaryoResetBtn")?.addEventListener("click", resetExam);
    document.getElementById("senaryoPrintBtn")?.addEventListener("click", () => window.print());
  }

  document.addEventListener("DOMContentLoaded", init);
})();
