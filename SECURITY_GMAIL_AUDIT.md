# تقرير التدقيق الأمني ومسار الربط بحساب Gmail (`SECURITY_GMAIL_AUDIT.md`)

- **تاريخ الفحص:** `2026-12-28`
- **الفرع والالتزام المفحوص:** `fix/final-closure` (`adadf56`)
- **نطاق التنفيذ:** قراءة وتحقق فقط (Read-Only) — لم يُعدَّل أو يُحذف أي ملف برمجي أو إعدادات، مع **حجب كامل لجميع المفاتيح، الرموز، وعناوين البريد الحقيقية**.

---

## 1. الملخص التنفيذي وتقييم المخاطر

| مستوى الخطورة | العدد | أبرز النتائج |
|---|---|---|
| **`P0` (حرج)** | **`0`** | لا توجد ثغرات كشف أسرار، أو تجاوز مصادقة في Cloud Sync، أو تعطيل عزل `Electron`، أو بقايا صور شخصية في تاريخ Git. |
| **`P1` (عالٍ)** | **`1`** | تضخّم نطاق صلاحيات Google OAuth بطلب `drive.readonly` بجانب `drive.file` (`public/firebase-setup.js:878,2738`). |
| **`P2` (متوسط)** | **`3`** | غياب `.claude/` من `.gitignore` (`:1-10`)، غياب تحقق جلسة مستخدم على مسارات الذكاء الاصطناعي العامة `/api/ai/*` في حال النشر العام، وضرورة التأكد من نشر `firestore.rules` وإنشاء `config/owner` داخل **قاعدة Firestore المسمّاة** لا `(default)`. |
| **`P3` (تحسين)** | **`2`** | وجود `GOOGLE_CLIENT_ID` مكتوباً كقيمة احتياطية عامة في `public/firebase-setup.js:2737` (غير سري بطبيعته لكن يُفضّل جلبه من الخادم)، وبقاء دوال تفويض `escapeHtml` متفرقة في `public/*.js`. |

- **نتيجة الاختبارات الأمنية:** `npm run lint` (`0` أخطاء) | `tests/server-security.test.mjs` (**`19 / 19` ناجح** في `857.4 ms`).
- **حكم الجاهزية للنشر:** **جاهز للاستخدام المحلي والخاص بدرجة أمان عالية**؛ قبل أي نشر عام أو طلب مراجعة Google OAuth Verification يُنصح بتقليص `drive.readonly` وإضافة `.claude/` إلى `.gitignore` وتأمين مسارات `/api/ai/*` بمصادقة المالك.

---

## 2. تدقيق ربط Gmail وOAuth / Firebase

### نقاط الدخول وتخزين الرموز (`public/firebase-setup.js`)
- **حفظ رمز OAuth في الذاكرة فقط:** `cachedAccessToken` مخزّن بالذاكرة مع TTL (`OAUTH_TOKEN_MEMORY_TTL_MS`)، وتُحذف أي بقايا من `sessionStorage` (`gdrive_access_token`, `gdrive_token_time` في `:893-894,905-906`) ومن `localStorage` (`prof_gmail_vault_bearer_token` في `:2454,2499,3179,3233`).
- **النطاقات المطلوبة (`OAuth Scopes` في `:877-879,2738`):**
  - `openid`, `email`, `profile` ✅ (لازمة لتعريف الهوية)
  - `https://www.googleapis.com/auth/drive.file` ✅ (الأقل صلاحية: ملفات التطبيق فقط)
  - `https://www.googleapis.com/auth/calendar.events` ✅ (مبررة لمزامنة التقويم)
  - **`https://www.googleapis.com/auth/drive.readonly` ⚠️ (`P1`):** نطاق واسع يمنح قراءة **جميع ملفات Drive**؛ بينما يقتصر احتياج المنظومة على ملف النسخة الاحتياطية الخاص بها (يُوصى بإزالته والاكتفاء بـ `drive.file`).
- **التحقق من `email_verified`:**
  - الخادم يتحقق من `payload.email_verified === true` لتوكن Firebase RS256 (`server.ts:324,4448`) ومن `gInfo?.email_verified === true` في `/api/cloud-sync/auth` (`server.ts:4812`).
  - `firestore.rules:42-47` يشترط `request.auth.token.email_verified == true && isAppOwner()`.
- **معرّفات `gmail_*` ومطابقة المالك:**
  - دالة `computeGmailUid(email)` (`public/firebase-setup.js:123`) تتطابق مع `ownGmailSlotId()` و`isOwnGmailSlotId(userId)` في `firestore.rules:73-81` لمنع أي حساب آخر من حجز مساحة بريد لا يملكه.
  - عنوان المالك مخزّن يدوياً في `config/owner` على Firestore (مقفل بـ `default-deny`) ولا يظهر مطلقاً داخل المستودع.
- **مسار Cloud Sync والكوكيز (`server.ts:4672-4988`):**
  - الجلسات تصدر عبر كوكي `HttpOnly` مع `SameSite=Lax` محلياً و`SameSite=None; Secure; Partitioned` على HTTPS الموثوق (`:4672-4698`).
  - جميع مسارات `/api/cloud-sync/*` محمية بـ `sameOriginGuard` + محدد معدل (`createRateLimiter`) + `TRUST_PROXY` صارم (`:32-41,219-222`).

### اختبار المسارات المحمية دون مصادقة (فحص حي على `dist/server.cjs`)
| المسار | الطريقة | الاستجابة دون مصادقة |
|---|---|---|
| `/api/cloud-sync/pull` | `GET` | **`401 Unauthorized`** ✅ |
| `/api/cloud-sync/push` | `POST` | **`401 Unauthorized`** ✅ |
| `/api/cloud-sync/status` | `GET` | **`404 Not Found`** ✅ |

---

## 3. تدقيق الخادم، `Firestore Rules`، `Electron`، و`XSS / CSV`

### `firestore.rules` و`firebase-applet-config.json`
- **قواعد صارمة (`firestore.rules:1-229`):** إغلاق افتراضي شامل (`allow read, write: if false;`)، منع `list` على `/users/{userId}` (السماح بـ `get` فقط)، حصر الحقول بـ `hasOnly`/`hasAll`، سقف `900,000` حرف لكل حزمة أو شريحة (`isValidUserBackup`, `isValidBackupChunk`, `isValidDifferentialSlice`)، وسقف `500` قطعة.
- **قاعدة Firestore المسماة:** الحقل `firestoreDatabaseId` في `firebase-applet-config.json` يشير إلى قاعدة **مسماة** (ليست `(default)`) — القناع: `ai-studio-***-***`.

### مسارات `/api/*` في `server.ts`
- `/api/ical/sync-portfolio` (`:2916`) و`/api/share/create` (`:3146`) محميان بـ `sameOriginGuard` + `verifyClientAuthHeader` + `RateLimiter`.
- مسارات Gemini AI (`/api/analyze-class`, `/api/library/suggest-classification`, `/api/calendar/extract-decree-ai`, `/api/ai/*` في `:391-4300`) محمية بـ `sameOriginGuard` + `aiLimiter`، **لكن دون شرط جلسة مالك** (`P2` في حال الاستضافة العامة).

### أمان `Electron` (`electron/main.cjs` و`electron/preload.cjs`) و`Capacitor`
- **`electron/main.cjs:35-38`:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true` ✅
- **التنقل والنوافذ:** `setWindowOpenHandler` (`:72`) و`will-navigate` (`:80`) مفعّلان ✅
- **أمان IPC (`:264-315`):** `isTrustedIpcSender(event)` يتحقق من `event.senderFrame === mainWindow.webContents.mainFrame` مع سقف `MAX_BACKUP_FILE_BYTES = 50 MB` ودون wildcard `*` ✅
- **`electron/preload.cjs:1-31`:** واجهة `contextBridge.exposeInMainWorld('desktopBridge', ...)` ضيقة ومحدودة ولا تكشف `ipcRenderer` مباشرة ✅
- **`capacitor.config.ts:1-28`:** `androidScheme: 'https'`, `cleartext: false`, `allowMixedContent: false`, `webContentsDebuggingEnabled: false` ✅

### `XSS`، `KaTeX`، `iframe sandbox`، و`CSV`
- `public/latex-math-engine.js:57`: **`trust: false`** ✅
- `public/cahier-ui-enhancements.js:75`: **`iframe.setAttribute('sandbox', 'allow-modals allow-same-origin')`** (لا يسمح بـ `allow-scripts`!) ✅
- `public/core/safe-html.js` (`47` سطراً): موحّد ومصدّر عبر `window.SafeHtml` ✅
- `public/core/massar-io.js`: `sanitizeCsvCell` مفعّلة ضد حقن الصيغ (`= + - @ \t \r`) ولا يوجد عمود `'الأنشطة المندمجة'` ✅
- `src/services/indexedDbEngine.ts`: `structuredClone` + تدوير `24` لقطة + تسمية هاش صادقة (`FNV1A-` / `SHA-256`) ✅

---

## 4. تدقيق الخصوصية ونظافة المستودع وتاريخ Git

- **ملفات `.map` في الإنتاج:** **`0` ملفات `.map`** داخل `dist/` ✅
- **الملفات المتتبعة الحساسة (`git ls-files`):** **`.env.example` فقط** (`0` ملفات `.env` أو `test-account` أو `.claude/` أو `bun.lock` أو `capacitor.config.json`) ✅
- **تحذير `.gitignore` (`P2`):** المجلد المحلي `.claude/` (الذي يحتوي ملف حساب الاختبار المحلي `.claude/test-account.local.md`) موجود محلياً وغير مضاف إلى `.gitignore` (`has .claude: false`) — يُنصح بإضافته فوراً لتجنّب رفعه بالخطأ.
- **تاريخ Git (`git log --all`):** **`0` تطابقات** للصور الشخصية الثلاث (`image_05c1b6fc.png`, `image_0d52c256.png`, `image_285465a4.png`) أو `.env` أو `.claude/test-account.local.md` — **لا حاجة لتشغيل `git filter-repo` على التاريخ المحلي الحالي**.

---

## 5. مصفوفة المعالجة المرتبة وقائمة التحقق اليدوية

| الأولوية | الإجراء | الموضع | أصغر خطوة إصلاح |
|---|---|---|---|
| **`P1`** | تقليص صلاحيات Google Drive | `public/firebase-setup.js:878,2738` | إزالة `https://www.googleapis.com/auth/drive.readonly` والاكتفاء بـ `drive.file`. |
| **`P2`** | حماية مجلد الاختبار المحلي | `.gitignore` | إضافة السطر `.claude/` لمنع رفعه عرضاً. |
| **`P2`** | تشديد مسارات الذكاء الاصطناعي عند النشر العام | `server.ts:391-4300` | إضافة وسيط تحقق جلسة المالك اختيارياً عند تفعيل `REQUIRE_AUTH_FOR_AI=true`. |
| **`P2`** | مطابقة قاعدة Firestore المسمّاة | Firebase Console | التأكد من نشر `firestore.rules` وإنشاء `config/owner` في القاعدة المسماة (`ai-studio-***`). |
| **`P3`** | توحيد `GOOGLE_CLIENT_ID` | `public/firebase-setup.js:2737` | قراءة المعرّف ديناميكياً من `/api/cloud-sync/oauth-config` بدل القيمة الاحتياطية المكتوبة. |

### قائمة تحقق يدوية في Google Cloud Console وFirebase
- [ ] **Google Cloud Console → OAuth Consent Screen:** تأكد من إزالة نطاق `drive.readonly`، وإضافة النطاقات المصرّح بها فقط (`Authorized JavaScript origins`).
- [ ] **Google Cloud Console → API Key Restrictions:** قيّد مفتاح الويب العام بالنطاقات (HTTP referrers) المسموح بها فقط وواجهات Firebase/Identity المطلوبة.
- [ ] **Firebase Console → Firestore (القاعدة المسماة):** تأكد من وجود المستند `config/owner` بالبريد الرسمي للمالك وبصيغة أحرف صغيرة (`emails: ["..."]`) ومن نشر آخر نسخة من `firestore.rules`.
- [ ] **GitHub:** عند الدمج النهائي للفرع `fix/final-closure` في `main`، تأكد من بقاء `bun.lock` محذوفاً وغياب `.claude/` عن أي التزام.
