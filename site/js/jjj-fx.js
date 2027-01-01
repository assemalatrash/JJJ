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
     LIVE REACTIVE JUMPING AVATAR ABOVE SLIDE NUMBERS
     ========================================================================== */
  function getStudentAvatarEmoji() {
    try {
      if (global.AssemEngine && typeof global.AssemEngine.getProfile === "function") {
        const p = global.AssemEngine.getProfile();
        if (p && p.avatar) {
          const cfg = global.JJJ_CONFIG || global.ASSEM_CONFIG;
          if (cfg && Array.isArray(cfg.AVATARS)) {
            const found = cfg.AVATARS.find(a => a.id === p.avatar || a.emoji === p.avatar);
            if (found && found.emoji) return found.emoji;
          }
          if (p.avatar.length <= 4) return p.avatar;
        }
      }
    } catch (_) {}
    return "🦊";
  }

  const avatarState = {
    el: null,
    bubbleEl: null,
    hostEl: null,
    lastIdx: null,
    idleTimer: null,
    bubbleTimer: null
  };

  function triggerAnim(el, cls, ms) {
    if (!el || prefersReducedMotion()) return;
    el.classList.remove("jjj-av-idle-bob", "jjj-av-idle-wiggle", "jjj-av-hop-step", "jjj-av-hop-chaos", "jjj-av-ecstatic", "jjj-av-angry");
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(() => {
      if (el) {
        el.classList.remove(cls);
        el.classList.add("jjj-av-idle-bob");
      }
    }, ms || 700);
  }

  function showBubble(text, ms) {
    if (!avatarState.bubbleEl) return;
    avatarState.bubbleEl.textContent = text;
    avatarState.bubbleEl.classList.add("show");
    clearTimeout(avatarState.bubbleTimer);
    avatarState.bubbleTimer = setTimeout(() => {
      if (avatarState.bubbleEl) avatarState.bubbleEl.classList.remove("show");
    }, ms || 1900);
  }

  function startAvatarIdle() {
    clearInterval(avatarState.idleTimer);
    if (prefersReducedMotion()) return;
    avatarState.idleTimer = setInterval(() => {
      if (!avatarState.el || !document.body.contains(avatarState.el)) return;
      if (Math.random() < 0.45) {
        triggerAnim(avatarState.el, "jjj-av-idle-wiggle", 1150);
      }
    }, 3600);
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
          av.className = "jjj-live-avatar jjj-av-idle-bob";
          av.innerHTML = `<span class="jjj-av-face">${getStudentAvatarEmoji()}</span><span class="jjj-live-avatar-bubble"></span>`;
          dotsHost.appendChild(av);
        }
        avatarState.el = av;
        avatarState.bubbleEl = av.querySelector(".jjj-live-avatar-bubble");
        startAvatarIdle();
      }
      const btn = dotsHost.querySelector(`[data-jump="${slideIdx}"], [data-prep-jump="${slideIdx}"]`) || dotsHost.querySelectorAll("button")[slideIdx];
      if (!btn) return;
      const leftPx = btn.offsetLeft + (btn.offsetWidth / 2) - 19;
      avatarState.el.style.left = `${Math.max(0, leftPx)}px`;

      if (avatarState.lastIdx !== null && avatarState.lastIdx !== slideIdx) {
        const delta = Math.abs(slideIdx - avatarState.lastIdx);
        if (delta >= 2) {
          triggerAnim(avatarState.el, "jjj-av-hop-chaos", 740);
          playHop(true);
          showBubble("🚀 Süper Zıplama!", 1200);
        } else {
          triggerAnim(avatarState.el, "jjj-av-hop-step", 460);
          playHop(false);
        }
      }
      avatarState.lastIdx = slideIdx;
    },

    react(level, customMsg) {
      const av = avatarState.el;
      const rect = av ? av.getBoundingClientRect() : { left: window.innerWidth * 0.5, top: 120 };
      if (level === "ecstatic" || level === "win") {
        triggerAnim(av, "jjj-av-ecstatic", 880);
        showBubble(customMsg || "🤩 Harikasın! Tam Puan!", 2200);
        playWin();
        burstSparkles(rect.left + 19, rect.top + 10, 26);
      } else if (level === "happy" || level === "correct") {
        triggerAnim(av, "jjj-av-ecstatic", 760);
        showBubble(customMsg || "😄 Süper Doğru!", 1800);
        playCorrect();
        burstSparkles(rect.left + 19, rect.top + 10, 14);
      } else if (level === "partial") {
        triggerAnim(av, "jjj-av-hop-step", 480);
        showBubble(customMsg || "🙂 Çok Yaklaştın!", 1800);
        playPartial();
      } else if (level === "angry" || level === "wrong") {
        triggerAnim(av, "jjj-av-angry", 560);
        showBubble(customMsg || "😤 Tekrar Dene!", 1800);
        playSoftError();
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
