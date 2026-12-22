/**
 * JJJ Eğitim Platformu — Arka Uç Sunucusu (Google Apps Script + Google Sheets)
 * Sürüm: v4.0
 * © 2026 Assem Alatrassh. Tüm hakları saklıdır.
 *
 * Kurulum:
 * 1) Yeni bir Google Sheets dosyası açın -> Uzantılar -> Apps Script.
 * 2) Bu dosyanın içeriğini yapıştırın ve kaydedin.
 * 3) setupNewSpreadsheet() fonksiyonunu bir kez çalıştırın (tüm sekmeler otomatik oluşturulur).
 * 4) Dağıt -> Yeni dağıtım -> Web uygulaması olarak yayınlayın ve URL'yi site/js/config.js içindeki API_URL alanına yapıştırın.
 */

const SHEET_SCHEMAS = {
  Slide_Progress: [
    "Key", "StudentID", "UnitID", "Mode", "SlideIndex", "TotalSlides",
    "Percent", "Completed", "Score", "Attempts", "UpdatedAt"
  ],
  Challenge_Rooms: [
    "RoomCode", "HostStudentID", "UnitID", "Status", "PlayersJSON", "CreatedAt"
  ],
  Lab_Game_Activity: [
    "Timestamp", "StudentID", "UnitID", "ActivityType", "ActivityTitle",
    "StepIndex", "TotalSteps", "XP", "Coins"
  ],
  Active_Subscribers: [
    "StudentID", "DisplayName", "Grade", "Plan", "Status", "UpdatedAt"
  ],
  Daily_Activity_Log: [
    "Date", "StudentID", "LessonsCompleted", "PracticesCompleted",
    "QuizzesCompleted", "TotalXP", "TotalCoins"
  ],
  Platform_Overview: [
    "Metric", "Value", "LastUpdated"
  ]
};

/**
 * Tüm çalışma sayfalarını tek tıkla sıfırdan oluşturur ve biçimlendirir.
 */
function setupNewSpreadsheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEET_SCHEMAS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
    }
    const headers = SHEET_SCHEMAS[name];
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
    sh.getRange(1, 1, 1, headers.length)
      .setBackground("#0f2544")
      .setFontColor("#ffffff")
      .setFontWeight("bold");
    sh.setFrozenRows(1);
    sh.autoResizeColumns(1, headers.length);
  });

  const ov = ss.getSheetByName("Platform_Overview");
  if (ov && ov.getLastRow() < 2) {
    ov.appendRow(["Platform", "JJJ v4.0", new Date().toISOString()]);
    ov.appendRow(["Copyright", "© 2026 Assem Alatrassh. Tüm hakları saklıdır.", new Date().toISOString()]);
  }
  return { ok: true, sheets: Object.keys(SHEET_SCHEMAS) };
}

function _jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * GET Uç Noktası: action=getResumeState
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = params.action || "";
    if (action === "getResumeState") {
      return _jsonOut(handleGetResumeState(params.studentId, params.unitId, params.mode));
    }
    return _jsonOut({ ok: true, service: "JJJ Backend v4.0" });
  } catch (err) {
    return _jsonOut({ ok: false, error: String(err) });
  }
}

/**
 * POST Uç Noktası: action=saveSlideProgress
 */
function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const body = JSON.parse(raw);
    if (body.action === "saveSlideProgress") {
      return _jsonOut(handleSaveSlideProgress(body));
    }
    return _jsonOut({ ok: false, error: "Unknown action" });
  } catch (err) {
    return _jsonOut({ ok: false, error: String(err) });
  }
}

function handleGetResumeState(studentId, unitId, mode) {
  if (!studentId) return { ok: false, error: "studentId required" };
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName("Slide_Progress");
  if (!sh || sh.getLastRow() < 2) return { ok: true, data: null };

  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 11).getValues();

  // Belirli ünite + mod istenirse tek kayıt döndür
  if (unitId && mode) {
    const key = studentId + "::" + unitId + "::" + mode;
    for (let i = 0; i < rows.length; i++) {
      if (String(rows[i][0]) === key) {
        return {
          ok: true,
          data: {
            slideIndex: Number(rows[i][4]) || 0,
            totalSlides: Number(rows[i][5]) || 0,
            percent: Number(rows[i][6]) || 0,
            completed: rows[i][7] === true || rows[i][7] === "TRUE",
            score: rows[i][8] === "" ? null : Number(rows[i][8]),
            attempts: rows[i][9] === "" ? null : Number(rows[i][9]),
            updatedAt: String(rows[i][10] || "")
          }
        };
      }
    }
    return { ok: true, data: null };
  }

  // Veli Portalı Sınıf İlerleme Haritası için öğrencinin tüm ünitelerini döndür
  const map = {};
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][1]) !== String(studentId)) continue;
    const u = String(rows[i][2]);
    const m = String(rows[i][3]);
    if (!map[u]) map[u] = {};
    map[u][m] = {
      slideIndex: Number(rows[i][4]) || 0,
      totalSlides: Number(rows[i][5]) || 0,
      percent: Number(rows[i][6]) || 0,
      completed: rows[i][7] === true || rows[i][7] === "TRUE",
      score: rows[i][8] === "" ? null : Number(rows[i][8]),
      attempts: rows[i][9] === "" ? null : Number(rows[i][9]),
      updatedAt: String(rows[i][10] || "")
    };
  }
  return { ok: true, data: map };
}

function handleSaveSlideProgress(body) {
  const studentId = String(body.studentId || "").trim();
  const unitId = String(body.unitId || "").trim();
  const mode = String(body.mode || "").trim();
  if (!studentId || !unitId || !mode) {
    return { ok: false, error: "studentId, unitId, mode required" };
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName("Slide_Progress");
    if (!sh) {
      setupNewSpreadsheet();
      sh = ss.getSheetByName("Slide_Progress");
    }

    const key = studentId + "::" + unitId + "::" + mode;
    const now = new Date().toISOString();
    const rowValues = [
      key,
      studentId,
      unitId,
      mode,
      Number(body.slideIndex) || 0,
      Number(body.totalSlides) || 0,
      Number(body.percent) || 0,
      Boolean(body.completed),
      body.score !== undefined && body.score !== "" ? Number(body.score) : "",
      body.attempts !== undefined && body.attempts !== "" ? Number(body.attempts) : "",
      now
    ];

    const lastRow = sh.getLastRow();
    if (lastRow >= 2) {
      const keys = sh.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < keys.length; i++) {
        if (String(keys[i][0]) === key) {
          sh.getRange(i + 2, 1, 1, rowValues.length).setValues([rowValues]);
          return { ok: true, mode: "updated", updatedAt: now };
        }
      }
    }
    sh.appendRow(rowValues);
    return { ok: true, mode: "inserted", updatedAt: now };
  } finally {
    lock.releaseLock();
  }
}
