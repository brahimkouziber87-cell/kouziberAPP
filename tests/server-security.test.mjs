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
  for (const p of ['/data/.share-secret', '/data/gmail-sync-vault/x.meta.json', '/server.ts', '/package.json', '/tests/a.mjs', '/firestore.rules']) {
    assert.ok(re.test(p), `${p} must be blocked`);
  }
  for (const p of ['/', '/app.js', '/src/App.tsx', '/logo.svg', '/api/health', '/database-tools.js']) {
    assert.equal(re.test(p), false, `${p} must stay reachable`);
  }
  assert.ok(/fs:\s*\{\s*strict: true,/.test(serverSrc) && serverSrc.includes("'**/data/**'"), 'Vite fs must be restricted and deny data/');
});

test('Gmail cloud-sync auth checks token audience and blocks PIN takeover', () => {
  assert.ok(serverSrc.includes('await verifyGoogleAccessTokenAudience(googleAccessToken)'), 'Google token audience (aud/azp) must be verified');
  assert.ok(serverSrc.includes("gInfo?.email_verified !== true"), 'email_verified must be explicitly true');
  assert.ok(serverSrc.includes('vaultAlreadyClaimed && (!existingMeta || !existingMeta.pinHash'), 'PIN path must not claim an existing PIN-less account');
  assert.ok(serverSrc.includes('cloudSyncPerEmailAttemptLimiter.recordFailure(emailLimiterKey)'), 'per-email PIN attempt limiter must record failures');
});
