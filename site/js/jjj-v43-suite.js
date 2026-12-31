// @ts-check
/**
 * JJJ Platform v4.3 — Unified Learning UX, State Machine, Accessibility,
 * Lottie Mascot Reactions & Learning Analytics Suite
 * Zero-Build, Offline-First, Free & Open-Source Ready
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function () {
  "use strict";

  const CFG = window.PLATFORM_CONFIG || {};
  const ANALYTICS_CFG = CFG.ANALYTICS || {
    ENABLE_SHEETS_TELEMETRY: true,
    POSTHOG_KEY: "",
    POSTHOG_HOST: "https://eu.i.posthog.com"
  };

  /* =========================================================================
     1. LIGHTWEIGHT DETERMINISTIC STATE MACHINE (Phase 1)
     States: IDLE -> ACTIVE -> EVALUATING -> FEEDBACK_OK | FEEDBACK_RETRY -> REWARDED -> COMPLETED
     ========================================================================= */
  const VALID_TRANSITIONS = {
    IDLE: ["ACTIVE"],
    ACTIVE: ["EVALUATING", "ACTIVE"],
    EVALUATING: ["FEEDBACK_OK", "FEEDBACK_RETRY", "ACTIVE"],
    FEEDBACK_RETRY: ["ACTIVE", "EVALUATING"],
    FEEDBACK_OK: ["REWARDED", "COMPLETED", "ACTIVE"],
    REWARDED: ["COMPLETED", "ACTIVE"],
    COMPLETED: ["IDLE", "ACTIVE"]
  };

  /**
   * Creates a lightweight finite state machine for a slide/question lifecycle.
   * @param {string} [initial="IDLE"]
   */
  function createStateMachine(initial = "IDLE") {
    let state = initial;
    let context = { itemId: "", attempts: 0, hintsUsed: 0, startedAt: Date.now(), rewarded: false };
    /** @type {Array<(s:string, prev:string, ctx:object)=>void>} */
    const listeners = [];

    function can(next) {
      return Array.isArray(VALID_TRANSITIONS[state]) && VALID_TRANSITIONS[state].includes(next);
    }

    function transition(next, patch) {
      if (!can(next)) return false;
      const prev = state;
      state = next;
      if (patch && typeof patch === "object") Object.assign(context, patch);
      listeners.forEach(fn => { try { fn(state, prev, Object.assign({}, context)); } catch (_) {} });
      return true;
    }

    function resetForItem(itemId) {
      state = "ACTIVE";
      context = { itemId: String(itemId || ""), attempts: 0, hintsUsed: 0, startedAt: Date.now(), rewarded: false };
      listeners.forEach(fn => { try { fn(state, "IDLE", Object.assign({}, context)); } catch (_) {} });
    }

    return {
      getState: () => state,
      getContext: () => Object.assign({}, context),
      can,
      transition,
      resetForItem,
      onChange: (fn) => { if (typeof fn === "function") listeners.push(fn); }
    };
  }

  // Global active item state machine shared across lesson/practice/quiz
  const activeSM = createStateMachine("IDLE");

  /* =========================================================================
     2. LEARNING ANALYTICS & TELEMETRY (Phase 1 Local + Phase 3 Sheets & PostHog)
     Tracks: where students stop, completion rate, attempts & hints per item
     ========================================================================= */
  const TELEMETRY_KEY = "jjj_learning_telemetry_v43";
  const MAX_LOCAL_EVENTS = 500;
  let posthogLoaded = false;

  function initPostHogIfConfigured() {
    if (posthogLoaded) return;
    const key = String(ANALYTICS_CFG.POSTHOG_KEY || "").trim();
    if (!key) return;
    posthogLoaded = true;
    try {
      const host = String(ANALYTICS_CFG.POSTHOG_HOST || "https://eu.i.posthog.com").replace(/\/+$/, "");
      /* Lightweight PostHog loader snippet (free tier compatible) */
      (function (t, e) {
        var o, n, p, r;
        e.__SV || (window.posthog = e, e._i = [], e.init = function (i, s, a) {
          function g(t, e) {
            var o = e.split(".");
            2 == o.length && (t = t[o[0]], e = o[1]);
            t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); };
          }
          (p = t.createElement("script")).type = "text/javascript";
          p.async = !0;
          p.src = s.api_host + "/static/array.js";
          (r = t.getElementsByTagName("script")[0]).parentNode.insertBefore(p, r);
          var u = e;
          for (void 0 !== a ? u = e[a] = [] : a = "posthog", u.people = u.people || [], o = "capture identify reset opt_out_capturing".split(" "), n = 0; n < o.length; n++) g(u, o[n]);
          e._i.push([i, s, a]);
        }, e.__SV = 1);
      })(document, window.posthog || []);
      window.posthog.init(key, { api_host: host, autocapture: false, capture_pageview: true });
    } catch (_) {}
  }

  function loadTelemetryEvents() {
    try {
      const raw = localStorage.getItem(TELEMETRY_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveTelemetryEvents(events) {
    try {
      const trimmed = events.slice(-MAX_LOCAL_EVENTS);
      localStorage.setItem(TELEMETRY_KEY, JSON.stringify(trimmed));
    } catch (_) {}
  }

  function detectPageContext() {
    const p = (location.pathname || "").toLowerCase();
    const qs = new URLSearchParams(location.search || "");
    let pageType = "HOME";
    if (p.endsWith("lesson.html")) pageType = "LESSON";
    else if (p.endsWith("practice.html")) pageType = "PRACTICE";
    else if (p.endsWith("quiz.html")) pageType = "QUIZ";
    else if (p.endsWith("challenge.html")) pageType = "CHALLENGE";
    const unitKey = qs.get("unit") || qs.get("unitKey") || qs.get("u") || "-";
    const grade = (unitKey.match(/^G(\d+)/i) || [])[1] || qs.get("grade") || "9";
    return { pageType, unitKey, grade };
  }

  /**
   * Record a learning analytics event locally + optionally to Code.gs & PostHog.
   * @param {string} eventType - e.g. ITEM_VIEW, ATTEMPT_OK, ATTEMPT_WRONG, HINT_USED, STAGE_COMPLETE, DROPOFF
   * @param {object} [meta]
   */
  function recordEvent(eventType, meta) {
    const ctx = detectPageContext();
    const m = meta || {};
    const profile = (window.AssemEngine && window.AssemEngine.loadProfile) ? window.AssemEngine.loadProfile() : {};
    const rec = {
      ts: new Date().toISOString(),
      studentId: profile.studentId || "STD-LOCAL",
      grade: m.grade || ctx.grade,
      unitKey: m.unitKey || ctx.unitKey,
      pageType: m.pageType || ctx.pageType,
      itemId: String(m.itemId || activeSM.getContext().itemId || "-"),
      event: String(eventType || "EVENT").toUpperCase(),
      attempts: Number(m.attempts || 0),
      hintsUsed: Number(m.hintsUsed || 0),
      durationMs: Number(m.durationMs || 0),
      isCorrect: m.isCorrect === undefined ? "" : (m.isCorrect ? "TRUE" : "FALSE")
    };

    const all = loadTelemetryEvents();
    all.push(rec);
    saveTelemetryEvents(all);

    // Phase 3a: PostHog free tier (if configured)
    try {
      if (window.posthog && typeof window.posthog.capture === "function") {
        window.posthog.capture("jjj_" + rec.event.toLowerCase(), rec);
      }
    } catch (_) {}

    // Phase 3b: Code.gs Google Sheets (non-blocking beacon/fetch on key events)
    if (ANALYTICS_CFG.ENABLE_SHEETS_TELEMETRY && CFG.API_URL &&
        ["ATTEMPT_OK", "ATTEMPT_WRONG", "HINT_USED", "STAGE_COMPLETE", "DROPOFF"].includes(rec.event)) {
      try {
        const payload = JSON.stringify(Object.assign({ action: "logLearningEvent" }, rec));
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: "text/plain;charset=UTF-8" });
          navigator.sendBeacon(CFG.API_URL, blob);
        } else {
          fetch(CFG.API_URL, { method: "POST", mode: "no-cors", body: payload }).catch(() => {});
        }
      } catch (_) {}
    }
    return rec;
  }

  function summarizeTelemetry() {
    const events = loadTelemetryEvents();
    const byItem = {};
    let okCount = 0, wrongCount = 0, hintCount = 0, stagesCompleted = 0;
    let lastItem = "-";

    events.forEach(e => {
      if (e.itemId && e.itemId !== "-") lastItem = `${e.unitKey} / ${e.itemId}`;
      const k = `${e.unitKey}|${e.pageType}|${e.itemId}`;
      if (!byItem[k]) byItem[k] = { unitKey: e.unitKey, pageType: e.pageType, itemId: e.itemId, ok: 0, wrong: 0, hints: 0 };
      if (e.event === "ATTEMPT_OK") { okCount++; byItem[k].ok++; }
      else if (e.event === "ATTEMPT_WRONG") { wrongCount++; byItem[k].wrong++; }
      else if (e.event === "HINT_USED") { hintCount++; byItem[k].hints++; }
      else if (e.event === "STAGE_COMPLETE") { stagesCompleted++; }
    });

    const hardest = Object.values(byItem)
      .filter(x => x.itemId !== "-" && (x.wrong > 0 || x.hints > 0))
      .sort((a, b) => (b.wrong * 2 + b.hints) - (a.wrong * 2 + a.hints))
      .slice(0, 6);

    const totalAttempts = okCount + wrongCount;
    const accuracy = totalAttempts > 0 ? Math.round((okCount / totalAttempts) * 100) : 0;
    return { totalEvents: events.length, okCount, wrongCount, hintCount, accuracy, stagesCompleted, lastItem, hardest };
  }

  function exportTelemetryCSV() {
    const events = loadTelemetryEvents();
    const cols = ["ts", "studentId", "grade", "unitKey", "pageType", "itemId", "event", "attempts", "hintsUsed", "durationMs", "isCorrect"];
    const lines = [cols.join(",")].concat(
      events.map(r => cols.map(c => `"${String(r[c] ?? "").replace(/"/g, '""')}"`).join(","))
    );
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `jjj-learning-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }

  function openAnalyticsModal() {
    const old = document.getElementById("jjjAnalyticsModal");
    if (old) old.remove();
    const s = summarizeTelemetry();
    const modal = document.createElement("div");
    modal.id = "jjjAnalyticsModal";
    modal.className = "jjj-analytics-backdrop no-print";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Öğrenme Analitiği Özeti");
    const rowsHtml = s.hardest.length
      ? s.hardest.map(h => `<tr><td>${h.unitKey}</td><td>${h.pageType}</td><td><strong>${h.itemId}</strong></td><td>${h.wrong}</td><td>${h.hints}</td><td>${h.ok}</td></tr>`).join("")
      : `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);">Henüz zorlanılan soru kaydı yok — etkinlik çözdükçe burada görünür.</td></tr>`;

    modal.innerHTML = `
      <div class="jjj-analytics-card">
        <div class="jjj-analytics-head">
          <strong>📊 Öğrenme Analitiği (Yerel + Google Sheets)</strong>
          <button type="button" class="btn btn-outline btn-sm" id="anClose">✕</button>
        </div>
        <div class="jjj-analytics-kpis">
          <div class="an-kpi"><span>Doğruluk</span><strong>%${s.accuracy}</strong></div>
          <div class="an-kpi"><span>Doğru / Yanlış</span><strong>${s.okCount} / ${s.wrongCount}</strong></div>
          <div class="an-kpi"><span>İpucu Kullanımı</span><strong>${s.hintCount}</strong></div>
          <div class="an-kpi"><span>Son Konum</span><strong>${s.lastItem}</strong></div>
        </div>
        <h4 style="margin:12px 0 6px;font-size:0.9rem;">En Çok Zorlanılan Sorular / Slaytlar</h4>
        <div style="overflow-x:auto;">
          <table class="an-table">
            <thead><tr><th>Ünite</th><th>Bölüm</th><th>Öğe</th><th>Yanlış</th><th>İpucu</th><th>Doğru</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" id="anClear">🗑️ Sıfırla</button>
          <button type="button" class="btn btn-primary btn-sm" id="anCsv">⬇️ CSV İndir</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector("#anClose").onclick = () => modal.remove();
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
    modal.querySelector("#anCsv").onclick = exportTelemetryCSV;
    modal.querySelector("#anClear").onclick = () => {
      localStorage.removeItem(TELEMETRY_KEY);
      modal.remove();
      openAnalyticsModal();
    };
  }

  /* =========================================================================
     3. LOTTIE REACTIVE MASCOT (Phase 2 — Online lottie-web + Offline SVG Fallback)
     Moods: "celebrate" | "think" | "encourage"
     ========================================================================= */
  let lottieScriptRequested = false;

  function loadLottieWebOnce() {
    if (lottieScriptRequested || window.lottie) return;
    lottieScriptRequested = true;
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/lottie-web@5.12.2/build/player/lottie_light.min.js";
    sc.async = true;
    document.head.appendChild(sc);
  }

  function fallbackSvgForMood(mood) {
    if (mood === "think") {
      return `<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#2563eb" opacity="0.2"/><circle cx="32" cy="32" r="22" fill="#2563eb"/><circle cx="25" cy="29" r="3" fill="#fff"/><circle cx="39" cy="29" r="3" fill="#fff"/><path d="M25 41 Q32 38 39 41" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/><text x="48" y="18" font-size="14" fill="#fbbf24" font-weight="900">?</text></svg>`;
    }
    if (mood === "encourage") {
      return `<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#f59e0b" opacity="0.22"/><circle cx="32" cy="32" r="22" fill="#f59e0b"/><circle cx="25" cy="29" r="3" fill="#fff"/><circle cx="39" cy="29" r="3" fill="#fff"/><path d="M24 39 Q32 45 40 39" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/><text x="46" y="18" font-size="13" fill="#fef08a">★</text></svg>`;
    }
    return `<svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="#10b981" opacity="0.22"/><circle cx="32" cy="32" r="22" fill="#10b981"/><circle cx="25" cy="28" r="3" fill="#fff"/><circle cx="39" cy="28" r="3" fill="#fff"/><path d="M22 37 Q32 48 42 37" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><polygon points="50,8 52,14 58,14 53,18 55,24 50,20 45,24 47,18 42,14 48,14" fill="#fbbf24"/></svg>`;
  }

  function showLottieMascot(message, mood = "celebrate") {
    if (typeof document === "undefined") return;
    const old = document.getElementById("jjjMascotToast");
    if (old) old.remove();

    const moodTitle = mood === "think" ? "İpucu Modu" : mood === "encourage" ? "Tekrar Dene!" : "Harika Gidiyorsun!";
    const el = document.createElement("div");
    el.id = "jjjMascotToast";
    el.className = `mascot-cheer-toast jjj-mood-${mood}`;
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.innerHTML = `
      <div class="jjj-lottie-slot" id="jjjLottieSlot">${fallbackSvgForMood(mood)}</div>
      <div>
        <div style="font-weight:900;font-size:0.84rem;">${moodTitle}</div>
        <div style="font-size:0.83rem;">${String(message || "")}</div>
      </div>
    `;
    document.body.appendChild(el);

    const slot = el.querySelector("#jjjLottieSlot");
    if (window.lottie && slot) {
      try {
        slot.innerHTML = "";
        window.lottie.loadAnimation({
          container: slot,
          renderer: "svg",
          loop: true,
          autoplay: true,
          path: `assets/lottie/mascot-${mood}.json`
        });
      } catch (_) {
        slot.innerHTML = fallbackSvgForMood(mood);
      }
    }

    setTimeout(() => { if (el.parentNode) el.classList.add("hide"); }, 2500);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 2900);
  }

  /* =========================================================================
     4. ACCESSIBILITY, KEYBOARD SHORTCUTS (1-4, Enter, H, M) & FLOATING MUTE FAB
     ========================================================================= */
  const MUTE_KEY = "jjj_global_mute_v43";
  let prevPackBeforeMute = "calm";

  function isMuted() {
    try { return localStorage.getItem(MUTE_KEY) === "1" || localStorage.getItem("jjj_sfx_pack_v1") === "mute"; }
    catch (_) { return false; }
  }

  function applyMuteState(muted) {
    try {
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
      if (window.AssemEngine && typeof window.AssemEngine.setSoundPack === "function") {
        if (muted) {
          const cur = localStorage.getItem("jjj_sfx_pack_v1");
          if (cur && cur !== "mute") prevPackBeforeMute = cur;
          window.AssemEngine.setSoundPack("mute");
        } else {
          window.AssemEngine.setSoundPack(prevPackBeforeMute || "calm");
        }
      }
    } catch (_) {}
    syncMuteFab();
    announceSR(muted ? "Ses efektleri kapatıldı." : "Ses efektleri açıldı.");
  }

  function syncMuteFab() {
    const btn = document.getElementById("jjjMuteFab");
    if (!btn) return;
    const m = isMuted();
    btn.classList.toggle("is-muted", m);
    btn.setAttribute("aria-pressed", m ? "true" : "false");
    btn.title = m ? "Sesi Aç (Kısayol: M)" : "Sesi Kapat (Kısayol: M)";
    btn.innerHTML = `<span aria-hidden="true">${m ? "🔇" : "🔊"}</span><span class="mf-lbl">${m ? "Sessiz" : "Ses Açık"}</span>`;
  }

  function ensureMuteFab() {
    if (document.getElementById("jjjMuteFab")) { syncMuteFab(); return; }
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "jjjMuteFab";
    btn.className = "jjj-mute-fab no-print";
    btn.setAttribute("aria-label", "Sesi aç veya kapat");
    btn.onclick = () => applyMuteState(!isMuted());
    document.body.appendChild(btn);
    syncMuteFab();
  }

  function ensureSRRegion() {
    if (document.getElementById("jjjSrAnnouncer")) return;
    const div = document.createElement("div");
    div.id = "jjjSrAnnouncer";
    div.className = "sr-only";
    div.setAttribute("aria-live", "polite");
    div.setAttribute("aria-atomic", "true");
    document.body.appendChild(div);
  }

  function announceSR(text) {
    const el = document.getElementById("jjjSrAnnouncer");
    if (el) el.textContent = String(text || "");
  }

  function decorateOptionKeycaps() {
    const scope = document.getElementById("activityMount") || document.getElementById("quizMount") || document;
    const btns = scope.querySelectorAll(".option-btn");
    btns.forEach((b, idx) => {
      if (idx < 4 && !b.querySelector(".jjj-keycap")) {
        const k = document.createElement("kbd");
        k.className = "jjj-keycap";
        k.setAttribute("aria-hidden", "true");
        k.textContent = String(idx + 1);
        b.appendChild(k);
      }
    });
  }

  function attachKeyboardShortcuts() {
    document.addEventListener("keydown", (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const tag = (ev.target && ev.target.tagName || "").toUpperCase();
      const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (ev.target && ev.target.isContentEditable);

      // M = global sound mute toggle (when not typing)
      if (!inInput && (ev.key === "m" || ev.key === "M")) {
        ev.preventDefault();
        applyMuteState(!isMuted());
        return;
      }

      // H = open hint button (when not typing)
      if (!inInput && (ev.key === "h" || ev.key === "H")) {
        const hintBtn = document.querySelector(".smart-hint-btn:not(:disabled)");
        if (hintBtn) {
          ev.preventDefault();
          hintBtn.click();
          showLottieMascot("İpucunu dikkatlice oku — adım adım çözeceksin!", "think");
          recordEvent("HINT_USED", { hintsUsed: 1 });
        }
        return;
      }

      // 1-4 = select MCQ / TF / word chip option (when not typing)
      if (!inInput && ["1", "2", "3", "4"].includes(ev.key)) {
        const idx = Number(ev.key) - 1;
        const scope = document.getElementById("activityMount") || document.getElementById("quizMount") || document;
        const opts = scope.querySelectorAll(".option-btn:not(:disabled)");
        if (opts.length > idx) {
          ev.preventDefault();
          opts[idx].focus();
          opts[idx].click();
          return;
        }
        const chips = scope.querySelectorAll(".word-chip:not(:disabled)");
        if (chips.length > idx) {
          ev.preventDefault();
          chips[idx].focus();
          chips[idx].click();
        }
        return;
      }

      // Enter = Check answer (if visible & enabled) OR advance to Next slide/question
      if (ev.key === "Enter" && !inInput) {
        const checkBtn = document.querySelector("#activityMount button.btn-primary:not(:disabled), #quizMount button.btn-primary:not(:disabled)");
        const fbOk = document.querySelector("#activityMount .feedback-banner.show.ok, #quizMount .feedback-banner.show.ok");
        if (!fbOk && checkBtn && /Kontrol|Doğrula|Gönder/i.test(checkBtn.textContent || "")) {
          ev.preventDefault();
          checkBtn.click();
          return;
        }
        const nextBtn = document.querySelector("#btnNext:not(:disabled), #quizNextBtn:not(:disabled)");
        if (fbOk && nextBtn) {
          ev.preventDefault();
          nextBtn.click();
        }
      }
    });
  }

  /* =========================================================================
     5. AUTO-INSTRUMENT FEEDBACK, HINTS, TOOLKIT & DROPOFF TRACKING
     ========================================================================= */
  function attachAutoObservers() {
    // Observe DOM mutations for option keycaps, feedback banners & analytics button in toolkit
    const obs = new MutationObserver(() => {
      decorateOptionKeycaps();

      // Inject Analytics button into learning-toolkit-bar once
      const bar = document.querySelector(".learning-toolkit-bar");
      if (bar && !bar.querySelector("#ltAnalyticsBtn")) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "lt-btn";
        btn.id = "ltAnalyticsBtn";
        btn.title = "Öğrenme istatistiklerini ve zorlanılan soruları gör";
        btn.textContent = "📊 Analitik";
        btn.onclick = openAnalyticsModal;
        bar.appendChild(btn);
      }

      // Track newly shown feedback banners (ok / bad)
      document.querySelectorAll(".feedback-banner.show").forEach(fb => {
        if (fb.dataset.jjjTracked === "1") return;
        fb.dataset.jjjTracked = "1";
        const isOk = fb.classList.contains("ok");
        const slideTitle = (document.querySelector(".slide-card h2, .quiz-card h3") || {}).textContent || "";
        const itemId = slideTitle.slice(0, 36) || "-";
        if (isOk) {
          activeSM.transition("FEEDBACK_OK", { itemId });
          recordEvent("ATTEMPT_OK", { itemId, isCorrect: true, attempts: 1, durationMs: Date.now() - activeSM.getContext().startedAt });
          showLottieMascot("Harika! Doğru mantığı yakaladın!", "celebrate");
        } else if (fb.classList.contains("bad")) {
          activeSM.transition("FEEDBACK_RETRY", { itemId });
          recordEvent("ATTEMPT_WRONG", { itemId, isCorrect: false, attempts: 1 });
          showLottieMascot("Çok yaklaştın! İpucuna göz atıp tekrar dene.", "encourage");
        }
      });

      // Track hint button clicks
      document.querySelectorAll(".smart-hint-btn").forEach(hb => {
        if (hb.dataset.jjjHintHook === "1") return;
        hb.dataset.jjjHintHook = "1";
        hb.addEventListener("click", () => {
          const slideTitle = (document.querySelector(".slide-card h2, .quiz-card h3") || {}).textContent || "-";
          recordEvent("HINT_USED", { itemId: slideTitle.slice(0, 36), hintsUsed: 1 });
          showLottieMascot("İpucu açıldı — adım adım ilerle!", "think");
        });
      });
    });

    obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });

    // Record dropoff point when user leaves page before completing
    window.addEventListener("pagehide", () => {
      if (activeSM.getState() !== "COMPLETED") {
        const slideTitle = (document.querySelector(".slide-card h2, .quiz-card h3") || {}).textContent || "-";
        recordEvent("DROPOFF", { itemId: slideTitle.slice(0, 36), durationMs: Date.now() - activeSM.getContext().startedAt });
      }
    });
  }

  function boot() {
    ensureSRRegion();
    ensureMuteFab();
    loadLottieWebOnce();
    initPostHogIfConfigured();
    attachKeyboardShortcuts();
    attachAutoObservers();
    decorateOptionKeycaps();
    recordEvent("PAGE_VIEW", { itemId: "START" });

    // Expose public API on window.JJJV43 and window.AssemEngine
    const api = {
      version: "4.3.0",
      createStateMachine,
      activeSM,
      telemetry: { recordEvent, summarizeTelemetry, exportTelemetryCSV, openAnalyticsModal },
      lottieMascot: { show: showLottieMascot },
      a11y: { isMuted, applyMuteState, announceSR }
    };
    window.JJJV43 = api;
    if (window.AssemEngine) {
      window.AssemEngine.v43 = api;
      window.AssemEngine.createStateMachine = createStateMachine;
      window.AssemEngine.telemetry = api.telemetry;
      window.AssemEngine.showLottieMascot = showLottieMascot;
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();


  /* === JJJ v5.0: Game Telemetry Listener (localStorage + Code.gs logGameEvent) === */
  window.addEventListener("message", function (ev) {
    if (!ev.data || ev.data.type !== "JJJ_GAME_TELEMETRY") return;
    try {
      const payload = ev.data;
      const storeKey = "jjj_game_telemetry_v5";
      const list = JSON.parse(localStorage.getItem(storeKey) || "[]");
      list.push(Object.assign({ ts: new Date().toISOString() }, payload));
      localStorage.setItem(storeKey, JSON.stringify(list.slice(-150)));
      const pc = window.PLATFORM_CONFIG || {};
      if (pc.API_URL && pc.ANALYTICS && pc.ANALYTICS.ENABLE_SHEETS_TELEMETRY) {
        const prof = (window.AssemEngine && window.AssemEngine.getProfile && window.AssemEngine.getProfile()) || {};
        fetch(pc.API_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "logGameEvent",
            studentId: prof.id || "anon",
            studentName: prof.name || "Öğrenci",
            grade: prof.grade || 9,
            unitKey: payload.unitKey || "",
            gameType: payload.gameType || "unknown",
            score: Number(payload.score || 0),
            durationSec: Number(payload.durationSec || 0),
            mistakes: Number(payload.mistakes || 0),
            missionsDone: Number(payload.missionsDone || 0),
            totalMissions: Number(payload.totalMissions || 0)
          })
        }).catch(function () {});
      }
    } catch (e) {}
  });
