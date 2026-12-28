# التقرير الموحد لتدقيق منظومة `kouziberAPP` (`MERGED_AUDIT_REPORT.md`)

- **تاريخ الدمج والفحص:** `2026-12-28`
- **المصادر المدمجة (Read-Only):**
  - `[DEEP]` [DEEP_ANTIGRAVITY_AUDIT.md](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/DEEP_ANTIGRAVITY_AUDIT.md)
  - `[CAHIER]` [CAHIER_TODAY_LATEX_AUDIT.md](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/CAHIER_TODAY_LATEX_AUDIT.md)
- **الحالة المرجعية:** `HEAD` المحلي = `8903c15` | البعيد `origin/main` = `34a0ffb` (`0` محلي متقدم / **`1` بعيد غير مسحوب**).
- **قاعدة العمل:** قراءة ودمج فقط دون تعديل أي ملف برمجي أو إعدادات.

---

## 1. الملخص التنفيذي وحالة الجاهزية

| المحور | التقييم | الدليل المختصر |
|---|---|---|
| سلامة البناء والاختبارات | **ممتاز (محلياً)** | `tsc --noEmit` (`0` أخطاء)، `137/137` اختباراً، `npm run build` ناجح (`dist = 16 MB`) `[DEEP]` |
| الأمان والخصوصية والمذكرة `142-08` | **سليم** | `KaTeX trust: false`، `Electron IPC` محمي، `massar-io.js` معقّم وبلا عمود الأنشطة المندمجة، و`0` صور شخصية في تاريخ Git `[DEEP]` |
| دفتر النصوص، حصص اليوم، `XeLaTeX / ZIP` | **جيد جداً مع ثغرتي `P1`** | `49/49` اختباراً، تصريف `XeLaTeX` ناجح، `PKZIP` سليم؛ لكن تصدير **الحصة المنفردة بالعربية** يفتقد `polyglossia`/RTL، و`<iframe>` المعاينة بلا `sandbox` `[CAHIER]` |
| الفحص البصري الحي (`1280×800` و`390×844`) | **مقبول مع ملاحظات `P2`** | `0` أخطاء `Console`، `0/38` طلبات فاشلة، `0` رموز `$` خام في دفتر النصوص و`A4`؛ تبقّت ملاحظات لمس/حواف على الهاتف واقتصاص أزرار الغياب والنقط على سطح المكتب `[DEEP][CAHIER]` |

### توزيع المشاكل حسب الأولوية
- **`P0` (حرج):** `0` مشاكل مفتوحة.
- **`P1` (عالٍ):** `4` مشاكل (`server.ts:8` استيراد `vite` ثابت `[DEEP]`، إعادة إضافة `bun.lock` في `origin/main:34a0ffb` `[DEEP]`، غياب `sandbox` عن `<iframe>` المعاينة `[DEEP][CAHIER]`، وغياب `polyglossia`/RTL في `buildSingleSessionLatex()` للعربية `[CAHIER]`).
- **`P2` (متوسط):** `4` مشاكل (`StateBus` بلا إعادة ربط `DOMContentLoaded` `[DEEP][CAHIER]`، توجيه `WorkspaceNav` لـ `admin` وكسر ستايل الشريط السفلي الداكن `[DEEP]`، تثبيت `'L1'` و`'2BSE'` في بطاقة الديداكتيك والجذاذة و`ZIP` `[CAHIER]`، وملاحظات `390×844` و`1280×800` البصرية `[DEEP][CAHIER]`).
- **`P3` (تحسين):** `4` ملاحظات (استبدال `/logo.svg` بـ `/logo.png` الرسمي `[DEEP]`، نقص `\varepsilon`/`\ell`/`\prime` في `formatInlineLatexToUnicode()` `[CAHIER]`، استدعاء `saveDB()` بلا وسيط `'lessonLogs'` في `cahier-today-view.js:90` `[CAHIER]`، وتقليص دوال تفويض `escapeHtml` الـ `30` `[DEEP]`).

### قرار `git commit` / `push`
- **جاهز للعمل المحلي:** **نعم** (`lint` + `137/137` + `build` + `0` أخطاء `Console`).
- **جاهز للـ `push` مباشرة من `8903c15`؟** **لا** — يجب أولاً سحب ودمج الالتزام البعيد `34a0ffb` مع **حذف `bun.lock`** وإعادة تشغيل التحقق قبل أي `push` جديد `[DEEP]`.

---

## 2. جدول التناقضات والفروقات بين التقريرين وحلّها

لا توجد تناقضات جوهرية (التقريران فحصا نفس `HEAD = 8903c15` بتاريخ `2026-12-28`)، لكن توجد **فروقات قياس ونطاق** موثّقة أدناه:

| البند | قيمة `[DEEP]` | قيمة `[CAHIER]` | المرجع الأدق / التفسير |
|---|---|---|---|
| عدد الاختبارات الناجحة | `137 / 137` (`223.97s`) | `49 / 49` (`60.03s`) | **لا تعارض:** `137/137` هي الحزمة الكاملة، و`49/49` هي مجموعة ملفات `tests/cahier-*.test.mjs` الـ 7 فقط. |
| زمن تصريف `XeLaTeX` الفعلي | `20.4s` (ضمن الحزمة الكاملة) | `17.19s` (تشغيل معزول) | كلاهما ناجح `100%`؛ `17.19s` أحدث وأدق لعدم وجود ضغط متزامن. |
| حجم حزمة `ZIP` | `341B` (من `verify-cahier-data.mjs`) | `341B` (السكربت) + **`4,697B`** (اختبار `VM` حي لـ 3 ملفات) | **لا تعارض:** الأولى لعينة تحقق دنيا، والثانية لحزمة فعلية تحتوي `main.tex` و`README.txt` و`fiche_pedagogique.tex`. |
| عمق فحص `cahier-latex-export.js` | اكتفى بنتيجة اختبار `buildCahierLatexDocument` | كشف غياب `polyglossia`/RTL في `buildSingleSessionLatex()` وتثبيت `'L1'`/`'2BSE'` و`saveDB()` بلا مجال | `[CAHIER]` أحدث وأعمق تقنياً في هذا المحور ويجب اعتماده لإغلاق فجوتي `P1` و`P2`. |
| حالة `F-16` و`F-17` | رصد بقايا `F-16` (`header` `23px`، `#headerMathSymbolsAndSvgBtn` عند `-17.4px`، تداخل البحث الصوتي) + `0` رموز `$` خام | أكّد `0` رموز `$` خام في `2BAC_EXP` مع رصد لفظ `varepsilon` فقط + سلامة `min-height: 40px` داخل بطاقة «حصص اليوم» | التقريران متفقان: **`F-17` مغلقة عملياً مع تحسين `varepsilon`**، و**`F-16` مغلقة داخل بطاقة «حصص اليوم» لكنها مفتوحة في شريط الرأس وزر البحث الصوتي**. |

---

## 3. مصفوفة الفحص المجمّعة (البناء، الاختبارات، الأمن، المذكرة `142-08`، والنظافة)

| المجال | الفحص / الدليل | النتيجة | المصدر |
|---|---|---|---|
| Git والنظافة | `git status -s` / `git ls-files` | `?? .claude/` فقط (محلي متعمّد)، و`.env.example` فقط متتبع (`0` ملفات `.env` أو `test-account`) | `[DEEP]` |
| المزامنة | `HEAD...origin/main` | `8903c15` محلي مقابل `34a0ffb` بعيد (`0 / 1`) | `[DEEP][CAHIER]` |
| ملفات القفل | محلياً مقابل `origin/main` | محلياً: `package-lock.json` فقط. تحذير: `34a0ffb` أعاد إضافة `bun.lock` (`+1,004` سطر) | `[DEEP]` |
| TypeScript & Build | `npm run lint` / `npm run build` | `0` أخطاء TS؛ `vite build` (`49.43s`)، `dist/server.cjs` (`502.5 KB`)، بلا `.map` | `[DEEP]` |
| التصغير و`dist/` | `scripts/minify-dist-public.mjs` | `75` ملفاً (`13.06 MB → 8.85 MB`، توفير `4.21 MB / -32.3%`)؛ إجمالي `dist/` = **`16 MB` (`116` ملفاً)** | `[DEEP]` |
| Service Worker | `public/sw.js` (`prof-digital-v5.2.5`) | `CORE_ASSETS`: `21` مورداً (**`1,772.6 KB / 1.73 MB` < `2 MB`**) + `66` في `RUNTIME_ASSETS` | `[DEEP]` |
| الأحجام الكبرى | `public/` مقابل `dist/` | `app.js`: `3,994.6→2,505.8 KB`، `modals-templates.js`: `1,025.1→995.3 KB`، `index.html`: `1,067.6 KB`، `style.css`: `494.7→313.6 KB`، `server.ts`: `308.6 KB` (`5,368` سطراً)، `logo.svg`: `1.8 KB`، `logo.png`: `239.9 KB` | `[DEEP]` |
| الاختبارات | `verify-cahier-data.mjs` / `npm test` | `87` درساً و`15` مسلكاً؛ `137/137` (`223.97s`)، `cahier-*`: `49/49` (`60.03s`)، `mobile-layout`: ناجح (`36.98s`) | `[DEEP][CAHIER]` |
| DOM ومعالجات `index.html` | مسح المعرّفات و`onclick` | `1,308` معرّف فريد (`0` تكرار)؛ `264` دالة `onclick` (`0` مفقودة) | `[DEEP]` |
| `KaTeX` & `escapeHtml` | `latex-math-engine.js:57`, `safe-html.js:5` | `trust: false`؛ `30` تعريف `escapeHtml` في `public/` (أغلبها تفويض آمن لـ `window.SafeHtml.escapeHtml`) | `[DEEP]` |
| أمان `Electron IPC` | `electron/main.cjs:264-315` | `nodeIntegration: false`, `contextIsolation: true`, `isTrustedIpcSender` (`senderFrame === mainFrame`), سقف `50 MB`, بلا wildcard `*` | `[DEEP]` |
| الخادم | `server.ts:8,10-12,20` + `server/` | وحدات `security.ts`, `ai.ts`, `static.ts` مستخرجة؛ **`vite` ما زال مستورداً ثابتاً في `:8`** (*مُصلَح في `34a0ffb`*) | `[DEEP]` |
| تاريخ Git والصور الشخصية | `git log --all` | **`0` تطابقات** للصور الشخصية الثلاث في التاريخ المحلي | `[DEEP]` |
| المذكرة `142-08` و`CSV` | `public/core/massar-io.js:179,238-240,297` | بلا عمود `'الأنشطة المندمجة'` أو `act`؛ تعقيم `sanitizeCsvCell` مفعّل على جميع الحقول النصية | `[DEEP]` |
| الاعتماديات | `package.json` | `15` في `dependencies` و`18` في `devDependencies`؛ `overrides: { tar, qs }` (`34a0ffb` يضيف `body-parser`, `proxy-addr`, `dompurify`, `ws`) | `[DEEP]` |

> **ملاحظة Windows للبناء:** `npm --prefix "c:\..."` (حرف قرص صغير) يفشل في `vite:html-inline-proxy` بينما `Set-Location "C:\..."; npm run build` ينجح كلياً `[DEEP]`.

---

## 4. تدقيق دفتر النصوص وواجهة «حصص اليوم»

- **الربط الفعلي:** الوحدات الـ `13` (`cahier-ui-enhancements.js`, `cahier-today-view.js`, `cahier-lesson-prep.js`, `cahier-didactics.js`, `cahier-latex-export.js`, `core/tab-lock.js`, `core/zip-builder.js`, `core/lesson-log-engine.js`, `core/state-bus.js`, `core/safe-html.js`, `core/weekly-report-engine.js`, `core/annual-migration.js`, `core/remediation-impact.js`, `workspace-nav.js`) مسجّلة كلها في `index.html` و`public/sw.js` `[DEEP][CAHIER]`.
- **حماية التبويبات (`TabLock`):** مربوطة عبر `initTabLockBanner()` (`public/cahier-ui-enhancements.js:293-308,368`) وتظهر شريط `#tabLockReadOnlyBanner` وزر `#btnTabLockTakeOver` (`40px`) عبر `BroadcastChannel('kouziber-cahier:tabs')` `[CAHIER]`.
- **توافق الحالة والحفظ في «حصص اليوم» (`public/cahier-today-view.js`):**
  - يتحقق من `TabLock.blockIfReadOnly()` (`:65-71`) قبل الحفظ، ويكتب في `window.db.lessonLogs[cls]` ثم يستدعي `root.saveDB()` (`:90`) ويطلق `dbUpdated` (`:92`) `[CAHIER]`.
  - **`pedagogicalStore.ts` و`indexedDbEngine.ts`:** يدعم `Array.isArray` ويقرأ `db.grades`، ويستخدم `structuredClone` مع تدوير `24` لقطة وهاش صادق (`FNV1A-` / `SHA-256`) `[DEEP]`.
  - **ثغرة `StateBus` (`P2`):** يُحمَّل `core/state-bus.js` في `index.html` (موضع `1006520`) **قبل** `app.js` (`1007153`) ولا يعيد استدعاء `wrapSaveDB()` عند `DOMContentLoaded` (`state-bus.js:75-89`)، بالإضافة إلى استدعاء `saveDB()` بدون وسيط `'lessonLogs'` (`cahier-today-view.js:90`) `[DEEP][CAHIER]`.
- **غياب `db.timetable`:** تظهر رسالة عربية واضحة داخل بطاقة متقطعة الإطار (`cahier-today-view.js:112-117`) ترشد الأستاذ إلى «الجدول الزمني» أو «حصة جديدة» `[CAHIER]`.
- **تثبيت الدرس/المسلك (`P2`):** `renderDidacticsCard()` (`:124-125`), `openLessonPrepPreview()` (`:153`), و`exportZipPackage()` (`:197`) تثبّت `'L1'` (و`'2BSE'` داخل `exportZipPackage`) بدلاً من قراءة الدرس المختار ومسلك القسم النشط `[CAHIER]`.
- **خلو `2BAC_EXP` من `$` الخام:** `public/cahier-detailed-content.js` يحوي `359` موضع `$...$` كمصدر خام للتصدير، بينما ظهر **`0` رموز `$` خام** حياً عبر `14` قائمة `<select>` و`60` عنصر `<label>` وخانات اختيار؛ فقط نقصت رموز `\varepsilon`, `\ell`, `\prime` في `formatInlineLatexToUnicode()` (`cahier-ui-enhancements.js:18-48`) فظهرت الكلمة `varepsilon` نصاً في الديداكتيك (`public/cahier-didactics.js:78`) `[DEEP][CAHIER]`.

---

## 5. تصدير `XeLaTeX` وحزم `ZIP` والطباعة `A4`

| الدالة / الميزة | الموضع | النتيجة الفعلية | المصدر |
|---|---|---|---|
| `buildCahierLatexDocument()` | `public/cahier-latex-export.js:235-244,422` | يتضمن `polyglossia` + `\setmainlanguage[numerals=maghrib]{arabic}` + الخطوط العربية وعزل اللاتيني؛ **تصريف `XeLaTeX` ناجح (`17.19s` معزول / `20.4s` كلي)** | `[DEEP][CAHIER]` |
| `buildSingleSessionLatex()` | `public/cahier-latex-export.js:534-565` | **`P1`:** عند `lang: 'ar'` يفتقد `polyglossia` وإعدادات RTL/Arabic font (`SINGLE_AR_HAS_POLYGLOSSIA: false`) | `[CAHIER]` |
| `buildCahierLatexZipPackage()` + `ZipBuilder` | `public/cahier-latex-export.js:570`, `public/core/zip-builder.js` | أرشيف **`PKZIP` سليم (`CRC32`، بصمة `50 4b 03 04`، `4,697` بايت)** يضم `main.tex` و`README.txt` و`annexes/fiche_pedagogique.tex` | `[CAHIER]` |
| نافذة المعاينة المدمجة `A4` | `public/cahier-ui-enhancements.js:51-92` | تعمل داخل التطبيق دون حظر نوافذ (`0` أخطاء `Console`، `0` رموز `$` خام، تنزيل `.tex`/`.zip` مباشر)، لكن **`<iframe>` (`:72-75`) يفتقر لسمة `sandbox`** (`P1`) | `[DEEP][CAHIER]` |

---

## 6. الفحص البصري الحي (`http://localhost:4177` بعد الدخول بـ `PIN: 1234`)

- **أخطاء `Console`:** **`0`** | **الطلبات الفاشلة (`4xx/5xx`):** **`0 / 38`** (`200 OK`) `[DEEP][CAHIER]`.
- **سطح المكتب (`1280×800`):**
  - `#workspaceGroupBar` (5 فضاءات، `36px`) وشريط الـ `16` تبويباً (`36px`) بسطر واحد دون قص `[DEEP]`.
  - دفتر النصوص: `#cahierEnhancedToolsHost` بالأزرار الـ 7 كلها؛ فتحت «حصص اليوم»، «البطاقة الديداكتيكية»، «جذاذة الدرس (`A4`)»، و«التقرير الأسبوعي (`A4`)» بلا تجاوز أفقي وبلا `$` خام `[DEEP][CAHIER]`.
  - **اقتصاص التسميات (`ellipsis`):** «الغياب» (`6/9` أزرار سفلية مقصوصة)، «النقط» (`4/6` في شريط الأدوات و`3/7` في الصف المشترك) `[DEEP]`.
- **الهاتف (`390×844`):**
  - `html`/`body` = **`382px <= 390px`** (`0` شريط تمرير أفقي عام) `[DEEP][CAHIER]`.
  - أهداف اللمس: `#workspaceGroupBar` = `40px` ✅، `#mobileWorkspaceBottomNav` = `62.22px` ✅، داخل بطاقة «حصص اليوم» = `40px` ✅، **أزرار `header` العلوي (`8` أزرار) = `23px` ❌** `[DEEP][CAHIER]`.
  - **`#headerMathSymbolsAndSvgBtn`:** `left = -17.40px`, `right = 119.47px`, `width = 136.86px`, `height = 23px` (خروج `17.4px` يساراً) `[DEEP][CAHIER]`.
  - **تداخل زر البحث الصوتي العائم:** الزر (`x=326..370, y=728..772`) يتداخل مع حقل البحث (`x=39.33..342.67, y=705.22..743.22`) `[DEEP]`.

---

## 7. أصغر 3 خطوات إصلاح ذات أعلى أثر + البنود اليدوية المتبقية

### أصغر 3 خطوات إصلاح (دون كسر الاختبارات)
1. **مزامنة انتقائية لـ `34a0ffb` مع حذف `bun.lock`:** دمج إصلاحات `server.ts:8` (`vite` الديناميكي)، `state-bus.js` (`DOMContentLoaded`)، `workspace-nav.js` (`openTeacherSettings` + الحفاظ على الشريط السفلي الداكن)، `iframe sandbox`، و`/logo.png`، مع إبقاء `package-lock.json` وحده `[DEEP][CAHIER]`.
2. **إكمال تصدير وديداكتيك دفتر النصوص:** إضافة `polyglossia`/RTL والخط العربي إلى `buildSingleSessionLatex()` (`!isBiof`)، وقراءة الدرس والمسلك النشط بدل تثبيت `'L1'`/`'2BSE'`، وإضافة `\varepsilon`/`\ell`/`\prime` في `formatInlineLatexToUnicode()` وتمرير `'lessonLogs'` لـ `saveDB()` `[CAHIER]`.
3. **صقل الواجهة (`390×844` و`1280×800`):** رفع ارتفاع أزرار `header` العلوي، وضبط `#headerMathSymbolsAndSvgBtn` لعدم تجاوز `x=0`، وإبعاد زر البحث الصوتي عن حقول الإدخال (`bottom: 76px; left: 12px`)، وإضافة `flex-wrap: wrap` لأزرار «الغياب» و«النقط» `[DEEP]`.

### البنود اليدوية المتبقية خارج الكود
- اختبار حزمة `APK` الناتجة عن `Capacitor` على **هاتف أندرويد حقيقي**.
- اختبار سكربتات `.bat` على بيئة **Windows** فعلية.
- **تاريخ Git:** لا توجد صور شخصية في التاريخ المحلي (`0` تطابقات) `[DEEP]`؛ يُنصح فقط بتأكيد خلو المستودع البعيد على GitHub بعد دمج `34a0ffb` وحذف `bun.lock`.
