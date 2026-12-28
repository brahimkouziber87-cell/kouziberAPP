# تقرير التدقيق العميق (Read-Only) — `kouziberAPP`

- **تاريخ الفحص:** `2026-12-28`
- **الالتزام المحلي المفحوص (`HEAD`):** `8903c15` (`refactor(server): extract AI helpers and production static routes into server/ modules`)
- **الالتزام البعيد على GitHub (`origin/main`):** `34a0ffb` (`refactor: update dependencies and optimize build configurations`) — متقدم بالتزام واحد (`0 / 1`) لم يُسحب محلياً بعد
- **نطاق التنفيذ:** قراءة وتحقق فقط (لم يُعدَّل أو يُحذف أي ملف برمجي أو إعدادات).

---

## 1. خط الأساس، البناء، والنظافة (Build, Locks & Hygiene)

| الفحص | الأمر / المصدر | النتيجة الفعلية |
|---|---|---|
| `git status -s` | المستودع المحلي | `?? .claude/` فقط (محلي متعمَّد، غير متتبَّع في Git) |
| المزامنة مع GitHub | `git rev-list --left-right --count HEAD...origin/main` | `0` محلي متقدم / **`1` بعيد غير مسحوب (`34a0ffb`)** |
| فحص TypeScript | `npm run lint` (`tsc --noEmit`) | **ناجح** (`0` أخطاء) |
| سلامة بيانات دفتر النصوص | `node scripts/verify-cahier-data.mjs` | **ناجح:** `87` درساً ديداكتيكياً، `15` مسلك مراجع، `ZIP 341B`، `TabLock`، `LessonPrep` |
| حزمة الاختبارات الكاملة | `npm test` (شاملاً `XeLaTeX` و`puppeteer`) | **ناجح:** `137 / 137` (`0` فشل، `0` متخطى، المدة `223.97s`) |
| تصريف `XeLaTeX` الفعلي | `tests/cahier-latex-export.test.mjs` | **ناجح** (`20.4s`) |
| اختبار E2E للهاتف (`390×844`) | `tests/mobile-layout.test.mjs` | **ناجح** (`36.98s`) |
| بناء الإنتاج | `npm run build` (من جذر المشروع) | **ناجح:** `vite build` (`49.43s`)، `dist/server.cjs` (`502.5 KB`)، لا يوجد `dist/server.cjs.map` |
| تصغير ملفات `public/` | `scripts/minify-dist-public.mjs` | **ناجح:** `75` ملفاً مصغراً (`0` متخطى)، `13.06 MB → 8.85 MB` (توفير `4.21 MB / -32.3%`) |
| حجم `dist/` الإجمالي | فحص نظام الملفات | **`16 MB`** (`116` ملفاً) |
| كاش Service Worker (`CORE_ASSETS`) | `public/sw.js` (`prof-digital-v5.2.5`) | `21` مورداً اساسياً بحجم **`1,772.6 KB` (`1.73 MB` < `2 MB`)** + `66` مورداً في `RUNTIME_ASSETS` |

> **ملاحظة تقنية حول البناء على Windows:** استدعاء `npm --prefix "c:\..."` (حرف محرك أقراص صغير) يفشل في `vite:html-inline-proxy` بينما `Set-Location "C:\..."; npm run build` ينجح كلياً.

### ملفات القفل والاعتماديات
- **محلياً (`8903c15`):** يوجد `package-lock.json` فقط (`bun.lock`، `bun.lockb`، `yarn.lock`، `pnpm-lock.yaml` كلها غير موجودة).
- **تحذير في الالتزام البعيد `34a0ffb`:** أعاد إضافة **`bun.lock` (`+1,004` سطر)** بجانب `package-lock.json` — يجب حذفه بعد السحب لتجنب تعارض ملفات القفل.
- **توزيع الحزم (`package.json`):** `15` في `dependencies` و`18` في `devDependencies`، مع `overrides: { tar: "^8.1.3", qs: "^6.17.2" }` (والالتزام `34a0ffb` يضيف `body-parser`, `proxy-addr`, `dompurify`, `ws` ويزيل `dotenv`, `autoprefixer`, `opentype.js`).

### أحجام الملفات الكبرى (المصدر مقابل `dist/`)

| الملف | المصدر | `dist/` (بعد التصغير) |
|---|---|---|
| `public/app.js` | `3,994.6 KB` | `2,505.8 KB` |
| `index.html` | `1,067.6 KB` | `1,067.6 KB` |
| `public/modals-templates.js` | `1,025.1 KB` | `995.3 KB` |
| `public/style.css` | `494.7 KB` | `313.6 KB` |
| `server.ts` | `308.6 KB` (`5,368` سطراً) | `dist/server.cjs` (`502.5 KB`) |
| `public/logo.svg` | `1.8 KB` | `1.8 KB` |
| `public/logo.png` | `239.9 KB` | `239.9 KB` |

---

## 2. تدقيق التكامل والربط الفعلي (Wiring & State Integrity)

### ربط الوحدات المضافة حديثاً
جميع الوحدات الـ 13 المفحوصة (`cahier-ui-enhancements.js`, `cahier-today-view.js`, `cahier-lesson-prep.js`, `workspace-nav.js`, `core/state-bus.js`, `core/safe-html.js`, `core/tab-lock.js`, `core/zip-builder.js`, `core/weekly-report-engine.js`, `core/annual-migration.js`, `core/remediation-impact.js`, `cahier-didactics.js`, `cahier-latex-export.js`) مسجّلة فعلياً في **كل من `index.html` و`public/sw.js`**.

### ثلاث ثغرات ربط/تشغيل حقيقية في `HEAD` المحلي (`8903c15`) *(مُصلَحة في `34a0ffb`)*:
1. **`server.ts:8`:** استيراد ثابت علوي `import { createServer as createViteServer } from "vite";` رغم أن `vite` ضمن `devDependencies` (يجب تحويله إلى `await import("vite")` داخل فرع التطوير).
2. **`public/core/state-bus.js:75-89`:** يستدعي `wrapSaveDB()` فور تحميل الملف فقط ولا يعيد الربط عند `DOMContentLoaded` — إذا عُرِّفت `window.saveDB` بعده لا تُغلَّف.
3. **`public/workspace-nav.js:13,27-40`:** زر فضاء `admin` يحاول الانتقال إلى `defaultTab: 'settings'` غير الموجود كـ tab بدلاً من استدعاء `openTeacherSettings()`، كما يطبّق ألوان الخلفية الفاتحة المضمّنة على أزرار الشريط السفلي الداكن للهاتف (`#mobileWorkspaceBottomNav`).
4. **`public/cahier-ui-enhancements.js:74-77`:** عنصر `<iframe>` في نافذة المعاينة المدمجة (`cahierEnhancedPreviewModal`) يفتقر لسمة `sandbox="allow-modals allow-same-origin"`.
5. **`index.html:317,451,3204`:** الشعار الأساسي ما زال `/logo.svg` (`1.8 KB`) بدلاً من الشعار الرسمي الدائري `/logo.png` (`239.9 KB`).

### تكامل الحالة (`window.db` / `pedagogicalStore` / `indexedDbEngine`)
- `src/services/pedagogicalStore.ts`: يدعم `Array.isArray` ويقرأ من `db.grades` رسمياً.
- `src/services/indexedDbEngine.ts`: يستخدم `structuredClone`، سياسة تدوير `24` لقطة، وتسمية هاش صادقة (`FNV1A-` مع دعم `SHA-256`).
- `public/cahier-today-view.js`: يحفظ فعلياً عبر `saveDB()`.

### معرّفات DOM ومعالجات الأحداث
- `index.html`: **`1,308` معرّف فريد، `0` تكرار**.
- `onclick="..."` في `index.html`: **`264` دالة فريدة، `0` مفقودة**.

---

## 3. التدقيق الأمني والخصوصية (Security & Privacy)

| البند | الملف / السطر | الحالة والدليل |
|---|---|---|
| `KaTeX trust` | `public/latex-math-engine.js:57` | **`trust: false`** (آمن) |
| توحيد `escapeHtml` | `public/core/safe-html.js:5` | `30` تعريفاً في `public/`، أغلبها دوال تفويض آمنة لـ `window.SafeHtml.escapeHtml` (مثل `public/absence-heatmap.js:41`) لكن ما زالت هناك boilerplate مكررة قابلة للتقليص لاحقاً |
| أمان Electron IPC | `electron/main.cjs:264-315` | `nodeIntegration: false`، `contextIsolation: true`، `isTrustedIpcSender` يتحقق من `event.senderFrame === mainWindow.webContents.mainFrame`، سقف `50 MB` (`MAX_BACKUP_FILE_BYTES`)، لا توجد امتدادات wildcard `*` |
| تعقيم CSV مسار | `public/core/massar-io.js:179,238-240,297` | `sanitizeCsvCell` مطبّقة على جميع الحقول النصية المصدّرة |
| وحدات الخادم | `server.ts:10-12` + `server/` | `server/utils/security.ts`, `server/utils/ai.ts`, `server/routes/static.ts` مستخرجة؛ `SECURITY_HEADERS` باقٍ في `server.ts:20` |
| الأسرار وملفات الاختبار | `git ls-files` | **`.env.example` فقط** (`0` ملفات `.env` أو `.claude/` أو `test-account` متتبعة) |
| تاريخ Git والصور الشخصية | `git log --all --oneline -- public/assets/aistudio/image_*.png` | **`0` تطابقات** في كامل التاريخ المحلي |

---

## 4. التدقيق البيداغوجي والرياضي (Morocco / BIOF / 142-08)

- **مطابقة المذكرة `142-08`:** تم التحقق من `public/core/massar-io.js` — **لا يوجد أي عمود `'الأنشطة المندمجة'` أو حقل `act`** في التصدير.
- **تحويل صيغ LaTeX الخام وعزل `dir="ltr"`:**
  - `public/structured-cahier-selector.js:6668` يحتوي `latexToOptionText()` ويعزل النصوص الفرنسية/الرياضية بـ `dir="${isFr ? 'ltr' : 'rtl'}"`.
  - `public/cahier-detailed-content.js` يحتوي `359` موضع `$...$` كمصدر بيانات خام (مطلوب للتصدير)، وتم التحقق حياً في المتصفح من ظهور **`0` رموز `$` خام** داخل `<select>` و`<label>` وبطاقات اليوم والديداكتيك وجذاذة الدرس والتقرير الأسبوعي.
  - *ملاحظة صقل صغيرة:* ظهرت الكلمة اللاتينية الخام `varepsilon` بدلاً من الرمز `ε` داخل قسم «التوجيهات التربوية» في البطاقة الديداكتيكية.

---

## 5. الفحص البصري الحي والطباعة (Live Browser & A4 Print — `http://localhost:4177`)

تم التشغيل عبر `dist/server.cjs` وتسجيل الدخول المحلي (`PIN: 1234`) حتى الدخول الفعلي للوحة العمل:
- **أخطاء `Console`:** **`0`**
- **الطلبات الشبكية الفاشلة (`4xx/5xx`):** **`0 / 38`** (جميع الطلبات `200 OK`)

### سطح المكتب (`1280×800`)
- `#workspaceGroupBar` (5 فضاءات، ارتفاع `36px`) وشريط الـ `16` تبويباً (ارتفاع `36px`) ظهرا بسطر واحد دون قص.
- **تبويب دفتر النصوص:** `#cahierEnhancedToolsHost` يعرض الأزرار الـ 7 كلها؛ فتحت «حصص اليوم»، «البطاقة الديداكتيكية»، «جذاذة الدرس (`A4`)»، و«التقرير الأسبوعي (`A4`)» داخل التطبيق بنجاح وبـ **`0` رموز `$` خام** و**`0` تجاوز أفقي**.
- **اقتصاص التسميات (`ellipsis`):**
  - تبويب **«الغياب»:** `6` من `9` أزرار في شريط الإجراءات السفلي مقصوصة بنقاط حذف.
  - تبويب **«النقط»:** `4` من `6` أزرار في شريط الأدوات و`3` من `7` في الصف المشترك مقصوصة بنقاط حذف.

### الهاتف (`390×844`)
- **التجاوز الأفقي للمستند:** `html`/`body` بعرض `382px <= 390px` (لا يوجد شريط تمرير أفقي عام).
- **أهداف اللمس:**
  - `#workspaceGroupBar` (`5` أزرار): `40px` ارتفاعاً ✅
  - `#mobileWorkspaceBottomNav` (`5` أزرار): `62.22px` ارتفاعاً ✅
  - **أزرار الشريط العلوي (`header`، `8` أزرار):** جميعها بارتفاع **`23px`** فقط ❌
- **خروج `#headerMathSymbolsAndSvgBtn`:** `left = -17.40px`, `right = 119.47px`, `width = 136.86px`, `height = 23px` (**مقصوص خارج الحافة اليسرى بمقدار `17.4px`**).
- **تداخل زر البحث الصوتي العائم:** الزر (`x=326..370, y=728..772`) **يتداخل** مع حقل البحث السريع (`x=39.33..342.67, y=705.22..743.22`) ضمن المنطقة `x=326..342.67, y=728..743.22`.

---

## 6. مصفوفة القرارات وخطة المعالجة (Actionable Verdict)

| الأولوية | المشكلة | الموضع |
|---|---|---|
| **`P1`** | `server.ts` يستورد `vite` ثابتاً في أعلى الملف رغم كونه `devDependency` | `server.ts:8` (مُصلَح في `34a0ffb`) |
| **`P1`** | الالتزام البعيد `34a0ffb` أعاد إضافة `bun.lock` المتعارض مع `package-lock.json` | `origin/main:bun.lock` |
| **`P1`** | غياب `sandbox` على `<iframe>` المعاينة المدمجة | `public/cahier-ui-enhancements.js:74-77` (مُصلَح في `34a0ffb`) |
| **`P2`** | `StateBus` لا يلتقط `window.saveDB` المعرّفة بعده + `WorkspaceNav` يوجّه `admin` لتبويب غير موجود ويكسر ستايل الشريط السفلي الداكن | `public/core/state-bus.js:75-89`, `public/workspace-nav.js:13,27-40` (مُصلَحة في `34a0ffb`) |
| **`P2`** | خروج `#headerMathSymbolsAndSvgBtn` يساراً (`-17.40px`)، ارتفاع أزرار الشريط العلوي (`23px`)، وتداخل زر البحث الصوتي مع حقل البحث على `390×844` | `index.html` / `public/style.css` / `public/voice-search.js` |
| **`P2`** | اقتصاص تسميات الأزرار في تبويبي «الغياب» (`6/9`) و«النقط» (`4/6` و`3/7`) على `1280×800` | `index.html` / `public/style.css` |
| **`P3`** | استخدام `/logo.svg` بدلاً من `/logo.png` الرسمي (`34a0ffb` يصلحه)، ظهور `varepsilon` نصاً في الديداكتيك، وبقاء `27+` دوال تفويض `escapeHtml` مكررة | `index.html`, `public/cahier-didactics.js`, `public/*.js` |

### أصغر 3 خطوات إصلاح بأعلى أثر (دون كسر الاختبارات)
1. **دمج انتقائي لـ `34a0ffb` مع حذف `bun.lock`:** اسحب إصلاحات `server.ts` (`vite` الديناميكي)، `state-bus.js`، `workspace-nav.js`، `iframe sandbox`، و`/logo.png` مع الإبقاء على `package-lock.json` كملف قفل وحيد.
2. **صقل واجهة الهاتف (`390×844`):** ارفع ارتفاع أزرار الشريط العلوي إلى `>= 36-40px`، واضبط تمرير/موضع `#headerMathSymbolsAndSvgBtn` حتى لا يتجاوز `x=0`، وحرّك زر البحث الصوتي العائم أسفل/فوق حقول الإدخال (`bottom: 76px; left: 12px`).
3. **منع اقتصاص أزرار «الغياب» و«النقط»:** استبدل `white-space: nowrap; text-overflow: ellipsis` داخل الصفوف الضيقة بتجميع مرن (`flex-wrap: wrap; width: auto`) على `1280×800`.

### حكم الجاهزية للنشر (`Commit / Push`)
- **جاهز تقنياً للعمل المحلي:** نعم (`lint` ✅، `137/137` اختبار ✅، `build` ✅، `0` أخطاء `Console`، `0` طلبات فاشلة).
- **جاهز للـ `push` مباشرة من المحلي الحالي؟ لا قبل مزامنة `34a0ffb`:** الفرع البعيد `origin/main` متقدم بالتزام واحد (`34a0ffb`)؛ يجب سحبه ودمجه وحذف `bun.lock` ثم إعادة التحقق قبل أي `push` جديد.
