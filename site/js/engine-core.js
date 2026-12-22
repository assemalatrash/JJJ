/**
 * JJJ Eğitim Platformu — Çekirdek Ön Yüz Motoru (v4.0)
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 *
 * Özellikler:
 * - Yerel Çevrimdışı KaTeX (formatMathHtml + renderKatexSafe + <bdi> ve backtick koruması)
 * - Dış Laboratuvarlar + Zorunlu Görev Listesi (numeric, mcq, confirm/check)
 * - Etkileşimli sandboxGame Motoru (postMessage köprüsü + ev.source doğrulaması)
 * - Gelişmiş matchPairs (derangementShuffle + Sürükle-Bırak + Tıkla-Bağla + SVG Bezier çizgileri)
 * - İsteğe Bağlı Alt Alta İşlem Tahtası (sadece showVerticalBoard: true ile açılır, Regex yok)
 * - Bulut Otomatik Kayıt (~2 sn debounce, localStorage + Google Apps Script)
 */
(function (global) {
  "use strict";

  const CFG = global.JJJ_CONFIG || {
    AUTOSAVE_DEBOUNCE_MS: 2000,
    API_URL: "",
    STORAGE_KEYS: {
      STUDENT_ID: "jjj_student_id_v4",
      STUDENT_NAME: "jjj_student_name_v4",
      AVATAR_ID: "jjj_avatar_id_v4",
      XP: "jjj_xp_v4",
      COINS: "jjj_coins_v4",
      PROGRESS: "jjj_progress_v4"
    }
  };

  /* --------------------------------------------------------------------------
   * 1. SVG Avatarlar ve Öğrenci Deneyimi
   * -------------------------------------------------------------------------- */
  const SVG_AVATARS = [
    {
      id: "owl",
      name: "Bilge Baykuş",
      svg: '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#0d9488"/><circle cx="22" cy="28" r="8" fill="#fff"/><circle cx="42" cy="28" r="8" fill="#fff"/><circle cx="22" cy="28" r="4" fill="#0f2544"/><circle cx="42" cy="28" r="4" fill="#0f2544"/><polygon points="32,33 27,42 37,42" fill="#f59e0b"/></svg>'
    },
    {
      id: "fox",
      name: "Kaşif Tilki",
      svg: '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#f97316"/><polygon points="14,24 22,10 30,24" fill="#ea580c"/><polygon points="50,24 42,10 34,24" fill="#ea580c"/><circle cx="24" cy="34" r="3.5" fill="#0f2544"/><circle cx="40" cy="34" r="3.5" fill="#0f2544"/><polygon points="32,45 27,39 37,39" fill="#0f2544"/></svg>'
    },
    {
      id: "robot",
      name: "Bilim Robotu",
      svg: '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#0f2544"/><rect x="16" y="18" width="32" height="26" rx="6" fill="#38bdf8"/><circle cx="25" cy="30" r="4" fill="#fff"/><circle cx="39" cy="30" r="4" fill="#fff"/><rect x="24" y="38" width="16" height="3" rx="1.5" fill="#0f2544"/></svg>'
    },
    {
      id: "star",
      name: "Yıldız Kaşif",
      svg: '<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="#6366f1"/><polygon points="32,12 38,26 53,27 41,37 45,51 32,43 19,51 23,37 11,27 26,26" fill="#facc15"/></svg>'
    }
  ];

  function getStudentId() {
    if (typeof localStorage === "undefined") return "STU-LOCAL";
    let sid = localStorage.getItem(CFG.STORAGE_KEYS.STUDENT_ID);
    if (!sid) {
      sid = "JJJ-" + Math.random().toString(36).slice(2, 8).toUpperCase();
      localStorage.setItem(CFG.STORAGE_KEYS.STUDENT_ID, sid);
    }
    return sid;
  }

  function getSelectedAvatar() {
    if (typeof localStorage === "undefined") return SVG_AVATARS[0];
    const id = localStorage.getItem(CFG.STORAGE_KEYS.AVATAR_ID) || SVG_AVATARS[0].id;
    return SVG_AVATARS.find(function (a) { return a.id === id; }) || SVG_AVATARS[0];
  }

  function addRewards(xpDelta, coinsDelta) {
    if (typeof localStorage === "undefined") return { xp: xpDelta || 0, coins: coinsDelta || 0 };
    const xp = (parseInt(localStorage.getItem(CFG.STORAGE_KEYS.XP) || "0", 10) || 0) + (xpDelta || 0);
    const coins = (parseInt(localStorage.getItem(CFG.STORAGE_KEYS.COINS) || "0", 10) || 0) + (coinsDelta || 0);
    localStorage.setItem(CFG.STORAGE_KEYS.XP, String(xp));
    localStorage.setItem(CFG.STORAGE_KEYS.COINS, String(coins));
    if (typeof document !== "undefined") {
      const xpEl = document.getElementById("hud-xp");
      const coinEl = document.getElementById("hud-coins");
      if (xpEl) xpEl.textContent = String(xp);
      if (coinEl) coinEl.textContent = String(coins);
    }
    return { xp: xp, coins: coins };
  }

  function showMascotCheer(message) {
    if (typeof document === "undefined") return;
    let toast = document.getElementById("jjj-mascot-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "jjj-mascot-toast";
      toast.className = "mascot-toast";
      document.body.appendChild(toast);
    }
    const avatar = getSelectedAvatar();
    toast.innerHTML = '<span class="strip-avatar">' + avatar.svg + "</span><span>" + escapeHtml(message || "Harika gidiyorsun!") + "</span>";
    toast.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      toast.classList.remove("show");
    }, 3200);
  }

  function updateSlideStripAvatar(container, currentIdx, total, completedSet, onSelect) {
    if (!container) return;
    const avatar = getSelectedAvatar();
    container.innerHTML = "";
    for (let i = 0; i < total; i++) {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "slide-dot" + (i === currentIdx ? " active" : "") + (completedSet && completedSet.has(i) ? " done" : "");
      dot.title = "Slayt " + (i + 1);
      if (i === currentIdx) {
        dot.innerHTML = '<span class="strip-avatar">' + avatar.svg + "</span>";
      } else {
        dot.textContent = String(i + 1);
      }
      dot.addEventListener("click", function () {
        if (typeof onSelect === "function") onSelect(i);
      });
      container.appendChild(dot);
    }
  }

  function openAvatarModal(onPicked) {
    if (typeof document === "undefined") return;
    let backdrop = document.getElementById("jjj-avatar-modal");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "jjj-avatar-modal";
      backdrop.className = "jjj-modal-backdrop";
      document.body.appendChild(backdrop);
    }
    const current = getSelectedAvatar().id;
    backdrop.innerHTML =
      '<div class="jjj-modal">' +
      '<h3>Avatarını Seç</h3>' +
      '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:16px 0;">' +
      SVG_AVATARS.map(function (a) {
        const activeStyle = a.id === current ? "border-color:#0d9488;background:#f0fdfa;" : "";
        return (
          '<button type="button" class="btn btn-outline avatar-choice" data-avatar="' + a.id + '" style="flex-direction:column;padding:14px;' + activeStyle + '">' +
          a.svg +
          "<span>" + escapeHtml(a.name) + "</span></button>"
        );
      }).join("") +
      "</div>" +
      '<div style="text-align:right;"><button type="button" class="btn btn-primary" id="jjj-avatar-close">Kapat</button></div>' +
      "</div>";
    backdrop.classList.add("open");
    backdrop.querySelectorAll(".avatar-choice").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const picked = btn.getAttribute("data-avatar");
        localStorage.setItem(CFG.STORAGE_KEYS.AVATAR_ID, picked);
        backdrop.classList.remove("open");
        showMascotCheer("Yeni avatarın kaydedildi!");
        if (typeof onPicked === "function") onPicked(picked);
      });
    });
    const closeBtn = backdrop.querySelector("#jjj-avatar-close");
    if (closeBtn) closeBtn.addEventListener("click", function () { backdrop.classList.remove("open"); });
  }

  /* --------------------------------------------------------------------------
   * 2. Güvenli HTML & Çevrimdışı KaTeX Matematik Motoru
   * -------------------------------------------------------------------------- */
  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderKatexSafe(tex, displayMode) {
    const katexLib = global.katex;
    const cleanTex = String(tex || "").trim();
    if (!cleanTex) return "";
    if (katexLib && typeof katexLib.renderToString === "function") {
      try {
        return katexLib.renderToString(cleanTex, {
          displayMode: !!displayMode,
          throwOnError: false,
          strict: "ignore",
          trust: false
        });
      } catch (_err) {
        return '<span class="katex-fallback">' + escapeHtml(cleanTex) + "</span>";
      }
    }
    return '<span class="katex-fallback">' + escapeHtml(cleanTex) + "</span>";
  }

  function formatMathHtml(input) {
    if (input == null) return "";
    let text = String(input);

    // 1) Backtick içindeki kod bloklarını ve <bdi> bloklarını koru
    const tokens = [];
    function stash(html) {
      const key = "%%JJJ_TOK_" + tokens.length + "%%";
      tokens.push(html);
      return key;
    }

    text = text.replace(/`([^`]+)`/g, function (_m, code) {
      return stash("<code>" + escapeHtml(code) + "</code>");
    });

    text = text.replace(/<bdi\b[^>]*>[\s\S]*?<\/bdi>/gi, function (bdiBlock) {
      return stash(bdiBlock);
    });

    // 2) Blok LaTeX: $$...$$
    text = text.replace(/\$\$([\s\S]+?)\$\$/g, function (_m, tex) {
      return stash(renderKatexSafe(tex, true));
    });

    // 3) Satır içi LaTeX: $...$
    text = text.replace(/\$([^$\n]+?)\$/g, function (_m, tex) {
      return stash(renderKatexSafe(tex, false));
    });

    // 4) Kalan token'ları geri yükle
    for (let i = 0; i < tokens.length; i++) {
      text = text.replace("%%JJJ_TOK_" + i + "%%", tokens[i]);
    }
    return text;
  }

  /* --------------------------------------------------------------------------
   * 3. Cevap Doğrulama Yardımcıları
   * -------------------------------------------------------------------------- */
  function isNumericMatch(userInput, expected, tolerance) {
    const tol = typeof tolerance === "number" ? tolerance : 1e-6;
    const norm = function (v) {
      return parseFloat(String(v == null ? "" : v).trim().replace(/,/g, ".").replace(/\s+/g, ""));
    };
    const u = norm(userInput);
    const e = norm(expected);
    if (Number.isNaN(u) || Number.isNaN(e)) return false;
    return Math.abs(u - e) <= tol;
  }

  function checkFillBlankAnswer(userInput, expected) {
    const clean = function (s) {
      return String(s == null ? "" : s).trim().toLocaleLowerCase("tr-TR").replace(/\s+/g, " ");
    };
    const u = clean(userInput);
    if (Array.isArray(expected)) {
      return expected.some(function (item) { return clean(item) === u; });
    }
    return u === clean(expected);
  }

  /* --------------------------------------------------------------------------
   * 4. Derangement Shuffle & Gelişmiş matchPairs (Sürükle-Bırak + Tıkla + SVG)
   * -------------------------------------------------------------------------- */
  function derangementShuffle(arr) {
    const items = Array.isArray(arr) ? arr.slice() : [];
    const n = items.length;
    if (n < 2) return items;
    // Sattolo algoritması: tek döngülü permütasyon -> matematiksel olarak 0 sabit nokta garantili
    const out = items.slice();
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * i); // 0 <= j < i (asla j === i olmaz)
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  const LINE_COLORS = ["#0d9488", "#0284c7", "#d97706", "#7c3aed", "#db2777", "#16a34a"];

  function mountMatchPairs(container, activity, onComplete) {
    if (!container || !activity || !Array.isArray(activity.pairs)) return;
    const pairs = activity.pairs;
    const leftItems = pairs.map(function (p, idx) { return { id: idx, text: p.left }; });
    const rightItems = derangementShuffle(pairs.map(function (p, idx) { return { id: idx, text: p.right }; }));

    container.innerHTML =
      '<div class="match-pairs-stage">' +
      '<div class="match-col match-left">' +
      leftItems.map(function (it) {
        return '<div class="match-item" draggable="true" data-side="left" data-id="' + it.id + '">' + formatMathHtml(it.text) + "</div>";
      }).join("") +
      "</div>" +
      '<div></div>' +
      '<div class="match-col match-right">' +
      rightItems.map(function (it) {
        return '<div class="match-item" data-side="right" data-id="' + it.id + '">' + formatMathHtml(it.text) + "</div>";
      }).join("") +
      "</div>" +
      '<svg class="match-svg-lines" aria-hidden="true"></svg>' +
      "</div>";

    const stage = container.querySelector(".match-pairs-stage");
    const svg = container.querySelector(".match-svg-lines");
    const connections = new Map(); // leftId -> rightId
    let selectedLeft = null;

    function drawLines() {
      const stageRect = stage.getBoundingClientRect();
      svg.setAttribute("viewBox", "0 0 " + stageRect.width + " " + stageRect.height);
      let paths = "";
      let colorIdx = 0;
      connections.forEach(function (rightId, leftId) {
        const lEl = stage.querySelector('.match-item[data-side="left"][data-id="' + leftId + '"]');
        const rEl = stage.querySelector('.match-item[data-side="right"][data-id="' + rightId + '"]');
        if (!lEl || !rEl) return;
        const lr = lEl.getBoundingClientRect();
        const rr = rEl.getBoundingClientRect();
        const x1 = lr.right - stageRect.left;
        const y1 = lr.top + lr.height / 2 - stageRect.top;
        const x2 = rr.left - stageRect.left;
        const y2 = rr.top + rr.height / 2 - stageRect.top;
        const cx = (x1 + x2) / 2;
        const color = LINE_COLORS[colorIdx % LINE_COLORS.length];
        colorIdx++;
        paths += '<path d="M ' + x1 + " " + y1 + " C " + cx + " " + y1 + ", " + cx + " " + y2 + ", " + x2 + " " + y2 + '" fill="none" stroke="' + color + '" stroke-width="3.2" stroke-linecap="round"/>';
      });
      svg.innerHTML = paths;
    }

    function tryConnect(leftId, rightId) {
      if (leftId === rightId) {
        connections.set(leftId, rightId);
        const lEl = stage.querySelector('.match-item[data-side="left"][data-id="' + leftId + '"]');
        const rEl = stage.querySelector('.match-item[data-side="right"][data-id="' + rightId + '"]');
        if (lEl) { lEl.classList.remove("selected"); lEl.classList.add("matched"); }
        if (rEl) { rEl.classList.add("matched"); }
        drawLines();
        if (connections.size === pairs.length && typeof onComplete === "function") {
          onComplete({ xp: activity.xp || 30, coins: activity.coins || 15 });
        }
      } else {
        showMascotCheer("Tekrar dene! Bu eşleşme doğru değil.");
      }
      selectedLeft = null;
      stage.querySelectorAll(".match-item.selected").forEach(function (el) { el.classList.remove("selected"); });
    }

    stage.querySelectorAll('.match-item[data-side="left"]').forEach(function (el) {
      el.addEventListener("click", function () {
        const id = parseInt(el.getAttribute("data-id"), 10);
        if (connections.has(id)) return;
        stage.querySelectorAll(".match-item.selected").forEach(function (x) { x.classList.remove("selected"); });
        selectedLeft = id;
        el.classList.add("selected");
      });
      el.addEventListener("dragstart", function (ev) {
        ev.dataTransfer.setData("text/plain", el.getAttribute("data-id"));
      });
    });

    stage.querySelectorAll('.match-item[data-side="right"]').forEach(function (el) {
      el.addEventListener("click", function () {
        if (selectedLeft === null) return;
        const rid = parseInt(el.getAttribute("data-id"), 10);
        tryConnect(selectedLeft, rid);
      });
      el.addEventListener("dragover", function (ev) {
        ev.preventDefault();
        el.classList.add("drag-over");
      });
      el.addEventListener("dragleave", function () {
        el.classList.remove("drag-over");
      });
      el.addEventListener("drop", function (ev) {
        ev.preventDefault();
        el.classList.remove("drag-over");
        const lid = parseInt(ev.dataTransfer.getData("text/plain"), 10);
        const rid = parseInt(el.getAttribute("data-id"), 10);
        if (!Number.isNaN(lid)) tryConnect(lid, rid);
      });
    });

    if (typeof window !== "undefined") {
      window.addEventListener("resize", drawLines);
    }
  }

  /* --------------------------------------------------------------------------
   * 5. Dış Laboratuvar + Zorunlu Görev Listesi (numeric, mcq, confirm / check)
   * -------------------------------------------------------------------------- */
  function renderExternalLabHtml(lab) {
    if (!lab) return "";
    const missions = Array.isArray(lab.missions) ? lab.missions : [];
    const iframePart = lab.embeddable === false
      ? '<div style="padding:18px;text-align:center;"><a class="btn btn-primary" href="' + escapeHtml(lab.url) + '" target="_blank" rel="noopener noreferrer">Laboratuvarı Yeni Sekmede Aç ↗</a></div>'
      : '<iframe class="external-lab-iframe" src="' + escapeHtml(lab.url) + '" title="' + escapeHtml(lab.title || "Sanal Laboratuvar") + '" loading="lazy" allowfullscreen></iframe>';

    const missionsHtml = missions.length === 0
      ? '<p style="color:#b91c1c;font-weight:700;">Uyarı: Bu dış laboratuvar için en az 2 uygulama görevi (missions[]) tanımlanmalıdır.</p>'
      : missions.map(function (m, idx) {
          const mType = (m.type || "confirm").toLowerCase();
          let control = "";
          if (mType === "numeric") {
            control =
              '<div style="display:flex;gap:8px;margin-top:8px;">' +
              '<input type="text" class="lab-m-input" data-idx="' + idx + '" placeholder="Sayısal sonuç..." style="padding:8px 10px;border:1.5px solid #cbd5e1;border-radius:8px;flex:1;">' +
              '<button type="button" class="btn btn-primary btn-sm lab-m-verify" data-idx="' + idx + '">Kontrol Et</button>' +
              "</div>";
          } else if (mType === "mcq" && Array.isArray(m.options)) {
            control =
              '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;">' +
              m.options.map(function (opt, oi) {
                return '<button type="button" class="btn btn-outline btn-sm lab-m-mcq" data-idx="' + idx + '" data-opt="' + oi + '">' + formatMathHtml(opt) + "</button>";
              }).join("") +
              "</div>";
          } else {
            // Hem "confirm" hem "check" tiplerini destekler
            control =
              '<div style="margin-top:8px;">' +
              '<button type="button" class="btn btn-primary btn-sm lab-m-confirm" data-idx="' + idx + '">✓ Deneyi Uyguladım ve Doğruladım</button>' +
              "</div>";
          }
          return (
            '<div class="lab-mission-item" data-mission-idx="' + idx + '">' +
            '<div><strong>Görev ' + (idx + 1) + ':</strong> ' + formatMathHtml(m.prompt || m.text || "") + "</div>" +
            control +
            '<div class="lab-m-feedback" style="font-size:0.86rem;margin-top:6px;"></div>' +
            "</div>"
          );
        }).join("");

    return (
      '<div class="external-lab-card">' +
      '<div class="external-lab-header">' +
      '<div><strong>🔬 ' + escapeHtml(lab.title || "Sanal Laboratuvar") + "</strong></div>" +
      '<a href="' + escapeHtml(lab.url || "#") + '" target="_blank" rel="noopener noreferrer" style="color:#e0f2fe;font-size:0.86rem;">Tam Ekran Aç ↗</a>' +
      "</div>" +
      iframePart +
      '<div class="lab-missions-box">' +
      '<h4 style="margin:0 0 10px;">📋 Laboratuvar Görev Listesi</h4>' +
      missionsHtml +
      "</div>" +
      "</div>"
    );
  }

  function bindExternalLabMissions(container, lab, onAllComplete) {
    if (!container || !lab || !Array.isArray(lab.missions) || lab.missions.length === 0) return;
    const completed = new Set();
    const total = lab.missions.length;

    function markDone(idx, msg) {
      completed.add(idx);
      const card = container.querySelector('.lab-mission-item[data-mission-idx="' + idx + '"]');
      if (card) {
        card.classList.add("completed");
        const fb = card.querySelector(".lab-m-feedback");
        if (fb) fb.innerHTML = '<span style="color:#15803d;font-weight:700;">✅ ' + escapeHtml(msg || "Görev tamamlandı!") + "</span>";
      }
      if (completed.size === total) {
        const xp = lab.xp || 40;
        const coins = lab.coins || 20;
        addRewards(xp, coins);
        showMascotCheer("Tüm laboratuvar görevleri tamamlandı! +" + xp + " XP");
        if (typeof onAllComplete === "function") onAllComplete({ xp: xp, coins: coins });
      }
    }

    container.querySelectorAll(".lab-m-verify").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const idx = parseInt(btn.getAttribute("data-idx"), 10);
        const m = lab.missions[idx];
        const inp = container.querySelector('.lab-m-input[data-idx="' + idx + '"]');
        if (!inp) return;
        if (isNumericMatch(inp.value, m.answer, m.tolerance)) {
          markDone(idx, m.feedback || "Doğru ölçüm!");
        } else {
          const fb = container.querySelector('.lab-mission-item[data-mission-idx="' + idx + '"] .lab-m-feedback');
          if (fb) fb.innerHTML = '<span style="color:#dc2626;">Tekrar dene: Laboratuvarda değeri yeniden ölç.</span>';
        }
      });
    });

    container.querySelectorAll(".lab-m-mcq").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const idx = parseInt(btn.getAttribute("data-idx"), 10);
        const opt = parseInt(btn.getAttribute("data-opt"), 10);
        const m = lab.missions[idx];
        if (opt === m.answerIndex) {
          markDone(idx, m.feedback || "Harika gözlem!");
        } else {
          const fb = container.querySelector('.lab-mission-item[data-mission-idx="' + idx + '"] .lab-m-feedback');
          if (fb) fb.innerHTML = '<span style="color:#dc2626;">Bu seçenek eşleşmiyor, tekrar gözlemle.</span>';
        }
      });
    });

    container.querySelectorAll(".lab-m-confirm").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const idx = parseInt(btn.getAttribute("data-idx"), 10);
        const m = lab.missions[idx];
        markDone(idx, m.feedback || "Uygulama onaylandı!");
      });
    });
  }

  /* --------------------------------------------------------------------------
   * 6. sandboxGame Etkileşimli Oyun Motoru & postMessage Köprüsü
   * -------------------------------------------------------------------------- */
  function renderSandboxGameHtml(activity, uid) {
    const height = activity.height || 540;
    const xp = activity.xp || 40;
    const coins = activity.coins || 25;
    return (
      '<div class="sandbox-game-shell" data-sg-uid="' + escapeHtml(uid) + '">' +
      '<div class="sandbox-game-topbar">' +
      '<div class="sandbox-game-meta">' +
      "<h4>🎮 " + escapeHtml(activity.title || "Etkileşimli Oyun") + "</h4>" +
      (activity.subtitle ? "<p>" + escapeHtml(activity.subtitle) + "</p>" : "") +
      "</div>" +
      '<div class="sandbox-game-badges">' +
      '<span class="sg-badge sg-progress">🎯 Görevler Hazır</span>' +
      '<span class="sg-badge">+' + xp + " XP • +" + coins + " 🪙</span>" +
      '<button type="button" class="btn btn-amber btn-sm sg-reset">🔄 Sıfırla</button>' +
      "</div>" +
      "</div>" +
      '<iframe class="sandbox-game-iframe" sandbox="allow-scripts" style="height:' + height + 'px;" title="' + escapeHtml(activity.title || "sandboxGame") + '"></iframe>' +
      "</div>"
    );
  }

  function mountSandboxGame(container, activity, uid, onComplete) {
    if (!container || !activity) return;
    container.innerHTML = renderSandboxGameHtml(activity, uid);
    const frame = container.querySelector(".sandbox-game-iframe");
    const badge = container.querySelector(".sg-progress");
    const resetBtn = container.querySelector(".sg-reset");
    let finished = false;

    function loadContent() {
      if (activity.src) {
        frame.src = activity.src;
      } else if (activity.html) {
        frame.srcdoc = activity.html;
      }
    }
    loadContent();

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        finished = false;
        if (badge) {
          badge.classList.remove("done");
          badge.textContent = "🎯 Görevler Hazır";
        }
        loadContent();
      });
    }

    function onMessage(ev) {
      if (!frame || ev.source !== frame.contentWindow) return;
      const data = ev.data || {};
      if (data.type === "JJJ_RESIZE" && typeof data.height === "number") {
        const clamped = Math.max(320, Math.min(960, Math.round(data.height)));
        frame.style.height = clamped + "px";
      } else if (data.type === "JJJ_MISSION_STEP") {
        const step = data.stepIndex || 1;
        const total = data.totalSteps || 3;
        if (badge) badge.textContent = "🎯 Görev " + step + " / " + total;
        showMascotCheer("Görev " + step + " tamamlandı! Devam et!");
      } else if (data.type === "JJJ_MISSION_COMPLETE" && !finished) {
        finished = true;
        const xp = typeof data.xp === "number" ? data.xp : (activity.xp || 40);
        const coins = typeof data.coins === "number" ? data.coins : (activity.coins || 25);
        if (badge) {
          badge.classList.add("done");
          badge.textContent = "✅ Tüm Görevler Tamamlandı!";
        }
        addRewards(xp, coins);
        showMascotCheer("Tebrikler! +" + xp + " XP ve +" + coins + " 🪙 kazandın!");
        if (typeof onComplete === "function") onComplete({ xp: xp, coins: coins });
      }
    }

    if (typeof window !== "undefined") {
      window.addEventListener("message", onMessage);
    }
  }

  /* --------------------------------------------------------------------------
   * 7. İsteğe Bağlı Alt Alta İşlem Tahtası (Sadece showVerticalBoard: true ile)
   * -------------------------------------------------------------------------- */
  function renderVerticalBoardHtml(activity) {
    // KRİTİK KURAL: Regex ile otomatik açma YOKTUR. Sadece açıkça showVerticalBoard: true ise gösterilir.
    if (!activity || activity.showVerticalBoard !== true || !activity.verticalOperands) return "";
    const ops = activity.verticalOperands;
    return (
      '<div class="vertical-board" aria-label="Alt Alta İşlem Tahtası">' +
      "<div>" + escapeHtml(ops.top) + "</div>" +
      '<div class="vb-line">' + escapeHtml(ops.operator || "+") + " " + escapeHtml(ops.bottom) + "</div>" +
      "<div>?</div>" +
      "</div>"
    );
  }

  /* --------------------------------------------------------------------------
   * 8. Bulut Otomatik Kayıt (~2 sn Debounce) + Geri Yükleme
   * -------------------------------------------------------------------------- */
  let _cloudTimer = null;

  function readLocalProgress() {
    if (typeof localStorage === "undefined") return {};
    try {
      return JSON.parse(localStorage.getItem(CFG.STORAGE_KEYS.PROGRESS) || "{}") || {};
    } catch (_e) {
      return {};
    }
  }

  function saveResumeState(unitId, mode, slideIndex, totalSlides, extra) {
    const all = readLocalProgress();
    if (!all[unitId]) all[unitId] = {};
    const pct = totalSlides > 0 ? Math.min(100, Math.round(((slideIndex + 1) / totalSlides) * 100)) : 0;
    const record = Object.assign({
      slideIndex: slideIndex,
      totalSlides: totalSlides,
      percent: pct,
      completed: pct >= 100,
      updatedAt: new Date().toISOString()
    }, extra || {});
    all[unitId][mode] = record;

    if (typeof localStorage !== "undefined") {
      localStorage.setItem(CFG.STORAGE_KEYS.PROGRESS, JSON.stringify(all));
    }

    // Bulut senkronizasyonu (Debounce ~2 sn)
    if (CFG.API_URL && typeof fetch === "function") {
      clearTimeout(_cloudTimer);
      _cloudTimer = setTimeout(function () {
        const payload = {
          action: "saveSlideProgress",
          studentId: getStudentId(),
          unitId: unitId,
          mode: mode,
          slideIndex: slideIndex,
          totalSlides: totalSlides,
          percent: pct,
          completed: record.completed,
          score: record.score != null ? record.score : "",
          attempts: record.attempts != null ? record.attempts : ""
        };
        fetch(CFG.API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        }).catch(function () { /* Çevrimdışıysa yerel kayıt korunur */ });
      }, CFG.AUTOSAVE_DEBOUNCE_MS || 2000);
    }
    return record;
  }

  function fetchCloudResumeState(unitId, mode) {
    const localAll = readLocalProgress();
    const localRec = (localAll[unitId] && localAll[unitId][mode]) || null;
    if (!CFG.API_URL || typeof fetch !== "function") {
      return Promise.resolve(localRec);
    }
    const url = CFG.API_URL + "?action=getResumeState&studentId=" + encodeURIComponent(getStudentId()) +
      (unitId ? "&unitId=" + encodeURIComponent(unitId) : "") +
      (mode ? "&mode=" + encodeURIComponent(mode) : "");
    return fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || !res.ok || !res.data) return localRec;
        const cloudRec = res.data;
        if (!localRec) return cloudRec;
        return new Date(cloudRec.updatedAt || 0) > new Date(localRec.updatedAt || 0) ? cloudRec : localRec;
      })
      .catch(function () { return localRec; });
  }

  const JJJEngine = {
    SVG_AVATARS: SVG_AVATARS,
    getStudentId: getStudentId,
    getSelectedAvatar: getSelectedAvatar,
    addRewards: addRewards,
    showMascotCheer: showMascotCheer,
    updateSlideStripAvatar: updateSlideStripAvatar,
    openAvatarModal: openAvatarModal,
    escapeHtml: escapeHtml,
    renderKatexSafe: renderKatexSafe,
    formatMathHtml: formatMathHtml,
    isNumericMatch: isNumericMatch,
    checkFillBlankAnswer: checkFillBlankAnswer,
    derangementShuffle: derangementShuffle,
    mountMatchPairs: mountMatchPairs,
    renderExternalLabHtml: renderExternalLabHtml,
    bindExternalLabMissions: bindExternalLabMissions,
    renderSandboxGameHtml: renderSandboxGameHtml,
    mountSandboxGame: mountSandboxGame,
    renderVerticalBoardHtml: renderVerticalBoardHtml,
    readLocalProgress: readLocalProgress,
    saveResumeState: saveResumeState,
    fetchCloudResumeState: fetchCloudResumeState
  };

  global.JJJEngine = JJJEngine;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = JJJEngine;
  }
})(typeof window !== "undefined" ? window : globalThis);
