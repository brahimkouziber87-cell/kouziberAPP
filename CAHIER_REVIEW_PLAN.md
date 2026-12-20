# مراجعة تقنية وبيداغوجية عميقة وخطة تطوير وحدة «دفتر النصوص» — `kouziberAPP`

- **تاريخ المراجعة:** 2026-12-20
- **وضع العمل:** قراءة وتحقق فقط (**Read-Only**) داخل `kouziberAPP` — لم يُعدَّل أي ملف برمجي.
- **المرجع المستنسخ:** [cahier-ref](file:///c:/Users/kouziber/Desktop/منظومة/cahier-ref) (خارج جذر `kouziberAPP`).

---

## 1. تدقيق فجوة الربط بالواجهة (`UI Wiring Audit`) داخل `kouziberAPP`

أظهر البحث الشامل عبر `index.html`, `public/app.js`, `public/structured-cahier-selector.js`, `public/cahier-manual-tools.js`, `public/modals-templates.js`, و`src/*.tsx` أن **جميع المحركات الـ 10 المضافة حديثاً محمّلة برمجياً ومختبَرة بوحدات اختبار، لكنها غير مربوطة بأي زر أو بطاقة أو نافذة مرئية داخل واجهة «دفتر النصوص» (`0` استدعاءات UI):**

| الوحدة / الواجهة البرمجية | الملف | الحالة في الكود | الحالة في الواجهة (`UI`) | الفجوة المطلوب إغلاقها |
| --- | --- | --- | --- | --- |
| `window.CahierDidactics` | [cahier-didactics.js](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/public/cahier-didactics.js) | `87` درساً ديداكتيكياً + `15` مسلك كتب | **غير مربوط** (`0` مراجع) | عرض بطاقة ديداكتيكية قابلة للطي تلقائياً عند اختيار الدرس (المكتسبات، التوجيهات، الصعوبات، المعالجة، الكتاب المدرسي) |
| `window.CahierLessonPrep` | [cahier-lesson-prep.js](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/public/cahier-lesson-prep.js) | يولّد HTML `A4` أفقي و`XeLaTeX` | **غير مربوط** (`0` مراجع) | إضافة زر «جذاذة الدرس» لمعاينة/طباعة `A4` وتصدير `.tex` |
| `buildSingleSessionLatex()` | [cahier-latex-export.js](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/public/cahier-latex-export.js) | يولّد `.tex` لحصة منفردة | **غير مربوط** (`0` مراجع) | إضافة زر «تصدير الحصة الحالية `.tex`» داخل درج التصدير/لوحة اليوم |
| `buildCahierLatexZipPackage()` + `ZipBuilder` | [cahier-latex-export.js](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/public/cahier-latex-export.js) + [zip-builder.js](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/public/core/zip-builder.js) | يبني حزمة `PKZIP` جاهزة لـ Overleaf | **غير مربوط** (`0` مراجع) | إضافة زر «تصدير حزمة LaTeX (ZIP)» |
| `window.WeeklyReportEngine` | [weekly-report-engine.js](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/public/core/weekly-report-engine.js) | يحسب ويبني التقرير الأسبوعي `A4` | **غير مربوط** (`0` مراجع) | إضافة زر «التقرير الأسبوعي (A4)» لمعاينة وطباعة حصص الأسبوع |
| `window.AnnualMigrationEngine` | [annual-migration.js](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/public/core/annual-migration.js) | أرشفة موثقة (`FNV1A-`) + تصفير الموسم | **غير مربوط** (`0` مراجع) | ربطه بزر داخل إعدادات الأرشفة/الموسم الدراسي |
| `window.RemediationImpactEngine` | [remediation-impact.js](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/public/core/remediation-impact.js) | قياس نسبة الاستدراك بين الفروض | **غير مربوط** (`0` مراجع) | ربطه ببطاقة ملخص في تبويب الدعم والمعالجة |
| `window.TabLock` | [tab-lock.js](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/public/core/tab-lock.js) | قفل التعديل المتزامن (`BroadcastChannel`) | **غير مربوط** (`0` مراجع) | تفعيل شريط إشعار هادئ عند فتح تبويب ثانٍ مع زر «العمل في هذا التبويب» |
| `recognizeTrackFromClassName()` | [lesson-log-engine.js](file:///c:/Users/kouziber/Desktop/منظومة/kouziberAPP/public/core/lesson-log-engine.js) | يكتشف المسلك و`BIOF` بدقة `high` | **غير مربوط** (`0` مراجع) | استغلاله عند ربط الأقسام بالبطاقة الديداكتيكية والكتب المدرسية |

---

## 2. المقارنة التفصيلية مع المستودع المرجعي (`cahier-ref`)

| المحور | `cahier-ref` | `kouziberAPP` | القرار الموصى به |
| --- | --- | --- | --- |
| **التسجيل اليومي السريع (`TodayView.tsx`)** | واجهة مخصصة لحصص اليوم وفق استعمال الزمن للتسجيل بضغطة واحدة على الهاتف | لوحة «اليوم» داخل `structured-cahier-selector.js` فقط | **دمج عالي الأثر:** إنشاء `public/cahier-today-view.js` خفيفة ومستقلة تُدمج كـ sub-tab / لوحة سريعة مُحسّنة لهاتف `390×844` |
| **المحتوى الديداكتيكي والكتب المدرسية** | `didactics/*`, `lessonDidactics.ts`, `textbookRefs.ts`, `norms.ts` | منقول بالكامل في `cahier-didactics.js` (`87` درساً + `15` مسلكاً) | **إغلاق فجوة الواجهة:** عرضها تلقائياً داخل دفتر النصوص |
| **العرض الدفتري والطباعة `A4`** | `BookView.tsx`, `LessonPrepPrintDocument.tsx`, `WeeklyReportPrintDocument.tsx` | يوجد عرض الدفتر + محركا `cahier-lesson-prep.js` و`weekly-report-engine.js` جاهزين بالخلفية | **ربط الأزرار والمعاينة:** ربط الطباعة `A4` دون كسر `cahier-book-view.test.mjs` |
| **تصدير `XeLaTeX` وحزم `ZIP`** | `latexExport.ts`, `sessionLatex.ts`, `latexPackage.ts`, `zipBuilder.ts` | جاهز في `cahier-latex-export.js` + `zip-builder.js` | **إضافة أزرار التنزيل** داخل درج التصدير فقط (تجنباً لازدحام الرأس المختبَر في `cahier-interface.test.mjs`) |
| **العرض الرياضي وسلامة `RTL/LTR`** | [MathText.tsx](file:///c:/Users/kouziber/Desktop/منظومة/cahier-ref/src/components/MathText.tsx) (عزل `<span class="ltr-inline">` مع `katex` cache محدود بـ `800` مدخل) | `latexToOptionText()` أصلحت `<select>`، لكن بقيت محددات `$` الخام في بعض تسميات خانات الاختيار (`checkbox labels`) خارج `<select>` في `2BAC_EXP` | **تحسين سريع وآمن:** تعميم عرض Unicode/KaTeX المعزول بـ `dir="ltr"` على تسميات خانات الاختيار والبطاقات |
| **تخزين أوراق الفروض (`paperStore.ts`)** | يحفظ صور أوراق الفروض في `IndexedDB` بمهلة `INIT_TIMEOUT_MS = 2500ms` لتفادي امتلاء `localStorage` | لا توجد خدمة مستقلة لصور أوراق الفروض | **مؤجل / اختياري:** يُنصح بتأجيله لمرحلة مستقلة حتى لا يزداد تعقيد `IndexedDB` الحالي |

---

## 3. خطة التنفيذ في المرحلة 2 (3 خطوات لا تكسر اختبارات دفتر النصوص الـ 7)

### الخطوة 1 — وحدة ربط الواجهة المعيارية (`public/cahier-ui-enhancements.js`)
- ملف مستقل وخفيف (لا يضخّم `public/app.js` ولا يعدّل النصوص التي تفحصها اختبارات `cahier-interface.test.mjs` و`cahier-latex-export.test.mjs`!)، يضيف تلقائياً شريطاً مدمجاً قابلاً للطي داخل تبويب «دفتر النصوص» يضم:
  1. **«البطاقة الديداكتيكية والمراجع»** (تقرأ تلقائياً من `window.CahierDidactics` مع التعرف التلقائي على المسلك عبر `LessonLogEngine.recognizeTrackFromClassName`).
  2. **«جذاذة الدرس (A4 / XeLaTeX)»** (تستدعي `window.CahierLessonPrep`).
  3. **«حصة منفردة `.tex`» و«حزمة `ZIP` كاملة»** (تستدعي `buildSingleSessionLatex` و`buildCahierLatexZipPackage`).
  4. **«التقرير الأسبوعي `A4`»** (يستدعي `window.WeeklyReportEngine`).
  5. **شريط إشعار `TabLock` الهادئ** في أعلى الواجهة عند فتح تبويب ثانٍ.

### الخطوة 2 — عرض «حصص اليوم» السريع (`public/cahier-today-view.js`)
- وحدة مستقلة تعرض حصص اليوم الحالي وفق استعمال الزمن (`db.timetable`) وتسمح للأستاذ بتسجيل المحتوى وتأكيد الإنجاز بضغطة واحدة (مُصممة خصيصاً لهاتف `390×844` بأهداف لمس `>= 40px`).

### الخطوة 3 — تنقية رموز `$` الخام في تسميات خانات الاختيار وتسجيل الكاش والاختبارات
- تعميم تحويل `$...$` الآمن (مع `dir="ltr"`) على تسميات خانات الاختيار (`checkbox labels`) المتبقية بما فيها `2BAC_EXP`.
- تسجيل الملفين الجديدين ضمن `RUNTIME_ASSETS` في `public/sw.js` و`index.html` (الحفاظ على `CORE_ASSETS <= 2.00 MB` وإبقاء `cahier-latex-export.js?v=1.0.0`).
- إضافة اختبارات وحدة جديدة، وتشغيل `verify-cahier-data.mjs` + `npm run lint` + `npm test` + `npm run build` + فحص حي في المتصفح المدمج على `1280×800` و`390×844`.
- حذف المجلد المؤقت `../cahier-ref` فور إتمام التحقق.

---

*توقفتُ هنا بعد إنشاء `CAHIER_REVIEW_PLAN.md` بانتظار موافقتك للبدء في تنفيذ المرحلة 2.*
