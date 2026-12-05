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

test('Gmail cloud-sync auth checks token audience and blocks PIN takeover', () => {
  assert.ok(serverSrc.includes('await verifyGoogleAccessTokenAudience(googleAccessToken)'), 'Google token audience (aud/azp) must be verified');
  assert.ok(serverSrc.includes("gInfo?.email_verified !== true"), 'email_verified must be explicitly true');
  assert.ok(serverSrc.includes('vaultAlreadyClaimed && (!existingMeta || !existingMeta.pinHash'), 'PIN path must not claim an existing PIN-less account');
  assert.ok(serverSrc.includes('cloudSyncPerEmailAttemptLimiter.recordFailure(emailLimiterKey)'), 'per-email PIN attempt limiter must record failures');
});
