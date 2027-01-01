/**
 * JJJ Platform v2.3 — Universal Motion, Web Audio SFX, Floating Study Toolkit
 * (Notes + Desmos Scientific/Graphing) & Live Reactive Jumping Avatar
 * - ZERO background music loop
 * - Toolkit (Notes + Desmos) enabled on Lesson, Practice, Quiz & 4A Prep;
 *   STRICTLY DISABLED on 4B Exam (data-exam-locked="1").
 */
(function (global) {
  "use strict";

  const MUTE_KEY = "jjj_sfx_muted";
  let ac = null;
  let lastHoverSfxAt = 0;
  let particles = [];
  let rafId = null;
  let fxCanvas = null;
  let fxCtx = null;

  function isMuted() {
    try { return localStorage.getItem(MUTE_KEY) === "1"; } catch (_) { return false; }
  }

  function setMuted(val) {
    try { localStorage.setItem(MUTE_KEY, val ? "1" : "0"); } catch (_) {}
    const btn = document.getElementById("jjjSfxToggle");
    if (btn) {
      btn.textContent = val ? "🔇" : "🔊";
      btn.title = val ? "Sesi Aç" : "Sesi Kapat";
      btn.setAttribute("aria-label", btn.title);
    }
  }

  function isKids() {
    return document.documentElement.dataset.fxProfile === "kids";
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function ensureAC() {
    if (isMuted()) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) ac = new AC();
      if (ac.state === "suspended") ac.resume().catch(() => {});
      return ac;
    } catch (_) {
      return null;
    }
  }

  function playTone(freq, dur, vol, type, delay) {
    const ctx = ensureAC();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur || 0.16));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + (dur || 0.16) + 0.02);
    } catch (_) {}
  }

  function playHover() {
    const now = Date.now();
    if (now - lastHoverSfxAt < 140) return;
    lastHoverSfxAt = now;
    playTone(isKids() ? 680 : 540, isKids() ? 0.055 : 0.04, 0.014, "sine", 0);
  }

  function playTap() {
    const ctx = ensureAC();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = isKids() ? "triangle" : "sine";
      o.frequency.setValueAtTime(isKids() ? 660 : 520, t0);
      o.frequency.exponentialRampToValueAtTime(isKids() ? 420 : 280, t0 + 0.05);
      g.gain.setValueAtTime(0.04, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.065);
    } catch (_) {}
  }

  function playHop(isChaotic) {
    if (isChaotic) {
      [340, 520, 740, 620, 880].forEach((f, i) => playTone(f, 0.09, 0.035, "triangle", i * 0.055));
    } else {
      playTone(460, 0.08, 0.03, "sine", 0);
      playTone(640, 0.09, 0.03, "triangle", 0.05);
    }
  }

  function playCorrect() {
    const notes = isKids() ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    notes.forEach((f, i) => playTone(f, 0.22, 0.065, "triangle", i * 0.075));
  }

  function playPartial() {
    playTone(440, 0.14, 0.045, "triangle", 0);
    playTone(523.25, 0.18, 0.045, "triangle", 0.09);
  }

  function playSoftError() {
    playTone(230, 0.16, 0.05, "sine", 0);
    playTone(175, 0.22, 0.045, "sawtooth", 0.09);
  }

  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => playTone(f, 0.28, 0.07, "triangle", i * 0.08));
    burstSparkles(window.innerWidth * 0.5, window.innerHeight * 0.32, 38);
  }

  function ensureCanvas() {
    if (prefersReducedMotion()) return null;
    if (!fxCanvas) {
      fxCanvas = document.createElement("canvas");
      fxCanvas.id = "jjjFxCanvas";
      document.body.appendChild(fxCanvas);
      fxCtx = fxCanvas.getContext("2d");
      const resize = () => {
        fxCanvas.width = window.innerWidth;
        fxCanvas.height = window.innerHeight;
      };
      resize();
      window.addEventListener("resize", resize);
    }
    return fxCtx;
  }

  function burstSparkles(x, y, count) {
    const ctx = ensureCanvas();
    if (!ctx) return;
    const palette = isKids()
      ? ["#f59e0b", "#ec4899", "#22c55e", "#38bdf8", "#a855f7"]
      : ["#38bdf8", "#818cf8", "#34d399", "#fbbf24"];
    for (let i = 0; i < (count || 18); i++) {
      const ang = (Math.PI * 2 * i) / (count || 18) + Math.random() * 0.4;
      const spd = 2.2 + Math.random() * 4.5;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.5,
        r: 2.5 + Math.random() * 3,
        life: 1,
        color: palette[i % palette.length]
      });
    }
    if (!rafId) animateParticles();
  }

  function animateParticles() {
    if (!fxCtx || !fxCanvas) return;
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    particles = particles.filter(p => p.life > 0.02);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.life *= 0.94;
      fxCtx.globalAlpha = p.life;
      fxCtx.fillStyle = p.color;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.globalAlpha = 1;
    rafId = particles.length ? requestAnimationFrame(animateParticles) : null;
  }

  function spawnRipple(target, evt) {
    if (prefersReducedMotion()) return;
    const rect = target.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const span = document.createElement("span");
    span.className = "jjj-ripple";
    const size = Math.max(rect.width, rect.height) * 0.45;
    span.style.width = span.style.height = `${size}px`;
    const cx = (evt.clientX || (rect.left + rect.width / 2)) - rect.left - size / 2;
    const cy = (evt.clientY || (rect.top + rect.height / 2)) - rect.top - size / 2;
    span.style.left = `${cx}px`;
    span.style.top = `${cy}px`;
    target.appendChild(span);
    setTimeout(() => span.remove(), 560);
  }

  function openLightbox(src, alt) {
    const ov = document.createElement("div");
    ov.className = "jjj-lightbox";
    ov.innerHTML = `<img src="${src}" alt="${alt || ""}" />`;
    ov.addEventListener("click", () => ov.remove());
    document.body.appendChild(ov);
  }

  /* ==========================================================================
     FULL-BODY ARTICULATED SVG AVATAR ABOVE SLIDE NUMBERS (NO TEXT BUBBLE)
     ========================================================================== */
  function getStudentAvatarId() {
    try {
      let raw = "";
      if (global.AssemEngine && typeof global.AssemEngine.getProfile === "function") {
        const p = global.AssemEngine.getProfile();
        raw = String((p && (p.avatarId || p.avatar)) || "").toLowerCase();
      }
      if (!raw) {
        const stored = localStorage.getItem("assem_profile_v1") || localStorage.getItem("jjj_profile_v1") || "";
        if (stored) {
          const p = JSON.parse(stored);
          raw = String((p && (p.avatarId || p.avatar)) || "").toLowerCase();
        }
      }
      if (raw.includes("owl") || raw.includes("🦉")) return "owl";
      if (raw.includes("robot") || raw.includes("🤖")) return "robot";
      if (raw.includes("astro") || raw.includes("🚀")) return "astro";
      if (raw.includes("scientist") || raw.includes("🔬")) return "panda";
      if (raw.includes("inventor") || raw.includes("🔧")) return "lion";
      if (raw.includes("explorer") || raw.includes("🧭")) return "dino";
      if (raw.includes("star") || raw.includes("🌟")) return "bunny";
      if (raw.includes("cat") || raw.includes("🐱")) return "cat";
      if (raw.includes("fox") || raw.includes("🦊")) return "fox";
    } catch (_) {}
    return "fox";
  }

  function buildFullBodyAvatarSVG(kind) {
    const palettes = {
      fox:   { body: "#f97316", belly: "#fff7ed", head: "#fb923c", ear: "#ea580c", earIn: "#fed7aa", limb: "#ea580c", foot: "#7c2d12", cheek: "#fda4af", extra: "fox" },
      cat:   { body: "#f59e0b", belly: "#fef3c7", head: "#fbbf24", ear: "#d97706", earIn: "#fde68a", limb: "#d97706", foot: "#92400e", cheek: "#fda4af", extra: "cat" },
      owl:   { body: "#7c3aed", belly: "#ede9fe", head: "#8b5cf6", ear: "#6d28d9", earIn: "#ddd6fe", limb: "#6d28d9", foot: "#f59e0b", cheek: "#f9a8d4", extra: "owl" },
      robot: { body: "#0ea5e9", belly: "#e0f2fe", head: "#38bdf8", ear: "#0284c7", earIn: "#bae6fd", limb: "#0284c7", foot: "#0f172a", cheek: "#67e8f9", extra: "robot" },
      astro: { body: "#e2e8f0", belly: "#ffffff", head: "#f8fafc", ear: "#2563eb", earIn: "#93c5fd", limb: "#cbd5e1", foot: "#1e40af", cheek: "#fda4af", extra: "astro" },
      panda: { body: "#f8fafc", belly: "#ffffff", head: "#ffffff", ear: "#0f172a", earIn: "#334155", limb: "#0f172a", foot: "#0f172a", cheek: "#fda4af", extra: "panda" },
      lion:  { body: "#eab308", belly: "#fef9c3", head: "#facc15", ear: "#b45309", earIn: "#fde047", limb: "#ca8a04", foot: "#854d0e", cheek: "#fda4af", extra: "lion" },
      dino:  { body: "#10b981", belly: "#d1fae5", head: "#34d399", ear: "#059669", earIn: "#a7f3d0", limb: "#059669", foot: "#065f46", cheek: "#fda4af", extra: "dino" },
      bunny: { body: "#ec4899", belly: "#fce7f3", head: "#f472b6", ear: "#db2777", earIn: "#fbcfe8", limb: "#db2777", foot: "#9d174d", cheek: "#fda4af", extra: "bunny" }
    };
    const c = palettes[kind] || palettes.fox;

    let ears = `<polygon points="18,16 14,3 27,11" fill="${c.ear}"/><polygon points="19,14 17,7 24,12" fill="${c.earIn}"/><polygon points="46,16 50,3 37,11" fill="${c.ear}"/><polygon points="45,14 47,7 40,12" fill="${c.earIn}"/>`;
    if (c.extra === "panda") {
      ears = `<circle cx="17" cy="11" r="6" fill="${c.ear}"/><circle cx="47" cy="11" r="6" fill="${c.ear}"/>`;
    } else if (c.extra === "bunny") {
      ears = `<ellipse cx="22" cy="8" rx="4.5" ry="9" fill="${c.ear}"/><ellipse cx="22" cy="8" rx="2.2" ry="6" fill="${c.earIn}"/><ellipse cx="42" cy="8" rx="4.5" ry="9" fill="${c.ear}"/><ellipse cx="42" cy="8" rx="2.2" ry="6" fill="${c.earIn}"/>`;
    } else if (c.extra === "robot") {
      ears = `<line x1="32" y1="9" x2="32" y2="2" stroke="#0284c7" stroke-width="2.5"/><circle cx="32" cy="2.5" r="2.8" fill="#facc15"/>`;
    } else if (c.extra === "lion") {
      ears = `<circle cx="32" cy="22" r="17" fill="#b45309"/><circle cx="18" cy="11" r="4.5" fill="${c.head}"/><circle cx="46" cy="11" r="4.5" fill="${c.head}"/>`;
    }

    const tail = (c.extra === "fox" || c.extra === "cat" || c.extra === "dino")
      ? `<g class="av-tail"><path d="M44,50 Q58,46 56,35 Q51,38 44,44 Z" fill="${c.ear}"/><circle cx="55.5" cy="36" r="2.6" fill="${c.belly}"/></g>`
      : "";

    return `
      <svg class="av-svg" viewBox="0 0 64 72" width="52" height="58" aria-hidden="true">
        <ellipse class="av-shadow" cx="32" cy="68" rx="14" ry="3.5" fill="rgba(15,23,42,0.16)"/>
        <g class="av-rig">
          ${tail}
          <g class="av-leg-l">
            <rect x="21" y="51" width="7.5" height="13" rx="3.8" fill="${c.limb}"/>
            <ellipse cx="24" cy="64" rx="5.2" ry="3" fill="${c.foot}"/>
          </g>
          <g class="av-leg-r">
            <rect x="35.5" y="51" width="7.5" height="13" rx="3.8" fill="${c.limb}"/>
            <ellipse cx="40" cy="64" rx="5.2" ry="3" fill="${c.foot}"/>
          </g>
          <g class="av-torso">
            <rect x="19" y="34" width="26" height="21" rx="10" fill="${c.body}"/>
            <ellipse cx="32" cy="45" rx="8.5" ry="7.5" fill="${c.belly}"/>
          </g>
          <g class="av-arm-l">
            <rect x="11" y="35" width="7.5" height="15" rx="3.8" fill="${c.limb}"/>
            <circle cx="14.7" cy="49.5" r="3.4" fill="${c.belly}"/>
          </g>
          <g class="av-arm-r">
            <rect x="45.5" y="35" width="7.5" height="15" rx="3.8" fill="${c.limb}"/>
            <circle cx="49.3" cy="49.5" r="3.4" fill="${c.belly}"/>
          </g>
          <g class="av-head">
            ${ears}
            <circle cx="32" cy="22" r="14" fill="${c.head}" stroke="rgba(15,23,42,0.08)" stroke-width="1"/>
            <ellipse cx="32" cy="26.5" rx="8" ry="5.5" fill="${c.belly}"/>
            <ellipse class="av-blush" cx="22.5" cy="24.5" rx="3" ry="1.8" fill="${c.cheek}" opacity="0.55"/>
            <ellipse class="av-blush" cx="41.5" cy="24.5" rx="3" ry="1.8" fill="${c.cheek}" opacity="0.55"/>
            <g class="av-brows">
              <line class="av-brow-l" x1="22.5" y1="16" x2="28" y2="16" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>
              <line class="av-brow-r" x1="36" y1="16" x2="41.5" y2="16" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>
            </g>
            <g class="av-eyes">
              <circle class="av-eye-l" cx="25.5" cy="20.5" r="2.4" fill="#0f172a"/>
              <circle cx="26.3" cy="19.7" r="0.8" fill="#ffffff"/>
              <circle class="av-eye-r" cx="38.5" cy="20.5" r="2.4" fill="#0f172a"/>
              <circle cx="39.3" cy="19.7" r="0.8" fill="#ffffff"/>
            </g>
            <polygon points="30.2,23.5 33.8,23.5 32,25.6" fill="#0f172a"/>
            <path class="av-mouth-normal" d="M28.5,27.5 Q32,30.5 35.5,27.5" fill="none" stroke="#0f172a" stroke-width="1.9" stroke-linecap="round"/>
            <path class="av-mouth-happy" d="M27,26.8 Q32,33 37,26.8 Z" fill="#dc2626" stroke="#0f172a" stroke-width="1.4" opacity="0"/>
            <path class="av-mouth-think" d="M29,28.5 Q32,27 35,28.5" fill="none" stroke="#0f172a" stroke-width="1.9" stroke-linecap="round" opacity="0"/>
            <path class="av-mouth-angry" d="M28,30 Q32,26.5 36,30" fill="none" stroke="#0f172a" stroke-width="2" stroke-linecap="round" opacity="0"/>
          </g>
        </g>
      </svg>`;
  }

  const avatarState = {
    el: null,
    hostEl: null,
    lastIdx: null,
    idleTimer: null,
    animTimer: null
  };

  const AV_STATES = [
    "av-idle", "av-idle-wave", "av-idle-bounce", "av-idle-tilt",
    "av-hop-step", "av-hop-chaos",
    "av-react-ecstatic", "av-react-happy", "av-react-partial", "av-react-angry"
  ];

  function triggerAnim(el, cls, ms) {
    if (!el || prefersReducedMotion()) return;
    clearTimeout(avatarState.animTimer);
    el.classList.remove(...AV_STATES);
    void el.offsetWidth;
    el.classList.add(cls);
    avatarState.animTimer = setTimeout(() => {
      if (el) {
        el.classList.remove(...AV_STATES);
        el.classList.add("av-idle");
      }
    }, ms || 800);
  }

  function startAvatarIdle() {
    clearInterval(avatarState.idleTimer);
    if (prefersReducedMotion()) return;
    const moves = ["av-idle-wave", "av-idle-bounce", "av-idle-tilt"];
    avatarState.idleTimer = setInterval(() => {
      if (!avatarState.el || !document.body.contains(avatarState.el)) return;
      if (avatarState.el.classList.contains("av-idle") && Math.random() < 0.65) {
        const pick = moves[Math.floor(Math.random() * moves.length)];
        triggerAnim(avatarState.el, pick, 1300);
      }
    }, 2800);
  }

  const avatarApi = {
    moveTo(dotsHost, slideIdx) {
      if (!dotsHost) return;
      dotsHost.classList.add("jjj-dots-host");
      if (!avatarState.el || avatarState.hostEl !== dotsHost) {
        avatarState.hostEl = dotsHost;
        let av = dotsHost.querySelector(".jjj-live-avatar");
        if (!av) {
          av = document.createElement("div");
          av.className = "jjj-live-avatar av-idle";
          av.innerHTML = buildFullBodyAvatarSVG(getStudentAvatarId());
          dotsHost.appendChild(av);
        }
        avatarState.el = av;
        startAvatarIdle();
      }
      const btn = dotsHost.querySelector(`[data-jump="${slideIdx}"], [data-prep-jump="${slideIdx}"]`) || dotsHost.querySelectorAll("button")[slideIdx];
      if (!btn) return;
      const leftPx = btn.offsetLeft + (btn.offsetWidth / 2) - 26;
      avatarState.el.style.left = `${Math.max(0, leftPx)}px`;

      if (avatarState.lastIdx !== null && avatarState.lastIdx !== slideIdx) {
        const delta = Math.abs(slideIdx - avatarState.lastIdx);
        if (delta >= 2) {
          triggerAnim(avatarState.el, "av-hop-chaos", 820);
          playHop(true);
        } else {
          triggerAnim(avatarState.el, "av-hop-step", 520);
          playHop(false);
        }
      }
      avatarState.lastIdx = slideIdx;
    },

    react(level) {
      const av = avatarState.el;
      const rect = av ? av.getBoundingClientRect() : { left: window.innerWidth * 0.5, top: 120 };
      if (level === "ecstatic" || level === "win") {
        triggerAnim(av, "av-react-ecstatic", 1400);
        playWin();
        burstSparkles(rect.left + 26, rect.top + 16, 26);
      } else if (level === "happy" || level === "correct") {
        triggerAnim(av, "av-react-happy", 1100);
        playCorrect();
        burstSparkles(rect.left + 26, rect.top + 16, 14);
      } else if (level === "partial") {
        triggerAnim(av, "av-react-partial", 1100);
        playPartial();
      } else if (level === "angry" || level === "wrong") {
        triggerAnim(av, "av-react-angry", 1100);
        playSoftError();
      }
    },

    refresh() {
      if (avatarState.el) {
        avatarState.el.innerHTML = buildFullBodyAvatarSVG(getStudentAvatarId());
      }
    }
  };

  /* ==========================================================================
     FLOATING STUDY TOOLKIT (NOT DEFTERİ + DESMOS) — HIDDEN ON 4B EXAM
     ========================================================================== */
  function shouldShowStudyToolkit() {
    if (document.documentElement.dataset.examLocked === "1") return false;
    const p = (location.pathname || "").toLowerCase();
    if (p.endsWith("lesson.html") || p.endsWith("practice.html") || p.endsWith("quiz.html")) return true;
    if (p.endsWith("senaryo.html")) {
      const mode = (new URLSearchParams(location.search).get("mode") || "exam").toLowerCase();
      return mode === "prep";
    }
    return false;
  }

  function mountDockAndToolkit() {
    if (document.getElementById("jjjToolkitDock")) return;
    const dock = document.createElement("div");
    dock.id = "jjjToolkitDock";

    const showTools = shouldShowStudyToolkit();
    let drawer = null;
    let activeTool = null;

    if (showTools) {
      const pageKey = "jjj_notes_" + (location.pathname.split("/").pop() || "page") + "_" + (new URLSearchParams(location.search).toString() || "default");

      const btnNotes = document.createElement("button");
      btnNotes.type = "button";
      btnNotes.className = "jjj-dock-btn";
      btnNotes.id = "jjjBtnNotes";
      btnNotes.innerHTML = "📝 <span>Notlar</span>";

      const btnCalc = document.createElement("button");
      btnCalc.type = "button";
      btnCalc.className = "jjj-dock-btn";
      btnCalc.id = "jjjBtnDesmos";
      btnCalc.innerHTML = "🧮 <span>Desmos</span>";

      drawer = document.createElement("aside");
      drawer.id = "jjjToolkitDrawer";
      drawer.innerHTML = `
        <div class="jjj-drawer-head">
          <div class="jjj-drawer-tabs">
            <button type="button" class="jjj-drawer-tab" data-dtab="notes">📝 Not Defteri</button>
            <button type="button" class="jjj-drawer-tab" data-dtab="sci">🧮 Bilimsel</button>
            <button type="button" class="jjj-drawer-tab" data-dtab="graph">📈 Grafik</button>
          </div>
          <button type="button" id="jjjDrawerClose" style="background:none;border:0;color:#fff;font-size:1.1rem;cursor:pointer;">✕</button>
        </div>
        <div class="jjj-drawer-body" id="jjjDrawerBody"></div>
      `;
      document.body.appendChild(drawer);

      const body = drawer.querySelector("#jjjDrawerBody");
      const openTab = (tab) => {
        activeTool = tab;
        drawer.classList.add("open");
        btnNotes.classList.toggle("active", tab === "notes");
        btnCalc.classList.toggle("active", tab === "sci" || tab === "graph");
        drawer.querySelectorAll("[data-dtab]").forEach(t => t.classList.toggle("active", t.dataset.dtab === tab));

        if (tab === "notes") {
          let saved = "";
          try { saved = localStorage.getItem(pageKey) || ""; } catch (_) {}
          body.innerHTML = `
            <textarea id="jjjNotesArea" placeholder="Ders notlarını, formülleri ve kendi ipuçlarını buraya yaz… (Otomatik kaydedilir)"></textarea>
            <div class="jjj-notes-bar">
              <span id="jjjNotesStatus">💾 Otomatik kayıt aktif</span>
              <button type="button" id="jjjNotesClear" class="btn btn-sm btn-outline" style="padding:3px 8px;font-size:.76rem;">Temizle</button>
            </div>
          `;
          const ta = body.querySelector("#jjjNotesArea");
          const st = body.querySelector("#jjjNotesStatus");
          ta.value = saved;
          ta.addEventListener("input", () => {
            try { localStorage.setItem(pageKey, ta.value); } catch (_) {}
            st.textContent = "✅ Kaydedildi";
          });
          body.querySelector("#jjjNotesClear").addEventListener("click", () => {
            ta.value = "";
            try { localStorage.removeItem(pageKey); } catch (_) {}
            st.textContent = "🗑️ Temizlendi";
          });
        } else {
          const url = tab === "graph"
            ? "https://www.desmos.com/calculator?embed&lang=tr"
            : "https://www.desmos.com/scientific?lang=tr";
          body.innerHTML = `<iframe id="jjjDesmosFrame" src="${url}" title="Desmos Hesap Makinesi" allow="fullscreen"></iframe>`;
        }
      };

      btnNotes.addEventListener("click", () => {
        if (drawer.classList.contains("open") && activeTool === "notes") {
          drawer.classList.remove("open");
          btnNotes.classList.remove("active");
        } else {
          openTab("notes");
        }
      });
      btnCalc.addEventListener("click", () => {
        if (drawer.classList.contains("open") && (activeTool === "sci" || activeTool === "graph")) {
          drawer.classList.remove("open");
          btnCalc.classList.remove("active");
        } else {
          openTab("sci");
        }
      });
      drawer.querySelector("#jjjDrawerClose").addEventListener("click", () => {
        drawer.classList.remove("open");
        btnNotes.classList.remove("active");
        btnCalc.classList.remove("active");
      });
      drawer.querySelectorAll("[data-dtab]").forEach(t => t.addEventListener("click", () => openTab(t.dataset.dtab)));

      dock.appendChild(btnNotes);
      dock.appendChild(btnCalc);
    }

    const sfxBtn = document.createElement("button");
    sfxBtn.id = "jjjSfxToggle";
    sfxBtn.type = "button";
    sfxBtn.className = "jjj-dock-btn";
    const muted = isMuted();
    sfxBtn.textContent = muted ? "🔇" : "🔊";
    sfxBtn.title = muted ? "Sesi Aç" : "Sesi Kapat";
    sfxBtn.setAttribute("aria-label", sfxBtn.title);
    sfxBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const next = !isMuted();
      setMuted(next);
      if (!next) playTap();
    });
    dock.appendChild(sfxBtn);
    document.body.appendChild(dock);
  }

  const INTERACTIVE_SEL = ".btn, .jjj-fx-btn, .opt-btn, .ch-btn, .tile, .bucket-btn, .bingo-cell, .option-btn, .action-btn, .sn-tile, .sn-slot, .chip, .slide-dot";

  document.addEventListener("DOMContentLoaded", () => {
    mountDockAndToolkit();

    document.addEventListener("pointerdown", (e) => {
      const target = e.target && e.target.closest ? e.target.closest(INTERACTIVE_SEL) : null;
      if (target) {
        spawnRipple(target, e);
        playTap();
      }
    }, { passive: true });

    document.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      const target = e.target && e.target.closest ? e.target.closest(INTERACTIVE_SEL + ", .idea-card, .jjj-featured-exam-card") : null;
      if (target) playHover();
    }, true);

    document.addEventListener("click", (e) => {
      const img = e.target && e.target.closest ? e.target.closest(".slide-img-box img") : null;
      if (img && img.src) {
        openLightbox(img.src, img.alt);
      }
    });
  });

  global.JJJFx = {
    playTap,
    playHover,
    playHop,
    playCorrect,
    playPartial,
    playWrong: playSoftError,
    playSoftError,
    playWin,
    burstSparkles,
    avatar: avatarApi,
    setProfile(profile) {
      document.documentElement.dataset.fxProfile = profile === "kids" ? "kids" : "pro";
    },
    isMuted,
    setMuted
  };
})(window);