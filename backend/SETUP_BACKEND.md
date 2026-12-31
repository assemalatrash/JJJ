# دليل إعداد ونشر الخلفية السحابية (`backend/Code.gs` — v2.1)

**حقوق النشر:** `© 2026 Assem Alatrash. Tüm hakları saklıdır.`

## خطوات التفعيل (5 دقائق)

1. **إنشاء جدول Google Sheets جديد ونظيف:**
   - افتح Google Sheets وأنشئ ملفاً جديداً باسم `JJJ_v2_1_Database`.
2. **لصق كود `Code.gs`:**
   - من القائمة العلوية اختر: `Extensions` ← `Apps Script`.
   - امسح الكود الافتراضي والصق محتوى `backend/Code.gs` بالكامل ثم اضغط **Save**.
3. **إعداد مفتاح المدير العام (`JJJ_ADMIN_KEY`):**
   - في Apps Script افتح **Project Settings (⚙️)** ← قسم **Script Properties** ← اضغط **Add script property**.
   - Property: `JJJ_ADMIN_KEY`
   - Value: اكتب كلمة سر قوية (12 حرفاً على الأقل) واحفظها في مكان آمن.
4. **تهيئة الأوراق الـ 11 تلقائياً:**
   - ارجع إلى محرر الكود، اختر الدالة **`initDatabase`** من الشريط العلوي، واضغط **Run**.
   - امنح الأذونات المطلوبة لمرة واحدة؛ سيُنشئ السكريبت تلقائياً الأوراق الـ 11 (`Teachers`, `Classes`, `Students`, `Progress`, `Quiz_Results`, `Senaryo_Results`, `Error_Log`, `Game_Analytics`, `Live_Sessions`, `Live_Responses`, `Audit_Log`) ومفتاح التجزئة `PIN_PEPPER`.
5. **نشر Web App وربطه بالواجهة:**
   - اضغط **Deploy** ← **New deployment** ← اختر **Web app**.
   - **Execute as:** `Me` | **Who has access:** `Anyone`.
   - اضغط **Deploy** وانسخ رابط `Web app URL` (`https://script.google.com/macros/s/.../exec`).
   - افتح `site/js/config.js` وضع الرابط داخل `CONFIG.API_URL`.
