/**
 * JJJ Platform v7.0 — Pro Visual & Musical FX Runtime (Zero Dependencies, ~5 KB)
 * Provides: Ripple waves, Particle sparks, Liquid pop, Subtle 3D tilt,
 * and an Audio-Reactive Pentatonic Musical Synthesizer with Mute Toggle.
 */
(function (global) {
  "use strict";
  const MUSIC_KEY = "jjj_music_fx_v1";
  let ac = null, bgTimer = null, musicOn = false;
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

  function playNote(freq, dur, type = "sine", vol = 0.045, delay = 0) {
    const ctx = ensureAC();
    if (!ctx) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      const t0 = ctx.currentTime + delay;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(t0); o.stop(t0 + dur + 0.03);
      pulseVisualizer();
    } catch (_) {}
  }

  // Pleasant Pentatonic Ambient Loop (soft & educational, never distracting)
  const SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
  let noteStep = 0;
  function startAmbientLoop() {
    stopAmbientLoop();
    if (isDataSaver()) return;
    bgTimer = setInterval(() => {
      if (!musicOn || isDataSaver() || document.hidden) return;
      const f = SCALE[(noteStep * 3 + (noteStep % 2)) % SCALE.length];
      playNote(f, 0.55, "triangle", 0.022, 0);
      if (noteStep % 4 === 0) playNote(f * 0.5, 0.8, "sine", 0.018, 0.05);
      noteStep++;
    }, 850);
  }
  function stopAmbientLoop() {
    if (bgTimer) { clearInterval(bgTimer); bgTimer = null; }
  }

  function pulseVisualizer() {
    const bars = document.querySelectorAll(".jjj-eq i");
    bars.forEach(b => {
      b.style.height = (5 + Math.floor(Math.random() * 10)) + "px";
    });
  }

  // Particle Spark / Confetti Burst Canvas
  function ensureCanvas() {
    if (fxCanvas || isDataSaver()) return fxCanvas;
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
        vy: Math.sin(ang) * spd - 1.5,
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

  // Click Ripple + Liquid Pop on interactive controls
  function attachRipples() {
    document.addEventListener("pointerdown", (e) => {
      if (isDataSaver()) return;
      const btn = e.target.closest("button, .opt-btn, .ch-btn, .dir-btn, .c-btn, .o-btn, .p-btn, .tile, .bucket-btn, .bingo-cell, .option-btn");
      if (!btn) return;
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
      if (musicOn) playNote(523.25 + (Math.random() * 120), 0.08, "sine", 0.03, 0);
    }, { passive: true });
  }

  // Floating Musical FX Toggle Dock
  function mountMusicDock() {
    if (document.querySelector(".jjj-music-dock")) return;
    musicOn = localStorage.getItem(MUSIC_KEY) === "1";
    const dock = document.createElement("button");
    dock.type = "button";
    dock.className = "jjj-music-dock" + (musicOn ? " playing" : "");
    dock.setAttribute("aria-label", "Müzik ve Görsel Efektler");
    dock.innerHTML = `<span class="jjj-eq"><i></i><i></i><i></i><i></i></span><span class="jjj-m-lbl">${musicOn ? "🎵 Müzik: AÇIK" : "🔇 Müzik: Kapalı"}</span>`;
    dock.onclick = () => {
      musicOn = !musicOn;
      localStorage.setItem(MUSIC_KEY, musicOn ? "1" : "0");
      dock.classList.toggle("playing", musicOn);
      dock.querySelector(".jjj-m-lbl").textContent = musicOn ? "🎵 Müzik: AÇIK" : "🔇 Müzik: Kapalı";
      if (musicOn) {
        ensureAC();
        playNote(523.25, 0.14, "triangle", 0.06, 0);
        playNote(659.25, 0.18, "triangle", 0.06, 0.08);
        startAmbientLoop();
      } else {
        stopAmbientLoop();
      }
    };
    document.body.appendChild(dock);
    if (musicOn) startAmbientLoop();
  }

  document.addEventListener("DOMContentLoaded", () => {
    attachRipples();
    mountMusicDock();
  });

  global.JJJFX = {
    burst,
    playNote,
    celebrate() {
      const cx = window.innerWidth / 2, cy = window.innerHeight * 0.4;
      burst(cx, cy, ["#34d399", "#38bdf8", "#fbbf24", "#f472b6"], 36);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playNote(f, 0.24, "triangle", 0.07, i * 0.07));
    },
    sparkAt(x, y, color) {
      burst(x, y, color ? [color, "#ffffff", "#fbbf24"] : null, 18);
    }
  };
})(window);
