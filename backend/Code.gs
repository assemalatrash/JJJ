/**
 * ============================================================================
 * JJJ — Etkileşimli Kendi Kendine Öğrenme Platformu
 * Google Apps Script Arka Uç Servisi (Code.gs) — 3 Aşamalı + Deneme Takibi + KVKK Güvenli
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 * ============================================================================
 */

const TARGET_SPREADSHEET_ID = "1rmC-_PHerhX1lZJjVIhnN2nNVY4tZpRTo6xHjMiEViY";

const SHEET_STUDENTS = "Students";
const SHEET_RESULTS = "Results";
const SHEET_PROGRESS = "Section_Progress";
const SHEET_SHOP = "Shop_Inventory";
const SHEET_FEEDBACK = "Feedback_Log";
const SHEET_CHALLENGE = "Challenge_Scores";
const SHEET_HONOR = "Honor_Board";
const SHEET_SLIDE_PROGRESS = "Slide_Progress";
const SHEET_ROOMS = "Challenge_Rooms";
const SHEET_LAB_GAMES = "Lab_Game_Activity";
const SHEET_SUBSCRIBERS = "Active_Subscribers";
const SHEET_ACTIVITY = "Daily_Activity_Log";
const SHEET_OVERVIEW = "Platform_Overview";
const SHEET_GAME_ANALYTICS = "Game_Analytics";
const SHEET_LEARNING_ANALYTICS = "Learning_Analytics";

// Veli PIN kaba kuvvet koruması: 5 hatalı denemeden sonra 15 dakika kilit
const PIN_MAX_FAILS = 5;
const PIN_LOCK_SECONDS = 900;

function pinLocked_(studentId) {
  const n = Number(CacheService.getScriptCache().get("pinfail_" + studentId) || 0);
  return n >= PIN_MAX_FAILS;
}
function pinFail_(studentId) {
  const cache = CacheService.getScriptCache();
  const key = "pinfail_" + studentId;
  const n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), PIN_LOCK_SECONDS);
}
function pinReset_(studentId) {
  CacheService.getScriptCache().remove("pinfail_" + studentId);
}

// Yönetici anahtarı (ScriptProperties: JJJ_ADMIN_KEY). Tanımlı değilse yönetici eylemleri kapalıdır.
function isAdmin_(key) {
  const expected = PropertiesService.getScriptProperties().getProperty("JJJ_ADMIN_KEY");
  return !!expected && String(key || "") === expected;
}

function maskName_(name) {
  return String(name || "").trim().split(/\s+/).filter(Boolean).map(function (w) {
    return w.charAt(0).toUpperCase() + "***";
  }).join(" ");
}

function getWorkbook_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  return SpreadsheetApp.openById(TARGET_SPREADSHEET_ID);
}

/**
 * ScriptProperties üzerinde benzersiz HMAC gizli anahtarını yönetir.
 * İlk çalışmada kriptografik rastgele bir anahtar üretip kalıcı olarak saklar.
 */
function getSecretSalt_() {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty("JJJ_HMAC_SECRET");
  if (!secret) {
    secret = "JJJ-" + Utilities.getUuid() + "-" + Utilities.getUuid();
    props.setProperty("JJJ_HMAC_SECRET", secret);
  }
  return secret;
}

/**
 * Google Sheets Formül Enjeksiyonu (CSV/Formula Injection) Koruması:
 * =, +, -, @, sekme veya satır başı ile başlayan metinlerin başına tek tırnak ekler.
 */
function sanitizeCell_(val) {
  if (val === null || val === undefined) return "";
  if (typeof val === "number" || typeof val === "boolean") return val;
  const s = String(val);
  if (/^[=+\-@\t\r]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function clampNum_(val, min, max, fallback) {
  const n = Number(val);
  if (!isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizePin_(pin) {
  const s = String(pin || "").trim();
  return /^\d{4}$/.test(s) ? s : "";
}

function getOrCreateSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight("bold").setBackground("#e0f2fe");
    sh.setFrozenRows(1);
  } else if (name === SHEET_STUDENTS) {
    // Mevcut Students sayfasında ParentPIN sütunu yoksa güvenli biçimde 8. sütuna ekle
    const lastCol = Math.max(1, sh.getLastColumn());
    const firstRow = sh.getRange(1, 1, 1, lastCol).getValues()[0];
    if (firstRow.indexOf("ParentPIN") === -1) {
      sh.getRange(1, lastCol + 1).setValue("ParentPIN").setFontWeight("bold").setBackground("#e0f2fe");
    }
  }
  return sh;
}

function initSheets_() {
  const ss = getWorkbook_();
  getOrCreateSheet_(ss, SHEET_STUDENTS, [
    "StudentID", "StudentName", "Grade", "AvatarID", "XP", "Coins", "LastActiveISO", "ParentPIN"
  ]);
  getOrCreateSheet_(ss, SHEET_RESULTS, [
    "TimestampISO", "StudentID", "StudentName", "Grade", "UnitKey", "SectionType",
    "ScorePct", "Attempts", "XP", "Coins", "VerificationCode", "DetailsJSON"
  ]);
  getOrCreateSheet_(ss, SHEET_PROGRESS, [
    "StudentID", "StudentName", "Grade", "UnitKey",
    "LessonBestPct", "LessonAttempts",
    "PracticeBestPct", "PracticeAttempts",
    "QuizBestPct", "QuizAttempts",
    "LastUpdatedISO"
  ]);
  getOrCreateSheet_(ss, SHEET_SHOP, [
    "TimestampISO", "StudentID", "StudentName", "ItemID", "ItemName", "Price"
  ]);
  getOrCreateSheet_(ss, SHEET_FEEDBACK, [
    "TimestampISO", "Role", "Nickname", "StudentID", "Topic", "PageContext", "Message"
  ]);
  getOrCreateSheet_(ss, SHEET_CHALLENGE, [
    "TimestampMS", "RoomCode", "Nickname", "Avatar", "Mode", "UnitKey", "Section", "Score", "Correct", "Total", "ElapsedSec"
  ]);
  getOrCreateSheet_(ss, SHEET_HONOR, [
    "TimestampMS", "Grade", "UnitKey", "Section", "Nickname", "Avatar", "Score", "DoneCount", "ElapsedSec", "LegendaryItem", "Kind"
  ]);
  getOrCreateSheet_(ss, SHEET_SLIDE_PROGRESS, [
    "StudentID", "StudentName", "Grade", "UnitKey", "Section", "SlideIdx", "DoneSlidesJSON", "TotalSlides", "LastUpdatedISO"
  ]);
  getOrCreateSheet_(ss, SHEET_ROOMS, [
    "TimestampMS", "RoomCode", "ConfigJSON"
  ]);
  getOrCreateSheet_(ss, SHEET_LAB_GAMES, [
    "TimestampISO", "StudentID", "UnitKey", "SectionType", "LabsCompleted", "GamesCompleted"
  ]);
  getOrCreateSheet_(ss, SHEET_SUBSCRIBERS, [
    "StudentID", "Nickname", "Grade", "FirstSeenDate", "LastActiveDate", "TotalSessions", "TotalSectionsDone", "Status"
  ]);
  getOrCreateSheet_(ss, SHEET_ACTIVITY, [
    "Date", "StudentID", "Grade", "PageType", "UnitKey", "Event"
  ]);
  const ovSh = getOrCreateSheet_(ss, SHEET_OVERVIEW, [
    "Metrik (KVKK Anonim İstatistik)", "Değer", "Son Güncelleme"
  ]);
  if (ovSh.getLastRow() <= 1) {
    const nowStr = new Date().toISOString();
    ovSh.appendRow(["Toplam Benzersiz Abone (Öğrenci)", '=COUNTA(Active_Subscribers!A2:A)', nowStr]);
    ovSh.appendRow(["Bugün Aktif Öğrenci Sayısı", '=COUNTIF(Active_Subscribers!E2:E, TEXT(TODAY(),"yyyy-mm-dd"))', nowStr]);
    ovSh.appendRow(["Toplam Tamamlanan Bölüm / Sınav", '=COUNTA(Results!A2:A)', nowStr]);
    ovSh.appendRow(["Toplam Alınan Geri Bildirim", '=COUNTA(Feedback_Log!A2:A)', nowStr]);
    ovSh.appendRow(["Son 24 Saat Yarışmacı Sayısı", '=COUNTA(Challenge_Scores!A2:A)', nowStr]);
    ovSh.appendRow(["Aktif Yarışma Odası Sayısı", '=COUNTA(Challenge_Rooms!A2:A)', nowStr]);
  }
  return ss;
}

/**
 * KVKK Uyumlu Abone ve Aktivite Kaydı:
 * Kişisel veri (e-posta, IP, telefon, gerçek ad) tutmaz; yalnızca anonim StudentID ve rumuz ile
 * benzersiz abone sayısını ve günlük aktifliği günceller.
 */
function upsertSubscriber_(ss, studentId, nickname, grade, completedDelta) {
  const safeId = /^STD-[A-Z0-9]{4,12}$/.test(studentId) ? studentId : "STD-ANON";
  const today = new Date().toISOString().slice(0, 10);
  const sh = ss.getSheetByName(SHEET_SUBSCRIBERS);
  if (!sh) return;
  const rows = sh.getDataRange().getValues();
  let rowIdx = -1;
  for (let i = 1; i < rows.length; i++) {
    if (String(rows[i][0]).trim().toUpperCase() === safeId) {
      rowIdx = i + 1;
      break;
    }
  }
  if (rowIdx > 0) {
    const prev = rows[rowIdx - 1];
    const sessions = Number(prev[5] || 0) + (completedDelta === 0 ? 1 : 0);
    const doneTotal = Number(prev[6] || 0) + (completedDelta || 0);
    sh.getRange(rowIdx, 2, 1, 7).setValues([[
      sanitizeCell_(nickname || prev[1] || "Kâşif"),
      sanitizeCell_(grade || prev[2] || "9"),
      prev[3] || today,
      today,
      Math.max(1, sessions),
      doneTotal,
      "Aktif"
    ]]);
  } else {
    sh.appendRow([
      safeId,
      sanitizeCell_(nickname || "Kâşif"),
      sanitizeCell_(grade || "9"),
      today,
      today,
      1,
      completedDelta || 0,
      "Aktif"
    ]);
  }
  const ovSh = ss.getSheetByName(SHEET_OVERVIEW);
  if (ovSh && ovSh.getLastRow() >= 2) {
    ovSh.getRange(2, 3, Math.min(4, ovSh.getLastRow() - 1), 1).setValue(new Date().toISOString());
  }
}

/**
 * KVKK 24 Saat Otomatik Veri İmha Politikası:
 * Süresi dolan (>24 saat) meydan okuma skorlarını ve oda kayıtlarını tablodan kalıcı olarak siler.
 * Ayrıca Apps Script Zaman Tetikleyicisi (Time-driven trigger) olarak günlük çalıştırılabilir.
 */
function purgeExpiredChallengeData_(ss) {
  const workbook = ss || getWorkbook_();
  const cutoff = Date.now() - 86400000;
  [SHEET_CHALLENGE, SHEET_ROOMS].forEach(sheetName => {
    const sh = workbook.getSheetByName(sheetName);
    if (!sh) return;
    const vals = sh.getDataRange().getValues();
    for (let i = vals.length - 1; i >= 1; i--) {
      if (Number(vals[i][0] || 0) < cutoff) {
        sh.deleteRow(i + 1);
      }
    }
  });
}

// Tek tıkla yeni bir Google E-Tablo çalışma kitabını tüm JJJ sekmeleriyle hazırlar
function setupNewSpreadsheet() {
  const ss = initSheets_();
  Logger.log("JJJ Platformu tüm sekmeleri başarıyla oluşturuldu: " + ss.getName());
  return { ok: true, spreadsheetName: ss.getName(), url: ss.getUrl() };
}

function computeHmacCode_(studentName, unitKey, scorePct) {
  const msg = String(studentName) + "|" + String(unitKey) + "|" + String(scorePct);
  const sig = Utilities.computeHmacSha256Signature(msg, getSecretSalt_());
  const hex = sig.map(b => ("0" + ((b + 256) % 256).toString(16)).slice(-2)).join("").toUpperCase();
  return "AA-" + hex.slice(0, 10);
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = String(params.action || "health").trim();

    if (action === "health") {
      return jsonOut_({
        ok: true,
        brand: "JJJ",
        status: "JJJ 3-Stage Self-Learning API Active",
        timestamp: new Date().toISOString()
      });
    }

    const ss = initSheets_();

    if (action === "getResumeState") {
    const sid = String(params.studentId || "").trim();
    const uk = String(params.unitKey || "").trim().toUpperCase();
    const sec = String(params.section || "").trim().toUpperCase();
    const sh = ss.getSheetByName(SHEET_SLIDE_PROGRESS);
    const rows = sh.getDataRange().getValues().slice(1);
    if (uk && sec) {
      for (let i = rows.length - 1; i >= 0; i--) {
        if (String(rows[i][0]) === sid && String(rows[i][3]).toUpperCase() === uk && String(rows[i][4]).toUpperCase() === sec) {
          let doneArr = [];
          try { doneArr = JSON.parse(rows[i][6] || "[]"); } catch (e) {}
          return jsonOut_({
            ok: true,
            state: {
              slideIdx: Number(rows[i][5] || 0),
              doneSlides: Array.isArray(doneArr) ? doneArr : [],
              totalSlides: Number(rows[i][7] || 0),
              savedAt: String(rows[i][8] || "")
            }
          });
        }
      }
      return jsonOut_({ ok: true, state: null });
    }
    const allStates = rows.filter(r => String(r[0]) === sid).map(r => {
      let doneArr = [];
      try { doneArr = JSON.parse(r[6] || "[]"); } catch (e) {}
      return {
        unitKey: String(r[3]), section: String(r[4]),
        slideIdx: Number(r[5] || 0), doneSlides: doneArr,
        totalSlides: Number(r[7] || 0), savedAt: String(r[8] || "")
      };
    });
    return jsonOut_({ ok: true, states: allStates });
  }

  if (action === "getHonorBoard") {
      const sh = ss.getSheetByName(SHEET_HONOR);
      const grade = String(params.grade || "").trim();
      const unitKey = String(params.unitKey || "").trim().toUpperCase();
      const section = String(params.section || "").trim().toUpperCase();
      const timeframe = String(params.timeframe || "week").trim();
      const weekCutoff = Date.now() - 7 * 86400000;
      const rows = sh.getDataRange().getValues().slice(1).filter(r => {
        if (timeframe === "week" && Number(r[0] || 0) < weekCutoff) return false;
        if (grade && String(r[1]) !== grade) return false;
        if (unitKey && String(r[2]).toUpperCase() !== unitKey) return false;
        if (section && String(r[3]).toUpperCase() !== section) return false;
        return true;
      }).map(r => ({
        ts: Number(r[0] || 0), grade: String(r[1] || ""), unitKey: String(r[2] || ""), section: String(r[3] || ""),
        nickname: String(r[4] || "Kâşif"), avatar: String(r[5] || "🚀"),
        score: clampNum_(r[6], 0, 100, 0), doneCount: clampNum_(r[7], 0, 500, 0), elapsedSec: clampNum_(r[8], 1, 86400, 60),
        legendaryItem: String(r[9] || ""), kind: String(r[10] || "SECTION")
      }));
      return jsonOut_({ ok: true, entries: rows.slice(-200).reverse() });
    }

    if (action === "getChallengeBoard") {
      const roomCode = String(params.roomCode || "").trim().toUpperCase();
      if (!/^[A-Z0-9]{4,10}$/.test(roomCode)) {
        return jsonOut_({ ok: false, error: "Geçersiz oda kodu." });
      }
      const sh = ss.getSheetByName(SHEET_CHALLENGE);
      const cutoff = Date.now() - 86400000;
      const rows = sh.getDataRange().getValues().slice(1).filter(r =>
        String(r[1]).toUpperCase() === roomCode && Number(r[0] || 0) >= cutoff
      ).map(r => ({
        nickname: String(r[2] || "Kâşif"), avatar: String(r[3] || "🚀"), mode: String(r[4] || "async_duel"),
        score: clampNum_(r[7], 0, 100000, 0),
        correct: clampNum_(r[8], 0, 200, 0), total: clampNum_(r[9], 0, 200, 0), elapsedSec: clampNum_(r[10], 1, 86400, 1)
      }));
      rows.sort((a, b) => (b.score - a.score) || (a.elapsedSec - b.elapsedSec));
      return jsonOut_({ ok: true, scores: rows.slice(0, 50) });
    }

    if (action === "getRoomConfig") {
      const roomCode = String(params.roomCode || "").trim().toUpperCase();
      if (!/^[A-Z0-9]{4,10}$/.test(roomCode)) {
        return jsonOut_({ ok: false, error: "Geçersiz oda kodu." });
      }
      const sh = ss.getSheetByName(SHEET_ROOMS);
      const cutoff = Date.now() - 86400000;
      const rows = sh.getDataRange().getValues().slice(1);
      for (let i = rows.length - 1; i >= 0; i--) {
        if (String(rows[i][1]).toUpperCase() === roomCode && Number(rows[i][0] || 0) >= cutoff) {
          try {
            return jsonOut_({ ok: true, config: JSON.parse(String(rows[i][2] || "{}")) });
          } catch (err) {}
        }
      }
      return jsonOut_({ ok: false, error: "Bu oda kodu bulunamadı veya 24 saatlik süresi doldu." });
    }

    if (action === "getStudentReport") {
      // KVKK Koruması: Yalnızca tam StudentID + 4 haneli Veli PIN doğrulaması ile erişim sağlanır (kısmi isim araması kapalıdır)
      const studentId = String(params.studentId || "").trim().toUpperCase();
      const pin = sanitizePin_(params.pin);
      if (!studentId || !pin) {
        return jsonOut_({ ok: false, error: "KVKK güvenliği gereği Öğrenci ID ve 4 haneli Veli PIN kodu gereklidir." });
      }

      const stSh = ss.getSheetByName(SHEET_STUDENTS);
      const stRows = stSh.getDataRange().getValues().slice(1);
      const studentRow = stRows.find(r => String(r[0]).trim().toUpperCase() === studentId);
      if (!studentRow) {
        return jsonOut_({ ok: false, error: "Öğrenci ID veya Veli PIN kodu hatalı." });
      }
      if (pinLocked_(studentId)) {
        return jsonOut_({ ok: false, error: "Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar deneyin." });
      }
      const storedPin = String(studentRow[7] || "").replace(/^'/, "").trim();
      if (!storedPin || storedPin !== pin) {
        pinFail_(studentId);
        return jsonOut_({ ok: false, error: "Öğrenci ID veya Veli PIN kodu hatalı." });
      }
      pinReset_(studentId);

      const progSh = ss.getSheetByName(SHEET_PROGRESS);
      const resSh = ss.getSheetByName(SHEET_RESULTS);
      const progRows = progSh.getDataRange().getValues().slice(1);
      const resRows = resSh.getDataRange().getValues().slice(1);

      const matchedProg = progRows.filter(r =>
        String(r[0]).trim().toUpperCase() === studentId
      ).map(r => ({
        studentId: r[0], studentName: r[1], grade: r[2], unitKey: r[3],
        lessonBestPct: r[4], lessonAttempts: r[5],
        practiceBestPct: r[6], practiceAttempts: r[7],
        quizBestPct: r[8], quizAttempts: r[9],
        lastUpdatedISO: r[10]
      }));

      const matchedRes = resRows.filter(r =>
        String(r[1]).trim().toUpperCase() === studentId
      ).slice(-30).reverse().map(r => ({
        timestampISO: r[0], studentId: r[1], studentName: r[2], grade: r[3],
        unitKey: r[4], sectionType: r[5], scorePct: r[6], attempts: r[7], verificationCode: r[10]
      }));

      return jsonOut_({ ok: true, progress: matchedProg, recentResults: matchedRes });
    }


    if (action === "getGameAnalytics") {
      if (!isAdmin_(params.adminKey)) return jsonOut_({ ok: false, error: "Yetkisiz erişim." });
      const sh = ss.getSheetByName(SHEET_GAME_ANALYTICS);
      if (!sh) return jsonOut_({ ok: true, events: [], summary: {} });
      const rows = sh.getDataRange().getValues();
      const events = [];
      const summary = {};
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const gt = String(r[5] || "unknown");
        if (!summary[gt]) summary[gt] = { plays: 0, totalScore: 0, totalDurationSec: 0, totalMistakes: 0 };
        summary[gt].plays++;
        summary[gt].totalScore += Number(r[6] || 0);
        summary[gt].totalDurationSec += Number(r[7] || 0);
        summary[gt].totalMistakes += Number(r[8] || 0);
        events.push({
          timestamp: r[0], studentId: r[1], grade: r[3],
          unitKey: r[4], gameType: gt, score: Number(r[6] || 0),
          durationSec: Number(r[7] || 0), mistakes: Number(r[8] || 0),
          missionsDone: Number(r[9] || 0), totalMissions: Number(r[10] || 0)
        });
      }
      return jsonOut_({ ok: true, totalEvents: events.length, summary: summary, recent: events.slice(-50) });
    }

    if (action === "getLearningAnalytics") {
      const sh = ss.getSheetByName(SHEET_LEARNING_ANALYTICS);
      if (!sh) return jsonOut_({ ok: true, total: 0, hardest: [] });
      const rows = sh.getDataRange().getValues();
      const stats = {};
      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const key = String(r[3] || "-") + "|" + String(r[4] || "-") + "|" + String(r[5] || "-");
        if (!stats[key]) stats[key] = { unitKey: r[3], pageType: r[4], itemId: r[5], ok: 0, wrong: 0, hints: 0, dropoffs: 0 };
        const ev = String(r[6] || "").toUpperCase();
        if (ev === "ATTEMPT_OK") stats[key].ok++;
        else if (ev === "ATTEMPT_WRONG") stats[key].wrong++;
        else if (ev === "HINT_USED") stats[key].hints++;
        else if (ev === "DROPOFF") stats[key].dropoffs++;
      }
      const hardest = Object.keys(stats).map(k => stats[k])
        .sort((a, b) => (b.wrong * 2 + b.hints + b.dropoffs) - (a.wrong * 2 + a.hints + a.dropoffs))
        .slice(0, 20);
      return jsonOut_({ ok: true, total: Math.max(0, rows.length - 1), hardest });
    }

    if (action === "getStats") {
      const subSh = ss.getSheetByName(SHEET_SUBSCRIBERS);
      const fbSh = ss.getSheetByName(SHEET_FEEDBACK);
      const resSh = ss.getSheetByName(SHEET_RESULTS);
      const chSh = ss.getSheetByName(SHEET_CHALLENGE);
      const rmSh = ss.getSheetByName(SHEET_ROOMS);
      const today = new Date().toISOString().slice(0, 10);
      const cutoff24 = Date.now() - 86400000;
      const subRows = subSh ? subSh.getDataRange().getValues().slice(1) : [];
      const activeToday = subRows.filter(r => String(r[4] || "").slice(0, 10) === today).length;
      const chRows = chSh ? chSh.getDataRange().getValues().slice(1).filter(r => Number(r[0] || 0) >= cutoff24) : [];
      const rmRows = rmSh ? rmSh.getDataRange().getValues().slice(1).filter(r => Number(r[0] || 0) >= cutoff24) : [];
      return jsonOut_({
        ok: true,
        totalSubscribers: subRows.length,
        activeToday: activeToday,
        totalResults: resSh ? Math.max(0, resSh.getLastRow() - 1) : 0,
        totalFeedback: fbSh ? Math.max(0, fbSh.getLastRow() - 1) : 0,
        totalContestants24h: chRows.length,
        activeChallengeRooms: rmRows.length
      });
    }

    if (action === "verifyCertificate") {
      const code = String(params.code || "").trim().toUpperCase();
      if (!/^AA-[0-9A-F]{8,10}$/.test(code)) {
        return jsonOut_({ ok: false, valid: false, error: "Geçersiz doğrulama kodu formatı." });
      }
      const resSh = ss.getSheetByName(SHEET_RESULTS);
      const rows = resSh.getDataRange().getValues().slice(1);
      const found = rows.find(r => String(r[10]).toUpperCase() === code);
      if (!found) return jsonOut_({ ok: true, valid: false, message: "Bu doğrulama kodu kayıtlarda bulunamadı." });
      return jsonOut_({
        ok: true,
        valid: true,
        studentName: maskName_(found[2]),
        grade: found[3],
        unitKey: found[4],
        sectionType: found[5],
        scorePct: found[6],
        attempts: found[7],
        timestampISO: found[0]
      });
    }

    return jsonOut_({ ok: false, error: "Bilinmeyen GET eylemi: " + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: "Sunucu hatası: " + String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  let hasLock = false;
  try {
    lock.waitLock(15000);
    hasLock = true;
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const action = String(body.action || "").trim();
    const ss = initSheets_();
    const now = new Date().toISOString();

    if (action === "submitSelfLearning") {
      const rawId = String(body.studentId || "STD-ANON").trim().toUpperCase();
      const studentId = /^STD-[A-Z0-9]{4,12}$/.test(rawId) ? rawId : "STD-ANON";
      const studentName = sanitizeCell_(String(body.studentName || "Misafir Öğrenci").trim().slice(0, 40));
      const grade = sanitizeCell_(String(body.grade || "9").slice(0, 4));
      const avatarId = sanitizeCell_(String(body.avatarId || "av_astronaut").slice(0, 32));
      const rawUnit = String(body.unitKey || "UNKNOWN").trim().toUpperCase();
      const unitKey = /^G\d+-[A-Z]+-(?:U\d+[A-Z]*|D\d+Y\d+-SENARYO)$/.test(rawUnit) ? rawUnit : "UNKNOWN";
      const rawSec = String(body.sectionType || "LESSON").toUpperCase();
      const sectionType = ["LESSON", "PRACTICE", "QUIZ"].indexOf(rawSec) !== -1 ? rawSec : "LESSON";
      const scorePct = Math.round(clampNum_(body.scorePct, 0, 100, 0));
      const attempts = Math.round(clampNum_(body.attempts, 1, 999, 1));
      const xp = Math.round(clampNum_(body.xp, 0, 1000000, 0));
      const coins = Math.round(clampNum_(body.coins, 0, 1000000, 0));
      const pin = sanitizePin_(body.pin);
      const detailsJson = sanitizeCell_(JSON.stringify(body.details || {}).slice(0, 2000));
      const vCode = (sectionType === "QUIZ") ? computeHmacCode_(studentName, unitKey, scorePct) : "";

      // 1. Upsert Student (Veli PIN kodunu koru veya güncelle)
      const stSh = ss.getSheetByName(SHEET_STUDENTS);
      const stData = stSh.getDataRange().getValues();
      let stRowIdx = -1;
      for (let i = 1; i < stData.length; i++) {
        if (String(stData[i][0]).trim().toUpperCase() === studentId) { stRowIdx = i + 1; break; }
      }
      if (stRowIdx > 0) {
        const existingPin = String(stData[stRowIdx - 1][7] || "").replace(/^'/, "").trim();
        // PIN yalnızca henüz tanımlı değilse atanır; değişiklik updateParentPin ile (eski PIN doğrulanarak) yapılır
        const finalPin = existingPin || pin || "";
        stSh.getRange(stRowIdx, 2, 1, 7).setValues([[studentName, grade, avatarId, xp, coins, now, finalPin ? "'" + finalPin : ""]]);
      } else {
        stSh.appendRow([studentId, studentName, grade, avatarId, xp, coins, now, pin ? "'" + pin : ""]);
      }

      // 2. Append Result Log + Update KVKK Subscriber Counter
      const resSh = ss.getSheetByName(SHEET_RESULTS);
      resSh.appendRow([now, studentId, studentName, grade, unitKey, sectionType, scorePct, attempts, xp, coins, vCode, detailsJson]);
      upsertSubscriber_(ss, studentId, studentName, grade, 1);

      // 2b. Optional Lab & Educational Game Engagement Log
      const detObj = (body.details && typeof body.details === "object") ? body.details : {};
      const labsDone = Math.round(clampNum_(detObj.labsCompleted, 0, 50, 0));
      const gamesDone = Math.round(clampNum_(detObj.gamesCompleted, 0, 50, 0));
      if (labsDone > 0 || gamesDone > 0) {
        const lgSh = ss.getSheetByName(SHEET_LAB_GAMES);
        if (lgSh) lgSh.appendRow([now, studentId, unitKey, sectionType, labsDone, gamesDone]);
      }

      // 3. Upsert 3-Stage Progress Summary with Attempts
      const prSh = ss.getSheetByName(SHEET_PROGRESS);
      const prData = prSh.getDataRange().getValues();
      let prRowIdx = -1;
      for (let i = 1; i < prData.length; i++) {
        if (String(prData[i][0]).trim().toUpperCase() === studentId && String(prData[i][3]).trim().toUpperCase() === unitKey) {
          prRowIdx = i + 1;
          break;
        }
      }
      if (prRowIdx > 0) {
        const row = prData[prRowIdx - 1];
        const lBest = sectionType === "LESSON"   ? Math.max(Number(row[4]||0), scorePct) : Number(row[4]||0);
        const lAtt  = sectionType === "LESSON"   ? Math.max(Number(row[5]||0)+1, attempts) : Number(row[5]||0);
        const pBest = sectionType === "PRACTICE" ? Math.max(Number(row[6]||0), scorePct) : Number(row[6]||0);
        const pAtt  = sectionType === "PRACTICE" ? Math.max(Number(row[7]||0)+1, attempts) : Number(row[7]||0);
        const qBest = sectionType === "QUIZ"     ? Math.max(Number(row[8]||0), scorePct) : Number(row[8]||0);
        const qAtt  = sectionType === "QUIZ"     ? Math.max(Number(row[9]||0)+1, attempts) : Number(row[9]||0);
        prSh.getRange(prRowIdx, 2, 1, 10).setValues([[
          studentName, grade, unitKey, lBest, lAtt, pBest, pAtt, qBest, qAtt, now
        ]]);
      } else {
        prSh.appendRow([
          studentId, studentName, grade, unitKey,
          sectionType === "LESSON" ? scorePct : 0,   sectionType === "LESSON" ? attempts : 0,
          sectionType === "PRACTICE" ? scorePct : 0, sectionType === "PRACTICE" ? attempts : 0,
          sectionType === "QUIZ" ? scorePct : 0,     sectionType === "QUIZ" ? attempts : 0,
          now
        ]);
      }

      return jsonOut_({ ok: true, verificationCode: vCode, savedAt: now });
    }

    if (action === "submitQuiz") {
      const rawId = String(body.studentId || "STD-ANON").trim().toUpperCase();
      const studentId = /^STD-[A-Z0-9]{4,12}$/.test(rawId) ? rawId : "STD-ANON";
      const studentName = sanitizeCell_(String(body.studentName || "Anonim").trim().slice(0, 40));
      const rawUnit = String(body.unitKey || "UNKNOWN").trim().toUpperCase();
      const unitKey = /^G\d+-[A-Z]+-(?:U\d+[A-Z]*|D\d+Y\d+-SENARYO)$/.test(rawUnit) ? rawUnit : "UNKNOWN";
      const gradeMatch = unitKey.match(/^G(\d+)-/);
      const grade = gradeMatch ? gradeMatch[1] : sanitizeCell_(String(body.grade || "").slice(0, 4));
      const maxScore = Math.max(1, clampNum_(body.maxScore, 1, 1000, 100));
      const score = clampNum_(body.score, 0, maxScore, 0);
      const scorePct = Math.round((score / maxScore) * 100);
      const detailsJson = sanitizeCell_(String(body.details || "{}").slice(0, 2000));
      const vCode = computeHmacCode_(studentName, unitKey, scorePct);
      const resSh = ss.getSheetByName(SHEET_RESULTS);
      resSh.appendRow([now, studentId, studentName, grade, unitKey, "SENARYO", scorePct, 1, scorePct, Math.round(scorePct * 0.5), vCode, detailsJson]);
      return jsonOut_({ ok: true, verificationCode: vCode, savedAt: now });
    }

    if (action === "updateParentPin") {
      const studentId = String(body.studentId || "").trim().toUpperCase();
      const oldPin = sanitizePin_(body.oldPin);
      const newPin = sanitizePin_(body.newPin);
      if (!/^STD-[A-Z0-9]{4,12}$/.test(studentId) || !newPin) {
        return jsonOut_({ ok: false, error: "Geçerli Öğrenci ID ve 4 haneli yeni PIN gereklidir." });
      }
      const stSh = ss.getSheetByName(SHEET_STUDENTS);
      const stData = stSh.getDataRange().getValues();
      for (let i = 1; i < stData.length; i++) {
        if (String(stData[i][0]).trim().toUpperCase() === studentId) {
          const existingPin = String(stData[i][7] || "").replace(/^'/, "").trim();
          if (pinLocked_(studentId)) {
            return jsonOut_({ ok: false, error: "Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar deneyin." });
          }
          if (existingPin && existingPin !== oldPin) {
            pinFail_(studentId);
            return jsonOut_({ ok: false, error: "Mevcut Veli PIN kodu doğrulanamadı." });
          }
          pinReset_(studentId);
          stSh.getRange(i + 1, 8).setValue("'" + newPin);
          return jsonOut_({ ok: true, savedAt: now });
        }
      }
      return jsonOut_({ ok: true, savedAt: now, note: "Öğrenci ilk ders kaydında senkronize edilecektir." });
    }

    if (action === "logShopPurchase") {
      const sh = ss.getSheetByName(SHEET_SHOP);
      sh.appendRow([
        now,
        sanitizeCell_(String(body.studentId || "").slice(0, 20)),
        sanitizeCell_(String(body.studentName || "").slice(0, 40)),
        sanitizeCell_(String(body.itemId || "").slice(0, 32)),
        sanitizeCell_(String(body.itemName || "").slice(0, 60)),
        clampNum_(body.price, 0, 100000, 0)
      ]);
      return jsonOut_({ ok: true, savedAt: now });
    }

    if (action === "saveSlideProgress") {
      const sid = String(body.studentId || "").trim();
      const uk = String(body.unitKey || "").trim().toUpperCase();
      const sec = String(body.section || "").trim().toUpperCase();
      if (!sid || !uk || !sec) return jsonOut_({ ok: false, error: "studentId, unitKey ve section zorunludur." });
      const sh = ss.getSheetByName(SHEET_SLIDE_PROGRESS);
      const data = sh.getDataRange().getValues();
      const doneJson = JSON.stringify(Array.isArray(body.doneSlides) ? body.doneSlides : []);
      const rowVals = [
        sanitizeCell_(sid.slice(0, 20)), sanitizeCell_(String(body.studentName || "Misafir Öğrenci").slice(0, 40)), sanitizeCell_(String(body.grade || "9").slice(0, 4)),
        uk, sec, Number(body.slideIdx || 0), doneJson, Number(body.totalSlides || 0), now
      ];
      let foundRow = -1;
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]) === sid && String(data[i][3]).toUpperCase() === uk && String(data[i][4]).toUpperCase() === sec) {
          foundRow = i + 1;
          break;
        }
      }
      if (foundRow > 0) {
        sh.getRange(foundRow, 1, 1, 9).setValues([rowVals]);
      } else {
        sh.appendRow(rowVals);
      }
      return jsonOut_({ ok: true, savedAt: now });
    }

    if (action === "saveHonorEntry") {
      const sh = ss.getSheetByName(SHEET_HONOR);
      sh.appendRow([
        Date.now(),
        sanitizeCell_(String(body.grade || "9").slice(0, 4)),
        sanitizeCell_(String(body.unitKey || "").toUpperCase().slice(0, 20)),
        sanitizeCell_(String(body.section || "LESSON").toUpperCase().slice(0, 16)),
        sanitizeCell_(String(body.nickname || "Kâşif").slice(0, 26)),
        sanitizeCell_(String(body.avatar || "🚀").slice(0, 8)),
        Math.round(clampNum_(body.score, 0, 100, 0)),
        Math.round(clampNum_(body.doneCount, 0, 200, 1)),
        Math.round(clampNum_(body.elapsedSec, 1, 86400, 60)),
        sanitizeCell_(String(body.legendaryItem || "").slice(0, 60)),
        sanitizeCell_(String(body.kind || "SECTION").slice(0, 16))
      ]);
      return jsonOut_({ ok: true, savedAt: now });
    }

    if (action === "saveRoomConfig") {
      purgeExpiredChallengeData_(ss);
      const sh = ss.getSheetByName(SHEET_ROOMS);
      const activeRows = sh.getDataRange().getValues().slice(1);
      const usedCodes = {};
      for (let i = 0; i < activeRows.length; i++) {
        usedCodes[String(activeRows[i][1] || "").trim().toUpperCase()] = true;
      }
      // Her aktif yarışma için benzersiz 5 haneli sayısal PIN üret (çakışma korumalı)
      let finalCode = String(body.roomCode || "").replace(/\D/g, "");
      if (!/^\d{5}$/.test(finalCode) || usedCodes[finalCode]) {
        for (let tries = 0; tries < 500; tries++) {
          const cand = String(Math.floor(10000 + Math.random() * 90000));
          if (!usedCodes[cand]) {
            finalCode = cand;
            break;
          }
        }
      }
      const cfgObj = (body.config && typeof body.config === "object") ? body.config : {};
      cfgObj.roomCode = finalCode;
      const cfgJson = JSON.stringify(cfgObj);
      if (cfgJson.length > 4000) {
        return jsonOut_({ ok: false, error: "Oda yapılandırması çok büyük." });
      }
      sh.appendRow([Date.now(), finalCode, cfgJson]);
      return jsonOut_({ ok: true, roomCode: finalCode, savedAt: now });
    }

    if (action === "saveChallengeScore") {
      purgeExpiredChallengeData_(ss);
      const roomCode = String(body.roomCode || "").trim().toUpperCase();
      if (!/^[A-Z0-9]{4,10}$/.test(roomCode)) {
        return jsonOut_({ ok: false, error: "Geçersiz oda kodu." });
      }
      const sh = ss.getSheetByName(SHEET_CHALLENGE);
      sh.appendRow([
        Date.now(),
        roomCode,
        sanitizeCell_(String(body.nickname || "Kâşif").slice(0, 32)),
        sanitizeCell_(String(body.avatar || "🚀").slice(0, 8)),
        sanitizeCell_(String(body.mode || "async_duel").slice(0, 24)),
        sanitizeCell_(String(body.unitKey || "").slice(0, 20)),
        sanitizeCell_(String(body.section || "QUIZ").slice(0, 16)),
        Math.round(clampNum_(body.score, 0, 100000, 0)),
        Math.round(clampNum_(body.correct, 0, 200, 0)),
        Math.round(clampNum_(body.total, 0, 200, 0)),
        Math.round(clampNum_(body.elapsedSec, 1, 86400, 1))
      ]);
      return jsonOut_({ ok: true, savedAt: now });
    }

    if (action === "trackActivity") {
      const rawId = String(body.studentId || "STD-ANON").trim().toUpperCase();
      const studentId = /^STD-[A-Z0-9]{4,12}$/.test(rawId) ? rawId : "STD-ANON";
      const nickname = String(body.nickname || "Misafir").trim().slice(0, 32);
      const grade = String(body.grade || "9").slice(0, 4);
      const pageType = sanitizeCell_(String(body.pageType || "HOME").toUpperCase().slice(0, 20));
      const unitKey = sanitizeCell_(String(body.unitKey || "-").toUpperCase().slice(0, 24));
      const evt = sanitizeCell_(String(body.event || "VISIT").toUpperCase().slice(0, 24));
      const today = now.slice(0, 10);

      upsertSubscriber_(ss, studentId, nickname, grade, 0);
      const actSh = ss.getSheetByName(SHEET_ACTIVITY);
      if (actSh) {
        actSh.appendRow([today, studentId, sanitizeCell_(grade), pageType, unitKey, evt]);
      }
      return jsonOut_({ ok: true, savedAt: now });
    }


    if (action === "logGameEvent") {
      let sh = ss.getSheetByName(SHEET_GAME_ANALYTICS);
      if (!sh) {
        sh = ss.insertSheet(SHEET_GAME_ANALYTICS);
        sh.appendRow(["Timestamp", "StudentId", "StudentName", "Grade", "UnitKey", "GameType", "Score", "DurationSec", "Mistakes", "MissionsDone", "TotalMissions"]);
      }
      sh.appendRow([
        new Date().toISOString(),
        sanitizeCell_(String(body.studentId || "anon").slice(0, 20)),
        sanitizeCell_(String(body.studentName || "Öğrenci").slice(0, 40)),
        sanitizeCell_(String(body.grade || "").slice(0, 4)),
        sanitizeCell_(String(body.unitKey || "").slice(0, 28)),
        sanitizeCell_(String(body.gameType || "unknown").slice(0, 40)),
        Number(body.score || 0),
        Number(body.durationSec || 0),
        Number(body.mistakes || 0),
        Number(body.missionsDone || 0),
        Number(body.totalMissions || 0)
      ]);
      return jsonOut_({ ok: true, logged: true });
    }

    if (action === "logLearningEvent") {
      let sh = ss.getSheetByName(SHEET_LEARNING_ANALYTICS);
      if (!sh) {
        sh = ss.insertSheet(SHEET_LEARNING_ANALYTICS);
        sh.appendRow(["Tarih", "OgrenciID", "Sinif", "Unite", "Sayfa", "SoruID", "Olay", "DenemeSayisi", "IpucuSayisi", "SureMs", "DogruMu"]);
      }
      sh.appendRow([
        now,
        sanitizeCell_(String(body.studentId || "STD-ANON").slice(0, 24)),
        sanitizeCell_(String(body.grade || "9").slice(0, 6)),
        sanitizeCell_(String(body.unitKey || "-").slice(0, 28)),
        sanitizeCell_(String(body.pageType || "-").slice(0, 20)),
        sanitizeCell_(String(body.itemId || "-").slice(0, 48)),
        sanitizeCell_(String(body.event || "EVENT").toUpperCase().slice(0, 24)),
        Number(body.attempts || 0),
        Number(body.hintsUsed || 0),
        Number(body.durationMs || 0),
        sanitizeCell_(String(body.isCorrect || "").slice(0, 10))
      ]);
      return jsonOut_({ ok: true, savedAt: now });
    }

    if (action === "submitFeedback") {
      const sh = ss.getSheetByName(SHEET_FEEDBACK);
      const role = sanitizeCell_(String(body.role || "Kullanıcı").slice(0, 24));
      const nick = sanitizeCell_(String(body.name || "Misafir").slice(0, 50));
      const sid = sanitizeCell_(String(body.studentId || "").slice(0, 20));
      const topic = sanitizeCell_(String(body.topic || "Genel").slice(0, 40));
      const pageCtx = sanitizeCell_(String(body.pageContext || "-").slice(0, 60));
      const msg = sanitizeCell_(String(body.message || "").slice(0, 2000));
      sh.appendRow([now, role, nick, sid, topic, pageCtx, msg]);
      return jsonOut_({ ok: true, savedAt: now });
    }

    if (action === "gradeEssay") {
      if (hasLock) { try { lock.releaseLock(); hasLock = false; } catch (_) {} }
      const apiKey = PropertiesService.getScriptProperties().getProperty("GEMINI_API_KEY");
      if (!apiKey) {
        return jsonOut_({ ok: false, error: "API_KEY_MISSING", message: "Yapay zekâ değerlendirme anahtarı (GEMINI_API_KEY) henüz Apps Script ayarlarına eklenmemiş." });
      }
      const studentAnswer = String(body.studentAnswer || "").trim().slice(0, 4000);
      if (!studentAnswer) {
        return jsonOut_({ ok: true, earned: 0, max: Number(body.maxPoints || 10), tier: "SIFIR PUAN", feedback: "Yanıt boş bırakıldığı için 0 puan verildi.", breakdown: [] });
      }
      const maxPoints = Number(body.maxPoints || 10);
      const question = String(body.question || "").slice(0, 2000);
      const modelAnswer = String(body.modelAnswer || "").slice(0, 2000);
      const rubric = Array.isArray(body.rubric) ? body.rubric : [];
      const rubricText = rubric.length
        ? rubric.map(function (r, idx) { return (idx + 1) + ") " + String(r.criterion || r.part || "Ölçüt") + " (" + Number(r.maxPoints || r.points || 0) + " puan)"; }).join("\n")
        : ("Toplam " + maxPoints + " puan üzerinden doğruluk, metne dayalı gerekçelendirme ve anlatım netliği.");

      const promptText = [
        "Sen deneyimli bir Türk lise/ortaokul öğretmenisin. Öğrencinin açık uçlu yazılı sınav yanıtını SADECE verilen ölçütlere göre adil, yapıcı ve kısmi puanlı değerlendir.",
        "Soru: " + question,
        "Örnek Yanıt: " + modelAnswer,
        "Puanlama Ölçütleri (Toplam " + maxPoints + " puan):\n" + rubricText,
        "Öğrenci Yanıtı: " + studentAnswer,
        "SADECE geçerli JSON döndür (Markdown kod bloğu kullanma): {\"earned\": number, \"max\": " + maxPoints + ", \"tier\": \"TAM PUAN\" | \"KISMİ PUAN\" | \"SIFIR PUAN\", \"feedback\": \"kısa ve yapıcı Türkçe özet (en fazla 2 cümle)\", \"breakdown\": [{\"criterion\": \"ölçüt adı\", \"earned\": number, \"max\": number, \"note\": \"kısa gerekçe\"}]}"
      ].join("\n\n");

      const url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey);
      const payload = {
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
      };
      const resp = UrlFetchApp.fetch(url, {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify(payload),
        muteHttpExceptions: true
      });
      const code = resp.getResponseCode();
      if (code < 200 || code >= 300) {
        return jsonOut_({ ok: false, error: "GEMINI_HTTP_" + code, message: "Yapay zekâ servisi şu an yanıt veremedi (HTTP " + code + "). Biraz sonra tekrar deneyin." });
      }
      const parsed = JSON.parse(resp.getContentText() || "{}");
      const rawText = (((parsed.candidates || [])[0] || {}).content || {}).parts && parsed.candidates[0].content.parts[0].text || "{}";
      const cleanJson = String(rawText).replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
      const result = JSON.parse(cleanJson);
      const earned = Math.max(0, Math.min(maxPoints, Math.round((Number(result.earned || 0)) * 2) / 2));
      const tier = earned >= maxPoints ? "TAM PUAN" : (earned > 0 ? "KISMİ PUAN" : "SIFIR PUAN");
      return jsonOut_({
        ok: true,
        earned: earned,
        max: maxPoints,
        tier: tier,
        feedback: String(result.feedback || "Değerlendirme tamamlandı."),
        breakdown: Array.isArray(result.breakdown) ? result.breakdown : []
      });
    }

    return jsonOut_({ ok: false, error: "Bilinmeyen POST eylemi: " + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  } finally {
    if (hasLock) {
      try { lock.releaseLock(); } catch (e) {}
    }
  }
}
