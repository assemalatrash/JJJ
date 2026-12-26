/**
 * JJJ Platform v7.1 — Pro Visual & Studio Web Audio SFX Runtime
 * - ZERO background music loop (silent during reading & study)
 * - ZERO floating dock blocking mobile controls
 * - Rich harmonic bell/marimba Web Audio SFX ONLY on:
 *     * Button taps (subtle tactile pop)
 *     * Check Answer -> Correct (warm ascending harmonic chime) / Wrong (soft muted drop)
 *     * Game Win (layered celebratory fanfare + sparkle burst)
 * - Offline-first, zero external downloads, Data-Saver aware
 */
(function (global) {
  "use strict";
  let ac = null;
  let particles = [], rafId = null, fxCanvas = null, fxCtx = null;

  function isDataSaver() {
    return document.documentElement.dataset.datasaver === "1";
  }

  function ensureAC() {
    if (isDataSaver()) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) ac = new AC();
      if (ac.state === "suspended") ac.resume().catch(() => {});
      return ac;
    } catch (_) { return null; }
  }

  // Warm bell/marimba note with fundamental + soft harmonic overtone + smooth envelope
  function playBell(freq, dur = 0.28, vol = 0.08, delay = 0) {
    const ctx = ensureAC();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delay;
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();
      o1.type = "triangle";
      o2.type = "sine";
      o1.frequency.setValueAtTime(freq, t0);
      o2.frequency.setValueAtTime(freq * 2, t0); // octave shimmer

      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.28, t0);

      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      o1.connect(g);
      o2.connect(g2); g2.connect(g);
      g.connect(ctx.destination);

      o1.start(t0); o2.start(t0);
      o1.stop(t0 + dur + 0.03); o2.stop(t0 + dur + 0.03);
    } catch (_) {}
  }

  // Crisp tactile click for buttons
  function playTap() {
    const ctx = ensureAC();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(520, t0);
      o.frequency.exponentialRampToValueAtTime(280, t0 + 0.045);
      g.gain.setValueAtTime(0.045, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + 0.06);
    } catch (_) {}
  }

  // Gentle low muted tone for wrong answer
  function playSoftError() {
    const ctx = ensureAC();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(240, t0);
      o.frequency.exponentialRampToValueAtTime(165, t0 + 0.18);
      g.gain.setValueAtTime(0.065, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + 0.24);
    } catch (_) {}
  }

  // Particle Spark / Confetti Burst Canvas
  function ensureCanvas() {
    if (fxCanvas || isDataSaver()) return fxCanvas;
    fxCanvas = document.createElement("canvas");
    fxCanvas.id = "jjjFxCanvas";
    fxCanvas.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;background:transparent;border:none;border-radius:0;box-shadow:none;pointer-events:none;z-index:9985;";
    document.body.appendChild(fxCanvas);
    fxCtx = fxCanvas.getContext("2d");
    const resize = () => {
      fxCanvas.width = window.innerWidth;
      fxCanvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    return fxCanvas;
  }

  function burst(x, y, colorPalette, count = 24) {
    if (isDataSaver()) return;
    ensureCanvas();
    if (!fxCtx) return;
    const colors = colorPalette || ["#38bdf8", "#34d399", "#fbbf24", "#a78bfa", "#f472b6"];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 2.4 + Math.random() * 5.2;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.6,
        r: 2.5 + Math.random() * 4,
        alpha: 1,
        color: colors[i % colors.length]
      });
    }
    if (!rafId) animateParticles();
  }

  function animateParticles() {
    if (!fxCtx || !fxCanvas) { rafId = null; return; }
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    particles = particles.filter(p => p.alpha > 0.03);
    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.alpha *= 0.94;
      fxCtx.save();
      fxCtx.globalAlpha = p.alpha;
      fxCtx.fillStyle = p.color;
      fxCtx.shadowBlur = 10;
      fxCtx.shadowColor = p.color;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.restore();
    });
    if (particles.length > 0) rafId = requestAnimationFrame(animateParticles);
    else rafId = null;
  }

  // Click Ripple + Liquid Pop + Subtle Tactile Tap
  function attachRipples() {
    document.addEventListener("pointerdown", (e) => {
      const btn = e.target.closest("button, .opt-btn, .ch-btn, .dir-btn, .c-btn, .o-btn, .p-btn, .tile, .bucket-btn, .bingo-cell, .option-btn");
      if (!btn) return;
      playTap();
      if (isDataSaver()) return;
      const rect = btn.getBoundingClientRect();
      const rip = document.createElement("span");
      rip.className = "jjj-ripple";
      const size = Math.max(rect.width, rect.height) * 0.45;
      rip.style.width = rip.style.height = size + "px";
      rip.style.left = (e.clientX - rect.left - size / 2) + "px";
      rip.style.top = (e.clientY - rect.top - size / 2) + "px";
      btn.appendChild(rip);
      setTimeout(() => rip.remove(), 620);
      btn.classList.remove("jjj-liquid-pop");
      void btn.offsetWidth;
      btn.classList.add("jjj-liquid-pop");
    }, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    attachRipples();
  });

  global.JJJFX = {
    burst,
    playNote: (f, d, _t, v, dl) => playBell(f, d || 0.24, v || 0.06, dl || 0),
    tap: playTap,
    correct() {
      // Crisp, joyful ascending triad chime (ONLY on verified correct answer)
      playBell(523.25, 0.26, 0.075, 0.00);
      playBell(659.25, 0.30, 0.075, 0.07);
      playBell(783.99, 0.42, 0.085, 0.14);
      burst(window.innerWidth / 2, window.innerHeight * 0.42, ["#34d399", "#38bdf8", "#fbbf24"], 20);
    },
    error() {
      playSoftError();
    },
    celebrate() {
      // Rich celebratory fanfare (ONLY on game win / completion)
      const cx = window.innerWidth / 2, cy = window.innerHeight * 0.38;
      burst(cx, cy, ["#34d399", "#38bdf8", "#fbbf24", "#f472b6", "#a78bfa"], 42);
      playBell(523.25, 0.30, 0.08, 0.00);
      playBell(659.25, 0.32, 0.08, 0.09);
      playBell(783.99, 0.34, 0.085, 0.18);
      playBell(1046.5, 0.65, 0.10, 0.27);
      playBell(783.99, 0.55, 0.06, 0.27);
    },
    sparkAt(x, y, color) {
      burst(x, y, color ? [color, "#ffffff", "#fbbf24"] : null, 18);
      playBell(659.25, 0.22, 0.065, 0);
      playBell(880.00, 0.28, 0.065, 0.06);
    }
  };
})(window);
