# تدقيق مركز (Read-Only): دفتر النصوص، حصص اليوم، و`XeLaTeX / ZIP` — `kouziberAPP`

- **تاريخ الفحص:** `2026-12-28`
- **الالتزام المحلي المفحوص (`HEAD`):** `8903c15` *(ملاحظة: `origin/main` متقدم بالتزام `34a0ffb` غير مسحوب بعد)*
- **نطاق التنفيذ:** قراءة وتحقق فقط (لم يُعدَّل أو يُحذف أي ملف برمجي أو إعدادات).

---

## 1. سلامة البيانات والربط البرمجي لدفتر النصوص

### نتائج التشغيل الفعلي
| الفحص | الأمر | النتيجة | الزمن |
|---|---|---|---|
| سلامة بيانات الديداكتيك والمراجع | `node scripts/verify-cahier-data.mjs` | **ناجح:** `87` درساً ديداكتيكياً، `15` مسلك مراجع، `ZIP (341B)`، `TabLock`، `LessonPrep` | `< 1s` |
| جميع اختبارات دفتر النصوص (7 ملفات) | `node --test tests/cahier-*.test.mjs` | **`49 / 49` ناجح** (`0` فشل، `0` متخطى) | `60.03s` |
| تصريف `XeLaTeX` الفعلي | `exported file compiles with XeLaTeX` | **ناجح** | `17.19s` |

### حالة الربط داخل الواجهة وخلو التسميات من LaTeX الخام
- **الملفات المربوطة في `index.html` و`public/sw.js`:** `cahier-ui-enhancements.js`، `cahier-today-view.js`، `cahier-didactics.js`، `cahier-lesson-prep.js`، `cahier-latex-export.js`، `core/tab-lock.js`، `core/zip-builder.js`، `core/lesson-log-engine.js` — **جميعها محمّلة ومسجّلة فعلياً**.
- **`public/core/tab-lock.js`:** مربوط عبر `initTabLockBanner()` في `public/cahier-ui-enhancements.js:293-308,368` (يعرض شريط `#tabLockReadOnlyBanner` وزر `#btnTabLockTakeOver` بارتفاع `40px` باستخدام `BroadcastChannel('kouziber-cahier:tabs')`).
- **`public/core/lesson-log-engine.js` (`852` سطراً):** يوفر `normalizeLessonKey` (`:85`)، `parseSessionDurationHours` (`:104`)، `matchCurriculumLessonsWithLogs` (`:117`)، و`recognizeTrackFromClassName` (`:787`) دون افتراضات صامتة للغلاف الزمني (`plannedHours = 4` / `duration = 1`).
- **فحص رموز LaTeX الخام (`$...$`) في المتصفح الحي (`1280×800`):**
  - **`0` رموز `$` خام** عبر `14` قائمة `<select>` و`60` عنصر `<label>` / خانات اختيار (بما فيها `2BAC_EXP`) وبطاقتي «حصص اليوم» و«الديداكتيك» ونوافذ معاينة `A4`.
  - **ملاحظة:** دالة `formatInlineLatexToUnicode()` (`public/cahier-ui-enhancements.js:18-48`) **تفتقر للرموز `\varepsilon` و`\ell` و`\prime`**، مما أدى لظهور الكلمة اللاتينية الخام **`varepsilon`** داخل قسم «التوجيهات التربوية» في البطاقة الديداكتيكية (مصدرها `public/cahier-didactics.js:78`).

---

## 2. واجهة «حصص اليوم» (`public/cahier-today-view.js`)

- **مسار الحفظ (`:63-96`):**
  - يتحقق أولاً من `TabLock.blockIfReadOnly()` لمنع الكتابة المتزامنة من تبويب للقراءة فقط (`:65-71`).
  - يدفع الحصة الجديدة إلى `window.db.lessonLogs[cls]` ثم يستدعي `root.saveDB()` (`:90`) ويطلق `new CustomEvent('dbUpdated')` (`:92`).
  - **خلل ربط `StateBus` (`index.html` + `public/core/state-bus.js:75-89`):** يتم تحميل `core/state-bus.js` في `index.html` عند الموضع `1006520` **قبل** `app.js` (`1007153`)، بينما يستدعي `wrapSaveDB()` مرة واحدة فقط عند التحميل دون إعادة المحاولة عند `DOMContentLoaded` — لذلك لا يُغلَّف `saveDB()` الذي يعرّفه `app.js` لاحقاً (*مُصلَح في `34a0ffb`*).
- **السلوك عند غياب استعمال الزمن (`db.timetable`):** يعرض رسالة عربية واضحة داخل بطاقة متقطعة الإطار (`:112-117`) ترشد الأستاذ لإضافة الجدول من تبويب «الجدول الزمني» أو التسجيل المباشر عبر «حصة جديدة».
- **نتائج الفحص الحي بعد تسجيل الدخول بالـ `PIN` (`1234`):**
  - **`1280×800`:** تظهر `#cahierEnhancedToolsHost` بالأزرار الـ 7 كلها؛ تفتح بطاقة «حصص اليوم» (`📅 حصص اليوم — الإثنين (2026-12-28)`) بسلاسة دون أخطاء `Console` (`0`).
  - **`390×844`:** جميع أزرار وحقول الإدخال داخل «حصص اليوم» مضبوطة بـ `min-height: 40px` (`:126-127`)، وعرض `html/body = 382px <= 390px` (`0` تجاوز أفقي عام). *(خارج نطاق هذه البطاقة، ما زالت أزرار `header` العلوي بارتفاع `23px` و`#headerMathSymbolsAndSvgBtn` عند `left: -17.40px` كما وُثّق في `DEEP_ANTIGRAVITY_AUDIT.md`.)*

---

## 3. تصدير `XeLaTeX` وحزم `ZIP`

### فحص `buildCahierLatexDocument()` و`buildSingleSessionLatex()` و`buildCahierLatexZipPackage()`
| الوظيفة | الملف / السطر | نتيجة التحقق الفعلي |
|---|---|---|
| `buildCahierLatexDocument` | `public/cahier-latex-export.js:235-244,422` | يتضمن `\usepackage{polyglossia}` و`\setmainlanguage[numerals=maghrib]{arabic}` والخطوط العربية وعزل اللاتيني؛ **اجتاز تصريف `XeLaTeX` الفعلي (`17.19s`)**. |
| `buildSingleSessionLatex` | `public/cahier-latex-export.js:534-565` | **ثغرة بيداغوجية/تقنية:** عند `lang: 'ar'` يُخرج ترويسة بدائية (`amsmath,amssymb,fontspec`) **دون `polyglossia` أو إعدادات RTL/Arabic font** (`SINGLE_AR_HAS_POLYGLOSSIA: false`)، فلا يترجم العربية من اليمين إلى اليسار بشكل سليم عند التصريف المنفرد. |
| `buildCahierLatexZipPackage` + `ZipBuilder` | `public/cahier-latex-export.js:570`, `public/core/zip-builder.js` (`166` سطراً) | ينتج أرشيف `PKZIP` سليم (`CRC32` + بصمة `50 4b 03 04` / **`4,697` بايت**) يحوي: `cahier_textes/main.tex`، `cahier_textes/README.txt`، و`cahier_textes/annexes/fiche_pedagogique.tex`. |
| المعاينة المدمجة `A4` | `public/cahier-ui-enhancements.js:51-92` | تعمل داخل التطبيق دون حظر نوافذ (`0` أخطاء `Console` و`0/38` طلبات فاشلة)، وتضبط تنزيل `.tex`/`.zip` مباشرة. **لكن `<iframe>` المعاينة (`:72-75`) يفتقر لسمة `sandbox="allow-modals allow-same-origin"`** (*مُصلَح في `34a0ffb`*). |

---

## 4. جدول الفجوات وأصغر خطوات الإصلاح

| الأولوية | الفجوة | الموضع | أصغر خطوة إصلاح |
|---|---|---|---|
| **`P1`** | `buildSingleSessionLatex()` للعربية يفتقد `polyglossia` وإعدادات RTL والخط العربي | `public/cahier-latex-export.js:542-546` | إضافة ترويسة `polyglossia` + `\setmainlanguage[numerals=maghrib]{arabic}` + `\arabicfont` عند `!isBiof`. |
| **`P1`** | `<iframe>` المعاينة المدمجة بلا سمة `sandbox` | `public/cahier-ui-enhancements.js:72-75` | إضافة `iframe.setAttribute('sandbox', 'allow-modals allow-same-origin')` (متاح في `34a0ffb`). |
| **`P2`** | `StateBus` يُحمَّل قبل `app.js` ولا يعيد تغليف `saveDB()` عند `DOMContentLoaded` | `public/core/state-bus.js:75-89` | إضافة `doc.addEventListener('DOMContentLoaded', wrapSaveDB)` (متاح في `34a0ffb`). |
| **`P2`** | تثبيت `'L1'` (و`'2BSE'` داخل `exportZipPackage`) بدلاً من الدرس/المسلك النشط | `public/cahier-ui-enhancements.js:124-125,153,197` | قراءة الدرس المختار حالياً من قائمة `StructuredCahier` وتمرير `recognizeTrackFromClassName(cls)` في `exportZipPackage`. |
| **`P3`** | نقص `\varepsilon` و`\ell` و`\prime` في `formatInlineLatexToUnicode()` | `public/cahier-ui-enhancements.js:21-31` | إضافة `'\\varepsilon': 'ε'`, `'\\ell': 'ℓ'`, `'\\prime': '′'` إلى `map`. |
| **`P3`** | `recordQuickSession()` يستدعي `saveDB()` بدون وسيط المجال `'lessonLogs'` | `public/cahier-today-view.js:90` | تغييره إلى `root.saveDB('lessonLogs')` لتحديث المستمعين المجالين في `StateBus` بدقة. |
