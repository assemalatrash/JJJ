/**
 * JJJ Platform — v5.5 Visual Glossary & Infinite Practice Kit (mathfun-kit.js)
 * 100% original educational toolkit inspired by visual-first learning & procedural practice.
 * - Illustrated Pop-up Scientific Glossary (26 Grade 9 Math & Physics terms with bespoke mini-SVGs)
 * - Infinite Procedural Practice Generator with step-by-step solutions (Math U1 + Physics U2A–U2E)
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
window.JJJMathFun = (function () {
  "use strict";

  // ---------------------------------------------------------------------------
  // 1. ILLUSTRATED SCIENTIFIC GLOSSARY (100% Original, TYMM 2026 Aligned)
  // ---------------------------------------------------------------------------
  const GLOSSARY = [
    // --- Grade 9 Mathematics (Unit 1: Real Numbers, Exponents, Radicals) ---
    {
      term: "Üslü İfade",
      aliases: ["Üslü İfadeler", "üslü ifade", "üslü ifadeler"],
      subject: "MAT",
      def: "Bir sayının kendisiyle tekrarlı çarpımını kısa yoldan gösteren aⁿ biçimindeki ifadedir.",
      example: "2⁴ = 2 · 2 · 2 · 2 = 16 (Taban: 2, Üs/Kuvvet: 4)",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/><text x="48" y="50" font-size="30" font-weight="900" fill="#1e3a8a">a</text><text x="68" y="30" font-size="18" font-weight="900" fill="#dc2626">n</text><text x="92" y="46" font-size="15" font-weight="800" fill="#0f172a">= a·a···a</text><text x="122" y="61" font-size="10" font-weight="700" fill="#2563eb">(n tane)</text></svg>`
    },
    {
      term: "Negatif Üs",
      aliases: ["negatif üs", "Negatif Kuvvet"],
      subject: "MAT",
      def: "Sıfırdan farklı bir sayının negatif kuvveti, sayıyı negatif yapmaz; çarpma işlemine göre tersini (1/aⁿ) alır.",
      example: "2⁻³ = 1 / 2³ = 1/8  (Dikkat: sonuç hâlâ pozitiftir!)",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#fef2f2" stroke="#ef4444" stroke-width="2"/><text x="26" y="48" font-size="24" font-weight="900" fill="#991b1b">2⁻³</text><text x="74" y="46" font-size="20" font-weight="900" fill="#475569">→</text><text x="116" y="32" font-size="16" font-weight="900" fill="#059669" text-anchor="middle">1</text><line x1="98" y1="38" x2="134" y2="38" stroke="#0f172a" stroke-width="2.2"/><text x="116" y="56" font-size="16" font-weight="900" fill="#1e3a8a" text-anchor="middle">2³</text></svg>`
    },
    {
      term: "Köklü İfade",
      aliases: ["Köklü İfadeler", "köklü ifade", "köklü ifadeler", "Karekök"],
      subject: "MAT",
      def: "Üslü ifadenin ters işlemidir; 'hangi sayının n. kuvveti bu sayıyı verir?' sorusunun cevabıdır.",
      example: "√49 = 7 çünkü 7² = 49;  ∛27 = 3 çünkü 3³ = 27",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#ecfdf5" stroke="#10b981" stroke-width="2"/><path d="M24 44 L34 54 L46 22 L84 22" fill="none" stroke="#047857" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="64" y="48" font-size="22" font-weight="900" fill="#065f46" text-anchor="middle">49</text><text x="118" y="48" font-size="22" font-weight="900" fill="#1e3a8a">= 7</text></svg>`
    },
    {
      term: "Eşlenik",
      aliases: ["eşlenik", "Eşleniği", "eşleniği"],
      subject: "MAT",
      def: "Paydadaki kökü yok etmek için kullanılan ve çarpıldığında iki kare farkı oluşturan tamamlayıcı ifadedir.",
      example: "(√5 − √2) ifadesinin eşleniği (√5 + √2) olup çarpımları 5 − 2 = 3 olur.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#f5f3ff" stroke="#8b5cf6" stroke-width="2"/><text x="90" y="34" font-size="14" font-weight="900" fill="#5b21b6" text-anchor="middle">(√a − √b)(√a + √b)</text><text x="90" y="56" font-size="16" font-weight="900" fill="#059669" text-anchor="middle">= a − b (Köksüz!)</text></svg>`
    },
    {
      term: "İrrasyonel Sayı",
      aliases: ["İrrasyonel", "irrasyonel", "İrrasyonel Sayılar"],
      subject: "MAT",
      def: "İki tam sayının oranı (a/b) olarak yazılamayan, ondalık kısmı düzensiz ve sonsuz devam eden gerçek sayılardır.",
      example: "√2 ≈ 1,4142..., π ≈ 3,1415..., √3 gibi sayılar irrasyoneldir.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#fffbeb" stroke="#f59e0b" stroke-width="2"/><text x="90" y="36" font-size="20" font-weight="900" fill="#b45309" text-anchor="middle">√2 , π , √5</text><text x="90" y="56" font-size="11" font-weight="800" fill="#78350f" text-anchor="middle">a/b şeklinde yazılamaz (ℝ \ ℚ)</text></svg>`
    },
    {
      term: "Rasyonel Sayı",
      aliases: ["Rasyonel", "rasyonel", "Rasyonel Sayılar"],
      subject: "MAT",
      def: "Paydası sıfırdan farklı olmak üzere a/b kesri şeklinde yazılabilen tüm sayılardır (ℚ).",
      example: "−3, 0, 2/5, 0,75 ve √16 (= 4) rasyonel sayılardır.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/><text x="90" y="35" font-size="18" font-weight="900" fill="#1d4ed8" text-anchor="middle">ℚ = { a/b | b ≠ 0 }</text><text x="90" y="56" font-size="11.5" font-weight="700" fill="#334155" text-anchor="middle">Örn: 3/4 , −5 , 0,25 , √9</text></svg>`
    },
    {
      term: "Bilimsel Gösterim",
      aliases: ["bilimsel gösterim"],
      subject: "MAT",
      def: "Çok büyük veya çok küçük sayıların 1 ≤ |a| < 10 olmak üzere a × 10ⁿ biçiminde yazılmasıdır.",
      example: "Işık hızı: 300 000 000 m/s = 3 × 10⁸ m/s",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#ecfeff" stroke="#06b6d4" stroke-width="2"/><text x="90" y="38" font-size="20" font-weight="900" fill="#0e7490" text-anchor="middle">a × 10ⁿ</text><text x="90" y="57" font-size="11" font-weight="800" fill="#155e75" text-anchor="middle">1 ≤ |a| &lt; 10 olmalıdır</text></svg>`
    },

    // --- Grade 9 Physics (Units 2A–2E) ---
    {
      term: "Temel Nicelik",
      aliases: ["Temel Nicelikler", "temel nicelik", "temel nicelikler"],
      subject: "FIZ",
      def: "Tek başına doğrudan ölçülebilen ve başka niceliklere bağlı olmayan 7 ana büyüklüktür (KISA MUZ).",
      example: "Kütle (kg), Işık Şiddeti (cd), Sıcaklık (K), Akım (A), Madde Miktarı (mol), Uzunluk (m), Zaman (s).",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/><text x="90" y="34" font-size="17" font-weight="900" fill="#1d4ed8" text-anchor="middle">K I S A   M U Z</text><text x="90" y="55" font-size="10.5" font-weight="800" fill="#475569" text-anchor="middle">7 Temel Nicelik • Tamamı Skaler</text></svg>`
    },
    {
      term: "Türetilmiş Nicelik",
      aliases: ["Türetilmiş Nicelikler", "türetilmiş nicelik", "türetilmiş nicelikler"],
      subject: "FIZ",
      def: "Birden fazla temel niceliğin matematiksel ilişkisiyle elde edilen fiziksel büyüklüktür.",
      example: "Sürat (m/s), Özkütle (kg/m³), Kuvvet (N = kg·m/s²), Basınç (N/m²).",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#f5f3ff" stroke="#7c3aed" stroke-width="2"/><rect x="16" y="22" width="38" height="24" rx="6" fill="#ddd6fe"/><text x="35" y="38" font-size="11" font-weight="900" fill="#5b21b6" text-anchor="middle">m</text><text x="64" y="39" font-size="16" font-weight="900" fill="#5b21b6" text-anchor="middle">÷</text><rect x="74" y="22" width="34" height="24" rx="6" fill="#ddd6fe"/><text x="91" y="38" font-size="11" font-weight="900" fill="#5b21b6" text-anchor="middle">s</text><text x="119" y="39" font-size="15" font-weight="900" fill="#5b21b6" text-anchor="middle">=</text><text x="148" y="39" font-size="14" font-weight="900" fill="#059669" text-anchor="middle">m/s</text><text x="90" y="61" font-size="10" font-weight="700" fill="#6b21a8" text-anchor="middle">Temellerden türetilir</text></svg>`
    },
    {
      term: "Skaler Nicelik",
      aliases: ["Skaler", "skaler", "skaler nicelik"],
      subject: "FIZ",
      def: "Yalnızca bir sayı ve birimle tam olarak tanımlanan, yön bilgisi gerektirmeyen büyüklüktür.",
      example: "5 kg elma, 300 K sıcaklık, 12 s süre, 20 m/s sürat.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#ecfdf5" stroke="#10b981" stroke-width="2"/><circle cx="44" cy="38" r="18" fill="#a7f3d0" stroke="#059669" stroke-width="2"/><text x="44" y="43" font-size="14" font-weight="900" fill="#065f46" text-anchor="middle">5 kg</text><text x="118" y="34" font-size="13" font-weight="900" fill="#065f46" text-anchor="middle">Sayı + Birim</text><text x="118" y="52" font-size="11" font-weight="700" fill="#047857" text-anchor="middle">(Yön YOKTUR)</text></svg>`
    },
    {
      term: "Vektörel Nicelik",
      aliases: ["Vektörel", "vektörel", "vektörel nicelik", "Vektör", "vektör"],
      subject: "FIZ",
      def: "Sayı ve birimin yanında mutlaka yön ve doğrultu bilgisi gerektiren, ok ile gösterilen büyüklüktür.",
      example: "Doğu yönünde 25 N kuvvet, Kuzey yönünde 60 km/h hız, yer değiştirme.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/><line x1="28" y1="38" x2="140" y2="38" stroke="#d97706" stroke-width="4" stroke-linecap="round"/><polygon points="154,38 136,28 136,48" fill="#d97706"/><text x="90" y="25" font-size="11" font-weight="900" fill="#92400e" text-anchor="middle">Büyüklük + Yön</text><text x="90" y="59" font-size="10.5" font-weight="700" fill="#b45309" text-anchor="middle">Örn: F = 20 N (Doğu)</text></svg>`
    },
    {
      term: "Bileşke Vektör",
      aliases: ["bileşke vektör", "Bileşke", "bileşke", "Net Kuvvet"],
      subject: "FIZ",
      def: "İki veya daha fazla vektörün tek başına yaptığı etkiyi gösteren toplam (net) vektördür (R).",
      example: "Sağa 12 N ve sola 5 N kuvvetin bileşkesi sağa 7 N olur.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/><line x1="22" y1="54" x2="90" y2="54" stroke="#2563eb" stroke-width="3"/><line x1="90" y1="54" x2="142" y2="22" stroke="#10b981" stroke-width="3"/><line x1="22" y1="54" x2="142" y2="22" stroke="#ef4444" stroke-width="3.5" stroke-dasharray="5,3"/><text x="76" y="30" font-size="13" font-weight="900" fill="#dc2626">R = A + B</text></svg>`
    },
    {
      term: "Yer Değiştirme",
      aliases: ["yer değiştirme"],
      subject: "FIZ",
      def: "Hareketlinin ilk konumundan son konumuna çizilen en kısa yönlü doğru parçasıdır (Δx, vektörel).",
      example: "Tam bir çember turu atıp başlangıca dönen koşucunun yer değiştirmesi 0 m olur.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#fdf2f8" stroke="#ec4899" stroke-width="2"/><path d="M26 52 Q90 8 150 48" fill="none" stroke="#94a3b8" stroke-width="2.5" stroke-dasharray="4,3"/><line x1="26" y1="52" x2="144" y2="48" stroke="#db2777" stroke-width="3.5"/><polygon points="154,48 140,41 140,55" fill="#db2777"/><text x="90" y="62" font-size="10.5" font-weight="900" fill="#be185d" text-anchor="middle">Δx: En kısa yönlü mesafe</text></svg>`
    },
    {
      term: "Sürat",
      aliases: ["sürat"],
      subject: "FIZ",
      def: "Birim zamanda alınan toplam yoldur (Sürat = Alınan Yol / Zaman). Skalerdir ve birimi m/s'dir.",
      example: "200 m yolu 10 s'de koşan sporcunun sürati 200 / 10 = 20 m/s'dir.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#ecfdf5" stroke="#10b981" stroke-width="2"/><text x="90" y="34" font-size="15" font-weight="900" fill="#047857" text-anchor="middle">Sürat = Yol / Zaman</text><text x="90" y="55" font-size="11" font-weight="800" fill="#065f46" text-anchor="middle">Skaler • Birim: m/s</text></svg>`
    },
    {
      term: "Hız",
      aliases: ["hız", "Ortalama Hız"],
      subject: "FIZ",
      def: "Birim zamandaki yer değiştirmedir (Hız = Yer Değiştirme / Zaman). Vektöreldir ve birimi m/s'dir.",
      example: "Doğuya 100 m yer değiştiren araç bunu 5 s'de yaparsa hızı doğuya 20 m/s olur.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/><text x="90" y="34" font-size="14" font-weight="900" fill="#1d4ed8" text-anchor="middle">Hız = Yer Değiştirme / Zaman</text><text x="90" y="55" font-size="11" font-weight="800" fill="#1e40af" text-anchor="middle">Vektörel (Yönlü) • Birim: m/s</text></svg>`
    },
    {
      term: "İvme",
      aliases: ["ivme"],
      subject: "FIZ",
      def: "Birim zamandaki hız değişimidir; bir cisim hızlandığında, yavaşladığında veya yön değiştirdiğinde ivmelenir (m/s²).",
      example: "Durgun hâlden gaza basan araba veya frene basan bisiklet ivmeli hareket yapar.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#fff7ed" stroke="#f97316" stroke-width="2"/><text x="90" y="35" font-size="15" font-weight="900" fill="#c2410c" text-anchor="middle">Hız Değişimi / Zaman</text><text x="90" y="55" font-size="11" font-weight="800" fill="#9a3412" text-anchor="middle">Vektörel • Birim: m/s²</text></svg>`
    },
    {
      term: "Öteleme Hareketi",
      aliases: ["Öteleme", "öteleme"],
      subject: "FIZ",
      def: "Cismin tüm noktalarının aynı yönde ve eşit miktarda yer değiştirdiği hareket türüdür.",
      example: "Düz yolda kayan kızak veya asansör kabininin hareketi.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/><rect x="24" y="28" width="28" height="22" rx="5" fill="#93c5fd"/><line x1="60" y1="39" x2="112" y2="39" stroke="#2563eb" stroke-width="3"/><polygon points="122,39 109,32 109,46" fill="#2563eb"/><rect x="128" y="28" width="28" height="22" rx="5" fill="#2563eb"/></svg>`
    },
    {
      term: "Titreşim Hareketi",
      aliases: ["Titreşim", "titreşim"],
      subject: "FIZ",
      def: "Bir cismin denge konumu etrafında ileri-geri gidip gelme hareketidir.",
      example: "Gitar teli, salıncak ve ses çıkaran diyapazon.",
      svg: `<svg viewBox="0 0 180 76" width="180" height="76"><rect x="6" y="8" width="168" height="60" rx="12" fill="#ecfdf5" stroke="#10b981" stroke-width="2"/><path d="M24 38 Q56 12 90 38 T156 38" fill="none" stroke="#059669" stroke-width="3.2"/><path d="M24 38 Q56 64 90 38 T156 38" fill="none" stroke="#34d399" stroke-width="2" stroke-dasharray="4,3"/></svg>`
    }
  ];

  // Build lookup map
  const TERM_MAP = {};
  GLOSSARY.forEach(item => {
    TERM_MAP[item.term.toLowerCase()] = item;
    (item.aliases || []).forEach(al => { TERM_MAP[al.toLowerCase()] = item; });
  });

  let popEl = null;
  function ensurePopover() {
    if (popEl) return popEl;
    popEl = document.createElement("div");
    popEl.className = "jjj-gloss-modal";
    popEl.innerHTML = `
      <div class="jjj-gloss-card">
        <div class="jjj-gloss-head">
          <span class="tag" id="glossSubjTag">📖 Görsel Kavram</span>
          <button type="button" class="btn btn-outline btn-sm" id="glossCloseBtn">✕ Kapat</button>
        </div>
        <h3 id="glossTitle" style="margin:8px 0 6px;"></h3>
        <div id="glossSvg" style="text-align:center;margin:8px 0;"></div>
        <p id="glossDef" style="margin:6px 0;font-size:0.95rem;line-height:1.5;"></p>
        <div id="glossEx" class="jjj-gloss-ex"></div>
      </div>
    `;
    document.body.appendChild(popEl);
    popEl.addEventListener("click", (e) => {
      if (e.target === popEl || e.target.closest("#glossCloseBtn")) {
        popEl.classList.remove("open");
      }
    });
    return popEl;
  }

  function showTerm(item) {
    if (!item) return;
    const modal = ensurePopover();
    modal.querySelector("#glossSubjTag").textContent = item.subject === "MAT" ? "📐 Matematik Kavramı" : "⚡ Fizik Kavramı";
    modal.querySelector("#glossTitle").textContent = item.term;
    modal.querySelector("#glossSvg").innerHTML = item.svg || "";
    modal.querySelector("#glossDef").textContent = item.def;
    modal.querySelector("#glossEx").innerHTML = `<strong>💡 Örnek:</strong> ${item.example}`;
    modal.classList.add("open");
  }

  function openGlossaryBrowser(subjectHint) {
    let br = document.getElementById("jjjGlossBrowser");
    if (!br) {
      br = document.createElement("div");
      br.id = "jjjGlossBrowser";
      br.className = "jjj-gloss-modal";
      br.innerHTML = `
        <div class="jjj-gloss-card jjj-gloss-browser-card">
          <div class="jjj-gloss-head">
            <strong>📖 Görsel Kavram Sözlüğü</strong>
            <button type="button" class="btn btn-outline btn-sm" id="glossBrClose">✕ Kapat</button>
          </div>
          <input type="text" id="glossSearchInp" class="text-input" placeholder="Kavram ara (örn: Vektörel, Eşlenik, Sürat)..." style="width:100%;margin:10px 0;" />
          <div id="glossBrList" class="jjj-gloss-br-list"></div>
        </div>
      `;
      document.body.appendChild(br);
      br.addEventListener("click", (e) => {
        if (e.target === br || e.target.closest("#glossBrClose")) br.classList.remove("open");
      });
    }
    const listEl = br.querySelector("#glossBrList");
    const inp = br.querySelector("#glossSearchInp");
    const renderList = (q) => {
      const needle = (q || "").trim().toLowerCase();
      const filtered = GLOSSARY.filter(g => {
        if (subjectHint && !needle && g.subject !== subjectHint) return false;
        if (!needle) return true;
        return g.term.toLowerCase().includes(needle) || g.def.toLowerCase().includes(needle);
      });
      listEl.innerHTML = filtered.map((g, idx) => `
        <div class="jjj-gloss-row" data-gterm="${g.term}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <strong style="color:var(--primary,#2563eb);">${g.term}</strong>
            <span class="tag">${g.subject === "MAT" ? "Matematik" : "Fizik"}</span>
          </div>
          <div style="text-align:center;margin:6px 0;">${g.svg}</div>
          <p style="margin:4px 0;font-size:0.88rem;">${g.def}</p>
          <div class="jjj-gloss-ex" style="font-size:0.82rem;"><strong>💡</strong> ${g.example}</div>
        </div>
      `).join("") || `<p style="color:var(--text-muted);text-align:center;">Eşleşen kavram bulunamadı.</p>`;
    };
    inp.value = "";
    inp.oninput = () => renderList(inp.value);
    renderList("");
    br.classList.add("open");
  }

  // Auto-link first occurrence of glossary terms inside slide prose (safe text-node walker)
  function highlightTerms(rootEl) {
    if (!rootEl) return;
    const seen = new Set();
    const sortedKeys = Object.keys(TERM_MAP).sort((a, b) => b.length - a.length);
    const regex = new RegExp(`(${sortedKeys.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");

    const containers = rootEl.querySelectorAll("p, li, .idea-card p");
    containers.forEach(node => {
      if (node.dataset.jjjGlossDone === "1") return;
      if (node.closest(".katex, .formula-box, .audio-bar, button, a, svg, .jjj-inf-card")) return;
      node.dataset.jjjGlossDone = "1";

      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let tn;
      while ((tn = walker.nextNode())) {
        if (tn.parentElement && !tn.parentElement.closest(".katex, .jjj-gloss-term, button, a, code")) {
          textNodes.push(tn);
        }
      }
      textNodes.forEach(textNode => {
        const val = textNode.nodeValue;
        if (!val || val.trim().length < 3) return;
        regex.lastIndex = 0;
        let match;
        while ((match = regex.exec(val)) !== null) {
          const hit = match[0];
          const item = TERM_MAP[hit.toLowerCase()];
          if (!item || seen.has(item.term)) continue;
          seen.add(item.term);

          const before = document.createTextNode(val.slice(0, match.index));
          const span = document.createElement("button");
          span.type = "button";
          span.className = "jjj-gloss-term";
          span.textContent = hit;
          span.title = `📖 ${item.term} — Görsel tanımı gör`;
          span.onclick = (e) => { e.stopPropagation(); showTerm(item); };
          const after = document.createTextNode(val.slice(match.index + hit.length));

          const frag = document.createDocumentFragment();
          frag.appendChild(before);
          frag.appendChild(span);
          frag.appendChild(after);
          textNode.parentNode.replaceChild(frag, textNode);
          break; // max 1 highlight per text node for clean reading
        }
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 2. INFINITE PROCEDURAL PRACTICE GENERATOR (Math U1 + Physics U2A–U2E)
  // ---------------------------------------------------------------------------
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function makeChoices(correctVal, wrongVals) {
    const uniq = [String(correctVal)];
    wrongVals.forEach(w => {
      const s = String(w);
      if (!uniq.includes(s) && uniq.length < 4) uniq.push(s);
    });
    let pad = 1;
    while (uniq.length < 4) {
      const candidate = String(Number(correctVal) ? Number(correctVal) + pad * 2 : `${correctVal} (${pad})`);
      if (!uniq.includes(candidate)) uniq.push(candidate);
      pad++;
    }
    const mixed = shuffle(uniq);
    return { options: mixed, answerIndex: mixed.indexOf(String(correctVal)) };
  }

  function genMathQuestion() {
    const kind = randInt(1, 5);
    if (kind === 1) {
      // Exponent product rule: a^m * a^n
      const base = randInt(2, 5);
      const m = randInt(2, 5);
      const n = randInt(1, 4);
      const ans = `${base}<sup>${m + n}</sup>`;
      const { options, answerIndex } = makeChoices(ans, [
        `${base}<sup>${m * n}</sup>`,
        `${base * 2}<sup>${m + n}</sup>`,
        `${base}<sup>${Math.abs(m - n) || 1}</sup>`
      ]);
      return {
        tag: "Üslü İfadelerde Çarpma",
        prompt: `<strong>${base}<sup>${m}</sup> · ${base}<sup>${n}</sup></strong> işleminin sonucu aşağıdakilerden hangisidir?`,
        options, answerIndex,
        steps: [
          `Tabanlar aynı (${base}) olduğundan üsler <strong>toplanır</strong>.`,
          `Üs toplamı: ${m} + ${n} = <strong>${m + n}</strong>.`,
          `Sonuç: <strong>${base}<sup>${m + n}</sup></strong> olur.`
        ]
      };
    }
    if (kind === 2) {
      // Negative base sign trap: (-a)^2 - a^2 + k^0
      const a = randInt(2, 5);
      const k = randInt(3, 9);
      const val = (a * a) - (a * a) + 1; // always 1, let's vary!
      const b = randInt(2, 4);
      const res = (a * a) - (b * b) + 1;
      const { options, answerIndex } = makeChoices(res, [-(a * a) - (b * b) + 1, res + 2, (a * a) + (b * b)]);
      return {
        tag: "İşaret & Sıfırıncı Kuvvet",
        prompt: `<strong>(−${a})<sup>2</sup> − ${b}<sup>2</sup> + ${k}<sup>0</sup></strong> işleminin sonucu kaçtır?`,
        options, answerIndex,
        steps: [
          `Parantezli çift kuvvet pozitiftir: (−${a})<sup>2</sup> = <strong>+${a * a}</strong>.`,
          `Parantezsiz eksi dışarıda kalır: −${b}<sup>2</sup> = <strong>−${b * b}</strong>.`,
          `Sıfırdan farklı her sayının 0. kuvveti 1'dir: ${k}<sup>0</sup> = <strong>1</strong>.`,
          `Toplam: ${a * a} − ${b * b} + 1 = <strong>${res}</strong>.`
        ]
      };
    }
    if (kind === 3) {
      // Simplifying radicals: k√c + m√c - n√c
      const rad = [2, 3, 5, 7][randInt(0, 3)];
      const a = randInt(3, 8), b = randInt(2, 6), c = randInt(1, 4);
      const coeff = a + b - c;
      const ans = `${coeff}√${rad}`;
      const { options, answerIndex } = makeChoices(ans, [
        `${a + b + c}√${rad}`,
        `${coeff}√${rad * 2}`,
        `${Math.max(1, coeff - 2)}√${rad}`
      ]);
      return {
        tag: "Köklü İfadelerde Toplama–Çıkarma",
        prompt: `<strong>${a}√${rad} + ${b}√${rad} − ${c}√${rad}</strong> işleminin sonucu nedir?`,
        options, answerIndex,
        steps: [
          `Tüm terimlerin kök içi aynı (√${rad}) olduğundan katsayılar toplanıp çıkarılır.`,
          `Katsayı hesabı: ${a} + ${b} − ${c} = <strong>${coeff}</strong>.`,
          `Sonuç: <strong>${coeff}√${rad}</strong>.`
        ]
      };
    }
    if (kind === 4) {
      // Conjugate product: (√a - √b)(√a + √b)
      const a = randInt(6, 15);
      const b = randInt(2, a - 1);
      const res = a - b;
      const { options, answerIndex } = makeChoices(res, [a + b, `√${a - b}`, (a - b) * 2]);
      return {
        tag: "Eşlenik Çarpımı",
        prompt: `<strong>(√${a} − √${b}) · (√${a} + √${b})</strong> çarpımının sonucu kaçtır?`,
        options, answerIndex,
        steps: [
          `İki kare farkı özdeşliği uygulanır: (√a − √b)(√a + √b) = a − b.`,
          `Kökler karesi alınarak kalkar: ${a} − ${b} = <strong>${res}</strong>.`
        ]
      };
    }
    // Kind 5: Negative exponent fraction
    const base = randInt(2, 4);
    const exp = randInt(2, 3);
    const denom = Math.pow(base, exp);
    const ans = `1/${denom}`;
    const { options, answerIndex } = makeChoices(ans, [`−${denom}`, `−1/${denom}`, `${denom}`]);
    return {
      tag: "Negatif Üs Kuralı",
      prompt: `<strong>${base}<sup>−${exp}</sup></strong> ifadesinin değeri aşağıdakilerden hangisidir?`,
      options, answerIndex,
      steps: [
        `Negatif üs, sayının işaretini değiştirmez; çarpma işlemine göre tersini alır: a⁻ⁿ = 1/aⁿ.`,
        `${base}<sup>${exp}</sup> = ${denom} olduğundan sonuç <strong>1/${denom}</strong> olur.`
      ]
    };
  }

  function genPhysicsQuestion(unitKey) {
    const uk = String(unitKey || "").toUpperCase();
    const pool = [];
    if (uk.includes("U2C")) pool.push(1, 2);
    else if (uk.includes("U2E")) pool.push(3, 4);
    else if (uk.includes("U2B")) pool.push(5, 6);
    else pool.push(1, 2, 3, 4, 5, 6);

    const kind = pool[randInt(0, pool.length - 1)];
    if (kind === 1) {
      // 1D opposite vectors resultant
      const right = randInt(12, 30);
      const left = randInt(4, right - 3);
      const net = right - left;
      const ans = `Doğu yönünde ${net} N`;
      const { options, answerIndex } = makeChoices(ans, [
        `Batı yönünde ${net} N`,
        `Doğu yönünde ${right + left} N`,
        `Batı yönünde ${right + left} N`
      ]);
      return {
        tag: "1 Boyutta Bileşke Kuvvet",
        prompt: `Bir cisme <strong>Doğu</strong> yönünde <strong>${right} N</strong> ve <strong>Batı</strong> yönünde <strong>${left} N</strong> kuvvet uygulanıyor. Bileşke kuvvet (R) nedir?`,
        options, answerIndex,
        steps: [
          `Zıt yönlü vektörlerde bileşkenin büyüklüğü <strong>çıkarma</strong> ile bulunur: ${right} − ${left} = <strong>${net} N</strong>.`,
          `Bileşkenin yönü her zaman <strong>büyük olan kuvvetin</strong> yönündedir (Doğu).`,
          `Sonuç: <strong>Doğu yönünde ${net} N</strong>.`
        ]
      };
    }
    if (kind === 2) {
      // 2D Cartesian perpendicular vectors (3-4-5, 6-8-10, 5-12-13, 9-12-15)
      const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]];
      const [a, b, c] = triples[randInt(0, triples.length - 1)];
      const ans = `${c} N`;
      const { options, answerIndex } = makeChoices(ans, [`${a + b} N`, `${Math.abs(b - a)} N`, `${c + 2} N`]);
      return {
        tag: "Dik Vektörlerin Bileşkesi (Kartezyen)",
        prompt: `Doğuya <strong>${a} N</strong> ve Kuzeye <strong>${b} N</strong> büyüklüğündeki birbirine dik iki kuvvetin bileşkesi kaç N olur?`,
        options, answerIndex,
        steps: [
          `Birbirine dik iki vektörün bileşkesi Pisagor bağıntısıyla bulunur: R² = ${a}² + ${b}².`,
          `R² = ${a * a} + ${b * b} = ${c * c}.`,
          `R = √${c * c} = <strong>${c} N</strong>.`
        ]
      };
    }
    if (kind === 3) {
      // Speed calculation (m/s)
      const t = randInt(4, 12);
      const v = randInt(5, 25);
      const d = v * t;
      const ans = `${v} m/s`;
      const { options, answerIndex } = makeChoices(ans, [`${v + 4} m/s`, `${Math.max(2, v - 3)} m/s`, `${d + t} m/s`]);
      return {
        tag: "Sürat Hesaplama",
        prompt: `Doğrusal bir pistte <strong>${d} m</strong> yolu <strong>${t} s</strong> sürede tamamlayan bir koşucunun ortalama sürati kaç m/s'dir?`,
        options, answerIndex,
        steps: [
          `Sürat = Alınan Yol / Geçen Zaman formülü kullanılır.`,
          `Sürat = ${d} m / ${t} s = <strong>${v} m/s</strong>.`
        ]
      };
    }
    if (kind === 4) {
      // Path vs Displacement (walk east then back west)
      const east = randInt(30, 80);
      const west = randInt(10, east - 10);
      const disp = east - west;
      const path = east + west;
      const ans = `Alınan yol ${path} m, Yer değiştirme ${disp} m`;
      const { options, answerIndex } = makeChoices(ans, [
        `Alınan yol ${disp} m, Yer değiştirme ${path} m`,
        `Alınan yol ${path} m, Yer değiştirme ${path} m`,
        `Alınan yol ${east} m, Yer değiştirme ${west} m`
      ]);
      return {
        tag: "Alınan Yol ve Yer Değiştirme",
        prompt: `Bir öğrenci önce Doğuya <strong>${east} m</strong> yürüyüp ardından Batıya <strong>${west} m</strong> geri dönüyor. Alınan yol ve yer değiştirme büyüklüğü nedir?`,
        options, answerIndex,
        steps: [
          `<strong>Alınan yol</strong> (skaler) tüm adımların toplamıdır: ${east} + ${west} = <strong>${path} m</strong>.`,
          `<strong>Yer değiştirme</strong> (vektörel) ilk ve son konum arası en kısa mesafedir: ${east} − ${west} = <strong>${disp} m</strong>.`
        ]
      };
    }
    if (kind === 5) {
      // Scalar vs Vector classification
      const items = [
        { q: "Kütle (kg), Zaman (s), Sıcaklık (K)", ans: "Tamamı Skaler ve Temeldir" },
        { q: "Kuvvet (N), Hız (m/s), Yer Değiştirme (m)", ans: "Tamamı Vektörel ve Türetilmiştir" },
        { q: "Sürat (m/s), Özkütle (kg/m³), Enerji (J)", ans: "Tamamı Skaler ve Türetilmiştir" }
      ];
      const pick = items[randInt(0, items.length - 1)];
      const { options, answerIndex } = makeChoices(pick.ans, [
        "Tamamı Skaler ve Temeldir",
        "Tamamı Vektörel ve Türetilmiştir",
        "Tamamı Skaler ve Türetilmiştir",
        "Tamamı Vektörel ve Temeldir"
      ]);
      return {
        tag: "Nicelik Sınıflandırma",
        prompt: `<strong>${pick.q}</strong> grubu için aşağıdakilerden hangisi doğrudur?`,
        options, answerIndex,
        steps: [
          `KISA MUZ (7 temel nicelik) tamamen skalerdir; hiçbir temel nicelik vektörel değildir.`,
          `Bu nedenle doğru sınıflandırma: <strong>${pick.ans}</strong>.`
        ]
      };
    }
    // Kind 6: SI Derived Unit ratio
    const units = [
      { name: "Özkütle", unit: "kg/m³", rel: "Kütle / Hacim" },
      { name: "Sürat", unit: "m/s", rel: "Alınan Yol / Zaman" },
      { name: "Basınç", unit: "N/m²", rel: "Kuvvet / Yüzey Alanı" },
      { name: "Güç", unit: "J/s", rel: "Enerji / Zaman" }
    ];
    const u = units[randInt(0, units.length - 1)];
    const { options, answerIndex } = makeChoices(u.unit, units.filter(x => x.unit !== u.unit).map(x => x.unit));
    return {
      tag: "SI Türetilmiş Oran Birimi",
      prompt: `<strong>${u.name}</strong> niceliğinin SI sistemindeki oran birimi aşağıdakilerden hangisidir?`,
      options, answerIndex,
      steps: [
        `${u.name} = ${u.rel} ilişkisiyle tanımlanır.`,
        `Bu oranın SI birimi <strong>${u.unit}</strong> olarak yazılır.`
      ]
    };
  }

  function mountToolkitBar(opts) {
    const mount = document.getElementById("learningToolkitMount");
    if (!mount || mount.dataset.jjjMfMounted === "1") return;
    mount.dataset.jjjMfMounted = "1";

    const subject = String((opts && opts.subject) || "").toUpperCase().includes("MAT") ? "MAT" : "FIZ";
    const unitKey = (opts && opts.unitKey) || "";
    const showGenerator = Boolean(opts && opts.enableInfinitePractice);

    const bar = document.createElement("div");
    bar.className = "jjj-mf-bar";
    bar.innerHTML = `
      <div class="jjj-mf-actions">
        <button type="button" class="btn btn-outline btn-sm" id="btnOpenGlossary">📖 Görsel Kavram Sözlüğü</button>
        ${showGenerator ? `<button type="button" class="btn btn-accent btn-sm" id="btnToggleInfGen">🎲 Sonsuz Alıştırma Üret (Adım Adım Çözümlü)</button>` : ""}
      </div>
      ${showGenerator ? `<div id="jjjInfGenPanel" class="jjj-inf-card" style="display:none;"></div>` : ""}
    `;
    mount.appendChild(bar);

    bar.querySelector("#btnOpenGlossary").onclick = () => openGlossaryBrowser(subject);

    if (showGenerator) {
      const panel = bar.querySelector("#jjjInfGenPanel");
      let solved = 0, infStreak = 0;

      function renderNewProblem() {
        const q = subject === "MAT" ? genMathQuestion() : genPhysicsQuestion(unitKey);
        panel.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <div>
              <span class="tag green">🎲 Sonsuz Alıştırma</span>
              <span class="tag" style="margin-left:6px;">${q.tag}</span>
            </div>
            <div style="display:flex;gap:8px;align-items:center;">
              <span class="tag amber">✅ Doğru: ${solved} • 🔥 Seri: ${infStreak}</span>
              <button type="button" class="btn btn-primary btn-sm" id="btnNextInfQ">🎲 Yeni Soru Üret</button>
            </div>
          </div>
          <div style="font-size:1.05rem;font-weight:700;margin-bottom:12px;">${q.prompt}</div>
          <div class="jjj-inf-opts">
            ${q.options.map((op, i) => `
              <button type="button" class="option-btn jjj-inf-opt" data-idx="${i}">
                <span class="tag">${String.fromCharCode(65 + i)}</span>
                <span>${op}</span>
              </button>
            `).join("")}
          </div>
          <div id="jjjInfFb" class="feedback-banner" style="margin-top:10px;"></div>
          <div id="jjjInfSteps" class="jjj-inf-steps" style="display:none;">
            <strong>📝 Adım Adım Çözüm:</strong>
            <ol style="margin:6px 0 0 18px;padding:0;">
              ${q.steps.map(st => `<li style="margin:4px 0;">${st}</li>`).join("")}
            </ol>
          </div>
        `;

        let locked = false;
        panel.querySelector("#btnNextInfQ").onclick = () => {
          if (window.AssemEngine && AssemEngine.sfx) AssemEngine.sfx.click();
          renderNewProblem();
        };
        panel.querySelectorAll(".jjj-inf-opt").forEach(btn => {
          btn.onclick = () => {
            if (locked) return;
            locked = true;
            const picked = Number(btn.dataset.idx);
            const fb = panel.querySelector("#jjjInfFb");
            const stEl = panel.querySelector("#jjjInfSteps");
            stEl.style.display = "block";
            if (picked === q.answerIndex) {
              btn.classList.add("correct");
              solved++;
              infStreak++;
              fb.className = "feedback-banner show ok";
              fb.textContent = `🎉 Harika! Doğru çözdün (+15 XP • +10 🪙) — Yeni soru üreterek serini büyüt!`;
              if (window.AssemEngine) {
                AssemEngine.addRewards(15, 10);
                AssemEngine.sfx.correct();
              }
            } else {
              btn.classList.add("wrong");
              const rightBtn = panel.querySelector(`.jjj-inf-opt[data-idx="${q.answerIndex}"]`);
              if (rightBtn) rightBtn.classList.add("correct");
              infStreak = 0;
              fb.className = "feedback-banner show err";
              fb.textContent = `❌ Bu kez olmadı — Aşağıdaki adım adım çözümü incele ve yeni bir soru dene!`;
              if (window.AssemEngine && AssemEngine.sfx) AssemEngine.sfx.wrong();
            }
          };
        });
      }

      bar.querySelector("#btnToggleInfGen").onclick = () => {
        const isOpen = panel.style.display !== "none";
        panel.style.display = isOpen ? "none" : "block";
        if (!isOpen) renderNewProblem();
      };
    }
  }

  // Auto-boot on lesson.html & practice.html
  function autoBoot() {
    const slideMount = document.getElementById("slideMount");
    if (!slideMount) return;
    const params = new URLSearchParams(window.location.search);
    const unitKey = (params.get("unit") || "").toUpperCase();
    const isPractice = window.location.pathname.toLowerCase().includes("practice");
    const subject = unitKey.includes("MAT") ? "MAT" : "FIZ";

    mountToolkitBar({ subject, unitKey, enableInfinitePractice: isPractice });
    highlightTerms(slideMount);

    const obs = new MutationObserver(() => {
      requestAnimationFrame(() => highlightTerms(slideMount));
    });
    obs.observe(slideMount, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoBoot);
  } else {
    autoBoot();
  }

  return { GLOSSARY, showTerm, openGlossaryBrowser, highlightTerms, mountToolkitBar };
})();
