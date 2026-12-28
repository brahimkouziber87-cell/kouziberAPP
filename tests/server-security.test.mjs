import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const serverSrc = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8');

test('dev server never exposes data/, server source or local config', () => {
  assert.ok(serverSrc.includes('app.use(blockInternalProjectPaths);'), 'blockInternalProjectPaths must be mounted');
  const headersIdx = serverSrc.indexOf('app.use(applySecurityHeaders);');
  const guardIdx = serverSrc.indexOf('app.use(blockInternalProjectPaths);');
  const staticIdx = serverSrc.indexOf('app.use(express.static(');
  assert.ok(headersIdx > 0 && guardIdx > headersIdx && guardIdx < staticIdx, 'guard must run before static files and every route');

  const m = serverSrc.match(/const INTERNAL_PATH_RE = (\/.*\/i);/);
  assert.ok(m, 'INTERNAL_PATH_RE must exist');
  const re = eval(m[1]);
  for (const p of ['/data/.share-secret', '/data/gmail-sync-vault/x.meta.json', '/server.ts', '/server.cjs', '/server.cjs.map', '/package.json', '/tests/a.mjs', '/firestore.rules']) {
    assert.ok(re.test(p), `${p} must be blocked`);
  }
  for (const p of ['/', '/app.js', '/src/App.tsx', '/logo.svg', '/api/health', '/database-tools.js']) {
    assert.equal(re.test(p), false, `${p} must stay reachable`);
  }
  assert.ok(/fs:\s*\{\s*strict: true,/.test(serverSrc) && serverSrc.includes("'**/data/**'"), 'Vite fs must be restricted and deny data/');
});

test('AI output is sanitized or escaped before innerHTML', () => {
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'app.js'), 'utf8');
  const mathSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'math-remediation-ai.js'), 'utf8');
  assert.ok(appSrc.includes('window.sanitizeAiHtml = function(rawHtml)'), 'app.js must define window.sanitizeAiHtml');
  assert.ok(/AI_HTML_DROP_TAGS = 'script,style,iframe/.test(appSrc), 'sanitizer must drop executable tags');
  assert.ok(mathSrc.includes('window.sanitizeAiHtml(data.result'), 'math remediation AI HTML must be sanitized before rendering');
  assert.ok(appSrc.includes('${window.escapeHtml(data.patternAlert'), 'absence AI summary fields must be escaped');
});

test('escapeJsAttr round-trips any value through an inline handler without breaking out', () => {
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'app.js'), 'utf8');
  const start = appSrc.indexOf('window.escapeJsAttr = function');
  assert.ok(start > 0, 'app.js must define window.escapeJsAttr');
  const body = appSrc.slice(start, appSrc.indexOf('};', start) + 2);
  const window = {};
  new Function('window', body)(window);
  const decodeAttr = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  for (const v of ["x');alert(1);//", 'a"><img src=x onerror=alert(1)>', 'back\\slash', 'line\nbreak', 'عادي']) {
    const attr = window.escapeJsAttr(v);
    assert.equal(/["<>]/.test(attr), false, `raw HTML-special chars left in ${JSON.stringify(v)}`);
    assert.equal(new Function(`return '${decodeAttr(attr)}';`)(), v, `value must survive: ${JSON.stringify(v)}`);
  }
});

test('imported text is never HTML-escaped inside a quoted JS string of an inline handler', () => {
  // escapeHtml turns ' into &#39;, which the browser decodes back before running onclick="...".
  const dir = path.join(process.cwd(), 'public');
  const bad = [];
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((l, i) => {
      // A value JS-escaped first (.replace(/'/g, "\\'")) and then HTML-escaped is correct.
      if (/\son[a-z]+="[^"]*'\$\{\s*(window\.)?(escapeHtml|escHtml)\(/.test(l) && !l.includes(".replace(/'/g")) bad.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, [], 'use window.escapeJsAttr for values inside on*="...\'${...}\'..."');
});

test('toasts and calendar/library renderers escape imported titles', () => {
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'app.js'), 'utf8');
  const resSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'resources.js'), 'utf8');
  const calSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'annual-calendar.js'), 'utf8');
  assert.ok(appSrc.includes('<span>${window.sanitizeAiHtml ? window.sanitizeAiHtml(msg) : window.escapeHtml(msg)}</span>'), 'showAppToast must sanitize');
  assert.ok(appSrc.includes('window.sanitizeAiHtml ? window.sanitizeAiHtml(message) : window.escapeHtml(message)'), 'showToast must sanitize');
  assert.ok(appSrc.includes('${window.escapeHtml(ev.cleanTitle || ev.title)}'), 'monthly day table must escape Google event titles');
  assert.ok(appSrc.includes('title="${window.escapeHtml(mTitle)}">${window.escapeHtml(shortTitle)}'), 'dashboard milestone radar must escape');
  assert.ok(appSrc.includes('${window.escapeHtml(std.massar || \'-\')}'), 'print sheets must escape Massar codes');
  assert.ok(resSrc.includes('<option value="${window.escapeHtml(topic)}">'), 'library topic filter must escape');
  assert.ok(calSrc.includes("title=\"${window.escapeHtml(monthMilestonesList.map(x => x.title).join(' • '))}\""), 'annual chip title must escape');
});

function listPublicJs(dir = path.join(process.cwd(), 'public')) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return listPublicJs(p);
    return e.name.endsWith('.js') && !e.name.startsWith('__dbg') ? [p] : [];
  });
}

test('class names are never interpolated raw into HTML', () => {
  // A class name comes from Massar/Excel imports; '<img onerror>' or a quote in it must not reach the DOM unescaped.
  const raw = /\$\{\s*(([\w.]+\.)?(className|targetClass|sourceClass|focusClass|currentClass)|cls|tClass)\s*(\|\|[^}]*)?\}/;
  const bad = [];
  for (const f of listPublicJs()) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
      // Only the template pieces that build markup; class="${cls}" is a CSS class, not a school class.
      const pieces = l.includes('`') ? (l.match(/`[^`]*`?/g) || []) : [l];
      if (pieces.some((p) => /<[a-zA-Z\/]/.test(p) && raw.test(p.replace(/class="\$\{[^}]*\}"/g, '')))) bad.push(`${path.relative(process.cwd(), f)}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, [], 'wrap class names with window.escapeHtml (HTML) or window.escapeJsAttr (inside on*="...\'...\'")');
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'app.js'), 'utf8');
  assert.ok(appSrc.includes("'<div class=\"slot-class\">' + window.escapeHtml(className) + '</div>'"), 'timetable cards (string concatenation) must escape the class name');
  assert.ok(appSrc.includes('ص${idx+1}: ${window.escapeHtml(item.c)}'), 'timetable day summary must escape the class name');
});

test('escapeHtml is never followed by a quote-only JS escape (wrong order)', () => {
  // escapeHtml(x).replace(/'/g, "\\'") finds no quote (already &#39;), the browser decodes it back: breakout.
  const bad = [];
  for (const f of listPublicJs()) {
    fs.readFileSync(f, 'utf8').split('\n').forEach((l, i) => {
      if (/(escapeHtml|escHtml)\([^()]*\)\.replace\(\/'\/g/.test(l)) bad.push(`${path.relative(process.cwd(), f)}:${i + 1}`);
    });
  }
  assert.deepEqual(bad, []);
  for (const f of ['annual-calendar.js', 'interactive-teaching.js', 'math-remediation-ai.js']) {
    const src = fs.readFileSync(path.join(process.cwd(), 'public', f), 'utf8');
    const m = src.match(/function escapeQuotes\(str\) \{[\s\S]*?\n    \}/);
    assert.ok(m && m[0].includes('window.escapeJsAttr(str)'), `${f}: escapeQuotes must delegate to window.escapeJsAttr`);
  }
});

test('every file that calls the escape helpers can run standalone', () => {
  const missing = [];
  for (const f of listPublicJs()) {
    if (f.endsWith(path.join('public', 'app.js'))) continue;
    const src = fs.readFileSync(f, 'utf8');
    const head = src.slice(0, 2000);
    if (src.includes('window.escapeHtml(') && !head.includes('if (!window.escapeHtml) window.escapeHtml =')) missing.push(`${path.relative(process.cwd(), f)} (escapeHtml)`);
    if (src.includes('window.escapeJsAttr(') && !head.includes('if (!window.escapeJsAttr) window.escapeJsAttr =')) missing.push(`${path.relative(process.cwd(), f)} (escapeJsAttr)`);
  }
  assert.deepEqual(missing, [], 'add the /* escape-fallback */ header');
});

test('print and preview sheets escape imported names, notes, titles and lesson numbers', () => {
  const read = (f) => fs.readFileSync(path.join(process.cwd(), 'public', f), 'utf8');
  const appSrc = read('app.js');
  assert.ok(appSrc.includes('معاينة محتوى الحصة: ${window.escapeHtml(log.number || \'حصة بدون عنوان\')}'), 'lesson preview title must escape the lesson number');
  assert.ok(appSrc.includes('            ${window.escapeHtml(noteText)}'), 'student focus card must escape the behaviour note');
  assert.ok(appSrc.includes("toggleArchiveClass('${safeCls}')") && appSrc.includes('const safeCls = window.escapeJsAttr(className);'), 'archived class preview must JS-escape the class name');
  assert.ok(appSrc.includes('${window.escapeHtml(window._currentLinkedCalendarEvent.title)}'), 'linked Google Calendar event title must be escaped');
  assert.ok(read('upcoming-exams-timeline.js').includes('</strong> ${window.escapeHtml(exam.topics)}'), 'upcoming exam topics must be escaped');
  assert.ok(read('resources.js').includes('<b style="color: #1e293b;">${window.escapeHtml(item.driveFolderName)}</b>'), 'Drive folder names must be escaped');
  assert.ok(read('interactive-teaching.js').includes('${window.escapeHtml(trends.summaryString)}'), 'absence trend summary (contains the class name) must be escaped');
  assert.ok(read('tutoring-advanced.js').includes("openTutoringGroupSessionModal('${window.escapeJsAttr(slot.group)}'"), 'tutoring group handlers must JS-escape the group');
  assert.ok(appSrc.includes('tier.students.map(s => `${window.escapeHtml(s.student.name)} ('), 'remediation plan must escape student names');
  for (const v of ['pYear', 'schoolYear', 'academicYear']) {
    assert.ok(!new RegExp(`(الموسم الدراسي|السنة الدراسية|الموسم): (<strong[^>]*>)?\\$\\{${v}\\}`).test(appSrc + read('secondary-math-curriculum.js')), `school year (${v}) must be escaped in print headers`);
  }
});

test('Gmail cloud-sync auth checks Google/Firebase token verification and rejects PIN-only auth', () => {
  assert.ok(serverSrc.includes('await verifyGoogleAccessTokenAudience(googleAccessToken)'), 'Google token audience (aud/azp) must be verified');
  assert.ok(serverSrc.includes("gInfo?.email_verified !== true"), 'email_verified must be explicitly true');
  assert.ok(serverSrc.includes('fbVerified.emailVerified !== true'), 'Firebase ID token emailVerified must be explicitly true');
  assert.ok(serverSrc.includes("code: 'google_auth_required'"), '/api/cloud-sync/auth must reject non-OAuth/non-Firebase requests');
});

test('Gmail cloud-sync vault: PIN-free Google/Firebase-only auth, HttpOnly session cookie, no token in browser', () => {
  const fbSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'firebase-setup.js'), 'utf8');
  const standaloneSrc = fs.readFileSync(path.join(process.cwd(), 'standalone-server.cjs'), 'utf8');
  assert.equal(serverSrc.includes("'/api/cloud-sync/set-pin'"), false, '/api/cloud-sync/set-pin must be permanently removed');
  assert.equal(serverSrc.includes('gmail_passkey'), false, 'server.ts must not issue or accept gmail_passkey sessions');
  assert.ok(serverSrc.includes("if (authMethod !== 'google_oauth') return null;"), 'verifyCloudSyncRequest must exclusively accept google_oauth sessions');
  assert.ok(!/token: sessionToken/.test(serverSrc), 'the session token must stay in the HttpOnly cookie, not the JSON body');
  assert.equal(standaloneSrc.includes('/api/cloud-sync/set-pin'), false, 'standalone-server must remove /api/cloud-sync/set-pin');
  assert.ok(standaloneSrc.includes("if (authMethod !== 'google_oauth') return null;") && standaloneSrc.includes("code: 'google_auth_required'") && !/token: tok,/.test(standaloneSrc), 'the standalone server must enforce Google/Firebase-only vault rules');
  assert.ok(!fbSrc.includes("localStorage.setItem('prof_gmail_vault_bearer_token'") && !fbSrc.includes("setItem('prof_gmail_sync_passkey_hint'") && !fbSrc.includes('gmailQuickSwitchSyncPin'), 'neither tokens nor removed cloud sync PIN inputs may exist in the browser');
});

test('Firestore gmail_* slots are tied to the id derived from the caller email', () => {
  const rules = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');
  assert.ok(rules.includes("request.auth.token.email.lower().toUtf8().toBase64()"), 'slot id must be derived from the verified email');
  for (const fn of ['function ownsGmailSlot', 'function claimsGmailSlot', 'function canAccessChunks']) {
    const body = rules.slice(rules.indexOf(fn), rules.indexOf('}', rules.indexOf(fn)));
    assert.ok(body.includes('isOwnGmailSlotId(userId)'), fn + ' must check the derived slot id');
  }
});

test('Firestore is locked to the owner address stored in config/owner, never in the repo', () => {
  const rules = fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8');
  const body = rules.slice(rules.indexOf('function hasVerifiedEmail'), rules.indexOf('}', rules.indexOf('function hasVerifiedEmail')));
  assert.ok(body.includes('isAppOwner()'), 'every access path must require the owner');
  assert.ok(rules.includes('documents/config/owner'), 'owner address must come from config/owner');
  assert.ok(!/@[a-z0-9-]+\.[a-z]{2,}/i.test(rules.replace(/\/\/.*$/gm, '')), 'no email address may be written in the rules');
  assert.ok(
    rules.includes('resource.data.userEmail.lower() == request.auth.token.email.lower()') &&
    rules.includes('request.resource.data.userEmail.lower() == request.auth.token.email.lower()'),
    'Firestore userEmail comparisons must be case-insensitive to match normalized lowercase client writes'
  );
});

test('Security & Gmail linking deep audit: proxy trust, iframe cookies, PIN-rotation revocation, iCal sanitization, standalone parity & OAuth vault sync', () => {
  const fbSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'firebase-setup.js'), 'utf8');
  const standaloneSrc = fs.readFileSync(path.join(process.cwd(), 'standalone-server.cjs'), 'utf8');
  const envExample = fs.readFileSync(path.join(process.cwd(), '.env.example'), 'utf8');

  // 1. Express proxy trust & expanded internal path blocking
  assert.ok(serverSrc.includes("if (TRUST_PROXY) app.set('trust proxy', 1)"), 'server.ts must trust the first proxy hop when behind a proxy');
  assert.ok(!/^\s*app\.set\('trust proxy', 1\);/m.test(serverSrc), 'X-Forwarded-For must not be trusted when clients reach the server directly');
  for (const src of [serverSrc, standaloneSrc]) {
    const csp = (src.match(/frame-ancestors[^"]*/) || [''])[0];
    assert.ok(csp.includes('https://aistudio.google.com'), 'AI Studio preview may still frame the app');
    assert.ok(!csp.includes('https://*.google.com'), 'other google.com pages must not frame the app');
  }
  const reLine = serverSrc.match(/const INTERNAL_PATH_RE = (.+);/);
  const internalRe = new Function(`return ${reLine[1]}`)();
  for (const blocked of ['/standalone-server.cjs', '/firebase.json', '/firebase-blueprint.json', '/SECURITY.md', '/Run_App.bat']) {
    assert.equal(internalRe.test(blocked), true, `INTERNAL_PATH_RE must block ${blocked}`);
  }

  // 2. Cross-site HTTPS iframe cookie flags & Google/Firebase-only session enforcement
  assert.ok(serverSrc.includes("isSecure ? 'SameSite=None' : 'SameSite=Lax'") && serverSrc.includes("'Secure', 'Partitioned'"), 'HTTPS vault cookies must set SameSite=None; Secure; Partitioned');
  assert.ok(serverSrc.includes('if (!cleanEmail || !isCloudSyncEmailAllowed(cleanEmail)) return null;'), 'verifyCloudSyncRequest must re-check CLOUD_SYNC_ALLOWED_EMAILS');
  assert.ok(serverSrc.includes("if (authMethod !== 'google_oauth') return null;"), 'verifyCloudSyncRequest must reject non-OAuth/passkey sessions');
  assert.ok(serverSrc.includes('resolveVaultFilePath(slotId'), 'vault file paths must be confined to CLOUD_SYNC_VAULT_DIR');

  // 3. /api/cloud-sync/auth rejects requests without verified Google/Firebase token
  assert.ok(serverSrc.includes("code: 'google_auth_required'"), 'unauthenticated vault auth attempts must emit code: google_auth_required');

  // 4. iCal portfolio sync input validation & Content-Disposition filename sanitization
  assert.ok(serverSrc.includes('app.post("/api/ical/sync-portfolio", sameOriginGuard, verifyClientAuthHeader'), 'portfolio iCal sync must respect verifyClientAuthHeader');
  assert.ok(serverSrc.includes('const safeFileSuffix = studentId || \'all\';'), 'iCal Content-Disposition must use sanitized studentId');

  // 5. standalone-server.cjs security parity
  assert.ok(standaloneSrc.includes("secFetchSite === 'cross-site'") && standaloneSrc.includes("x-forwarded-host"), 'standalone-server must enforce Sec-Fetch-Site and X-Forwarded-Host origin checks across all cloud-sync routes');
  assert.ok(standaloneSrc.includes("'Secure', 'Partitioned'") && standaloneSrc.includes("code: 'google_auth_required'"), 'standalone-server must support HTTPS partitioned cookies and reject PIN-only cloud-sync auth');
  assert.ok(standaloneSrc.includes("if (authMethod !== 'google_oauth') return null;") && standaloneSrc.includes('sendJson(413'), 'standalone-server must enforce google_oauth sessions and return 413 on oversized bodies');

  // 6. public/firebase-setup.js XSS escaping & unified Google OAuth -> Server Vault synchronization
  assert.ok(fbSrc.slice(0, 2000).includes('/* escape-fallback */'), 'firebase-setup.js must define standalone escape fallback in its header');
  assert.ok(fbSrc.includes("window.openGmailQuickSwitchModal('${window.escapeJsAttr(email)}')"), 'Drive Sync Center must JS-escape email in onclick handler');
  assert.ok(fbSrc.includes("inp.value='${safeEmJs}'"), 'Gmail Quick Switch chips must JS-escape email in onclick handler');
  assert.equal(fbSrc.includes('window.setServerGmailSyncPin'), false, 'firebase-setup.js must not expose removed setServerGmailSyncPin helper');
  const oauthVaultCalls = (fbSrc.match(/await window\.authenticateServerGmailVault\('', '', \{ googleAccessToken:/g) || []).length;
  assert.ok(oauthVaultCalls >= 4, `all 4 Google OAuth/GIS sign-in paths must await server vault auth (found ${oauthVaultCalls})`);

  // 7. Environment variables documented in .env.example
  for (const envKey of ['CLOUD_SYNC_SECRET', 'CLOUD_SYNC_ALLOWED_EMAILS', 'GOOGLE_OAUTH_CLIENT_ID', 'REQUIRE_API_AUTH']) {
    assert.ok(envExample.includes(envKey), `.env.example must document ${envKey}`);
  }
});

test('Deep security audit round 2: whiteboard XSS, share engine hardening, limiter bounds, sameOriginGuard, quick-lock reload persistence, and backup prototype-pollution defense', () => {
  const shareSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'pedagogical-sharing.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'app.js'), 'utf8');
  const fbSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'firebase-setup.js'), 'utf8');
  const standaloneSrc = fs.readFileSync(path.join(process.cwd(), 'standalone-server.cjs'), 'utf8');

  // 1. Stored XSS fix in pedagogical-sharing.js whiteboard imageDataUrl
  const imgReMatch = shareSrc.match(/const SAFE_RASTER_DATA_URL_RE = (\/.*\/i);/);
  assert.ok(imgReMatch, 'pedagogical-sharing.js must define SAFE_RASTER_DATA_URL_RE');
  const imgRe = new Function(`return ${imgReMatch[1]}`)();
  assert.equal(imgRe.test('data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='), true, 'valid PNG base64 must pass');
  assert.equal(imgRe.test('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true, 'valid JPEG base64 must pass');
  assert.equal(imgRe.test('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+'), false, 'SVG data URI must be rejected');
  assert.equal(imgRe.test('data:image/png;base64,AAAA" onerror="alert(1)'), false, 'quote breakout payload must be rejected');
  assert.ok(shareSrc.includes('SAFE_RASTER_DATA_URL_RE.test(rawImg) ? escapeHtml(rawImg) : \'\''), 'safeImg must be escaped after regex validation');
  assert.ok(shareSrc.includes("shareHeaders['Authorization'] = `Bearer ${window.__currentFirebaseIdToken.trim()}`"), 'share creation client must attach Firebase Bearer token when present');

  // 2. Server share engine hardening: 128-bit ID, salted PIN, auth middleware, bounded store, prototype guard, no raw err.message in 500s
  assert.ok(serverSrc.includes("app.post(\"/api/share/create\", sameOriginGuard, verifyClientAuthHeader"), '/api/share/create must include verifyClientAuthHeader');
  assert.ok(serverSrc.includes("const shareId = 'sh_' + crypto.randomBytes(16).toString('base64url');"), 'shareId must use 128-bit random entropy');
  assert.ok(serverSrc.includes('pinSalt?: string;') && serverSrc.includes('const pinSalt = hasPin ? crypto.randomBytes(16).toString(\'hex\') : undefined;'), 'share PINs must use per-share random salt');
  assert.ok(serverSrc.includes('function normalizeSharePin(raw: unknown)'), 'share PINs must normalize Arabic/Persian digits');
  assert.ok(serverSrc.includes('while (sharedRecordsStore.size >= 1000)'), 'sharedRecordsStore must evict oldest entries when full');
  assert.ok(serverSrc.includes('const qrMap: Record<string, string> = Object.create(null);') && serverSrc.includes("id === '__proto__'"), 'batch QR map must block prototype pollution keys');
  assert.equal(serverSrc.includes('res.status(500).json({ error: "تعذر توليد رابط المشاركة المشفر: " +'), false, '/api/share/create must not expose internal error message');
  assert.equal(serverSrc.includes('res.status(500).json({ error: "فشل توليد رمز QR: " +'), false, '/api/share/generate-qr must not expose internal error message');
  assert.equal(serverSrc.includes('res.status(500).json({ error: "فشل توليد رموز QR للقسم: " +'), false, '/api/share/generate-qr-batch must not expose internal error message');

  // 3. Limiter memory bounds & sameOriginGuard multi-hop proxy + Referer check
  assert.ok(serverSrc.includes('const MAX_RATE_BUCKETS = 5000;') && serverSrc.includes('pruneBuckets(attempts, now);'), 'server attempt limiter must prune expired buckets and cap memory');
  assert.ok(standaloneSrc.includes('while (attempts.size >= 5000)') && standaloneSrc.includes('prune(now);'), 'standalone attempt limiter must prune expired buckets and cap memory');
  assert.ok(serverSrc.includes("const sourceHeader = req.get('origin') || req.get('referer');") && serverSrc.includes("rawHost.split(',')[0].trim()"), 'sameOriginGuard must check Referer fallback and split multi-hop X-Forwarded-Host');

  // 4. Quick Lock Screen reload persistence in public/app.js
  assert.ok(appSrc.includes("sessionStorage.setItem('prof_quick_lock_active', '1')"), 'lockScreenQuick must persist active lock state in sessionStorage');
  const unlockClearCount = (appSrc.match(/sessionStorage\.removeItem\('prof_quick_lock_active'\)/g) || []).length;
  assert.ok(unlockClearCount >= 3, `quick lock flag must be cleared on unlockScreenQuick, unlockViaGoogleReauth, and logout (found ${unlockClearCount})`);
  assert.ok(appSrc.includes("sessionStorage.getItem('prof_quick_lock_active') === '1' && hasUnlockMethod"), 'checkAuth must restore quick lock screen after reload');

  // 5. Prototype pollution defense on backup restore/import (functional test)
  const fnStart = appSrc.indexOf('function stripDangerousJsonKeys(value, depth = 0)');
  assert.ok(fnStart > 0, 'public/app.js must define stripDangerousJsonKeys');
  const fnEnd = appSrc.indexOf('window.stripDangerousJsonKeys = stripDangerousJsonKeys;', fnStart);
  const stripFn = new Function(`${appSrc.slice(fnStart, fnEnd)}; return stripDangerousJsonKeys;`)();
  const maliciousPayload = JSON.parse('{"classes":{"1AC":[]},"__proto__":{"polluted":true},"nested":{"constructor":{"prototype":{"evil":1}},"ok":42}}');
  const sanitized = stripFn(maliciousPayload);
  assert.equal(Object.prototype.hasOwnProperty.call(sanitized, '__proto__'), false, 'top-level __proto__ must be stripped');
  assert.equal(Object.prototype.hasOwnProperty.call(sanitized.nested, 'constructor'), false, 'nested constructor must be stripped');
  assert.equal(({}).polluted, undefined, 'Object.prototype must not be polluted');
  assert.equal(sanitized.nested.ok, 42, 'benign nested fields must be preserved');

  // 6. firebase-setup.js slice merge guard & escaped diagnostics/comparison HTML
  assert.ok(fbSrc.includes("const DANGEROUS_SLICE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);"), 'Firestore slice merge must block prototype pollution keys');
  assert.ok(fbSrc.includes('${escapeSyncHtml(r.label)}') && fbSrc.includes('${escapeSyncHtml(r.detail)}'), 'diagnostics banner must escape label and detail');
  assert.ok(fbSrc.includes("${escapeSyncHtml(localSummary ? localSummary.dateStr : 'غير محدد')}") && fbSrc.includes("${escapeSyncHtml(cloudSummary && cloudSummary.dateStr ? cloudSummary.dateStr : 'غير محدد')}"), 'Drive comparison modal must escape date strings');
});

test('Deep security audit round 3: ICS Content-Disposition sanitization, TRUST_PROXY header gating, cloud-sync push prototype stripping, and standalone parity', () => {
  const fbSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'firebase-setup.js'), 'utf8');
  const standaloneSrc = fs.readFileSync(path.join(process.cwd(), 'standalone-server.cjs'), 'utf8');

  assert.ok(
    serverSrc.includes("rawYear.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || '2026-2027'"),
    'ministerial ICS route must sanitize req.query.year before inserting into Content-Disposition'
  );
  assert.ok(
    serverSrc.includes('function isTrustedHttpsRequest(req: express.Request): boolean') &&
    serverSrc.includes('if (!TRUST_PROXY) return false;'),
    'server.ts must gate X-Forwarded-Proto trust behind TRUST_PROXY'
  );
  assert.ok(
    serverSrc.includes("(TRUST_PROXY ? req.get('x-forwarded-host') : '') || req.get('host')") &&
    serverSrc.includes("(TRUST_PROXY ? (req.headers['x-forwarded-host'] as string) : '') || req.headers.host"),
    'sameOriginGuard and WebSocket CSWSH guard must trust X-Forwarded-Host only when TRUST_PROXY is enabled'
  );
  assert.ok(
    serverSrc.includes('stripDangerousKeysDeep(typeof appData === \'string\' ? JSON.parse(appData) : appData)'),
    '/api/cloud-sync/push must strip __proto__/constructor/prototype keys'
  );
  assert.ok(
    standaloneSrc.includes("if (!pathname.startsWith('/api/'))") &&
    standaloneSrc.includes('const tmpBackup = `${targetBackup}.tmp`;') &&
    standaloneSrc.includes('fs.renameSync(tmpBackup, targetBackup);'),
    'standalone-server.cjs must disable wildcard CORS on all /api/* routes and write vault backups atomically'
  );
  assert.ok(
    /popup_unavailable[\s\S]{0,200},\s*isEmbeddedIframe\s*\)\);/.test(fbSrc),
    'firebase-setup.js popup fallback must pass isEmbeddedIframe so standalone tabs do not show the iframe-only link'
  );
});

test('Audit round 4: root markdown docs blocked, SW precache versions match index.html, and whiteboard dropdown lazy proxies exist', () => {
  const htmlSrc = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf8');
  const swSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'sw.js'), 'utf8');
  const lazySrc = fs.readFileSync(path.join(process.cwd(), 'public', 'lazy-cdn-loader.js'), 'utf8');

  // 1. Root markdown files blocked by INTERNAL_PATH_RE
  const reLine = serverSrc.match(/const INTERNAL_PATH_RE = (\/.*\/i);/);
  assert.ok(reLine, 'INTERNAL_PATH_RE must exist in server.ts');
  const internalRe = new Function(`return ${reLine[1]};`)();
  assert.equal(internalRe.test('/walkthrough.md'), true, '/walkthrough.md must be blocked');
  assert.equal(internalRe.test('/SECURITY.md'), true, '/SECURITY.md must be blocked');
  assert.equal(internalRe.test('/README.md'), true, '/README.md must be blocked');

  // 2. Service Worker STATIC_ASSETS query strings match index.html
  const htmlVersions = new Map();
  for (const m of htmlSrc.matchAll(/(?:src|href)="(\/[^"?#]+)(\?[^"]*)?"/g)) {
    htmlVersions.set(m[1], m[2] || '');
  }
  const swAssets = [...swSrc.matchAll(/^\s*'(\/[^']+)'/gm)].map((m) => m[1]);
  const mismatches = [];
  for (const asset of swAssets) {
    if (asset === '/') continue;
    const [base, qs] = asset.split('?');
    const fullQs = qs ? '?' + qs : '';
    if (htmlVersions.has(base) && htmlVersions.get(base) !== fullQs) {
      mismatches.push(`${base}: sw=${fullQs} vs html=${htmlVersions.get(base)}`);
    }
  }
  assert.deepEqual(mismatches, [], `SW STATIC_ASSETS must match index.html query versions: ${mismatches.join(', ')}`);

  // 3. Whiteboard top toolbar dropdown proxies registered in lazy-cdn-loader.js
  assert.ok(lazySrc.includes("'toggleWbTopDropdown'"), 'lazy-cdn-loader.js must proxy toggleWbTopDropdown');
  assert.ok(lazySrc.includes("'closeAllWbTopDropdowns'"), 'lazy-cdn-loader.js must proxy closeAllWbTopDropdowns');
});

test('Sprint 1 hardening: no personal screenshots, safe PDF filename, KaTeX trust:false, Electron IPC guard, Capacitor & SW v5.1.5 parity', () => {
  const cwd = process.cwd();
  const aistudioDir = path.join(cwd, 'public', 'assets', 'aistudio');

  // 1. Removed private screenshots must not exist in public/
  for (const img of ['image_05c1b6fc.png', 'image_0d52c256.png', 'image_285465a4.png']) {
    assert.equal(fs.existsSync(path.join(aistudioDir, img)), false, `${img} must be deleted from public/assets/aistudio/`);
  }

  // 2. Unused root TTF fonts must be removed
  for (const font of ['Caveat.ttf', 'Cinzel.ttf', 'GreatVibes-Regular.ttf']) {
    assert.equal(fs.existsSync(path.join(cwd, font)), false, `${font} must be removed from repo root`);
  }

  // 3. Official guidelines PDF must use clean ASCII filename and zero references to old corrupted filename
  assert.equal(fs.existsSync(path.join(aistudioDir, 'orientations_pedagogiques_math_2007.pdf')), true, 'Renamed PDF must exist');
  assert.equal(fs.existsSync(path.join(aistudioDir, '_____________________________________________________3a655c1c.pdf')), false, 'Old corrupted PDF filename must be gone');
  for (const rel of ['index.html', 'public/ministerial-decrees-library.js', 'public/resources.js', 'public/secondary-math-curriculum.js', 'src/Analysis.tsx', 'src/DashboardView.tsx']) {
    const content = fs.readFileSync(path.join(cwd, rel), 'utf8');
    assert.equal(content.includes('3a655c1c.pdf'), false, `${rel} must not reference old corrupted PDF name`);
  }

  // 4. KaTeX trust must be disabled (XSS prevention)
  const latexSrc = fs.readFileSync(path.join(cwd, 'public', 'latex-math-engine.js'), 'utf8');
  assert.equal(/trust\s*:\s*true/.test(latexSrc), false, 'latex-math-engine.js must not enable KaTeX trust: true');
  assert.ok(/trust\s*:\s*false/.test(latexSrc), 'latex-math-engine.js must explicitly set KaTeX trust: false');

  // 5. Electron IPC handlers must verify senderFrame, enforce size cap, and restrict save dialog to JSON
  const electronSrc = fs.readFileSync(path.join(cwd, 'electron', 'main.cjs'), 'utf8');
  assert.ok(electronSrc.includes('function isTrustedIpcSender(event)'), 'electron/main.cjs must define isTrustedIpcSender');
  assert.ok(electronSrc.includes('MAX_BACKUP_FILE_BYTES'), 'electron/main.cjs must enforce backup size cap');
  assert.equal(electronSrc.includes("extensions: ['*']"), false, 'electron/main.cjs backup dialogs must not allow wildcard * extension');

  // 6. Capacitor TS/JSON SplashScreen parity & SW v5.1.5 + lazy-cdn-loader v3.9.2
  const capTs = fs.readFileSync(path.join(cwd, 'capacitor.config.ts'), 'utf8');
  const swSrc = fs.readFileSync(path.join(cwd, 'public', 'sw.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(cwd, 'index.html'), 'utf8');
  assert.ok(capTs.includes('SplashScreen') && capTs.includes('launchShowDuration: 1500'), 'capacitor.config.ts must include SplashScreen plugin');
  assert.equal(fs.existsSync(path.join(cwd, 'capacitor.config.json')), false, 'duplicate capacitor.config.json must be removed');
  assert.ok(/const CACHE_NAME = 'prof-digital-v5\.(?:1\.[5-9]|2\.[0-9])'/.test(swSrc), 'sw.js CACHE_NAME must be >= v5.1.5');
  assert.ok(swSrc.includes("'/lazy-cdn-loader.js?v=3.9.2'") && htmlSrc.includes('src="/lazy-cdn-loader.js?v=3.9.2"'), 'lazy-cdn-loader.js must be bumped to v3.9.2 in both index.html and sw.js');
});

test('Production bundle safety: vite is dynamically imported in dev only and missing static assets return 404 in dev mode', () => {
  assert.equal(/^\s*import\s+.*from\s+["']vite["']/m.test(serverSrc), false, 'server.ts must not statically import vite at top level because vite is a devDependency');
  assert.ok(serverSrc.includes('await import("vite")'), 'server.ts must lazily import vite inside the non-production branch');
  assert.ok(serverSrc.includes('!inPublic.startsWith(publicRoot) || !fs.existsSync(inPublic)'), 'server.ts dev mode must return 404 for missing static assets instead of SPA HTML fallback');
});



