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

test('Gmail cloud-sync auth checks token audience and blocks PIN takeover', () => {
  assert.ok(serverSrc.includes('await verifyGoogleAccessTokenAudience(googleAccessToken)'), 'Google token audience (aud/azp) must be verified');
  assert.ok(serverSrc.includes("gInfo?.email_verified !== true"), 'email_verified must be explicitly true');
  assert.ok(serverSrc.includes('vaultAlreadyClaimed && (!existingMeta || !existingMeta.pinHash'), 'PIN path must not claim an existing PIN-less account');
  assert.ok(serverSrc.includes('cloudSyncPerEmailAttemptLimiter.recordFailure(emailLimiterKey)'), 'per-email PIN attempt limiter must record failures');
});

test('Gmail cloud-sync vault: no PIN-only claim, long new PINs, daily lockout, no token in the browser', () => {
  const fbSrc = fs.readFileSync(path.join(process.cwd(), 'public', 'firebase-setup.js'), 'utf8');
  const standaloneSrc = fs.readFileSync(path.join(process.cwd(), 'standalone-server.cjs'), 'utf8');
  assert.ok(serverSrc.includes("code: 'pin_requires_google'") && serverSrc.includes('if (!isCloudSyncEmailExplicitlyAllowed(cleanEmail))'), 'a new vault must not be created from a PIN alone');
  assert.ok(serverSrc.includes('existingMeta.pinHash && !existingMeta.pinSetVia'), 'a Google sign-in must drop a PIN set without proof of ownership');
  assert.ok(serverSrc.includes("app.post('/api/cloud-sync/set-pin'") && serverSrc.includes("verified.authMethod !== 'google_oauth'"), 'setting a PIN must require a Google-verified session');
  assert.ok(serverSrc.includes('CLOUD_SYNC_NEW_PIN_MIN_LENGTH = 8') && serverSrc.includes('cloudSyncPerEmailDailyLimiter.recordFailure(emailLimiterKey)'), 'new PINs need 8 characters and failures count against a daily limit');
  assert.ok(!/token: sessionToken/.test(serverSrc), 'the session token must stay in the HttpOnly cookie, not the JSON body');
  assert.ok(standaloneSrc.includes('STANDALONE_PIN_DAY_LIMITER.recordFailure(limitKey)') && standaloneSrc.includes("code: 'pin_requires_google'") && !/token: tok,/.test(standaloneSrc), 'the standalone server must apply the same vault rules');
  assert.ok(!fbSrc.includes("localStorage.setItem('prof_gmail_vault_bearer_token'") && !fbSrc.includes("setItem('prof_gmail_sync_passkey_hint'"), 'neither the session token nor the PIN may be stored in the browser');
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
});
