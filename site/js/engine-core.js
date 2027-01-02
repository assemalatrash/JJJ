/**
 * JJJ — Etkileşimli Öğrenme Platformu
 * Ortak Çekirdek Motoru (engine-core.js)
 * - Web Audio API Ses Efektleri (SFX)
 * - Öğrenci Profili, Avatar, XP, Altın ve Ödül Mağazası (localStorage + Google Sheets)
 * - Unicode Güvenli Matematik/Fizik Biçimlendirici & Türkçe Sayı Normalleştirici
 * - Google Apps Script (Code.gs) Otomatik Senkronizasyon (CORS-Safe text/plain POST)
 * - WhatsApp Uyumlu PNG Sertifika & HMAC-SHA256 Doğrulama Kodu
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
window.AssemEngine = (function () {
  const STORAGE_KEY = "jjj_platform_profile_v1";

  // 1. Acoustic Musical Web Audio Engine (3 Pleasant Profiles: Piano/Harp, Zen Kalimba, Switch Chime + Mute)
  let audioCtx = null;
  let masterBus = null;
  let echoBus = null;
  const SFX_PACK_KEY = "jjj_sfx_pack";
  const SFX_PACKS = [
    { id: "piano", label: "🎹 Akustik", title: "Yumuşak Piyano ve Arp Sesi" },
    { id: "zen",   label: "💧 Zen",     title: "Sakin Su Damlası ve Kalimba Sesi" },
    { id: "arcade",label: "🎮 Kristal", title: "Temiz Kristal Oyun Sesi" },
    { id: "mute",  label: "🔇 Sessiz",  title: "Ses Efektleri Kapalı" }
  ];
  let sfxPack = (function () {
    try {
      const saved = localStorage.getItem(SFX_PACK_KEY);
      if (SFX_PACKS.some(p => p.id === saved)) return saved;
    } catch (e) {}
    return "piano";
  })();
  let sfxEnabled = sfxPack !== "mute";
  let comboCount = 0;
  let sessionSolvedSteps = 0;

  // Dynamically load MIT-licensed canvas-confetti (100% open-source MIT license) with offline fallback
  if (typeof window !== "undefined" && !window.confetti) {
    try {
      const cs = document.createElement("script");
      cs.src = "https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js";
      cs.async = true;
      cs.crossOrigin = "anonymous";
      document.head.appendChild(cs);
    } catch (e) {}
  }

  function ensureAudio() {
    if (!sfxEnabled || sfxPack === "mute") return null;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();

        // Transparent soft limiter/compressor — warm, never harsh
        const comp = audioCtx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-18, audioCtx.currentTime);
        comp.knee.setValueAtTime(24, audioCtx.currentTime);
        comp.ratio.setValueAtTime(4, audioCtx.currentTime);
        comp.attack.setValueAtTime(0.005, audioCtx.currentTime);
        comp.release.setValueAtTime(0.22, audioCtx.currentTime);
        comp.connect(audioCtx.destination);
        masterBus = comp;

        // Subtle warm room ambience (low-passed at 1800 Hz so zero metallic ringing)
        const delay = audioCtx.createDelay(0.4);
        delay.delayTime.setValueAtTime(0.11, audioCtx.currentTime);
        const fb = audioCtx.createGain();
        fb.gain.setValueAtTime(0.16, audioCtx.currentTime);
        const lp = audioCtx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime(1800, audioCtx.currentTime);
        const wet = audioCtx.createGain();
        wet.gain.setValueAtTime(0.14, audioCtx.currentTime);
        delay.connect(lp);
        lp.connect(fb);
        fb.connect(delay);
        lp.connect(wet);
        wet.connect(masterBus);
        echoBus = delay;
      }
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }

  // Pure acoustic plucked/struck tone (felt piano / kalimba / celesta physics: fast-decaying harmonic, warm sine body)
  function playAcousticNote({ freq, endFreq = null, dur = 0.28, vol = 0.11, delay = 0, pan = 0, harmonicRatio = 2, harmonicAmt = 0.16, lpFreq = 3200, sendEcho = false }) {
    const ctx = ensureAudio();
    if (!ctx || !masterBus) return;
    const now = ctx.currentTime + delay;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(lpFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, lpFreq * 0.45), now + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.007); // Soft felt hammer attack (zero click!)
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    let outNode = filter;
    if (ctx.createStereoPanner && pan !== 0) {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      filter.connect(panner);
      outNode = panner;
    }
    outNode.connect(masterBus);
    if (sendEcho && echoBus) outNode.connect(echoBus);
    env.connect(filter);

    const osc1 = ctx.createOscillator();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);
    if (endFreq) osc1.frequency.exponentialRampToValueAtTime(endFreq, now + dur * 0.85);
    osc1.connect(env);
    osc1.start(now);
    osc1.stop(now + dur + 0.03);

    // Gentle acoustic overtone that decays 2.8x faster than the fundamental (natural string warmth)
    if (harmonicAmt > 0) {
      const hEnv = ctx.createGain();
      hEnv.gain.setValueAtTime(0.0001, now);
      hEnv.gain.linearRampToValueAtTime(vol * harmonicAmt, now + 0.005);
      hEnv.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.04, dur * 0.36));
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * harmonicRatio, now);
      osc2.connect(hEnv);
      hEnv.connect(filter);
      osc2.start(now);
      osc2.stop(now + dur * 0.4 + 0.02);
    }
  }

  function setSfxPack(packId) {
    if (!SFX_PACKS.some(p => p.id === packId)) packId = "piano";
    sfxPack = packId;
    sfxEnabled = sfxPack !== "mute";
    try { localStorage.setItem(SFX_PACK_KEY, sfxPack); } catch (e) {}
    if (sfxEnabled) sfx.correct();
    return sfxPack;
  }

  function cycleSfxPack() {
    const idx = SFX_PACKS.findIndex(p => p.id === sfxPack);
    const next = SFX_PACKS[(idx + 1) % SFX_PACKS.length];
    return setSfxPack(next.id);
  }

  let lastHoverSfxAt = 0;
  let lastTickSfxAt = 0;
  let ambientGlowBoost = 0;

  const sfx = {
    // Whisper-soft airy hover tick (throttled so it is silky, never noisy)
    hover: () => {
      const nowMs = Date.now();
      if (nowMs - lastHoverSfxAt < 135) return;
      lastHoverSfxAt = nowMs;
      playAcousticNote({ freq: 520, endFreq: 640, dur: 0.022, vol: 0.016, harmonicAmt: 0.04, lpFreq: 1600 });
    },
    // Soft throttled slider tick (~55ms) for interactive lab range controls
    tick: () => {
      const nowMs = Date.now();
      if (nowMs - lastTickSfxAt < 55) return;
      lastTickSfxAt = nowMs;
      playAcousticNote({ freq: 620, endFreq: 480, dur: 0.024, vol: 0.04, harmonicAmt: 0.05, lpFreq: 2100 });
    },
    // Dual-tone magnetic pickup / placement snap (slots, chips, matching, ± toggle)
    snap: () => {
      playAcousticNote({ freq: 392.00, endFreq: 523.25, dur: 0.055, vol: 0.075, harmonicAmt: 0.14, lpFreq: 2600 });
      playAcousticNote({ freq: 783.99, dur: 0.085, vol: 0.065, delay: 0.032, harmonicAmt: 0.18, lpFreq: 3200 });
    },
    // Welcoming chime when switching avatar
    avatar: () => {
      [523.25, 659.25, 1046.50].forEach((f, i) => {
        playAcousticNote({ freq: f, dur: 0.24, vol: 0.085, delay: i * 0.06, pan: (i - 1) * 0.15, harmonicAmt: 0.16, lpFreq: 3400, sendEcho: true });
      });
    },
    // Gentle rising sci-fi turbine sweep when launching a simulation lab
    runLab: () => {
      playAcousticNote({ freq: 180, endFreq: 680, dur: 0.34, vol: 0.075, harmonicRatio: 1.5, harmonicAmt: 0.18, lpFreq: 2800, sendEcho: true });
      playAcousticNote({ freq: 523.25, dur: 0.22, vol: 0.065, delay: 0.24, harmonicAmt: 0.15, lpFreq: 3200 });
    },
    // Soft page/card glide for slide navigation & 3D flashcard flips
    flip: () => {
      playAcousticNote({ freq: 330, endFreq: 523.25, dur: 0.085, vol: 0.048, pan: 0.08, harmonicAmt: 0.1, lpFreq: 2000 });
    },
    // Magical music-box twinkle when opening a Smart Hint (💡 İpucu)
    hint: () => {
      playAcousticNote({ freq: 1046.50, dur: 0.16, vol: 0.065, delay: 0, pan: -0.1, harmonicAmt: 0.16, lpFreq: 3400, sendEcho: true });
      playAcousticNote({ freq: 1318.51, dur: 0.28, vol: 0.075, delay: 0.07, pan: 0.1, harmonicAmt: 0.18, lpFreq: 3600, sendEcho: true });
    },
    // Warm marimba drop when pairing or placing a chip in a bucket
    pop: () => {
      playAcousticNote({ freq: 440, endFreq: 659.25, dur: 0.07, vol: 0.065, harmonicAmt: 0.12, lpFreq: 2400 });
    },
    // Ultra-subtle, warm wooden/velvet micro-tap (never shrill!)
    click: () => {
      if (sfxPack === "zen") {
        playAcousticNote({ freq: 420, endFreq: 560, dur: 0.035, vol: 0.045, harmonicAmt: 0.08, lpFreq: 1800 });
      } else {
        playAcousticNote({ freq: 260, endFreq: 165, dur: 0.026, vol: 0.045, harmonicAmt: 0.06, lpFreq: 1400 });
      }
    },
    // Musical 3-note ascending reward chime (escalates pitch with streak + combo shimmer at >= 3!)
    correct: (explicitStreak) => {
      if (typeof explicitStreak === "number" && explicitStreak > 0) comboCount = Math.min(8, explicitStreak);
      else comboCount = Math.min(8, comboCount + 1);
      ambientGlowBoost = 1.0;
      const semi = Math.pow(2, ((comboCount - 1) * 0.5) / 12);
      const trio = sfxPack === "zen"
        ? [587.33, 739.99, 880.00]
        : (sfxPack === "arcade" ? [659.25, 783.99, 1046.50] : [523.25, 659.25, 783.99]);
      trio.forEach((f, i) => {
        playAcousticNote({
          freq: f * semi,
          dur: i === 2 ? 0.42 : 0.18,
          vol: i === 2 ? 0.125 : 0.095,
          delay: i * 0.06,
          pan: (i - 1) * 0.14,
          harmonicAmt: 0.18,
          lpFreq: sfxPack === "zen" ? 2400 : 3500,
          sendEcho: true
        });
      });
      if (comboCount >= 3) {
        // Extra joyful Combo sparkle octave!
        playAcousticNote({ freq: 1174.66 * semi, dur: 0.34, vol: 0.085, delay: 0.21, pan: 0.18, harmonicAmt: 0.22, lpFreq: 4200, sendEcho: true });
      }
    },
    // Soft, encouraging muted wooden kalimba double-pluck (zero harsh buzz)
    wrong: () => {
      comboCount = 0;
      playAcousticNote({ freq: 293.66, dur: 0.15, vol: 0.085, delay: 0, harmonicAmt: 0.05, lpFreq: 750 });
      playAcousticNote({ freq: 246.94, dur: 0.24, vol: 0.09, delay: 0.11, harmonicAmt: 0.04, lpFreq: 650 });
    },
    tryAgain: () => sfx.wrong(),
    // Pure celesta gold bell (warm & musical)
    coin: () => {
      playAcousticNote({ freq: 987.77, dur: 0.16, vol: 0.09, delay: 0, pan: -0.1, harmonicAmt: 0.18, lpFreq: 3600, sendEcho: true });
      playAcousticNote({ freq: 1318.51, dur: 0.36, vol: 0.11, delay: 0.07, pan: 0.1, harmonicAmt: 0.2, lpFreq: 4000, sendEcho: true });
    },
    xp: () => sfx.coin(),
    // Warm acoustic harp & piano victory glissando (C4 bass + C5-E5-G5-D6-E6 add9 chord)
    fanfare: () => {
      playAcousticNote({ freq: 261.63, dur: 0.85, vol: 0.10, delay: 0, harmonicAmt: 0.15, lpFreq: 1400 });
      const harp = [523.25, 659.25, 783.99, 1174.66, 1318.51];
      harp.forEach((f, i) => {
        playAcousticNote({
          freq: f,
          dur: 0.55 + i * 0.06,
          vol: i === harp.length - 1 ? 0.13 : 0.10,
          delay: 0.04 + i * 0.065,
          pan: (i - 2) * 0.16,
          harmonicAmt: 0.18,
          lpFreq: 3500,
          sendEcho: true
        });
      });
    },
    celebrate: () => { sfx.fanfare(); fireConfetti(75); },
    toggle: () => { cycleSfxPack(); return sfxEnabled; },
    setPack: setSfxPack,
    getPack: () => sfxPack,
    getPackMeta: () => SFX_PACKS.find(p => p.id === sfxPack) || SFX_PACKS[0],
    isEnabled: () => sfxEnabled
  };
  if (typeof window !== "undefined") window.SoundFX = sfx;

  // 2. Physics-Grade Confetti, Star Bursts, Floating +XP/+Coin Badges & Mascot Cheers
  function fireConfetti(count = 75) {
    if (typeof window !== "undefined" && typeof window.confetti === "function") {
      try {
        if (count <= 40) {
          window.confetti({
            particleCount: 38,
            spread: 68,
            startVelocity: 34,
            gravity: 0.95,
            ticks: 160,
            origin: { y: 0.68 },
            shapes: ["circle", "square", "star"],
            colors: ["#2563eb", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#a855f7"]
          });
        } else {
          window.confetti({ particleCount: 65, angle: 60, spread: 62, origin: { x: 0.05, y: 0.65 } });
          window.confetti({ particleCount: 65, angle: 120, spread: 62, origin: { x: 0.95, y: 0.65 } });
        }
        return;
      } catch (e) {}
    }
    // Built-in multi-shape (stars, circles, ribbons) physics fallback when offline
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;";
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#2563eb", "#10b981", "#f59e0b", "#ec4899", "#06b6d4", "#8b5cf6", "#fde047"];
    const shapes = ["star", "ribbon", "circle"];
    const parts = Array.from({ length: count }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.55,
      r: 5 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 13,
      vy: -7 - Math.random() * 9,
      rot: Math.random() * 360,
      vrot: (Math.random() - 0.5) * 14,
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      c: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1
    }));
    let frames = 0;
    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.32; p.vx *= 0.985; p.rot += p.vrot;
        if (frames > 75) p.alpha = Math.max(0, p.alpha - 0.025);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot * Math.PI / 180);
        ctx.fillStyle = p.c;
        if (p.shape === "circle") {
          ctx.beginPath(); ctx.arc(0, 0, p.r * 0.6, 0, Math.PI * 2); ctx.fill();
        } else if (p.shape === "star") {
          ctx.beginPath();
          for (let s = 0; s < 5; s++) {
            ctx.lineTo(Math.cos((18 + s * 72) * Math.PI / 180) * p.r, -Math.sin((18 + s * 72) * Math.PI / 180) * p.r);
            ctx.lineTo(Math.cos((54 + s * 72) * Math.PI / 180) * p.r * 0.45, -Math.sin((54 + s * 72) * Math.PI / 180) * p.r * 0.45);
          }
          ctx.closePath(); ctx.fill();
        } else {
          ctx.fillRect(-p.r / 2, -p.r / 2, p.r * 1.2, p.r * 0.55);
        }
        ctx.restore();
      });
      frames++;
      if (frames < 125) requestAnimationFrame(step);
      else canvas.remove();
    }
    requestAnimationFrame(step);
  }

  // 2b. Celebratory Fireworks Canvas Overlay
  function fireFireworks(bursts = 5) {
    if (typeof window !== "undefined" && typeof window.confetti === "function") {
      for (let b = 0; b < bursts; b++) {
        setTimeout(() => {
          try {
            window.confetti({
              particleCount: 48,
              spread: 360,
              startVelocity: 28,
              decay: 0.92,
              scalar: 1.15,
              shapes: ["star", "circle"],
              origin: { x: 0.2 + Math.random() * 0.6, y: 0.2 + Math.random() * 0.35 }
            });
          } catch (e) {}
        }, b * 240);
      }
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;";
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const palette = ["#f59e0b", "#38bdf8", "#10b981", "#ec4899", "#a855f7", "#fde047"];
    const sparks = [];

    function spawnBurst(delayMs) {
      setTimeout(() => {
        const cx = canvas.width * (0.18 + Math.random() * 0.64);
        const cy = canvas.height * (0.16 + Math.random() * 0.42);
        const color = palette[Math.floor(Math.random() * palette.length)];
        for (let i = 0; i < 36; i++) {
          const ang = (Math.PI * 2 * i) / 36 + (Math.random() - 0.5) * 0.15;
          const spd = 2.2 + Math.random() * 4.5;
          sparks.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, alpha: 1, r: 2.5 + Math.random() * 2.5, c: color });
        }
      }, delayMs);
    }

    for (let b = 0; b < bursts; b++) spawnBurst(b * 260);
    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx; s.y += s.vy; s.vy += 0.06; s.alpha -= 0.017;
        if (s.alpha <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = s.alpha; ctx.fillStyle = s.c;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      frames++;
      if (frames < 170 || sparks.length > 0) requestAnimationFrame(tick);
      else canvas.remove();
    }
    requestAnimationFrame(tick);
  }

  // Floating +XP / +Coins 3D Arcade Popup & Mascot Companion Cheer
  const MASCOT_CHEERS = [
    "Harika gidiyorsun Kâşif! 🚀",
    "Süper hamle! Zekân parlıyor! ✨",
    "Tam isabet! Böyle devam! 🌟",
    "Bilim ve bilgi kahramanı! 🏆",
    "Muhteşem çözüm! 🔥"
  ];

  function spawnFloatingReward(xpGain, coinGain) {
    if (typeof document === "undefined" || (!xpGain && !coinGain)) return;
    const badge = document.createElement("div");
    badge.className = "floating-reward-popup";
    badge.innerHTML = `${xpGain > 0 ? `<span class="fr-xp">⚡ +${xpGain} XP</span>` : ""}${coinGain > 0 ? `<span class="fr-coin">🪙 +${coinGain}</span>` : ""}`;
    document.body.appendChild(badge);
    setTimeout(() => badge.remove(), 1450);
  }

  function showMascotCheer(customText) {
    if (typeof document === "undefined") return;
    const old = document.getElementById("jjjMascotToast");
    if (old) old.remove();
    const p = loadProfile();
    const av = getAvatarObj(p.avatarId);
    const comp = getEquippedCompanion(p);
    const msg = customText || MASCOT_CHEERS[Math.floor(Math.random() * MASCOT_CHEERS.length)];
    const el = document.createElement("div");
    el.id = "jjjMascotToast";
    el.className = "mascot-cheer-toast";
    el.innerHTML = `
      <div class="mascot-cheer-avatar" style="background:${av.bg};">${av.emoji}</div>
      <div>
        <div style="font-weight:900;font-size:0.86rem;">${escapeHtml(p.name || av.name)} ${comp}</div>
        <div style="font-size:0.84rem;">${escapeHtml(msg)}</div>
      </div>
    `;
    document.body.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.classList.add("hide"); }, 2300);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 2700);
  }

  function celebrateStep() {
    sfx.correct();
    fireConfetti(32);
    showMascotCheer();
  }

  function celebrateStage() {
    sfx.fanfare();
    fireConfetti(95);
    fireFireworks(6);
    showMascotCheer("Bölümü Şampiyon Gibi Tamamladın! 🏆🎉");
  }

  // Helper to render External Interactive Lab(s) (PhET, JavaLab, Mathigon, oPhysics, GeoGebra)
  
  // v6.0 Browser-Verified Lab Mission Checkpoints (for external & custom labs)
  function renderLabMissionsHtml(lab, labFsId) {
    if (!lab || !Array.isArray(lab.missions) || !lab.missions.length) return "";
    const rows = lab.missions.map((m, idx) => {
      const mid = `${labFsId}_m_${idx}`;
      if (m.type === "select") {
        const opts = shuffleArray(m.options || []).map((o) => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("");
        return `
          <div class="jjj-lab-mission-row" data-mid="${mid}" data-ans="${escapeHtml(m.answer)}" data-mtype="select">
            <div class="jjj-lm-q"><strong>Görev ${idx + 1}:</strong> ${escapeHtml(m.prompt)}</div>
            <div class="jjj-lm-ctrl">
              <select class="jjj-lm-inp"><option value="">Seçiniz…</option>${opts}</select>
              <button type="button" class="btn btn-sm btn-primary jjj-lm-check">Doğrula</button>
              <span class="jjj-lm-status">⬜ Bekliyor</span>
            </div>
          </div>`;
      }
      return `
        <div class="jjj-lab-mission-row" data-mid="${mid}" data-ans="${escapeHtml(String(m.answer))}" data-tol="${escapeHtml(String(m.tolerance ?? 0.5))}" data-mtype="number">
          <div class="jjj-lm-q"><strong>Görev ${idx + 1}:</strong> ${escapeHtml(m.prompt)}</div>
          <div class="jjj-lm-ctrl">
            <input type="text" inputmode="decimal" class="jjj-lm-inp" placeholder="${escapeHtml(m.placeholder || "Ölçülen değer…")}" />
            <button type="button" class="btn btn-sm btn-primary jjj-lm-check">Doğrula</button>
            <span class="jjj-lm-status">⬜ Bekliyor</span>
          </div>
        </div>`;
    }).join("");
    return `
      <div class="jjj-lab-missions" style="margin-top:10px;background:#f8fafc;border:1.5px solid #cbd5e1;border-radius:12px;padding:12px;">
        <div style="font-weight:800;color:#0f172a;margin-bottom:8px;">🎯 Tarayıcı Doğrulamalı Laboratuvar Görevleri (Deneyi yapıp sonucu doğrula)</div>
        ${rows}
      </div>`;
  }

  document.addEventListener("click", function (ev) {
    const btn = ev.target && ev.target.closest ? ev.target.closest(".jjj-lm-check") : null;
    if (!btn) return;
    const row = btn.closest(".jjj-lab-mission-row");
    if (!row) return;
    const inp = row.querySelector(".jjj-lm-inp");
    const st = row.querySelector(".jjj-lm-status");
    const mtype = row.getAttribute("data-mtype");
    const ans = row.getAttribute("data-ans") || "";
    const val = (inp ? inp.value : "").trim();
    let ok = false;
    if (mtype === "select") {
      ok = val.toLocaleLowerCase("tr-TR") === ans.toLocaleLowerCase("tr-TR");
    } else {
      const n = Number(val.replace(",", "."));
      const a = Number(ans.replace(",", "."));
      const tol = Number(row.getAttribute("data-tol") || "0.5");
      ok = !Number.isNaN(n) && Math.abs(n - a) <= tol;
    }
    if (ok) {
      st.textContent = "✅ Doğrulandı!";
      st.style.color = "#15803d";
      st.style.fontWeight = "800";
      row.style.background = "#dcfce7";
      row.style.borderRadius = "8px";
      row.style.padding = "6px 8px";
    } else {
      st.textContent = "❌ Tekrar ölçüp dene";
      st.style.color = "#b91c1c";
      st.style.fontWeight = "800";
    }
  });


  // v6.1 Shared Randomized Unit Pool Helper (Numbers-only box + Shuffled Unit Dropdown)
  const PHYSICS_UNIT_POOL = ["J", "W", "N", "m", "s", "m/s", "m/s²", "kg", "N·m", "kW", "kJ"];
  function buildShuffledUnitOptions(correctUnit, customOptions) {
    const corr = String(correctUnit || "").trim();
    const pool = Array.isArray(customOptions) && customOptions.length
      ? customOptions.map(u => String(u).trim()).filter(Boolean)
      : [];
    const set = new Set(pool);
    if (corr) set.add(corr);
    const extras = PHYSICS_UNIT_POOL.filter(u => !set.has(u));
    // Deterministic-free Fisher-Yates shuffle for extras
    for (let i = extras.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [extras[i], extras[j]] = [extras[j], extras[i]];
    }
    while (set.size < 6 && extras.length) set.add(extras.shift());
    const arr = Array.from(set);
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function renderExternalLabHtml(labOrList) {
    if (!labOrList) return "";
    const list = Array.isArray(labOrList) ? labOrList : [labOrList];
    return list.filter(lab => lab && lab.url).map((lab, labIdx) => {
      const shouldEmbed = lab.embeddable !== false && Boolean(lab.embedUrl || lab.url);
      const iframeSrc = lab.embedUrl || lab.url;
      const iframeHeight = Number(lab.height || 500);
      const labFsId = "labfs_" + labIdx + "_" + Math.random().toString(36).slice(2, 7);
      const iframeHtml = shouldEmbed ? `
        <div class="mobile-fs-launch-card" data-fs-target="${labFsId}">
          <div class="mobile-fs-launch-info">
            <span class="mobile-fs-launch-badge">🔬 ${escapeHtml(lab.provider || "Sanal Laboratuvar")}</span>
            <strong>${escapeHtml(lab.title || "Etkileşimli Simülasyon")}</strong>
            <small>Mobilde en rahat kullanım için tam ekranda açılır.</small>
          </div>
          <button type="button" class="btn btn-primary mobile-fs-launch-btn" data-fs-open="${labFsId}">🚀 Tam Ekran Başlat</button>
        </div>
        <div class="mobile-fs-iframe-host" id="${labFsId}" style="border-radius:14px;overflow:hidden;border:2px solid var(--border);background:#0f172a;margin-top:10px;position:relative;">
          <div class="mobile-fs-topbar">
            <span class="mobile-fs-title">🔬 ${escapeHtml(lab.title || "Etkileşimli Laboratuvar")}</span>
            <button type="button" class="btn btn-outline btn-sm mobile-fs-close-btn" data-fs-close="${labFsId}">✕ Derse Dön</button>
          </div>
          <iframe src="${escapeHtml(iframeSrc)}" title="${escapeHtml(lab.title || "Etkileşimli Laboratuvar")}"
            style="width:100%;height:${iframeHeight}px;border:none;display:block;background:#fff;"
            allow="fullscreen; accelerometer; autoplay" allowfullscreen loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"></iframe>
        </div>` : "";
      const missions = Array.isArray(lab.missions) ? lab.missions : [];
      const missionsHtml = missions.length ? `
        <div class="lab-missions-panel" data-lab-missions="${escapeHtml(JSON.stringify(missions))}" data-lab-idx="${labIdx}">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <strong>🎯 Laboratuvar Görev Kartı (Lab Mission Checklist)</strong>
            <span class="tag amber" data-lab-progress="1">0 / ${missions.length} Görev</span>
          </div>
          <div data-lab-mission-list="1"></div>
          <div class="feedback-banner" data-lab-fb="1"></div>
        </div>` : "";
      return `
        <div class="card external-lab-card" style="background:linear-gradient(135deg,rgba(6,182,212,0.08),rgba(37,99,235,0.08));border:2px solid #38bdf8;margin:14px 0;padding:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div>
              <span class="tag">${escapeHtml(lab.provider || "Sanal Laboratuvar")}</span>
              <strong style="margin-left:8px;font-size:1.05rem;">🔬 ${escapeHtml(lab.title || "Etkileşimli Simülasyon")}</strong>
            </div>
            <a href="${escapeHtml(lab.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">↗️ Yeni Sekmede Tam Ekran Aç</a>
          </div>
          ${lab.prompt ? `<p style="margin:8px 0 4px;font-size:0.93rem;color:var(--text-muted);">${formatMathHtml(lab.prompt)}</p>` : ""}
          ${iframeHtml}
                    ${missionsHtml}
        </div>
      `;
    }).join("");
  }

  function bindExternalLabMissions(rootEl, onAllComplete) {
    const root = rootEl || document;
    root.querySelectorAll(".lab-missions-panel[data-lab-missions]").forEach(panel => {
      if (panel.dataset.bound === "1") return;
      panel.dataset.bound = "1";
      let missions = [];
      try { missions = JSON.parse(panel.dataset.labMissions || "[]"); } catch (e) {}
      const listEl = panel.querySelector("[data-lab-mission-list]");
      const progEl = panel.querySelector("[data-lab-progress]");
      const fbEl = panel.querySelector("[data-lab-fb]");
      if (!listEl || !missions.length) return;

      const doneSet = new Set();
      let allAwarded = false;

      function updateProg() {
        if (progEl) progEl.textContent = `${doneSet.size} / ${missions.length} Görev`;
        if (doneSet.size === missions.length && !allAwarded) {
          allAwarded = true;
          if (progEl) progEl.className = "tag green";
          if (fbEl) {
            fbEl.className = "feedback-banner show ok";
            fbEl.textContent = "🎉 Harika! Tüm laboratuvar görevlerini başarıyla doğruladın! (+35 XP • +20 🪙)";
          }
          addRewards(35, 20);
          celebrateStep();
          if (onAllComplete) onAllComplete();
        }
      }

      missions.forEach((m, mi) => {
        const item = document.createElement("div");
        item.className = "lab-mission-item";
        const rawType = m.type === "select" ? "select" : (m.type || (Array.isArray(m.options) ? "mcq" : (m.answer !== undefined ? "numeric" : "confirm")));
        const mType = rawType === "check" ? "confirm" : rawType;

        if (mType === "select" && Array.isArray(m.options)) {
          item.innerHTML = `
            <div style="font-weight:800;margin-bottom:6px;">Görev ${mi + 1}: ${formatMathHtml(m.prompt || m.task || "")}</div>
            <div class="num-unit-row">
              <select class="unit-select" style="padding:7px 10px;min-width:200px;"><option value="">Seçiniz...</option>${shuffleArray(m.options).map(o => `<option value="${escapeHtml(o)}">${escapeHtml(o)}</option>`).join("")}</select>
              <button type="button" class="btn btn-primary btn-sm">Doğrula</button>
            </div>
          `;
          const sel = item.querySelector("select");
          const btn = item.querySelector("button");
          btn.onclick = () => {
            if (sel.value.toLocaleLowerCase("tr-TR") === String(m.answer || "").toLocaleLowerCase("tr-TR")) {
              item.classList.add("done");
              btn.className = "btn btn-success btn-sm";
              btn.textContent = "✅ Doğrulandı";
              doneSet.add(mi); sfx.correct(); updateProg();
            } else { pulseEl(sel, "anim-shake"); sfx.wrong(); }
          };
        } else if (mType === "mcq" && Array.isArray(m.options)) {
          item.innerHTML = `
            <div style="font-weight:800;margin-bottom:6px;">Görev ${mi + 1}: ${formatMathHtml(m.prompt || m.task || "")}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;" data-mopts="1"></div>
          `;
          const optWrap = item.querySelector("[data-mopts]");
          shuffleArray(m.options.map((opt, origIdx) => ({ opt, origIdx }))).forEach(({ opt, origIdx }) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "btn btn-outline btn-sm";
            b.innerHTML = formatMathHtml(opt);
            b.onclick = () => {
              if (origIdx === Number(m.answerIndex || 0)) {
                item.classList.add("done");
                b.className = "btn btn-success btn-sm";
                doneSet.add(mi);
                sfx.correct();
                updateProg();
              } else {
                pulseEl(b, "anim-shake");
                sfx.wrong();
              }
            };
            optWrap.appendChild(b);
          });
        } else if ((mType === "numeric" || mType === "number") && m.answer !== undefined) {
          const hasUnit = Boolean(m.unit);
          const unitOpts = hasUnit ? buildShuffledUnitOptions(m.unit, m.unitOptions) : [];
          const unitSelHtml = hasUnit
            ? `<select class="unit-select" style="padding:7px 10px;min-width:110px;" data-munit="1"><option value="">-- Birim --</option>${unitOpts.map(u => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join("")}</select>`
            : "";
          item.innerHTML = `
            <div style="font-weight:800;margin-bottom:6px;">Görev ${mi + 1}: ${formatMathHtml(m.prompt || m.task || "")}</div>
            <div class="num-unit-row">
              <input type="number" step="any" inputmode="decimal" class="num-only-inp" style="padding:7px 10px;width:115px;" placeholder="Sayı..." />
              ${unitSelHtml}
              <button type="button" class="btn btn-primary btn-sm">Doğrula</button>
              <span data-mfb="1" style="font-size:0.82rem;font-weight:700;"></span>
            </div>
          `;
          const inp = item.querySelector("input");
          const sel = item.querySelector("select[data-munit]");
          const btn = item.querySelector("button");
          const mfb = item.querySelector("[data-mfb]");
          btn.onclick = () => {
            const numOk = typeof isNumericMatch === "function"
              ? isNumericMatch(inp.value, m.answer, m.tolerance || 0.05)
              : (Number(String(inp.value).replace(",", ".")) === Number(m.answer));
            const unitOk = !hasUnit || (sel && sel.value === String(m.unit).trim());
            if (numOk && unitOk) {
              item.classList.add("done");
              btn.className = "btn btn-success btn-sm";
              btn.textContent = "✅ Doğrulandı";
              if (mfb) { mfb.textContent = ""; }
              doneSet.add(mi);
              sfx.correct();
              updateProg();
            } else {
              if (numOk && !unitOk && mfb) { mfb.style.color = "#d97706"; mfb.textContent = "Sayı doğru, birimi kontrol et!"; }
              else if (!numOk && mfb) { mfb.style.color = "#dc2626"; mfb.textContent = "Değeri tekrar ölçüp dene."; }
              pulseEl(numOk && sel ? sel : inp, "anim-shake");
              sfx.wrong();
            }
          };
        } else {
          item.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div><strong>Görev ${mi + 1}:</strong> ${formatMathHtml(m.prompt || m.task || "Laboratuvarda deneyi gözlemle.")}</div>
              <button type="button" class="btn btn-outline btn-sm">⬜ Gözlemledim</button>
            </div>
          `;
          const btn = item.querySelector("button");
          btn.onclick = () => {
            item.classList.add("done");
            btn.className = "btn btn-success btn-sm";
            btn.textContent = "✅ Tamamlandı";
            doneSet.add(mi);
            sfx.correct();
            updateProg();
          };
        }
        listEl.appendChild(item);
      });
    });
  }


  // 2c. Upgraded Neural-First TTS & Listening Engine (Web Speech API + Cloud Audio Fallback)
  const tts = (function () {
    let activeAudio = null;
    let activeQueue = [];
    let queueCancelled = false;
    let cachedVoices = [];

    function refreshVoices() {
      try {
        if (window.speechSynthesis) {
          cachedVoices = window.speechSynthesis.getVoices() || [];
        }
      } catch (e) {}
    }
    if (typeof window !== "undefined" && window.speechSynthesis) {
      refreshVoices();
      if ("onvoiceschanged" in window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = refreshVoices;
      }
    }

    function detectSpeechLang(text, hintLang) {
      const raw = String(text || "");
      const hint = String(hintLang || "").trim();
      const baseHint = hint.toLowerCase().split("-")[0];
      // Arabic script detection takes priority for Arabic letters
      if (/[\u0600-\u06FF]/.test(raw)) {
        const arCount = (raw.match(/[\u0600-\u06FF]/g) || []).length;
        const latCount = (raw.match(/[A-Za-zÇĞİÖŞÜçğıöşü]/g) || []).length;
        if (baseHint === "ar" || arCount >= latCount) return "ar-SA";
      }
      if (baseHint === "tr" || /[ğüşöçıİĞÜŞÖÇ]/.test(raw)) return "tr-TR";
      if (baseHint === "ar") return "ar-SA";
      return hint || "en-US";
    }

    function cleanTextForSpeech(raw, lang = "en-US") {
      let s = String(raw || "");
      // Strip HTML tags
      s = s.replace(/<[^>]+>/g, " ");
      // Decode common HTML entities
      s = s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
      // Strip emojis and pictographs so TTS doesn't read "rocket emoji"
      s = s.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, " ");
      // Replace blanks ___ with a natural pause
      s = s.replace(/___+/g, " ... ");
      // Math & punctuation smoothing per language
      const base = String(lang || "tr-TR").toLowerCase().split("-")[0];
      if (base === "tr") {
        s = s.replace(/[•→↔]/g, ", ")
             .replace(/\s·\s/g, " çarpı ")
             .replace(/\s÷\s/g, " bölü ")
             .replace(/\s=\s/g, " eşittir ")
             .replace(/°/g, " derece ")
             .replace(/%/g, " yüzde ");
      } else if (base === "en") {
        s = s.replace(/[•→↔]/g, ", ")
             .replace(/\s·\s/g, " times ")
             .replace(/\s÷\s/g, " divided by ")
             .replace(/\s=\s/g, " equals ");
      }
      s = s.replace(/\s+/g, " ").trim();
      return s;
    }

    function scoreVoice(v, targetLang) {
      const name = String(v.name || "").toLowerCase();
      const vlang = String(v.lang || "").toLowerCase().replace("_", "-");
      const target = String(targetLang || "en-US").toLowerCase().replace("_", "-");
      const base = target.split("-")[0];

      if (!vlang.startsWith(base)) return -1;
      let score = vlang === target ? 30 : 15;

      // Strongly prefer Neural / Online Natural / Google / Apple Enhanced voices
      if (/natural|neural|online/i.test(name)) score += 80;
      if (/google/i.test(name)) score += 60;
      if (/enhanced|premium|siri/i.test(name)) score += 45;

      // Language-specific top-tier voices
      if (base === "tr" && /emel|ahmet|yelda|filiz|türkçe|turkish/i.test(name)) score += 30;
      if (base === "ar" && /zariyah|hamed|salma|shakir|maged|laila|tarik|naayf|arabic|العربية/i.test(name)) score += 30;
      if (base === "en" && /aria|jenny|guy|samantha|daniel|karen|moira|zira|us english|uk english/i.test(name)) score += 30;

      if (v.localService === false) score += 15; // Usually higher-quality cloud neural voices
      if (/espeak/i.test(name)) score -= 25;
      return score;
    }

    function pickVoice(lang) {
      refreshVoices();
      if (!cachedVoices.length) return null;
      let best = null;
      let bestScore = -1;
      for (const v of cachedVoices) {
        const sc = scoreVoice(v, lang);
        if (sc > bestScore) {
          bestScore = sc;
          best = v;
        }
      }
      return best;
    }

    function ensureVoicesReady(cb) {
      refreshVoices();
      if (cachedVoices.length > 0 || !window.speechSynthesis) {
        cb();
        return;
      }
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        refreshVoices();
        cb();
      };
      const prev = window.speechSynthesis.onvoiceschanged;
      window.speechSynthesis.onvoiceschanged = () => {
        if (typeof prev === "function") prev();
        finish();
      };
      setTimeout(finish, 420);
    }

    function chunkText(text, maxLen = 170) {
      const parts = String(text || "").split(/(?<=[.!?؟،;:])\s+/);
      const chunks = [];
      let cur = "";
      for (const p of parts) {
        if (!p) continue;
        if ((cur + " " + p).trim().length <= maxLen) {
          cur = (cur + " " + p).trim();
        } else {
          if (cur) chunks.push(cur);
          if (p.length <= maxLen) {
            cur = p;
          } else {
            // Hard split long phrase on spaces
            const words = p.split(/\s+/);
            let wCur = "";
            for (const w of words) {
              if ((wCur + " " + w).trim().length <= maxLen) {
                wCur = (wCur + " " + w).trim();
              } else {
                if (wCur) chunks.push(wCur);
                wCur = w;
              }
            }
            cur = wCur;
          }
        }
      }
      if (cur) chunks.push(cur);
      return chunks;
    }

    function stop() {
      queueCancelled = true;
      activeQueue = [];
      try {
        if (window.speechSynthesis) window.speechSynthesis.cancel();
      } catch (e) {}
      if (activeAudio) {
        try { activeAudio.pause(); activeAudio.currentTime = 0; } catch (e) {}
        activeAudio = null;
      }
    }

    function showTtsNotice(lang) {
      const base = String(lang || "tr").split("-")[0].toLowerCase();
      const langLabel = base === "ar" ? "Arapça" : (base === "tr" ? "Türkçe" : "İngilizce");
      const existing = document.getElementById("jjjTtsNotice");
      if (existing) existing.remove();
      const div = document.createElement("div");
      div.id = "jjjTtsNotice";
      div.style.cssText = "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:9999;background:#0f172a;color:#fff;padding:10px 16px;border-radius:12px;font-size:0.86rem;font-weight:700;box-shadow:0 10px 26px rgba(0,0,0,0.3);max-width:92vw;text-align:center;";
      div.textContent = `🔊 ${langLabel} ses paketi bu cihazda bulunamadı; çevrimiçi ses için internet bağlantınızı kontrol edin.`;
      document.body.appendChild(div);
      setTimeout(() => { if (div.parentNode) div.remove(); }, 4200);
    }

    function playCloudChunks(chunks, lang, rate, endpointIdx = 0) {
      if (queueCancelled || !chunks.length) return;
      const tl = String(lang || "en-US").split("-")[0].toLowerCase();
      const piece = chunks[0];
      const urls = [
        `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(piece)}`,
        `https://translate.google.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(piece)}`
      ];
      if (endpointIdx >= urls.length) {
        // NEVER let an English default voice read Turkish or Arabic!
        if (tl === "en") {
          speakSpeechChunks(chunks, lang, rate, true);
        } else {
          showTtsNotice(lang);
        }
        return;
      }
      try {
        const audio = new Audio(urls[endpointIdx]);
        activeAudio = audio;
        audio.playbackRate = Math.max(0.6, Math.min(1.25, Number(rate) || 0.94));
        audio.onended = () => {
          chunks.shift();
          playCloudChunks(chunks, lang, rate, 0);
        };
        audio.onerror = () => {
          playCloudChunks(chunks, lang, rate, endpointIdx + 1);
        };
        audio.play().catch(() => {
          playCloudChunks(chunks, lang, rate, endpointIdx + 1);
        });
      } catch (e) {
        playCloudChunks(chunks, lang, rate, endpointIdx + 1);
      }
    }

    function speakSpeechChunks(chunks, lang, rate, forceEnglishFallback = false) {
      if (queueCancelled || !chunks.length) return;
      const resolvedLang = detectSpeechLang(chunks[0], lang);
      const base = resolvedLang.split("-")[0].toLowerCase();
      try {
        if (!window.speechSynthesis) {
          playCloudChunks(chunks.slice(), resolvedLang, rate, 0);
          return;
        }
        const v = pickVoice(resolvedLang);
        // If no matching voice for this language (e.g. Arabic/Turkish on English OS), use Cloud TTS!
        // Also if local Turkish voice is only legacy robotic offline voice and online, prefer Cloud/Natural if needed.
        if (!v && !forceEnglishFallback) {
          playCloudChunks(chunks.slice(), resolvedLang, rate, 0);
          return;
        }
        if (!v && base !== "en") {
          showTtsNotice(resolvedLang);
          return;
        }
        const piece = chunks.shift();
        const utt = new SpeechSynthesisUtterance(piece);
        utt.lang = (v && v.lang) ? v.lang : resolvedLang;
        utt.rate = Math.max(0.55, Math.min(1.25, Number(rate) || 0.94));
        utt.pitch = 1.02;
        if (v) utt.voice = v;
        utt.onend = () => speakSpeechChunks(chunks, resolvedLang, rate, forceEnglishFallback);
        utt.onerror = () => {
          if (!forceEnglishFallback) playCloudChunks([piece, ...chunks], resolvedLang, rate, 0);
        };
        window.speechSynthesis.speak(utt);
      } catch (e) {}
    }

    function speak(text, lang = "en-US", rate = 0.94, audioSrc = "") {
      stop();
      queueCancelled = false;
      const resolvedLang = detectSpeechLang(text, lang);
      const cleaned = cleanTextForSpeech(text, resolvedLang);
      if (audioSrc) {
        try {
          activeAudio = new Audio(audioSrc);
          activeAudio.playbackRate = Number(rate) || 0.94;
          activeAudio.play().catch(() => {
            if (cleaned) ensureVoicesReady(() => speakSpeechChunks(chunkText(cleaned), resolvedLang, rate));
          });
          return;
        } catch (e) {}
      }
      if (cleaned) {
        ensureVoicesReady(() => speakSpeechChunks(chunkText(cleaned), resolvedLang, rate));
      }
    }

    function normalizeCfg(ttsCfg) {
      if (!ttsCfg) return null;
      if (typeof ttsCfg === "string") {
        return { text: ttsCfg, lang: "en-US", label: "Dinle / Listen", audioSrc: "" };
      }
      return {
    attachFreeMathSandbox,
    attachInteractiveSvgGraphs,
        text: ttsCfg.text || "",
        lang: ttsCfg.lang || "en-US",
        label: ttsCfg.label || "Dinle / Listen",
        audioSrc: ttsCfg.audioSrc || ""
      };
    }

    function renderAudioBar(ttsCfg) {
      const cfg = normalizeCfg(ttsCfg);
      if (!cfg || (!cfg.text && !cfg.audioSrc)) return "";
      const payload = escapeHtml(JSON.stringify(cfg));
      return `
        <div class="audio-bar" data-tts-cfg="${payload}">
          <span class="audio-bar-label">🎧 ${escapeHtml(cfg.label)}</span>
          <div class="audio-bar-btns">
            <button type="button" class="btn btn-primary btn-sm" data-tts-rate="0.94">🔊 Dinle</button>
            <button type="button" class="btn btn-outline btn-sm" data-tts-rate="0.68">🐢 Yavaş</button>
            <button type="button" class="btn btn-outline btn-sm" data-tts-stop="1" title="Durdur">⏹️</button>
          </div>
        </div>
      `;
    }

    function renderInlineSpeakBtn(ttsCfg, title = "Dinle / Listen") {
      const cfg = normalizeCfg(ttsCfg);
      if (!cfg || (!cfg.text && !cfg.audioSrc)) return "";
      const payload = escapeHtml(JSON.stringify(cfg));
      return `<button type="button" class="btn-speak-mini" data-tts-inline="${payload}" title="${escapeHtml(title)}" aria-label="${escapeHtml(title)}">🔊</button>`;
    }

    function bindAudioBars(rootEl) {
      const root = rootEl || document;
      root.querySelectorAll(".audio-bar[data-tts-cfg]").forEach(bar => {
        if (bar.dataset.ttsBound === "1") return;
        bar.dataset.ttsBound = "1";
        let cfg = null;
        try { cfg = JSON.parse(bar.dataset.ttsCfg); } catch (e) {}
        if (!cfg) return;
        bar.querySelectorAll("button[data-tts-rate]").forEach(btn => {
          btn.onclick = (ev) => {
            ev.stopPropagation();
            speak(cfg.text, cfg.lang, Number(btn.dataset.ttsRate || 0.94), cfg.audioSrc);
          };
        });
        bar.querySelectorAll("button[data-tts-stop]").forEach(btn => {
          btn.onclick = (ev) => {
            ev.stopPropagation();
            stop();
          };
        });
      });
      root.querySelectorAll("button[data-tts-inline]").forEach(btn => {
        if (btn.dataset.ttsBound === "1") return;
        btn.dataset.ttsBound = "1";
        let cfg = null;
        try { cfg = JSON.parse(btn.dataset.ttsInline); } catch (e) {}
        if (!cfg) return;
        btn.onclick = (ev) => {
          ev.stopPropagation();
          ev.preventDefault();
          speak(cfg.text, cfg.lang, 0.94, cfg.audioSrc);
        };
      });
    }

    return { speak, stop, cleanTextForSpeech, renderAudioBar, renderInlineSpeakBtn, bindAudioBars, normalizeCfg };
  })();

  // Helper: trigger micro-animation cleanly
  function pulseEl(el, cls) {
    if (!el) return;
    el.classList.remove("anim-pop", "anim-shake");
    void el.offsetWidth;
    el.classList.add(cls);
  }

  // Helper: shuffle copy of array
  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Shared Renderer for the 4 New Language/Interactive Activity Types:
  // listeningMcq, matchPairs, wordOrder, fillBlank
  function mountExtraActivity(el, act, opts = {}) {
    if (!el || !act) return false;
    const rewardLabel = opts.rewardLabel || "+25 XP • +15 🪙";
    const onCorrect = opts.onCorrect || (() => celebrateStep());
    const onWrong = opts.onWrong || (() => sfx.wrong());
    const okPrefix = opts.okPrefix || "✅ Harika!";
    const afterRender = opts.afterRender || null;

    // v6.1/v6.4 3-Line Interactive Split-Layout Applied Problem (Problem+SVG Left | 3 Interactive Lines Right)
    if (act.type === "stepProof3") {
      const rawTiles = Array.isArray(act.tiles) ? act.tiles : (Array.isArray(act.formulaTiles) ? act.formulaTiles : []);
      const tiles = rawTiles.slice();
      for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
      }
      function parseTemplateParts(tpl, slotsArr) {
        const map = {};
        (slotsArr || []).forEach(s => { if (s && s.key) map[s.key] = s.answer; });
        return String(tpl || "").split(/(\{\{[^}]+\}\})/g).filter(Boolean).map(tok => {
          const m = tok.match(/^\{\{([^}]+)\}\}$/);
          return m ? { ans: map[m[1]] ?? "" } : tok;
        });
      }
      const formulaParts = Array.isArray(act.formulaParts) && act.formulaParts.length
        ? act.formulaParts
        : (act.formulaTemplate ? parseTemplateParts(act.formulaTemplate, act.formulaSlots) : []);
      const subParts = Array.isArray(act.subParts) && act.subParts.length
        ? act.subParts
        : (act.subTemplate ? parseTemplateParts(act.subTemplate, act.subBoxes) : []);
      const resolvedUnit = act.noUnit ? "" : String(act.finalUnit || act.unitAnswer || "").trim();
      const rawUnitOpts = act.noUnit ? [] : (Array.isArray(act.unitOptions) && act.unitOptions.length ? act.unitOptions : (Array.isArray(act.units) ? act.units : []));
      const unitOpts = resolvedUnit ? buildShuffledUnitOptions(resolvedUnit, rawUnitOpts) : [];
      const hasUnit = Boolean(resolvedUnit && unitOpts.length);
      const showSign = act.allowSign !== false;

      let slotIdx = 0;
      const line1Html = formulaParts.map(p => {
        if (typeof p === "string") return `<span>${formatMathHtml(p)}</span>`;
        const idx = slotIdx++;
        return `<button type="button" class="sp3-slot" data-slot="${idx}" data-expected="${escapeHtml(p.ans || "")}">?</button>`;
      }).join("");

      let subIdx = 0;
      const line2Html = subParts.map(p => {
        if (typeof p === "string") return `<span>${formatMathHtml(p)}</span>`;
        const idx = subIdx++;
        return `<input type="number" step="any" inputmode="decimal" class="sp3-sub-inp" data-sub="${idx}" data-expected="${escapeHtml(String(p.ans ?? ""))}" placeholder="?" />`;
      }).join("");

      el.innerHTML = `
        <div class="activity-box sp3-card">
          <div class="activity-header">
            <div class="activity-title">🧮 ${escapeHtml(act.title || "3 Adımlı Uygulama Problemi")}</div>
            <span class="tag green">${escapeHtml(rewardLabel)}</span>
          </div>
          <div class="sp3-grid">
            <div class="sp3-left">
              ${act.story ? `<div style="font-size:0.96rem;line-height:1.55;">${formatMathHtml(act.story)}</div>` : ""}
              <div class="sp3-goal">${formatMathHtml(act.prompt || "")}</div>
              ${act.svgHtml ? `<div class="sp3-svg-box">${act.svgHtml}</div>` : ""}
            </div>
            <div class="sp3-right">
              <div class="sp3-line">
                <div class="sp3-line-tag">SATIR 1 (FORMÜL / YASA)</div>
                <div class="sp3-eq-row">${line1Html}</div>
                <div style="font-size:0.78rem;color:var(--text-muted);margin-top:8px;">Sembol kartını sürükle veya karta dokunup kutuyu seç (dolu kutuya dokunursan temizlenir):</div>
                <div class="sp3-tile-pool">
                  ${tiles.map(t => `<button type="button" class="sp3-tile" draggable="true" data-tile="${escapeHtml(t)}">${escapeHtml(t)}</button>`).join("")}
                </div>
              </div>
              <div class="sp3-line">
                <div class="sp3-line-tag">SATIR 2 (YERİNE KOYMA)</div>
                <div class="sp3-eq-row">${line2Html}</div>
              </div>
              <div class="sp3-line">
                <div class="sp3-line-tag">${hasUnit ? "SATIR 3 (SONUÇ + BİRİM)" : "SATIR 3 (SONUÇ)"}</div>
                <div class="sp3-eq-row">
                  <span>${formatMathHtml(act.finalPrefix || "Sonuç =")}</span>
                  ${showSign ? `<button type="button" class="sign-toggle-btn" id="sp3Sign" data-sign="±" title="İşaret seç (+ / −)">±</button>` : ""}
                  <input type="number" step="any" inputmode="decimal" class="num-only-inp" id="sp3FinalNum" placeholder="?" style="width:110px;" />
                  ${hasUnit ? `<select class="unit-select" id="sp3FinalUnit">
                    <option value="">${escapeHtml(act.unitPlaceholder || "-- Birim --")}</option>
                    ${unitOpts.map(u => `<option value="${escapeHtml(u)}">${escapeHtml(u)}</option>`).join("")}
                  </select>` : ""}
                </div>
              </div>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
                <button type="button" class="btn btn-primary" id="sp3CheckBtn">✅ Kontrol Et</button>
              </div>
              <div class="feedback-banner" id="sp3Fb"></div>
            </div>
          </div>
        </div>
      `;

      const box = el.querySelector(".activity-box");
      let activeTileVal = null;
      const tileBtns = Array.from(el.querySelectorAll(".sp3-tile"));
      const slots = Array.from(el.querySelectorAll(".sp3-slot"));

      function placeIntoSlot(slot, val) {
        slot.textContent = val;
        slot.dataset.val = val;
        slot.classList.add("filled");
        slot.classList.remove("ok", "err");
        sfx.flip();
      }

      tileBtns.forEach(tb => {
        tb.onclick = () => {
          tileBtns.forEach(x => x.classList.remove("selected"));
          activeTileVal = tb.dataset.tile;
          tb.classList.add("selected");
          const empties = slots.filter(s => !s.dataset.val);
          if (empties.length >= 1) {
            placeIntoSlot(empties[0], activeTileVal);
            tb.classList.remove("selected");
            activeTileVal = null;
          }
        };
        tb.addEventListener("dragstart", ev => {
          ev.dataTransfer.setData("text/plain", tb.dataset.tile);
          activeTileVal = tb.dataset.tile;
        });
      });

      slots.forEach(slot => {
        slot.onclick = () => {
          if (activeTileVal) {
            placeIntoSlot(slot, activeTileVal);
            tileBtns.forEach(x => x.classList.remove("selected"));
            activeTileVal = null;
          } else if (slot.dataset.val) {
            slot.textContent = "?";
            delete slot.dataset.val;
            slot.classList.remove("filled", "ok", "err");
          }
        };
        slot.addEventListener("dragover", ev => ev.preventDefault());
        slot.addEventListener("drop", ev => {
          ev.preventDefault();
          const val = ev.dataTransfer.getData("text/plain") || activeTileVal;
          if (val) placeIntoSlot(slot, val);
          activeTileVal = null;
        });
      });

      const signBtn = el.querySelector("#sp3Sign");
      if (signBtn) {
        signBtn.onclick = () => {
          const cur = signBtn.dataset.sign;
          const next = cur === "±" ? "+" : (cur === "+" ? "-" : "+");
          signBtn.dataset.sign = next;
          signBtn.textContent = next === "-" ? "−" : "+";
          sfx.flip();
        };
      }

      el.querySelector("#sp3CheckBtn").onclick = () => {
        const fb = el.querySelector("#sp3Fb");
        let line1Ok = true;
        slots.forEach(s => {
          const ok = (s.dataset.val || "").trim() === (s.dataset.expected || "").trim();
          s.classList.toggle("ok", ok);
          s.classList.toggle("err", !ok);
          if (!ok) line1Ok = false;
        });
        let line2Ok = true;
        el.querySelectorAll(".sp3-sub-inp").forEach(inp => {
          const ok = isNumericMatch(inp.value, Number(inp.dataset.expected), 0.05);
          inp.classList.toggle("ok", ok);
          inp.classList.toggle("err", !ok);
          if (!ok) line2Ok = false;
        });
        const numInp = el.querySelector("#sp3FinalNum");
        const unitSel = el.querySelector("#sp3FinalUnit");
        const rawNum = String(numInp.value || "").trim();
        let enteredNum = Number(rawNum.replace(",", "."));
        if (signBtn && signBtn.dataset.sign === "-" && enteredNum > 0) enteredNum = -enteredNum;
        if (signBtn && signBtn.dataset.sign === "+" && enteredNum < 0) enteredNum = Math.abs(enteredNum);
        const expectedFinal = Number(act.finalAnswer);
        const signExpected = expectedFinal < 0 ? "-" : "+";
        const signOk = !signBtn || signBtn.dataset.sign === "±"
          ? isNumericMatch(String(enteredNum), expectedFinal, act.tolerance || 0.05)
          : (signBtn.dataset.sign === signExpected && isNumericMatch(String(Math.abs(enteredNum)), Math.abs(expectedFinal), act.tolerance || 0.05));
        const unitOk = !hasUnit || (unitSel && unitSel.value === resolvedUnit);
        const line3Ok = rawNum !== "" && !Number.isNaN(enteredNum) && signOk && unitOk;

        if (line1Ok && line2Ok && line3Ok) {
          fb.className = "feedback-banner show ok";
          fb.innerHTML = `${okPrefix} ${formatMathHtml(act.explanation || act.modelAnswer || "")}`;
          onCorrect();
        } else {
          const errs = [];
          if (!line1Ok) errs.push("Satır 1 (Formül)");
          if (!line2Ok) errs.push("Satır 2 (Yerine Koyma)");
          if (!line3Ok) errs.push(!unitOk ? "Satır 3 (Ölçü Birimi)" : "Satır 3 (Sonuç / İşaret)");
          fb.className = "feedback-banner show err";
          fb.innerHTML = `💡 Şu adımları tekrar kontrol et: <strong>${errs.join(", ")}</strong>.`;
          onWrong();
        }
      };
      if (afterRender) afterRender(box, act);
      return true;
    }

    if (act.type === "listeningMcq") {
      const ttsCfg = tts.normalizeCfg(act.tts);
      el.innerHTML = `
        <div class="activity-box">
          <div class="activity-header">
            <div class="activity-title">🎧 ${escapeHtml(act.title || "Dinleme ve Anlama")}</div>
            <span class="tag green">${escapeHtml(rewardLabel)}</span>
          </div>
          ${tts.renderAudioBar(act.tts)}
          <p style="margin:0 0 10px;font-weight:700;">${formatMathHtml(act.prompt || "")}</p>
          <div id="optsWrap"></div>
          <div class="feedback-banner" id="fbBox"></div>
        </div>
      `;
      const box = el.querySelector(".activity-box");
      const wrap = el.querySelector("#optsWrap");
      const fb = el.querySelector("#fbBox");
      shuffleArray((act.options || []).map((opt, origIdx) => ({ opt, origIdx }))).forEach(({ opt, origIdx }, dispIdx) => {
        const row = document.createElement("div");
        row.className = "option-row";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "option-btn";
        btn.innerHTML = `<span class="tag">${String.fromCharCode(65 + dispIdx)}</span> <span>${formatMathHtml(opt)}</span>`;
        btn.onclick = () => {
          wrap.querySelectorAll(".option-btn").forEach(b => b.classList.remove("selected", "wrong", "correct"));
          if (origIdx === act.answerIndex) {
            btn.classList.add("correct");
            pulseEl(btn, "anim-pop");
            const transcriptHtml = (act.showTranscriptOnSuccess && ttsCfg && ttsCfg.text)
              ? `<div style="margin-top:6px;padding:6px 10px;border-radius:8px;background:rgba(255,255,255,0.65);color:#0f172a;">📝 <strong>Metin / Transcript:</strong> "${escapeHtml(ttsCfg.text)}"</div>`
              : "";
            fb.className = "feedback-banner show ok";
            fb.innerHTML = `${okPrefix} ${formatMathHtml(act.explanation || "")}${transcriptHtml}`;
            onCorrect();
          } else {
            btn.classList.add("wrong");
            pulseEl(btn, "anim-shake");
            fb.className = "feedback-banner show err";
            fb.innerHTML = `💡 Tekrar dinleyip dene! ${formatMathHtml(act.hint || "")}`;
            onWrong();
          }
        };
        row.appendChild(btn);
        if (act.speakOptions) {
          const spWrap = document.createElement("span");
          spWrap.innerHTML = tts.renderInlineSpeakBtn({ text: opt, lang: (ttsCfg && ttsCfg.lang) || "en-US" });
          if (spWrap.firstElementChild) row.appendChild(spWrap.firstElementChild);
        }
        wrap.appendChild(row);
      });
      tts.bindAudioBars(el);
      if (afterRender) afterRender(box, act);
      return true;
    }

    if (act.type === "sandboxGame") {
      const gameId = "sbx_" + Math.random().toString(36).slice(2, 9);
      const heightPx = Number(act.height || 540);
      const xpReward = Number(act.xp || 40);
      const coinReward = Number(act.coins || 25);
      el.innerHTML = `
        <div class="sandbox-game-wrap" id="${gameId}">
          <div class="sandbox-game-head">
            <div>
              <strong style="font-size:1.05rem;">🎮 ${escapeHtml(act.title || "Etkileşimli Oyun & Laboratuvar")}</strong>
              ${act.subtitle ? `<div style="font-size:0.84rem;color:var(--text-muted);">${formatMathHtml(act.subtitle)}</div>` : ""}
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <span class="tag amber" id="${gameId}_prog">🎯 Görevler Hazır</span>
              <span class="tag green">+${xpReward} XP • +${coinReward} 🪙</span>
              ${act.src ? `<a href="${escapeHtml(act.src)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" title="Oyunu Yeni Sekmede Aç">↗️ Tam Ekran</a>` : ""}
              <button type="button" class="btn btn-outline btn-sm" id="${gameId}_reset" title="Oyunu Sıfırla">🔄 Sıfırla</button>
            </div>
          </div>
          <div class="mobile-fs-launch-card is-game" data-fs-target="${gameId}_fshost">
            <div class="mobile-fs-launch-info">
              <span class="mobile-fs-launch-badge">🎮 Etkileşimli Oyun</span>
              <strong>${escapeHtml(act.title || "Etkileşimli Oyun")}</strong>
              <small>Tam ekranda dokunmatik kontrollerle oyna ve ödülü kazan!</small>
            </div>
            <button type="button" class="btn btn-primary mobile-fs-launch-btn" data-fs-open="${gameId}_fshost">🚀 Tam Ekran Oyna</button>
          </div>
          <div class="mobile-fs-iframe-host" id="${gameId}_fshost">
            <div class="mobile-fs-topbar">
              <span class="mobile-fs-title">🎮 ${escapeHtml(act.title || "Etkileşimli Oyun")}</span>
              <button type="button" class="btn btn-outline btn-sm mobile-fs-close-btn" data-fs-close="${gameId}_fshost">✕ Derse Dön</button>
            </div>
            <iframe class="sandbox-game-iframe" id="${gameId}_frame" sandbox="allow-scripts allow-same-origin allow-popups allow-forms" style="height:${heightPx}px;" title="${escapeHtml(act.title || "Sandbox Game")}" loading="lazy"></iframe>
          </div>
          <div class="feedback-banner" id="${gameId}_fb" style="margin:10px 14px;"></div>
        </div>
      `;
      const frame = el.querySelector(`#${gameId}_frame`);
      const progPill = el.querySelector(`#${gameId}_prog`);
      const fb = el.querySelector(`#${gameId}_fb`);
      const resetBtn = el.querySelector(`#${gameId}_reset`);

      function mountIframe() {
        if (act.src) frame.src = act.src;
        else if (act.html) frame.srcdoc = act.html;
      }
      mountIframe();
      if (resetBtn) resetBtn.onclick = () => { sfx.click(); mountIframe(); };

      let completedOnce = false;
      function onMsg(ev) {
        if (!frame || !frame.contentWindow || ev.source !== frame.contentWindow) return;
        const msg = ev.data;
        if (!msg || typeof msg !== "object") return;
        if (msg.type === "JJJ_RESIZE" && msg.height) {
          const h = Math.max(240, Math.min(1200, Number(msg.height) || 540));
          frame.style.height = `${h}px`;
        } else if (msg.type === "JJJ_MISSION_STEP") {
          const step = Number(msg.done ?? msg.step ?? msg.stepIndex ?? 1);
          const total = Number(msg.total ?? msg.totalSteps ?? 3);
          if (progPill) progPill.textContent = `🎯 Görev ${step} / ${total}`;
          sfx.correct();
        } else if (msg.type === "JJJ_MISSION_COMPLETE") {
          if (progPill) {
            progPill.className = "tag green";
            progPill.textContent = "✅ Tüm Görevler Tamamlandı!";
          }
          if (fb) {
            fb.className = "feedback-banner show ok";
            fb.innerHTML = `${okPrefix} ${formatMathHtml(act.explanation || "Harika! Etkileşimli görevlerin tamamını başardın!")}`;
          }
          if (!completedOnce) {
            completedOnce = true;
            addRewards(Number(msg.xp || xpReward), Number(msg.coins || coinReward));
            onCorrect();
          }
        }
      }
      if (window._jjjSandboxMsgHandler) window.removeEventListener("message", window._jjjSandboxMsgHandler);
      window._jjjSandboxMsgHandler = onMsg;
      window.addEventListener("message", onMsg);
      if (afterRender) afterRender(el.querySelector(".sandbox-game-wrap"), act);
      return true;
    }

    if (act.type === "matchPairs") {
      const pairs = act.pairs || [];
      function derangementShuffle(arr) {
        if (arr.length < 2) return arr.slice();
        for (let attempt = 0; attempt < 40; attempt++) {
          const cand = shuffleArray(arr);
          if (cand.every((item, idx) => item.id !== arr[idx].id)) return cand;
        }
        return arr.slice(1).concat(arr[0]);
      }
      const rightShuffled = derangementShuffle(pairs);
      const lineColors = ["#2563eb", "#10b981", "#f59e0b", "#7c3aed", "#ec4899", "#06b6d4", "#ea580c"];

      el.innerHTML = `
        <div class="activity-box">
          <div class="activity-header">
            <div class="activity-title">🔗 ${escapeHtml(act.title || "Görsel Eşleştirme Oyunu")}</div>
            <span class="tag green">${escapeHtml(rewardLabel)}</span>
          </div>
          ${act.tts ? tts.renderAudioBar(act.tts) : ""}
          <p style="margin:0 0 8px;font-weight:700;">${formatMathHtml(act.prompt || "Soldaki kartı sağdaki eşinin üzerine sürükle veya tıklayarak çizgiyle birleştir:")}</p>
          <div class="match-stage" id="matchStage">
            <svg class="match-svg-lines" id="matchSvg"></svg>
            <div class="match-grid">
              <div class="match-col" id="matchLeft"></div>
              <div class="match-col" id="matchRight"></div>
            </div>
          </div>
          <div class="feedback-banner" id="fbBox"></div>
        </div>
      `;
      const box = el.querySelector(".activity-box");
      const stage = el.querySelector("#matchStage");
      const svgEl = el.querySelector("#matchSvg");
      const leftCol = el.querySelector("#matchLeft");
      const rightCol = el.querySelector("#matchRight");
      const fb = el.querySelector("#fbBox");
      let selectedLeft = null;
      let selectedRight = null;
      let matchedCount = 0;
      const connectedPairs = [];

      function redrawLines() {
        if (!stage || !svgEl) return;
        function relBox(el, root) {
          let x = 0, y = 0, cur = el;
          while (cur && cur !== root) {
            x += cur.offsetLeft || 0;
            y += cur.offsetTop || 0;
            cur = cur.offsetParent;
          }
          if (cur === root) {
            return { left: x, right: x + el.offsetWidth, top: y, height: el.offsetHeight };
          }
          const er = el.getBoundingClientRect();
          const rr = root.getBoundingClientRect();
          return { left: er.left - rr.left, right: er.right - rr.left, top: er.top - rr.top, height: er.height };
        }
        const sw = Math.max(1, stage.clientWidth || stage.getBoundingClientRect().width);
        const sh = Math.max(1, stage.clientHeight || stage.getBoundingClientRect().height);
        svgEl.setAttribute("viewBox", `0 0 ${sw} ${sh}`);
        svgEl.innerHTML = connectedPairs.map(cp => {
          const lr = relBox(cp.lCard, stage);
          const rr = relBox(cp.rCard, stage);
          const x1 = lr.right;
          const y1 = lr.top + lr.height / 2;
          const x2 = rr.left;
          const y2 = rr.top + rr.height / 2;
          const cx = (x1 + x2) / 2;
          return `
            <path d="M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}" fill="none" stroke="${cp.color}" stroke-width="4" stroke-linecap="round" opacity="0.95"/>
            <circle cx="${x1}" cy="${y1}" r="5.5" fill="${cp.color}"/>
            <circle cx="${x2}" cy="${y2}" r="5.5" fill="${cp.color}"/>
          `;
        }).join("");
      }

      function connectCards(lCard, rCard) {
        if (!lCard || !rCard || lCard.disabled || rCard.disabled) return;
        if (lCard.dataset.pid === rCard.dataset.pid) {
          const col = lineColors[matchedCount % lineColors.length];
          lCard.classList.remove("selected");
          rCard.classList.remove("selected");
          lCard.classList.add("matched");
          rCard.classList.add("matched");
          lCard.style.borderColor = col;
          rCard.style.borderColor = col;
          lCard.disabled = true;
          rCard.disabled = true;
          lCard.draggable = false;
          rCard.draggable = false;
          connectedPairs.push({ lCard, rCard, color: col });
          redrawLines();
          pulseEl(lCard, "anim-pop");
          pulseEl(rCard, "anim-pop");
          setTimeout(redrawLines, 260);
          setTimeout(redrawLines, 520);
          selectedLeft = null;
          selectedRight = null;
          matchedCount++;
          sfx.correct();
          fb.className = "feedback-banner";
          if (matchedCount === pairs.length) {
            fb.className = "feedback-banner show ok";
            fb.innerHTML = `${okPrefix} ${formatMathHtml(act.explanation || "Tüm eşleştirmeleri doğru yaptın!")}`;
            onCorrect();
          }
        } else {
          lCard.classList.remove("selected");
          rCard.classList.remove("selected");
          pulseEl(lCard, "anim-shake");
          pulseEl(rCard, "anim-shake");
          selectedLeft = null;
          selectedRight = null;
          fb.className = "feedback-banner show err";
          fb.textContent = "💡 Bu iki kart eşleşmiyor, tekrar dene!";
          onWrong();
        }
      }

      pairs.forEach(p => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "match-card";
        card.draggable = true;
        card.dataset.pid = p.id;
        card.innerHTML = `<span>${formatMathHtml(p.left)}</span>${p.tts ? tts.renderInlineSpeakBtn(p.tts) : ""}`;
        card.onclick = () => {
          if (card.disabled) return;
          leftCol.querySelectorAll(".match-card").forEach(c => c.classList.remove("selected"));
          card.classList.add("selected");
          selectedLeft = card;
          sfx.click();
          if (selectedRight) connectCards(selectedLeft, selectedRight);
        };
        card.ondragstart = (ev) => { if (!card.disabled) { selectedLeft = card; ev.dataTransfer.setData("text/plain", "L:" + p.id); } };
        card.ondragover = (ev) => { if (!card.disabled) { ev.preventDefault(); card.classList.add("drag-over"); } };
        card.ondragleave = () => card.classList.remove("drag-over");
        card.ondrop = (ev) => { ev.preventDefault(); card.classList.remove("drag-over"); if (selectedRight) connectCards(card, selectedRight); };
        leftCol.appendChild(card);
      });

      rightShuffled.forEach(p => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "match-card";
        card.draggable = true;
        card.dataset.pid = p.id;
        card.innerHTML = `<span>${formatMathHtml(p.right)}</span>`;
        card.onclick = () => {
          if (card.disabled) return;
          rightCol.querySelectorAll(".match-card").forEach(c => c.classList.remove("selected"));
          card.classList.add("selected");
          selectedRight = card;
          sfx.click();
          if (selectedLeft) connectCards(selectedLeft, selectedRight);
        };
        card.ondragstart = (ev) => { if (!card.disabled) { selectedRight = card; ev.dataTransfer.setData("text/plain", "R:" + p.id); } };
        card.ondragover = (ev) => { if (!card.disabled) { ev.preventDefault(); card.classList.add("drag-over"); } };
        card.ondragleave = () => card.classList.remove("drag-over");
        card.ondrop = (ev) => { ev.preventDefault(); card.classList.remove("drag-over"); if (selectedLeft) connectCards(selectedLeft, card); };
        rightCol.appendChild(card);
      });

      window.addEventListener("resize", redrawLines);
      tts.bindAudioBars(el);
      if (afterRender) afterRender(box, act);
      return true;
    }

    if (act.type === "wordOrder") {
      const origWords = act.words || [];
      let poolItems = shuffleArray(origWords.map((w, i) => ({ id: "w_" + i, text: w })));
      // Ensure shuffled order differs when possible
      if (origWords.length > 1 && poolItems.map(x => x.text).join(" ") === origWords.join(" ")) {
        poolItems.reverse();
      }
      let trayIds = [];

      el.innerHTML = `
        <div class="activity-box">
          <div class="activity-header">
            <div class="activity-title">🧩 ${escapeHtml(act.title || "Cümle Kurma / Kelime Sıralama")}</div>
            <span class="tag green">${escapeHtml(rewardLabel)}</span>
          </div>
          ${act.tts ? tts.renderAudioBar(act.tts) : ""}
          <p style="margin:0 0 8px;font-weight:700;">${formatMathHtml(act.prompt || "Kelimelere sırayla tıklayarak doğru cümleyi oluştur:")}</p>
          <div class="word-tray" id="wordTray"><span style="color:var(--text-muted);font-size:0.9rem;">Cümlen burada oluşacak...</span></div>
          <div class="word-pool" id="wordPool"></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="btnCheckOrder">Kontrol Et</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnClearOrder">Temizle</button>
          </div>
          <div class="feedback-banner" id="fbBox"></div>
        </div>
      `;
      const box = el.querySelector(".activity-box");
      const tray = el.querySelector("#wordTray");
      const pool = el.querySelector("#wordPool");
      const fb = el.querySelector("#fbBox");

      function renderOrderUI() {
        if (!trayIds.length) {
          tray.innerHTML = `<span style="color:var(--text-muted);font-size:0.9rem;">Cümlen burada oluşacak...</span>`;
        } else {
          tray.innerHTML = "";
          trayIds.forEach(wid => {
            const item = poolItems.find(x => x.id === wid);
            if (!item) return;
            const b = document.createElement("button");
            b.type = "button";
            b.className = "word-chip in-tray";
            b.textContent = item.text;
            b.onclick = () => {
              trayIds = trayIds.filter(id => id !== wid);
              sfx.click();
              renderOrderUI();
            };
            tray.appendChild(b);
          });
        }
        pool.innerHTML = "";
        poolItems.forEach(item => {
          const used = trayIds.includes(item.id);
          const b = document.createElement("button");
          b.type = "button";
          b.className = "word-chip";
          b.textContent = item.text;
          b.disabled = used;
          b.onclick = () => {
            trayIds.push(item.id);
            sfx.click();
            renderOrderUI();
          };
          pool.appendChild(b);
        });
      }

      const normSentence = s => String(s || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("tr-TR");
      el.querySelector("#btnClearOrder").onclick = () => {
        trayIds = [];
        fb.className = "feedback-banner";
        sfx.click();
        renderOrderUI();
      };
      el.querySelector("#btnCheckOrder").onclick = () => {
        const built = normSentence(trayIds.map(id => (poolItems.find(x => x.id === id) || {}).text).join(" "));
        const targetRaw = String(act.answer || origWords.join(" ")).trim();
        const target = normSentence(targetRaw);
        if (built && target && built === target) {
          pulseEl(tray, "anim-pop");
          fb.className = "feedback-banner show ok";
          fb.innerHTML = `${okPrefix} <strong>${formatMathHtml(escapeHtml(targetRaw))}</strong><br>${formatMathHtml(act.explanation || "")}`;
          onCorrect();
          const sp = act.tts ? tts.normalizeCfg(act.tts) : null;
          if (sp && (sp.text || sp.audioSrc)) {
            setTimeout(() => tts.speak(sp.text, sp.lang, 0.92, sp.audioSrc), 280);
          }
        } else {
          pulseEl(tray, "anim-shake");
          fb.className = "feedback-banner show err";
          fb.innerHTML = `💡 Sıralamayı tekrar kontrol et! ${formatMathHtml(act.hint || "")}`;
          onWrong();
        }
      };

      renderOrderUI();
      tts.bindAudioBars(el);
      if (afterRender) afterRender(box, act);
      return true;
    }

    if (act.type === "fillBlank") {
      const promptHtml = formatMathHtml(act.prompt || "").replace(/___+/g, '<span class="blank-highlight" data-blank-preview="1">___</span>');
      el.innerHTML = `
        <div class="activity-box">
          <div class="activity-header">
            <div class="activity-title">✏️ ${escapeHtml(act.title || "Boşluk Doldurma")}</div>
            <span class="tag green">${escapeHtml(rewardLabel)}</span>
          </div>
          ${act.tts ? tts.renderAudioBar(act.tts) : ""}
          <p style="margin:0 0 10px;font-weight:700;font-size:1.05rem;">${promptHtml}</p>
          ${(act.wordBank && act.wordBank.length) ? `<div class="word-pool" id="bankWrap"></div>` : ""}
          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
            <input type="text" class="text-input" id="blankInp" placeholder="Sonucu yaz veya seç..." style="min-width:230px;" />
            <button type="button" class="btn btn-primary" id="btnCheckBlank">Kontrol Et</button>
          </div>
          <div class="feedback-banner" id="fbBox"></div>
        </div>
      `;
      const box = el.querySelector(".activity-box");
      const inp = el.querySelector("#blankInp");
      const previews = el.querySelectorAll("[data-blank-preview]");
      const fb = el.querySelector("#fbBox");

      function syncPreview() {
        const txt = inp.value.trim() || "___";
        previews.forEach(pr => { pr.textContent = txt; });
      }
      inp.oninput = syncPreview;

      const bankWrap = el.querySelector("#bankWrap");
      if (bankWrap && act.wordBank) {
        act.wordBank.forEach(word => {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "word-chip";
          b.innerHTML = formatMathHtml(escapeHtml(word));
          b.onclick = () => {
            inp.value = word;
            syncPreview();
            sfx.click();
          };
          bankWrap.appendChild(b);
        });
      }

      el.querySelector("#btnCheckBlank").onclick = () => {
        if (checkFillBlankAnswer(inp.value, act)) {
          pulseEl(inp, "anim-pop");
          fb.className = "feedback-banner show ok";
          fb.innerHTML = `${okPrefix} ${formatMathHtml(act.explanation || "")}`;
          onCorrect();
          if (act.tts) {
            const sp = tts.normalizeCfg(act.tts);
            if (sp && (sp.text || sp.audioSrc)) {
              setTimeout(() => tts.speak(sp.text, sp.lang, 0.92, sp.audioSrc), 280);
            }
          }
        } else {
          pulseEl(inp, "anim-shake");
          fb.className = "feedback-banner show err";
          fb.innerHTML = `💡 Tekrar dene! ${formatMathHtml(act.hint || "")}`;
          onWrong();
        }
      };

      tts.bindAudioBars(el);
      if (afterRender) afterRender(box, act);
      return true;
    }

    // ------------------------------------------------------------------------
    // 5. Interactive Two-Stage Crossword (mode: "discovery" | "definition")
    // ------------------------------------------------------------------------
    if (act.type === "crossword") {
      const mode = act.mode === "discovery" ? "discovery" : "definition";
      const rawEntries = Array.isArray(act.entries) ? act.entries : [];
      if (!rawEntries.length) return false;

      const toUpperTr = s => String(s || "").trim().replace(/[\u064B-\u0652\u0670\u0640\s'-]/g, "").toLocaleUpperCase("tr-TR");
      const entries = rawEntries.map((e, idx) => ({
        num: e.num || (idx + 1),
        word: toUpperTr(e.word),
        rawWord: String(e.word || ""),
        dir: e.dir === "down" ? "down" : (e.dir === "across" ? "across" : null),
        row: typeof e.row === "number" ? e.row : null,
        col: typeof e.col === "number" ? e.col : null,
        icon: e.icon || "🔎",
        clue: e.clue || "",
        tts: e.tts || null
      })).filter(e => e.word.length >= 2);
      const isArabicCw = entries.some(e => /[\u0600-\u06FF]/.test(e.word));

      // Deterministic auto-placer if row/col not provided
      const needsLayout = entries.some(e => e.row === null || e.col === null || !e.dir);
      if (needsLayout) {
        const occupied = {};
        const keyOf = (r, c) => `${r},${c}`;
        const canPlace = (word, r, c, dir) => {
          for (let i = 0; i < word.length; i++) {
            const rr = dir === "across" ? r : r + i;
            const cc = dir === "across" ? c + i : c;
            const ch = occupied[keyOf(rr, cc)];
            if (ch && ch !== word[i]) return false;
            if (!ch) {
              // Avoid parallel touching letters
              const adj1 = dir === "across" ? occupied[keyOf(rr - 1, cc)] : occupied[keyOf(rr, cc - 1)];
              const adj2 = dir === "across" ? occupied[keyOf(rr + 1, cc)] : occupied[keyOf(rr, cc + 1)];
              if (adj1 || adj2) return false;
            }
          }
          const beforeR = dir === "across" ? r : r - 1;
          const beforeC = dir === "across" ? c - 1 : c;
          const afterR = dir === "across" ? r : r + word.length;
          const afterC = dir === "across" ? c + word.length : c;
          if (occupied[keyOf(beforeR, beforeC)] || occupied[keyOf(afterR, afterC)]) return false;
          return true;
        };
        const placeWord = (e, r, c, dir) => {
          e.row = r; e.col = c; e.dir = dir;
          for (let i = 0; i < e.word.length; i++) {
            const rr = dir === "across" ? r : r + i;
            const cc = dir === "across" ? c + i : c;
            occupied[keyOf(rr, cc)] = e.word[i];
          }
        };
        // Place first word horizontally at (0,0)
        placeWord(entries[0], 0, 0, "across");
        for (let idx = 1; idx < entries.length; idx++) {
          const e = entries[idx];
          let placed = false;
          outer:
          for (let prevIdx = 0; prevIdx < idx; prevIdx++) {
            const p = entries[prevIdx];
            const tryDir = p.dir === "across" ? "down" : "across";
            for (let pi = 0; pi < p.word.length; pi++) {
              for (let ei = 0; ei < e.word.length; ei++) {
                if (p.word[pi] === e.word[ei]) {
                  const pr = p.dir === "across" ? p.row : p.row + pi;
                  const pc = p.dir === "across" ? p.col + pi : p.col;
                  const sr = tryDir === "across" ? pr : pr - ei;
                  const sc = tryDir === "across" ? pc - ei : pc;
                  if (canPlace(e.word, sr, sc, tryDir)) {
                    placeWord(e, sr, sc, tryDir);
                    placed = true;
                    break outer;
                  }
                }
              }
            }
          }
          if (!placed) {
            const maxR = Math.max(...entries.slice(0, idx).map(x => x.dir === "down" ? x.row + x.word.length : x.row + 1));
            placeWord(e, maxR + 1, 0, "across");
          }
        }
      }

      // Normalize coordinates to 0-based
      let minR = Infinity, minC = Infinity, maxR = -Infinity, maxC = -Infinity;
      entries.forEach(e => {
        for (let i = 0; i < e.word.length; i++) {
          const rr = e.dir === "across" ? e.row : e.row + i;
          const cc = e.dir === "across" ? e.col + i : e.col;
          minR = Math.min(minR, rr); minC = Math.min(minC, cc);
          maxR = Math.max(maxR, rr); maxC = Math.max(maxC, cc);
        }
      });
      entries.forEach(e => { e.row -= minR; e.col -= minC; });
      const rowsCount = maxR - minR + 1;
      const colsCount = maxC - minC + 1;

      const cellMap = {};
      entries.forEach((e, eIdx) => {
        for (let i = 0; i < e.word.length; i++) {
          const r = e.dir === "across" ? e.row : e.row + i;
          const c = e.dir === "across" ? e.col + i : e.col;
          const k = `${r},${c}`;
          if (!cellMap[k]) cellMap[k] = { r, c, ch: e.word[i], nums: [], owners: [] };
          if (i === 0 && !cellMap[k].nums.includes(e.num)) cellMap[k].nums.push(e.num);
          cellMap[k].owners.push({ eIdx, pos: i, dir: e.dir });
        }
      });

      const modeBadge = mode === "discovery"
        ? `<span class="tag amber">✨ 1. Aşama: Keşif Bulmacası (Kelime Kutusu Açık)</span>`
        : `<span class="tag purple">🧠 2. Aşama: Kavram Avcısı (Tanımdan Bul!)</span>`;

      const wordBankHtml = mode === "discovery" ? `
        <div class="cw-wordbank">
          <div style="width:100%;font-size:0.84rem;font-weight:800;color:var(--primary);">📚 Yeni Kavramlar Kutusu (Seç ve bulmacaya yerleştir):</div>
          ${shuffleArray(entries).map(e => `<span style="display:inline-flex;align-items:center;gap:4px;"><button type="button" class="word-chip" data-cw-bank="${escapeHtml(e.word)}">${e.icon} ${formatMathHtml(escapeHtml(e.rawWord))}</button>${e.tts ? tts.renderInlineSpeakBtn(e.tts) : ""}</span>`).join("")}
        </div>` : "";

      let gridCellsHtml = "";
      for (let r = 0; r < rowsCount; r++) {
        for (let c = 0; c < colsCount; c++) {
          const info = cellMap[`${r},${c}`];
          if (!info) {
            gridCellsHtml += `<div class="cw-cell"></div>`;
          } else {
            const numTag = info.nums.length ? `<span class="cw-cell-num">${info.nums.join("/")}</span>` : "";
            const isFirstDiscovery = mode === "discovery" && info.owners.some(o => o.pos === 0);
            const preVal = isFirstDiscovery ? info.ch : "";
            gridCellsHtml += `
              <div class="cw-cell active-cell" data-r="${r}" data-c="${c}">
                ${numTag}
                <input type="text" maxlength="1" class="cw-input" data-r="${r}" data-c="${c}" value="${escapeHtml(preVal)}" aria-label="Satır ${r + 1} Sütun ${c + 1}" />
              </div>`;
          }
        }
      }

      const cluesHtml = entries.map((e, eIdx) => {
        const dirIcon = e.dir === "across" ? "➡️ Yatay" : "⬇️ Dikey";
        return `
          <button type="button" class="cw-clue-item" data-cw-clue="${eIdx}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:2px;">
              <strong>${e.num}. ${dirIcon} (${e.word.length} harf)</strong>
              <span>${e.icon}</span>
            </div>
            <div style="font-size:0.86rem;color:var(--text-muted);">${formatMathHtml(e.clue)}</div>
          </button>`;
      }).join("");

      el.innerHTML = `
        <div class="activity-box">
          <div class="activity-header">
            <div class="activity-title">🧩 ${escapeHtml(act.title || "Etkileşimli Kavram Bulmacası")}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">${modeBadge}<span class="tag green">${escapeHtml(rewardLabel)}</span></div>
          </div>
          <p style="margin:0 0 10px;font-weight:700;">${formatMathHtml(act.prompt || (mode === "discovery" ? "Yeni kavramları keşfet ve bulmacaya yerleştir!" : "Tanımları oku ve doğru bilimsel kavramı bulmacaya yaz!"))}</p>
          ${wordBankHtml}
          <div class="cw-layout">
            <div class="cw-grid-wrap">
              <div class="cw-grid ${isArabicCw ? "ar-rtl" : ""}" ${isArabicCw ? 'dir="rtl"' : ""} style="grid-template-columns:repeat(${colsCount}, 38px);">${gridCellsHtml}</div>
            </div>
            <div class="cw-clues-box">${cluesHtml}</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
            <button type="button" class="btn btn-primary btn-sm" id="btnCheckCw">✅ Bulmacayı Kontrol Et</button>
            <button type="button" class="btn btn-outline btn-sm" id="btnHintCw">💡 1 Harf İpucu Aç</button>
          </div>
          <div class="feedback-banner" id="fbBox"></div>
        </div>
      `;

      const box = el.querySelector(".activity-box");
      const fb = el.querySelector("#fbBox");
      let activeEntryIdx = 0;

      function focusEntry(eIdx, focusFirstEmpty = true) {
        activeEntryIdx = eIdx;
        const e = entries[eIdx];
        el.querySelectorAll(".cw-cell.active-cell").forEach(c => c.classList.remove("focused-word"));
        el.querySelectorAll(".cw-clue-item").forEach(b => b.classList.toggle("selected", Number(b.dataset.cwClue) === eIdx));
        let targetInp = null;
        for (let i = 0; i < e.word.length; i++) {
          const r = e.dir === "across" ? e.row : e.row + i;
          const c = e.dir === "across" ? e.col + i : e.col;
          const cell = el.querySelector(`.cw-cell[data-r="${r}"][data-c="${c}"]`);
          const inp = el.querySelector(`.cw-input[data-r="${r}"][data-c="${c}"]`);
          if (cell) cell.classList.add("focused-word");
          if (inp && !targetInp && (!focusFirstEmpty || !inp.value.trim())) targetInp = inp;
        }
        if (!targetInp) {
          targetInp = el.querySelector(`.cw-input[data-r="${e.row}"][data-c="${e.col}"]`);
        }
        if (targetInp) targetInp.focus();
      }

      el.querySelectorAll(".cw-clue-item").forEach(btn => {
        btn.onclick = () => { sfx.click(); focusEntry(Number(btn.dataset.cwClue), true); };
      });

      // Discovery word-bank quick fill helper (fills the selected clue if length matches, or highlights matching length!)
      el.querySelectorAll("[data-cw-bank]").forEach(btn => {
        btn.onclick = () => {
          const w = btn.dataset.cwBank;
          const e = entries[activeEntryIdx];
          if (e && e.word.length === w.length) {
            for (let i = 0; i < w.length; i++) {
              const r = e.dir === "across" ? e.row : e.row + i;
              const c = e.dir === "across" ? e.col + i : e.col;
              const inp = el.querySelector(`.cw-input[data-r="${r}"][data-c="${c}"]`);
              if (inp) inp.value = w[i];
            }
            sfx.click();
          } else {
            fb.className = "feedback-banner show err";
            fb.textContent = `💡 "${btn.textContent.trim()}" kelimesi ${w.length} harfli; önce ${w.length} harfli bir ipucu satırı seç!`;
            sfx.click();
          }
        };
      });

      el.querySelectorAll(".cw-input").forEach(inp => {
        inp.onfocus = () => {
          const r = Number(inp.dataset.r), c = Number(inp.dataset.c);
          const info = cellMap[`${r},${c}`];
          if (info && info.owners.length && !info.owners.some(o => o.eIdx === activeEntryIdx)) {
            focusEntry(info.owners[0].eIdx, false);
          }
        };
        inp.oninput = () => {
          const val = toUpperTr(inp.value).slice(-1);
          inp.value = val;
          const e = entries[activeEntryIdx];
          if (val && e) {
            const r = Number(inp.dataset.r), c = Number(inp.dataset.c);
            const nr = e.dir === "across" ? r : r + 1;
            const nc = e.dir === "across" ? c + 1 : c;
            const nextInp = el.querySelector(`.cw-input[data-r="${nr}"][data-c="${nc}"]`);
            if (nextInp) nextInp.focus();
          }
        };
        inp.onkeydown = (ev) => {
          if (ev.key === "Backspace" && !inp.value) {
            const e = entries[activeEntryIdx];
            if (e) {
              const r = Number(inp.dataset.r), c = Number(inp.dataset.c);
              const pr = e.dir === "across" ? r : r - 1;
              const pc = e.dir === "across" ? c - 1 : c;
              const prevInp = el.querySelector(`.cw-input[data-r="${pr}"][data-c="${pc}"]`);
              if (prevInp) { prevInp.focus(); prevInp.value = ""; }
            }
          }
        };
      });

      el.querySelector("#btnHintCw").onclick = () => {
        const e = entries[activeEntryIdx];
        if (!e) return;
        for (let i = 0; i < e.word.length; i++) {
          const r = e.dir === "across" ? e.row : e.row + i;
          const c = e.dir === "across" ? e.col + i : e.col;
          const inp = el.querySelector(`.cw-input[data-r="${r}"][data-c="${c}"]`);
          if (inp && toUpperTr(inp.value) !== e.word[i]) {
            inp.value = e.word[i];
            const cell = el.querySelector(`.cw-cell[data-r="${r}"][data-c="${c}"]`);
            if (cell) pulseEl(cell, "anim-pop");
            sfx.click();
            return;
          }
        }
      };

      el.querySelector("#btnCheckCw").onclick = () => {
        let totalCells = 0, correctCells = 0;
        Object.keys(cellMap).forEach(k => {
          const info = cellMap[k];
          totalCells++;
          const cell = el.querySelector(`.cw-cell[data-r="${info.r}"][data-c="${info.c}"]`);
          const inp = el.querySelector(`.cw-input[data-r="${info.r}"][data-c="${info.c}"]`);
          cell.classList.remove("ok-cell", "err-cell");
          if (inp && toUpperTr(inp.value) === info.ch) {
            correctCells++;
            cell.classList.add("ok-cell");
          } else {
            cell.classList.add("err-cell");
          }
        });
        entries.forEach((e, eIdx) => {
          let wordOk = true;
          for (let i = 0; i < e.word.length; i++) {
            const r = e.dir === "across" ? e.row : e.row + i;
            const c = e.dir === "across" ? e.col + i : e.col;
            const inp = el.querySelector(`.cw-input[data-r="${r}"][data-c="${c}"]`);
            if (!inp || toUpperTr(inp.value) !== e.word[i]) wordOk = false;
          }
          const clueBtn = el.querySelector(`.cw-clue-item[data-cw-clue="${eIdx}"]`);
          if (clueBtn) clueBtn.classList.toggle("solved", wordOk);
        });

        if (correctCells === totalCells) {
          fb.className = "feedback-banner show ok";
          fb.innerHTML = `${okPrefix} ${formatMathHtml(act.explanation || "Tüm kavramları çapraz bulmacada kusursuz çözdün!")}`;
          onCorrect();
        } else {
          fb.className = "feedback-banner show err";
          fb.innerHTML = `💡 ${correctCells}/${totalCells} harf doğru! Kırmızı kutucukları gözden geçir veya "1 Harf İpucu Aç" butonunu kullan.`;
          onWrong();
        }
      };

      focusEntry(0, false);
      tts.bindAudioBars(el);
      if (afterRender) afterRender(box, act);
      return true;
    }

    // ------------------------------------------------------------------------
    // 6. Two-Stage Concept Puzzle & Secret Password (mode: "discovery" | "definition")
    // ------------------------------------------------------------------------
    if (act.type === "conceptPuzzle") {
      const mode = act.mode === "discovery" ? "discovery" : "definition";
      const items = Array.isArray(act.items) ? act.items : [];
      if (!items.length) return false;
      const toUpperTr = s => String(s || "").trim().replace(/[\u064B-\u0652\u0670\u0640\s'-]/g, "").toLocaleUpperCase("tr-TR");
      const parsedItems = items.map((it, idx) => {
        const w = toUpperTr(it.word);
        const keyIdx = Math.max(0, Math.min(w.length - 1, Number(it.keyIndex || 0)));
        return { idx, word: w, rawWord: String(it.word || ""), icon: it.icon || "🧩", clue: it.clue || "", keyIdx, tts: it.tts || null };
      });
      const isArabicCp = parsedItems.some(it => /[\u0600-\u06FF]/.test(it.word));
      const secretLetters = parsedItems.map(it => it.word[it.keyIdx]);
      const solvedSet = new Set();

      const modeBadge = mode === "discovery"
        ? `<span class="tag amber">✨ 1. Aşama: Kavram Keşif Yapbozu</span>`
        : `<span class="tag purple">🔐 2. Aşama: Tanımdan Şifre Çöz!</span>`;

      el.innerHTML = `
        <div class="activity-box">
          <div class="activity-header">
            <div class="activity-title">🎲 ${escapeHtml(act.title || "Kavram Yapbozu ve Gizli Şifre")}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">${modeBadge}<span class="tag green">${escapeHtml(rewardLabel)}</span></div>
          </div>
          <p style="margin:0 0 12px;font-weight:700;">${formatMathHtml(act.prompt || (mode === "discovery" ? "Harf taşlarına tıklayarak yeni kavramları birleştir!" : "Her bilimsel tanımı oku, harfleri doğru dizerek ünitenin gizli şifresini aç!"))}</p>
          <div id="cpList"></div>
          <div class="cp-secret-banner">
            <div>🔐 Ünitenin Altın Kavram Şifresi (${parsedItems.length} Parça):</div>
            <div class="cp-secret-letters" id="cpSecretWrap">
              ${secretLetters.map((_, i) => `<span class="cp-secret-box" data-sec="${i}">?</span>`).join("")}
            </div>
          </div>
          <div class="feedback-banner" id="fbBox"></div>
        </div>
      `;

      const box = el.querySelector(".activity-box");
      const listEl = el.querySelector("#cpList");
      const fb = el.querySelector("#fbBox");

      parsedItems.forEach(item => {
        const card = document.createElement("div");
        card.className = "cp-card";
        const tiles = shuffleArray(item.word.split("").map((ch, ti) => ({ id: `t_${item.idx}_${ti}`, ch })));
        if (tiles.map(t => t.ch).join("") === item.word && tiles.length > 1) tiles.reverse();
        let chosen = [];

        const scaffoldHtml = mode === "discovery"
          ? `<span class="tag" style="margin-left:6px;">İlk Harf: <strong>${escapeHtml(item.word[0])}</strong> • ${item.word.length} Harf</span>`
          : `<span class="tag purple" style="margin-left:6px;">${item.word.length} Harf</span>`;

        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <div><strong>${item.icon} Kavram ${item.idx + 1}:</strong> ${formatMathHtml(item.clue)}${scaffoldHtml}</div>
            ${mode === "discovery" ? `<button type="button" class="btn btn-outline btn-sm" data-peek="1">👁️ Terimi Gör</button>` : `<button type="button" class="btn btn-outline btn-sm" data-hint="1">💡 1 Harf</button>`}
          </div>
          <div class="cp-slots ${isArabicCp ? "ar-rtl" : ""}" ${isArabicCp ? 'dir="rtl"' : ""} data-slots="1"></div>
          <div class="word-pool ${isArabicCp ? "ar-rtl" : ""}" ${isArabicCp ? 'dir="rtl"' : ""} data-pool="1" style="margin-bottom:4px;"></div>
          <div class="feedback-banner" data-localfb="1"></div>
        `;
        listEl.appendChild(card);

        const slotsEl = card.querySelector("[data-slots]");
        const poolEl = card.querySelector("[data-pool]");
        const lfb = card.querySelector("[data-localfb]");

        function redraw() {
          slotsEl.innerHTML = "";
          for (let s = 0; s < item.word.length; s++) {
            const tile = chosen[s];
            const sb = document.createElement("button");
            sb.type = "button";
            sb.className = "cp-slot" + (tile ? " filled" : "") + (s === item.keyIdx ? " key-letter" : "");
            sb.textContent = tile ? tile.ch : (s === item.keyIdx ? "★" : "_");
            sb.disabled = solvedSet.has(item.idx) || !tile;
            sb.onclick = () => {
              chosen = chosen.filter(x => x.id !== tile.id);
              sfx.click();
              redraw();
            };
            slotsEl.appendChild(sb);
          }

          poolEl.innerHTML = "";
          tiles.forEach(t => {
            const used = chosen.some(x => x.id === t.id);
            const pb = document.createElement("button");
            pb.type = "button";
            pb.className = "word-chip";
            pb.textContent = t.ch;
            pb.disabled = solvedSet.has(item.idx) || used;
            pb.onclick = () => {
              chosen.push(t);
              sfx.click();
              redraw();
              if (chosen.length === item.word.length) {
                const built = chosen.map(x => x.ch).join("");
                if (built === item.word) {
                  solvedSet.add(item.idx);
                  card.classList.add("solved");
                  pulseEl(card, "anim-pop");
                  lfb.className = "feedback-banner show ok";
                  lfb.innerHTML = `✅ <strong>${escapeHtml(item.rawWord)}</strong> açıldı! (★ Şifre Harfi: <strong>${escapeHtml(item.word[item.keyIdx])}</strong>)`;
                  const secBox = el.querySelector(`[data-sec="${item.idx}"]`);
                  if (secBox) {
                    secBox.textContent = item.word[item.keyIdx];
                    secBox.classList.add("unlocked");
                    pulseEl(secBox, "anim-pop");
                  }
                  redraw();
                  if (solvedSet.size === parsedItems.length) {
                    fb.className = "feedback-banner show ok";
                    fb.innerHTML = `${okPrefix} 🔐 Şifre çözüldü: <strong>${escapeHtml(secretLetters.join(""))}</strong> — ${formatMathHtml(act.explanation || "Tüm kavram yapbozlarını tamamladın!")}`;
                    onCorrect();
                  } else {
                    sfx.correct();
                  }
                } else {
                  pulseEl(slotsEl, "anim-shake");
                  lfb.className = "feedback-banner show err";
                  lfb.textContent = "💡 Harflerin sırası tam olmadı, tekrar dene!";
                  onWrong();
                  setTimeout(() => { chosen = []; redraw(); }, 650);
                }
              }
            };
            poolEl.appendChild(pb);
          });
        }

        const peekBtn = card.querySelector("[data-peek]");
        if (peekBtn) {
          peekBtn.onclick = () => {
            lfb.className = "feedback-banner show ok";
            lfb.innerHTML = `🔎 Yeni Terim: <strong>${escapeHtml(item.rawWord)}</strong> — Şimdi harflerini diz!`;
            sfx.click();
          };
        }
        const hintBtn = card.querySelector("[data-hint]");
        if (hintBtn) {
          hintBtn.onclick = () => {
            if (solvedSet.has(item.idx)) return;
            const nextPos = chosen.length;
            if (nextPos < item.word.length) {
              const neededCh = item.word[nextPos];
              const matchTile = tiles.find(t => t.ch === neededCh && !chosen.some(c => c.id === t.id));
              if (matchTile) {
                chosen.push(matchTile);
                sfx.click();
                redraw();
              }
            }
          };
        }
        redraw();
      });

      tts.bindAudioBars(el);
      if (afterRender) afterRender(box, act);
      return true;
    }

    return false;
  }

  // 3. Turkish-Safe, Arabic-Aware Name, Text & Numeric Normalizers
  function isSafeName(name) {
    if (!name || typeof name !== "string") return false;
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 60) return false;
    return /^[A-Za-z0-9ÇçĞğİıÖöŞşÜü\s'._-]+$/.test(trimmed);
  }

  function stripArabicDiacritics(s) {
    return String(s || "").replace(/[\u064B-\u0652\u0670\u0640]/g, "");
  }

  function checkFillBlankAnswer(userRaw, act) {
    const normTr = s => String(s || "").trim().replace(/[’‘`]/g, "'").replace(/\s+/g, " ").toLocaleLowerCase("tr-TR");
    const userVal = normTr(userRaw);
    if (!userVal) return false;
    const rawAns = Array.isArray(act.answer) ? act.answer : [act.answer];
    const accepted = rawAns.filter(x => x !== null && x !== undefined).map(normTr);
    if (accepted.includes(userVal)) return true;

    // Arapça kelime sorularında (hareke ayırt etme sorusu değilse) harekesiz klavye girişini de kabul et
    const hasArabic = accepted.some(a => /[\u0600-\u06FF]/.test(a));
    if (hasArabic) {
      const bank = Array.isArray(act.wordBank) ? act.wordBank : [];
      const bankStripped = bank.map(w => stripArabicDiacritics(normTr(w)));
      const isHarakatDiscrimination = bank.length > 1 && new Set(bankStripped).size < bank.length;
      if (!isHarakatDiscrimination) {
        const userStripped = stripArabicDiacritics(userVal);
        if (userStripped && accepted.some(a => stripArabicDiacritics(a) === userStripped)) {
          return true;
        }
      }
    }
    return false;
  }

  function normalizeNumericText(val) {
    if (val === null || val === undefined) return "";
    let s = String(val).trim();
    // Arabic-Indic & Persian digits -> ASCII
    const map = { "٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9",
                  "۰":"0","۱":"1","۲":"2","۳":"3","۴":"4","۵":"5","۶":"6","۷":"7","۸":"8","۹":"9" };
    s = s.replace(/[٠-٩۰-۹]/g, ch => map[ch] || ch);
    s = s.replace(/[−–—]/g, "-");
    s = s.replace(/\s+/g, "");
    // Hem nokta (binlik) hem virgül (ondalık) varsa: 12.450,75 -> 12450.75
    if (s.includes(".") && s.includes(",")) {
      s = s.replace(/\./g, "").replace(/,/g, ".");
    } else if (s.includes(",")) {
      // Türkçe ondalık virgül -> nokta
      s = s.replace(/,/g, ".");
    } else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) {
      // Türkçe binlik nokta ayracı: 12.450 -> 12450
      s = s.replace(/\./g, "");
    }
    return s;
  }

  function parseNumericAnswer(val) {
    const s = normalizeNumericText(val);
    if (!s) return NaN;
    if (s.includes("/")) {
      const [a, b] = s.split("/").map(Number);
      return (b && !isNaN(a) && !isNaN(b)) ? a / b : NaN;
    }
    return Number(s);
  }

  function isNumericMatch(rawVal, targetAns, tolerance = 0.01) {
    const target = Number(targetAns);
    const tol = Number(tolerance) || 0.01;
    const parsed = parseNumericAnswer(rawVal);
    if (!isNaN(parsed) && Math.abs(parsed - target) <= tol) return true;
    // Ek güvenlik: ondalık noktayla 3 basamak yazılmışsa (ör. 1.250 = 1.25) hedef gerçekten küçük ondalıksa eşleştir
    if (Math.abs(target) < 100 && rawVal !== null && rawVal !== undefined) {
      const directFloat = Number(String(rawVal).trim().replace(/\s+/g, ""));
      if (!isNaN(directFloat) && Math.abs(directFloat - target) <= tol) return true;
    }
    return false;
  }

  // Unicode-safe Math/Physics & Arabic BiDi Formatter
  function renderKatexSafe(tex, displayMode = false) {
    if (typeof window !== "undefined" && window.katex && typeof window.katex.renderToString === "function") {
      try {
        return window.katex.renderToString(String(tex).trim(), {
          displayMode: !!displayMode,
          throwOnError: false,
          strict: false
        });
      } catch (e) {}
    }
    return escapeHtml(tex);
  }

  function formatMathHtml(raw) {
    if (!raw) return "";
    let s = String(raw);
    s = s.replace(/`([^`<]+)`/g, "<code>$1</code>");
    if (typeof window !== "undefined" && window.JJJSvgRadicals && typeof window.JJJSvgRadicals.replaceTokens === "function") {
      s = window.JJJSvgRadicals.replaceTokens(s);
    }
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => renderKatexSafe(tex, true));
    s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => renderKatexSafe(tex, false));
    s = s.replace(/(?<!\\)\$([^$\n]+?)\$/g, (full, tex) => {
      if (/<\/?[a-zA-Z][a-zA-Z0-9]*\b[^>]*>/.test(tex)) return full;
      const cleanTex = tex.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
      return renderKatexSafe(cleanTex, false);
    });

    const parts = s.split(/(<span class="katex[\s\S]*?<\/span>|<svg[\s\S]*?<\/svg>|<bdi[\s\S]*?<\/bdi>|<code[\s\S]*?<\/code>|<[^>]+>)/gi);
    s = parts.map(part => {
      if (!part || part.startsWith("<")) return part;
      let out = part;
      out = out.replace(/sqrt\[(\d+)\]\(([^)]+)\)/gi, (_, n, expr) => renderKatexSafe(`\\sqrt[${n}]{${expr}}`, false));
      out = out.replace(/(?:sqrt|√)\(([^)]+)\)/gi, (_, expr) => renderKatexSafe(`\\sqrt{${expr}}`, false));
      out = out.replace(/√([A-Za-z0-9]+)/g, (_, expr) => renderKatexSafe(`\\sqrt{${expr}}`, false));
      out = out.replace(/\[(\d+)\/(\d+)\]/g, (_, a, b) => renderKatexSafe(`\\frac{${a}}{${b}}`, false));
      out = out.replace(/(^|[^\/\dA-Za-z_])(\d{1,2})\/(\d{1,2})(?![\/\dA-Za-z_])/g, (_, pre, a, b) => `${pre}${renderKatexSafe(`\\frac{${a}}{${b}}`, false)}`);
      out = out.replace(/([A-Za-z0-9\)]+)\^\{([^}]+)\}/g, (_, base, exp) => renderKatexSafe(`${base}^{${exp}}`, false));
      out = out.replace(/([A-Za-z0-9\)]+)\^(-?[A-Za-z0-9]+)/g, (_, base, exp) => renderKatexSafe(`${base}^{${exp}}`, false));
      out = out.replace(/(^|[^A-Za-z0-9_ωθαμΔτ])([A-Za-zωθαμΔτ])_([A-Za-z0-9]+)/g, "$1$2<sub>$3</sub>");
      out = out.replace(/(?:___+\s*)?[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF](?:[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u064B-\u0652\u0670\u0640\s،؛؟ـ]|___+)*(?:\s*___+)?/g, m => {
        const leadSpace = m.match(/^\s*/)[0];
        const trailSpace = m.match(/\s*$/)[0];
        const core = m.trim();
        return `${leadSpace}<bdi dir="rtl" class="ar-rtl" lang="ar">${core}</bdi>${trailSpace}`;
      });
      return out;
    }).join("");
    return s;
  }

  // 4. Student Profile, Avatar, XP, Coins, Parent PIN & Virtual Shop
  function generateRandomPin() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function defaultProfile() {
    return {
      studentId: "STD-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
      pin: generateRandomPin(),
      pinCustom: false,
      name: "",
      grade: "4",
      avatarId: "av_astronaut",
      xp: 0,
      coins: 50, // Hoş geldin hediyesi 50 Altın!
      streak: 1,
      ownedItems: [],
      equipped: { frame: null, title: null, companion: null, theme: "default" },
      progress: {} // { "G4-ING-U1": { LESSON: {...}, PRACTICE: {...}, QUIZ: {...} } }
    };
  }

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = defaultProfile();
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh)); } catch (e) {}
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const merged = Object.assign(defaultProfile(), parsed);
      if (!/^\d{4}$/.test(String(merged.pin || ""))) {
        merged.pin = generateRandomPin();
      }
      if (!raw.includes('"pin"')) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(merged)); } catch (e) {}
      }
      return merged;
    } catch (e) {
      return defaultProfile();
    }
  }

  function saveProfile(p) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch (e) {}
    applyTheme(p);
    return p;
  }

  const THEME_STORAGE_KEY = "jjj_color_theme";
  const UI_STYLE_KEY = "jjj_ui_style";

  function getUiStyle() {
    try { return localStorage.getItem(UI_STYLE_KEY) === "pro" ? "pro" : "adventure"; } catch (e) { return "adventure"; }
  }

  function toggleUiStyle() {
    const next = getUiStyle() === "pro" ? "adventure" : "pro";
    try { localStorage.setItem(UI_STYLE_KEY, next); } catch (e) {}
    applyTheme();
    return next;
  }

  function getLevelInfo(xpVal) {
    const xp = Math.max(0, Number(xpVal) || 0);
    const step = 250;
    const level = Math.floor(xp / step) + 1;
    const inLevelXp = xp % step;
    const pct = Math.round((inLevelXp / step) * 100);
    const ranks = [
      "Yeni Gezgin", "Meraklı Araştırmacı", "Bilgi Avcısı", "Zihin Ustası",
      "Akademi Yıldızı", "Bilim Elçisi", "Strateji Dehası", "Efsanevi Bilge"
    ];
    const rank = ranks[Math.min(ranks.length - 1, Math.floor((level - 1) / 3))];
    return { level, inLevelXp, step, pct, rank };
  }

  function getDailyGoalState() {
    const today = new Date().toISOString().slice(0, 10);
    const key = "jjj_daily_goal_" + today;
    let count = 0, bonusClaimed = false;
    try {
      const raw = JSON.parse(localStorage.getItem(key) || "{}");
      count = Number(raw.count || 0);
      bonusClaimed = !!raw.bonusClaimed;
    } catch (e) {}
    return { today, key, count, target: 5, bonusClaimed, pct: Math.min(100, Math.round((count / 5) * 100)) };
  }

  function recordDailyGoalStep() {
    const st = getDailyGoalState();
    st.count += 1;
    let justCompleted = false;
    if (st.count >= st.target && !st.bonusClaimed) {
      st.bonusClaimed = true;
      justCompleted = true;
    }
    try { localStorage.setItem(st.key, JSON.stringify({ count: st.count, bonusClaimed: st.bonusClaimed })); } catch (e) {}
    return { ...st, justCompleted };
  }

  function maybeSpawnMysteryChest() {
    if (typeof document === "undefined" || document.getElementById("jjjMysteryChest")) return;
    sessionSolvedSteps += 1;
    if (sessionSolvedSteps % 5 !== 0) return;
    const chest = document.createElement("button");
    chest.type = "button";
    chest.id = "jjjMysteryChest";
    chest.className = "mystery-chest-fab";
    chest.innerHTML = `<span class="mc-icon">🎁</span><span><strong>Sürpriz Sandık!</strong><br><small>Tıkla &amp; Ödülü Aç</small></span>`;
    chest.onclick = () => {
      chest.remove();
      const bonusCoins = 20 + Math.floor(Math.random() * 26); // 20..45 coins
      const bonusXp = 35;
      sfx.fanfare();
      fireConfetti(55);
      const p = loadProfile();
      p.xp = (p.xp || 0) + bonusXp;
      p.coins = (p.coins || 0) + bonusCoins;
      saveProfile(p);
      spawnFloatingReward(bonusXp, bonusCoins);
      renderTopbarHUD();
      showMascotCheer(`🎁 Hazine Sandığı Açıldı! +${bonusXp} XP ve +${bonusCoins} Altın 🪙 kazandın!`);
    };
    document.body.appendChild(chest);
    setTimeout(() => { if (chest.parentNode) chest.remove(); }, 18000);
  }

  function getDarkMode() {
    try { return localStorage.getItem(THEME_STORAGE_KEY) === "dark"; } catch (e) { return false; }
  }

  function setDarkMode(isDark) {
    try { localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light"); } catch (e) {}
    applyTheme();
  }

  function toggleDarkMode() {
    setDarkMode(!getDarkMode());
    return getDarkMode();
  }

  // 6 x 100% Original Copyright-Safe Vector SVG Avatars (Rounded Sci-Fi Lab Heroes)
  const SVG_AVATARS = [
    {
      id: "av_astronaut", name: "Yıldız Kâşifi", bg: "linear-gradient(135deg,#3b82f6,#1d4ed8)",
      svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#2563eb"/><line x1="32" y1="7" x2="32" y2="14" stroke="#fde047" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="6" r="3" fill="#fde047"/><rect x="16" y="16" width="32" height="28" rx="14" fill="#f8fafc" stroke="#93c5fd" stroke-width="2"/><rect x="21" y="22" width="22" height="16" rx="8" fill="#0f172a"/><circle cx="28" cy="30" r="2.6" fill="#38bdf8"/><circle cx="36" cy="30" r="2.6" fill="#38bdf8"/><path d="M26 25 Q32 23 38 25" stroke="#7dd3fc" stroke-width="1.5" fill="none" stroke-linecap="round"/><rect x="20" y="44" width="24" height="14" rx="7" fill="#e2e8f0"/><circle cx="32" cy="51" r="3.5" fill="#f59e0b"/></svg>`
    },
    {
      id: "av_robot", name: "Akıllı Robot", bg: "linear-gradient(135deg,#06b6d4,#0e7490)",
      svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#0891b2"/><line x1="32" y1="6" x2="32" y2="14" stroke="#a5f3fc" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="6" r="3.5" fill="#38bdf8"/><rect x="15" y="15" width="34" height="28" rx="10" fill="#f1f5f9" stroke="#67e8f9" stroke-width="2"/><rect x="20" y="21" width="24" height="14" rx="6" fill="#0f172a"/><circle cx="27" cy="28" r="3" fill="#22d3ee"/><circle cx="37" cy="28" r="3" fill="#22d3ee"/><rect x="26" y="38" width="12" height="3" rx="1.5" fill="#0284c7"/><rect x="21" y="45" width="22" height="13" rx="6" fill="#cbd5e1"/><circle cx="32" cy="51.5" r="3" fill="#10b981"/></svg>`
    },
    {
      id: "av_guardian", name: "Işık Muhafızı", bg: "linear-gradient(135deg,#8b5cf6,#6d28d9)",
      svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#7c3aed"/><path d="M18 28 Q32 8 46 28 L44 43 Q32 49 20 43 Z" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/><polygon points="32,14 35,20 41,21 36,25 37,31 32,28 27,31 28,25 23,21 29,20" fill="#f59e0b"/><rect x="21" y="28" width="22" height="10" rx="5" fill="#1e1b4b"/><circle cx="27.5" cy="33" r="2.2" fill="#c084fc"/><circle cx="36.5" cy="33" r="2.2" fill="#c084fc"/><path d="M18 46 Q32 42 46 46 L48 58 L16 58 Z" fill="#5b21b6"/></svg>`
    },
    {
      id: "av_inventor", name: "Mucit Mühendis", bg: "linear-gradient(135deg,#f59e0b,#d97706)",
      svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#d97706"/><circle cx="32" cy="31" r="15" fill="#fde68a"/><path d="M17 27 Q32 10 47 27 Z" fill="#78350f"/><rect x="17" y="25" width="30" height="8" rx="4" fill="#92400e"/><circle cx="25" cy="29" r="5" fill="#bae6fd" stroke="#fbbf24" stroke-width="2"/><circle cx="39" cy="29" r="5" fill="#bae6fd" stroke="#fbbf24" stroke-width="2"/><path d="M27 39 Q32 43 37 39" stroke="#78350f" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="20" y="45" width="24" height="13" rx="6" fill="#0f766e"/><circle cx="32" cy="51.5" r="2.8" fill="#fde047"/></svg>`
    },
    {
      id: "av_pilot", name: "Gökyüzü Pilotu", bg: "linear-gradient(135deg,#10b981,#047857)",
      svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#059669"/><rect x="16" y="16" width="32" height="27" rx="13" fill="#0f172a" stroke="#6ee7b7" stroke-width="2"/><path d="M18 27 Q32 20 46 27 L45 34 Q32 39 19 34 Z" fill="#34d399"/><path d="M22 28 Q32 24 42 28" stroke="#ecfdf5" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M20 44 Q32 50 44 44 L48 56 L16 56 Z" fill="#1e293b"/><path d="M20 44 Q32 50 44 44 L46 49 Q32 54 18 49 Z" fill="#f43f5e"/></svg>`
    },
    {
      id: "av_mecha", name: "Nova Meka", bg: "linear-gradient(135deg,#ec4899,#be185d)",
      svg: `<svg viewBox="0 0 64 64" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="30" fill="#be185d"/><polygon points="16,22 24,10 28,22" fill="#fde047"/><polygon points="48,22 40,10 36,22" fill="#fde047"/><polygon points="16,24 48,24 44,44 32,48 20,44" fill="#f8fafc" stroke="#f9a8d4" stroke-width="2"/><rect x="21" y="29" width="22" height="9" rx="4" fill="#1e293b"/><polygon points="24,33 30,31 30,35" fill="#fb7185"/><polygon points="40,33 34,31 34,35" fill="#fb7185"/><rect x="21" y="46" width="22" height="12" rx="5" fill="#334155"/><circle cx="32" cy="52" r="3" fill="#38bdf8"/></svg>`
    }
  ];

  function getAvatarSvg(avatarId, sizePx = 32) {
    if (window.JJJFx && window.JJJFx.avatar && typeof window.JJJFx.avatar.renderSVG === "function") {
      return `<span class="jjj-av-card-stage" style="width:${sizePx}px;height:${Math.round(sizePx * 1.1)}px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${window.JJJFx.avatar.renderSVG(avatarId, sizePx)}</span>`;
    }
    const found = SVG_AVATARS.find(a => a.id === avatarId) || SVG_AVATARS[0];
    return `<span class="jjj-svg-avatar" style="width:${sizePx}px;height:${sizePx}px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">${found.svg}</span>`;
  }

  function openAvatarModal() {
    // On index.html, 1. Adım already has the full avatar picker — scroll to it instead of duplicating!
    const existingGrid = document.getElementById("avatarGrid");
    if (existingGrid) {
      existingGrid.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const p = loadProfile();
    const existing = document.getElementById("jjjAvatarModal");
    if (existing) existing.remove();
    const list = (window.PLATFORM_CONFIG && Array.isArray(window.PLATFORM_CONFIG.AVATARS) && window.PLATFORM_CONFIG.AVATARS.length)
      ? window.PLATFORM_CONFIG.AVATARS
      : SVG_AVATARS;
    const backdrop = document.createElement("div");
    backdrop.id = "jjjAvatarModal";
    backdrop.className = "modal-backdrop open";
    backdrop.style.zIndex = "9999";
    backdrop.innerHTML = `
      <div class="modal-box" style="max-width:520px;text-align:center;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <h3 style="margin:0;">🧑‍🚀 Avatarını Değiştir</h3>
          <button type="button" class="btn btn-outline btn-sm" id="avModalClose">✕</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;">
          ${list.map(av => {
            const active = p.avatarId === av.id;
            const iconHtml = getAvatarSvg(av.id, 52);
            return `<button type="button" class="card av-pick-card ${active ? "active" : ""}" data-pick-av="${av.id}" style="margin:0;padding:10px 6px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;border:2.5px solid ${active ? "var(--primary)" : "var(--border)"};">
              ${iconHtml}
              <span style="font-weight:800;font-size:0.78rem;color:var(--text);">${escapeHtml(av.name)}</span>
            </button>`;
          }).join("")}
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.querySelector("#avModalClose").onclick = () => backdrop.remove();
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };
    backdrop.querySelectorAll("[data-pick-av]").forEach(btn => {
      btn.onclick = () => {
        const prof = loadProfile();
        prof.avatarId = btn.dataset.pickAv;
        saveProfile(prof);
        sfx.avatar();
        renderTopbarHUD();
        if (window.JJJFx && window.JJJFx.avatar && typeof window.JJJFx.avatar.refresh === "function") {
          window.JJJFx.avatar.refresh();
        }
        backdrop.remove();
      };
    });
  }

  // Full Articulated Expressive Game-Road Avatar (Arms, Legs, Body + 6 Facial Emotions!)
  const AVATAR_PALETTES = {
    av_astronaut: { body: "#f8fafc", trim: "#2563eb", accent: "#f59e0b", visor: "#0f172a", eye: "#38bdf8", hat: "antenna" },
    av_robot:     { body: "#e2e8f0", trim: "#0891b2", accent: "#10b981", visor: "#0f172a", eye: "#22d3ee", hat: "bolt" },
    av_guardian:  { body: "#fef3c7", trim: "#7c3aed", accent: "#f59e0b", visor: "#1e1b4b", eye: "#c084fc", hat: "star" },
    av_inventor:  { body: "#fde68a", trim: "#0f766e", accent: "#f59e0b", visor: "#1e293b", eye: "#7dd3fc", hat: "goggles" },
    av_pilot:     { body: "#ecfdf5", trim: "#059669", accent: "#f43f5e", visor: "#0f172a", eye: "#34d399", hat: "scarf" },
    av_mecha:     { body: "#fdf2f8", trim: "#be185d", accent: "#fde047", visor: "#1e293b", eye: "#fb7185", hat: "ears" }
  };

  function buildFaceMarkup(mood, eyeColor) {
    if (mood === "excited") {
      return `<text x="24" y="29" font-size="8" text-anchor="middle" fill="#fde047">★</text><text x="40" y="29" font-size="8" text-anchor="middle" fill="#fde047">★</text><path d="M27 32 Q32 37 37 32 Z" fill="#fde047"/>`;
    }
    if (mood === "wink") {
      return `<circle cx="25" cy="26" r="2.7" fill="${eyeColor}"/><path d="M36 26 Q39 23 42 26" stroke="${eyeColor}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M28 32 Q32 35.5 36 32" stroke="${eyeColor}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    }
    if (mood === "surprised") {
      return `<circle cx="25" cy="25.5" r="3" fill="${eyeColor}"/><circle cx="39" cy="25.5" r="3" fill="${eyeColor}"/><ellipse cx="32" cy="33" rx="3.2" ry="4" fill="#fde047"/>`;
    }
    if (mood === "dizzy") {
      return `<path d="M22 23 L27 28 M27 23 L22 28" stroke="#facc15" stroke-width="2" stroke-linecap="round"/><path d="M37 23 L42 28 M42 23 L37 28" stroke="#facc15" stroke-width="2" stroke-linecap="round"/><path d="M27 33 Q29.5 31 32 33 T37 33" stroke="#fde047" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    }
    if (mood === "determined") {
      return `<path d="M22 24 L28 26" stroke="${eyeColor}" stroke-width="2" stroke-linecap="round"/><path d="M42 24 L36 26" stroke="${eyeColor}" stroke-width="2" stroke-linecap="round"/><circle cx="25" cy="27.5" r="2.3" fill="${eyeColor}"/><circle cx="39" cy="27.5" r="2.3" fill="${eyeColor}"/><line x1="28" y1="33" x2="36" y2="32" stroke="${eyeColor}" stroke-width="1.8" stroke-linecap="round"/>`;
    }
    // default "happy"
    return `<circle cx="25.5" cy="26" r="2.6" fill="${eyeColor}"/><circle cx="38.5" cy="26" r="2.6" fill="${eyeColor}"/><path d="M27 31.5 Q32 35.5 37 31.5" stroke="${eyeColor}" stroke-width="1.9" fill="none" stroke-linecap="round"/>`;
  }

  function getArticulatedAvatarSvg(avatarId, sizePx = 50, mood = "happy") {
    const mapLegacy = { av_scientist: "av_inventor", av_owl: "av_guardian", av_fox: "av_pilot", av_star: "av_mecha" };
    const id = mapLegacy[avatarId] || avatarId;
    const p = AVATAR_PALETTES[id] || AVATAR_PALETTES.av_astronaut;
    const hatSvg = p.hat === "star"
      ? `<polygon points="32,3 34.5,8.5 40,9 35.8,12.5 37,18 32,15 27,18 28.2,12.5 24,9 29.5,8.5" fill="${p.accent}"/>`
      : p.hat === "ears"
        ? `<polygon points="18,19 23,6 28,18" fill="${p.accent}"/><polygon points="46,19 41,6 36,18" fill="${p.accent}"/>`
        : `<line x1="32" y1="6" x2="32" y2="14" stroke="${p.accent}" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="5.5" r="3.4" fill="${p.accent}"/>`;
    const scarf = p.hat === "scarf" ? `<path d="M22 40 Q32 45 42 40 L44 45 Q32 49 20 45 Z" fill="${p.accent}"/>` : "";
    return `<span class="jjj-svg-avatar jjj-hero-rig" style="width:${sizePx}px;height:${sizePx}px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
      <svg viewBox="0 0 64 68" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" overflow="visible">
        <g class="av-leg-l" style="transform-origin:26px 53px;"><rect x="22" y="52" width="7.5" height="12" rx="3.8" fill="${p.trim}"/><ellipse cx="25.5" cy="64" rx="5" ry="2.8" fill="${p.accent}"/></g>
        <g class="av-leg-r" style="transform-origin:38px 53px;"><rect x="34.5" y="52" width="7.5" height="12" rx="3.8" fill="${p.trim}"/><ellipse cx="38.5" cy="64" rx="5" ry="2.8" fill="${p.accent}"/></g>
        <g class="av-arm-l" style="transform-origin:19px 43px;"><rect x="9" y="40" width="11" height="6.8" rx="3.4" fill="${p.trim}"/><circle cx="9.5" cy="43.4" r="3.4" fill="${p.accent}"/></g>
        <g class="av-arm-r" style="transform-origin:45px 43px;"><rect x="44" y="40" width="11" height="6.8" rx="3.4" fill="${p.trim}"/><circle cx="54.5" cy="43.4" r="3.4" fill="${p.accent}"/></g>
        <rect x="20" y="38" width="24" height="17" rx="8" fill="${p.body}" stroke="${p.trim}" stroke-width="2.5"/>
        <circle cx="32" cy="47" r="3.5" fill="${p.accent}"/>
        ${scarf}
        ${hatSvg}
        <rect x="16" y="13" width="32" height="26" rx="13" fill="${p.body}" stroke="${p.trim}" stroke-width="2.5"/>
        <rect x="20" y="18" width="24" height="17" rx="7.5" fill="${p.visor}"/>
        <g class="av-face">${buildFaceMarkup(mood, p.eye)}</g>
      </svg>
    </span>`;
  }

  // Expressive Game Progress Road Avatar (Step Walks, Flips, Waves & Chaotic Big Jumps!)
  let prevPillIdx = null;
  let lastJumperX = null;
  let lastJumperY = null;
  let walkCycleCount = 0;

  function spawnTrailPuff(container, x, y, emojiChar) {
    const puff = document.createElement("span");
    puff.className = "pill-trail-puff";
    puff.textContent = emojiChar;
    puff.style.left = `${x}px`;
    puff.style.top = `${y}px`;
    container.appendChild(puff);
    setTimeout(() => puff.remove(), 650);
  }

  function updateSlideStripAvatar(dotsEl, activeIdx) {
    if (!dotsEl) return;
    dotsEl.classList.add("pill-strip");

    // Continuous Game Adventure Road Bar behind the numbered stepping stones
    let roadLine = dotsEl.querySelector(".game-road-track");
    if (!roadLine) {
      roadLine = document.createElement("div");
      roadLine.className = "game-road-track";
      dotsEl.prepend(roadLine);
    }

    const activePill = dotsEl.querySelector(`.slide-dot[data-jump="${activeIdx}"]`);
    if (!activePill) return;

    const p = loadProfile();
    const hasPrev = (prevPillIdx !== null && lastJumperX !== null && lastJumperY !== null && prevPillIdx !== activeIdx);
    const stepDelta = hasPrev ? Math.abs(activeIdx - prevPillIdx) : 0;
    const isBigJump = hasPrev && stepDelta >= 2;

    // Pick expressive mood & movement style!
    const stepMoods = ["happy", "excited", "wink", "determined"];
    const stepMood = isBigJump ? "surprised" : stepMoods[walkCycleCount % stepMoods.length];
    const moveKind = isBigJump ? "chaos" : (walkCycleCount % 4); // 0=walk, 1=hop+wave, 2=flip, 3=dash

    let jumper = dotsEl.querySelector(".pill-jumper-avatar");
    if (!jumper) {
      jumper = document.createElement("div");
      jumper.className = "pill-jumper-avatar";
      jumper.title = "Avatarı değiştirmek için tıkla";
      jumper.onclick = () => openAvatarModal();
      dotsEl.appendChild(jumper);
    }
    jumper.innerHTML = `<span class="jumper-body">${getArticulatedAvatarSvg(p.avatarId, 52, stepMood)}</span>`;

    const targetX = activePill.offsetLeft + activePill.offsetWidth / 2 - 26;
    const targetY = Math.max(2, activePill.offsetTop - 52);
    const dx = hasPrev ? (targetX - lastJumperX) : 0;
    const dy = hasPrev ? (targetY - lastJumperY) : 0;

    jumper.style.left = `${targetX}px`;
    jumper.style.top = `${targetY}px`;
    jumper.style.transformOrigin = "50% 92%";

    lastJumperX = targetX;
    lastJumperY = targetY;
    prevPillIdx = activeIdx;

    if (hasPrev && (Math.abs(dx) > 2 || Math.abs(dy) > 2) && typeof jumper.animate === "function") {
      walkCycleCount += 1;
      const bodyEl = jumper.querySelector(".jumper-body");
      const rigEl = jumper.querySelector(".jjj-hero-rig");
      const dir = dx >= 0 ? 1 : -1;
      if (bodyEl) bodyEl.style.animation = "none";

      let frames = [];
      let dur = 580;

      if (isBigJump) {
        // PLAYFUL CHAOTIC BIG JUMP (|delta| >= 2): wild soaring arc, double spin, trail puffs & dizzy landing!
        dur = 820;
        const apex = Math.min(82, Math.max(46, Math.hypot(dx, dy) * 0.34));
        const wob = (Math.random() > 0.5 ? 1 : -1) * 18;
        if (rigEl) rigEl.classList.add("pose-chaos");
        frames = [
          { transform: `translate(${-dx}px, ${-dy}px) scale(1.36, 0.66) rotate(${-10 * dir}deg)`, offset: 0 },
          { transform: `translate(${-dx * 0.82}px, ${-dy * 0.82 - apex * 0.72}px) scale(0.74, 1.34) rotate(${180 * dir + wob}deg)`, offset: 0.22 },
          { transform: `translate(${-dx * 0.54}px, ${-dy * 0.54 - apex * 1.06}px) scale(1.12, 0.88) rotate(${360 * dir - wob}deg)`, offset: 0.45 },
          { transform: `translate(${-dx * 0.25}px, ${-dy * 0.25 - apex * 0.68}px) scale(0.82, 1.24) rotate(${540 * dir + wob * 0.5}deg)`, offset: 0.68 },
          { transform: `translate(${-dx * 0.05}px, -12px) scale(0.78, 1.28) rotate(${720 * dir}deg)`, offset: 0.82 },
          { transform: `translate(0px, 7px) scale(1.38, 0.62) rotate(${8 * dir}deg)`, offset: 0.89 },
          { transform: `translate(0px, -6px) scale(0.88, 1.16) rotate(${-5 * dir}deg)`, offset: 0.95 },
          { transform: `translate(0px, 0px) scale(1, 1) rotate(0deg)`, offset: 1 }
        ];
        // Spawn fun mid-air dust/star puffs along the chaotic jump path!
        const puffs = ["💨", "✨", "⭐", "💫"];
        [0.2, 0.42, 0.64, 0.84].forEach((f, pi) => {
          setTimeout(() => {
            const px = targetX + 26 - dx * (1 - f) + (Math.random() - 0.5) * 16;
            const py = targetY + 26 - dy * (1 - f) - apex * Math.sin(f * Math.PI) * 0.8;
            spawnTrailPuff(dotsEl, px, py, puffs[pi % puffs.length]);
          }, pi * 120);
        });
      } else if (moveKind === 2) {
        // SOMERSAULT FLIP (360°)
        dur = 660;
        const apex = 44;
        if (rigEl) rigEl.classList.add("pose-wave");
        frames = [
          { transform: `translate(${-dx}px, ${-dy}px) scale(1.24, 0.76) rotate(0deg)`, offset: 0 },
          { transform: `translate(${-dx * 0.72}px, ${-dy * 0.72 - apex * 0.75}px) scale(0.84, 1.22) rotate(${120 * dir}deg)`, offset: 0.28 },
          { transform: `translate(${-dx * 0.36}px, ${-dy * 0.36 - apex}px) scale(1.02, 0.98) rotate(${240 * dir}deg)`, offset: 0.58 },
          { transform: `translate(0px, 4px) scale(1.30, 0.70) rotate(${360 * dir}deg)`, offset: 0.86 },
          { transform: `translate(0px, -4px) scale(0.92, 1.10) rotate(${360 * dir}deg)`, offset: 0.94 },
          { transform: `translate(0px, 0px) scale(1, 1) rotate(${360 * dir}deg)`, offset: 1 }
        ];
      } else if (moveKind === 1) {
        // JOYFUL HOP & ARM WAVE
        dur = 590;
        if (rigEl) rigEl.classList.add("pose-wave");
        frames = [
          { transform: `translate(${-dx}px, ${-dy}px) scale(1.22, 0.78)`, offset: 0 },
          { transform: `translate(${-dx * 0.55}px, ${-dy * 0.55 - 32}px) scale(0.82, 1.24) rotate(${10 * dir}deg)`, offset: 0.42 },
          { transform: `translate(0px, 5px) scale(1.28, 0.72)`, offset: 0.84 },
          { transform: `translate(0px, -3px) scale(0.92, 1.10)`, offset: 0.93 },
          { transform: `translate(0px, 0px) scale(1, 1)`, offset: 1 }
        ];
      } else if (moveKind === 3) {
        // SUPERHERO DASH
        dur = 520;
        if (rigEl) rigEl.classList.add("pose-walk");
        frames = [
          { transform: `translate(${-dx}px, ${-dy}px) scale(1.26, 0.74) skewX(${-12 * dir}deg)`, offset: 0 },
          { transform: `translate(${-dx * 0.48}px, ${-dy * 0.48 - 16}px) scale(1.12, 0.92) skewX(${-18 * dir}deg)`, offset: 0.45 },
          { transform: `translate(0px, 3px) scale(1.26, 0.74) skewX(${8 * dir}deg)`, offset: 0.84 },
          { transform: `translate(0px, 0px) scale(1, 1) skewX(0deg)`, offset: 1 }
        ];
      } else {
        // BOUNCY MARCH WALK (arms & legs swinging!)
        dur = 600;
        if (rigEl) rigEl.classList.add("pose-walk");
        frames = [
          { transform: `translate(${-dx}px, ${-dy}px) scale(1.10, 0.90)`, offset: 0 },
          { transform: `translate(${-dx * 0.72}px, ${-dy * 0.72 - 12}px) scale(0.94, 1.08) rotate(${-6 * dir}deg)`, offset: 0.25 },
          { transform: `translate(${-dx * 0.46}px, ${-dy * 0.46 - 4}px) scale(1.06, 0.94) rotate(${6 * dir}deg)`, offset: 0.50 },
          { transform: `translate(${-dx * 0.20}px, ${-dy * 0.20 - 12}px) scale(0.94, 1.08) rotate(${-5 * dir}deg)`, offset: 0.75 },
          { transform: `translate(0px, 4px) scale(1.22, 0.78)`, offset: 0.88 },
          { transform: `translate(0px, 0px) scale(1, 1)`, offset: 1 }
        ];
      }

      const anim = jumper.animate(frames, { duration: dur, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });

      // Landing elastic ripple ring on target stepping stone
      setTimeout(() => {
        const ring = document.createElement("span");
        ring.className = "pill-land-ring";
        ring.style.left = `${activePill.offsetLeft + activePill.offsetWidth / 2}px`;
        ring.style.top = `${activePill.offsetTop + 4}px`;
        dotsEl.appendChild(ring);
        setTimeout(() => ring.remove(), 460);
      }, Math.max(200, dur - 110));

      anim.onfinish = () => {
        if (rigEl) rigEl.classList.remove("pose-walk", "pose-wave", "pose-chaos");
        if (isBigJump) {
          // Brief funny dizzy face after a chaotic big jump, then relax back to smiling happy!
          jumper.innerHTML = `<span class="jumper-body">${getArticulatedAvatarSvg(p.avatarId, 52, "dizzy")}</span>`;
          setTimeout(() => {
            if (dotsEl.contains(jumper)) {
              jumper.innerHTML = `<span class="jumper-body">${getArticulatedAvatarSvg(p.avatarId, 52, "happy")}</span>`;
            }
          }, 950);
        } else if (bodyEl) {
          bodyEl.style.animation = "";
        }
      };
    }
  }

  function updateThemeButtons() {
    const isDark = getDarkMode();
    document.querySelectorAll("[data-jjj-theme-toggle]").forEach(btn => {
      btn.textContent = isDark ? "🚀 Arena" : "☀️ Lab";
      btn.title = isDark ? "Gündüz Lab Moduna Geç" : "Karanlık Arena Moduna Geç";
    });
  }

  function applyTheme(p) {
    const prof = p || loadProfile();
    const isDark = getDarkMode();
    const isPro = getUiStyle() === "pro";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
    document.body.classList.toggle("theme-dark", isDark);
    document.body.classList.toggle("ui-pro", isPro);
    if (!isDark && prof.equipped && prof.equipped.theme === "space") {
      document.body.classList.add("theme-space");
    } else {
      document.body.classList.remove("theme-space");
    }
    updateThemeButtons();
  }

  function addRewards(xpGain, coinGain) {
    const p = loadProfile();
    const oldLv = getLevelInfo(p.xp || 0).level;
    p.xp = (p.xp || 0) + (xpGain || 0);
    p.coins = (p.coins || 0) + (coinGain || 0);
    const newInfo = getLevelInfo(p.xp);
    let extraMsg = "";
    if (newInfo.level > oldLv) {
      p.coins += 25;
      extraMsg = `🎖️ Seviye Atladın! Seviye ${newInfo.level} (${newInfo.rank}) • +25 🪙 Bonus!`;
      setTimeout(() => { sfx.fanfare(); fireFireworks(3); }, 240);
    }
    const dg = (xpGain > 0) ? recordDailyGoalStep() : null;
    if (dg && dg.justCompleted) {
      p.coins += 40;
      extraMsg = `🎯 Günlük Hedef (5/5) Tamamlandı! +40 🪙 Ekstra Ödül!`;
      setTimeout(() => { sfx.fanfare(); fireConfetti(60); }, 260);
    }
    saveProfile(p);
    if (coinGain > 0) setTimeout(() => sfx.coin(), 140);
    spawnFloatingReward(xpGain, coinGain);
    if (extraMsg) setTimeout(() => showMascotCheer(extraMsg), 350);
    if (xpGain > 0) maybeSpawnMysteryChest();
    renderTopbarHUD();
    const hudEl = document.getElementById("hudMount");
    if (hudEl) {
      hudEl.querySelectorAll(".hud-pill.xp, .hud-pill.coins").forEach(el => pulseEl(el, "anim-pop"));
    }
    return p;
  }

  function getAvatarObj(avatarId) {
    const list = (window.PLATFORM_CONFIG && window.PLATFORM_CONFIG.AVATARS) || [];
    return list.find(a => a.id === avatarId) || list[0] || { emoji: "🧑‍🚀", name: "Kâşif", bg: "#2563eb" };
  }

  function getEquippedFrameStyle(p) {
    const items = (window.PLATFORM_CONFIG && window.PLATFORM_CONFIG.SHOP_ITEMS) || [];
    const it = items.find(i => i.id === (p.equipped && p.equipped.frame));
    return it ? (it.style || it.value || "") : "";
  }

  function getEquippedTitle(p) {
    const items = (window.PLATFORM_CONFIG && window.PLATFORM_CONFIG.SHOP_ITEMS) || [];
    const it = items.find(i => i.id === (p.equipped && p.equipped.title));
    return it ? (it.titleText || it.value || "") : "";
  }

  function getEquippedCompanion(p) {
    const items = (window.PLATFORM_CONFIG && window.PLATFORM_CONFIG.SHOP_ITEMS) || [];
    const it = items.find(i => i.id === (p.equipped && p.equipped.companion));
    return it ? it.badgeIcon : "";
  }

  function renderTopbarHUD(containerId = "hudMount") {
    const el = document.getElementById(containerId);
    if (!el) return;
    const p = loadProfile();
    const av = getAvatarObj(p.avatarId);
    const frameStyle = getEquippedFrameStyle(p);
    const title = getEquippedTitle(p);
    const comp = getEquippedCompanion(p);
    const lv = getLevelInfo(p.xp || 0);
    const packMeta = sfx.getPackMeta();
    const isPro = getUiStyle() === "pro";
    el.innerHTML = `
      <button type="button" class="hud-pill hud-profile-btn" id="btnHudAvatar" title="Avatarını değiştirmek için tıkla">
        ${getAvatarSvg(p.avatarId, 28)}
        <span>${p.name ? escapeHtml(p.name) : "Kâşif"}${title ? ` <small style="color:var(--accent)">(${escapeHtml(title)})</small>` : ""} ${comp}</span>
        <span class="hud-lv-badge">Sv.${lv.level}</span>
      </button>
      <span class="hud-pill ${(p.streakDays || 1) >= 3 ? "streak-hot" : ""}" title="Günlük Çalışma Serisi" style="border-color:#f97316;color:#ea580c;">🔥 ${p.streakDays || 1}G</span>
      <span class="hud-pill xp" title="Seviye ${lv.level} (${lv.inLevelXp}/${lv.step} XP)">⚡ ${p.xp || 0} XP</span>
      <span class="hud-pill coins" title="Ödül Altını">🪙 ${p.coins || 0}</span>
      <button class="theme-toggle-btn" id="btnToggleTheme" data-jjj-theme-toggle="1" type="button" title="Gece / Gündüz Modu">${getDarkMode() ? "☀️ Gündüz" : "🌙 Gece"}</button>
      <button class="theme-toggle-btn" id="btnFontMinus" type="button" title="Yazıyı Küçült">A-</button>
      <button class="theme-toggle-btn" id="btnFontPlus" type="button" title="Yazıyı Büyüt">A+</button>
      <button class="btn btn-outline btn-sm" id="btnToggleSfx" title="${escapeHtml(packMeta.title)} — Değiştirmek için tıkla">${packMeta.label}</button>
    `;
    const avBtn = document.getElementById("btnHudAvatar");
    if (avBtn) avBtn.onclick = () => { sfx.click(); openAvatarModal(); };
    const tBtn = document.getElementById("btnToggleTheme");
    if (tBtn) tBtn.onclick = () => { toggleDarkMode(); sfx.click(); renderTopbarHUD(containerId); };
    const fmBtn = document.getElementById("btnFontMinus");
    if (fmBtn) fmBtn.onclick = () => { if (window.JJJFx && JJJFx.stepFontScale) JJJFx.stepFontScale(-8); sfx.click(); };
    const fpBtn = document.getElementById("btnFontPlus");
    if (fpBtn) fpBtn.onclick = () => { if (window.JJJFx && JJJFx.stepFontScale) JJJFx.stepFontScale(8); sfx.click(); };
    const btn = document.getElementById("btnToggleSfx");
    if (btn) btn.onclick = () => { sfx.toggle(); renderTopbarHUD(containerId); };
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, m => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
  }

  // 5. Google Apps Script Backend Sync (CORS-safe text/plain POST)
  async function syncToBackend(action, payload) {
    const cfg = window.PLATFORM_CONFIG || {};
    if (!cfg.API_URL || !cfg.API_URL.startsWith("http")) {
      return { ok: true, mode: "local_only", message: "Yerel tarayıcı belleğine kaydedildi." };
    }
    try {
      const res = await fetch(cfg.API_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action, ...payload })
      });
      const data = await res.json();
      return data;
    } catch (err) {
      return { ok: false, mode: "offline_fallback", error: String(err) };
    }
  }

  async function saveSectionProgress(unitKey, sectionType, scorePct, details = {}) {
    const p = loadProfile();
    if (!p.progress[unitKey]) p.progress[unitKey] = {};
    const prev = p.progress[unitKey][sectionType] || { bestScore: 0, attempts: 0 };
    const attempts = (prev.attempts || 0) + 1;
    const bestScore = Math.max(prev.bestScore || 0, Math.round(scorePct));
    const record = {
      score: Math.round(scorePct),
      bestScore,
      attempts,
      completedAt: new Date().toISOString(),
      ...details
    };
    p.progress[unitKey][sectionType] = record;
    saveProfile(p);

    // Sync to Google Sheets automatically (includes Parent PIN for KVKK-protected Parent Portal lookup)
    const syncRes = await syncToBackend("submitSelfLearning", {
      studentId: p.studentId,
      pin: p.pin,
      studentName: p.name || "Misafir Öğrenci",
      grade: p.grade || "4",
      avatarId: p.avatarId,
      unitKey,
      sectionType, // "LESSON" | "PRACTICE" | "QUIZ"
      scorePct: Math.round(scorePct),
      attempts,
      xp: p.xp,
      coins: p.coins,
      details
    });
    return { record, syncRes };
  }

  // 6. Local Verification Code (LCL- prefix when offline; Backend returns AA- HMAC-SHA256)
  async function generateVerificationCode(studentName, unitKey, scorePct) {
    const raw = `${studentName}|${unitKey}|${scorePct}|ASSEM-ALATRASSH-2026`;
    try {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
      const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
      return "LCL-" + hex.slice(0, 10);
    } catch (e) {
      return "LCL-" + Math.abs(raw.split("").reduce((a, c) => ((a << 5) - a) + c.charCodeAt(0), 0)).toString(16).toUpperCase().slice(0, 8);
    }
  }

  // 7. WhatsApp-Ready Uneditable PNG Certificate Generator
  function generateCertificateDataUrl({ studentName, grade, subjectName, unitTitle, scorePct, verificationCode, avatarEmoji }) {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 820;
    const ctx = canvas.getContext("2d");

    // Rich Background
    const grad = ctx.createLinearGradient(0, 0, 1200, 820);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(0.5, "#1e3a8a");
    grad.addColorStop(1, "#0e7490");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 820);

    // Inner Parchment Card
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(48, 48, 1104, 724, 28);
    ctx.fill();

    // Gold Border
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(68, 68, 1064, 684, 20);
    ctx.stroke();

    // Header Ribbon
    ctx.fillStyle = "#1e3a8a";
    ctx.font = "800 28px system-ui, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("JJJ — ETKİLEŞİMLİ ÖĞRENME PLATFORMU", 600, 138);

    ctx.fillStyle = "#d97706";
    ctx.font = "900 54px system-ui, Arial, sans-serif";
    ctx.fillText("BAŞARI VE ÜSTÜN GAYRET SERTİFİKASI", 600, 212);

    // Avatar Badge
    ctx.font = "68px system-ui, Arial, sans-serif";
    ctx.fillText(avatarEmoji || "🏆", 600, 298);

    // Student Name
    ctx.fillStyle = "#0f172a";
    ctx.font = "800 46px system-ui, Arial, sans-serif";
    ctx.fillText(studentName || "Değerli Öğrenci", 600, 376);

    // Line
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(260, 398);
    ctx.lineTo(940, 398);
    ctx.stroke();

    // Body
    ctx.fillStyle = "#334155";
    ctx.font = "600 26px system-ui, Arial, sans-serif";
    ctx.fillText(`${grade}. Sınıf • ${subjectName}`, 600, 448);
    ctx.font = "800 30px system-ui, Arial, sans-serif";
    ctx.fillStyle = "#1d4ed8";
    ctx.fillText(unitTitle, 600, 495);

    ctx.fillStyle = "#475569";
    ctx.font = "500 23px system-ui, Arial, sans-serif";
    ctx.fillText("Değerlendirme Sınavını kendi kendine öğrenme azmiyle tamamlamıştır.", 600, 545);

    // Score Pill
    ctx.fillStyle = scorePct >= 80 ? "#10b981" : "#f59e0b";
    ctx.beginPath();
    ctx.roundRect(420, 578, 360, 70, 35);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 34px system-ui, Arial, sans-serif";
    ctx.fillText(`PUAN: ${scorePct} / 100`, 600, 625);

    // Footer Metadata
    const dateStr = new Date().toLocaleDateString("tr-TR", { year: "numeric", month: "long", day: "numeric" });
    ctx.fillStyle = "#64748b";
    ctx.font = "600 18px system-ui, Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`Tarih: ${dateStr}`, 104, 718);
    ctx.textAlign = "center";
    ctx.fillText("© 2026 Assem Alatrassh. Tüm hakları saklıdır.", 600, 718);
    ctx.textAlign = "right";
    ctx.fillText(`Doğrulama Kodu: ${verificationCode}`, 1096, 718);

    return canvas.toDataURL("image/png");
  }

  // 8. Load JSON with strict filename validation & HTTP ETag caching
  async function loadLessonJson(filename) {
    const safeName = String(filename || "").trim();
    if (!/^[A-Za-z0-9._-]+$/.test(safeName)) {
      throw new Error("Geçersiz veri dosyası adı.");
    }
    const cfg = window.PLATFORM_CONFIG || {};
    const localUrl = (cfg.DATA_BASE_PATH || "data/") + safeName;
    const res = await fetch(localUrl, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Veri dosyası yüklenemedi: ${safeName}`);
    return await res.json();
  }


  // 9. Auto-Resume Progress (localStorage — zero PII)
  function resumeKey(unitKey, section) {
    return `jjj_resume_${unitKey}_${section}`;
  }
  const _cloudResumeTimers = {};

  function saveResumeState(unitKey, section, state) {
    const payload = {
      slideIdx: Number(state.slideIdx || 0),
      doneSlides: Array.isArray(state.doneSlides) ? state.doneSlides : [],
      totalSlides: Number(state.totalSlides || 0),
      savedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(resumeKey(unitKey, section), JSON.stringify(payload));
    } catch (e) {}

    const cfg = window.PLATFORM_CONFIG || {};
    if (cfg.API_URL && unitKey && section) {
      const tKey = `${unitKey}_${section}`;
      if (_cloudResumeTimers[tKey]) clearTimeout(_cloudResumeTimers[tKey]);
      _cloudResumeTimers[tKey] = setTimeout(() => {
        const p = loadProfile();
        syncToBackend("saveSlideProgress", {
          studentId: p.studentId,
          studentName: p.name || "Misafir Öğrenci",
          grade: p.grade || "4",
          unitKey,
          section,
          slideIdx: payload.slideIdx,
          doneSlides: payload.doneSlides,
          totalSlides: payload.totalSlides
        });
      }, 2000);
    }
  }

  async function fetchCloudResumeState(unitKey, section) {
    const local = loadResumeState(unitKey, section);
    const cfg = window.PLATFORM_CONFIG || {};
    if (!cfg.API_URL) return local;
    try {
      const p = loadProfile();
      const qs = new URLSearchParams({ action: "getResumeState", studentId: p.studentId, unitKey, section });
      const r = await fetch(`${cfg.API_URL}?${qs.toString()}`);
      const d = await r.json();
      if (d && d.ok && d.state) {
        const cloud = d.state;
        const localTime = local && local.savedAt ? Date.parse(local.savedAt) : 0;
        const cloudTime = cloud.savedAt ? Date.parse(cloud.savedAt) : 0;
        if (cloudTime >= localTime) {
          try { localStorage.setItem(resumeKey(unitKey, section), JSON.stringify(cloud)); } catch (e) {}
          return cloud;
        }
      }
    } catch (e) {}
    return local;
  }
  function loadResumeState(unitKey, section) {
    try {
      const raw = localStorage.getItem(resumeKey(unitKey, section));
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function clearResumeState(unitKey, section) {
    try { localStorage.removeItem(resumeKey(unitKey, section)); } catch (e) {}
  }

  // 10. Turkish Yearly Curriculum Plan Helper (Yıllık Plan Haftası: 1..36)
  function getCurrentSchoolWeek(refDate) {
    const cfg = window.PLATFORM_CONFIG || {};
    const startStr = cfg.ACADEMIC_YEAR_START || "2026-09-07";
    const start = new Date(startStr + "T00:00:00");
    const now = refDate ? new Date(refDate) : new Date();
    const diffDays = Math.floor((now - start) / 86400000);
    if (isNaN(diffDays) || diffDays < 0) return 1;
    const wk = Math.floor(diffDays / 7) + 1;
    return Math.max(1, Math.min(36, wk));
  }
  function isCurrentWeekUnit(unitObj, currentWeek) {
    if (!unitObj || !Array.isArray(unitObj.weeks) || unitObj.weeks.length < 2) return false;
    const w = currentWeek || getCurrentSchoolWeek();
    return w >= Number(unitObj.weeks[0]) && w <= Number(unitObj.weeks[1]);
  }

  // 11. Parental Gate (KVKK & Çocuk Güvenliği: Yetişkin Doğrulama Kapısı)
  function parentalGate(onPass, opts = {}) {
    const a = Math.floor(Math.random() * 5) + 6;
    const b = Math.floor(Math.random() * 5) + 5;
    const expected = a * b;
    const title = opts.title || "👨‍👩‍👧 Veli / Öğretmen Doğrulaması";
    const desc = opts.desc || "Çocuk gizliliği (KVKK) gereği bu işlem için yetişkin onayı gerekir. Devam etmek için aşağıdaki çarpma işlemini çözün:";

    const backdrop = document.createElement("div");
    backdrop.className = "modal-backdrop open";
    backdrop.style.zIndex = "9999";
    backdrop.innerHTML = `
      <div class="modal-box" style="max-width:440px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 style="margin:0;">${escapeHtml(title)}</h3>
          <button type="button" class="btn btn-outline btn-sm" id="pgClose">✕</button>
        </div>
        <p style="margin:0 0 12px;color:var(--text-muted);font-size:0.93rem;">${escapeHtml(desc)}</p>
        <div style="text-align:center;font-size:1.55rem;font-weight:900;padding:12px;border-radius:12px;background:var(--surface-2);border:1.5px solid var(--border);margin-bottom:12px;">
          ${a} × ${b} = ?
        </div>
        <div style="display:flex;gap:8px;">
          <input type="number" id="pgInput" class="text-input" placeholder="Sonucu yazın..." style="flex:1;" />
          <button type="button" class="btn btn-primary" id="pgSubmit">Doğrula</button>
        </div>
        <div class="feedback-banner" id="pgErr" style="margin-top:10px;"></div>
      </div>
    `;
    document.body.appendChild(backdrop);
    const inp = backdrop.querySelector("#pgInput");
    const err = backdrop.querySelector("#pgErr");
    const close = () => { backdrop.remove(); if (opts.onCancel) opts.onCancel(); };
    backdrop.querySelector("#pgClose").onclick = close;
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };

    const check = () => {
      if (Number(inp.value) === expected) {
        backdrop.remove();
        sfx.correct();
        if (onPass) onPass();
      } else {
        err.className = "feedback-banner show err";
        err.textContent = "Yanlış cevap, lütfen tekrar deneyin.";
        sfx.wrong();
      }
    };
    backdrop.querySelector("#pgSubmit").onclick = check;
    inp.onkeydown = (e) => { if (e.key === "Enter") check(); };
    setTimeout(() => inp.focus(), 60);
  }

  // 12. Shareable Result Card Generator (1080x1080 PNG — Nickname ONLY, KVKK-Safe)
  function generateShareCardDataUrl(opts = {}) {
    const p = loadProfile();
    const av = getAvatarObj(p.avatarId);
    const nickname = opts.nickname || p.name || "Süper Kâşif";
    const unitTitle = opts.unitTitle || "JJJ Öğrenme Macerası";
    const scoreText = opts.scoreText || "%100";
    const badgeText = opts.badgeText || "GÖREV TAMAMLANDI!";
    const siteUrl = (window.location && window.location.origin && window.location.origin !== "null")
      ? window.location.origin
      : "JJJ Platformu";

    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, "#1d4ed8");
    grad.addColorStop(0.55, "#7c3aed");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath(); ctx.arc(160, 160, 210, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(940, 900, 240, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.beginPath();
    ctx.roundRect(75, 85, 930, 910, 42);
    ctx.fill();

    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.roundRect(290, 130, 500, 64, 32);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 30px system-ui, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(badgeText, 540, 173);

    ctx.font = "130px system-ui, Arial, sans-serif";
    ctx.fillText(av.emoji || "🚀", 540, 345);

    ctx.fillStyle = "#0f172a";
    ctx.font = "900 54px system-ui, Arial, sans-serif";
    ctx.fillText(nickname, 540, 438);

    ctx.fillStyle = "#475569";
    ctx.font = "700 28px system-ui, Arial, sans-serif";
    ctx.fillText(`${p.grade || "4"}. Sınıf Kahramanı`, 540, 488);

    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.roundRect(270, 530, 540, 130, 30);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 66px system-ui, Arial, sans-serif";
    ctx.fillText(scoreText, 540, 618);

    ctx.fillStyle = "#1e293b";
    ctx.font = "800 32px system-ui, Arial, sans-serif";
    ctx.fillText(String(unitTitle).slice(0, 52), 540, 735);

    ctx.font = "48px system-ui, Arial, sans-serif";
    ctx.fillText("⭐ ⭐ ⭐ ⭐ ⭐", 540, 810);

    ctx.fillStyle = "#64748b";
    ctx.font = "700 24px system-ui, Arial, sans-serif";
    ctx.fillText(`Sen de katıl: ${siteUrl}`, 540, 895);
    ctx.font = "600 20px system-ui, Arial, sans-serif";
    ctx.fillText("JJJ Platformu • © 2026 Assem Alatrassh. Tüm hakları saklıdır.", 540, 945);

    return canvas.toDataURL("image/png");
  }

  function claimParentShareBonus(bonusKey) {
    const safeKey = "jjj_share_bonus_" + String(bonusKey || "general").replace(/[^A-Za-z0-9_-]/g, "_");
    try {
      if (localStorage.getItem(safeKey) === "1") {
        return { awarded: false, xp: 0, coins: 0 };
      }
      localStorage.setItem(safeKey, "1");
    } catch (e) {}
    addRewards(50, 40);
    sfx.fanfare();
    fireConfetti(45);
    return { awarded: true, xp: 50, coins: 40 };
  }

  function openShareModal(opts = {}) {
    parentalGate(() => {
      const dataUrl = generateShareCardDataUrl(opts);
      const shareUrl = opts.shareUrl || window.location.href;
      const p = loadProfile();
      const nick = opts.nickname || p.name || "Süper Kâşif";
      const shareText = opts.shareText || `🚀 JJJ Platformunda "${opts.unitTitle || "Ünite"}" görevini ${opts.scoreText || "%100"} başarıyla tamamladım! (${nick}) Sen de dene: ${shareUrl}`;
      const bonusKey = opts.bonusKey || opts.unitTitle || "general";
      let alreadyClaimed = false;
      try {
        alreadyClaimed = localStorage.getItem("jjj_share_bonus_" + String(bonusKey).replace(/[^A-Za-z0-9_-]/g, "_")) === "1";
      } catch (e) {}

      const backdrop = document.createElement("div");
      backdrop.className = "modal-backdrop open";
      backdrop.style.zIndex = "9999";
      backdrop.innerHTML = `
        <div class="modal-box" style="max-width:500px;text-align:center;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="margin:0;">📤 Veliye Gönder &amp; Başarı Kartı</h3>
            <button type="button" class="btn btn-outline btn-sm" id="shClose">✕</button>
          </div>
          <div id="shBonusBanner" style="margin:0 0 10px;padding:9px 12px;border-radius:12px;font-size:0.86rem;font-weight:800;background:${alreadyClaimed ? "rgba(16,185,129,0.12)" : "linear-gradient(135deg,rgba(245,158,11,0.16),rgba(37,99,235,0.12))"};border:1.5px solid ${alreadyClaimed ? "#10b981" : "#f59e0b"};color:var(--text);">
            ${alreadyClaimed ? "✅ Bu görev için Veli Paylaşım Bonusun (+50 XP, +40 🪙) hesabına eklendi!" : "🎁 Sonucunu velinle paylaştığında +50 XP ve +40 Altın 🪙 ek ödül kazanırsın!"}
          </div>
          <p style="margin:0 0 10px;font-size:0.84rem;color:var(--text-muted);">🛡️ KVKK Güvenliği: Kartta yalnızca <strong>takma ad</strong> ve <strong>avatar</strong> yer alır.</p>
          <img src="${dataUrl}" alt="Sonuç Kartı" style="width:100%;max-width:300px;border-radius:16px;border:2px solid var(--border);margin-bottom:14px;" />
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
            <a class="btn btn-success btn-sm" id="btnWaShare" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(shareText)}">💬 WhatsApp ile Veliye Gönder (+40 🪙)</a>
            <button type="button" class="btn btn-purple btn-sm" id="btnNativeShare">📸 Paylaş (+40 🪙)</button>
            <a class="btn btn-primary btn-sm" id="btnDlShare" download="JJJ-Basari-Karti.png" href="${dataUrl}">⬇️ Kartı İndir (PNG)</a>
          </div>
          <div class="feedback-banner" id="shNote" style="margin-top:10px;"></div>
        </div>
      `;
      document.body.appendChild(backdrop);

      const triggerBonus = () => {
        const res = claimParentShareBonus(bonusKey);
        const note = backdrop.querySelector("#shNote");
        const ban = backdrop.querySelector("#shBonusBanner");
        if (res.awarded) {
          if (ban) {
            ban.style.background = "rgba(16,185,129,0.14)";
            ban.style.borderColor = "#10b981";
            ban.textContent = "🎉 Tebrikler! Velinle paylaştığın için +50 XP ve +40 Altın 🪙 kazandın!";
          }
          note.className = "feedback-banner show ok";
          note.textContent = "🎁 Harika! +50 XP ve +40 Altın 🪙 bakiye ödülün hesabına eklendi!";
        }
      };

      backdrop.querySelector("#shClose").onclick = () => backdrop.remove();
      backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };
      backdrop.querySelector("#btnWaShare").onclick = () => triggerBonus();
      backdrop.querySelector("#btnDlShare").onclick = () => triggerBonus();
      backdrop.querySelector("#btnNativeShare").onclick = async () => {
        triggerBonus();
        const note = backdrop.querySelector("#shNote");
        try {
          const blob = await (await fetch(dataUrl)).blob();
          const file = new File([blob], "JJJ-Basari-Karti.png", { type: "image/png" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: "JJJ Başarı Kartı", text: shareText, files: [file] });
            return;
          }
          if (navigator.share) {
            await navigator.share({ title: "JJJ Başarı Kartı", text: shareText, url: shareUrl });
            return;
          }
        } catch (e) {}
        note.className = "feedback-banner show ok";
        note.textContent = "Instagram Hikayeler veya WhatsApp için 'Kartı İndir (PNG)' butonunu kullanabilirsin! (+50 XP & +40 🪙 eklendi)";
      };
    }, {
      title: "👨‍👩‍👧 Veli Onayı ile Paylaş (+40 🪙 Bonus)",
      desc: "Sonuç kartını velinle veya öğretmeninle paylaşarak +50 XP ve +40 Altın 🪙 kazanmak için doğrulamayı tamamla:"
    });
  }


  // 13. KVKK Public Nickname Sanitizer & Daily Streak + Weekly Quests
  function sanitizePublicNickname(raw) {
    let s = String(raw || "").trim().slice(0, 26);
    // Remove phone numbers, emails, URLs
    s = s.replace(/\b[\w.+-]+@[\w-]+\.[\w.-]+\b/gi, "");
    s = s.replace(/https?:\/\/\S+|www\.\S+/gi, "");
    s = s.replace(/\d{6,}/g, "");
    s = s.replace(/\s+/g, " ").trim();
    return s || "Süper Kâşif";
  }

  function getIsoWeekKey(d) {
    const dt = d ? new Date(d) : new Date();
    const t = new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()));
    const dayNum = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((t - yearStart) / 86400000) + 1) / 7);
    return `${t.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
  }

  function updateDailyStreak() {
    const p = loadProfile();
    const today = new Date().toISOString().slice(0, 10);
    if (p.lastVisitDate !== today) {
      if (p.lastVisitDate) {
        const prev = new Date(p.lastVisitDate + "T00:00:00");
        const cur = new Date(today + "T00:00:00");
        const diff = Math.round((cur - prev) / 86400000);
        p.streakDays = diff === 1 ? (Number(p.streakDays || 1) + 1) : 1;
      } else {
        p.streakDays = 1;
      }
      p.lastVisitDate = today;
      if (p.showOnHonorBoard === undefined) p.showOnHonorBoard = true;
      saveProfile(p);
    }
    if ((p.streakDays || 1) >= 3) {
      markQuestDone("q_streak3");
    }
    return p.streakDays || 1;
  }

  function getWeeklyQuestState() {
    const p = loadProfile();
    const wk = getIsoWeekKey();
    if (!p.weeklyQuests || p.weeklyQuests.weekKey !== wk) {
      p.weeklyQuests = { weekKey: wk, done: {}, claimed: {} };
      saveProfile(p);
    }
    return p.weeklyQuests;
  }

  function markQuestDone(questId) {
    const p = loadProfile();
    const wk = getIsoWeekKey();
    if (!p.weeklyQuests || p.weeklyQuests.weekKey !== wk) {
      p.weeklyQuests = { weekKey: wk, done: {}, claimed: {} };
    }
    if (!p.weeklyQuests.done[questId]) {
      p.weeklyQuests.done[questId] = true;
      saveProfile(p);
    }
  }

  function claimQuestReward(questId) {
    const cfg = window.PLATFORM_CONFIG || {};
    const q = (cfg.WEEKLY_QUESTS || []).find(x => x.id === questId);
    if (!q) return false;
    const p = loadProfile();
    const wk = getIsoWeekKey();
    if (!p.weeklyQuests || p.weeklyQuests.weekKey !== wk) return false;
    if (!p.weeklyQuests.done[questId] || p.weeklyQuests.claimed[questId]) return false;
    p.weeklyQuests.claimed[questId] = true;
    saveProfile(p);
    addRewards(q.rewardXp || 50, q.rewardCoins || 50);
    celebrateStep();
    return true;
  }

  // 14. Quick-Challenge Deep Link Helper
  function getQuickChallengeUrl(unitKey, section) {
    return `challenge.html?unit=${encodeURIComponent(unitKey || "")}&section=${encodeURIComponent(section || "QUIZ")}&quick=1`;
  }

  // 15. Dual-Backend Global Honor Board (Local + Google Sheets + Firebase Realtime DB)
  const HONOR_LOCAL_KEY = "jjj_honor_board_local_v1";

  function getHighestLegendaryOwned(p) {
    const cfg = window.PLATFORM_CONFIG || {};
    const owned = (p && p.ownedItems) || [];
    const leg = (cfg.SHOP_ITEMS || []).filter(i => i.tier === "legendary" && owned.includes(i.id));
    if (!leg.length) return "";
    leg.sort((a, b) => (b.price || 0) - (a.price || 0));
    return `${leg[0].icon} ${leg[0].name}`;
  }

  async function submitHonorEntry(entry = {}) {
    const p = loadProfile();
    if (p.showOnHonorBoard === false) return { skipped: true };
    const cfg = window.PLATFORM_CONFIG || {};
    const av = getAvatarObj(p.avatarId);
    const rec = {
      ts: Date.now(),
      grade: String(entry.grade || p.grade || "4"),
      unitKey: String(entry.unitKey || ""),
      section: String(entry.section || "LESSON"),
      nickname: sanitizePublicNickname(entry.nickname || p.name),
      avatar: av.emoji || "🚀",
      score: Number(entry.score || 0),
      doneCount: Number(entry.doneCount || 1),
      elapsedSec: Math.max(1, Number(entry.elapsedSec || 60)),
      legendaryItem: entry.legendaryItem || getHighestLegendaryOwned(p),
      kind: entry.kind || "SECTION" // "SECTION" | "LEGENDARY"
    };

    // 1) Local board (instant offline support)
    let list = [];
    try { list = JSON.parse(localStorage.getItem(HONOR_LOCAL_KEY) || "[]"); } catch (e) {}
    list.unshift(rec);
    try { localStorage.setItem(HONOR_LOCAL_KEY, JSON.stringify(list.slice(0, 200))); } catch (e) {}

    // 2) Firebase Realtime DB (if configured & loaded)
    try {
      const f = cfg.FIREBASE_CONFIG || {};
      if (f.databaseURL && window.firebase && window.firebase.apps && window.firebase.apps.length) {
        await window.firebase.database().ref("jjj_honor_board").push(rec);
      }
    } catch (e) {}

    // 3) Google Sheets (if API_URL configured)
    if (cfg.API_URL) {
      try {
        await fetch(cfg.API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "saveHonorEntry", ...rec })
        });
      } catch (e) {}
    }
    return { ok: true, rec };
  }

  async function fetchHonorBoard(filters = {}) {
    const cfg = window.PLATFORM_CONFIG || {};
    const grade = String(filters.grade || "");
    const unitKey = String(filters.unitKey || "");
    const section = String(filters.section || "");
    const timeframe = filters.timeframe || "week"; // "week" | "all"
    const weekCutoff = Date.now() - 7 * 86400000;

    let rows = [];
    // Try Firebase first if ready
    try {
      const f = cfg.FIREBASE_CONFIG || {};
      if (f.databaseURL && window.firebase && window.firebase.apps && window.firebase.apps.length) {
        const snap = await window.firebase.database().ref("jjj_honor_board").limitToLast(250).once("value");
        const val = snap.val() || {};
        rows = Object.values(val);
      }
    } catch (e) {}

    // Fallback to Google Sheets API
    if (!rows.length && cfg.API_URL) {
      try {
        const qs = new URLSearchParams({ action: "getHonorBoard", grade, unitKey, section, timeframe });
        const r = await fetch(`${cfg.API_URL}?${qs.toString()}`);
        const d = await r.json();
        if (d.ok && Array.isArray(d.entries)) rows = d.entries;
      } catch (e) {}
    }

    // Fallback to Local Storage
    if (!rows.length) {
      try { rows = JSON.parse(localStorage.getItem(HONOR_LOCAL_KEY) || "[]"); } catch (e) { rows = []; }
    }

    return rows.filter(r => {
      if (timeframe === "week" && Number(r.ts || 0) < weekCutoff) return false;
      if (grade && String(r.grade) !== grade) return false;
      if (unitKey && String(r.unitKey) !== unitKey) return false;
      if (section && String(r.section) !== section) return false;
      return true;
    });
  }

  // 14. Evrensel Geri Bildirim (Öğrenci / Veli / Öğretmen) ve KVKK Uyumlu Aktivite Takibi
  function getPageContextInfo() {
    const file = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    const params = new URLSearchParams(window.location.search || "");
    const unitKey = (params.get("unit") || "").toUpperCase();
    let pageType = "HOME";
    if (file.includes("lesson")) pageType = "LESSON";
    else if (file.includes("practice")) pageType = "PRACTICE";
    else if (file.includes("quiz")) pageType = "QUIZ";
    else if (file.includes("challenge")) pageType = "CHALLENGE";
    else if (file.includes("parent")) pageType = "PARENT_PORTAL";
    else if (file.includes("honor")) pageType = "HONOR_BOARD";
    return { file, pageType, unitKey: unitKey || "-" };
  }

  function trackPageActivity(eventName = "VISIT") {
    const p = loadProfile();
    const ctx = getPageContextInfo();
    const today = new Date().toISOString().slice(0, 10);
    const dedupKey = `jjj_act_${today}_${ctx.pageType}_${ctx.unitKey}_${eventName}`;
    try {
      if (sessionStorage.getItem(dedupKey) === "1") return;
      sessionStorage.setItem(dedupKey, "1");
    } catch (e) {}

    syncToBackend("trackActivity", {
      studentId: p.studentId,
      nickname: sanitizePublicNickname(p.name || "Misafir"),
      grade: p.grade || "4",
      pageType: ctx.pageType,
      unitKey: ctx.unitKey,
      event: eventName
    });
  }

  function openFeedbackModal() {
    const p = loadProfile();
    const ctx = getPageContextInfo();
    const existing = document.getElementById("jjjFeedbackBackdrop");
    if (existing) existing.remove();

    const backdrop = document.createElement("div");
    backdrop.id = "jjjFeedbackBackdrop";
    backdrop.className = "modal-backdrop open";
    backdrop.style.zIndex = "9999";
    backdrop.innerHTML = `
      <div class="modal-box" style="max-width:520px;text-align:left;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <h3 style="margin:0;">💬 Platform Geri Bildirim &amp; Geliştirme</h3>
          <button type="button" class="btn btn-outline btn-sm" id="fbModalClose">✕</button>
        </div>
        <p style="margin:0 0 12px;font-size:0.86rem;color:var(--text-muted);">
          Görüş, öneri veya hata bildirimlerin JJJ Platformunu daha da güzelleştirir!
        </p>

        <div style="font-weight:800;font-size:0.86rem;margin-bottom:6px;">Kimsiniz?</div>
        <div class="fb-role-group" id="fbRoleGroup" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <button type="button" class="btn btn-primary btn-sm" data-fb-role="Öğrenci">🎒 Öğrenci</button>
          <button type="button" class="btn btn-outline btn-sm" data-fb-role="Veli">👨‍👩‍👧 Veli</button>
          <button type="button" class="btn btn-outline btn-sm" data-fb-role="Öğretmen">👩‍🏫 Öğretmen</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
          <div>
            <label style="font-size:0.8rem;font-weight:700;display:block;margin-bottom:4px;">Konu</label>
            <select id="fbTopicSel" class="select-input" style="width:100%;">
              <option value="Öneri / Geliştirme">✨ Öneri / Geliştirme</option>
              <option value="Hata Bildirimi">🐞 Hata Bildirimi</option>
              <option value="İçerik / Soru">📚 İçerik / Soru</option>
              <option value="Ses / Görsel">🔊 Ses / Görsel</option>
              <option value="Genel Görüş">💡 Genel Görüş</option>
            </select>
          </div>
          <div>
            <label style="font-size:0.8rem;font-weight:700;display:block;margin-bottom:4px;">Rumuz (İsteğe Bağlı)</label>
            <input type="text" id="fbNickInp" class="text-input" style="width:100%;" maxlength="32" value="${escapeHtml(p.name || "")}" placeholder="Örn: Cesur Kâşif" />
          </div>
        </div>

        <label style="font-size:0.8rem;font-weight:700;display:block;margin-bottom:4px;">Mesajınız</label>
        <textarea id="fbMsgInp" class="text-input" rows="4" style="width:100%;resize:vertical;" placeholder="Fikrinizi, beğendiğiniz yönleri veya düzeltilmesini istediğiniz noktayı yazın..."></textarea>

        <div style="margin:8px 0 12px;font-size:0.78rem;color:var(--text-muted);">
          🛡️ <strong>KVKK Güvencesi:</strong> Lütfen gerçek ad-soyad, telefon veya e-posta gibi kişisel veriler paylaşmayın.
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
          <a class="btn btn-outline btn-sm" id="fbMailFallback" href="mailto:assem.atrash.aa@gmail.com?subject=${encodeURIComponent("JJJ Geri Bildirim")}">✉️ E-posta</a>
          <button type="button" class="btn btn-success" id="fbSendBtn">🚀 Gönder</button>
        </div>
        <div class="feedback-banner" id="fbStatusBanner" style="margin-top:10px;"></div>
      </div>
    `;
    document.body.appendChild(backdrop);

    let selectedRole = "Öğrenci";
    backdrop.querySelectorAll("[data-fb-role]").forEach(btn => {
      btn.onclick = () => {
        selectedRole = btn.dataset.fbRole || "Öğrenci";
        backdrop.querySelectorAll("[data-fb-role]").forEach(b => {
          b.className = b === btn ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm";
        });
        sfx.click();
      };
    });

    backdrop.querySelector("#fbModalClose").onclick = () => backdrop.remove();
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };

    backdrop.querySelector("#fbSendBtn").onclick = async () => {
      const msg = (backdrop.querySelector("#fbMsgInp").value || "").trim();
      const status = backdrop.querySelector("#fbStatusBanner");
      if (msg.length < 4) {
        status.className = "feedback-banner show err";
        status.textContent = "Lütfen en az birkaç kelimelik bir geri bildirim yazın.";
        sfx.wrong();
        return;
      }
      const topic = backdrop.querySelector("#fbTopicSel").value;
      const nick = sanitizePublicNickname(backdrop.querySelector("#fbNickInp").value || p.name || "Misafir");
      const pageContext = `${ctx.pageType}${ctx.unitKey !== "-" ? " • " + ctx.unitKey : ""}`;
      const btn = backdrop.querySelector("#fbSendBtn");
      btn.disabled = true;
      btn.textContent = "Gönderiliyor...";

      const res = await syncToBackend("submitFeedback", {
        role: selectedRole,
        name: nick,
        studentId: p.studentId,
        topic,
        pageContext,
        message: msg
      });

      try {
        const q = JSON.parse(localStorage.getItem("jjj_feedback_queue") || "[]");
        q.push({ ts: new Date().toISOString(), role: selectedRole, name: nick, studentId: p.studentId, topic, pageContext, message: msg });
        localStorage.setItem("jjj_feedback_queue", JSON.stringify(q.slice(-20)));
      } catch (e) {}

      sfx.correct();
      fireConfetti(28);
      showMascotCheer("💬 Geri bildirimin için çok teşekkürler! Birlikte gelişiyoruz.");
      status.className = "feedback-banner show ok";
      status.textContent = res.mode === "local_only"
        ? "✅ Geri bildiriminiz kaydedildi! (Google Sheet API URL bağlandığında tabloya otomatik işlenir.)"
        : "✅ Geri bildiriminiz doğrudan geliştirici Google Sheet tablosuna iletildi. Teşekkür ederiz!";
      btn.textContent = "✓ İletildi";
      setTimeout(() => { if (backdrop.parentNode) backdrop.remove(); }, 2100);
    };
  }

  // 15. Alt Alta (Dikey) İşlem Çalışma Tahtası (Toplama, Çıkarma, Çarpma, Bölme + Etkileşimli Kesir/Sadeleştirme)
  function parseVerticalArithmetic(promptText) {
    const s = String(promptText || "").replace(/<[^>]+>/g, " ");
    // 1) Verilmeyen terimli eşitlikler (örn: 5 400 − □ = 2 750, □ + 350 = 900, □ − 400 = 1 200)
    const missSub = s.match(/(\d+(?:\s\d{3})*)\s*[−\-]\s*[□?△▲■●_]+\s*=\s*(\d+(?:\s\d{3})*)/);
    if (missSub) {
      const a = parseInt(missSub[1].replace(/\s+/g, ""), 10);
      const b = parseInt(missSub[2].replace(/\s+/g, ""), 10);
      if (!isNaN(a) && !isNaN(b)) return { a: Math.max(a, b), b: Math.min(a, b), op: "−" };
    }
    const missMin = s.match(/[□?△▲■●_]+\s*[−\-]\s*(\d+(?:\s\d{3})*)\s*=\s*(\d+(?:\s\d{3})*)/);
    if (missMin) {
      const a = parseInt(missMin[2].replace(/\s+/g, ""), 10);
      const b = parseInt(missMin[1].replace(/\s+/g, ""), 10);
      if (!isNaN(a) && !isNaN(b)) return { a, b, op: "+" };
    }
    const missAdd1 = s.match(/(\d+(?:\s\d{3})*)\s*\+\s*[□?△▲■●_]+\s*=\s*(\d+(?:\s\d{3})*)/);
    const missAdd2 = s.match(/[□?△▲■●_]+\s*\+\s*(\d+(?:\s\d{3})*)\s*=\s*(\d+(?:\s\d{3})*)/);
    const mAdd = missAdd1 || missAdd2;
    if (mAdd) {
      const a = parseInt(mAdd[2].replace(/\s+/g, ""), 10);
      const b = parseInt(mAdd[1].replace(/\s+/g, ""), 10);
      if (!isNaN(a) && !isNaN(b)) return { a: Math.max(a, b), b: Math.min(a, b), op: "−" };
    }
    const missMul1 = s.match(/(\d+(?:\s\d{3})*)\s*[×·]\s*[□?△▲■●_]+\s*=\s*(\d+(?:\s\d{3})*)/);
    const missMul2 = s.match(/[□?△▲■●_]+\s*[×·]\s*(\d+(?:\s\d{3})*)\s*=\s*(\d+(?:\s\d{3})*)/);
    const mMul = missMul1 || missMul2;
    if (mMul) {
      const a = parseInt(mMul[2].replace(/\s+/g, ""), 10);
      const b = parseInt(mMul[1].replace(/\s+/g, ""), 10);
      if (!isNaN(a) && !isNaN(b) && b > 0) return { a, b, op: "÷" };
    }
    // 2) Kesir ifadelerini (a/b) ayırt et: ÷ işareti kesin bölmedir
    const divM = s.match(/(\d+(?:\s\d{3})*)\s*÷\s*(\d+(?:\s\d{3})*)/);
    if (divM) {
      const a = parseInt(divM[1].replace(/\s+/g, ""), 10);
      const b = parseInt(divM[2].replace(/\s+/g, ""), 10);
      if (!isNaN(a) && !isNaN(b) && b > 0) return { a, b, op: "÷" };
    }
    // Kesir varsa (örn. 3/8) tam sayı +−× yakalamaya geçmeden önce kesir olmayan işlemi ara
    const cleanedNoFrac = s.replace(/\b\d{1,2}\s*\/\s*\d{1,2}\b/g, " ");
    const m = cleanedNoFrac.match(/(\d+(?:\s\d{3})*)\s*([+−\-×·])\s*(\d+(?:\s\d{3})*)/);
    if (!m) return null;
    const rawOp = m[2];
    let a = parseInt(m[1].replace(/\s+/g, ""), 10);
    let b = parseInt(m[3].replace(/\s+/g, ""), 10);
    if (isNaN(a) || isNaN(b)) return null;
    const op = rawOp === "+" ? "+" : ((rawOp === "−" || rawOp === "-") ? "−" : "×");
    if (op === "−" && a < b) {
      const tmp = a; a = b; b = tmp;
    }
    return { a, b, op };
  }

  function renderInteractiveDivisionPad(mountEl, a, b, targetInputEl) {
    const aStr = String(a);
    const cols = aStr.length;
    const qLen = Math.max(1, String(Math.floor(a / b)).length);
    const pvNames = ["B", "O", "Y", "Bn", "OB", "YB"];
    const pvRow = `<div class="vmath-row"><span class="vmath-op-col"></span>` + Array.from({ length: cols }, (_, i) => {
      const pos = cols - 1 - i;
      return `<span class="vmath-pv-cell">${pvNames[pos] || ""}</span>`;
    }).join("") + `</div>`;
    const divdRow = `<div class="vmath-row"><span class="vmath-op-col"></span>` + aStr.split("").map(d => `<span class="vmath-cell">${d}</span>`).join("") + `</div>`;

    // Her bölüm basamağı için: [− Çarpım Satırı] -> [Çıkarma Çizgisi] -> [Kalan / İndirilen Basamak Satırı]
    let stepsHtml = "";
    for (let s = 0; s < qLen; s++) {
      const isLast = s === qLen - 1;
      stepsHtml +=
        `<div class="vmath-row"><span class="vmath-op-col" style="font-size:0.95rem;color:#dc2626;">−</span>` +
        Array.from({ length: cols }, () => `<input type="text" maxlength="1" inputmode="numeric" class="vmath-digit-inp partial" placeholder="·" />`).join("") +
        `</div>` +
        `<div class="vmath-line" style="margin-left:34px;"></div>` +
        `<div class="vmath-row"><span class="vmath-op-col" style="font-size:0.7rem;color:var(--text-muted);">${isLast ? "Kal" : "↓"}</span>` +
        Array.from({ length: cols }, () => `<input type="text" maxlength="1" inputmode="numeric" class="vmath-digit-inp partial" placeholder="${isLast ? "0" : "·"}" />`).join("") +
        `</div>`;
    }

    const qBoxes = `<div class="vmath-row">` + Array.from({ length: qLen }, (_, i) =>
      `<input type="text" maxlength="1" inputmode="numeric" class="vmath-digit-inp" data-vdiv-q="${i}" placeholder="?" />`
    ).join("") + `</div>`;

    mountEl.innerHTML = `
      <div class="vmath-wrap">
        <div class="vmath-head">
          <span>➗ Uzun Bölme Çalışma Tahtası (${a} ÷ ${b})</span>
          <button type="button" class="btn btn-outline btn-sm" data-vmath-clear="1" style="padding:3px 9px;font-size:0.76rem;">🗑️ Temizle</button>
        </div>
        <div style="text-align:center;">
          <div class="vdiv-grid">
            <div class="vdiv-left">
              ${pvRow}
              ${divdRow}
              ${stepsHtml}
            </div>
            <div class="vdiv-right">
              <div style="height:15px;"></div>
              <div class="vdiv-divisor">${b}</div>
              <div style="font-size:0.72rem;font-weight:800;color:var(--text-muted);text-align:left;">Bölüm:</div>
              ${qBoxes}
            </div>
          </div>
        </div>
        <div style="margin-top:8px;font-size:0.8rem;color:var(--text-muted);font-weight:600;">💡 Soldan (en büyük basamaktan) başla! Kaç kere var? Çarp → Altına yaz ve çıkar → Yanındaki basamağı aşağı (↓) indir.</div>
      </div>
    `;

    const qInputs = Array.from(mountEl.querySelectorAll("[data-vdiv-q]"));
    qInputs.forEach((inp, idx) => {
      inp.addEventListener("input", () => {
        inp.value = inp.value.replace(/[^0-9]/g, "").slice(0, 1);
        if (targetInputEl) {
          const val = qInputs.map(x => x.value.trim()).join("");
          if (val) targetInputEl.value = val;
        }
        if (inp.value && idx + 1 < qInputs.length) qInputs[idx + 1].focus();
      });
    });
    const clearBtn = mountEl.querySelector("[data-vmath-clear]");
    if (clearBtn) {
      clearBtn.onclick = () => {
        mountEl.querySelectorAll("input").forEach(i => { i.value = ""; });
        if (targetInputEl) targetInputEl.value = "";
        sfx.click();
      };
    }
  }

  function renderInteractiveFractionPad(mountEl, promptText, targetInputEl) {
    if (!mountEl) return;
    const fm = String(promptText || "").match(/\b(\d{1,2})\s*\/\s*(\d{1,2})\b/);
    if (!fm) return;
    let num = parseInt(fm[1], 10);
    let den = parseInt(fm[2], 10);
    if (den < 2 || den > 16 || num < 0) return;
    if (num > den) num = den;

    const gcd = (x, y) => (!y ? x : gcd(y, x % y));
    let shaded = Array.from({ length: den }, (_, i) => i < num);

    const drawFrac = () => {
      const curNum = shaded.filter(Boolean).length;
      const g = gcd(curNum, den);
      const canSimplify = g > 1 && curNum > 0;
      mountEl.innerHTML = `
        <div class="vmath-wrap" style="border-color:#38bdf8;">
          <div class="vmath-head">
            <span>🍕 Etkileşimli Kesir ve Sadeleştirme Tahtası</span>
            <span class="tag">${curNum} / ${den}</span>
          </div>
          <div class="vfrac-bar">
            ${shaded.map((on, idx) => `<button type="button" class="vfrac-seg ${on ? "filled" : ""}" data-fseg="${idx}" title="Parçaya tıkla"></button>`).join("")}
          </div>
          <div class="vfrac-controls">
            <button type="button" class="btn btn-outline btn-sm" data-fop="sim" ${canSimplify ? "" : "disabled"}>✂️ Sadeleştir (÷${g})</button>
            <button type="button" class="btn btn-outline btn-sm" data-fop="mul2" ${den * 2 <= 16 ? "" : "disabled"}>🔍 Genişlet (×2)</button>
            ${targetInputEl ? `<button type="button" class="btn btn-primary btn-sm" data-fop="apply">📥 ${curNum}/${den} Cevaba Yaz</button>` : ""}
          </div>
          <div style="margin-top:6px;font-size:0.78rem;color:var(--text-muted);font-weight:600;text-align:center;">
            💡 Kutulara tıklayarak kesri kendin boya; pay ve payda aynı sayıya bölünüyorsa <strong>Sadeleştir</strong> ile en sade hâlini gör!
          </div>
        </div>
      `;
      mountEl.querySelectorAll("[data-fseg]").forEach(btn => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.fseg);
          shaded[idx] = !shaded[idx];
          sfx.click();
          drawFrac();
        };
      });
      const simBtn = mountEl.querySelector('[data-fop="sim"]');
      if (simBtn) {
        simBtn.onclick = () => {
          const c = shaded.filter(Boolean).length;
          const d = gcd(c, den);
          if (d > 1) {
            den = Math.round(den / d);
            const newNum = Math.round(c / d);
            shaded = Array.from({ length: den }, (_, i) => i < newNum);
            sfx.correct();
            drawFrac();
          }
        };
      }
      const mulBtn = mountEl.querySelector('[data-fop="mul2"]');
      if (mulBtn) {
        mulBtn.onclick = () => {
          const c = shaded.filter(Boolean).length;
          if (den * 2 <= 16) {
            den = den * 2;
            const newNum = c * 2;
            shaded = Array.from({ length: den }, (_, i) => i < newNum);
            sfx.click();
            drawFrac();
          }
        };
      }
      const appBtn = mountEl.querySelector('[data-fop="apply"]');
      if (appBtn && targetInputEl) {
        appBtn.onclick = () => {
          const c = shaded.filter(Boolean).length;
          targetInputEl.value = `${c}/${den}`;
          sfx.click();
        };
      }
    };
    drawFrac();
  }

  function renderVerticalMathPad(mountEl, promptText, targetInputEl, opts) {
    if (!mountEl) return;
    if (!opts || opts.showVerticalBoard !== true) return;
    const parsed = parseVerticalArithmetic(promptText);
    if (!parsed) {
      renderInteractiveFractionPad(mountEl, promptText, targetInputEl);
      return;
    }
    const { a, b, op } = parsed;
    if (op === "÷") {
      renderInteractiveDivisionPad(mountEl, a, b, targetInputEl);
      return;
    }
    const aStr = String(a);
    const bStr = String(b);
    const ansLen = op === "+" ? String(a + b).length : (op === "−" ? aStr.length : String(a * b).length);
    const cols = Math.max(aStr.length, bStr.length, ansLen);

    const pvNames = ["B", "O", "Y", "Bn", "OB", "YB", "Mn"];
    const pvFull  = ["Birler", "Onlar", "Yüzler", "Binler", "On Binler", "Yüz Binler", "Milyonlar"];
    const padDigits = (str) => Array.from({ length: cols }, (_, i) => {
      const idx = i - (cols - str.length);
      return idx >= 0 ? str[idx] : "";
    });
    const aArr = padDigits(aStr);
    const bArr = padDigits(bStr);

    const carryTitle = op === "−" ? "Onluk Bozma / Yeni Değer" : "Elde (Taşıma)";
    const carryHint = op === "+" ? "💡 Sağdan (Birler) başla; 10 ve üzeri toplamda eldeyi üst kutuya yaz!"
      : (op === "−" ? "💡 Üstteki rakam küçükse komşudan 1 onluk al ve üst kutuya not et!"
      : (b >= 10 ? "💡 Önce birler basamağıyla çarpıp 1. satıra, sonra onlar basamağıyla çarpıp 2. satıra (bir basamak sola kaydırarak) yaz ve topla!"
      : "💡 Sağdan başla; eldeleri üstteki sarı kutulara yaz!"));

    const pvRowHtml = `<div class="vmath-row"><span class="vmath-op-col"></span>` +
      Array.from({ length: cols }, (_, i) => {
        const pos = cols - 1 - i;
        return `<span class="vmath-pv-cell" title="${pvFull[pos] || ""}">${pvNames[pos] || ""}</span>`;
      }).join("") + `</div>`;

    const carryRowHtml = `<div class="vmath-row"><span class="vmath-op-col" title="${carryTitle}" style="font-size:0.75rem;color:#d97706;">${op === "−" ? "Boz" : "Elde"}</span>` +
      Array.from({ length: cols }, () => `<input type="text" maxlength="2" inputmode="numeric" class="vmath-carry-inp" aria-label="${carryTitle}" placeholder="·" />`).join("") + `</div>`;

    const numRowHtml = (arr, sym = "") => `<div class="vmath-row"><span class="vmath-op-col">${sym}</span>` +
      arr.map(d => `<span class="vmath-cell">${d || ""}</span>`).join("") + `</div>`;

    let partialHtml = "";
    if (op === "×" && b >= 10) {
      partialHtml =
        `<div class="vmath-row"><span class="vmath-op-col" style="font-size:0.72rem;color:var(--text-muted);">1.</span>` +
        Array.from({ length: cols }, () => `<input type="text" maxlength="1" inputmode="numeric" class="vmath-digit-inp partial" placeholder="·" />`).join("") + `</div>` +
        `<div class="vmath-row"><span class="vmath-op-col" style="font-size:0.72rem;color:var(--text-muted);">+</span>` +
        Array.from({ length: cols }, (_, i) => i === cols - 1
          ? `<span class="vmath-cell" style="font-size:0.95rem;color:var(--text-muted);">0</span>`
          : `<input type="text" maxlength="1" inputmode="numeric" class="vmath-digit-inp partial" placeholder="·" />`).join("") + `</div>` +
        `<div class="vmath-line"></div>`;
    }

    const resRowHtml = `<div class="vmath-row" data-vmath-res="1"><span class="vmath-op-col">=</span>` +
      Array.from({ length: cols }, (_, i) => `<input type="text" maxlength="1" inputmode="numeric" class="vmath-digit-inp" data-res-idx="${i}" aria-label="Sonuç basamağı" placeholder="?" />`).join("") + `</div>`;

    mountEl.innerHTML = `
      <div class="vmath-wrap">
        <div class="vmath-head">
          <span>📐 Alt Alta İşlem Tahtası (${op === "+" ? "Toplama" : (op === "−" ? "Çıkarma" : "Çarpma")})</span>
          <button type="button" class="btn btn-outline btn-sm" data-vmath-clear="1" style="padding:3px 9px;font-size:0.76rem;">🗑️ Temizle</button>
        </div>
        <div style="text-align:center;">
          <div class="vmath-board">
            ${pvRowHtml}
            ${carryRowHtml}
            ${numRowHtml(aArr)}
            ${numRowHtml(bArr, op)}
            <div class="vmath-line"></div>
            ${partialHtml}
            ${resRowHtml}
          </div>
        </div>
        <div style="margin-top:8px;font-size:0.8rem;color:var(--text-muted);font-weight:600;">${carryHint}</div>
      </div>
    `;

    const resInputs = Array.from(mountEl.querySelectorAll("[data-res-idx]"));
    const syncToTarget = () => {
      if (!targetInputEl) return;
      const val = resInputs.map(inp => inp.value.trim()).join("");
      if (val) targetInputEl.value = val;
    };

    resInputs.forEach((inp, idx) => {
      inp.addEventListener("input", () => {
        inp.value = inp.value.replace(/[^0-9]/g, "").slice(0, 1);
        syncToTarget();
        // Sağdan sola yazarken bir önceki (onlar/yüzler) kutuya otomatik geçmeyi kolaylaştır
        if (inp.value && idx > 0 && !resInputs[idx - 1].value && idx === resInputs.length - 1) {
          resInputs[idx - 1].focus();
        }
      });
    });

    const clearBtn = mountEl.querySelector("[data-vmath-clear]");
    if (clearBtn) {
      clearBtn.onclick = () => {
        mountEl.querySelectorAll("input").forEach(i => { i.value = ""; });
        if (targetInputEl) targetInputEl.value = "";
        sfx.click();
      };
    }
  }

  // 16. Akıllı Öğrenme Araç Kutusu (3D Bilgi Kartları, 60sn Hız Turu, Çizim Tahtası & Pomodoro Odak)
  function extractUnitFlashcards(unitData) {
    const cards = [];
    const seen = new Set();
    const lang = (unitData && unitData.meta && unitData.meta.lang === "en") ? "en-US"
      : ((unitData && unitData.meta && unitData.meta.lang === "ar") ? "ar-SA" : "tr-TR");
    const addCard = (front, back, icon = "💡", spkLang = lang) => {
      const f = String(front || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      const b = String(back || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      if (!f || !b || f.length > 140 || seen.has(f.toLowerCase())) return;
      seen.add(f.toLowerCase());
      cards.push({ front: f, back: b, icon, lang: spkLang });
    };

    (unitData && unitData.slides || []).forEach(sl => {
      (sl.ideaCards || []).forEach(ic => addCard(ic.title, ic.text, ic.icon || "💡", (ic.tts && ic.tts.lang) || lang));
      const act = sl.activity || {};
      if (act.type === "matchPairs" && Array.isArray(act.pairs)) {
        act.pairs.forEach(pr => addCard(pr.left, pr.right, "🔗", lang));
      } else if ((act.type === "crossword" || act.type === "conceptPuzzle")) {
        (act.entries || act.items || []).forEach(e => addCard(e.word || e.term, e.clue || e.definition, e.icon || "🧩", "tr-TR"));
      } else if (sl.title && (sl.curiosityHook || act.explanation)) {
        addCard(sl.title, act.explanation || sl.curiosityHook, "📘", "tr-TR");
      }
    });
    return cards.slice(0, 18);
  }

  function extractBlitzQuestions(unitData) {
    const qs = [];
    (unitData && unitData.slides || []).forEach(sl => {
      const act = sl.activity || {};
      if ((act.type === "mcq" || act.type === "predict") && Array.isArray(act.options) && typeof act.answerIndex === "number") {
        qs.push({ prompt: act.prompt, options: act.options.slice(0, 4), answerIndex: act.answerIndex });
      } else if (act.type === "tf" && typeof act.answer === "boolean") {
        qs.push({ prompt: act.prompt, options: ["Doğru", "Yanlış"], answerIndex: act.answer ? 0 : 1 });
      } else if (act.type === "fillBlank" && Array.isArray(act.wordBank) && act.wordBank.length >= 2 && typeof act.answer === "string") {
        const idx = act.wordBank.findIndex(w => w.toLocaleLowerCase("tr-TR") === act.answer.toLocaleLowerCase("tr-TR"));
        if (idx >= 0) qs.push({ prompt: act.prompt, options: act.wordBank.slice(0, 4), answerIndex: idx });
      }
    });
    return shuffleArray(qs).slice(0, 15);
  }

  function openFlashcardsModal(unitData) {
    const deck = extractUnitFlashcards(unitData);
    if (!deck.length) {
      showMascotCheer("Bu bölümde henüz bilgi kartı verisi bulunamadı.");
      return;
    }
    const existing = document.getElementById("jjjFlashModal");
    if (existing) existing.remove();
    let queue = deck.map((c, idx) => ({ ...c, id: idx }));
    let mastered = 0;
    let flipped = false;
    let rewarded = false;

    const backdrop = document.createElement("div");
    backdrop.id = "jjjFlashModal";
    backdrop.className = "modal-backdrop open";
    backdrop.style.zIndex = "9998";
    document.body.appendChild(backdrop);

    function render() {
      if (!queue.length) {
        if (!rewarded) {
          rewarded = true;
          addRewards(35, 20);
          sfx.fanfare();
          fireConfetti(55);
        }
        backdrop.innerHTML = `
          <div class="modal-box" style="max-width:500px;text-align:center;">
            <div style="font-size:3.2rem;margin-bottom:8px;">🏆</div>
            <h3 style="margin:0 0 8px;">Tüm Bilgi Kartlarını Öğrendin!</h3>
            <p style="color:var(--text-muted);margin:0 0 14px;"><strong>${deck.length}</strong> kartın tamamını hafızana kazıdın ve <strong>+35 XP • +20 🪙</strong> kazandın!</p>
            <div style="display:flex;gap:10px;justify-content:center;">
              <button type="button" class="btn btn-primary" id="fcRestart">🔄 Tekrar Çalış</button>
              <button type="button" class="btn btn-outline" id="fcClose">Kapat</button>
            </div>
          </div>
        `;
        backdrop.querySelector("#fcRestart").onclick = () => { queue = deck.map((c, i) => ({ ...c, id: i })); mastered = 0; flipped = false; sfx.click(); render(); };
        backdrop.querySelector("#fcClose").onclick = () => backdrop.remove();
        return;
      }
      const cur = queue[0];
      backdrop.innerHTML = `
        <div class="modal-box" style="max-width:540px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="margin:0;">🃏 3D Akıllı Bilgi Kartları</h3>
            <div style="display:flex;align-items:center;gap:8px;">
              <span class="tag green">✅ ${mastered} / ${deck.length}</span>
              <button type="button" class="btn btn-outline btn-sm" id="fcClose">✕</button>
            </div>
          </div>
          <div class="fc-stage" id="fcCardWrap" tabindex="0" title="Çevirmek için karta tıkla">
            <div class="fc-inner ${flipped ? "is-flipped" : ""}">
              <div class="fc-face fc-front">
                <div style="font-size:2.2rem;margin-bottom:6px;">${cur.icon}</div>
                <div class="fc-main-text">${formatMathHtml(escapeHtml(cur.front))}</div>
                <div class="fc-sub-hint">👆 Cevabı görmek için karta tıkla</div>
              </div>
              <div class="fc-face fc-back">
                <span class="tag purple" style="margin-bottom:8px;">Açıklama / Karşılık</span>
                <div class="fc-back-text">${formatMathHtml(escapeHtml(cur.back))}</div>
              </div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:14px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" id="fcSpeak">🔊 Sesli Dinle</button>
            <div style="display:flex;gap:8px;">
              <button type="button" class="btn btn-accent btn-sm" id="fcAgain">🔄 Tekrar Sor</button>
              <button type="button" class="btn btn-success btn-sm" id="fcGotIt">✅ Öğrendim!</button>
            </div>
          </div>
        </div>
      `;
      backdrop.querySelector("#fcClose").onclick = () => { tts.stop(); backdrop.remove(); };
      backdrop.querySelector("#fcCardWrap").onclick = () => {
        flipped = !flipped;
        sfx.click();
        const inner = backdrop.querySelector(".fc-inner");
        if (inner) inner.classList.toggle("is-flipped", flipped);
      };
      backdrop.querySelector("#fcSpeak").onclick = (e) => {
        e.stopPropagation();
        tts.speak(flipped ? cur.back : cur.front, flipped ? "tr-TR" : cur.lang, 0.94);
      };
      backdrop.querySelector("#fcAgain").onclick = () => {
        const item = queue.shift();
        queue.push(item);
        flipped = false;
        sfx.click();
        render();
      };
      backdrop.querySelector("#fcGotIt").onclick = () => {
        queue.shift();
        mastered += 1;
        flipped = false;
        sfx.correct();
        render();
      };
    }
    render();
    backdrop.onclick = (e) => { if (e.target === backdrop) { tts.stop(); backdrop.remove(); } };
  }

  function openBlitzModal(unitData) {
    const pool = extractBlitzQuestions(unitData);
    if (pool.length < 3) {
      showMascotCheer("Hız Turu için bu ünitede yeterli çoktan seçmeli soru bulunamadı.");
      return;
    }
    const existing = document.getElementById("jjjBlitzModal");
    if (existing) existing.remove();
    let timeLeft = 60;
    let qIdx = 0;
    let score = 0;
    let streak = 0;
    let correctCnt = 0;
    let timer = null;

    const backdrop = document.createElement("div");
    backdrop.id = "jjjBlitzModal";
    backdrop.className = "modal-backdrop open";
    backdrop.style.zIndex = "9998";
    document.body.appendChild(backdrop);

    function endBlitz() {
      clearInterval(timer);
      const xpWon = Math.min(80, correctCnt * 8);
      const coinsWon = Math.min(50, correctCnt * 5);
      if (xpWon > 0) addRewards(xpWon, coinsWon);
      sfx.fanfare();
      fireConfetti(60);
      backdrop.innerHTML = `
        <div class="modal-box" style="max-width:500px;text-align:center;">
          <div style="font-size:3.2rem;margin-bottom:6px;">⚡</div>
          <h3 style="margin:0 0 6px;">60 Saniye Hız Turu Bitti!</h3>
          <p style="margin:0 0 14px;color:var(--text-muted);">Skor: <strong>${score} Puan</strong> • Doğru: <strong>${correctCnt}</strong> • Ödül: <strong>+${xpWon} XP &amp; +${coinsWon} 🪙</strong></p>
          <div style="display:flex;gap:10px;justify-content:center;">
            <button type="button" class="btn btn-primary" id="bzReplay">⚡ Tekrar Oyna</button>
            <button type="button" class="btn btn-outline" id="bzClose">Kapat</button>
          </div>
        </div>
      `;
      backdrop.querySelector("#bzReplay").onclick = () => { backdrop.remove(); openBlitzModal(unitData); };
      backdrop.querySelector("#bzClose").onclick = () => backdrop.remove();
    }

    function renderQ() {
      const q = pool[qIdx % pool.length];
      const mult = streak >= 5 ? 3 : (streak >= 3 ? 2 : 1);
      backdrop.innerHTML = `
        <div class="modal-box" style="max-width:560px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <span class="tag amber" id="bzTimer">⏱️ ${timeLeft} sn</span>
            <span class="tag purple">🔥 Seri: ${streak} (x${mult})</span>
            <span class="tag green">🏆 ${score} P</span>
            <button type="button" class="btn btn-outline btn-sm" id="bzQuit">✕</button>
          </div>
          <div class="progress-wrap" style="height:8px;margin:4px 0 14px;"><div class="progress-bar" id="bzBar" style="width:${Math.round((timeLeft / 60) * 100)}%"></div></div>
          <p style="font-weight:800;font-size:1.05rem;margin:0 0 12px;">${formatMathHtml(q.prompt || "")}</p>
          <div style="display:grid;gap:8px;" id="bzOpts">
            ${((q.options.length === 2 && q.options[0] === "Doğru") ? q.options.map((opt, origIdx) => ({ opt, origIdx })) : shuffleArray(q.options.map((opt, origIdx) => ({ opt, origIdx })))).map(({ opt, origIdx }, dispIdx) => `<button type="button" class="option-btn" data-bzi="${origIdx}"><span class="tag">${String.fromCharCode(65 + dispIdx)}</span> <span>${formatMathHtml(opt)}</span></button>`).join("")}
          </div>
        </div>
      `;
      backdrop.querySelector("#bzQuit").onclick = () => { clearInterval(timer); backdrop.remove(); };
      backdrop.querySelectorAll("[data-bzi]").forEach(btn => {
        btn.onclick = () => {
          const pick = Number(btn.dataset.bzi);
          if (pick === q.answerIndex) {
            streak += 1;
            correctCnt += 1;
            const m = streak >= 5 ? 3 : (streak >= 3 ? 2 : 1);
            score += 10 * m;
            btn.classList.add("correct");
            sfx.correct();
          } else {
            streak = 0;
            btn.classList.add("wrong");
            sfx.wrong();
          }
          qIdx += 1;
          setTimeout(() => {
            if (qIdx >= pool.length * 2 || timeLeft <= 0) endBlitz();
            else renderQ();
          }, 240);
        };
      });
    }

    renderQ();
    timer = setInterval(() => {
      timeLeft -= 1;
      const tEl = backdrop.querySelector("#bzTimer");
      const bEl = backdrop.querySelector("#bzBar");
      if (tEl) tEl.textContent = `⏱️ ${timeLeft} sn`;
      if (bEl) bEl.style.width = `${Math.max(0, Math.round((timeLeft / 60) * 100))}%`;
      if (timeLeft <= 0) endBlitz();
    }, 1000);
  }

  function syncScratchFabState(isOpen) {
    const fab = document.getElementById("jjjScratchFab");
    if (fab) {
      fab.classList.toggle("is-open", !!isOpen);
      fab.setAttribute("aria-expanded", isOpen ? "true" : "false");
      const lbl = fab.querySelector(".sf-label");
      if (lbl) lbl.textContent = isOpen ? "Tahtayı Gizle" : "Çizim & Çözüm Tahtası";
      const ico = fab.querySelector(".sf-icon");
      if (ico) ico.textContent = isOpen ? "✕" : "✏️";
    }
  }

  function ensureScratchpadFab() {
    if (document.getElementById("jjjScratchFab")) return;
    const fab = document.createElement("button");
    fab.type = "button";
    fab.id = "jjjScratchFab";
    fab.className = "scratchpad-fab no-print";
    fab.setAttribute("aria-label", "Çizim ve Çözüm Tahtasını Aç/Kapat");
    fab.setAttribute("aria-expanded", "false");
    fab.title = "Çizim & Çözüm Tahtası (Her yerden açıp kapatabilirsin)";
    fab.innerHTML = `<span class="sf-icon" aria-hidden="true">✏️</span><span class="sf-label">Çizim &amp; Çözüm Tahtası</span>`;
    fab.onclick = () => { sfx.click(); toggleScratchpadDrawer(); };
    document.body.appendChild(fab);
  }

  function toggleScratchpadDrawer() {
    ensureScratchpadFab();
    const existing = document.getElementById("jjjScratchDrawer");
    if (existing) {
      const willOpen = existing.classList.contains("is-hidden");
      existing.classList.toggle("is-hidden", !willOpen);
      syncScratchFabState(willOpen);
      return;
    }
    const drawer = document.createElement("div");
    drawer.id = "jjjScratchDrawer";
    drawer.className = "scratchpad-drawer no-print";
    drawer.innerHTML = `
      <div class="scratchpad-head">
        <strong>✏️ Çizim &amp; Çözüm Defteri</strong>
        <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
          <button type="button" class="sp-color active" data-spc="#2563eb" style="background:#2563eb;" title="Mavi Kalem"></button>
          <button type="button" class="sp-color" data-spc="#ef4444" style="background:#ef4444;" title="Kırmızı Kalem"></button>
          <button type="button" class="sp-color" data-spc="#10b981" style="background:#10b981;" title="Yeşil Kalem"></button>
          <button type="button" class="sp-color" data-spc="#f59e0b" style="background:#f59e0b;" title="Turuncu Kalem"></button>
          <button type="button" class="btn btn-outline btn-sm" id="spGridBtn" style="padding:3px 8px;font-size:0.75rem;">📏 Kareli</button>
          <button type="button" class="btn btn-outline btn-sm" id="spEraser" style="padding:3px 8px;font-size:0.75rem;">🧽 Silgi</button>
          <button type="button" class="btn btn-outline btn-sm" id="spClear" style="padding:3px 8px;font-size:0.75rem;">🗑️</button>
          <button type="button" class="btn btn-outline btn-sm" id="spClose" style="padding:3px 8px;font-size:0.75rem;">✕</button>
        </div>
      </div>
      <div class="scratchpad-canvas-wrap is-grid" id="spWrap">
        <canvas id="spCanvas" width="440" height="300"></canvas>
      </div>
    `;
    document.body.appendChild(drawer);

    const canvas = drawer.querySelector("#spCanvas");
    const ctx = canvas.getContext("2d");
    let color = "#2563eb";
    let erasing = false;
    let drawing = false;

    const getPos = (e) => {
      const r = canvas.getBoundingClientRect();
      const scaleX = canvas.width / r.width;
      const scaleY = canvas.height / r.height;
      return { x: (e.clientX - r.left) * scaleX, y: (e.clientY - r.top) * scaleY };
    };

    canvas.addEventListener("pointerdown", (e) => {
      drawing = true;
      canvas.setPointerCapture(e.pointerId);
      const p = getPos(e);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      const p = getPos(e);
      ctx.globalCompositeOperation = erasing ? "destination-out" : "source-over";
      ctx.strokeStyle = color;
      ctx.lineWidth = erasing ? 18 : 3.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    });
    const stopDraw = () => { drawing = false; };
    canvas.addEventListener("pointerup", stopDraw);
    canvas.addEventListener("pointercancel", stopDraw);

    drawer.querySelectorAll("[data-spc]").forEach(b => {
      b.onclick = () => {
        erasing = false;
        color = b.dataset.spc;
        drawer.querySelectorAll("[data-spc]").forEach(x => x.classList.toggle("active", x === b));
        drawer.querySelector("#spEraser").classList.remove("btn-primary");
        sfx.click();
      };
    });
    drawer.querySelector("#spEraser").onclick = (e) => {
      erasing = !erasing;
      e.currentTarget.classList.toggle("btn-primary", erasing);
      sfx.click();
    };
    drawer.querySelector("#spGridBtn").onclick = () => {
      drawer.querySelector("#spWrap").classList.toggle("is-grid");
      sfx.click();
    };
    drawer.querySelector("#spClear").onclick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      sfx.click();
    };
    drawer.querySelector("#spClose").onclick = () => { drawer.classList.add("is-hidden"); syncScratchFabState(false); sfx.click(); };
    syncScratchFabState(true);
  }

  let focusTimerId = null;
  function toggleFocusSprint() {
    const existing = document.getElementById("jjjFocusPill");
    if (existing) {
      clearInterval(focusTimerId);
      focusTimerId = null;
      document.body.classList.remove("zen-focus");
      existing.remove();
      sfx.click();
      return;
    }
    let sec = 15 * 60;
    document.body.classList.add("zen-focus");
    const pill = document.createElement("div");
    pill.id = "jjjFocusPill";
    pill.className = "focus-sprint-pill no-print";
    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    pill.innerHTML = `<span>🎯 Odak: <strong id="fpClock">${fmt(sec)}</strong></span><button type="button" id="fpExit" title="Odak modunu kapat">✕</button>`;
    document.body.appendChild(pill);
    pill.querySelector("#fpExit").onclick = () => toggleFocusSprint();
    focusTimerId = setInterval(() => {
      sec -= 1;
      const cl = document.getElementById("fpClock");
      if (cl) cl.textContent = fmt(Math.max(0, sec));
      if (sec <= 0) {
        clearInterval(focusTimerId);
        focusTimerId = null;
        document.body.classList.remove("zen-focus");
        pill.remove();
        addRewards(40, 25);
        sfx.fanfare();
        fireConfetti(60);
        showMascotCheer("🎯 15 Dakikalık Odak Turu Tamamlandı! +40 XP ve +25 🪙 kazandın!");
      }
    }, 1000);
  }


  if (typeof document !== "undefined") {
    const _initScratchFab = () => {
      const p = (location.pathname || "").toLowerCase();
      if (p.endsWith("lesson.html") || p.endsWith("practice.html") || p.endsWith("quiz.html")) {
        ensureScratchpadFab();
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", _initScratchFab);
    } else {
      _initScratchFab();
    }
  }

  function mountLearningToolkit(mountEl, unitData) {
    ensureScratchpadFab();
    if (!mountEl || !unitData) return;
    mountEl.innerHTML = `
      <div class="learning-toolkit-bar no-print">
        <span class="lt-label">🧰 Akıllı Araçlar:</span>
        <button type="button" class="lt-btn" id="ltFlashBtn" title="Ünite kavramlarını 3 boyutlu çevrilen kartlarla tekrar et">🃏 3D Bilgi Kartları</button>
        <button type="button" class="lt-btn" id="ltBlitzBtn" title="60 saniyelik hızlı mini yarışmayla ekstra puan kazan">⚡ 60sn Hız Turu</button>
        <button type="button" class="lt-btn" id="ltDrawBtn" title="Kareli çizim ve çözüm defterini aç">✏️ Çizim &amp; Çözüm Tahtası</button>
        <button type="button" class="lt-btn" id="ltFocusBtn" title="Dikkat dağıtıcıları gizle ve 15 dk odak sayacını başlat">⏱️ Odak Modu</button>
      </div>
    `;
    mountEl.querySelector("#ltFlashBtn").onclick = () => { sfx.click(); openFlashcardsModal(unitData); };
    mountEl.querySelector("#ltBlitzBtn").onclick = () => { sfx.click(); openBlitzModal(unitData); };
    mountEl.querySelector("#ltDrawBtn").onclick = () => { sfx.click(); toggleScratchpadDrawer(); };
    mountEl.querySelector("#ltFocusBtn").onclick = () => { sfx.click(); toggleFocusSprint(); };
  }

  // 17. Akıllı İpucu Motoru (Ders/Alıştırmada Açık Pedagojik İpucu, Sınavda Yönlendirici Stratejik İpucu)
  //     + Sakin Konu-Duyarlı Hareketli Arka Plan & Mikro-Parıltı Efektleri
  function getSmartHint(act, slideObj, mode = "full", subjectId = "") {
    const a = act || {};
    const s = slideObj || {};
    const rawPrompt = String(a.prompt || "").replace(/<[^>]+>/g, " ").trim();
    const pl = rawPrompt.toLocaleLowerCase("tr-TR");
    const subj = String(subjectId || "").toUpperCase();

    // A) QUIZ MODU: Cevabı %100 ele vermeyen, düşündürücü stratejik ipucu!
    if (mode === "quiz") {
      if (/\bdeğildir\b|\bolamaz\b|\byanlıştır\b|\bsöylenemez\b|\byoktur\b/.test(pl)) {
        return "Soru kökündeki olumsuz ifadeye (DEĞİLDİR / OLAMAZ / YANLIŞTIR) çok dikkat et! Doğru olan 3 seçeneği eleyerek ilerle.";
      }
      if (subj === "MAT" || a.type === "numeric" || a.type === "problem3line") {
        if (/[□?△]/.test(rawPrompt) && /[−\-]/.test(rawPrompt)) return "Çıkarma işleminde eksilen, çıkan ve fark arasındaki ters işlem ilişkisini düşün.";
        if (/[□?△]/.test(rawPrompt) && /\+/.test(rawPrompt)) return "Toplamada verilmeyen toplananı bulmak için toplam ile bilinen toplanan arasındaki farkı düşün.";
        if (/yuvarla/.test(pl)) return "En yakın onluk için birler basamağına (5 kuralı), en yakın yüzlük için son iki basamağa (50 kuralı) odaklan.";
        if (/\b\d{1,2}\/\d{1,2}\b|kesir|payda/.test(pl)) return "Kesirde paydanın bütünün eş parça sayısını, payın ise seçilen parça sayısını gösterdiğini hatırla.";
        if (/çevre|alan|kenar/.test(pl)) return "Şeklin tüm kenarlarının toplamı mı (çevre) yoksa kapladığı yüzey mi (alan) soruluyor, birimleri kontrol et.";
        if (/saat|dakika|gün|yıl/.test(pl)) return "Zaman birimleri arasındaki dönüşüm oranını (60 dakika / 24 saat) dikkate alarak adım adım ilerle.";
        if (/÷|böl/.test(pl)) return "Bölme işleminde en büyük basamaktan başla ve kalanın bölenden küçük olması gerektiğini unutma.";
        return "Verilen sayıları, basamak sıralarını ve hangi işlemin istendiğini yukarıdaki çalışma alanında adım adım kontrol et.";
      }
      if (subj === "FEN") {
        if (/mıknatıs|kutup/.test(pl)) return "Aynı ve zıt mıknatıs kutuplarının birbirine nasıl etki ettiğini ve hangi maddeleri çektiğini hatırla.";
        if (/devre|ampul|pil|anahtar/.test(pl)) return "Elektrik akımının kesintisiz dolaşabilmesi için tüm devre elemanlarının tam ve anahtarın kapalı olması gerekir.";
        if (/dünya|dönme|dolanma|mevsim|gece/.test(pl)) return "Dünya'nın kendi ekseni etrafındaki 24 saatlik hareketi ile Güneş etrafındaki 1 yıllık hareketini ayırt et.";
        return "Sorudaki deney veya gözlem durumunun neden-sonuç ilişkisini düşünerek bilimsel kuralı hatırla.";
      }
      if (subj === "ING" || subj === "ARP") {
        if (a.type === "wordOrder") return "Cümleye kiminle veya hangi eylem/soru kelimesiyle başlandığına ve sondaki noktalama işaretine dikkat et.";
        return "Diyalogdaki anahtar soru kelimesine ve nezaket/zaman ipuçlarına odaklanarak bağlama en uygun ifadeyi seç.";
      }
      if (subj === "TRF") return "Trafikte her zaman hızdan önce can güvenliğini ve levhanın geometrik şeklini (üçgen: uyarı, daire: yasaklama, kare: bilgi) düşün.";
      if (subj === "TUR") return "Cümlenin bütününe göre kelimenin gerçek mi mecaz mı kullanıldığına ve noktalama işaretinin görevine odaklan.";
      return "Soru kökündeki anahtar kelimelerin altını zihninde çiz ve seçenekleri konu kurallarıyla karşılaştır.";
    }

    // B) DERS & ALIŞTIRMA MODU (full): Açık, öğretici ve yol gösterici akıllı ipucu!
    const explicit = String(a.hint || s.hint || "").trim();
    if (explicit) return explicit;

    // Verilmeyen terim ve matematiksel akıllı ipuçları
    if (/\d+\s*[−\-]\s*[□?△_]+\s*=/.test(rawPrompt)) {
      return "Çıkarma işleminde verilmeyen <strong>çıkanı (□)</strong> bulmak için <strong>Eksilen − Fark = Çıkan</strong> kuralını uygula! Yukarıdaki alt alta çıkarma tahtasını kullanabilirsin.";
    }
    if (/[□?△_]+\s*[−\-]\s*\d+\s*=/.test(rawPrompt)) {
      return "Çıkarma işleminde en baştaki <strong>eksileni (□)</strong> bulmak için <strong>Fark + Çıkan = Eksilen</strong> toplama işlemini yap!";
    }
    if (/[□?△_]+.*\+.*=|.*\+\s*[□?△_]+\s*=/.test(rawPrompt)) {
      return "Toplama işleminde verilmeyen <strong>toplananı (□)</strong> bulmak için <strong>Toplam − Verilen Toplanan</strong> çıkarma işlemini yap!";
    }
    if (/yuvarla/.test(pl)) {
      return "Yuvarlama Kuralı: En yakın <strong>onluk</strong> için birler basamağı 5 ve üzeriyse üst onluğa; en yakın <strong>yüzlük</strong> için son iki basamak 50 ve üzeriyse üst yüzlüğe yuvarlanır.";
    }
    if (/\b\d{1,2}\/\d{1,2}\b/.test(rawPrompt)) {
      return "Paydalar eşitse payları topla veya çıkar, paydayı aynen yaz! Bir tamı (1), paydaya göre <em>n/n</em> şeklinde kesre çevirebilirsin.";
    }
    if (a.type === "matchPairs") return "Önce en emin olduğun iki kartı eşleştir; kalan kartlar arasında anlam ve anahtar kelime bağlantısı kur!";
    if (a.type === "sortBuckets") return "Her kartın özelliğini düşün: Önce kartı seç (parlasın), ardından ait olduğu grup kutusuna tıkla!";
    if (a.type === "wordOrder") return "Büyük harfle başlayan kelime genellikle cümlenin başıdır, noktalama işareti olan kelime ise sonda yer alır!";
    if (a.type === "fillBlank" && Array.isArray(a.wordBank) && a.wordBank.length) {
      return "Boşluğun hemen önündeki ve arkasındaki ipucu kelimelere bak; kelime kutusundaki seçenekleri cümleye tek tek yerleştirerek anlamı kontrol et.";
    }
    if (s.curiosityHook) {
      return `Slayttaki ana fikri hatırla: ${String(s.curiosityHook).replace(/<[^>]+>/g, " ").trim()}`;
    }
    return "Slayttaki görsel şemayı ve kalın yazılmış anahtar kavramları inceleyerek doğru seçeneğe adım adım ulaşabilirsin!";
  }

  function renderSmartHintControls(container, act, slideObj, opts = {}) {
    if (!container || !act) return;
    if (container.querySelector("[data-smart-hint-wrap]")) return;
    const mode = opts.mode || "full"; // "full" | "quiz"
    const subjectId = opts.subjectId || "";
    const hintText = getSmartHint(act, slideObj, mode, subjectId);
    const solSteps = (mode !== "quiz") ? (act.solutionSteps || (slideObj && slideObj.solutionSteps) || "") : "";

    const wrap = document.createElement("div");
    wrap.setAttribute("data-smart-hint-wrap", "1");
    wrap.className = "smart-hint-toolbar";

    if (hintText) {
      const btnHint = document.createElement("button");
      btnHint.type = "button";
      btnHint.className = "btn btn-outline btn-sm smart-hint-btn";
      btnHint.innerHTML = mode === "quiz" ? "🧭 Düşünme İpucu" : "💡 İpucu Göster";

      const hintBox = document.createElement("div");
      hintBox.className = "smart-hint-panel" + (mode === "quiz" ? " quiz-subtle" : "");
      hintBox.innerHTML = mode === "quiz"
        ? `🧭 <strong>Stratejik Düşünme İpucu:</strong> ${formatMathHtml(hintText)}`
        : `💡 <strong>Akıllı İpucu:</strong> ${formatMathHtml(hintText)}`;

      btnHint.onclick = (ev) => {
        const open = hintBox.classList.toggle("show");
        if (open) {
          sfx.hint();
          spawnSparkleBurst(ev.currentTarget);
        } else {
          sfx.click();
        }
      };
      wrap.appendChild(btnHint);
      container.appendChild(wrap);
      container.appendChild(hintBox);
    }

    if (solSteps) {
      const btnSol = document.createElement("button");
      btnSol.type = "button";
      btnSol.className = "btn btn-outline btn-sm smart-sol-btn";
      btnSol.innerHTML = "📖 Adım Adım Çözüm";

      const solBox = document.createElement("div");
      solBox.className = "smart-sol-panel";
      solBox.innerHTML = `📖 <strong>Adım Adım Çözüm:</strong><div style="margin-top:4px;">${formatMathHtml(solSteps)}</div>`;
      btnSol.onclick = () => {
        const open = solBox.classList.toggle("show");
        if (open) sfx.flip(); else sfx.click();
      };
      wrap.appendChild(btnSol);
      if (!wrap.parentElement) container.appendChild(wrap);
      container.appendChild(solBox);
    }
  }

  // Micro-Sparkle Burst around clicked interactive elements (weightless, 450ms, zero distraction)
  function spawnSparkleBurst(elOrEvent) {
    if (typeof document === "undefined" || document.body.classList.contains("zen-focus")) return;
    let cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    if (elOrEvent && typeof elOrEvent.clientX === "number" && elOrEvent.clientX > 0) {
      cx = elOrEvent.clientX; cy = elOrEvent.clientY;
    } else if (elOrEvent && elOrEvent.getBoundingClientRect) {
      const r = elOrEvent.getBoundingClientRect();
      cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    }
    const colors = ["#fbbf24", "#38bdf8", "#a855f7", "#10b981", "#f472b6"];
    for (let i = 0; i < 9; i++) {
      const sp = document.createElement("span");
      sp.className = "jjj-micro-sparkle";
      const ang = (Math.PI * 2 * i) / 9 + (Math.random() - 0.5) * 0.35;
      const dist = 24 + Math.random() * 28;
      sp.style.left = `${cx}px`;
      sp.style.top = `${cy}px`;
      sp.style.setProperty("--dx", `${(Math.cos(ang) * dist).toFixed(1)}px`);
      sp.style.setProperty("--dy", `${(Math.sin(ang) * dist).toFixed(1)}px`);
      sp.style.background = colors[i % colors.length];
      document.body.appendChild(sp);
      setTimeout(() => sp.remove(), 480);
    }
  }

  // Non-Distracting Subject-Aware Animated Floating Background (concentrated in outer side margins!)
  let ambientSubject = "";
  let ambientAnimStarted = false;
  function mountAmbientBackground(subjectId = "") {
    if (subjectId) ambientSubject = String(subjectId).toUpperCase();
    if (typeof window === "undefined" || typeof document === "undefined") return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (ambientAnimStarted) return;
    ambientAnimStarted = true;

    const cvs = document.createElement("canvas");
    cvs.id = "jjjAmbientCanvas";
    cvs.className = "jjj-ambient-canvas no-print";
    document.body.prepend(cvs);
    const ctx = cvs.getContext("2d");

    let w = window.innerWidth, h = window.innerHeight;
    const resize = () => {
      w = window.innerWidth; h = window.innerHeight;
      cvs.width = w; cvs.height = h;
    };
    resize();
    window.addEventListener("resize", resize);

    let mx = 0, my = 0;
    window.addEventListener("pointermove", (e) => {
      mx = (e.clientX / Math.max(1, w) - 0.5) * 14;
      my = (e.clientY / Math.max(1, h) - 0.5) * 14;
    }, { passive: true });

    const GLYPHS = {
      MAT: ["✦", "△", "□", "○", "+", "◇"],
      FEN: ["✦", "⚛", "○", "✧", "🍃", "★"],
      TUR: ["✦", "✧", "★", "♪", "○", "✿"],
      ING: ["✦", "★", "✧", "♪", "○", "◈"],
      ARP: ["✦", "✧", "★", "◇", "○", "◈"],
      SOS: ["✦", "✧", "★", "◇", "○", "◈"],
      TRF: ["✦", "△", "○", "□", "✧", "★"],
      DIN: ["✦", "✧", "★", "◇", "○", "✿"],
      DEFAULT: ["✦", "★", "✧", "○", "◇", "△"]
    };
    const COLORS = ["#38bdf8", "#818cf8", "#f59e0b", "#34d399", "#f472b6", "#a78bfa"];

    // Place items gently in the LEFT (2%..15%) and RIGHT (85%..98%) margins so center reading area stays 100% calm!
    const items = Array.from({ length: 18 }, (_, i) => {
      const leftSide = i % 2 === 0;
      const rx = leftSide ? (0.02 + Math.random() * 0.13) : (0.85 + Math.random() * 0.13);
      return {
        rx,
        y: Math.random() * h,
        size: 13 + Math.random() * 14,
        vy: -0.18 - Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.008,
        gIdx: i % 6,
        color: COLORS[i % COLORS.length],
        depth: 0.4 + Math.random() * 0.7
      };
    });

    function drawFrame() {
      requestAnimationFrame(drawFrame);
      if (document.hidden || document.body.classList.contains("zen-focus")) {
        ctx.clearRect(0, 0, w, h);
        return;
      }
      ctx.clearRect(0, 0, w, h);
      if (ambientGlowBoost > 0.01) ambientGlowBoost *= 0.94; else ambientGlowBoost = 0;
      const isDark = document.body.classList.contains("theme-dark") || document.body.classList.contains("theme-space");
      const baseAlpha = (isDark ? 0.20 : 0.16) + ambientGlowBoost * 0.22;
      const glyphSet = GLYPHS[ambientSubject] || GLYPHS.DEFAULT;

      items.forEach((it) => {
        it.y += it.vy - ambientGlowBoost * 0.6;
        it.phase += 0.015;
        it.rot += it.vrot;
        if (it.y < -30) it.y = h + 30;
        const x = it.rx * w + Math.sin(it.phase) * 10 + mx * it.depth;
        const y = it.y + my * it.depth;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(it.rot);
        ctx.globalAlpha = baseAlpha;
        ctx.fillStyle = it.color;
        ctx.font = `700 ${Math.round(it.size * (1 + ambientGlowBoost * 0.25))}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(glyphSet[it.gIdx], 0, 0);
        ctx.restore();
      });
    }
    requestAnimationFrame(drawFrame);
  }

  function injectFooter() {
    const el = document.getElementById("siteFooter");
    if (el && window.PLATFORM_CONFIG) {
      el.innerHTML = `
        <div><strong>${window.PLATFORM_CONFIG.COPYRIGHT_TEXT}</strong> • Türkiye Müfredatına Uyumlu Kendi Kendine Öğrenme Platformu</div>
        <div class="footer-links">
          <a href="kvkk.html">KVKK Aydınlatma Metni</a>
          <a href="gizlilik.html">Gizlilik ve Çerez Politikası</a>
          <a href="kullanim-kosullari.html">Kullanım Koşulları</a>
          <a href="hakkimizda.html">Hakkımızda & İletişim</a>
          <a href="#" id="footerFeedbackLink">💬 Geri Bildirim Gönder</a>
        </div>
      `;
      const fLink = document.getElementById("footerFeedbackLink");
      if (fLink) fLink.onclick = (e) => { e.preventDefault(); openFeedbackModal(); };
    }
    const hud = document.querySelector(".topbar .hud-group");
    if (hud && !hud.querySelector("[data-jjj-theme-toggle]")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "theme-toggle-btn";
      btn.setAttribute("data-jjj-theme-toggle", "1");
      btn.textContent = getDarkMode() ? "☀️ Açık" : "🌙 Koyu";
      btn.onclick = () => { toggleDarkMode(); sfx.click(); };
      hud.prepend(btn);
    }
    if (!document.getElementById("jjjFloatingFeedbackBtn")) {
      const fab = document.createElement("button");
      fab.id = "jjjFloatingFeedbackBtn";
      fab.type = "button";
      fab.className = "jjj-feedback-fab no-print";
      fab.title = "Öğrenci, Veli ve Öğretmen Geri Bildirimi";
      fab.innerHTML = "💬 <span>Geri Bildirim</span>";
      fab.onclick = () => { sfx.click(); openFeedbackModal(); };
      document.body.appendChild(fab);
    }
  }

  function setupMobileUX() {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    const file = (window.location.pathname.split("/").pop() || "").toLowerCase();
    const isStudyPage = /lesson|practice|quiz|challenge/.test(file);
    if (isStudyPage) {
      document.body.classList.add("study-mode-page");
      if (!document.getElementById("jjjMobileStudyBar")) {
        const bar = document.createElement("div");
        bar.id = "jjjMobileStudyBar";
        bar.className = "mobile-study-bar no-print";
        bar.innerHTML = `
          <a href="index.html" class="btn btn-outline btn-sm" style="padding:5px 10px;">← Ana Sayfa</a>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="theme-toggle-btn" data-jjj-theme-toggle="1" style="padding:4px 9px;font-size:0.78rem;">${getDarkMode() ? "🚀 Arena" : "☀️ Lab"}</button>
            <button type="button" class="btn btn-outline btn-sm" id="mobSfxBtn" style="padding:4px 9px;font-size:0.78rem;">${sfx.getPackMeta().label}</button>
          </div>
        `;
        document.body.prepend(bar);
        const tBtn = bar.querySelector("[data-jjj-theme-toggle]");
        if (tBtn) tBtn.onclick = () => { toggleDarkMode(); sfx.click(); };
        const sBtn = bar.querySelector("#mobSfxBtn");
        if (sBtn) sBtn.onclick = () => { sfx.toggle(); sBtn.textContent = sfx.getPackMeta().label; };
      }
    }

    // Mobile Virtual Keyboard Helper: keeps focused input & submit button visible above keyboard
    let kbBlurTimer = null;
    document.addEventListener("focusin", (e) => {
      const el = e.target;
      if (!el || !el.matches || !el.matches("input, textarea, select")) return;
      if (el.type === "checkbox" || el.type === "radio" || el.type === "range" || el.type === "button") return;
      if (kbBlurTimer) { clearTimeout(kbBlurTimer); kbBlurTimer = null; }
      document.body.classList.add("kb-open");
      setTimeout(() => {
        try {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        } catch (err) {}
      }, 240);
    });
    document.addEventListener("focusout", () => {
      kbBlurTimer = setTimeout(() => {
        document.body.classList.remove("kb-open");
      }, 180);
    });
    if (window.visualViewport) {
      const baseH = window.innerHeight;
      window.visualViewport.addEventListener("resize", () => {
        const isSmall = window.visualViewport.height < baseH * 0.78;
        document.body.classList.toggle("kb-open", isSmall);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    updateDailyStreak();
    applyTheme();
    injectFooter();
    setupMobileUX();
    mountAmbientBackground();
    trackPageActivity("VISIT");

    // Tactile micro-hover chime & click sparkle on interactive cards/options
    document.body.addEventListener("pointerenter", (e) => {
      const t = e.target;
      if (t && t.matches && t.matches(".option-btn, .match-card, .chip, .word-chip, .lt-btn, .bento-tile")) {
        sfx.hover();
      }
    }, true);
    document.body.addEventListener("click", (e) => {
      const btn = e.target && e.target.closest && e.target.closest(".btn, .option-btn, .slide-dot, .chip, .word-chip, .lt-btn, .match-card");
      if (btn && document.body.classList.contains("arcade-student")) {
        const rect = btn.getBoundingClientRect();
        const rip = document.createElement("span");
        rip.className = "jjj-ripple";
        const sz = Math.max(rect.width, rect.height) * 1.1;
        rip.style.width = `${sz}px`;
        rip.style.height = `${sz}px`;
        rip.style.left = `${(e.clientX ? e.clientX - rect.left : rect.width / 2) - sz / 2}px`;
        rip.style.top = `${(e.clientY ? e.clientY - rect.top : rect.height / 2) - sz / 2}px`;
        btn.classList.add("ripple-host");
        btn.appendChild(rip);
        setTimeout(() => rip.remove(), 520);
      }
      const t = e.target && e.target.closest && e.target.closest(".option-btn.correct, .btn-primary, .btn-success, .btn-accent, .btn-purple");
      if (t) spawnSparkleBurst(e);
    });
  });


  // Free Math Sandbox / Yan Yana Hesaplama & Asal Çarpan Atölyesi (v4.2)

  function attachInteractiveSvgGraphs(rootEl) {
    const scope = rootEl || document;
    scope.querySelectorAll('svg[data-jjj-graph="even-odd-roots"]').forEach(svg => {
      if (svg.dataset.jjjBound === "1") return;
      svg.dataset.jjjBound = "1";

      const bindDrag = (cfg) => {
        const dot = svg.querySelector("#" + cfg.dotId);
        const mir = svg.querySelector("#" + cfg.mirId);
        const mirLine = svg.querySelector("#" + cfg.mirLineId);
        const gx = svg.querySelector("#" + cfg.gxId);
        const gy = svg.querySelector("#" + cfg.gyId);
        const lbl = svg.querySelector("#" + cfg.lblId);
        const mirLbl = svg.querySelector("#" + cfg.mirLblId);
        const msg = svg.querySelector("#" + cfg.msgId);
        if (!dot) return;

        const fmt = (n) => {
          const s = Number.isInteger(n) ? String(Math.abs(n)) : Math.abs(n).toFixed(1).replace(".", ",");
          return (n > 0 ? "+" : n < 0 ? "−" : "") + s;
        };

        const updateAt = (rawX) => {
          const x = Math.max(-5, Math.min(5, Math.round(rawX * 2) / 2));
          const y = cfg.isAbs ? Math.abs(x) : x;
          const mx = -x;
          const my = cfg.isAbs ? Math.abs(mx) : mx;

          const px = cfg.ox + x * cfg.sx;
          const py = cfg.oy - y * cfg.sy;
          const mpx = cfg.ox + mx * cfg.sx;
          const mpy = cfg.oy - my * cfg.sy;

          dot.setAttribute("cx", px.toFixed(1));
          dot.setAttribute("cy", py.toFixed(1));
          if (mir) {
            mir.setAttribute("cx", mpx.toFixed(1));
            mir.setAttribute("cy", mpy.toFixed(1));
          }
          if (mirLine) {
            mirLine.setAttribute("x1", px.toFixed(1));
            mirLine.setAttribute("y1", py.toFixed(1));
            mirLine.setAttribute("x2", mpx.toFixed(1));
            mirLine.setAttribute("y2", mpy.toFixed(1));
          }
          if (gx) {
            gx.setAttribute("x1", px.toFixed(1));
            gx.setAttribute("x2", px.toFixed(1));
            gx.setAttribute("y1", py.toFixed(1));
            gx.setAttribute("y2", cfg.oy.toFixed(1));
          }
          if (gy) {
            gy.setAttribute("x1", cfg.ox.toFixed(1));
            gy.setAttribute("x2", px.toFixed(1));
            gy.setAttribute("y1", py.toFixed(1));
            gy.setAttribute("y2", py.toFixed(1));
          }
          if (lbl) {
            lbl.textContent = `(${fmt(x)}, ${fmt(y)})`;
            const isLeft = x < 0 || (x === 0);
            lbl.setAttribute("x", (px + (isLeft ? -11 : 11)).toFixed(1));
            lbl.setAttribute("y", (py - 9).toFixed(1));
            lbl.setAttribute("text-anchor", isLeft ? "end" : "start");
          }
          if (mirLbl) {
            if (x === 0) {
              mirLbl.setAttribute("opacity", "0");
            } else {
              mirLbl.setAttribute("opacity", "1");
              mirLbl.textContent = `(${fmt(mx)}, ${fmt(my)})`;
              const mIsLeft = mx < 0;
              mirLbl.setAttribute("x", (mpx + (mIsLeft ? -11 : 11)).toFixed(1));
              mirLbl.setAttribute("y", (mpy + (cfg.isAbs ? -9 : 17)).toFixed(1));
              mirLbl.setAttribute("text-anchor", mIsLeft ? "end" : "start");
            }
          }
          if (msg) {
            msg.textContent = cfg.isAbs
              ? `x = ${fmt(x)} ve ${fmt(mx)} için de sonuç ${fmt(y)} (simetrik, daima ≥ 0!)`
              : `x = ${fmt(x)} → ${fmt(y)}  |  karşıt x = ${fmt(mx)} → ${fmt(my)} (işaret korunur!)`;
          }
        };

        let dragging = false;
        const svgPt = (ev) => {
          const pt = svg.createSVGPoint();
          pt.x = ev.clientX;
          pt.y = ev.clientY;
          const ctm = svg.getScreenCTM();
          return ctm ? pt.matrixTransform(ctm.inverse()) : { x: cfg.ox, y: cfg.oy };
        };

        const startDrag = (ev, activeDot) => {
          dragging = true;
          activeDot.setPointerCapture(ev.pointerId);
          activeDot.style.cursor = "grabbing";
          ev.preventDefault();
        };
        const moveDrag = (ev) => {
          if (!dragging) return;
          const sp = svgPt(ev);
          updateAt((sp.x - cfg.ox) / cfg.sx);
        };
        const endDrag = () => {
          dragging = false;
          dot.style.cursor = "grab";
          if (mir) mir.style.cursor = "grab";
        };

        dot.style.cursor = "grab";
        dot.style.touchAction = "none";
        dot.addEventListener("pointerdown", (ev) => startDrag(ev, dot));
        dot.addEventListener("pointermove", moveDrag);
        dot.addEventListener("pointerup", endDrag);
        dot.addEventListener("pointercancel", endDrag);

        if (mir) {
          mir.style.cursor = "grab";
          mir.style.touchAction = "none";
          mir.addEventListener("pointerdown", (ev) => startDrag(ev, mir));
          mir.addEventListener("pointermove", (ev) => {
            if (!dragging) return;
            const sp = svgPt(ev);
            updateAt(-((sp.x - cfg.ox) / cfg.sx));
          });
          mir.addEventListener("pointerup", endDrag);
          mir.addEventListener("pointercancel", endDrag);
        }

        const panel = svg.querySelector("#" + cfg.dotId + "Panel");
        if (panel) {
          panel.style.cursor = "pointer";
          panel.addEventListener("click", (ev) => {
            if (ev.target === dot || ev.target === mir) return;
            const sp = svgPt(ev);
            updateAt((sp.x - cfg.ox) / cfg.sx);
          });
        }
      };

      // Generous non-overlapping coordinate frames inside viewBox 760x316
      bindDrag({
        dotId: "jjjDragEven", mirId: "jjjMirEven", mirLineId: "jjjMirLineEven",
        gxId: "jjjGuideEvenX", gyId: "jjjGuideEvenY",
        lblId: "jjjLblEven", mirLblId: "jjjMirLblEven", msgId: "jjjMsgEven",
        ox: 195, oy: 222, sx: 20, sy: 18, isAbs: true
      });
      bindDrag({
        dotId: "jjjDragOdd", mirId: "jjjMirOdd", mirLineId: "jjjMirLineOdd",
        gxId: "jjjGuideOddX", gyId: "jjjGuideOddY",
        lblId: "jjjLblOdd", mirLblId: "jjjMirLblOdd", msgId: "jjjMsgOdd",
        ox: 565, oy: 180, sx: 20, sy: 12, isAbs: false
      });
    });
  }

  function attachFreeMathSandbox(containerEl, opts) {
    if (!containerEl || containerEl.querySelector(".free-sandbox-wrap")) return;
    const actBox = containerEl.querySelector(".activity-box");
    const wrap = document.createElement("div");
    wrap.className = "free-sandbox-wrap side-panel";
    const id = "fsb_" + Math.random().toString(36).slice(2, 8);
    wrap.innerHTML = `
      <div class="fsb-head-row">
        <strong>🧮 Hesap &amp; Simülasyon Lab</strong>
        <span style="font-size:0.72rem;color:#94a3b8;">Çevrimdışı + Dış Araçlar</span>
      </div>
      <div class="fsb-ext-bar" aria-label="Harici simülasyon ve hesap araçları">
        <a href="https://www.geogebra.org/calculator" target="_blank" rel="noopener noreferrer" class="fsb-ext-link" title="GeoGebra Hesap Makinesi ve Geometri">GeoGebra ↗</a>
        <a href="https://www.desmos.com/scientific" target="_blank" rel="noopener noreferrer" class="fsb-ext-link" title="Desmos Bilimsel Hesap Makinesi">Desmos ↗</a>
        <a href="https://phet.colorado.edu/tr/simulations/filter?subjects=math" target="_blank" rel="noopener noreferrer" class="fsb-ext-link" title="PhET Etkileşimli Simülasyonlar">PhET ↗</a>
        <a href="https://javalab.org/en/" target="_blank" rel="noopener noreferrer" class="fsb-ext-link" title="JavaLab İnteraktif Simülasyonlar">JavaLab ↗</a>
        <a href="https://polypad.amplify.com/p" target="_blank" rel="noopener noreferrer" class="fsb-ext-link" title="Mathigon Polypad Sanal Matematik Araçları">Polypad ↗</a>
      </div>
      <div class="fsb-tabs">
        <button type="button" class="fsb-tab active" data-t="calc">🔢 Hesapla</button>
        <button type="button" class="fsb-tab" data-t="factor">🌳 Çarpan / Kök</button>
        <button type="button" class="fsb-tab" data-t="like">➕ Benzer Kök</button>
      </div>
      <div class="fsb-body" id="${id}_calc">
        <div class="fsb-quick">
          <button type="button" class="fsb-key" data-ins="sqrt()">√( )</button>
          <button type="button" class="fsb-key" data-ins="cbrt()">∛( )</button>
          <button type="button" class="fsb-key" data-ins="^">xⁿ</button>
          <button type="button" class="fsb-key" data-ins="10^">10ⁿ</button>
          <button type="button" class="fsb-key" data-ins="/">Kesir</button>
          <button type="button" class="fsb-key" data-ins=" * ">×</button>
        </div>
        <div class="fsb-row">
          <input type="text" class="text-input fsb-input" id="${id}_inp" placeholder="Örn: sqrt(12) * sqrt(27)" />
          <button type="button" class="btn btn-primary btn-sm" id="${id}_eval">=</button>
        </div>
        <div class="fsb-preview" id="${id}_out">İşlemini yazıp <strong>=</strong> tuşuna bas.</div>
        <div class="fsb-hist" id="${id}_hist"></div>
      </div>
      <div class="fsb-body" id="${id}_factor" style="display:none;">
        <div style="font-size:0.82rem;color:#94a3b8;margin-bottom:6px;">Sayıyı analiz et ve kökten çıkar veya katsayıyı kök içine al:</div>
        <div class="fsb-row" style="margin-bottom:6px;">
          <input type="number" class="text-input fsb-input" id="${id}_fnum" placeholder="Örn: 48, 27, 72" min="2" max="100000" />
          <button type="button" class="btn btn-primary btn-sm" id="${id}_fbtn">Ayır</button>
        </div>
        <div class="fsb-row" style="margin-bottom:6px;">
          <input type="number" class="text-input" id="${id}_coef" placeholder="a" style="width:68px;" />
          <span style="font-weight:800;">√</span>
          <input type="number" class="text-input" id="${id}_rad" placeholder="b" style="width:76px;" />
          <button type="button" class="btn btn-outline btn-sm" id="${id}_inbtn">İçeri Al</button>
        </div>
        <div class="fsb-preview" id="${id}_fout">Sonuç burada görünecek...</div>
      </div>
      <div class="fsb-body" id="${id}_like" style="display:none;">
        <div style="font-size:0.8rem;color:#94a3b8;margin-bottom:6px;">Önce kendi terimlerini sadeleştirip katsayıları aşağıda adım adım topla:</div>
        <div class="fsb-like-row">
          <input type="number" class="text-input" id="${id}_lc1" value="1" style="width:58px;" aria-label="1. katsayı" />
          <span style="font-weight:800;">√</span>
          <input type="number" class="text-input" id="${id}_lr1" value="3" min="1" style="width:60px;" aria-label="1. kök içi" />
          <select class="text-input" id="${id}_lop1" style="width:54px;padding:4px 6px;">
            <option value="+">+</option><option value="-">−</option>
          </select>
          <input type="number" class="text-input" id="${id}_lc2" value="1" style="width:58px;" aria-label="2. katsayı" />
          <span style="font-weight:800;">√</span>
          <input type="number" class="text-input" id="${id}_lr2" value="3" min="1" style="width:60px;" aria-label="2. kök içi" />
          <button type="button" class="btn btn-primary btn-sm" id="${id}_lbtn">Birleştir</button>
        </div>
        <div class="fsb-preview" id="${id}_lout" style="margin-top:8px;">Aynı kök içi (ör. √3) olduğunda katsayılar toplanır veya çıkarılır.</div>
      </div>
    `;

    // Place side-by-side next to activity-box on wide screens!
    if (actBox && !containerEl.classList.contains("jjj-split-ready")) {
      const grid = document.createElement("div");
      grid.className = "jjj-split-activity";
      actBox.parentNode.insertBefore(grid, actBox);
      grid.appendChild(actBox);
      grid.appendChild(wrap);
      containerEl.classList.add("jjj-split-ready");
    } else {
      containerEl.appendChild(wrap);
    }

    // Tab switching
    wrap.querySelectorAll(".fsb-tab").forEach(tb => {
      tb.onclick = () => {
        wrap.querySelectorAll(".fsb-tab").forEach(x => x.classList.remove("active"));
        tb.classList.add("active");
        const t = tb.dataset.t;
        wrap.querySelector(`#${id}_calc`).style.display = t === "calc" ? "block" : "none";
        wrap.querySelector(`#${id}_factor`).style.display = t === "factor" ? "block" : "none";
        wrap.querySelector(`#${id}_like`).style.display = t === "like" ? "block" : "none";
      };
    });

    // Like-Radicals Combiner (step-by-step helper)
    const lbtn = wrap.querySelector(`#${id}_lbtn`);
    if (lbtn) {
      lbtn.onclick = () => {
        const c1 = parseFloat(wrap.querySelector(`#${id}_lc1`).value || "0");
        const r1 = Math.max(1, parseInt(wrap.querySelector(`#${id}_lr1`).value || "1", 10));
        const op = wrap.querySelector(`#${id}_lop1`).value;
        const c2 = parseFloat(wrap.querySelector(`#${id}_lc2`).value || "0");
        const r2 = Math.max(1, parseInt(wrap.querySelector(`#${id}_lr2`).value || "1", 10));
        const lout = wrap.querySelector(`#${id}_lout`);
        const simp = (n) => {
          let out = 1, rem = n;
          for (let d = 2; d * d <= rem; d++) {
            while (rem % (d * d) === 0) { out *= d; rem = rem / (d * d); }
          }
          return { out, rem };
        };
        const s1 = simp(r1), s2 = simp(r2);
        const k1 = c1 * s1.out, k2 = c2 * s2.out;
        const fmtTerm = (k, rem) => rem === 1 ? `${k}` : `${k}\sqrt{${rem}}`;
        if (s1.rem === s2.rem) {
          const sum = op === "+" ? k1 + k2 : k1 - k2;
          lout.innerHTML = `${formatMathHtml(`$${fmtTerm(k1, s1.rem)} ${op} ${fmtTerm(k2, s2.rem)} = ${fmtTerm(sum, s1.rem)}$`)}<br><small style="color:#86efac;">Kök içleri eşit (√${s1.rem}) olduğu için katsayılar birleşti!</small>`;
        } else {
          lout.innerHTML = `${formatMathHtml(`$${fmtTerm(k1, s1.rem)} ${op} ${fmtTerm(k2, s2.rem)}$`)}<br><small style="color:#fcd34d;">Kök içleri farklı (${s1.rem} ≠ ${s2.rem}); doğrudan toplanamaz.</small>`;
        }
      };
    }

    const inp = wrap.querySelector(`#${id}_inp`);
    const out = wrap.querySelector(`#${id}_out`);
    const hist = wrap.querySelector(`#${id}_hist`);
    wrap.querySelectorAll(".fsb-key").forEach(k => {
      k.onclick = () => {
        const ins = k.dataset.ins || "";
        const pos = inp.selectionStart != null ? inp.selectionStart : inp.value.length;
        inp.value = inp.value.slice(0, pos) + ins + inp.value.slice(pos);
        inp.focus();
      };
    });
    function safeEval(expr) {
      let e = String(expr || "").trim()
        .replace(/,/g, ".")
        .replace(/·|×/g, "*")
        .replace(/÷/g, "/")
        .replace(/−/g, "-")
        .replace(/√\s*\(/g, "Math.sqrt(")
        .replace(/√(\d+(\.\d+)?)/g, "Math.sqrt($1)")
        .replace(/sqrt\s*\(/gi, "Math.sqrt(")
        .replace(/cbrt\s*\(/gi, "Math.cbrt(")
        .replace(/∛\s*\(/g, "Math.cbrt(")
        .replace(/∛(\d+(\.\d+)?)/g, "Math.cbrt($1)")
        .replace(/abs\s*\(/gi, "Math.abs(")
        .replace(/\^/g, "**");
      if (!/^[0-9+\-*/().\sA-Za-z_]+$/.test(e)) throw new Error("Geçersiz karakter");
      const stripped = e.replace(/Math\.(sqrt|cbrt|abs)/g, "");
      if (/[A-Za-z_]/.test(stripped)) throw new Error("Desteklenmeyen ifade");
      const val = Function('"use strict"; return (' + e + ')')();
      if (typeof val !== "number" || !Number.isFinite(val)) throw new Error("Tanımsız sonuç");
      return val;
    }
    function runEval() {
      const raw = inp.value.trim();
      if (!raw) return;
      try {
        const v = safeEval(raw);
        const pretty = Number.isInteger(v) ? String(v) : Number(v.toFixed(6)).toString().replace(".", ",");
        out.innerHTML = `<span class="fsb-expr">${formatMathHtml(raw)}</span> = <strong class="fsb-res">${pretty}</strong>`;
        const row = document.createElement("div");
        row.className = "fsb-hist-item";
        row.innerHTML = `${formatMathHtml(raw)} = <strong>${pretty}</strong>`;
        hist.prepend(row);
        while (hist.children.length > 4) hist.lastChild.remove();
      } catch (err) {
        out.innerHTML = `<span style="color:#fca5a5;">⚠️ İfadeyi kontrol et: ${escapeHtml(err.message)}</span>`;
      }
    }
    wrap.querySelector(`#${id}_eval`).onclick = runEval;
    inp.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); runEval(); } });

    // Prime Factorizer & Radical Simplifier
    function primeFactorize(n) {
      const f = {};
      let x = Math.floor(Math.abs(n)), d = 2;
      while (d * d <= x) {
        while (x % d === 0) { f[d] = (f[d] || 0) + 1; x /= d; }
        d++;
      }
      if (x > 1) f[x] = (f[x] || 0) + 1;
      return f;
    }
    wrap.querySelector(`#${id}_fbtn`).onclick = () => {
      const n = parseInt(wrap.querySelector(`#${id}_fnum`).value, 10);
      const fout = wrap.querySelector(`#${id}_fout`);
      if (!n || n < 2 || n > 100000) {
        fout.innerHTML = `<span style="color:#fca5a5;">2 ile 100.000 arasında bir tam sayı gir.</span>`;
        return;
      }
      const pf = primeFactorize(n);
      const texParts = Object.entries(pf).map(([p, e]) => e > 1 ? `${p}^{${e}}` : `${p}`);
      let outC = 1, inR = 1;
      Object.entries(pf).forEach(([p, e]) => {
        const pn = Number(p);
        outC *= Math.pow(pn, Math.floor(e / 2));
        if (e % 2 === 1) inR *= pn;
      });
      const simpTex = inR === 1 ? `${outC}` : (outC === 1 ? `\\sqrt{${inR}}` : `${outC}\\sqrt{${inR}}`);
      fout.innerHTML = `${formatMathHtml(`$${n} = ${texParts.join(" \\cdot ")}$`)}<br>${formatMathHtml(`$\\sqrt{${n}} = ${simpTex}$`)}`;
    };
    wrap.querySelector(`#${id}_inbtn`).onclick = () => {
      const a = Number(wrap.querySelector(`#${id}_coef`).value);
      const b = Number(wrap.querySelector(`#${id}_rad`).value);
      const fout = wrap.querySelector(`#${id}_fout`);
      if (!Number.isFinite(a) || !Number.isFinite(b) || b < 0) {
        fout.innerHTML = `<span style="color:#fca5a5;">Geçerli a ve b ≥ 0 değerleri gir.</span>`;
        return;
      }
      const inside = a * a * b;
      const sign = a < 0 ? "-" : "";
      fout.innerHTML = formatMathHtml(`$${a}\\sqrt{${b}} = ${sign}\\sqrt{${a}^2 \\cdot ${b}} = ${sign}\\sqrt{${inside}}$`);
    };
  }
  return {
    sfx,
    fireConfetti,
    fireFireworks,
    showMascotCheer,
    celebrateStep,
    celebrateStage,
    renderExternalLabHtml,
    buildShuffledUnitOptions,
    bindExternalLabMissions,
    renderKatexSafe,
    tts,
    pulseEl,
    mountExtraActivity,
    isSafeName,
    checkFillBlankAnswer,
    normalizeNumericText,
    parseNumericAnswer,
    isNumericMatch,
    formatMathHtml,
    loadProfile,
    saveProfile,
    applyTheme,
    addRewards,
    getAvatarObj,
    getAvatarSvg,
    openAvatarModal,
    updateSlideStripAvatar,
    SVG_AVATARS,
    getEquippedFrameStyle,
    getEquippedTitle,
    getEquippedCompanion,
    renderTopbarHUD,
    escapeHtml,
    shuffleArray,
    syncToBackend,
    saveSectionProgress,
    generateVerificationCode,
    generateCertificateDataUrl,
    loadLessonJson,
    getDarkMode,
    setDarkMode,
    toggleDarkMode,
    saveResumeState,
    loadResumeState,
    clearResumeState,
    fetchCloudResumeState,
    getCurrentSchoolWeek,
    isCurrentWeekUnit,
    parentalGate,
    generateShareCardDataUrl,
    claimParentShareBonus,
    openShareModal,
    openFeedbackModal,
    trackPageActivity,
    renderVerticalMathPad,
    renderInteractiveFractionPad,
    mountLearningToolkit,
    getSmartHint,
    renderSmartHintControls,
    spawnSparkleBurst,
    mountAmbientBackground,
    getLevelInfo,
    getDailyGoalState,
    getUiStyle,
    toggleUiStyle,
    sanitizePublicNickname,
    updateDailyStreak,
    getWeeklyQuestState,
    markQuestDone,
    claimQuestReward,
    getQuickChallengeUrl,
    getHighestLegendaryOwned,
    submitHonorEntry,
    fetchHonorBoard
  };
})();

/* ============================================================================
   JJJ v5.4 MOBILE PRO UX ENGINE (Non-intrusive, Zero Desktop Regression)
   1) Mobile Fullscreen Overlay for Embedded Labs & Games (100dvh, preserves state)
   2) Automatic Responsive Card-Tables (data-label injection from <th>)
   3) Tap-to-Zoom Lightbox for SVG Diagrams (1x / 1.5x / 2.2x + pan)
   4) Sticky Mobile Bottom Bar Quick-Actions (Audio & Hint/CheatSheet)
   ============================================================================ */
(function initJJJMobileUX() {
  if (typeof window === "undefined" || window.__JJJ_MOBILE_UX_INIT__) return;
  window.__JJJ_MOBILE_UX_INIT__ = true;

  let lightboxEl = null;
  let currentZoom = 1;

  function ensureLightbox() {
    if (lightboxEl) return lightboxEl;
    lightboxEl = document.createElement("div");
    lightboxEl.className = "jjj-svg-lightbox";
    lightboxEl.setAttribute("role", "dialog");
    lightboxEl.setAttribute("aria-modal", "true");
    lightboxEl.innerHTML = `
      <div class="jjj-svg-lb-bar">
        <span class="jjj-svg-lb-title">🔍 Görsel İnceleme</span>
        <div class="jjj-svg-lb-controls">
          <button type="button" class="jjj-lb-btn" data-lb-zoom="out" aria-label="Küçült">−</button>
          <button type="button" class="jjj-lb-btn" data-lb-zoom="reset">100%</button>
          <button type="button" class="jjj-lb-btn" data-lb-zoom="in" aria-label="Büyüt">+</button>
          <button type="button" class="jjj-lb-btn jjj-lb-close" data-lb-close="1">✕ Kapat</button>
        </div>
      </div>
      <div class="jjj-svg-lb-stage">
        <div class="jjj-svg-lb-canvas" id="jjjLbCanvas"></div>
      </div>
    `;
    document.body.appendChild(lightboxEl);

    const canvas = lightboxEl.querySelector("#jjjLbCanvas");
    const resetBtn = lightboxEl.querySelector('[data-lb-zoom="reset"]');

    function applyZoom(z) {
      currentZoom = Math.max(1, Math.min(2.6, Number(z.toFixed(2))));
      const svg = canvas.querySelector("svg");
      if (svg) {
        svg.style.width = Math.round(currentZoom * 100) + "%";
        svg.style.maxWidth = "none";
      }
      resetBtn.textContent = Math.round(currentZoom * 100) + "%";
    }

    lightboxEl.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lb-zoom],[data-lb-close]");
      if (btn) {
        if (btn.dataset.lbClose) {
          lightboxEl.classList.remove("open");
          document.body.classList.remove("jjj-fs-open");
          return;
        }
        const action = btn.dataset.lbZoom;
        if (action === "in") applyZoom(currentZoom + 0.5);
        else if (action === "out") applyZoom(currentZoom - 0.5);
        else applyZoom(1);
        return;
      }
      if (e.target === lightboxEl) {
        lightboxEl.classList.remove("open");
        document.body.classList.remove("jjj-fs-open");
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lightboxEl.classList.contains("open")) {
        lightboxEl.classList.remove("open");
        document.body.classList.remove("jjj-fs-open");
      }
    });

    lightboxEl._openWithSvg = (svgNode) => {
      const clone = svgNode.cloneNode(true);
      clone.removeAttribute("width");
      clone.removeAttribute("height");
      clone.style.width = "100%";
      clone.style.height = "auto";
      clone.style.display = "block";
      canvas.innerHTML = "";
      canvas.appendChild(clone);
      applyZoom(1.35);
      lightboxEl.classList.add("open");
      document.body.classList.add("jjj-fs-open");
    };
    return lightboxEl;
  }

  function enhanceTables(root) {
    const scope = root || document;
    scope.querySelectorAll("table").forEach((tbl) => {
      if (tbl.dataset.jjjMobTable === "1") return;
      const headers = Array.from(tbl.querySelectorAll("thead th, tr:first-child th")).map((th) =>
        (th.textContent || "").trim()
      );
      if (headers.length < 3) return;
      const bodyRows = tbl.querySelectorAll("tbody tr");
      if (!bodyRows.length) return;
      tbl.classList.add("mobile-card-table");
      bodyRows.forEach((tr) => {
        Array.from(tr.children).forEach((td, idx) => {
          if (td.tagName === "TD" && headers[idx] && !td.getAttribute("data-label")) {
            td.setAttribute("data-label", headers[idx]);
          }
        });
      });
      tbl.dataset.jjjMobTable = "1";
    });
  }

  function enhanceSvgs(root) {
    const scope = root || document;
    scope.querySelectorAll("svg").forEach((svg) => {
      if (svg.dataset.jjjZoomBound === "1") return;
      if (svg.closest(".svg-rad, .jjj-svg-lightbox, .card-icon, button, .btn, .brand-badge")) return;
      const vb = svg.getAttribute("viewBox") || "";
      const vbParts = vb.trim().split(/[\s,]+/).map(Number);
      const vbW = vbParts.length === 4 ? vbParts[2] : 0;
      const rectW = svg.getBoundingClientRect ? svg.getBoundingClientRect().width : 0;
      if (Math.max(vbW, rectW) < 180) return;

      svg.dataset.jjjZoomBound = "1";
      svg.classList.add("jjj-zoomable-svg");
      const parent = svg.parentElement;
      if (parent && !parent.querySelector(".jjj-zoom-badge")) {
        if (getComputedStyle(parent).position === "static") {
          parent.style.position = "relative";
        }
        const badge = document.createElement("button");
        badge.type = "button";
        badge.className = "jjj-zoom-badge";
        badge.textContent = "🔍 Büyüt";
        badge.setAttribute("aria-label", "Görseli tam ekranda büyüt");
        badge.addEventListener("click", (e) => {
          e.stopPropagation();
          ensureLightbox()._openWithSvg(svg);
        });
        parent.appendChild(badge);
      }
      svg.addEventListener("click", () => {
        if (window.innerWidth <= 768) {
          ensureLightbox()._openWithSvg(svg);
        }
      });
    });
  }

  function syncMobileNavExtras() {
    const navBar = document.getElementById("slideNavBar");
    if (!navBar) return;
    let mid = navBar.querySelector(".mobile-nav-mid");
    if (!mid) {
      mid = document.createElement("div");
      mid.className = "mobile-nav-mid";
      const nextBtn = document.getElementById("btnNext");
      if (nextBtn) navBar.insertBefore(mid, nextBtn);
      else navBar.appendChild(mid);
    }
    mid.innerHTML = "";
    const audioPlay = document.querySelector('#slideMount .audio-bar button[data-tts-rate="0.94"]');
    if (audioPlay) {
      const aBtn = document.createElement("button");
      aBtn.type = "button";
      aBtn.className = "btn btn-outline mobile-nav-util-btn";
      aBtn.title = "Slaytı Sesli Dinle";
      aBtn.textContent = "🔊";
      aBtn.onclick = () => audioPlay.click();
      mid.appendChild(aBtn);
    }
    const hintBtn = document.querySelector("#slideMount .hint-toggle-btn, #slideMount button[data-hint], #btnCheatSheet");
    if (hintBtn) {
      const hBtn = document.createElement("button");
      hBtn.type = "button";
      hBtn.className = "btn btn-outline mobile-nav-util-btn";
      hBtn.title = hintBtn.id === "btnCheatSheet" ? "Özet Bilgi Kartı" : "İpucu Göster";
      hBtn.textContent = hintBtn.id === "btnCheatSheet" ? "📘" : "💡";
      hBtn.onclick = () => hintBtn.click();
      mid.appendChild(hBtn);
    }
  }

  // Delegate clicks for Mobile Fullscreen Overlay (Labs & Games)
  document.addEventListener("click", (e) => {
    const openBtn = e.target.closest("[data-fs-open]");
    if (openBtn) {
      const host = document.getElementById(openBtn.dataset.fsOpen);
      if (host) {
        host.classList.add("is-mobile-fullscreen");
        document.body.classList.add("jjj-fs-open");
      }
      return;
    }
    const closeBtn = e.target.closest("[data-fs-close]");
    if (closeBtn) {
      const host = document.getElementById(closeBtn.dataset.fsClose);
      if (host) {
        host.classList.remove("is-mobile-fullscreen");
        document.body.classList.remove("jjj-fs-open");
      }
      return;
    }
  });

  function runAll(root) {
    enhanceTables(root);
    enhanceSvgs(root);
    syncMobileNavExtras();
  }

  function boot() {
    runAll(document);
    const targets = ["slideMount", "quizBody", "cheatBody"].map((id) => document.getElementById(id)).filter(Boolean);
    targets.forEach((el) => {
      const obs = new MutationObserver(() => {
        requestAnimationFrame(() => runAll(el));
      });
      obs.observe(el, { childList: true, subtree: true });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
