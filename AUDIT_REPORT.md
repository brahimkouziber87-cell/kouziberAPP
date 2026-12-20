# تقرير الفحص والمراجعة المعمارية والأمنية والبيداغوجية الشاملة — `kouziberAPP`

- **تاريخ الفحص:** 2026-12-20
- **الالتزام المفحوص (HEAD):** `83b3696` (`main...origin/main`)
- **وضع العمل:** قراءة فقط (**Read-Only Audit**) — لم يُعدَّل أو يُحذَف أي ملف برمجي.
- **نطاق الفحص:** خط الأساس والبناء، المعمارية والازدواجية وتعارض الحالة، الأمن واستمرارية البيانات وعامل الخدمة، المنطق البيداغوجي والرياضي (المذكرة `142-08` ومنظومة مسار و`BIOF`)، والفحص البصري الحي (`1280×800` + `390×844` + معاينة الطباعة `A4`).

---

## 1. الملخص التنفيذي وحالة خط الأساس

المنظومة **مستقرة وظيفياً** وتجتاز كامل حزمة الاختبارات الحالية وبناء الإنتاج دون أخطاء `Console`، غير أنها تعاني من **مخاطر خصوصية وأمن قابلة للمعالجة الفورية (P0/P1)**، و**تضخم معماري كبير في التحميل الأولي والكاش (`15.07 MB` precache)**، و**انحرافين حقيقيين في الحالة والمنطق التربوي** بين وحدات `public/` و`src/`.

### نتائج الاختبارات والبناء (`Baseline`)

| البند | النتيجة | التفاصيل الدقيقة |
| --- | --- | --- |
| فحص الأنواع (`npm run lint` / `tsc --noEmit`) | **ناجح** | `0` أخطاء |
| جميع ملفات الاختبار (`tests/*.test.mjs` — `11` ملفاً) | **126 / 126 ناجح** | `0` إخفاقات، `0` متخطى، المدة `72.6s` (تتضمن تصريف `XeLaTeX` فعلياً عبر TeX Live 2026 بعد إتاحة الوصول إلى `C:\texlive\2026\texmf.cnf`) |
| بناء الإنتاج (`npm run build`) | **ناجح** | Vite `6.4.6` (`2554` وحدة، `30.65s`) + esbuild (`dist/server.cjs`) |
| حجم مجلد `dist/` الإجمالي | **21.02 MB** | `97` ملفاً |
| حجم التخزين المسبق في `public/sw.js` | **15.07 MB** | `76` مورداً ثابتاً |
| الفحص التركيبي لملفات `JS` | **79 / 79 سليم** | `0` أخطاء تركيبية |
| معرّفات DOM / معالجات الأحداث | **سليم** | `2,343` معرّفاً فريداً (`0` تكرار)، `917` معالجاً (`0` مفقود) |
| الفحص الحي (`http://127.0.0.1:3099`) | **سليم برمجياً** | `0` أخطاء `Console`، `0` طلبات شبكية فاشلة (`43/43` بحالة `200 OK`) |
| التسمية الرسمية للوزارة | **مطابق 100%** | `96` موضعاً عبر `39` ملفاً، و`0` ورود لأي تسمية قديمة |

### أكبر الملفات في `dist/` (لقياس عبء الهاتف وتطبيق Capacitor)
- `dist/app.js` — **3,994.6 KB** (`62,715` سطراً)
- `dist/assets/aistudio/n14208_evalped_08_a6af9323.pdf` — **1,098.2 KB**
- `dist/index.html` — **1,067.0 KB** (`9,578` سطراً)
- `dist/modals-templates.js` — **1,025.1 KB** (`63` سطراً مضغوطاً بنصوص HTML عملاقة)
- `dist/assets/aistudio/_____________________________________________________3a655c1c.pdf` — **963.4 KB**
- `dist/structured-cahier-selector.js` — **658.2 KB** (`10,032` سطراً)
- `dist/resources.js` — **657.5 KB** (`10,565` سطراً)
- `dist/server.cjs.map` — **646.9 KB**
- `dist/annual-calendar.js` — **617.5 KB** (`9,993` سطراً)
- `dist/assets/vendor-pdf-export-DxNXa7w4.js` — **581.0 KB**
- `dist/distance-teaching.js` — **528.6 KB** (`10,170` سطراً)
- `dist/tutoring-advanced.js` — **525.8 KB** (`8,188` سطراً)
- `dist/assets/vendor-recharts-B1JdlJ7w.js` — **504.8 KB**
- `dist/server.cjs` — **501.8 KB**
- `dist/style.css` — **491.9 KB** (`16,470` سطراً)
- `dist/assets/Analysis-tR3AbFqS.js` — **456.6 KB** (`5,425` سطراً في المصدر)
- `dist/secondary-math-curriculum.js` — **417.5 KB** (`4,489` سطراً)
- `dist/logo.svg` — **320.1 KB** (صورة نقطية مرمّزة بـ `base64` داخل وسم `<svg><image/>`)

---

## 2. جدول المشاكل المكتشفة مصنفة حسب الخطورة

| الرمز | الخطورة | المحور | الوصف الدقيق | الملف ورقم السطر |
| --- | --- | --- | --- | --- |
| **F-01** | **P0 حرج** | خصوصية وأمن | إعادة إضافة **3 لقطات شاشة شخصية** في الالتزام `1413fba` بعد حذفها في `e7a50f7` و`27ca546` (تحوي بريداً شخصياً واسماً كاملاً ورمز مسار لتلميذ)، ولا يُستدعى أي منها في الشفرة (`0` مراجع)، وهي **مخدومة علناً بحالة `HTTP 200 OK`** من `public/`. | `public/assets/aistudio/image_05c1b6fc.png`, `image_0d52c256.png`, `image_285465a4.png` |
| **F-02** | **P0 حرج** | أمن (`XSS` عبر KaTeX) | تفعيل `trust: true` داخل `window.katex.renderToString(...)`، مما يسمح بـ `\href{javascript:...}` و`\htmlStyle` و`\htmlClass` إذا مُرّرت صيغة LaTeX غير موثوقة من ملف مستورد أو مشارَك. | `public/latex-math-engine.js:57` |
| **F-03** | **P0 حرج** | تعارض حالة (`State Desync`) | `pedagogicalStore.ts` يفترض أن `db.classes[cls]` كائن `{ students: [...] }` وأن النقط في `st.grades?.s1`، بينما `public/app.js` يطبّع `db.classes[cls]` إلى **مصفوفة** ويخزّن النقط في `db.grades[cls][studentId][s1|s2]`. النتيجة: `totalStudents` قد يُحسب `0` ومتوسطات الفهرس المسبق تفقد النقط الحقيقية. | `src/services/pedagogicalStore.ts:112-115` و`:307-308` |
| **F-04** | **P1 عالٍ** | مطابقة المذكرة `142-08` (مسار) | دالة `buildMassarCsvExport()` لا تزال تُدرج عمود `'الأنشطة المندمجة'` وتصدّر `grades.act`، كما أن `validateMassarImportRow()` يتضمن `'act'`، خلافاً للمذكرة `142-08` التي تقرّ **100% فروض محروسة** لمادة الرياضيات بالثانوي التأهيلي. ولا يُعقَّم `st.name` من حقن صيغ Excel (`=`, `+`, `-`, `@`). | `public/core/massar-io.js:159, 201, 220, 229, 235` |
| **F-05** | **P1 عالٍ** | أمن/تحديث الأصول (`SW Cache`) | عدم رفع رقم إصدار `lazy-cdn-loader.js?v=3.9.1` بعد تعديله في الالتزام `83b3696` (إضافة `stopPropagation` في `registerLazyProxy`)، مما يُبقي النسخة القديمة في كاش المتصفح حتى انتهاء الجلسة/ترقية الإصدار. | `index.html:92` و`public/sw.js:29` |
| **F-06** | **P1 عالٍ** | أمن وصلاحيات (`Electron IPC`) | معالج `save-backup-file` و`load-backup-file` لا يتحقق من أصل الإطار المرسل (`_event.senderFrame`) ولا يفرض حداً أقصى لحجم الملف المحفوظ/المقروء، كما يقبل `extensions: ['*']`. | `electron/main.cjs:264-309` |
| **F-07** | **P1 عالٍ** | أمان/توثيق البيانات (`IndexedDB`) | تخزين لقطات ساعية كاملة متكررة (`snap_YYYY-MM-DDTHH`) دون حد أقصى أو تدوير تلقائي (نمو غير مقيد في مساحة المتصفح)، مع استدعاء `JSON.parse(JSON.stringify(dbObject))` عند كل حفظ. إضافةً إلى تسمية تجزئة FNV-1a غير التشفيرية ذات 32-بت باسم مضلّل (`'SHA-' + ...`) كـ `integrityHash`. | `src/services/indexedDbEngine.ts:49-56, 100, 139-148` |
| **F-08** | **P1 عالٍ** | أصول معطوبة التسمية | ملف PDF رسمي (التوجيهات التربوية 2007، `963.4 KB`) محفوظ باسم عربي معطوب من `53` شرطة سفلية ويُستدعى في `9` مواضع عبر `6` ملفات. (يعود حالياً بـ `200 OK` لكنه عرضة للكسر على بعض أنظمة الملفات والخوادم). | `public/assets/aistudio/_____________________________________________________3a655c1c.pdf`؛ المراجع: `index.html:781`, `public/ministerial-decrees-library.js:50,777,1054`, `public/resources.js:2454`, `public/secondary-math-curriculum.js:2400,2656`, `src/Analysis.tsx:5190`, `src/DashboardView.tsx:2501` |
| **F-09** | **P2 متوسط** | إعدادات البناء والاعتماديات | وجود حزم تطوير/اختبار ثقيلة داخل `dependencies` بدل `devDependencies` (`puppeteer`, `jsdom`, `acorn`, `@types/ws`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `@capacitor/cli`)، ووجود مكتبتي أيقونات معاً (`lucide` + `lucide-react`)، وملفي قفل متعارضين (`package-lock.json` `249 KB` + `bun.lock` `84 KB`). | `package.json:23-48` |
| **F-10** | **P2 متوسط** | تباعد إعدادات `Capacitor` | ملف `capacitor.config.json` يحتوي كتلة `plugins.SplashScreen` (`launchShowDuration: 1500`...) غير موجودة في `capacitor.config.ts`، مما يسبب اختلاف السلوك حسب الأداة التي تقرأ الإعدادات. | `capacitor.config.ts:1-20` مقابل `capacitor.config.json:16-23` |
| **F-11** | **P2 متوسط** | أداء التثبيت والهاتف (`SW`) | `public/sw.js` يخمّن مسبقاً **15.07 MB** (`76` مورداً) عند كل ترقية إصدار، ويبتلع أخطاء `cache.addAll()` بصمت (`console.warn` فقط)، كما يعامل كل طلب `GET` بنمط `fetch(..., { cache: 'no-cache' })`. هذا يبطئ تثبيت التطبيق على هواتف أندرويد الضعيفة ويعرض العمل دون إنترنت لتخزين جزئي غير مكتمل. | `public/sw.js:3-90, 181-201` |
| **F-12** | **P2 متوسط** | أصول ثقيلة مكررة / مهجورة | وجود `3` خطوط `.ttf` غير مستخدمة إطلاقاً في الجذر (`Caveat.ttf` `403 KB`, `Cinzel.ttf` `125 KB`, `GreatVibes-Regular.ttf` `457 KB` = **986 KB**)، إضافةً إلى أن `public/logo.svg` (`320 KB`) هو صورة نقطية `base64` مكررة مع `logo.png` (`240 KB`) و`pwa-512x512.png` (`240 KB`). | الجذر (`*.ttf`) و`public/logo.svg` |
| **F-13** | **P2 متوسط** | ازدواجية برمجية (`Duplication`) | إعادة تعريف دالة `escapeHtml` في **`27` ملفاً مختلفاً** داخل `public/`، وتكرار المسؤوليات بين `public/` و`src/` (الغياب، الدعم، PDF، المجالس) كما هو مفصّل في القسم 3 أدناه. | `public/*.js` (انظر القسم 3) |
| **F-14** | **P2 متوسط** | منطق دفتر النصوص | `matchCurriculumLessonsWithLogs()` يعتمد مطابقة جزئية بسيطة (`includes`) دون تطبيع العناوين/السوابق، ويفترض `plannedHours = 4` و`duration = 1` عند الغياب، مما قد يُظهر تبايناً مع `structured-cahier-selector.js`. | `public/core/lesson-log-engine.js:91, 101-109` |
| **F-15** | **P2 متوسط** | توثيق أمني قديم | `SECURITY.md` لا يعكس التحديثات الأمنية الأخيرة: يذكر عدم وجود مصادقة على Express (بينما `/api/cloud-sync/*` موثّق بجلسة Google/Firebase)، ولا يذكر قاعدة Firestore المسمّاة (`ai-studio-promptcraftai-ce4b7ff0-1206-4c55-a725-d63b8f12aa2e`) في أمر `firebase deploy`. | `SECURITY.md:61, 88-90` |
| **F-16** | **P2 متوسط** | تجربة الهاتف (`390×844`) وRTL | رُصد أثناء الفحص الحي: (1) عنصر `∑ الرموز والترويسة SVG` يخرج عن الحافة اليسرى (`x=-8px`)، (2) `52` من `57` زراً مرئياً في الرئيسية أصغر من معيار اللمس (`<40px`) وأزرار الشريط العلوي بارتفاع `23px`، (3) شريط التبويبات الـ `16` لا يلتف ويفقد التبويبات الأخيرة دون مؤشر تمرير، (4) زر البحث الصوتي العائم يحجب حقول الإدخال أثناء التمرير. | `public/style.css` و`public/voice-search.js` |
| **F-17** | **P3 تحسين** | واجهة سطح المكتب (`1280×800`) | في تبويبي «الغياب» و«النقط»، تنقطع التسميات (`ساعات الرياضيات/أس`، `معامل المادة (مس`) وتُقتطع نصوص أزرار شريط الـ `9` أزرار داخل صف واحد. وفي «دفتر النصوص»، تظهر صيغ LaTeX الخام (`$x_0$`, `$\lim...`) حرفياً داخل قوائم `<select>` القياسية. | `index.html` و`public/style.css` |
| **F-18** | **P3 تحسين** | معاينة الطباعة `A4` | في نافذة معاينة طباعة `A4` لتوصيف الفرض، تتمدد عناصر `<select>` الثلاثة في الشريط العلوي الداكن بعرض `100%` متراصة عمودياً (3 صفوف)، وتلتف نقاط التعبئة تحت عبارة «الأكاديمية الجهوية للتربية والتكوين:». | نافذة معاينة الطباعة / `public/style.css` |
| **F-19** | **P3 تحسين** | خريطة المصدر في الإنتاج | توليد وتضمين `dist/server.cjs.map` (`646.9 KB`) مع حزمة البناء دون ضرورة في الإنتاج. | `package.json:9` (`--sourcemap`) |

---

## 3. خريطة الترابط والازدواجية المعمارية (`public/` مقابل `src/`)

- **الطبقة المحورية (`public/`):** `window.db` يُشار إليه في **`55` ملفاً** و`saveDB` في **`35` ملفاً** و`getExamsCountForClass` في **`19` ملفاً**.
- **الطبقة الحديثة (`src/` — `20` ملف `.ts/.tsx`):** أكبرها `Analysis.tsx` (`5,425` L)، `DashboardView.tsx` (`5,135` L)، `ReportsEvolutionChart.tsx` (`3,771` L)، `PedagogicalCouncilOrientationView.tsx` (`2,212` L)، `AiRemediationView.tsx` (`1,986` L).

### مصفوفة تداخل المسؤوليات المرصودة
| المجال | ملفات `public/` القديمة | نظائرها في `src/` (React) | الخطر المعماري |
| --- | --- | --- | --- |
| **تحليلات الغياب** | `weekly-absence-summary.js` (`138 KB`), `weekday-absence-plan.js` (`104 KB`), `absence-heatmap.js` (`103 KB`), `collective-absence-evolution.js` (`70 KB`), `absence-periodic-analytics.js` (`39 KB`), `core/absence-manager.js` (`8 KB`) | `AttendanceAndBehaviorHub.tsx` (`63 KB`), `WeekdayAbsenceDistributionCard.tsx` (`45 KB`) | تشتت حساب ساعات الغياب والعطل عبر 8 ملفات واختلاف النتائج المحتمل |
| **الدعم والمعالجة** | `math-remediation-ai.js` (`116 KB`), `student-remediation-plan.js` (`65 KB`) | `AiRemediationView.tsx` (`119 KB`) | ازدواج منطق تفييء المتعثرين وتصنيف المسالك |
| **تصدير PDF والطباعة** | `admin-comprehensive-pdf.js` (`80 KB`), `chunked-pdf-engine.js` (`54 KB`), `core/print-preview-engine.js` (`19 KB`) | `ComprehensiveAnalysisPdfExport.tsx` (`69 KB`) | تباين قوالب الترويسة والهوامش وقواعد `@page` |
| **المجالس وخارطة الطريق والتطور** | `academic-evolution-card.js` (`121 KB`), `pedagogical-roadmap.js` (`93 KB`), `pedagogical-council-pv.js` (`56 KB`) | `PedagogicalCouncilOrientationView.tsx` (`139 KB`), `StrategicRoadmapSuite.tsx` (`76 KB`), `AcademicYearPerformanceTrends.tsx` (`56 KB`) | تضاعف منطق الحساب والتقارير بين JS التقليدي وReact |
| **مرافق الأمان والترميز** | `escapeHtml` معرّفة في **`27` ملفاً مستقلاً** | `src/` يستخدم ترميز React + `sanitizeAiReportHtml` في `AiRemediationView.tsx` | صيانة مبعثرة واحتمال تفاوت الحماية من `XSS` |

---

## 4. تقييم الجوانب الأمنية والبيداغوجية الإيجابية (ما يعمل بشكل ممتاز)
- **قواعد `firestore.rules` (229 سطراً):** نموذج أمني محكم (`default-deny`)، يتحقق من `email_verified == true`، ويقفل البيانات على المالك عبر `config/owner` (`emails` أو `email`) غير المكشوف في المستودع، ويربط معرّفات `gmail_*` ببريد المستدعي الموحّد.
- **عزل `Electron`:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true` في `electron/main.cjs:33-40` مع `contextBridge` مقيّد في `electron/preload.cjs`.
- **تصدير `XeLaTeX` (`public/cahier-latex-export.js`):** يحمي أوامر LaTeX الخطيرة (`FORBIDDEN_MATH`)، يحذف الإيموجي، يعزل المقاطع اللاتينية والأعداد العشرية بـ `\textfrench{}`، ويُصرَّف فعلياً بـ `XeLaTeX` بدون أخطاء أو حروف مفقودة.
- **مطابقة `app.js` / `grades-calculator.js` / `server.ts`:** `TRUST_PROXY` مفعّل فقط خلف وكيل حقيقي، `CORS *` محذوف عن مسارات `/api/*`، وحماية `stripDangerousKeys` والكتابة الذرية فعالة في `standalone-server.cjs` و`server.ts`.

---

## 5. خطة الإصلاح المرحلية (5 Sprints مستقلة)

### Sprint 1 — إصلاح الأخطاء الحرجة (P0) والأمن وتوحيد الإعدادات والأصول
- حذف لقطات الشاشة الشخصية الثلاث نهائياً من `public/assets/aistudio/` (`F-01`).
- تغيير `trust: true` إلى `trust: false` في `public/latex-math-engine.js:57` (`F-02`).
- إعادة تسمية `___3a655c1c.pdf` إلى اسم ASCII واضح (مثل `orientations_pedagogiques_math_2007.pdf`) وتحديث المراجع الـ `9` في الملفات الـ `6` (`F-08`).
- رفع `lazy-cdn-loader.js?v=3.9.2` في `index.html` و`public/sw.js` مع `CACHE_NAME = 'prof-digital-v5.1.5'` (`F-05`).
- تقييد معالجات IPC في `electron/main.cjs` بالتحقق من `senderFrame` وحجم الملف وإزالة `'*'` من مرشحات الحفظ (`F-06`).
- توحيد `capacitor.config.ts` مع `capacitor.config.json` (نقل `SplashScreen`) (`F-10`)، وحذف `*.ttf` المهجورة من الجذر (`F-12`)، وإزالة `bun.lock` أو `package-lock.json` لاعتماد مدير حزم واحد، وتحديث `SECURITY.md` (`F-15`).
- **معيار التحقق:** `npm test` (`126/126`+)، `tests/server-security.test.mjs`، وفحص `404` للصور الشخصية المحذوفة.

### Sprint 2 — تدقيق وإصلاح المحركات التربوية والرياضية
- إزالة عمود `'الأنشطة المندمجة'` وحقل `act` من `buildMassarCsvExport()` في `public/core/massar-io.js` (المذكرة `142-08`: 100% فروض محروسة) مع إضافة تعقيم صيغ Excel (`=`, `+`, `-`, `@`) (`F-04`).
- تحسين `matchCurriculumLessonsWithLogs()` في `public/core/lesson-log-engine.js` لاستعمال تطبيع عناوين موحد ومتوافق مع `structured-cahier-selector.js` وعدم افتراض `plannedHours = 4` أو `duration = 1` بصمت (`F-14`).
- استبدال النصوص الخام لـ LaTeX داخل عناصر `<select>` في «دفتر النصوص» بصيغ Unicode مقروءة للمستخدم (`F-17`).
- **معيار التحقق:** اختبارات وحدة مخصصة لتصدير مسار (2/3/4 فروض + منع حقن CSV) ومطابقة التوزيع السنوي (`BIOF` والعام).

### Sprint 3 — إزالة الازدواجية وتوحيد مصدر الحقيقة للحالة
- إصلاح `src/services/pedagogicalStore.ts` لدعم **بنية المصفوفة والكائن** في `db.classes[cls]` وقراءة النقط من المسار الرسمي `db.grades[cls][studentId][s1|s2]` (`F-03`).
- إضافة سياسة احتفاظ/تدوير تلقائي للقطات الساعية في `indexedDbEngine.ts` (مثلاً آخر `24` لقطة فقط)، واستخدام `crypto.subtle.digest('SHA-256', ...)` أو تسمية صادقة للتجزئة السريعة (`F-07`).
- إنشاء وحدة ترميز/أمان مشتركة واحدة (`public/core/safe-html.js`) لإلغاء `27` نسخة مكررة من `escapeHtml` (`F-13`).
- توحيد محركات حساب الغياب والدعم والمجالس تدريجياً لتستدعي طبقة `public/core/*` كمصدر حقيقة واحد.
- **معيار التحقق:** اختبار تكاملي يؤكد تطابق `totalStudents` والمعدلات بين `window.db` و`usePedagogicalStore()`.

### Sprint 4 — تفكيك الملفات الضخمة وتفعيل التحميل الكسول للهاتف
- نقل اعتماديات التطوير/الاختبار (`puppeteer`, `jsdom`, `acorn`, `@types/ws`, `@vitejs/plugin-react`, `@tailwindcss/vite`, `@capacitor/cli`) إلى `devDependencies` وتوحيد أيقونات `lucide` وإزالة `--sourcemap` في إنتاج الخادم (`F-09`, `F-19`).
- تقليص `public/logo.svg` إلى SVG متجهي خفيف أو إزالة التكرار مع `logo.png` / `pwa-512x512.png` (`F-12`).
- تقسيم `sw.js` إلى `CORE_ASSETS` (النواة الخفيفة للتثبيت الفوري `< 2 MB`) وتخزين باقي الميزات (`distance-teaching`, `tutoring`, `annual-calendar`, PDFs) عند الطلب (`Runtime Cache`) مع إزالة ابتلاع أخطاء `cache.addAll` (`F-11`).
- تفكيك `public/app.js` (`4 MB`), `public/modals-templates.js` (`1 MB`), `server.ts` (`5,459 L`) تدريجياً إلى وحدات محمّلة كسولاً عبر `lazy-cdn-loader.js`.
- **معيار التحقق:** قياس انخفاض حجم `precache` الأولي بنسبة `> 70%` ونجاح `npm run build` + `npx cap sync android`.

### Sprint 5 — صقل الواجهة (`UX/RTL`) وجودة الطباعة `A4` ورفع تغطية الاختبارات
- إصلاح تجاوز `∑ الرموز والترويسة SVG` عند `390×844`، ورفع أهداف اللمس في الشريط العلوي والأزرار إلى `>= 40px`، وإضافة أسهم تمرير/التفاف لشريط التبويبات، وتحسين موضع زر البحث الصوتي العائم (`F-16`).
- إصلاح اقتصاص تسميات «ساعات الرياضيات/أسبوع» و«معامل المادة» وتكدس شريط الـ `9` أزرار في تبويبي «الغياب» و«النقط» (`F-17`).
- تنسيق شريط أدوات نافذة معاينة الطباعة `A4` أفقياً بدل تكدّس القوائم الـ `3` بعرض كامل، ومنع التفاف نقاط الترويسة (`F-18`).
- إضافة اختبارات `E2E` خفيفة لمسار الهاتف `390×844` وعدم وجود تجاوز أفقي (`scrollWidth <= innerWidth`).

---

*تم إعداد هذا التقرير في وضع القراءة فقط. أنتظر موافقتك قبل بدء تنفيذ **Sprint 1**.*
