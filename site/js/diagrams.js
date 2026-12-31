/**
 * JJJ Platform v5.0 — Reusable Parametric Scientific SVG Diagrams (diagrams.js)
 * Zero external dependencies, crisp vector precision, dark EdTech styling.
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function (global) {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function renderVectorDiagram(cfg) {
    const vecs = cfg.vectors || [];
    const title = cfg.title || "Dik Kartezyen Vektör Diyagramı";
    const ox = 220, oy = 135, sc = 24;
    const px = (x) => ox + x * sc;
    const py = (y) => oy - y * sc;
    let grid = "";
    for (let gx = -7; gx <= 7; gx++) {
      grid += `<line x1="${px(gx)}" y1="28" x2="${px(gx)}" y2="232" stroke="${gx === 0 ? "#64748b" : "#1e293b"}" stroke-width="${gx === 0 ? 1.8 : 1}"/>`;
    }
    for (let gy = -4; gy <= 4; gy++) {
      grid += `<line x1="40" y1="${py(gy)}" x2="400" y2="${py(gy)}" stroke="${gy === 0 ? "#64748b" : "#1e293b"}" stroke-width="${gy === 0 ? 1.8 : 1}"/>`;
    }
    let defs = "";
    let lines = "";
    vecs.forEach((v, i) => {
      const col = v.color || ["#38bdf8", "#fbbf24", "#34d399", "#f472b6"][i % 4];
      const mid = `jjjArr_${i}_${Math.floor(Math.random() * 9999)}`;
      defs += `<marker id="${mid}" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="${col}"/></marker>`;
      const x1 = px(v.x1 || 0), y1 = py(v.y1 || 0);
      const x2 = px(v.x2 || 0), y2 = py(v.y2 || 0);
      lines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${v.dashed ? 2 : 3.5}" ${v.dashed ? 'stroke-dasharray="5,4"' : ""} marker-end="url(#${mid})"/>`;
      if (v.label) {
        const lx = (x1 + x2) / 2 + (v.dx || 8);
        const ly = (y1 + y2) / 2 + (v.dy || -8);
        lines += `<text x="${lx}" y="${ly}" fill="${col}" font-size="13" font-weight="800" font-family="system-ui,sans-serif">${esc(v.label)}</text>`;
      }
    });
    return `
      <svg viewBox="0 0 440 250" width="100%" style="max-width:560px;display:block;margin:8px auto;" role="img" aria-label="${esc(title)}">
        <defs>${defs}</defs>
        <rect x="4" y="4" width="432" height="242" rx="14" fill="#0f172a" stroke="#334155" stroke-width="1.8"/>
        <text x="220" y="21" text-anchor="middle" fill="#e2e8f0" font-size="13" font-weight="800" font-family="system-ui,sans-serif">${esc(title)}</text>
        ${grid}
        <text x="392" y="${oy - 5}" fill="#94a3b8" font-size="11" font-weight="700">+x</text>
        <text x="${ox + 6}" y="38" fill="#94a3b8" font-size="11" font-weight="700">+y</text>
        ${lines}
      </svg>
    `;
  }

  function renderForceBalance(cfg) {
    const title = cfg.title || "Kuvvet Diyagramı";
    const leftF = Number(cfg.leftN || 0);
    const rightF = Number(cfg.rightN || 0);
    const net = rightF - leftF;
    const netTxt = net === 0 ? "Bileşke R = 0 N (Denge)" : (net > 0 ? `Bileşke R = ${net} N (Doğu →)` : `Bileşke R = ${Math.abs(net)} N (← Batı)`);
    const lw = Math.min(130, leftF * 8 + 24);
    const rw = Math.min(130, rightF * 8 + 24);
    return `
      <svg viewBox="0 0 560 155" width="100%" style="max-width:600px;display:block;margin:8px auto;" role="img" aria-label="${esc(title)}">
        <defs>
          <marker id="fbL" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#f87171"/></marker>
          <marker id="fbR" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#38bdf8"/></marker>
        </defs>
        <rect x="4" y="4" width="552" height="147" rx="14" fill="#0f172a" stroke="#334155" stroke-width="1.8"/>
        <text x="280" y="25" text-anchor="middle" fill="#e2e8f0" font-size="13.5" font-weight="800" font-family="system-ui,sans-serif">${esc(title)}</text>
        <line x1="32" y1="108" x2="528" y2="108" stroke="#475569" stroke-width="2"/>
        <rect x="242" y="54" width="76" height="54" rx="10" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/>
        <text x="280" y="85" text-anchor="middle" fill="#f8fafc" font-size="13" font-weight="800" font-family="system-ui,sans-serif">${esc(cfg.bodyLabel || "Cisim")}</text>
        ${leftF > 0 ? `<line x1="240" y1="81" x2="${240 - lw}" y2="81" stroke="#f87171" stroke-width="4" marker-end="url(#fbL)"/><text x="${240 - lw / 2}" y="68" text-anchor="middle" fill="#fca5a5" font-size="13" font-weight="800">${leftF} N</text>` : ""}
        ${rightF > 0 ? `<line x1="320" y1="81" x2="${320 + rw}" y2="81" stroke="#38bdf8" stroke-width="4" marker-end="url(#fbR)"/><text x="${320 + rw / 2}" y="68" text-anchor="middle" fill="#7dd3fc" font-size="13" font-weight="800">${rightF} N</text>` : ""}
        <text x="280" y="135" text-anchor="middle" fill="#34d399" font-size="13" font-weight="800" font-family="system-ui,sans-serif">${esc(netTxt)}</text>
      </svg>
    `;
  }

  function renderMotionPath(cfg) {
    const title = cfg.title || "Alınan Yol ve Yer Değiştirme Şeması";
    const fwd = Number(cfg.forwardM || 60);
    const back = Number(cfg.backM || 20);
    const disp = fwd - back;
    return `
      <svg viewBox="0 0 600 175" width="100%" style="max-width:640px;display:block;margin:8px auto;" role="img" aria-label="${esc(title)}">
        <defs>
          <marker id="mpF" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#38bdf8"/></marker>
          <marker id="mpB" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#fbbf24"/></marker>
          <marker id="mpD" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#34d399"/></marker>
        </defs>
        <rect x="4" y="4" width="592" height="167" rx="14" fill="#0f172a" stroke="#334155" stroke-width="1.8"/>
        <text x="300" y="25" text-anchor="middle" fill="#e2e8f0" font-size="13.5" font-weight="800" font-family="system-ui,sans-serif">${esc(title)}</text>
        <line x1="60" y1="104" x2="540" y2="104" stroke="#475569" stroke-width="3" stroke-linecap="round"/>
        <circle cx="80" cy="104" r="7" fill="#34d399"/>
        <text x="80" y="126" text-anchor="middle" fill="#a7f3d0" font-size="11.5" font-weight="800">Başlangıç (0 m)</text>
        <circle cx="500" cy="104" r="6" fill="#38bdf8"/>
        <text x="500" y="126" text-anchor="middle" fill="#7dd3fc" font-size="11.5" font-weight="800">Dönüş (+${fwd} m)</text>
        <line x1="86" y1="68" x2="494" y2="68" stroke="#38bdf8" stroke-width="3.5" marker-end="url(#mpF)"/>
        <text x="290" y="58" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="800">1. İleri: +${fwd} m</text>
        ${back > 0 ? `<line x1="494" y1="86" x2="${500 - Math.round((back / Math.max(fwd, 1)) * 420)}" y2="86" stroke="#fbbf24" stroke-width="3.5" marker-end="url(#mpB)"/><text x="410" y="81" text-anchor="middle" fill="#fbbf24" font-size="11.5" font-weight="800">2. Geri: −${back} m</text>` : ""}
        <text x="300" y="154" text-anchor="middle" fill="#e2e8f0" font-size="12.5" font-weight="800" font-family="system-ui,sans-serif">Alınan Yol = ${fwd + back} m  •  Yer Değiştirme = ${disp >= 0 ? "+" : ""}${disp} m</text>
      </svg>
    `;
  }

  function renderFundamentalForces(cfg) {
    const title = cfg.title || "Doğadaki 4 Temel Kuvvetin Göreceli Şiddeti ve Menzili";
    const rows = [
      { name: "1. Güçlü Nükleer", w: 340, col: "#34d399", meta: "En Güçlü • Çok Kısa Menzil" },
      { name: "2. Elektromanyetik", w: 255, col: "#38bdf8", meta: "Sonsuz Menzil • İtme & Çekme" },
      { name: "3. Zayıf Nükleer", w: 155, col: "#a78bfa", meta: "Çok Kısa Menzil • Bozunma" },
      { name: "4. Kütle Çekim", w: 72, col: "#fbbf24", meta: "En Zayıf • Sonsuz • Sadece Çekme" }
    ];
    let bars = "";
    rows.forEach((r, i) => {
      const y = 46 + i * 38;
      bars += `<text x="22" y="${y + 15}" fill="#e2e8f0" font-size="12.5" font-weight="800" font-family="system-ui,sans-serif">${r.name}</text>`;
      bars += `<rect x="172" y="${y}" width="${r.w}" height="22" rx="7" fill="${r.col}" opacity="0.88"/>`;
      bars += `<text x="${180 + r.w}" y="${y + 15}" fill="#cbd5e1" font-size="11" font-weight="700" font-family="system-ui,sans-serif">${r.meta}</text>`;
    });
    return `
      <svg viewBox="0 0 680 205" width="100%" style="max-width:680px;display:block;margin:8px auto;" role="img" aria-label="${esc(title)}">
        <rect x="4" y="4" width="672" height="197" rx="14" fill="#0f172a" stroke="#334155" stroke-width="1.8"/>
        <text x="340" y="27" text-anchor="middle" fill="#e2e8f0" font-size="14" font-weight="800" font-family="system-ui,sans-serif">${esc(title)}</text>
        ${bars}
      </svg>
    `;
  }

  function renderSiPyramid(cfg) {
    const title = cfg.title || "SI 7 Temel Nicelik (KISA MUZ) Haritası";
    const items = [
      ["K", "Kütle", "kg"], ["I", "Işık Şiddeti", "cd"], ["S", "Sıcaklık", "K"],
      ["A", "Akım", "A"], ["M", "Madde Mik.", "mol"], ["U", "Uzunluk", "m"], ["Z", "Zaman", "s"]
    ];
    let boxes = "";
    items.forEach((it, i) => {
      const x = 18 + i * 94;
      boxes += `
        <rect x="${x}" y="44" width="84" height="86" rx="11" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
        <text x="${x + 42}" y="68" text-anchor="middle" fill="#fbbf24" font-size="19" font-weight="900" font-family="system-ui,sans-serif">${it[0]}</text>
        <text x="${x + 42}" y="91" text-anchor="middle" fill="#e2e8f0" font-size="11" font-weight="700" font-family="system-ui,sans-serif">${it[1]}</text>
        <text x="${x + 42}" y="114" text-anchor="middle" fill="#34d399" font-size="13" font-weight="800" font-family="system-ui,sans-serif">${it[2]}</text>
      `;
    });
    return `
      <svg viewBox="0 0 680 148" width="100%" style="max-width:680px;display:block;margin:8px auto;" role="img" aria-label="${esc(title)}">
        <rect x="4" y="4" width="672" height="140" rx="14" fill="#0f172a" stroke="#334155" stroke-width="1.8"/>
        <text x="340" y="28" text-anchor="middle" fill="#e2e8f0" font-size="14" font-weight="800" font-family="system-ui,sans-serif">${esc(title)}</text>
        ${boxes}
      </svg>
    `;
  }

  const RENDERERS = {
    vector_diagram: renderVectorDiagram,
    force_balance: renderForceBalance,
    motion_path: renderMotionPath,
    fundamental_forces_scale: renderFundamentalForces,
    si_pyramid: renderSiPyramid
  };

  global.JJJDiagrams = {
    render: function (cfg) {
      const k = cfg && (cfg.kind || cfg.type);
      if (!k || !RENDERERS[k]) return "";
      return RENDERERS[k](cfg);
    },
    mount: function (el, cfg) {
      if (!el || !cfg) return;
      el.innerHTML = this.render(cfg);
    }
  };
})(window);
