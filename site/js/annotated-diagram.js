/**
 * JJJ Platform v5.0 — Universal Interactive Annotated Diagram Engine
 * Separates clean text-free images (SVG/WebP) from interactive Turkish labels.
 * Works for ALL subjects: Biology, Physics, Math, Geography, History, Literature, Religion!
 * Modes: Explore (show/hide labels + click tooltips) & Quiz (tap the requested part!).
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function (global) {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function mount(el, cfg) {
    const labels = (cfg && (Array.isArray(cfg.labels) ? cfg.labels : (Array.isArray(cfg.hotspots) ? cfg.hotspots : []))) || [];
    if (!el || !cfg || !labels.length) return;
    const imgSrc = cfg.img || cfg.image || "";
    let mode = "explore"; // "explore" | "quiz"
    let showAll = true;
    let activeIdx = 0;
    let quizOrder = labels.map((_, i) => i);
    let qPos = 0;
    let qScore = 0;
    let qDone = false;

    el.innerHTML = `
      <div class="jjj-ad-wrap">
        <div class="jjj-ad-head">
          <div class="jjj-ad-title">🏷️ ${esc(cfg.title || "Etiketli Etkileşimli Şema")}</div>
          <div class="jjj-ad-btns">
            <button type="button" class="jjj-ms-btn active" data-ad="explore">🔍 Keşfet</button>
            <button type="button" class="jjj-ms-btn" data-ad="toggle">👁️ Etiketleri Gizle</button>
            <button type="button" class="jjj-ms-btn" data-ad="quiz">🎯 Etiket Testi</button>
          </div>
        </div>
        <div class="jjj-ad-prompt" id="adPrompt" style="display:none;"></div>
        <div class="jjj-ad-stage" id="adStage">
          ${imgSrc ? `<img src="${esc(imgSrc)}" alt="${esc(cfg.title || "Şema")}" class="jjj-ad-img" />` : (cfg.svgHtml || "")}
          <div class="jjj-ad-pins" id="adPins"></div>
        </div>
        <div class="jjj-ad-info" id="adInfo"></div>
      </div>
    `;

    const pinsEl = el.querySelector("#adPins");
    const infoEl = el.querySelector("#adInfo");
    const promptEl = el.querySelector("#adPrompt");
    const toggleBtn = el.querySelector('[data-ad="toggle"]');
    const exploreBtn = el.querySelector('[data-ad="explore"]');
    const quizBtn = el.querySelector('[data-ad="quiz"]');

    function render() {
      pinsEl.innerHTML = "";
      labels.forEach((lb, i) => {
        const pin = document.createElement("button");
        pin.type = "button";
        pin.className = "jjj-ad-pin" + (mode === "explore" && i === activeIdx ? " active" : "");
        pin.style.left = `${lb.x}%`;
        pin.style.top = `${lb.y}%`;
        pin.innerHTML = `<span class="jjj-ad-dot">${i + 1}</span>` +
          ((mode === "explore" && showAll) ? `<span class="jjj-ad-tag">${esc(lb.label)}</span>` : "");
        pin.onclick = () => {
          if (mode === "explore") {
            activeIdx = i;
            render();
          } else if (!qDone) {
            const targetIdx = quizOrder[qPos];
            if (i === targetIdx) {
              qScore++;
              qPos++;
              if (qPos >= quizOrder.length) {
                qDone = true;
                infoEl.innerHTML = `<span style="color:#34d399;font-weight:800;">🎉 Harika! Tüm ${labels.length} etiketi doğru buldun!</span>`;
                promptEl.textContent = "Etiket testi tamamlandı!";
              } else {
                infoEl.innerHTML = `<span style="color:#34d399;font-weight:800;">✅ Doğru: ${esc(lb.label)}</span> — ${esc(lb.note || lb.detail || "")}`;
                updateQuizPrompt();
              }
            } else {
              infoEl.innerHTML = `<span style="color:#fca5a5;font-weight:800;">❌ Bu nokta "${esc(lb.label)}". Tekrar dene!</span>`;
            }
          }
        };
        pinsEl.appendChild(pin);
      });

      if (mode === "explore") {
        promptEl.style.display = "none";
        const cur = labels[activeIdx] || labels[0];
        infoEl.innerHTML = `<strong style="color:#38bdf8;">${activeIdx + 1}. ${esc(cur.label)}:</strong> ${esc(cur.note || cur.detail || "")}`;
      }
    }

    function updateQuizPrompt() {
      const target = labels[quizOrder[qPos]];
      promptEl.style.display = "block";
      promptEl.innerHTML = `🎯 <strong>Görev (${qPos + 1}/${labels.length}):</strong> Görsel üzerinde <u>${esc(target.label)}</u> noktasını bulup tıkla!`;
    }

    exploreBtn.onclick = () => {
      mode = "explore";
      exploreBtn.classList.add("active");
      quizBtn.classList.remove("active");
      toggleBtn.style.display = "inline-block";
      render();
    };
    toggleBtn.onclick = () => {
      showAll = !showAll;
      toggleBtn.textContent = showAll ? "👁️ Etiketleri Gizle" : "👁️ Etiketleri Göster";
      render();
    };
    quizBtn.onclick = () => {
      mode = "quiz";
      qPos = 0; qScore = 0; qDone = false;
      quizOrder = labels.map((_, i) => i).sort(() => Math.random() - 0.5);
      quizBtn.classList.add("active");
      exploreBtn.classList.remove("active");
      toggleBtn.style.display = "none";
      infoEl.innerHTML = "Görsel üzerindeki numaralı noktalardan doğru olanına dokun!";
      updateQuizPrompt();
      render();
    };

    render();
  }

  global.JJJAnnotatedDiagram = { mount: mount };
})(window);
