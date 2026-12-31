# مرجع عقود JSON ومعمارية الاستيراد المحلي (JJJ v2.2)
© 2026 Assem Alatrassh. Tüm hakları saklıdır.

هذا الملف مخصّص للمالك ولوكيل البناء (`Antigravity`) عند تحديث هيكل الموقع وبناء سكريبت الكمبيوتر المحلي `scripts/import_temp.py`.

## 1. هيكل عرض صفحة المادة في الموقع
عندما يختار الطالب `الصف ← المادة`:
1. **في أعلى الصفحة (كتلة مميزة — تُعرض فقط عند وجودها في `manifest.json`):**
   - `featuredExams[]` (مثل: `1. Dönem 2. Yazılı Sınav — Fizik`) ← يفتح مساراً من قسمين:
     - **القسم 1 (`4A`):** `senaryo-prep.json` (التأسيس من الصفر + `Benzer Soru`).
     - **القسم 2 (`4B`):** `senaryo-exam.json` (الامتحان الكتابي 100 درجة • `0% MCQ` + `wrongHint`).
2. **أسفلها (تُضاف تباعاً):**
   - `sections[]` (أقسام الدروس العادية) ← كل قسم يفتح مساراً من 3 أقسام مرتبطة:
     - `lesson.json` + `practice.json` (+ `games/*.json`) + `quiz.json`.

## 2. مهام سكريبت الكمبيوتر المحلي (`scripts/import_temp.py`) — صفر توكن للذكاء
عند تشغيله على جهازك:
1. يقرأ `temp/drop-meta.json` لمعرفة نوع الحزمة (`section` أم `senaryo`) والمسار المستهدف (`site/data/{grade}/{subjectId}/{topicKey|examKey}/`).
2. إذا وُجدت ملفات `notebookPdfs` (مثل `nb_part1.pdf`, `nb_part2.pdf`) داخل `temp/`:
   - يقطّع صفحاتها بالترتيب عبر `pypdfium2` / `pdftoppm` + `Pillow` إلى صور **`WebP`** مضغوطة (`width <= 1100px`, `quality=82`, هدف `< 150 KB`) بأسماء متسلسلة `img/s01.webp`, `img/s02.webp`, ...
   - (وإذا وُجدت صور PNG/JPG مباشرة في `temp/`، يرتّبها أبجدياً ويحوّلها تلقائياً إلى `img/s01.webp`, ...).
   - يتحقق أن عدد الصور المستخرجة يساوي `expectedSlides` (أو يطبع تنبيهاً فورياً).
3. ينقل جميع ملفات JSON (`lesson.json`, `practice.json`, `quiz.json`, `games/*.json`, `source-map.json` أو `senaryo-prep.json`, `senaryo-exam.json`) إلى مجلد القسم المستهدف.
4. يحدّث `site/data/manifest.json` تلقائياً (دون مسح أي مادة أو قسم سابق):
   - إذا كان `kind === "senaryo"` و`featuredTop === true`: يُدرجه في `featuredExams[]` للمادة.
   - إذا كان `kind === "section"`: يُدرجه في `sections[]` للمادة.
5. ينظّف/يؤرشف مجلد `temp/` بعد نجاح `verify_platform.py`.

## 3. طبقة المؤثرات الحركية والصوتية المشتركة (`site/css/ux-fx.css` + `site/js/ux-fx.js`)
- تعمل تلقائياً على جميع الصفحات، البطاقات، الأزرار، الصور، الرسوم، المختبرات، والألعاب.
- تدعم:
  - **الكمبيوتر:** تموّج وتوهّج ناعم عند `hover` + صوت نقرة/تفاعل خفيف (`Web Audio API` — صفر ملفات MP3 ثقيلة).
  - **الموبايل:** استجابة فورية عند اللمس (`pointerdown` / `active` ripple + spring scale) وأزرار `>= 44px`.
  - **ملفان للمؤثرات:** `fxProfile: "kids"` (ألوان وأصوات مرحة للصفوف 1–4) و`fxProfile: "pro"` (توهج وأصوات أنيقة سريعة للصفوف 5–12)، مع زر دائم لكتم الصوت واحترام `prefers-reduced-motion`.
