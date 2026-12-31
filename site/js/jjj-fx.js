/**
 * JJJ Platform v2.2 — Universal Motion, Lightbox & Web Audio SFX Runtime
 * - ZERO background music loop (silent during reading)
 * - Supports fxProfile: "kids" (Grades 1-4) and "pro" (Grades 5-12)
 * - Desktop hover micro-SFX (throttled & gentle) + Mobile pointerdown ripple/tap SFX
 * - Persistent mute button (localStorage: jjj_sfx_muted)
 * - Image Lightbox on click/tap for NotebookLM Comics slides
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
    if (isKids()) {
      playTone(680, 0.06, 0.018, "sine", 0);
    } else {
      playTone(540, 0.045, 0.014, "sine", 0);
    }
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
      g.gain.setValueAtTime(0.042, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t0);
      o.stop(t0 + 0.065);
    } catch (_) {}
  }

  function playCorrect() {
    const notes = isKids() ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    notes.forEach((f, i) => playTone(f, 0.22, 0.065, "triangle", i * 0.075));
  }

  function playSoftError() {
    playTone(230, 0.16, 0.05, "sine", 0);
    playTone(185, 0.22, 0.045, "sine", 0.09);
  }

  function playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => playTone(f, 0.28, 0.07, "triangle", i * 0.08));
    burstSparkles(window.innerWidth * 0.5, window.innerHeight * 0.35, 36);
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
    if (particles.length) {
      rafId = requestAnimationFrame(animateParticles);
    } else {
      rafId = null;
    }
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

  function mountMuteButton() {
    if (document.getElementById("jjjSfxToggle")) return;
    const btn = document.createElement("button");
    btn.id = "jjjSfxToggle";
    btn.type = "button";
    const muted = isMuted();
    btn.textContent = muted ? "🔇" : "🔊";
    btn.title = muted ? "Sesi Aç" : "Sesi Kapat";
    btn.setAttribute("aria-label", btn.title);
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const next = !isMuted();
      setMuted(next);
      if (!next) playTap();
    });
    document.body.appendChild(btn);
  }

  const INTERACTIVE_SEL = ".btn, .jjj-fx-btn, .opt-btn, .ch-btn, .tile, .bucket-btn, .bingo-cell, .option-btn, .action-btn, .sn-tile, .sn-slot, .chip, .slide-dot";

  document.addEventListener("DOMContentLoaded", () => {
    mountMuteButton();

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
    playCorrect,
    playWrong: playSoftError,
    playSoftError,
    playWin,
    burstSparkles,
    setProfile(profile) {
      document.documentElement.dataset.fxProfile = profile === "kids" ? "kids" : "pro";
    },
    isMuted,
    setMuted
  };
})(window);
