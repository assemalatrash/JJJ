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
    if (global.JJJArcade && global.JJJArcade.fx && global.JJJArcade.fx.burst) { global.JJJArcade.fx.burst(x, y, { count: count || 24 }); return; }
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
     UNIFIED TRANSPARENT FULL-BODY ARTICULATED SVG AVATARS + MOUSE EYE-TRACKING
     ========================================================================== */
  function normalizeAvatarKey(rawId) {
    const raw = String(rawId || "").toLowerCase();
    if (raw.includes("astro") || raw.includes("🚀")) return "av_astronaut";
    if (raw.includes("scientist") || raw.includes("🔬")) return "av_scientist";
    if (raw.includes("inventor") || raw.includes("🔧")) return "av_inventor";
    if (raw.includes("owl") || raw.includes("🦉")) return "av_owl";
    if (raw.includes("fox") || raw.includes("🦊")) return "av_fox";
    if (raw.includes("robot") || raw.includes("🤖")) return "av_robot";
    if (raw.includes("explorer") || raw.includes("🧭") || raw.includes("dino")) return "av_explorer";
    if (raw.includes("star") || raw.includes("🌟") || raw.includes("champ")) return "av_star";
    return "av_astronaut";
  }

  function getStudentAvatarId() {
    try {
      let raw = "";
      if (global.AssemEngine && typeof global.AssemEngine.getProfile === "function") {
        const p = global.AssemEngine.getProfile();
        raw = String((p && (p.avatarId || p.avatar)) || "");
      }
      if (!raw) {
        const stored = localStorage.getItem("assem_profile_v1") || localStorage.getItem("jjj_profile_v1") || "";
        if (stored) {
          const p = JSON.parse(stored);
          raw = String((p && (p.avatarId || p.avatar)) || "");
        }
      }
      if (raw) return normalizeAvatarKey(raw);
    } catch (_) {}
    return "av_astronaut";
  }

  function buildFullBodyAvatarSVG(avatarId, sizePx) {
    const kind = normalizeAvatarKey(avatarId);
    const w = Number(sizePx || 56);
    const h = Math.round(w * 1.14);

    const palettes = {
      av_astronaut: { body: "#f1f5f9", belly: "#3b82f6", head: "#ffffff", limb: "#cbd5e1", foot: "#1d4ed8", cheek: "#93c5fd", skin: "#fde68a", extra: "astro" },
      av_scientist: { body: "#ffffff", belly: "#06b6d4", head: "#fde68a", limb: "#e2e8f0", foot: "#0e7490", cheek: "#fda4af", skin: "#fde68a", extra: "scientist" },
      av_inventor:  { body: "#2563eb", belly: "#f59e0b", head: "#fde68a", limb: "#1d4ed8", foot: "#92400e", cheek: "#fda4af", skin: "#fde68a", extra: "inventor" },
      av_owl:       { body: "#7c3aed", belly: "#ede9fe", head: "#8b5cf6", limb: "#6d28d9", foot: "#f59e0b", cheek: "#f9a8d4", skin: "#ede9fe", extra: "owl" },
      av_fox:       { body: "#f97316", belly: "#fff7ed", head: "#fb923c", limb: "#ea580c", foot: "#7c2d12", cheek: "#fda4af", skin: "#fff7ed", extra: "fox" },
      av_robot:     { body: "#10b981", belly: "#d1fae5", head: "#34d399", limb: "#059669", foot: "#064e3b", cheek: "#6ee7b7", skin: "#ecfdf5", extra: "robot" },
      av_explorer:  { body: "#0d9488", belly: "#fef3c7", head: "#fde68a", limb: "#0f766e", foot: "#78350f", cheek: "#fda4af", skin: "#fde68a", extra: "explorer" },
      av_star:      { body: "#ec4899", belly: "#fef08a", head: "#fde68a", limb: "#db2777", foot: "#be185d", cheek: "#f9a8d4", skin: "#fde68a", extra: "star" }
    };
    const c = palettes[kind] || palettes.av_astronaut;

    let headTop = "";
    let faceExtra = "";
    let backExtra = "";

    if (c.extra === "astro") {
      headTop = `<line x1="32" y1="7" x2="32" y2="1.5" stroke="#2563eb" stroke-width="2.2"/><circle cx="32" cy="1.8" r="2.4" fill="#facc15"/><circle cx="32" cy="22" r="15.5" fill="none" stroke="#93c5fd" stroke-width="2.2"/>`;
      faceExtra = `<rect x="20" y="15" width="24" height="12" rx="6" fill="rgba(219,234,254,0.45)" stroke="#60a5fa" stroke-width="1.2"/>`;
    } else if (c.extra === "scientist") {
      headTop = `<path d="M18,20 Q20,6 32,7 Q44,6 46,20 Q41,13 32,13 Q23,13 18,20 Z" fill="#0e7490"/>`;
      faceExtra = `<circle cx="25.5" cy="20.5" r="4.6" fill="none" stroke="#0891b2" stroke-width="1.5"/><circle cx="38.5" cy="20.5" r="4.6" fill="none" stroke="#0891b2" stroke-width="1.5"/><line x1="30.1" y1="20.5" x2="33.9" y2="20.5" stroke="#0891b2" stroke-width="1.5"/>`;
    } else if (c.extra === "inventor") {
      headTop = `<path d="M17,17 Q20,6 32,6 Q44,6 47,17 Z" fill="#f59e0b"/><rect x="15" y="15" width="34" height="3.5" rx="1.8" fill="#d97706"/><circle cx="25" cy="12" r="3.4" fill="#e0f2fe" stroke="#0f172a" stroke-width="1.4"/><circle cx="39" cy="12" r="3.4" fill="#e0f2fe" stroke="#0f172a" stroke-width="1.4"/>`;
    } else if (c.extra === "owl") {
      headTop = `<polygon points="18,16 14,5 26,11" fill="#6d28d9"/><polygon points="46,16 50,5 38,11" fill="#6d28d9"/>`;
      faceExtra = `<polygon points="30,23 34,23 32,27" fill="#f59e0b"/>`;
    } else if (c.extra === "fox") {
      headTop = `<polygon points="18,16 14,3 27,11" fill="#ea580c"/><polygon points="19,14 17,7 24,12" fill="#fed7aa"/><polygon points="46,16 50,3 37,11" fill="#ea580c"/><polygon points="45,14 47,7 40,12" fill="#fed7aa"/>`;
      faceExtra = `<ellipse cx="32" cy="27" rx="8" ry="5" fill="#fff7ed"/><polygon points="30.2,23.5 33.8,23.5 32,25.6" fill="#0f172a"/>`;
      backExtra = `<g class="av-tail"><path d="M44,50 Q59,46 56,34 Q51,38 44,44 Z" fill="#ea580c"/><circle cx="55.5" cy="35" r="2.7" fill="#fff7ed"/></g>`;
    } else if (c.extra === "robot") {
      headTop = `<line x1="32" y1="8" x2="32" y2="2" stroke="#059669" stroke-width="2.5"/><circle cx="32" cy="2.2" r="2.8" fill="#facc15"/><rect x="16" y="18" width="3" height="7" rx="1.5" fill="#047857"/><rect x="45" y="18" width="3" height="7" rx="1.5" fill="#047857"/>`;
    } else if (c.extra === "explorer") {
      headTop = `<ellipse cx="32" cy="14.5" rx="19" ry="3.8" fill="#15803d"/><path d="M20,14 Q23,5 32,5 Q41,5 44,14 Z" fill="#16a34a"/><rect x="21" y="12" width="22" height="2.4" fill="#f59e0b"/>`;
    } else if (c.extra === "star") {
      headTop = `<polygon points="32,1 35,8 42,8.5 36.5,12.5 38.5,19 32,15 25.5,19 27.5,12.5 22,8.5 29,8" fill="#facc15" stroke="#d97706" stroke-width="1"/>`;
      backExtra = `<path d="M20,38 L10,58 L54,58 L44,38 Z" fill="#f43f5e" opacity="0.82"/>`;
    }

    const headShape = (c.extra === "robot")
      ? `<rect x="18" y="9" width="28" height="25" rx="9" fill="${c.head}" stroke="rgba(15,23,42,0.1)" stroke-width="1"/>`
      : `<circle cx="32" cy="22" r="14" fill="${c.head}" stroke="rgba(15,23,42,0.08)" stroke-width="1"/>`;

    return `
      <svg class="av-svg" viewBox="0 0 64 72" width="${w}" height="${h}" aria-hidden="true">
        <g class="av-rig">
          ${backExtra}
          <g class="av-leg-l">
            <rect x="21" y="51" width="7.5" height="13" rx="3.8" fill="${c.limb}"/>
            <ellipse cx="24" cy="64" rx="5.2" ry="3" fill="${c.foot}"/>
          </g>
          <g class="av-leg-r">
            <rect x="35.5" y="51" width="7.5" height="13" rx="3.8" fill="${c.limb}"/>
            <ellipse cx="40" cy="64" rx="5.2" ry="3" fill="${c.foot}"/>
          </g>
          <g class="av-torso">
            <rect x="19" y="34" width="26" height="21" rx="10" fill="${c.body}" stroke="rgba(15,23,42,0.08)" stroke-width="1"/>
            <ellipse cx="32" cy="45" rx="8" ry="7" fill="${c.belly}"/>
          </g>
          <g class="av-arm-l">
            <rect x="11" y="35" width="7.5" height="15" rx="3.8" fill="${c.limb}"/>
            <circle cx="14.7" cy="49.5" r="3.4" fill="${c.skin}"/>
          </g>
          <g class="av-arm-r">
            <rect x="45.5" y="35" width="7.5" height="15" rx="3.8" fill="${c.limb}"/>
            <circle cx="49.3" cy="49.5" r="3.4" fill="${c.skin}"/>
          </g>
          <g class="av-head">
            ${headShape}
            ${headTop}
            ${faceExtra}
            <ellipse class="av-blush" cx="21.5" cy="25" rx="2.8" ry="1.7" fill="${c.cheek}" opacity="0.5"/>
            <ellipse class="av-blush" cx="42.5" cy="25" rx="2.8" ry="1.7" fill="${c.cheek}" opacity="0.5"/>
            <g class="av-brows">
              <line class="av-brow-l" x1="22.5" y1="15.5" x2="28" y2="15.5" stroke="#0f172a" stroke-width="1.9" stroke-linecap="round"/>
              <line class="av-brow-r" x1="36" y1="15.5" x2="41.5" y2="15.5" stroke="#0f172a" stroke-width="1.9" stroke-linecap="round"/>
            </g>
            <g class="av-eyes">
              <circle cx="25.5" cy="20.5" r="3.7" fill="#ffffff" stroke="#0f172a" stroke-width="0.9"/>
              <g class="av-pupil-l">
                <circle cx="25.5" cy="20.5" r="2.1" fill="#0f172a"/>
                <circle cx="26.2" cy="19.8" r="0.75" fill="#ffffff"/>
              </g>
              <circle cx="38.5" cy="20.5" r="3.7" fill="#ffffff" stroke="#0f172a" stroke-width="0.9"/>
              <g class="av-pupil-r">
                <circle cx="38.5" cy="20.5" r="2.1" fill="#0f172a"/>
                <circle cx="39.2" cy="19.8" r="0.75" fill="#ffffff"/>
              </g>
            </g>
            <path class="av-mouth-normal" d="M28.5,27.8 Q32,30.5 35.5,27.8" fill="none" stroke="#0f172a" stroke-width="1.9" stroke-linecap="round"/>
            <path class="av-mouth-happy" d="M26.8,26.8 Q32,33.4 37.2,26.8 Z" fill="#ef4444" stroke="#0f172a" stroke-width="1.4" opacity="0"/>
            <path class="av-mouth-think" d="M29,28.8 Q32,27.2 35,28.8" fill="none" stroke="#0f172a" stroke-width="1.9" stroke-linecap="round" opacity="0"/>
            <path class="av-mouth-angry" d="M28,30.2 Q32,26.6 36,30.2" fill="none" stroke="#0f172a" stroke-width="2" stroke-linecap="round" opacity="0"/>
          </g>
        </g>
      </svg>`;
  }

  // Global Mouse Eye-Tracking: ALL visible avatars follow the cursor!
  let _eyeRaf = 0;
  let _mouseX = 0, _mouseY = 0;
  function updateAllAvatarEyes() {
    _eyeRaf = 0;
    const svgs = document.querySelectorAll("svg.av-svg");
    if (!svgs.length) return;
    svgs.forEach((svg) => {
      const r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.34;
      const dx = _mouseX - cx;
      const dy = _mouseY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(1, Math.hypot(dx, dy) / 220);
      const px = (Math.cos(angle) * 1.9 * dist).toFixed(2);
      const py = (Math.sin(angle) * 1.6 * dist).toFixed(2);
      const pl = svg.querySelector(".av-pupil-l");
      const pr = svg.querySelector(".av-pupil-r");
      if (pl) pl.setAttribute("transform", `translate(${px},${py})`);
      if (pr) pr.setAttribute("transform", `translate(${px},${py})`);
    });
  }
  document.addEventListener("pointermove", (e) => {
    if (prefersReducedMotion()) return;
    _mouseX = e.clientX;
    _mouseY = e.clientY;
    if (!_eyeRaf) _eyeRaf = requestAnimationFrame(updateAllAvatarEyes);
  }, { passive: true });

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
    renderSVG(avatarId, sizePx) {
      return buildFullBodyAvatarSVG(avatarId || getStudentAvatarId(), sizePx || 56);
    },

    celebrateCard(cardEl) {
      if (!cardEl || prefersReducedMotion()) return;
      const stage = cardEl.querySelector(".jjj-av-card-stage") || cardEl;
      const modes = ["av-hop-chaos", "av-react-ecstatic", "av-react-happy"];
      const pick = modes[Math.floor(Math.random() * modes.length)];
      stage.classList.remove("av-hop-chaos", "av-react-ecstatic", "av-react-happy");
      void stage.offsetWidth;
      stage.classList.add(pick);
      const r = stage.getBoundingClientRect();
      burstSparkles(r.left + r.width / 2, r.top + r.height / 2, 16);
      playCorrect();
      setTimeout(() => stage.classList.remove(pick), 1300);
    },

    moveTo(dotsHost, slideIdx) {
      if (!dotsHost) return;
      dotsHost.classList.add("jjj-dots-host");
      if (!avatarState.el || avatarState.hostEl !== dotsHost) {
        avatarState.hostEl = dotsHost;
        let av = dotsHost.querySelector(".jjj-live-avatar");
        if (!av) {
          av = document.createElement("div");
          av.className = "jjj-live-avatar av-idle";
          av.innerHTML = buildFullBodyAvatarSVG(getStudentAvatarId(), 52);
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
        avatarState.el.innerHTML = buildFullBodyAvatarSVG(getStudentAvatarId(), 52);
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
