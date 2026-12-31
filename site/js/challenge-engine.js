/**
 * JJJ — Genişletilebilir Çok Oyunculu Meydan Okuma Motoru (challenge-engine.js)
 * KVKK Uyumlu: Yalnızca takma ad, açık sohbet yok, hazır emoji tepkileri, 24 saat otomatik temizlik.
 * Çift Altyapı: Hemen çalışan Link / 6 Haneli Oda Kodu + Google Sheets liderlik tablosu + Opsiyonel Firebase Canlı Oda.
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 */
window.JJJChallenge = (function () {
  const cfg = window.PLATFORM_CONFIG || {};
  let fbDb = null;
  let fbReady = false;

  const ModeRegistry = {};
  function registerMode(modeDef) {
    if (modeDef && modeDef.id) ModeRegistry[modeDef.id] = modeDef;
  }
  (cfg.CHALLENGE_MODES || []).forEach(registerMode);

  function getModes() {
    return Object.values(ModeRegistry);
  }

  function hasFirebaseConfig() {
    const f = cfg.FIREBASE_CONFIG || {};
    return !!(f.apiKey && f.databaseURL && f.projectId);
  }

  async function initFirebaseIfConfigured() {
    if (!hasFirebaseConfig()) return false;
    if (fbReady && fbDb) return true;
    const loadScript = (src) => new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = res;
      s.onerror = rej;
      document.head.appendChild(s);
    });
    try {
      if (!window.firebase) {
        await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
        await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js");
      }
      if (!window.firebase.apps.length) {
        window.firebase.initializeApp(cfg.FIREBASE_CONFIG);
      }
      fbDb = window.firebase.database();
      fbReady = true;
      return true;
    } catch (e) {
      console.warn("Firebase yüklenemedi, asenkron moda geçiliyor:", e);
      return false;
    }
  }

  function generateRoomCode() {
    // Kahoot tarzı 5 haneli sayısal yarışma kodu (10000–99999)
    return String(Math.floor(10000 + Math.random() * 90000));
  }

  // XSS ve geçersiz parametre korumalı oda yapılandırma doğrulayıcısı
  function sanitizeRoomConfig(raw) {
    if (!raw || typeof raw !== "object") return null;
    const unitKey = String(raw.unitKey || "").trim().toUpperCase();
    if (!/^G\d+-[A-Z]+-U\d+[A-Z0-9]*$/.test(unitKey)) return null;
    const rawSec = String(raw.section || "QUIZ").trim().toUpperCase();
    const section = ["LESSON", "PRACTICE", "QUIZ"].includes(rawSec) ? rawSec : "QUIZ";
    const roomCode = String(raw.roomCode || "").replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 10) || generateRoomCode();
    const mode = ModeRegistry[raw.mode] ? String(raw.mode) : "async_duel";
    const control = raw.control === "host" ? "host" : "peer";
    const count = Math.max(1, Math.min(30, Number(raw.count) || 8));
    const timerSec = Math.max(10, Math.min(300, Number(raw.timerSec) || 20));
    const goalPts = Math.max(50, Math.min(50000, Number(raw.goalPts) || 500));
    return { roomCode, mode, unitKey, section, count, control, timerSec, goalPts };
  }

  function encodeRoomConfig(obj) {
    const clean = sanitizeRoomConfig(obj);
    const json = JSON.stringify(clean || obj);
    return btoa(unescape(encodeURIComponent(json)));
  }

  function decodeRoomConfig(token) {
    try {
      const json = decodeURIComponent(escape(atob(String(token || "").trim())));
      return sanitizeRoomConfig(JSON.parse(json));
    } catch (e) {
      return null;
    }
  }

  // 5 haneli benzersiz yarışma kodunu yerel + Firebase + Google Sheets üzerine kaydeder (çakışma korumalı)
  async function persistRoomConfig(roomCfg) {
    const clean = sanitizeRoomConfig(roomCfg);
    if (!clean) return "";

    // Önce yerel depoda çakışma varsa yeni 5 haneli kod üret
    for (let t = 0; t < 25; t++) {
      try {
        const ex = JSON.parse(localStorage.getItem(`jjj_roomcfg_${clean.roomCode}`) || "null");
        if (!ex || (Date.now() - Number(ex.ts || 0) > 86400000)) break;
        clean.roomCode = generateRoomCode();
      } catch (e) { break; }
    }

    // Google Sheets sunucusu LockService altında benzersizliğini %100 garantiler
    if (cfg.API_URL) {
      try {
        const r = await fetch(cfg.API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "saveRoomConfig", roomCode: clean.roomCode, config: clean })
        });
        const d = await r.json();
        if (d && d.ok && /^\d{5}$/.test(String(d.roomCode || ""))) {
          clean.roomCode = String(d.roomCode);
        }
      } catch (e) {}
    }

    try {
      localStorage.setItem(`jjj_roomcfg_${clean.roomCode}`, JSON.stringify({ cfg: clean, ts: Date.now() }));
    } catch (e) {}

    if (fbReady && fbDb) {
      try {
        await fbDb.ref(`jjj_rooms/${clean.roomCode}`).update({
          config: clean,
          state: "LOBBY",
          currentQ: 0,
          createdAt: Date.now(),
          expiresAt: Date.now() + 86400000
        });
      } catch (e) {}
    }

    return clean.roomCode;
  }

  // Hem tam davet linkini, hem Base64 tokenı, hem de 6 haneli kısa Oda Kodunu çözer
  async function resolveRoomInput(rawInput) {
    const raw = String(rawInput || "").trim();
    if (!raw) return null;

    // 1) URL içinde ?room= varsa çıkar
    let token = raw;
    try {
      if (/^https?:\/\//i.test(raw)) {
        const u = new URL(raw);
        token = u.searchParams.get("room") || raw;
      }
    } catch (e) {}

    // 2) Base64 token olarak dene
    const decoded = decodeRoomConfig(token);
    if (decoded) return decoded;

    // 3) 6 Haneli Kısa Oda Kodu olarak dene (örn: K7M9P2)
    const shortCode = raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    if (/^[A-Z0-9]{4,10}$/.test(shortCode)) {
      if (fbReady && fbDb) {
        try {
          const snap = await fbDb.ref(`jjj_rooms/${shortCode}/config`).once("value");
          const c = sanitizeRoomConfig(snap.val());
          if (c) return c;
        } catch (e) {}
      }
      if (cfg.API_URL) {
        try {
          const r = await fetch(`${cfg.API_URL}?action=getRoomConfig&roomCode=${encodeURIComponent(shortCode)}`);
          const d = await r.json();
          if (d.ok && d.config) {
            const c = sanitizeRoomConfig(d.config);
            if (c) return c;
          }
        } catch (e) {}
      }
      try {
        const loc = JSON.parse(localStorage.getItem(`jjj_roomcfg_${shortCode}`) || "null");
        if (loc && loc.cfg && (Date.now() - Number(loc.ts || 0) <= 86400000)) {
          const c = sanitizeRoomConfig(loc.cfg);
          if (c) return c;
        }
      } catch (e) {}
    }
    return null;
  }

  function convertToArenaQuestion(item, idFallback, slideFallback) {
    if (!item) return null;
    const s = slideFallback || {};
    if (item.type === "mcq" || item.type === "predict" || item.type === "listeningMcq" || item.type === "tf") {
      const opts = item.type === "tf" ? ["Doğru", "Yanlış"] : (item.options || []);
      if (!opts.length) return null;
      return {
        id: item.id || idFallback,
        prompt: item.prompt || item.question || s.title || "",
        options: opts,
        answerIndex: item.type === "tf" ? (item.answer === true ? 0 : 1) : Number(item.answerIndex || 0),
        tts: item.tts || s.tts || null,
        svgHtml: item.svgHtml || s.svgHtml || "",
        image: item.image || s.image || ""
      };
    }
    // Kelime bankalı fillBlank sorularını da Meydan Okuma Arenasında çoktan seçmeli olarak oynat
    if (item.type === "fillBlank" && Array.isArray(item.wordBank) && item.wordBank.length >= 2) {
      const ansArr = Array.isArray(item.answer) ? item.answer : [item.answer];
      const norm = x => String(x || "").trim().toLocaleLowerCase("tr-TR");
      const ansIdx = item.wordBank.findIndex(w => ansArr.some(a => norm(a) === norm(w)));
      if (ansIdx >= 0) {
        return {
          id: item.id || idFallback,
          prompt: item.prompt || s.title || "",
          options: item.wordBank,
          answerIndex: ansIdx,
          tts: item.tts || s.tts || null,
          svgHtml: item.svgHtml || s.svgHtml || "",
          image: item.image || s.image || ""
        };
      }
    }
    return null;
  }

  // Herhangi bir LESSON / PRACTICE / QUIZ JSON dosyasından oynanabilir soruları çıkarır
  async function extractQuestions(unitKey, section, limit = 8) {
    const safeUnit = String(unitKey || "").trim().toUpperCase();
    const safeSec = ["LESSON", "PRACTICE", "QUIZ"].includes(String(section || "").toUpperCase())
      ? String(section).toUpperCase()
      : "QUIZ";
    if (!/^G\d+-[A-Z]+-U\d+[A-Z0-9]*$/.test(safeUnit)) {
      throw new Error("Geçersiz ünite kodu.");
    }
    const filename = `${safeUnit}-${safeSec}.json`;
    const data = await AssemEngine.loadLessonJson(filename);
    const pool = [];

    if (safeSec === "QUIZ") {
      const rawQuestions = Array.isArray(data.sections)
        ? data.sections.reduce((acc, sec) => acc.concat(sec.questions || []), [])
        : (Array.isArray(data.questions) ? data.questions : []);
      rawQuestions.forEach((q, i) => {
        const converted = convertToArenaQuestion(q, `q_${i}`, null);
        if (converted) pool.push(converted);
      });
    } else if (Array.isArray(data.slides)) {
      data.slides.forEach((s, i) => {
        const converted = convertToArenaQuestion(s.activity, `s_${i}`, s);
        if (converted) pool.push(converted);
      });
    }

    return {
      meta: data.meta || { title: safeUnit, grade: "4", subject: "" },
      questions: pool.slice(0, Math.max(1, Math.min(30, Number(limit || 8))))
    };
  }

  function mergePeerScoresIntoBoard(roomCode, peersList) {
    if (!roomCode || !Array.isArray(peersList) || !peersList.length) return [];
    const localKey = `jjj_board_${roomCode}`;
    let board = [];
    try { board = JSON.parse(localStorage.getItem(localKey) || "[]"); } catch (e) {}
    peersList.forEach(p => {
      if (!p || !p.nickname) return;
      const exists = board.some(b =>
        String(b.nickname) === String(p.nickname) &&
        Number(b.score) === Number(p.score) &&
        Number(b.elapsedSec) === Number(p.elapsedSec)
      );
      if (!exists) {
        board.push({
          nickname: String(p.nickname).slice(0, 26),
          avatar: String(p.avatar || "🚀").slice(0, 8),
          score: Number(p.score || 0),
          correct: Number(p.correct || 0),
          total: Number(p.total || 0),
          elapsedSec: Number(p.elapsedSec || 1),
          ts: Number(p.ts || Date.now())
        });
      }
    });
    board.sort((a, b) => (b.score - a.score) || (a.elapsedSec - b.elapsedSec));
    try { localStorage.setItem(localKey, JSON.stringify(board.slice(0, 50))); } catch (e) {}
    return board;
  }

  function encodePeersToken(board) {
    try {
      const compact = (board || []).slice(0, 12).map(r => ({
        nickname: r.nickname, avatar: r.avatar, score: r.score,
        correct: r.correct, total: r.total, elapsedSec: r.elapsedSec
      }));
      return btoa(unescape(encodeURIComponent(JSON.stringify(compact))));
    } catch (e) { return ""; }
  }

  function decodePeersToken(tok) {
    try {
      if (!tok) return [];
      const arr = JSON.parse(decodeURIComponent(escape(atob(String(tok)))));
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }

  async function submitChallengeScore(roomCode, entry) {
    const localKey = `jjj_board_${roomCode}`;
    let board = [];
    try { board = JSON.parse(localStorage.getItem(localKey) || "[]"); } catch (e) {}
    // Aynı oyuncunun aynı odadaki eski kaydını güncelle veya ekle
    const idx = board.findIndex(b => String(b.nickname) === String(entry.nickname));
    const rec = { ...entry, ts: Date.now() };
    if (idx >= 0 && Number(board[idx].score || 0) <= Number(entry.score || 0)) {
      board[idx] = rec;
    } else if (idx < 0) {
      board.push(rec);
    }
    board.sort((a, b) => (b.score - a.score) || (a.elapsedSec - b.elapsedSec));
    try { localStorage.setItem(localKey, JSON.stringify(board.slice(0, 50))); } catch (e) {}

    if (fbReady && fbDb) {
      try {
        await fbDb.ref(`jjj_rooms/${roomCode}/scores`).push({
          nickname: entry.nickname,
          avatar: entry.avatar,
          score: entry.score,
          correct: entry.correct,
          total: entry.total,
          elapsedSec: entry.elapsedSec,
          ts: Date.now()
        });
      } catch (e) { console.warn("Firebase skor kaydı atlandı:", e); }
    }

    if (cfg.API_URL) {
      try {
        await fetch(cfg.API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "saveChallengeScore",
            roomCode,
            nickname: entry.nickname,
            avatar: entry.avatar,
            mode: entry.mode,
            unitKey: entry.unitKey,
            section: entry.section,
            score: entry.score,
            correct: entry.correct,
            total: entry.total,
            elapsedSec: entry.elapsedSec
          })
        });
      } catch (e) { console.warn("Sheets skor kaydı atlandı:", e); }
    }
    return board;
  }

  async function fetchChallengeBoard(roomCode) {
    let localBoard = [];
    try { localBoard = JSON.parse(localStorage.getItem(`jjj_board_${roomCode}`) || "[]"); } catch (e) {}

    if (fbReady && fbDb) {
      try {
        const snap = await fbDb.ref(`jjj_rooms/${roomCode}/scores`).once("value");
        const val = snap.val() || {};
        const arr = Object.values(val);
        if (arr.length) {
          return mergePeerScoresIntoBoard(roomCode, arr);
        }
      } catch (e) {}
    }
    if (cfg.API_URL) {
      try {
        const r = await fetch(`${cfg.API_URL}?action=getChallengeBoard&roomCode=${encodeURIComponent(roomCode)}`);
        const d = await r.json();
        if (d.ok && Array.isArray(d.scores) && d.scores.length) {
          return mergePeerScoresIntoBoard(roomCode, d.scores);
        }
      } catch (e) {}
    }
    localBoard.sort((a, b) => (b.score - a.score) || (a.elapsedSec - b.elapsedSec));
    return localBoard;
  }

  async function createLiveFirebaseRoom(roomCfg) {
    return persistRoomConfig(roomCfg);
  }

  async function sendEmojiReaction(roomCode, emoji, nickname) {
    if (fbReady && fbDb) {
      try {
        await fbDb.ref(`jjj_rooms/${roomCode}/reactions`).push({ emoji, nickname, ts: Date.now() });
      } catch (e) {}
    }
  }

  function subscribeReactions(roomCode, onReaction) {
    if (!fbReady || !fbDb || typeof onReaction !== "function") return () => {};
    const ref = fbDb.ref(`jjj_rooms/${roomCode}/reactions`).limitToLast(1);
    const startTs = Date.now();
    const handler = (snap) => {
      const val = snap.val();
      if (val && Number(val.ts || 0) >= startTs) {
        onReaction(val);
      }
    };
    ref.on("child_added", handler);
    return () => { try { ref.off("child_added", handler); } catch (e) {} };
  }

  return {
    registerMode,
    getModes,
    hasFirebaseConfig,
    initFirebaseIfConfigured,
    generateRoomCode,
    sanitizeRoomConfig,
    encodeRoomConfig,
    decodeRoomConfig,
    persistRoomConfig,
    resolveRoomInput,
    extractQuestions,
    submitChallengeScore,
    fetchChallengeBoard,
    mergePeerScoresIntoBoard,
    encodePeersToken,
    decodePeersToken,
    createLiveFirebaseRoom,
    sendEmojiReaction,
    subscribeReactions
  };
})();
