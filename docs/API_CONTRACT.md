# JJJ v2.1 — Backend API Contract (`backend/Code.gs`)

**Owner & Copyright:** `© 2026 Assem Alatrash. Tüm hakları saklıdır.`  
**Contract Version:** `2.1.0`  
**Backend Stack:** Google Apps Script (`doPost` + `doGet`) + 11 Normalized Google Sheets.

## 1. Transport & CORS Strategy (Zero-Preflight)

Google Apps Script Web Apps do not natively answer `OPTIONS` CORS preflight requests. Therefore, **all mutations and authenticated reads** MUST use HTTP `POST` with `Content-Type: text/plain;charset=utf-8` carrying a JSON payload:

```json
{
  "action": "student.syncBatch",
  "auth": {
    "role": "student",
    "studentCode": "JJJ-4829",
    "pin": "1234"
  },
  "payload": {}
}
```

### Standard Response Envelope

Every endpoint returns HTTP `200` with JSON matching:

```json
{
  "ok": true,
  "data": {},
  "serverTime": "2026-12-30T10:35:00Z"
}
```

On failure:

```json
{
  "ok": false,
  "error": {
    "code": "AUTH_LOCKED",
    "message": "Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.",
    "retryAfterSec": 900
  },
  "serverTime": "2026-12-30T10:35:00Z"
}
```

## 2. Security, Concurrency & KVKK Primitives

| Mechanism | Specification |
| :--- | :--- |
| **PIN Hashing** | `HMAC-SHA256(pin + ":" + entityId, PIN_PEPPER)` where `PIN_PEPPER` is a 32+ char secret stored strictly in `ScriptProperties`. Raw PINs are never logged or written to Sheets. |
| **Brute-Force Lockout** | `CacheService` counter keyed by `lock:{role}:{identifier}` across **all roles** (`student`, `parent`, `teacher`, `admin`): **5 failed attempts -> 15-minute lock (900s)**, logged to `Audit_Log`. |
| **Write Concurrency** | Every write action acquires `LockService.getScriptLock().waitLock(10000)` before appending/updating rows and releases in `finally`. |
| **Sync Idempotency** | Every queued event carries a client-generated UUID `eventId`. Server checks a short-lived `CacheService` + recent sheet key set to ignore duplicate retries (`DUPLICATE_EVENT` handled cleanly as already synced). |
| **KVKK Data Minimization** | Server rejects payloads containing email, phone, Turkish ID, or real school fields. Leaderboards and Live Classroom responses always apply `maskName_(aliasName)`. |
| **Admin Key Rotation** | `JJJ_ADMIN_KEY` lives exclusively in `ScriptProperties` and can be rotated via `admin.rotateAdminKey`. |

## 3. Normalized Google Sheets Schema (11 Sheets)

Created in one click via `initDatabase()`:

| # | Sheet Name | Columns |
| :- | :--- | :--- |
| 1 | `Teachers` | `teacherId`, `displayName`, `pinHash`, `role`, `active`, `createdAt` |
| 2 | `Classes` | `classId`, `teacherId`, `grade`, `sectionName`, `joinCode`, `createdAt` |
| 3 | `Students` | `studentCode`, `aliasName`, `grade`, `classId`, `pinHash`, `parentPinHash`, `xp`, `streak`, `lastActive` |
| 4 | `Progress` | `studentCode`, `topicKey`, `lessonDone`, `practiceDone`, `quizBest`, `senaryoBest`, `badgesJson`, `updatedAt` |
| 5 | `Quiz_Results` | `eventId`, `studentCode`, `topicKey`, `scorePct`, `passed75`, `durationSec`, `timestamp` |
| 6 | `Senaryo_Results` | `eventId`, `studentCode`, `topicKey`, `score100`, `breakdownJson`, `durationSec`, `timestamp` |
| 7 | `Error_Log` | `eventId`, `studentCode`, `topicKey`, `source`, `questionId`, `cleared`, `timestamp` |
| 8 | `Game_Analytics` | `eventId`, `studentCode`, `topicKey`, `gameType`, `score`, `attempts`, `timestamp` |
| 9 | `Live_Sessions` | `roomCode`, `teacherId`, `classId`, `mode`, `topicKey`, `meetingUrl`, `stateJson`, `answerKeyJson`, `status` |
| 10 | `Live_Responses` | `eventId`, `roomCode`, `studentCode`, `questionIdx`, `answerPayload`, `isCorrect`, `score`, `timestamp` |
| 11 | `Audit_Log` | `timestamp`, `actorRole`, `actorId`, `action`, `status`, `meta` |

## 4. Complete Endpoint Action Catalog

### A. System & Admin Actions (`role: "admin"`, requires `adminKey`)

| Action | Payload | Returns |
| :--- | :--- | :--- |
| `system.ping` | `{}` (public) | `{ status: "ok", version: "2.1.0" }` |
| `system.initDatabase` | `{}` | `{ createdSheets: [...], existingSheets: [...] }` |
| `admin.createTeacher` | `{ displayName, pin, role? }` | `{ teacherId, displayName }` |
| `admin.deactivateTeacher` | `{ teacherId }` | `{ teacherId, active: false }` |
| `admin.rotateAdminKey` | `{ newAdminKey }` | `{ rotated: true }` |
| `admin.deleteStudentData` | `{ studentCode, reason }` | `{ deletedRowsBySheet: {...} }` (KVKK hard-delete across all student sheets) |

### B. Student Actions (`role: "student"`)

| Action | Payload | Returns |
| :--- | :--- | :--- |
| `student.register` | `{ aliasName, grade, pin, parentPin, joinCode? }` | `{ studentCode, aliasName, grade, classId }` |
| `student.login` | `{ studentCode, pin }` | `{ profile, progress[], activeErrors[], badges[] }` |
| `student.joinClass` | `{ joinCode }` | `{ classId, sectionName, grade }` |
| `student.syncBatch` | `{ events: [{ eventId, type, topicKey, data, createdAt }] }` | `{ ackEventIds: [...], skippedEventIds: [...], xp, streak }` |
| `student.clearErrors` | `{ topicKey? }` | `{ clearedCount }` |
| `student.getLeaderboard` | `{ classId?, grade }` | `{ entries: [{ rank, maskedName, xp, streak, isSelf }] }` |

Supported `student.syncBatch` event types: `lesson_progress`, `practice_progress`, `quiz_result`, `senaryo_result`, `error_add`, `game_result`.

### C. Parent Portal Actions (`role: "parent"`)

| Action | Payload | Returns |
| :--- | :--- | :--- |
| `parent.getReport` | `{ studentCode, parentPin }` | `{ aliasName, grade, xp, streak, progress[], quizResults[], senaryoResults[], errorCount, gameSummary[] }` |

### D. Teacher Portal Actions (`role: "teacher"`, requires `teacherId` + `pin`)

| Action | Payload | Returns |
| :--- | :--- | :--- |
| `teacher.login` | `{ teacherId, pin }` | `{ teacherId, displayName, classes[] }` |
| `teacher.createClass` | `{ grade, sectionName }` | `{ classId, joinCode, grade, sectionName }` |
| `teacher.getClassReport` | `{ classId }` | `{ classInfo, students: [{ studentCode, aliasName, xp, streak, avgQuiz, avgSenaryo, strugglingFlag }] }` (`strugglingFlag: true` when avgQuiz < 50 or avgSenaryo < 50) |
| `teacher.deleteStudentData` | `{ studentCode, classId }` | `{ deleted: true }` (scoped strictly to teacher's own class) |

### E. Live Classroom Actions (`CacheService` + Adaptive Polling)

| Action | Role | Payload | Returns |
| :--- | :--- | :--- | :--- |
| `live.createSession` | `teacher` | `{ classId, mode: "quiz"|"sync"|"exam", topicKey, meetingUrl?, answerKey? }` | `{ roomCode, status: "waiting", pollIntervalMs: 5000 }` |
| `live.getSessionState` | `student` / `teacher` | `{ roomCode }` | Reads from **`CacheService`** first: `{ mode, status, topicKey, meetingUrl, currentIndex, revealAnswer, distribution?, pollIntervalMs }` (`5000–8000ms` active, `15000ms` explanation, `0` when ended). Never returns `answerKeyJson` to students. |
| `live.updateSessionState` | `teacher` | `{ roomCode, status?, currentIndex?, revealAnswer?, locked? }` | Updates `CacheService` immediately + persists to `Live_Sessions`. |
| `live.submitResponse` | `student` | `{ eventId, roomCode, questionIdx, answerPayload }` | For `Live Exam` (`mode: "exam"`), grades server-side against `answerKeyJson` stored in `Live_Sessions`; returns `{ accepted: true, score? }`. |
| `live.endSession` | `teacher` | `{ roomCode }` | Marks session `ended`, clears active cache, returns final session summary for CSV export. |

## 5. Standard Error Codes

| Code | Meaning |
| :--- | :--- |
| `AUTH_INVALID` | Invalid PIN, studentCode, teacherId, or adminKey. |
| `AUTH_LOCKED` | 5 failed attempts reached; locked for 15 minutes via `CacheService`. |
| `FORBIDDEN` | Authenticated actor lacks permission for target class or resource. |
| `VALIDATION_ERROR` | Missing/malformed fields or forbidden KVKK personal data detected. |
| `LOCK_TIMEOUT` | Concurrent sheet write lock timed out; client should retry via Sync Queue. |
| `ROOM_NOT_FOUND` | Invalid `roomCode`. |
| `ROOM_CLOSED` | Live session has ended or answers are locked. |
| `INTERNAL_ERROR` | Unexpected Apps Script runtime error (logged to `Audit_Log`). |
