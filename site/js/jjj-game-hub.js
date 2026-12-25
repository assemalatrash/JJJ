/**
 * JJJ Platform v6.2 — Unified Lightweight Game Hub, Data-Saver & Live Sync Layer
 * - Zero heavy frameworks (Vanilla JS, ~9 KB)
 * - Reads directly from site/data/*.json & site/data/games/*.json with offline cache
 * - Auto-detects weak internet (Network Information API) for Data-Saver Mode
 * - Tiny JSON Live Classroom Sync over existing backend/Code.gs (ZERO Code.gs changes)
 * - Automatic offline queue + auto-resync when connection returns
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
(function (global) {
  "use strict";

  const DS_KEY = "jjj_data_saver_v1";
  const QUEUE_KEY = "jjj_offline_sync_queue_v1";
  const CACHE_PREFIX = "jjj_json_cache_v1_";
  const GIFT_POOL = [
    { id: "gift_trophy", name: "Altın Kupa", img: "assets/img/gift_trophy.webp" },
    { id: "gift_comet", name: "Kuyruklu Yıldız", img: "assets/img/gift_comet.webp" },
    { id: "gift_mini_robot", name: "Mini Robot", img: "assets/img/gift_mini_robot.webp" },
    { id: "gift_golden_compass", name: "Altın Pusula", img: "assets/img/gift_golden_compass.webp" },
    { id: "gift_microscope", name: "Bilim Mikroskobu", img: "assets/img/gift_microscope.webp" },
    { id: "gift_emerald_gem", name: "Zümrüt Kristal", img: "assets/img/gift_emerald_gem.webp" },
    { id: "gift_wise_owl", name: "Bilge Baykuş", img: "assets/img/gift_wise_owl.webp" }
  ];

  // ---------------- 1. DATA-SAVER MODE (Auto-detect + Manual Toggle) ----------------
  function detectWeakNetwork() {
    try {
      const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (!c) return false;
      if (c.saveData === true) return true;
      if (["slow-2g", "2g"].includes(String(c.effectiveType || "").toLowerCase())) return true;
      if (typeof c.downlink === "number" && c.downlink > 0 && c.downlink < 0.4) return true;
    } catch (_) {}
    return false;
  }

  const DataSaver = {
    isEnabled() {
      const saved = localStorage.getItem(DS_KEY);
      if (saved === "1") return true;
      if (saved === "0") return false;
      return detectWeakNetwork();
    },
    setEnabled(val) {
      localStorage.setItem(DS_KEY, val ? "1" : "0");
      this.apply();
      try {
        window.dispatchEvent(new CustomEvent("jjj:datasaver", { detail: { enabled: !!val } }));
      } catch (_) {}
      return !!val;
    },
    toggle() {
      return this.setEnabled(!this.isEnabled());
    },
    apply() {
      const on = this.isEnabled();
      document.documentElement.dataset.datasaver = on ? "1" : "0";
      if (on) {
        // Pause any running Lottie / heavy animations automatically
        document.querySelectorAll("lottie-player, .lottie-box, .particles-layer").forEach(el => {
          el.style.display = "none";
        });
      } else {
        document.querySelectorAll("lottie-player, .lottie-box, .particles-layer").forEach(el => {
          el.style.display = "";
        });
      }
      document.querySelectorAll("[data-jjj-datasaver-btn]").forEach(btn => {
        btn.textContent = on ? "⚡ Veri Tasarrufu: AÇIK" : "⚡ Veri Tasarrufu: Kapalı";
        btn.classList.toggle("active", on);
      });
    }
  };

  // ---------------- 2. ULTRA-LIGHT MICRO AUDIO (Disabled in Data-Saver) ----------------
  const MicroSFX = (function () {
    let ctx = null;
    function tone(freq, dur, type = "triangle", vol = 0.08, delay = 0) {
      if (DataSaver.isEnabled()) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!ctx) ctx = new AC();
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = type; o.frequency.value = freq;
        const t0 = ctx.currentTime + delay;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(ctx.destination);
        o.start(t0); o.stop(t0 + dur + 0.02);
      } catch (_) {}
    }
    return {
      ok() { tone(523.25, 0.12, "triangle", 0.09, 0); tone(659.25, 0.16, "triangle", 0.09, 0.07); if (window.JJJFX) window.JJJFX.sparkAt(window.innerWidth/2, window.innerHeight*0.42, "#34d399"); },
      err() { tone(220, 0.16, "sawtooth", 0.06, 0); tone(185, 0.18, "sawtooth", 0.05, 0.09); },
      win() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, "triangle", 0.1, i * 0.08)); if (window.JJJFX) window.JJJFX.celebrate(); },
      tap() { tone(440, 0.04, "sine", 0.04, 0); }
    };
  })();

  // ---------------- 3. UNIFIED JSON LOADER + OFFLINE CACHE ----------------
  async function loadGameConfig(url) {
    const cacheKey = CACHE_PREFIX + url;
    try {
      const res = await fetch(url, { cache: "no-cache" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      try { localStorage.setItem(cacheKey, JSON.stringify(data)); } catch (_) {}
      return data;
    } catch (err) {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        try { return JSON.parse(cached); } catch (_) {}
      }
      throw err;
    }
  }

  // ---------------- 4. KATEX + SAFE HTML RENDERING ----------------
  function renderMath(text) {
    let raw = String(text ?? "");
    raw = raw.replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>");
    if (window.AssemEngine && typeof window.AssemEngine.formatMathHtml === "function") {
      return window.AssemEngine.formatMathHtml(raw);
    }
    if (!window.katex) return raw;
    let out = raw.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
      try { return window.katex.renderToString(tex.trim(), { displayMode: true, throwOnError: false }); }
      catch (_) { return tex; }
    });
    out = out.replace(/\$([^$\n]+?)\$/g, (_, tex) => {
      try { return window.katex.renderToString(tex.trim(), { displayMode: false, throwOnError: false }); }
      catch (_) { return tex; }
    });
    return out;
  }

  // ---------------- 5. OFFLINE-RESILIENT TINY LIVE SYNC (Code.gs compatible) ----------------
  function getApiUrl() {
    if (window.JJJ_CONFIG && window.JJJ_CONFIG.API_URL) return window.JJJ_CONFIG.API_URL;
    if (window.ASSEM_CONFIG && window.ASSEM_CONFIG.API_URL) return window.ASSEM_CONFIG.API_URL;
    return "";
  }

  function readQueue() {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]"); } catch (_) { return []; }
  }
  function writeQueue(arr) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(arr.slice(-40))); } catch (_) {}
  }

  const bc = (typeof BroadcastChannel !== "undefined") ? new BroadcastChannel("jjj_live_classroom_v1") : null;

  const LiveSync = {
    async post(action, payload) {
      const api = getApiUrl();
      const body = Object.assign({ action }, payload || {});
      if (bc) {
        try { bc.postMessage({ action, payload, ts: Date.now() }); } catch (_) {}
      }
      if (!api) return { ok: false, offline: true, reason: "no_api" };
      if (!navigator.onLine) {
        const q = readQueue();
        q.push({ body, ts: Date.now() });
        writeQueue(q);
        return { ok: false, queued: true };
      }
      try {
        const res = await fetch(api, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(body)
        });
        return await res.json();
      } catch (_) {
        const q = readQueue();
        q.push({ body, ts: Date.now() });
        writeQueue(q);
        return { ok: false, queued: true };
      }
    },
    async get(action, params) {
      const api = getApiUrl();
      if (!api || !navigator.onLine) return { ok: false, offline: true };
      const qs = new URLSearchParams(Object.assign({ action }, params || {})).toString();
      try {
        const res = await fetch(api + "?" + qs, { cache: "no-store" });
        return await res.json();
      } catch (_) {
        return { ok: false, offline: true };
      }
    },
    async flushQueue() {
      const api = getApiUrl();
      if (!api || !navigator.onLine) return 0;
      const q = readQueue();
      if (!q.length) return 0;
      const remaining = [];
      let flushed = 0;
      for (const item of q) {
        try {
          const res = await fetch(api, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify(item.body)
          });
          if (res.ok) flushed++;
          else remaining.push(item);
        } catch (_) {
          remaining.push(item);
        }
      }
      writeQueue(remaining);
      return flushed;
    },
    pendingCount() {
      return readQueue().length;
    },
    onLocalBroadcast(cb) {
      if (!bc) return;
      bc.onmessage = (ev) => cb(ev.data);
    }
  };

  // ---------------- 6. REWARDS, GIFTS & PARENT BRIDGE ----------------
  function reportGameComplete(info) {
    const score = Math.round(Number(info.score || 0));
    const xp = Math.round(Number(info.xp || Math.max(25, Math.round(score * 0.5))));
    const coins = Math.round(Number(info.coins || Math.max(15, Math.round(score * 0.3))));
    const gift = score >= 80 ? GIFT_POOL[Math.floor(Math.random() * GIFT_POOL.length)] : null;

    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({
          type: "JJJ_MISSION_COMPLETE",
          score, xp, coins,
          summary: info.summary || "Oyun tamamlandı!"
        }, "*");
        window.parent.postMessage({
          type: "JJJ_GAME_TELEMETRY",
          gameType: info.gameType || "jjj_game",
          unitKey: info.unitKey || "",
          score,
          durationSec: Math.max(1, Math.round(Number(info.durationSec || 30))),
          mistakes: Math.round(Number(info.mistakes || 0)),
          missionsDone: Math.round(Number(info.missionsDone || 1)),
          totalMissions: Math.round(Number(info.totalMissions || 1))
        }, "*");
      }
    } catch (_) {}

    if (info.roomCode) {
      LiveSync.post("saveChallengeScore", {
        roomCode: info.roomCode,
        nickname: info.nickname || "Kâşif",
        avatar: info.avatar || "🚀",
        mode: info.team || info.gameType || "live_game",
        unitKey: info.unitKey || "",
        section: "GAME",
        score,
        correct: info.correct || 0,
        total: info.total || 1,
        elapsedSec: Math.max(1, Math.round(Number(info.durationSec || 30)))
      });
    }
    return { xp, coins, gift };
  }

  function reportStep(done, total) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: "JJJ_MISSION_STEP", step: done, done, total }, "*");
      }
    } catch (_) {}
  }

  function autoResize() {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: "JJJ_RESIZE", height: Math.max(520, document.body.scrollHeight + 24) }, "*");
      }
    } catch (_) {}
  }

  window.addEventListener("online", () => { LiveSync.flushQueue(); });
  document.addEventListener("DOMContentLoaded", () => {
    DataSaver.apply();
    document.querySelectorAll("[data-jjj-datasaver-btn]").forEach(btn => {
      btn.addEventListener("click", () => DataSaver.toggle());
    });
    if (navigator.onLine) LiveSync.flushQueue();
  });

  global.JJJGameHub = {
    version: "6.2.0",
    DataSaver,
    MicroSFX,
    LiveSync,
    loadGameConfig,
    renderMath,
    reportGameComplete,
    reportStep,
    autoResize,
    GIFT_POOL
  };
})(window);
