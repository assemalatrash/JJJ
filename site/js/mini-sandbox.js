/**
 * JJJ Platform v4.4 — Cross-Subject Mini Free Sandbox Engine
 * Placed between every Rule/Concept and Exercise so students can freely vary
 * parameters and deduce answers without spoilers.
 * Enforces: Zero `^` in visible UI, Pure Vertical Fractions, SVG Vector Radicals.
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function (global) {
  "use strict";

  function vfrac(numHtml, denHtml) {
    return `<span class="jjj-vfrac"><span class="jjj-vn">${numHtml}</span><span class="jjj-vd">${denHtml}</span></span>`;
  }

  function svgRad(radicand, deg) {
    const str = String(radicand);
    const w = Math.max(32, 18 + str.length * 10 + (deg ? 10 : 0));
    const dx = deg ? 8 : 0;
    const degEl = deg
      ? `<text x="5" y="9" fill="#fbbf24" font-size="9" font-weight="800" font-family="Georgia,serif">${deg}</text>`
      : "";
    return `<svg width="${w}" height="22" viewBox="0 0 ${w} 22" style="vertical-align:-5px;overflow:visible;display:inline-block;">${degEl}<path d="M ${1 + dx} 13 L ${5 + dx} 13 L ${9 + dx} 19 L ${14 + dx} 3 L ${w - 1} 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><text x="${14 + dx + (w - 15 - dx) / 2}" y="17" text-anchor="middle" fill="currentColor" font-size="14" font-weight="800" font-family="Georgia,serif">${str}</text></svg>`;
  }

  function sup(base, exp) {
    return `${base}<sup>${exp}</sup>`;
  }

  function shell(title, badge, bodyHtml) {
    return `
      <div class="jjj-mini-sb">
        <div class="jjj-mini-sb-head">
          <div class="jjj-mini-sb-title">🧪 ${title}</div>
          <span class="jjj-mini-sb-badge">${badge || "Serbest Keşif • Kuralı Dene"}</span>
        </div>
        <div class="jjj-mini-sb-body">${bodyHtml}</div>
      </div>
    `;
  }

  /* 1. MATH: Sign & Parenthesis Explorer */
  function mountExpSign(el, cfg) {
    let a = cfg.a || 2;
    let n = cfg.n !== undefined ? cfg.n : 4;
    el.innerHTML = shell(
      cfg.title || "Mini Keşif: Parantez ve Üs İşaret Laboratuvarı",
      "Tabanı ve Üssü Değiştir",
      `
        <div class="jjj-ms-controls">
          <label>Taban (a): <strong id="msAVal">${a}</strong>
            <input type="range" id="msA" min="2" max="5" value="${a}">
          </label>
          <label>Üs (n): <strong id="msNVal">${n}</strong>
            <input type="range" id="msN" min="0" max="5" value="${n}">
          </label>
        </div>
        <div class="jjj-ms-grid3" id="msOut"></div>
        <div class="jjj-ms-note" id="msNote"></div>
      `
    );
    const render = () => {
      const p = Math.pow(a, n);
      const v1 = n % 2 === 0 ? p : -p;
      const v2 = -p;
      const v3 = -v1;
      const sgn = (v) => (v > 0 ? `<span class="jjj-pos">Pozitif (+)</span>` : `<span class="jjj-neg">Negatif (−)</span>`);
      el.querySelector("#msAVal").textContent = a;
      el.querySelector("#msNVal").textContent = n;
      el.querySelector("#msOut").innerHTML = `
        <div class="jjj-ms-card">
          <div class="jjj-ms-expr">${sup(`(−${a})`, n)}</div>
          <div class="jjj-ms-val">${v1 > 0 ? "+" + v1 : "−" + Math.abs(v1)}</div>
          ${sgn(v1)}
        </div>
        <div class="jjj-ms-card">
          <div class="jjj-ms-expr">−${sup(a, n)}</div>
          <div class="jjj-ms-val">−${Math.abs(v2)}</div>
          ${sgn(v2)}
        </div>
        <div class="jjj-ms-card">
          <div class="jjj-ms-expr">−${sup(`(−${a})`, n)}</div>
          <div class="jjj-ms-val">${v3 > 0 ? "+" + v3 : "−" + Math.abs(v3)}</div>
          ${sgn(v3)}
        </div>
      `;
      el.querySelector("#msNote").innerHTML =
        n % 2 === 0
          ? `Üs (<strong>${n}</strong>) <strong>çift</strong> olduğu için parantezli ${sup(`(−${a})`, n)} pozitiftir; parantezsiz −${sup(a, n)} ise her zaman negatiftir!`
          : `Üs (<strong>${n}</strong>) <strong>tek</strong> olduğu için ${sup(`(−${a})`, n)} negatiftir; önündeki ekstra eksi ile −${sup(`(−${a})`, n)} pozitife döner!`;
    };
    el.querySelector("#msA").oninput = (e) => { a = Number(e.target.value); render(); };
    el.querySelector("#msN").oninput = (e) => { n = Number(e.target.value); render(); };
    render();
  }

  /* 2. MATH: Common Factor Explorer b^(n+k) +- b^n */
  function mountExpCommonFactor(el, cfg) {
    let b = cfg.b || 2;
    let k = cfg.k || 3;
    let op = cfg.op || "-";
    el.innerHTML = shell(
      cfg.title || "Mini Keşif: Ortak Çarpan Parantezi Deney Aracı",
      "Tabanı ve Üs Farkını Değiştir",
      `
        <div class="jjj-ms-controls">
          <label>Taban (b): <strong id="msBVal">${b}</strong>
            <input type="range" id="msB" min="2" max="5" value="${b}">
          </label>
          <label>Üs Farkı (k): <strong id="msKVal">${k}</strong>
            <input type="range" id="msK" min="1" max="3" value="${k}">
          </label>
          <div class="jjj-ms-btngrp">
            <button type="button" class="jjj-ms-btn ${op === "-" ? "active" : ""}" data-op="-">Çıkarma (−)</button>
            <button type="button" class="jjj-ms-btn ${op === "+" ? "active" : ""}" data-op="+">Toplama (+)</button>
          </div>
        </div>
        <div class="jjj-ms-flow" id="msFlow"></div>
        <div class="jjj-ms-note">Aşağıdaki soruyu çözmeden önce tabanı ve üs farkını değiştirip katsayının nasıl oluştuğunu gözlemle!</div>
      `
    );
    const render = () => {
      el.querySelector("#msBVal").textContent = b;
      el.querySelector("#msKVal").textContent = k;
      const bk = Math.pow(b, k);
      const coef = op === "-" ? bk - 1 : bk + 1;
      const sym = op === "-" ? "−" : "+";
      el.querySelector("#msFlow").innerHTML = `
        <div class="jjj-ms-step">${sup(b, `n+${k}`)} ${sym} ${sup(b, "n")}</div>
        <span class="jjj-ms-arrow">→</span>
        <div class="jjj-ms-step">${sup(b, "n")} · ${sup(b, k)} ${sym} ${sup(b, "n")} · 1</div>
        <span class="jjj-ms-arrow">→</span>
        <div class="jjj-ms-step">${sup(b, "n")} · (${bk} ${sym} 1)</div>
        <span class="jjj-ms-arrow">→</span>
        <div class="jjj-ms-step jjj-ms-hi">${coef} · ${sup(b, "n")}</div>
      `;
    };
    el.querySelector("#msB").oninput = (e) => { b = Number(e.target.value); render(); };
    el.querySelector("#msK").oninput = (e) => { k = Number(e.target.value); render(); };
    el.querySelectorAll("[data-op]").forEach((btn) => {
      btn.onclick = () => {
        op = btn.dataset.op;
        el.querySelectorAll("[data-op]").forEach((x) => x.classList.toggle("active", x === btn));
        render();
      };
    });
    render();
  }

  /* 3. MATH: Power Law (Product & Quotient with pure vertical fractions) */
  function mountExpPowerLaw(el, cfg) {
    let b = cfg.b || 2, m = cfg.m || 3, n = cfg.n !== undefined ? cfg.n : -2, mode = cfg.mode || "mul";
    el.innerHTML = shell(
      cfg.title || "Mini Keşif: Üslü Çarpma, Bölme ve Negatif Üs",
      "Üsleri Kaydır ve Sonucu Gör",
      `
        <div class="jjj-ms-controls">
          <label>Taban: <strong id="msPB">${b}</strong><input type="range" id="msPBIn" min="2" max="5" value="${b}"></label>
          <label>1. Üs (m): <strong id="msPM">${m}</strong><input type="range" id="msPMIn" min="-3" max="5" value="${m}"></label>
          <label>2. Üs (n): <strong id="msPN">${n}</strong><input type="range" id="msPNIn" min="-3" max="4" value="${n}"></label>
          <div class="jjj-ms-btngrp">
            <button type="button" class="jjj-ms-btn ${mode === "mul" ? "active" : ""}" data-m="mul">Çarpma (·)</button>
            <button type="button" class="jjj-ms-btn ${mode === "div" ? "active" : ""}" data-m="div">Bölme (Kesir)</button>
          </div>
        </div>
        <div class="jjj-ms-flow" id="msPFlow"></div>
      `
    );
    const fmtNeg = (base, exp) => {
      if (exp > 0) return String(Math.pow(base, exp));
      if (exp === 0) return "1";
      return vfrac("1", String(Math.pow(base, -exp)));
    };
    const render = () => {
      el.querySelector("#msPB").textContent = b;
      el.querySelector("#msPM").textContent = m;
      el.querySelector("#msPN").textContent = n;
      const resExp = mode === "mul" ? m + n : m - n;
      const lhs = mode === "mul"
        ? `${sup(b, m)} · ${sup(b, n)}`
        : vfrac(sup(b, m), sup(b, n));
      const mid = mode === "mul"
        ? sup(b, `${m} + (${n})`)
        : sup(b, `${m} − (${n})`);
      el.querySelector("#msPFlow").innerHTML = `
        <div class="jjj-ms-step">${lhs}</div>
        <span class="jjj-ms-arrow">=</span>
        <div class="jjj-ms-step">${mid}</div>
        <span class="jjj-ms-arrow">=</span>
        <div class="jjj-ms-step jjj-ms-hi">${sup(b, resExp)} = ${fmtNeg(b, resExp)}</div>
      `;
    };
    el.querySelector("#msPBIn").oninput = (e) => { b = Number(e.target.value); render(); };
    el.querySelector("#msPMIn").oninput = (e) => { m = Number(e.target.value); render(); };
    el.querySelector("#msPNIn").oninput = (e) => { n = Number(e.target.value); render(); };
    el.querySelectorAll("[data-m]").forEach((btn) => {
      btn.onclick = () => {
        mode = btn.dataset.m;
        el.querySelectorAll("[data-m]").forEach((x) => x.classList.toggle("active", x === btn));
        render();
      };
    });
    render();
  }

  /* 4. MATH: Radical Simplifier (pure SVG radicals) */
  function mountRadicalSimplify(el, cfg) {
    let k = cfg.k || 3, m = cfg.m || 2;
    el.innerHTML = shell(
      cfg.title || "Mini Keşif: Kök Dışına Çıkarma & İçine Alma",
      "Katsayı ve Kök İçini Değiştir",
      `
        <div class="jjj-ms-controls">
          <label>Dış Çarpan (k): <strong id="msRK">${k}</strong><input type="range" id="msRKIn" min="2" max="7" value="${k}"></label>
          <label>İç Asal (m): <strong id="msRM">${m}</strong><input type="range" id="msRMIn" min="2" max="7" value="${m}"></label>
        </div>
        <div class="jjj-ms-flow" id="msRFlow"></div>
        <div class="jjj-ms-note" id="msRNote"></div>
      `
    );
    const render = () => {
      el.querySelector("#msRK").textContent = k;
      el.querySelector("#msRM").textContent = m;
      const total = k * k * m;
      el.querySelector("#msRFlow").innerHTML = `
        <div class="jjj-ms-step">${svgRad(total)}</div>
        <span class="jjj-ms-arrow">=</span>
        <div class="jjj-ms-step">${svgRad(`${k * k} · ${m}`)}</div>
        <span class="jjj-ms-arrow">=</span>
        <div class="jjj-ms-step jjj-ms-hi">${k}${svgRad(m)}</div>
      `;
      el.querySelector("#msRNote").innerHTML =
        `Kök içindeki tam kare çarpan (${sup(k, 2)} = ${k * k}) dışarı <strong>${k}</strong> olarak çıkar; içeri alırken karesi alınır!`;
    };
    el.querySelector("#msRKIn").oninput = (e) => { k = Number(e.target.value); render(); };
    el.querySelector("#msRMIn").oninput = (e) => { m = Number(e.target.value); render(); };
    render();
  }

  /* 5. PHYSICS 2.1: SI Base & Derived Quantities Lab */
  function mountFizSiLab(el, cfg) {
    const items = [
      { id: "m", name: "Kütle", kind: "Temel (KISA MUZ)", unit: "kilogram (kg)", tool: "Eşit Kollu / Elektronik Terazi", breakdown: "Temel SI birimi: kg" },
      { id: "I", name: "Işık Şiddeti", kind: "Temel (KISA MUZ)", unit: "kandela (cd)", tool: "Fotometre", breakdown: "Temel SI birimi: cd" },
      { id: "T", name: "Sıcaklık", kind: "Temel (KISA MUZ)", unit: "kelvin (K)", tool: "Termometre", breakdown: "Temel SI birimi: K (Santigrat değil!)" },
      { id: "i", name: "Akım Şiddeti", kind: "Temel (KISA MUZ)", unit: "amper (A)", tool: "Ampermetre", breakdown: "Temel SI birimi: A" },
      { id: "n", name: "Madde Miktarı", kind: "Temel (KISA MUZ)", unit: "mol (mol)", tool: "Hesaplama ile (Avogadro)", breakdown: "Temel SI birimi: mol" },
      { id: "l", name: "Uzunluk", kind: "Temel (KISA MUZ)", unit: "metre (m)", tool: "Şerit Metre / Kumpas", breakdown: "Temel SI birimi: m" },
      { id: "t", name: "Zaman", kind: "Temel (KISA MUZ)", unit: "saniye (s)", tool: "Kronometre", breakdown: "Temel SI birimi: s" },
      { id: "v", name: "Sürat / Hız", kind: "Türetilmiş", unit: vfrac("m", "s"), tool: "Hızölçer / Yol ve Zaman", breakdown: `Uzunluk / Zaman → ${vfrac("m", "s")}` },
      { id: "F", name: "Kuvvet", kind: "Türetilmiş", unit: "newton (N)", tool: "Dinamometre", breakdown: `1 N = 1 kg · ${vfrac("m", sup("s", 2))}` },
      { id: "d", name: "Özkütle (Yoğunluk)", kind: "Türetilmiş", unit: vfrac("kg", sup("m", 3)), tool: "Kütle & Hacim ölçümü", breakdown: `Kütle / Hacim → ${vfrac("kg", sup("m", 3))}` }
    ];
    let active = 0;
    el.innerHTML = shell(
      cfg.title || "Mini Keşif: SI Birim ve Ölçüm Aracı Laboratuvarı",
      "Nicelik Seç ve İncele",
      `
        <div class="jjj-ms-chips" id="siChips"></div>
        <div class="jjj-ms-grid3" id="siInfo"></div>
      `
    );
    const chips = el.querySelector("#siChips");
    const info = el.querySelector("#siInfo");
    const render = () => {
      const it = items[active];
      chips.querySelectorAll("button").forEach((b, i) => b.classList.toggle("active", i === active));
      const isBase = it.kind.startsWith("Temel");
      info.innerHTML = `
        <div class="jjj-ms-card">
          <div class="jjj-ms-lbl">Sınıfı</div>
          <div class="jjj-ms-val" style="font-size:14px;color:${isBase ? "#34d399" : "#fbbf24"};">${it.kind}</div>
          <div class="jjj-ms-sub">${it.breakdown}</div>
        </div>
        <div class="jjj-ms-card">
          <div class="jjj-ms-lbl">SI Birimi</div>
          <div class="jjj-ms-val">${it.unit}</div>
        </div>
        <div class="jjj-ms-card">
          <div class="jjj-ms-lbl">Ölçüm Aracı</div>
          <div class="jjj-ms-val" style="font-size:14px;color:#38bdf8;">${it.tool}</div>
        </div>
      `;
    };
    items.forEach((it, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "jjj-ms-btn";
      b.textContent = it.name;
      b.onclick = () => { active = i; render(); };
      chips.appendChild(b);
    });
    render();
  }

  /* 6. PHYSICS 2.2: Scalar vs Vector Lab */
  function mountFizScalarVector(el, cfg) {
    let f1 = 6, f2 = 4, sameDir = true;
    el.innerHTML = shell(
      cfg.title || "Mini Keşif: Skaler ve Vektörel Toplama Farkı",
      "Yönü Çevir ve Karşılaştır",
      `
        <div class="jjj-ms-controls">
          <label>1. Büyüklük: <strong id="sv1">${f1}</strong><input type="range" id="sv1In" min="2" max="10" value="${f1}"></label>
          <label>2. Büyüklük: <strong id="sv2">${f2}</strong><input type="range" id="sv2In" min="1" max="10" value="${f2}"></label>
          <div class="jjj-ms-btngrp">
            <button type="button" class="jjj-ms-btn active" data-d="same">Aynı Yön (→ →)</button>
            <button type="button" class="jjj-ms-btn" data-d="opp">Zıt Yön (→ ←)</button>
          </div>
        </div>
        <div class="jjj-ms-grid2" id="svGrid"></div>
      `
    );
    const render = () => {
      el.querySelector("#sv1").textContent = f1;
      el.querySelector("#sv2").textContent = f2;
      const scalarSum = f1 + f2;
      const vecNet = sameDir ? f1 + f2 : f1 - f2;
      const vecDir = vecNet === 0 ? "Dengede (0 N)" : (vecNet > 0 ? `${Math.abs(vecNet)} N Doğu (+x)` : `${Math.abs(vecNet)} N Batı (−x)`);
      const w1 = f1 * 12, w2 = f2 * 12;
      el.querySelector("#svGrid").innerHTML = `
        <div class="jjj-ms-card">
          <div class="jjj-ms-lbl">SKALER (Örn. Kütle: ${f1} kg + ${f2} kg)</div>
          <div class="jjj-ms-val" style="color:#34d399;">${scalarSum} kg</div>
          <div class="jjj-ms-sub">Yön önemsizdir; sayılar her zaman doğrudan toplanır!</div>
        </div>
        <div class="jjj-ms-card">
          <div class="jjj-ms-lbl">VEKTÖREL (Örn. Kuvvet: ${f1} N ve ${f2} N)</div>
          <svg viewBox="0 0 280 54" width="100%" style="max-width:280px;display:block;margin:4px auto;">
            <defs>
              <marker id="arCyan" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#38bdf8"/></marker>
              <marker id="arAmb" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#fbbf24"/></marker>
            </defs>
            <line x1="20" y1="18" x2="${20 + w1}" y2="18" stroke="#38bdf8" stroke-width="4" marker-end="url(#arCyan)"/>
            ${sameDir
              ? `<line x1="20" y1="38" x2="${20 + w2}" y2="38" stroke="#fbbf24" stroke-width="4" marker-end="url(#arAmb)"/>`
              : `<line x1="${20 + w2}" y1="38" x2="20" y2="38" stroke="#fbbf24" stroke-width="4" marker-end="url(#arAmb)"/>`}
          </svg>
          <div class="jjj-ms-val" style="color:#fbbf24;font-size:15px;">Bileşke: ${vecDir}</div>
        </div>
      `;
    };
    el.querySelector("#sv1In").oninput = (e) => { f1 = Number(e.target.value); render(); };
    el.querySelector("#sv2In").oninput = (e) => { f2 = Number(e.target.value); render(); };
    el.querySelectorAll("[data-d]").forEach((b) => {
      b.onclick = () => {
        sameDir = b.dataset.d === "same";
        el.querySelectorAll("[data-d]").forEach((x) => x.classList.toggle("active", x === b));
        render();
      };
    });
    render();
  }

  /* 7. PHYSICS 2.3: 2D Cartesian Vector Lab (Zero Trig!) */
  function mountFizVector2d(el, cfg) {
    let ax = cfg.ax !== undefined ? cfg.ax : 3;
    let ay = cfg.ay !== undefined ? cfg.ay : 1;
    let bx = cfg.bx !== undefined ? cfg.bx : 1;
    let by = cfg.by !== undefined ? cfg.by : 2;
    let view = cfg.view || "headtail";
    el.innerHTML = shell(
      cfg.title || "Mini Keşif: 2B Dik Kartezyen Vektör Laboratuvarı",
      "Bileşenleri Değiştir ve Bileşkeyi Gör",
      `
        <div class="jjj-ms-controls">
          <label>A<sub>x</sub>: <strong id="vAx">${ax}</strong><input type="range" id="vAxIn" min="-3" max="4" value="${ax}"></label>
          <label>A<sub>y</sub>: <strong id="vAy">${ay}</strong><input type="range" id="vAyIn" min="-3" max="3" value="${ay}"></label>
          <label>B<sub>x</sub>: <strong id="vBx">${bx}</strong><input type="range" id="vBxIn" min="-3" max="4" value="${bx}"></label>
          <label>B<sub>y</sub>: <strong id="vBy">${by}</strong><input type="range" id="vByIn" min="-3" max="3" value="${by}"></label>
        </div>
        <div class="jjj-ms-btngrp" style="margin-bottom:8px;">
          <button type="button" class="jjj-ms-btn ${view === "headtail" ? "active" : ""}" data-v="headtail">Uç Uca Ekleme</button>
          <button type="button" class="jjj-ms-btn ${view === "para" ? "active" : ""}" data-v="para">Paralelkenar</button>
          <button type="button" class="jjj-ms-btn ${view === "comp" ? "active" : ""}" data-v="comp">Dik Bileşenler</button>
        </div>
        <div id="vSvgWrap" style="background:#0b1220;border:1px solid #334155;border-radius:10px;padding:6px;"></div>
        <div class="jjj-ms-note" id="vNote"></div>
      `
    );
    const render = () => {
      el.querySelector("#vAx").textContent = ax;
      el.querySelector("#vAy").textContent = ay;
      el.querySelector("#vBx").textContent = bx;
      el.querySelector("#vBy").textContent = by;
      const rx = ax + bx, ry = ay + by;
      const ox = 200, oy = 115, sc = 22;
      const px = (x) => ox + x * sc;
      const py = (y) => oy - y * sc;
      let grid = "";
      for (let gx = -8; gx <= 8; gx++) {
        grid += `<line x1="${px(gx)}" y1="12" x2="${px(gx)}" y2="218" stroke="${gx === 0 ? "#64748b" : "#1e293b"}" stroke-width="${gx === 0 ? 1.8 : 1}"/>`;
      }
      for (let gy = -4; gy <= 4; gy++) {
        grid += `<line x1="20" y1="${py(gy)}" x2="380" y2="${py(gy)}" stroke="${gy === 0 ? "#64748b" : "#1e293b"}" stroke-width="${gy === 0 ? 1.8 : 1}"/>`;
      }
      let extra = "";
      if (view === "headtail") {
        extra = `
          <line x1="${px(0)}" y1="${py(0)}" x2="${px(ax)}" y2="${py(ay)}" stroke="#38bdf8" stroke-width="3.5" marker-end="url(#mvA)"/>
          <line x1="${px(ax)}" y1="${py(ay)}" x2="${px(rx)}" y2="${py(ry)}" stroke="#fbbf24" stroke-width="3.5" marker-end="url(#mvB)"/>
          <line x1="${px(0)}" y1="${py(0)}" x2="${px(rx)}" y2="${py(ry)}" stroke="#34d399" stroke-width="4" marker-end="url(#mvR)"/>
        `;
      } else if (view === "para") {
        extra = `
          <line x1="${px(ax)}" y1="${py(ay)}" x2="${px(rx)}" y2="${py(ry)}" stroke="#64748b" stroke-width="1.8" stroke-dasharray="4,4"/>
          <line x1="${px(bx)}" y1="${py(by)}" x2="${px(rx)}" y2="${py(ry)}" stroke="#64748b" stroke-width="1.8" stroke-dasharray="4,4"/>
          <line x1="${px(0)}" y1="${py(0)}" x2="${px(ax)}" y2="${py(ay)}" stroke="#38bdf8" stroke-width="3.5" marker-end="url(#mvA)"/>
          <line x1="${px(0)}" y1="${py(0)}" x2="${px(bx)}" y2="${py(by)}" stroke="#fbbf24" stroke-width="3.5" marker-end="url(#mvB)"/>
          <line x1="${px(0)}" y1="${py(0)}" x2="${px(rx)}" y2="${py(ry)}" stroke="#34d399" stroke-width="4" marker-end="url(#mvR)"/>
        `;
      } else {
        extra = `
          <line x1="${px(0)}" y1="${py(0)}" x2="${px(rx)}" y2="${py(0)}" stroke="#38bdf8" stroke-width="3" stroke-dasharray="5,3"/>
          <line x1="${px(rx)}" y1="${py(0)}" x2="${px(rx)}" y2="${py(ry)}" stroke="#fbbf24" stroke-width="3" stroke-dasharray="5,3"/>
          <line x1="${px(0)}" y1="${py(0)}" x2="${px(rx)}" y2="${py(ry)}" stroke="#34d399" stroke-width="4" marker-end="url(#mvR)"/>
        `;
      }
      el.querySelector("#vSvgWrap").innerHTML = `
        <svg viewBox="0 0 400 230" width="100%" style="max-height:220px;display:block;margin:0 auto;">
          <defs>
            <marker id="mvA" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#38bdf8"/></marker>
            <marker id="mvB" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#fbbf24"/></marker>
            <marker id="mvR" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#34d399"/></marker>
          </defs>
          ${grid}
          <text x="372" y="${oy - 5}" fill="#94a3b8" font-size="11" font-weight="700">+x</text>
          <text x="${ox + 6}" y="22" fill="#94a3b8" font-size="11" font-weight="700">+y</text>
          ${extra}
        </svg>
      `;
      el.querySelector("#vNote").innerHTML =
        `<span style="color:#38bdf8;font-weight:800;">A = (${ax}, ${ay})</span> &nbsp;+&nbsp; <span style="color:#fbbf24;font-weight:800;">B = (${bx}, ${by})</span> &nbsp;=&nbsp; <span style="color:#34d399;font-weight:800;">Bileşke R = (${rx}, ${ry})</span>`;
    };
    ["vAxIn", "vAyIn", "vBxIn", "vByIn"].forEach((id) => {
      el.querySelector("#" + id).oninput = (e) => {
        const val = Number(e.target.value);
        if (id === "vAxIn") ax = val;
        if (id === "vAyIn") ay = val;
        if (id === "vBxIn") bx = val;
        if (id === "vByIn") by = val;
        render();
      };
    });
    el.querySelectorAll("[data-v]").forEach((b) => {
      b.onclick = () => {
        view = b.dataset.v;
        el.querySelectorAll("[data-v]").forEach((x) => x.classList.toggle("active", x === b));
        render();
      };
    });
    render();
  }

  /* 8. PHYSICS 2.4: 4 Fundamental Forces Comparator (Qualitative, Zero Math) */
  function mountFizForces4(el, cfg) {
    const forces = [
      { name: "Güçlü Nükleer", pct: 100, rank: "1. (En Güçlü)", range: "Çok kısa (atom çekirdeği)", type: "Çekme (çekirdeği bir arada tutar)", ex: "Proton ve nötronları çekirdekte bağlar." },
      { name: "Elektromanyetik", pct: 72, rank: "2. Sırada", range: "Sonsuz menzil", type: "Hem itme hem çekme", ex: "Mıknatıslar, elektrik yükleri, sürtünme ve kimyasal bağlar." },
      { name: "Zayıf Nükleer", pct: 40, rank: "3. Sırada", range: "Çok kısa (çekirdek içi)", type: "Kararsız çekirdek dönüşümü", ex: "Radyoaktif bozunma ve Güneş'teki çekirdek tepkimeleri." },
      { name: "Kütle Çekim", pct: 15, rank: "4. (En Zayıf)", range: "Sonsuz menzil", type: "Yalnızca çekme", ex: "Gezegen yörüngeleri, gelgit olayı ve ağırlık." }
    ];
    let idx = 0;
    el.innerHTML = shell(
      cfg.title || "Mini Keşif: Doğadaki 4 Temel Kuvvet Karşılaştırıcı",
      "Kuvvet Seç ve Özelliklerini Kıyasla",
      `
        <div class="jjj-ms-chips" id="f4Chips"></div>
        <div class="jjj-ms-card" id="f4Card" style="margin-top:8px;text-align:left;"></div>
      `
    );
    const chips = el.querySelector("#f4Chips");
    const card = el.querySelector("#f4Card");
    const render = () => {
      const f = forces[idx];
      chips.querySelectorAll("button").forEach((b, i) => b.classList.toggle("active", i === idx));
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
          <strong style="font-size:15px;color:#38bdf8;">${f.name} Kuvveti</strong>
          <span style="font-size:12px;font-weight:800;color:#fbbf24;">Şiddet Sırası: ${f.rank}</span>
        </div>
        <div style="background:#0f172a;border-radius:999px;height:10px;overflow:hidden;margin-bottom:8px;">
          <div style="width:${f.pct}%;height:100%;background:linear-gradient(90deg,#06b6d4,#34d399);"></div>
        </div>
        <div style="font-size:13px;line-height:1.55;color:#e2e8f0;">
          <div><strong>Menzil:</strong> ${f.range}</div>
          <div><strong>Etkileşim Türü:</strong> ${f.type}</div>
          <div><strong>Doğadaki Örnek:</strong> ${f.ex}</div>
        </div>
      `;
    };
    forces.forEach((f, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "jjj-ms-btn"; b.textContent = f.name;
      b.onclick = () => { idx = i; render(); };
      chips.appendChild(b);
    });
    render();
  }

  /* 9. PHYSICS 2.5: Motion Track (Distance vs Displacement + Speed vs Velocity) */
  function mountFizMotionTrack(el, cfg) {
    let x1 = 40, x2 = 10, t = 5;
    el.innerHTML = shell(
      cfg.title || "Mini Keşif: Alınan Yol vs. Yer Değiştirme Parkuru",
      "Önce İleri, Sonra Geri Git",
      `
        <div class="jjj-ms-controls">
          <label>Doğu'ya (+x) gidiş: <strong id="mX1">${x1} m</strong><input type="range" id="mX1In" min="10" max="80" step="10" value="${x1}"></label>
          <label>Batı'ya (−x) dönüş: <strong id="mX2">${x2} m</strong><input type="range" id="mX2In" min="0" max="80" step="10" value="${x2}"></label>
          <label>Toplam Süre (t): <strong id="mT">${t} s</strong><input type="range" id="mTIn" min="2" max="10" value="${t}"></label>
        </div>
        <div class="jjj-ms-grid3" id="mOut"></div>
        <div class="jjj-ms-note" id="mNote"></div>
      `
    );
    const render = () => {
      el.querySelector("#mX1").textContent = x1 + " m";
      el.querySelector("#mX2").textContent = x2 + " m";
      el.querySelector("#mT").textContent = t + " s";
      const dist = x1 + x2;
      const disp = x1 - x2;
      const spd = (dist / t).toFixed(1).replace(".", ",");
      const vel = (disp / t).toFixed(1).replace(".", ",");
      el.querySelector("#mOut").innerHTML = `
        <div class="jjj-ms-card">
          <div class="jjj-ms-lbl">Alınan Yol (Skaler)</div>
          <div class="jjj-ms-val" style="color:#38bdf8;">${dist} m</div>
          <div class="jjj-ms-sub">Sürat = ${vfrac(dist + " m", t + " s")} = ${spd} ${vfrac("m", "s")}</div>
        </div>
        <div class="jjj-ms-card">
          <div class="jjj-ms-lbl">Yer Değiştirme (Vektörel)</div>
          <div class="jjj-ms-val" style="color:#fbbf24;">${disp > 0 ? "+" + disp : disp} m</div>
          <div class="jjj-ms-sub">Hız = ${vfrac(disp + " m", t + " s")} = ${vel} ${vfrac("m", "s")}</div>
        </div>
        <div class="jjj-ms-card">
          <div class="jjj-ms-lbl">Son Konum</div>
          <div class="jjj-ms-val" style="color:#34d399;">${disp === 0 ? "Başlangıç (0 m)" : (disp > 0 ? disp + " m Doğu" : Math.abs(disp) + " m Batı")}</div>
        </div>
      `;
      el.querySelector("#mNote").innerHTML =
        disp === 0
          ? `Dikkat! Başladığın noktaya geri döndüğün için <strong>yer değiştirme ve ortalama hız 0</strong> olur, ama <strong>alınan yol (${dist} m)</strong> sıfır değildir!`
          : `Yön değiştirildiğinde alınan yol (${dist} m) her zaman yer değiştirmenin büyüklüğünden (${Math.abs(disp)} m) büyüktür.`;
    };
    el.querySelector("#mX1In").oninput = (e) => { x1 = Number(e.target.value); render(); };
    el.querySelector("#mX2In").oninput = (e) => { x2 = Number(e.target.value); render(); };
    el.querySelector("#mTIn").oninput = (e) => { t = Number(e.target.value); render(); };
    render();
  }


  function mountMathConjugate(el, cfg) {
    const cases = [
      { label: "10 / (√7 − √2)", num: "10", a: 7, b: 2, sign: "-", conjSign: "+", diff: 5, res: "2(√7 + √2)" },
      { label: "12 / (√7 − √3)", num: "12", a: 7, b: 3, sign: "-", conjSign: "+", diff: 4, res: "3(√7 + √3)" },
      { label: "8 / (√5 − 1)", num: "8", a: 5, b: 1, sign: "-", conjSign: "+", diff: 4, res: "2(√5 + 1)" },
      { label: "6 / (√5 + √2)", num: "6", a: 5, b: 2, sign: "+", conjSign: "-", diff: 3, res: "2(√5 − √2)" }
    ];
    let ci = 0;
    function vfrac(top, bot) {
      return `<span style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 6px;line-height:1.15;"><span style="padding:0 6px 3px;border-bottom:2px solid currentColor;font-weight:800;">${top}</span><span style="padding:3px 6px 0;font-weight:800;">${bot}</span></span>`;
    }
    function render() {
      const c = cases[ci];
      const den1 = c.b === 1 ? `√${c.a} ${c.sign} 1` : `√${c.a} ${c.sign} √${c.b}`;
      const conj = c.b === 1 ? `√${c.a} ${c.conjSign} 1` : `√${c.a} ${c.conjSign} √${c.b}`;
      el.innerHTML = `
        <div class="card" style="background:linear-gradient(135deg,#eef2ff,#f0fdfa);border:2px solid #6366f1;padding:16px;margin:12px 0;">
          <div style="font-weight:900;font-size:1.05rem;color:#312e81;margin-bottom:6px;">${cfg.title || "🧪 Eşlenik Laboratuvarı"}</div>
          <div style="font-size:0.88rem;color:#475569;margin-bottom:10px;">${cfg.subtitle || "Bir kesir seç ve eşlenik çarpımıyla paydanın nasıl rasyonel tam sayıya dönüştüğünü izle:"}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
            ${cases.map((it, idx) => `<button type="button" class="btn ${idx === ci ? "btn-primary" : "btn-outline"} btn-sm" data-ci="${idx}">${it.label}</button>`).join("")}
          </div>
          <div style="background:#fff;border:1.5px solid #cbd5e1;border-radius:12px;padding:14px;display:flex;flex-wrap:wrap;align-items:center;gap:10px;font-size:1.05rem;color:#0f172a;">
            ${vfrac(c.num, den1)}
            <strong>×</strong>
            ${vfrac(`<span style="color:#4f46e5;">${conj}</span>`, `<span style="color:#4f46e5;">${conj}</span>`)}
            <strong>=</strong>
            ${vfrac(`${c.num}(${conj})`, `<span style="color:#0f766e5;">${c.a} − ${c.b} = ${c.diff}</span>`)}
            <strong>=</strong>
            <span style="background:#dcfce7;color:#166534;padding:6px 12px;border-radius:10px;font-weight:900;border:1.5px solid #86efac;">${c.res}</span>
          </div>
        </div>
      `;
      el.querySelectorAll("[data-ci]").forEach(b => {
        b.onclick = () => { ci = Number(b.dataset.ci); render(); };
      });
    }
    render();
  }

  const HANDLERS = {
    math_conjugate: mountMathConjugate,
    fiz_si_synthesizer: mountFizSiLab,
    fiz_fundamental_forces: mountFizForces4,
    exp_sign: mountExpSign,
    exp_common_factor: mountExpCommonFactor,
    exp_power_law: mountExpPowerLaw,
    radical_simplify: mountRadicalSimplify,
    fiz_si_lab: mountFizSiLab,
    fiz_scalar_vector: mountFizScalarVector,
    fiz_vector_2d: mountFizVector2d,
    fiz_forces_4: mountFizForces4,
    fiz_motion_track: mountFizMotionTrack
  };

  global.JJJMiniSandbox = {
    mount: function (el, cfg) {
      const k = cfg && (cfg.kind || cfg.mode || cfg.type);
      if (!el || !k) return;
      const fn = HANDLERS[k];
      if (fn) fn(el, cfg);
    }
  };
})(window);
