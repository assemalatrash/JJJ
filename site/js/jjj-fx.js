/**
 * JJJ Platform v3.2 (Studio Chibi Avatars + Musical SFX) — Universal Motion, Web Audio SFX, Floating Study Toolkit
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
  let hoverNoteIdx = 0;
  let particles = [];
  let rafId = null;
  let fxCanvas = null;
  let fxCtx = null;

  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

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

  // Warm layered bell/marimba note with optional harmonic overtone & lowpass filter
  function playVoice(freq, dur, vol, type, delay, harmonicRatio, slideTo) {
    const ctx = ensureAC();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (delay || 0);
      const d = dur || 0.18;
      const v = vol || 0.055;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(Math.min(4800, freq * 4.5), t0);

      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + d * 0.85);
      }

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(v, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + d);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + d + 0.03);

      if (harmonicRatio) {
        const hOsc = ctx.createOscillator();
        const hGain = ctx.createGain();
        hOsc.type = "sine";
        hOsc.frequency.setValueAtTime(freq * harmonicRatio, t0);
        if (slideTo) {
          hOsc.frequency.exponentialRampToValueAtTime(Math.max(80, slideTo * harmonicRatio), t0 + d * 0.85);
        }
        hGain.gain.setValueAtTime(0.0001, t0);
        hGain.gain.linearRampToValueAtTime(v * 0.34, t0 + 0.01);
        hGain.gain.exponentialRampToValueAtTime(0.0001, t0 + d * 0.72);
        hOsc.connect(hGain);
        hGain.connect(ctx.destination);
        hOsc.start(t0);
        hOsc.stop(t0 + d + 0.02);
      }
    } catch (_) {}
  }

  function playWhoosh(dur, vol, delay) {
    const ctx = ensureAC();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + (delay || 0);
      const d = dur || 0.22;
      const sampleCount = Math.floor(ctx.sampleRate * d);
      const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / sampleCount) * Math.PI);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(420, t0);
      bp.frequency.exponentialRampToValueAtTime(1950, t0 + d * 0.7);
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol || 0.04, t0 + d * 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(t0);
    } catch (_) {}
  }

  function playHover() {
    const now = Date.now();
    if (now - lastHoverSfxAt < 120) return;
    lastHoverSfxAt = now;
    const base = PENTATONIC[hoverNoteIdx % PENTATONIC.length];
    hoverNoteIdx = (hoverNoteIdx + 1) % PENTATONIC.length;
    const f = isKids() ? base * 1.12 : base;
    playVoice(f, 0.095, 0.018, "sine", 0, 2);
  }

  function playTap() {
    // Crisp glass-bubble pop
    const startF = isKids() ? 640 : 520;
    const endF = isKids() ? 920 : 740;
    playVoice(startF, 0.075, 0.042, "sine", 0, 1.5, endF);
  }

  function playSelect() {
    playVoice(659.25, 0.14, 0.05, "triangle", 0, 2);
    playVoice(987.77, 0.22, 0.055, "sine", 0.065, 2);
  }

  function playSparkle() {
    [1046.5, 1318.5, 1567.98, 2093.0].forEach((f, i) => {
      playVoice(f, 0.16, 0.028, "sine", i * 0.042, 0);
    });
  }

  function playHop(isChaotic) {
    if (isChaotic) {
      playWhoosh(0.28, 0.045, 0);
      [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playVoice(f, 0.13, 0.04, "triangle", i * 0.052, 2);
      });
    } else {
      // Elastic cartoon boing
      playVoice(340, 0.16, 0.045, "sine", 0, 1.5, 690);
      playVoice(587.33, 0.11, 0.028, "triangle", 0.065, 2);
    }
  }

  function playCorrect() {
    const notes = isKids()
      ? [523.25, 659.25, 783.99, 1046.5]
      : [523.25, 659.25, 783.99];
    notes.forEach((f, i) => playVoice(f, 0.26, 0.06, "triangle", i * 0.072, 2));
  }

  function playPartial() {
    playVoice(440.0, 0.17, 0.045, "triangle", 0, 1.5);
    playVoice(523.25, 0.22, 0.045, "sine", 0.095, 2);
  }

  function playSoftError() {
    // Gentle comical cartoon wobble down (never harsh)
    playVoice(311.13, 0.17, 0.052, "triangle", 0, 0, 246.94);
    playVoice(246.94, 0.24, 0.05, "sine", 0.11, 0, 185.0);
  }

  function playWin() {
    // Celebratory harmonic fanfare + sparkle
    const seq = [
      { f: 523.25, d: 0.22, t: 0.00 },
      { f: 659.25, d: 0.22, t: 0.07 },
      { f: 783.99, d: 0.24, t: 0.14 },
      { f: 1046.5, d: 0.44, t: 0.22 },
      { f: 1318.5, d: 0.46, t: 0.28 },
      { f: 1567.98, d: 0.52, t: 0.34 }
    ];
    seq.forEach((n) => playVoice(n.f, n.d, 0.062, "triangle", n.t, 2));
    burstSparkles(window.innerWidth * 0.5, window.innerHeight * 0.32, 42);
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
     STUDIO-GRADE CHIBI VECTOR AVATARS v3.1 (NO BG CIRCLE + SPRING EYE-TRACK)
     ========================================================================== */
  let _avUid = 0;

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
    const w = Number(sizePx || 64);
    const h = Math.round(w * 1.16);
    const uid = `a${++_avUid}`;

    const themes = {
      av_astronaut: {
        skin1: "#ffedd5", skin2: "#fdba74",
        body1: "#ffffff", body2: "#cbd5e1",
        accent1: "#3b82f6", accent2: "#1d4ed8",
        limb1: "#f1f5f9", limb2: "#94a3b8",
        boot1: "#2563eb", boot2: "#1e3a8a",
        iris: "#2563eb", cheek: "#fb7185", outline: "#1e293b",
        hand: "#e2e8f0"
      },
      av_scientist: {
        skin1: "#ffedd5", skin2: "#fed7aa",
        body1: "#ffffff", body2: "#e2e8f0",
        accent1: "#06b6d4", accent2: "#0e7490",
        limb1: "#f8fafc", limb2: "#cbd5e1",
        boot1: "#0e7490", boot2: "#164e63",
        iris: "#0891b2", cheek: "#fda4af", outline: "#1e293b",
        hand: "#fed7aa"
      },
      av_inventor: {
        skin1: "#ffedd5", skin2: "#fdba74",
        body1: "#3b82f6", body2: "#1d4ed8",
        accent1: "#f59e0b", accent2: "#d97706",
        limb1: "#fbbf24", limb2: "#d97706",
        boot1: "#92400e", boot2: "#451a03",
        iris: "#b45309", cheek: "#fda4af", outline: "#1e293b",
        hand: "#fdba74"
      },
      av_owl: {
        skin1: "#c4b5fd", skin2: "#8b5cf6",
        body1: "#8b5cf6", body2: "#5b21b6",
        accent1: "#f5f3ff", accent2: "#ddd6fe",
        limb1: "#7c3aed", limb2: "#4c1d95",
        boot1: "#f59e0b", boot2: "#b45309",
        iris: "#d97706", cheek: "#f472b6", outline: "#2e1065",
        hand: "#6d28d9"
      },
      av_fox: {
        skin1: "#fb923c", skin2: "#ea580c",
        body1: "#f97316", body2: "#c2410c",
        accent1: "#fff7ed", accent2: "#fed7aa",
        limb1: "#ea580c", limb2: "#9a3412",
        boot1: "#431407", boot2: "#1c1917",
        iris: "#15803d", cheek: "#fda4af", outline: "#431407",
        hand: "#431407"
      },
      av_robot: {
        skin1: "#34d399", skin2: "#059669",
        body1: "#10b981", body2: "#047857",
        accent1: "#a7f3d0", accent2: "#34d399",
        limb1: "#6ee7b7", limb2: "#059669",
        boot1: "#065f46", boot2: "#022c22",
        iris: "#38bdf8", cheek: "#5eead4", outline: "#064e3b",
        hand: "#047857"
      },
      av_explorer: {
        skin1: "#ffedd5", skin2: "#fdba74",
        body1: "#14b8a6", body2: "#0f766e",
        accent1: "#fef3c7", accent2: "#fcd34d",
        limb1: "#0d9488", limb2: "#115e59",
        boot1: "#78350f", boot2: "#451a03",
        iris: "#0f766e", cheek: "#fda4af", outline: "#134e4a",
        hand: "#fdba74"
      },
      av_star: {
        skin1: "#ffedd5", skin2: "#fed7aa",
        body1: "#ec4899", body2: "#be185d",
        accent1: "#fde047", accent2: "#eab308",
        limb1: "#f43f5e", limb2: "#be123c",
        boot1: "#f59e0b", boot2: "#b45309",
        iris: "#be185d", cheek: "#f9a8d4", outline: "#4c0519",
        hand: "#fde047"
      }
    };
    const t = themes[kind] || themes.av_astronaut;

    // Back layer (capes, jetpacks, fluffy tails)
    let backLayer = "";
    if (kind === "av_astronaut") {
      backLayer = `
        <rect x="26" y="72" width="68" height="36" rx="14" fill="url(#${uid}_limb)" stroke="${t.outline}" stroke-width="2.5"/>
        <circle cx="32" cy="108" r="5" fill="#38bdf8" opacity="0.75"/>
        <circle cx="88" cy="108" r="5" fill="#38bdf8" opacity="0.75"/>`;
    } else if (kind === "av_fox") {
      backLayer = `
        <g class="av-tail">
          <path d="M78,104 C108,104 118,80 107,65 C98,54 88,68 82,82 Z" fill="url(#${uid}_body)" stroke="${t.outline}" stroke-width="2.6" stroke-linejoin="round"/>
          <path d="M107,65 C102,60 95,67 93,74 C98,74 105,74 107,65 Z" fill="#fff7ed"/>
        </g>`;
    } else if (kind === "av_star") {
      backLayer = `
        <g class="av-cape">
          <path d="M38,76 L16,120 Q60,128 104,120 L82,76 Z" fill="url(#${uid}_cape)" stroke="${t.outline}" stroke-width="2.4" stroke-linejoin="round"/>
        </g>`;
    } else if (kind === "av_explorer") {
      backLayer = `
        <rect x="28" y="74" width="64" height="34" rx="12" fill="#b45309" stroke="${t.outline}" stroke-width="2.4"/>`;
    }

    // Chest detail per character
    let chestDetail = "";
    if (kind === "av_astronaut") {
      chestDetail = `
        <rect x="44" y="81" width="32" height="22" rx="7" fill="url(#${uid}_acc)" stroke="${t.outline}" stroke-width="2"/>
        <circle cx="52" cy="89" r="3" fill="#fde047"/>
        <circle cx="60" cy="89" r="3" fill="#4ade80"/>
        <circle cx="68" cy="89" r="3" fill="#fb7185"/>
        <rect x="50" y="95" width="20" height="4" rx="2" fill="#e0f2fe"/>`;
    } else if (kind === "av_scientist") {
      chestDetail = `
        <path d="M46,74 L60,92 L74,74" fill="url(#${uid}_acc)" stroke="${t.outline}" stroke-width="2" stroke-linejoin="round"/>
        <line x1="60" y1="92" x2="60" y2="112" stroke="#cbd5e1" stroke-width="2"/>
        <rect x="66" y="92" width="11" height="9" rx="2.5" fill="#f1f5f9" stroke="#94a3b8" stroke-width="1.5"/>
        <line x1="70" y1="88" x2="70" y2="93" stroke="#ef4444" stroke-width="2.2" stroke-linecap="round"/>`;
    } else if (kind === "av_inventor") {
      chestDetail = `
        <rect x="45" y="75" width="30" height="34" rx="8" fill="url(#${uid}_body)" stroke="${t.outline}" stroke-width="2"/>
        <circle cx="50" cy="82" r="2.8" fill="#fde047" stroke="${t.outline}" stroke-width="1.4"/>
        <circle cx="70" cy="82" r="2.8" fill="#fde047" stroke="${t.outline}" stroke-width="1.4"/>
        <path d="M51,92 H69 V101 Q60,106 51,101 Z" fill="#1e40af" opacity="0.65"/>`;
    } else if (kind === "av_owl") {
      chestDetail = `
        <ellipse cx="60" cy="94" rx="18" ry="15" fill="url(#${uid}_acc)"/>
        <path d="M50,88 Q54,93 58,88 M62,88 Q66,93 70,88 M54,97 Q60,103 66,97" fill="none" stroke="#a78bfa" stroke-width="2.2" stroke-linecap="round"/>`;
    } else if (kind === "av_fox") {
      chestDetail = `
        <path d="M44,82 Q60,76 76,82 Q74,108 60,109 Q46,108 44,82 Z" fill="url(#${uid}_acc)"/>`;
    } else if (kind === "av_robot") {
      chestDetail = `
        <rect x="44" y="81" width="32" height="22" rx="8" fill="#064e3b" stroke="${t.outline}" stroke-width="2"/>
        <circle cx="60" cy="92" r="6.5" fill="#38bdf8"/>
        <circle cx="60" cy="92" r="3" fill="#e0f2fe"/>`;
    } else if (kind === "av_explorer") {
      chestDetail = `
        <path d="M45,74 L60,88 L75,74 Z" fill="#ef4444" stroke="${t.outline}" stroke-width="2" stroke-linejoin="round"/>
        <rect x="44" y="92" width="11" height="10" rx="3" fill="#fef3c7" stroke="${t.outline}" stroke-width="1.6"/>
        <rect x="65" y="92" width="11" height="10" rx="3" fill="#fef3c7" stroke="${t.outline}" stroke-width="1.6"/>`;
    } else if (kind === "av_star") {
      chestDetail = `
        <polygon points="60,80 63.5,88.5 72.5,89 65.5,94.8 67.8,103.5 60,98.6 52.2,103.5 54.5,94.8 47.5,89 56.5,88.5" fill="url(#${uid}_acc)" stroke="${t.outline}" stroke-width="1.8" stroke-linejoin="round"/>`;
    }

    // Arm props (flask for scientist, wrench for inventor)
    let leftHandProp = "";
    let rightHandProp = "";
    if (kind === "av_scientist") {
      leftHandProp = `
        <g transform="translate(14,88) rotate(-14)">
          <path d="M5,0 H11 V6 L16,16 Q16,19 13,19 H3 Q0,19 0,16 L5,6 Z" fill="#e0f2fe" stroke="${t.outline}" stroke-width="1.8"/>
          <path d="M2,13 H14 L15,16 Q15,18 13,18 H3 Q1,18 1,16 Z" fill="#10b981"/>
          <circle cx="8" cy="11" r="1.5" fill="#6ee7b7"/>
        </g>`;
    } else if (kind === "av_inventor") {
      rightHandProp = `
        <g transform="translate(92,82) rotate(22)">
          <rect x="4" y="8" width="5" height="16" rx="2.5" fill="#cbd5e1" stroke="${t.outline}" stroke-width="1.6"/>
          <path d="M1,6 A6,6 0 1,1 12,6 L9,9 L4,9 Z" fill="#94a3b8" stroke="${t.outline}" stroke-width="1.6"/>
        </g>`;
    }

    // Head shape, ears, hair, hats, helmets
    let headBehind = "";
    let headShape = `<ellipse cx="60" cy="46" rx="30" ry="27" fill="url(#${uid}_skin)" stroke="${t.outline}" stroke-width="2.6"/>`;
    let headFront = "";
    let faceMid = "";

    if (kind === "av_astronaut") {
      headFront = `
        <line x1="60" y1="15" x2="60" y2="5" stroke="#2563eb" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="60" cy="5" r="4.5" fill="#fde047" stroke="${t.outline}" stroke-width="2"/>
        <ellipse cx="60" cy="46" rx="33" ry="30" fill="none" stroke="#ffffff" stroke-width="4.5"/>
        <ellipse cx="60" cy="46" rx="34.5" ry="31.5" fill="none" stroke="${t.outline}" stroke-width="2.5"/>
        <path d="M36,30 Q48,20 66,22" fill="none" stroke="rgba(255,255,255,0.85)" stroke-width="4" stroke-linecap="round"/>`;
      faceMid = `
        <rect x="36" y="32" width="48" height="27" rx="13" fill="rgba(59,130,246,0.14)" stroke="#60a5fa" stroke-width="2"/>`;
    } else if (kind === "av_scientist") {
      headFront = `
        <path d="M29,44 C28,20 44,12 60,13 C77,12 92,22 91,44 C84,30 74,25 60,26 C47,25 36,31 29,44 Z" fill="url(#${uid}_acc)" stroke="${t.outline}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M44,19 Q56,15 70,19" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2.8" stroke-linecap="round"/>`;
      faceMid = `
        <circle cx="47" cy="46" r="10.5" fill="rgba(224,242,254,0.35)" stroke="#0e7490" stroke-width="2.4"/>
        <circle cx="73" cy="46" r="10.5" fill="rgba(224,242,254,0.35)" stroke="#0e7490" stroke-width="2.4"/>
        <line x1="57.5" y1="46" x2="62.5" y2="46" stroke="#0e7490" stroke-width="2.4"/>`;
    } else if (kind === "av_inventor") {
      headFront = `
        <path d="M28,36 C30,15 44,11 60,11 C76,11 90,15 92,36 Z" fill="url(#${uid}_acc)" stroke="${t.outline}" stroke-width="2.5" stroke-linejoin="round"/>
        <rect x="24" y="32" width="72" height="7" rx="3.5" fill="#d97706" stroke="${t.outline}" stroke-width="2.2"/>
        <circle cx="46" cy="24" r="7.5" fill="#bae6fd" stroke="${t.outline}" stroke-width="2.4"/>
        <circle cx="74" cy="24" r="7.5" fill="#bae6fd" stroke="${t.outline}" stroke-width="2.4"/>
        <line x1="53.5" y1="24" x2="66.5" y2="24" stroke="${t.outline}" stroke-width="2.6"/>
        <circle cx="43.5" cy="21.5" r="2.2" fill="#ffffff"/>
        <circle cx="71.5" cy="21.5" r="2.2" fill="#ffffff"/>`;
    } else if (kind === "av_owl") {
      headBehind = `
        <polygon points="34,32 24,10 49,21" fill="url(#${uid}_body)" stroke="${t.outline}" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="86,32 96,10 71,21" fill="url(#${uid}_body)" stroke="${t.outline}" stroke-width="2.5" stroke-linejoin="round"/>`;
      faceMid = `
        <circle cx="47" cy="46" r="12" fill="#f5f3ff" opacity="0.9"/>
        <circle cx="73" cy="46" r="12" fill="#f5f3ff" opacity="0.9"/>
        <polygon points="56,51 64,51 60,59" fill="#f59e0b" stroke="${t.outline}" stroke-width="1.8" stroke-linejoin="round"/>`;
      headFront = `
        <polygon points="60,8 82,16 60,23 38,16" fill="#1e293b" stroke="${t.outline}" stroke-width="2"/>
        <line x1="80" y1="16" x2="83" y2="27" stroke="#facc15" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="83" cy="28" r="2.5" fill="#facc15"/>`;
    } else if (kind === "av_fox") {
      headBehind = `
        <polygon points="33,34 24,8 51,21" fill="url(#${uid}_body)" stroke="${t.outline}" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="35,30 30,15 46,23" fill="#ffedd5"/>
        <polygon points="87,34 96,8 69,21" fill="url(#${uid}_body)" stroke="${t.outline}" stroke-width="2.5" stroke-linejoin="round"/>
        <polygon points="85,30 90,15 74,23" fill="#ffedd5"/>`;
      faceMid = `
        <path d="M31,52 Q45,46 60,52 Q75,46 89,52 C86,68 74,73 60,73 C46,73 34,68 31,52 Z" fill="#fff7ed"/>
        <polygon points="55.5,51.5 64.5,51.5 60,56.8" fill="#1e293b" stroke="${t.outline}" stroke-width="1.4" stroke-linejoin="round"/>`;
    } else if (kind === "av_robot") {
      headShape = `
        <rect x="29" y="19" width="62" height="53" rx="18" fill="url(#${uid}_skin)" stroke="${t.outline}" stroke-width="2.6"/>
        <rect x="37" y="29" width="46" height="33" rx="11" fill="#0f172a" stroke="#065f46" stroke-width="2"/>`;
      headFront = `
        <line x1="60" y1="19" x2="60" y2="7" stroke="#059669" stroke-width="3.2" stroke-linecap="round"/>
        <circle cx="60" cy="6.5" r="4.8" fill="#fde047" stroke="${t.outline}" stroke-width="2"/>
        <rect x="22" y="37" width="7" height="16" rx="3.5" fill="#047857" stroke="${t.outline}" stroke-width="2"/>
        <rect x="91" y="37" width="7" height="16" rx="3.5" fill="#047857" stroke="${t.outline}" stroke-width="2"/>`;
    } else if (kind === "av_explorer") {
      headFront = `
        <ellipse cx="60" cy="29" rx="37" ry="7.5" fill="#15803d" stroke="${t.outline}" stroke-width="2.4"/>
        <path d="M36,28 C39,11 49,9 60,9 C71,9 81,11 84,28 Z" fill="#16a34a" stroke="${t.outline}" stroke-width="2.4"/>
        <rect x="37" y="23" width="46" height="5" rx="2" fill="#f59e0b" stroke="${t.outline}" stroke-width="1.6"/>
        <path d="M77,23 Q86,14 91,18 Q85,24 77,25 Z" fill="#fde047" stroke="${t.outline}" stroke-width="1.4"/>`;
    } else if (kind === "av_star") {
      headFront = `
        <path d="M31,38 C32,18 45,14 60,15 C75,14 88,18 89,38 C80,26 70,24 60,25 C50,24 40,26 31,38 Z" fill="#9d174d" stroke="${t.outline}" stroke-width="2.2"/>
        <polygon points="60,2 64.5,12 75.5,13 67,20 69.5,30 60,24.5 50.5,30 53,20 44.5,13 55.5,12" fill="url(#${uid}_acc)" stroke="${t.outline}" stroke-width="2" stroke-linejoin="round"/>`;
    }

    // Studio Eyes (Robot uses neon cyan LED eyes; others use layered iris + dual catchlights)
    const eyesMarkup = (kind === "av_robot")
      ? `
        <g class="av-eyes-open">
          <g class="av-pupil-l">
            <rect x="42" y="39" width="12" height="12" rx="6" fill="#38bdf8"/>
            <circle cx="46" cy="43" r="2.3" fill="#ffffff"/>
          </g>
          <g class="av-pupil-r">
            <rect x="66" y="39" width="12" height="12" rx="6" fill="#38bdf8"/>
            <circle cx="70" cy="43" r="2.3" fill="#ffffff"/>
          </g>
        </g>
        <g class="av-eyes-happy" opacity="0">
          <path d="M42,46 Q48,38 54,46" fill="none" stroke="#38bdf8" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M66,46 Q72,38 78,46" fill="none" stroke="#38bdf8" stroke-width="3.6" stroke-linecap="round"/>
        </g>`
      : `
        <g class="av-eyes-open">
          <ellipse cx="47" cy="46" rx="7.2" ry="7.8" fill="#ffffff" stroke="${t.outline}" stroke-width="1.9"/>
          <g class="av-pupil-l">
            <circle cx="47" cy="46.5" r="4.6" fill="${t.iris}"/>
            <circle cx="47" cy="46.5" r="2.6" fill="#0f172a"/>
            <circle cx="45" cy="44" r="1.9" fill="#ffffff"/>
            <circle cx="49.2" cy="48.6" r="0.9" fill="#ffffff"/>
          </g>
          <ellipse cx="73" cy="46" rx="7.2" ry="7.8" fill="#ffffff" stroke="${t.outline}" stroke-width="1.9"/>
          <g class="av-pupil-r">
            <circle cx="73" cy="46.5" r="4.6" fill="${t.iris}"/>
            <circle cx="73" cy="46.5" r="2.6" fill="#0f172a"/>
            <circle cx="71" cy="44" r="1.9" fill="#ffffff"/>
            <circle cx="75.2" cy="48.6" r="0.9" fill="#ffffff"/>
          </g>
        </g>
        <g class="av-eyes-happy" opacity="0">
          <path d="M41,47 Q47,39 53,47" fill="none" stroke="${t.outline}" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M67,47 Q73,39 79,47" fill="none" stroke="${t.outline}" stroke-width="3.2" stroke-linecap="round"/>
        </g>`;

    const mouthColor = (kind === "av_robot") ? "#38bdf8" : t.outline;
    const browColor = (kind === "av_robot") ? "#5eead4" : t.outline;

    return `
      <svg class="av-svg" viewBox="0 0 120 140" width="${w}" height="${h}" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}_skin" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stop-color="${t.skin1}"/>
            <stop offset="100%" stop-color="${t.skin2}"/>
          </linearGradient>
          <linearGradient id="${uid}_body" x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stop-color="${t.body1}"/>
            <stop offset="100%" stop-color="${t.body2}"/>
          </linearGradient>
          <linearGradient id="${uid}_acc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${t.accent1}"/>
            <stop offset="100%" stop-color="${t.accent2}"/>
          </linearGradient>
          <linearGradient id="${uid}_limb" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${t.limb1}"/>
            <stop offset="100%" stop-color="${t.limb2}"/>
          </linearGradient>
          <linearGradient id="${uid}_boot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${t.boot1}"/>
            <stop offset="100%" stop-color="${t.boot2}"/>
          </linearGradient>
          <linearGradient id="${uid}_cape" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fb7185"/>
            <stop offset="100%" stop-color="#be123c"/>
          </linearGradient>
        </defs>
        <ellipse class="av-shadow" cx="60" cy="131" rx="28" ry="5.5" fill="rgba(15,23,42,0.16)"/>
        <g class="av-rig">
          ${backLayer}
          <g class="av-leg-l">
            <rect x="41" y="102" width="14" height="22" rx="7" fill="url(#${uid}_limb)" stroke="${t.outline}" stroke-width="2.4"/>
            <path d="M36,120 Q47,115 56,121 Q56,129 45,129 Q35,129 36,120 Z" fill="url(#${uid}_boot)" stroke="${t.outline}" stroke-width="2.4"/>
            <ellipse cx="43" cy="122" rx="3.5" ry="1.5" fill="rgba(255,255,255,0.4)"/>
          </g>
          <g class="av-leg-r">
            <rect x="65" y="102" width="14" height="22" rx="7" fill="url(#${uid}_limb)" stroke="${t.outline}" stroke-width="2.4"/>
            <path d="M64,121 Q73,115 84,120 Q85,129 75,129 Q64,129 64,121 Z" fill="url(#${uid}_boot)" stroke="${t.outline}" stroke-width="2.4"/>
            <ellipse cx="77" cy="122" rx="3.5" ry="1.5" fill="rgba(255,255,255,0.4)"/>
          </g>
          <g class="av-torso">
            <rect x="35" y="70" width="50" height="42" rx="18" fill="url(#${uid}_body)" stroke="${t.outline}" stroke-width="2.6"/>
            ${chestDetail}
          </g>
          <g class="av-arm-l">
            <path d="M37,76 C24,78 19,92 23,104 C25,109 32,109 35,103 L39,88 Z" fill="url(#${uid}_limb)" stroke="${t.outline}" stroke-width="2.4" stroke-linejoin="round"/>
            <circle cx="27" cy="103" r="6.2" fill="${t.hand}" stroke="${t.outline}" stroke-width="2.2"/>
            ${leftHandProp}
          </g>
          <g class="av-arm-r">
            <path d="M83,76 C96,78 101,92 97,104 C95,109 88,109 85,103 L81,88 Z" fill="url(#${uid}_limb)" stroke="${t.outline}" stroke-width="2.4" stroke-linejoin="round"/>
            <circle cx="93" cy="103" r="6.2" fill="${t.hand}" stroke="${t.outline}" stroke-width="2.2"/>
            ${rightHandProp}
          </g>
          <g class="av-head">
            ${headBehind}
            ${headShape}
            ${faceMid}
            <ellipse class="av-blush" cx="37" cy="54" rx="5.2" ry="3.1" fill="${t.cheek}" opacity="0.55"/>
            <ellipse class="av-blush" cx="83" cy="54" rx="5.2" ry="3.1" fill="${t.cheek}" opacity="0.55"/>
            <g class="av-brows">
              <path class="av-brow-l" d="M41,36 Q47,33.5 53,36" fill="none" stroke="${browColor}" stroke-width="2.6" stroke-linecap="round"/>
              <path class="av-brow-r" d="M67,36 Q73,33.5 79,36" fill="none" stroke="${browColor}" stroke-width="2.6" stroke-linecap="round"/>
            </g>
            <g class="av-eyes">
              ${eyesMarkup}
            </g>
            <path class="av-mouth-normal" d="M52,58 Q60,64.5 68,58" fill="none" stroke="${mouthColor}" stroke-width="2.8" stroke-linecap="round"/>
            <g class="av-mouth-happy" opacity="0">
              <path d="M49,56.5 Q60,70 71,56.5 Z" fill="#ef4444" stroke="${t.outline}" stroke-width="2.2" stroke-linejoin="round"/>
              <path d="M54,63.5 Q60,68 66,63.5 Q60,60.5 54,63.5 Z" fill="#fda4af"/>
            </g>
            <path class="av-mouth-think" d="M53,60 Q60,57 67,60" fill="none" stroke="${mouthColor}" stroke-width="2.8" stroke-linecap="round" opacity="0"/>
            <path class="av-mouth-angry" d="M51,63 Q60,55.5 69,63" fill="none" stroke="${mouthColor}" stroke-width="3" stroke-linecap="round" opacity="0"/>
            ${headFront}
          </g>
        </g>
      </svg>`;
  }

  // Spring-Damped 60 FPS Global Eye-Tracking + Subtle Head Tilt
  let _eyeLoopActive = false;
  let _mouseX = window.innerWidth * 0.5;
  let _mouseY = window.innerHeight * 0.35;
  const _eyeState = new WeakMap();

  function tickAvatarEyes() {
    const svgs = document.querySelectorAll("svg.av-svg");
    if (!svgs.length) {
      _eyeLoopActive = false;
      return;
    }
    let stillMoving = false;
    svgs.forEach((svg) => {
      const r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.34;
      const dx = _mouseX - cx;
      const dy = _mouseY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(1, Math.hypot(dx, dy) / 260);
      const tx = Math.cos(angle) * 3.1 * dist;
      const ty = Math.sin(angle) * 2.5 * dist;

      let st = _eyeState.get(svg);
      if (!st) {
        st = { x: 0, y: 0 };
        _eyeState.set(svg, st);
      }
      st.x += (tx - st.x) * 0.22;
      st.y += (ty - st.y) * 0.22;
      if (Math.abs(tx - st.x) > 0.04 || Math.abs(ty - st.y) > 0.04) {
        stillMoving = true;
      }

      const pl = svg.querySelector(".av-pupil-l");
      const pr = svg.querySelector(".av-pupil-r");
      const tStr = `translate(${st.x.toFixed(2)},${st.y.toFixed(2)})`;
      if (pl) pl.setAttribute("transform", tStr);
      if (pr) pr.setAttribute("transform", tStr);
    });

    if (stillMoving) {
      requestAnimationFrame(tickAvatarEyes);
    } else {
      _eyeLoopActive = false;
    }
  }

  document.addEventListener("pointermove", (e) => {
    if (prefersReducedMotion()) return;
    _mouseX = e.clientX;
    _mouseY = e.clientY;
    if (!_eyeLoopActive) {
      _eyeLoopActive = true;
      requestAnimationFrame(tickAvatarEyes);
    }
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
      playSelect();
      setTimeout(playSparkle, 90);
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
     FLOATING STUDY TOOLS WIDGET v3.2 (🧰 Araçlar: Not Defteri + ✏️ Çizim + Desmos)
     - Single unified "🧰 Araçlar" button + sound button
     - Desmos tabs ONLY in MAT / FIZ / KIM
     - Hidden on 4B Gerçek Sınav Modu; dynamically unlocked in 4B Rehberli Mod
     ========================================================================== */
  const DESMOS_SUBJECTS = new Set(["MAT", "FIZ", "KIM"]);
  const MISTAKE_KEY = "jjj_mistake_bank_v1";
  const FONT_SCALE_KEY = "jjj_font_scale_v1";

  let _currentSubject = "";
  let _drawerEl = null;
  let _btnToolsEl = null;
  let _activeTab = "notes";
  let _openTabFn = null;

  function detectSubjectId() {
    if (_currentSubject) return _currentSubject.toUpperCase();
    const ds = document.documentElement.dataset.subjectId;
    if (ds) return String(ds).toUpperCase();
    const qs = new URLSearchParams(location.search);
    const candidates = [
      qs.get("subject"), qs.get("subjectId"), qs.get("exam"), qs.get("unit"), qs.get("id")
    ].filter(Boolean).join(" ").toUpperCase();
    const m = candidates.match(/\b(MAT|FIZ|KIM|BIY|TUR|EDE|TAR|COG|FEN|SOS|ING|DIN|FEL)\b/) ||
              candidates.match(/-(MAT|FIZ|KIM|BIY|TUR|EDE|TAR|COG|FEN|SOS|ING|DIN|FEL)-/);
    return m ? m[1] : "";
  }

  function isDesmosAllowed() {
    return DESMOS_SUBJECTS.has(detectSubjectId());
  }

  function shouldShowStudyToolkit() {
    if (document.documentElement.dataset.examLocked === "1") return false;
    const p = (location.pathname || "").toLowerCase();
    if (p.endsWith("lesson.html") || p.endsWith("practice.html") || p.endsWith("quiz.html") || p.endsWith("senaryo.html")) return true;
    return false;
  }

  function getPageStorageSuffix() {
    const page = location.pathname.split("/").pop() || "page";
    const qs = new URLSearchParams(location.search);
    qs.delete("slide"); // Keep notes & drawing shared per lesson/exam
    return page + "_" + (qs.toString() || "default");
  }

  function syncToolkitVisibility() {
    const allowed = shouldShowStudyToolkit();
    if (_btnToolsEl) _btnToolsEl.style.display = allowed ? "inline-flex" : "none";
    if (!allowed && _drawerEl) {
      _drawerEl.classList.remove("open");
      if (_btnToolsEl) _btnToolsEl.classList.remove("active");
    }
    if (_drawerEl) {
      const showDesmos = isDesmosAllowed();
      _drawerEl.querySelectorAll('[data-dtab="sci"], [data-dtab="graph"]').forEach((t) => {
        t.style.display = showDesmos ? "inline-flex" : "none";
      });
      if (!showDesmos && (_activeTab === "sci" || _activeTab === "graph") && _openTabFn) {
        _openTabFn("notes");
      }
    }
  }

  function mountDrawingCanvas(body, drawKey) {
    body.innerHTML = `
      <div class="jjj-draw-toolbar" id="jjjDrawToolbar">
        <div class="jjj-draw-group">
          <button type="button" class="jjj-dt-btn active" data-tool="pen" title="Kalem">✏️ Kalem</button>
          <button type="button" class="jjj-dt-btn" data-tool="eraser" title="Silgi">🧽 Silgi</button>
        </div>
        <div class="jjj-draw-group jjj-draw-colors">
          <button type="button" class="jjj-color-dot active" data-color="#0f172a" style="background:#0f172a" aria-label="Siyah"></button>
          <button type="button" class="jjj-color-dot" data-color="#2563eb" style="background:#2563eb" aria-label="Mavi"></button>
          <button type="button" class="jjj-color-dot" data-color="#dc2626" style="background:#dc2626" aria-label="Kırmızı"></button>
          <button type="button" class="jjj-color-dot" data-color="#16a34a" style="background:#16a34a" aria-label="Yeşil"></button>
          <button type="button" class="jjj-color-dot" data-color="#ea580c" style="background:#ea580c" aria-label="Turuncu"></button>
        </div>
        <div class="jjj-draw-group">
          <button type="button" class="jjj-dt-btn" data-size="2">İnce</button>
          <button type="button" class="jjj-dt-btn active" data-size="5">Orta</button>
          <button type="button" class="jjj-dt-btn" data-size="10">Kalın</button>
        </div>
        <div class="jjj-draw-group">
          <button type="button" class="jjj-dt-btn" id="jjjDrawUndo" title="Geri Al">↩️</button>
          <button type="button" class="jjj-dt-btn" id="jjjDrawGrid" title="Kareli Arka Plan">⊞ Kareli</button>
          <button type="button" class="jjj-dt-btn" id="jjjDrawClear" title="Temizle">🗑️</button>
        </div>
      </div>
      <div class="jjj-draw-stage" id="jjjDrawStage">
        <canvas id="jjjDrawCanvas"></canvas>
      </div>
      <div class="jjj-notes-bar">
        <span id="jjjDrawStatus">💾 Çizim otomatik kaydedilir</span>
      </div>
    `;

    const stage = body.querySelector("#jjjDrawStage");
    const canvas = body.querySelector("#jjjDrawCanvas");
    const statusEl = body.querySelector("#jjjDrawStatus");
    const ctx = canvas.getContext("2d");

    let tool = "pen";
    let color = "#0f172a";
    let size = 5;
    let drawing = false;
    let lastPt = null;
    const history = [];

    const saveSnapshot = () => {
      try {
        const url = canvas.toDataURL("image/png");
        history.push(url);
        if (history.length > 20) history.shift();
        localStorage.setItem(drawKey, url);
        if (statusEl) statusEl.textContent = "✅ Çizim kaydedildi";
      } catch (_) {}
    };

    const resizeCanvas = () => {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(260, Math.floor(rect.width));
      const h = Math.max(220, Math.floor(rect.height));
      const prevData = canvas.width > 0 ? canvas.toDataURL("image/png") : null;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const src = prevData || (() => { try { return localStorage.getItem(drawKey); } catch (_) { return null; } })();
      if (src) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, w, h);
        img.src = src;
      }
    };

    requestAnimationFrame(() => {
      resizeCanvas();
      try {
        const saved = localStorage.getItem(drawKey);
        if (saved) history.push(saved);
      } catch (_) {}
    });

    const getPt = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      canvas.setPointerCapture(e.pointerId);
      drawing = true;
      lastPt = getPt(e);
      ctx.save();
      ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(lastPt.x, lastPt.y, (tool === "eraser" ? size * 2.4 : size) / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!drawing || !lastPt) return;
      e.preventDefault();
      const pt = getPt(e);
      ctx.save();
      ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
      ctx.strokeStyle = color;
      ctx.lineWidth = tool === "eraser" ? size * 2.4 : size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      ctx.restore();
      lastPt = pt;
    });

    const endStroke = () => {
      if (!drawing) return;
      drawing = false;
      lastPt = null;
      saveSnapshot();
    };
    canvas.addEventListener("pointerup", endStroke);
    canvas.addEventListener("pointercancel", endStroke);

    // Toolbar controls
    body.querySelectorAll("[data-tool]").forEach((b) => {
      b.addEventListener("click", () => {
        tool = b.dataset.tool;
        body.querySelectorAll("[data-tool]").forEach((x) => x.classList.toggle("active", x === b));
      });
    });
    body.querySelectorAll("[data-color]").forEach((b) => {
      b.addEventListener("click", () => {
        color = b.dataset.color;
        tool = "pen";
        body.querySelectorAll("[data-tool]").forEach((x) => x.classList.toggle("active", x.dataset.tool === "pen"));
        body.querySelectorAll("[data-color]").forEach((x) => x.classList.toggle("active", x === b));
      });
    });
    body.querySelectorAll("[data-size]").forEach((b) => {
      b.addEventListener("click", () => {
        size = Number(b.dataset.size) || 5;
        body.querySelectorAll("[data-size]").forEach((x) => x.classList.toggle("active", x === b));
      });
    });

    const gridBtn = body.querySelector("#jjjDrawGrid");
    const gridKey = "jjj_draw_grid_pref";
    const applyGrid = (on) => {
      stage.classList.toggle("has-grid", on);
      gridBtn.classList.toggle("active", on);
    };
    try { applyGrid(localStorage.getItem(gridKey) === "1" || isDesmosAllowed()); } catch (_) {}
    gridBtn.addEventListener("click", () => {
      const next = !stage.classList.contains("has-grid");
      applyGrid(next);
      try { localStorage.setItem(gridKey, next ? "1" : "0"); } catch (_) {}
    });

    body.querySelector("#jjjDrawUndo").addEventListener("click", () => {
      const rect = stage.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      if (history.length > 1) {
        history.pop();
        const prev = history[history.length - 1];
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
        img.src = prev;
        try { localStorage.setItem(drawKey, prev); } catch (_) {}
        if (statusEl) statusEl.textContent = "↩️ Geri alındı";
      } else {
        history.length = 0;
        try { localStorage.removeItem(drawKey); } catch (_) {}
        if (statusEl) statusEl.textContent = "🗑️ Temizlendi";
      }
    });

    body.querySelector("#jjjDrawClear").addEventListener("click", () => {
      const rect = stage.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      history.length = 0;
      try { localStorage.removeItem(drawKey); } catch (_) {}
      if (statusEl) statusEl.textContent = "🗑️ Temizlendi";
    });
  }

  function mountDockAndToolkit() {
    if (document.getElementById("jjjToolkitDock")) return;
    const dock = document.createElement("div");
    dock.id = "jjjToolkitDock";

    const suffix = getPageStorageSuffix();
    const notesKey = "jjj_notes_" + suffix;
    const drawKey = "jjj_draw_" + suffix;

    const btnTools = document.createElement("button");
    btnTools.type = "button";
    btnTools.className = "jjj-dock-btn";
    btnTools.id = "jjjBtnTools";
    btnTools.innerHTML = "🧰 <span>Araçlar</span>";
    _btnToolsEl = btnTools;

    const drawer = document.createElement("aside");
    drawer.id = "jjjToolkitDrawer";
    drawer.innerHTML = `
      <div class="jjj-drawer-head">
        <div class="jjj-drawer-tabs">
          <button type="button" class="jjj-drawer-tab" data-dtab="notes">📝 Not Defteri</button>
          <button type="button" class="jjj-drawer-tab" data-dtab="draw">✏️ Çizim</button>
          <button type="button" class="jjj-drawer-tab" data-dtab="sci">🧮 Bilimsel</button>
          <button type="button" class="jjj-drawer-tab" data-dtab="graph">📈 Grafik</button>
        </div>
        <button type="button" id="jjjDrawerClose" aria-label="Kapat" style="background:none;border:0;color:#fff;font-size:1.1rem;cursor:pointer;padding:2px 6px;">✕</button>
      </div>
      <div class="jjj-drawer-body" id="jjjDrawerBody"></div>
    `;
    document.body.appendChild(drawer);
    _drawerEl = drawer;

    const body = drawer.querySelector("#jjjDrawerBody");
    const openTab = (tab) => {
      if (!shouldShowStudyToolkit()) return;
      const showDesmos = isDesmosAllowed();
      if (!showDesmos && (tab === "sci" || tab === "graph")) tab = "notes";
      _activeTab = tab;
      drawer.classList.add("open");
      btnTools.classList.add("active");
      drawer.querySelectorAll("[data-dtab]").forEach((t) => t.classList.toggle("active", t.dataset.dtab === tab));

      if (tab === "notes") {
        let saved = "";
        try { saved = localStorage.getItem(notesKey) || ""; } catch (_) {}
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
          try { localStorage.setItem(notesKey, ta.value); } catch (_) {}
          st.textContent = "✅ Kaydedildi";
        });
        body.querySelector("#jjjNotesClear").addEventListener("click", () => {
          ta.value = "";
          try { localStorage.removeItem(notesKey); } catch (_) {}
          st.textContent = "🗑️ Temizlendi";
        });
      } else if (tab === "draw") {
        mountDrawingCanvas(body, drawKey);
      } else {
        const url = tab === "graph"
          ? "https://www.desmos.com/calculator?embed&lang=tr"
          : "https://www.desmos.com/scientific?lang=tr";
        body.innerHTML = `<iframe id="jjjDesmosFrame" src="${url}" title="Desmos Hesap Makinesi" allow="fullscreen"></iframe>`;
      }
    };
    _openTabFn = openTab;

    btnTools.addEventListener("click", () => {
      if (drawer.classList.contains("open")) {
        drawer.classList.remove("open");
        btnTools.classList.remove("active");
      } else {
        openTab(_activeTab || "notes");
      }
    });
    drawer.querySelector("#jjjDrawerClose").addEventListener("click", () => {
      drawer.classList.remove("open");
      btnTools.classList.remove("active");
    });
    drawer.querySelectorAll("[data-dtab]").forEach((t) => t.addEventListener("click", () => openTab(t.dataset.dtab)));

    dock.appendChild(btnTools);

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

    syncToolkitVisibility();
  }

  /* ==========================================================================
     SMART MISTAKE BANK (🔁 Hata Defterim), FONT SCALE, PRELOAD & RESULT CARD PNG
     ========================================================================== */
  const mistakesApi = {
    list() {
      try { return JSON.parse(localStorage.getItem(MISTAKE_KEY) || "[]") || []; } catch (_) { return []; }
    },
    add(entry) {
      if (!entry || !entry.question) return;
      const arr = mistakesApi.list();
      const id = String(entry.id || entry.question.slice(0, 60));
      const idx = arr.findIndex((x) => x.id === id);
      const rec = {
        id,
        title: entry.title || "Ders",
        question: entry.question,
        answer: entry.answer || "",
        hint: entry.hint || "",
        url: entry.url || location.href,
        at: new Date().toISOString()
      };
      if (idx >= 0) arr[idx] = rec;
      else arr.unshift(rec);
      try { localStorage.setItem(MISTAKE_KEY, JSON.stringify(arr.slice(0, 60))); } catch (_) {}
    },
    remove(id) {
      const arr = mistakesApi.list().filter((x) => x.id !== id);
      try { localStorage.setItem(MISTAKE_KEY, JSON.stringify(arr)); } catch (_) {}
    },
    clear() {
      try { localStorage.removeItem(MISTAKE_KEY); } catch (_) {}
    },
    count() {
      return mistakesApi.list().length;
    }
  };

  function applyFontScale(scale) {
    const clamped = Math.max(90, Math.min(120, Number(scale) || 100));
    document.documentElement.style.fontSize = clamped + "%";
    try { localStorage.setItem(FONT_SCALE_KEY, String(clamped)); } catch (_) {}
    return clamped;
  }
  function getFontScale() {
    try { return Number(localStorage.getItem(FONT_SCALE_KEY) || "100") || 100; } catch (_) { return 100; }
  }
  function stepFontScale(delta) {
    return applyFontScale(getFontScale() + delta);
  }

  const _preloaded = new Set();
  function preloadImage(url) {
    if (!url || _preloaded.has(url)) return;
    _preloaded.add(url);
    const img = new Image();
    img.decoding = "async";
    img.src = url;
  }

  function exportResultCard(opts) {
    const o = opts || {};
    const c = document.createElement("canvas");
    c.width = 960;
    c.height = 540;
    const ctx = c.getContext("2d");

    // Gradient background
    const bg = ctx.createLinearGradient(0, 0, 960, 540);
    bg.addColorStop(0, "#0f172a");
    bg.addColorStop(0.55, "#1e3a8a");
    bg.addColorStop(1, "#0284c7");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 960, 540);

    // Decorative circles
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.beginPath(); ctx.arc(860, 90, 140, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(110, 480, 120, 0, Math.PI * 2); ctx.fill();

    // Inner glass card
    ctx.fillStyle = "rgba(255,255,255,0.11)";
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(36, 36, 888, 468, 28);
    ctx.fill();
    ctx.stroke();

    // Header
    ctx.fillStyle = "#fde047";
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.fillText("🚀 JJJ ETKİLEŞİMLİ ÖĞRENME PLATFORMU • TYMM 2026", 70, 92);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 34px system-ui, sans-serif";
    const title = String(o.title || "Başarı Sonuç Kartı").slice(0, 48);
    ctx.fillText(title, 70, 144);

    ctx.fillStyle = "#bae6fd";
    ctx.font = "700 22px system-ui, sans-serif";
    const student = String(o.studentName || "Kâşif Öğrenci");
    const dateStr = new Date().toLocaleDateString("tr-TR");
    ctx.fillText(`👤 ${student}   •   📅 ${dateStr}`, 70, 186);

    // Score circle
    const score = Number(o.score || 0);
    const max = Math.max(1, Number(o.maxScore || 100));
    const pct = Math.round((score / max) * 100);
    const cx = 775, cy = 285, rad = 102;
    ctx.lineWidth = 18;
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = pct >= 80 ? "#4ade80" : pct >= 55 ? "#fbbf24" : "#f87171";
    ctx.beginPath();
    ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * Math.min(1, pct / 100)));
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "900 44px system-ui, sans-serif";
    ctx.fillText(`${score}/${max}`, cx, cy + 8);
    ctx.font = "800 22px system-ui, sans-serif";
    ctx.fillStyle = "#e0f2fe";
    ctx.fillText(`%${pct}`, cx, cy + 44);
    ctx.textAlign = "left";

    // Summary rows (up to 6 items)
    const rows = Array.isArray(o.breakdown) ? o.breakdown.slice(0, 6) : [];
    ctx.font = "700 20px system-ui, sans-serif";
    let ry = 248;
    rows.forEach((r) => {
      ctx.fillStyle = "rgba(15,23,42,0.45)";
      ctx.beginPath(); ctx.roundRect(70, ry - 26, 540, 36, 10); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(String(r).slice(0, 48), 86, ry);
      ry += 44;
    });

    // Footer
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.font = "600 16px system-ui, sans-serif";
    ctx.fillText("🛡️ KVKK Uyumlu Öğrenci Başarı Özeti • © 2026 Assem Alatrassh", 70, 482);

    const a = document.createElement("a");
    a.download = "jjj-sonuc-karti.png";
    a.href = c.toDataURL("image/png");
    a.click();
    if (playWin) playWin();
  }

  const INTERACTIVE_SEL = ".btn, .jjj-fx-btn, .opt-btn, .ch-btn, .tile, .bucket-btn, .bingo-cell, .option-btn, .action-btn, .sn-tile, .sn-slot, .chip, .slide-dot";

  document.addEventListener("DOMContentLoaded", () => {
    applyFontScale(getFontScale());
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
    playSelect,
    playSparkle,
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
    openTool(tab) {
      if (_openTabFn) _openTabFn(tab || "notes");
    },
    setSubject(subj) {
      _currentSubject = String(subj || "").toUpperCase();
      document.documentElement.dataset.subjectId = _currentSubject;
      syncToolkitVisibility();
    },
    setExamLocked(locked) {
      document.documentElement.dataset.examLocked = locked ? "1" : "0";
      syncToolkitVisibility();
    },
    openZoom: openLightbox,
    mistakes: mistakesApi,
    preloadImage,
    exportResultCard,
    stepFontScale,
    getFontScale,
    isMuted,
    setMuted
  };
})(window);
