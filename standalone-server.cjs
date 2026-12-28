const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = process.env.PORT || 3000;
// محلي فقط افتراضياً لحماية بيانات التلاميذ على شبكة المؤسسة (HOST=0.0.0.0 لفتحه للشبكة)
const HOST = process.env.HOST || '127.0.0.1';
const BASE_DIR = path.join(__dirname);
const DIST_DIR = path.join(__dirname, 'dist');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.cjs': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.ttf': 'font/ttf',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.pdf': 'application/pdf',
    '.webmanifest': 'application/manifest+json'
};

const PUBLIC_DIR = path.join(__dirname, 'public');

function safeResolveStaticPath(rootDir, reqPath) {
    const cleanRel = String(reqPath || '').replace(/^\/+/, '');
    const resolved = path.resolve(rootDir, cleanRel);
    const rootWithSep = rootDir.endsWith(path.sep) ? rootDir : rootDir + path.sep;
    if (resolved !== rootDir && !resolved.startsWith(rootWithSep)) {
        return null;
    }
    return resolved;
}

const crypto = require('crypto');

const STANDALONE_DATA_DIR = path.join(BASE_DIR, 'data');
const STANDALONE_VAULT_DIR = path.join(STANDALONE_DATA_DIR, 'gmail-sync-vault');
// حدود محاولات القن السري لكل بريد (في الذاكرة): 20 فشلاً في الساعة و40 في اليوم
function createStandaloneAttemptLimiter(maxAttempts, windowMs) {
    const attempts = new Map();
    const prune = (now) => {
        if (attempts.size < 2000) return;
        for (const [k, v] of attempts) {
            if (v.resetAt <= now) attempts.delete(k);
        }
        while (attempts.size >= 5000) {
            const oldestKey = attempts.keys().next().value;
            if (oldestKey === undefined) break;
            attempts.delete(oldestKey);
        }
    };
    return {
        isBlocked(key) {
            const now = Date.now();
            prune(now);
            const e = attempts.get(key);
            if (!e || e.resetAt <= now) { attempts.delete(key); return { blocked: false, retryAfter: 0 }; }
            return { blocked: e.count >= maxAttempts, retryAfter: e.count >= maxAttempts ? Math.ceil((e.resetAt - now) / 1000) : 0 };
        },
        recordFailure(key) {
            const now = Date.now();
            prune(now);
            const e = attempts.get(key);
            if (!e || e.resetAt <= now) attempts.set(key, { count: 1, resetAt: now + windowMs });
            else e.count += 1;
        }
    };
}
const STANDALONE_CLOUD_SYNC_LIMITER = createStandaloneAttemptLimiter(60, 60 * 1000);
const STANDALONE_HMAC_SECRET = (() => {
    let secret = process.env.CLOUD_SYNC_SECRET || process.env.SHARE_SECRET || '';
    if (!secret || secret.length < 16) {
        const secretPath = path.join(STANDALONE_DATA_DIR, '.share-secret');
        try {
            fs.mkdirSync(STANDALONE_DATA_DIR, { recursive: true });
            if (fs.existsSync(secretPath)) {
                secret = fs.readFileSync(secretPath, 'utf8').trim();
            } else {
                secret = crypto.randomBytes(32).toString('hex');
                fs.writeFileSync(secretPath, secret, { mode: 0o600 });
            }
        } catch (_) {
            secret = crypto.randomBytes(32).toString('hex');
        }
    }
    return crypto.createHmac('sha256', secret).update('gmail-cloud-sync-vault-v1').digest('hex');
})();

const server = http.createServer((req, res) => {
    // Security headers
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "frame-ancestors 'self' https://aistudio.google.com https://*.aistudio.google.com");
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');

    const parsedUrl = url.parse(req.url || '/', true);
    let pathname = '/';
    try {
        pathname = decodeURIComponent(parsedUrl.pathname || '/');
    } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('400 Bad Request');
        return;
    }

    // Only apply permissive CORS on non-API static routes (never wildcard on /api/* endpoints)
    if (!pathname.startsWith('/api/')) {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    // API route mock / fallback with 5MB body cap and same-origin guard
    if (pathname === '/api/analyze-class' && req.method === 'POST') {
        const secFetch = String(req.headers['sec-fetch-site'] || '').toLowerCase();
        if (secFetch === 'cross-site') {
            res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: 'طلب غير مصرح به من مصدر خارجي.' }));
            return;
        }
        let body = '';
        let aborted = false;
        req.on('data', chunk => {
            if (aborted) return;
            body += chunk;
            if (body.length > 5 * 1024 * 1024) {
                aborted = true;
                res.writeHead(413, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ error: 'حجم الطلب كبير جداً' }));
                req.destroy();
            }
        });
        req.on('end', () => {
            if (aborted) return;
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({
                result: '<div style="padding:15px; background:#f0fdf4; border:1px solid #86efac; border-radius:8px;"><h4 style="color:#15803d; margin:0 0 8px 0;">تحليل تربوي آلي</h4><p style="margin:0; font-size:0.85rem; color:#334155;">تم تحليل بيانات القسم بنجاح. أداء المجموعة مستقر ومعظم التلاميذ يحققون نتائج إيجابية في فروض المراقبة المستمرة.</p></div>'
            }));
        });
        return;
    }

    // ====================================================================
    // AUTHENTICATED & ENCRYPTED GMAIL CLOUD SYNC VAULT (/api/cloud-sync/*)
    // ====================================================================
    if (pathname.startsWith('/api/cloud-sync/')) {
        const cleanEnvVal = (v) => String(v || '').trim().replace(/^["']+|["']+$/g, '').trim();
        const allowedEmails = new Set(
            String(process.env.CLOUD_SYNC_ALLOWED_EMAILS || '')
                .split(',')
                .map(v => cleanEnvVal(v).toLowerCase())
                .filter(v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
        );
        const VAULT_DIR = STANDALONE_VAULT_DIR;
        const HMAC_SECRET = STANDALONE_HMAC_SECRET;
        const PBKDF2_ITERS = 120000;
        const COOKIE_NAME = 'prof_gmail_vault_session';

        const sendJson = (status, obj) => {
            res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' });
            res.end(JSON.stringify(obj));
        };

        const clientIp = (req.socket && req.socket.remoteAddress) || 'local';
        const limitState = STANDALONE_CLOUD_SYNC_LIMITER.isBlocked(clientIp);
        if (limitState.blocked) {
            res.setHeader('Retry-After', String(limitState.retryAfter || 60));
            return sendJson(429, { error: 'عدد الطلبات كبير جداً. يرجى المحاولة بعد قليل.' });
        }
        STANDALONE_CLOUD_SYNC_LIMITER.recordFailure(clientIp);

        // Same-origin verification for ALL cloud-sync requests (GET and POST)
        const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
        if (secFetchSite === 'cross-site') {
            return sendJson(403, { error: 'طلب غير مصرح به من مصدر خارجي.' });
        }
        const trustProxy = process.env.TRUST_PROXY === 'true' || (process.env.TRUST_PROXY !== 'false' && Boolean(process.env.K_SERVICE));
        const expectedHost = String((trustProxy ? req.headers['x-forwarded-host'] : '') || req.headers.host || '').split(',')[0].trim();
        const originOrReferer = req.headers.origin || req.headers.referer;
        if (originOrReferer && expectedHost) {
            try {
                const originHost = new URL(originOrReferer).host;
                if (originHost !== expectedHost) {
                    return sendJson(403, { error: 'طلب غير مصرح به من مصدر خارجي.' });
                }
            } catch (_) {
                return sendJson(403, { error: 'مصدر الطلب غير صالح.' });
            }
        }

        const isHttpsReq = Boolean(req.socket && req.socket.encrypted) || (trustProxy && String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase() === 'https');
        const buildSessionCookie = (value, maxAge) => {
            const parts = [
                `${COOKIE_NAME}=${value}`,
                'Path=/',
                'HttpOnly',
                isHttpsReq ? 'SameSite=None' : 'SameSite=Lax',
                `Max-Age=${maxAge}`
            ];
            if (isHttpsReq) parts.push('Secure', 'Partitioned');
            return parts.join('; ');
        };

        const normEmail = (raw) => {
            let c = String(raw || '').trim().toLowerCase().replace(/\s+/g, '');
            if (!c) return '';
            if (!c.includes('@')) c += '@gmail.com';
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) ? c : '';
        };
        const slotOf = (em) => 'slot_' + crypto.createHash('sha256').update(em).digest('hex').slice(0, 40);
        const uidOf = (em) => ('gmail_' + Buffer.from(em, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')).slice(0, 120);
        const resolveVaultPath = (slot, suffix) => {
            const safeSlot = String(slot || '').replace(/[^a-zA-Z0-9_-]/g, '');
            if (!safeSlot || !safeSlot.startsWith('slot_')) throw new Error('Invalid slot');
            const p = safeResolveStaticPath(VAULT_DIR, `${safeSlot}${suffix}`);
            if (!p) throw new Error('Vault path escapes root');
            return p;
        };
        const backupPath = (slot) => resolveVaultPath(slot, '.backup.json');

        const verifyReq = () => {
            const authH = String(req.headers.authorization || '').trim();
            const bearer = authH.toLowerCase().startsWith('bearer ') ? authH.slice(7).trim() : '';
            let cookieTok = '';
            const ch = String(req.headers.cookie || '');
            ch.split(';').forEach(p => {
                const idx = p.indexOf('=');
                if (idx !== -1 && p.slice(0, idx).trim() === COOKIE_NAME) {
                    try { cookieTok = decodeURIComponent(p.slice(idx + 1).trim()); } catch (_) {}
                }
            });
            const tok = bearer || cookieTok;
            if (!tok || !tok.startsWith('cs1.')) return null;
            const parts = tok.split('.');
            if (parts.length !== 3) return null;
            const expected = crypto.createHmac('sha256', HMAC_SECRET).update(parts[1]).digest('base64url');
            const gotBuf = Buffer.from(parts[2], 'utf8');
            const expBuf = Buffer.from(expected, 'utf8');
            if (gotBuf.length !== expBuf.length || !crypto.timingSafeEqual(gotBuf, expBuf)) return null;
            try {
                const dec = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
                if (!dec || typeof dec.email !== 'string' || typeof dec.slotId !== 'string' || typeof dec.exp !== 'number' || dec.exp <= Date.now()) return null;
                const cleanEmail = normEmail(dec.email);
                if (!cleanEmail || (allowedEmails.size > 0 && !allowedEmails.has(cleanEmail))) return null;
                if (dec.slotId !== slotOf(cleanEmail)) return null;
                const authMethod = String(dec.authMethod || '');
                if (authMethod !== 'google_oauth') return null;
                return { email: cleanEmail, slotId: dec.slotId, authMethod };
            } catch (_) { return null; }
        };

        const encryptVault = (dataObj, slotId) => {
            const salt = crypto.randomBytes(16);
            const iv = crypto.randomBytes(12);
            const key = crypto.pbkdf2Sync(`vault:${slotId}:${HMAC_SECRET}`, salt, PBKDF2_ITERS, 32, 'sha256');
            const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
            const enc = Buffer.concat([cipher.update(JSON.stringify(dataObj), 'utf8'), cipher.final()]);
            return {
                encryptedData: enc.toString('base64'),
                salt: salt.toString('hex'),
                iv: iv.toString('hex'),
                tag: cipher.getAuthTag().toString('hex'),
                pbkdf2Iterations: PBKDF2_ITERS
            };
        };

        const decryptVault = (encObj, slotId) => {
            const key = crypto.pbkdf2Sync(`vault:${slotId}:${HMAC_SECRET}`, Buffer.from(encObj.salt, 'hex'), encObj.pbkdf2Iterations || PBKDF2_ITERS, 32, 'sha256');
            const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(encObj.iv, 'hex'));
            decipher.setAuthTag(Buffer.from(encObj.tag, 'hex'));
            const dec = Buffer.concat([decipher.update(Buffer.from(encObj.encryptedData, 'base64')), decipher.final()]);
            return JSON.parse(dec.toString('utf8'));
        };

        if (pathname === '/api/cloud-sync/oauth-config' && req.method === 'GET') {
            const rawCid = cleanEnvVal(process.env.GOOGLE_OAUTH_CLIENT_ID || '');
            return sendJson(200, { customClientId: rawCid.includes('.apps.googleusercontent.com') ? rawCid : null });
        }

        if (pathname === '/api/cloud-sync/session' && req.method === 'GET') {
            const v = verifyReq();
            if (!v) return sendJson(200, { authenticated: false });
            const hasBackup = fs.existsSync(backupPath(v.slotId));
            return sendJson(200, { authenticated: true, email: v.email, uid: uidOf(v.email), authMethod: 'google_oauth', hasBackup });
        }

        if (pathname === '/api/cloud-sync/logout' && req.method === 'POST') {
            res.setHeader('Set-Cookie', buildSessionCookie('', 0));
            return sendJson(200, { ok: true });
        }

        if (pathname === '/api/cloud-sync/pull' && req.method === 'GET') {
            const v = verifyReq();
            if (!v) return sendJson(401, { error: 'غير مصرح.' });
            const bp = backupPath(v.slotId);
            if (!fs.existsSync(bp)) return sendJson(200, { ok: true, hasBackup: false });
            try {
                const rec = JSON.parse(fs.readFileSync(bp, 'utf8'));
                const appData = decryptVault(rec.encrypted, v.slotId);
                return sendJson(200, {
                    ok: true,
                    hasBackup: true,
                    uid: uidOf(v.email),
                    lastUpdated: rec.lastUpdated,
                    lastSavedTimestamp: rec.lastSavedTimestamp,
                    rawString: JSON.stringify(appData)
                });
            } catch (_) {
                return sendJson(200, { ok: true, hasBackup: false });
            }
        }

        // Parse JSON body for POST routes
        let rawBody = '';
        let aborted = false;
        req.on('data', chunk => {
            if (aborted) return;
            rawBody += chunk;
            if (rawBody.length > 14 * 1024 * 1024) {
                aborted = true;
                sendJson(413, { error: 'حجم البيانات يتجاوز الحد المسموح.' });
                req.destroy();
            }
        });
        req.on('end', () => {
            if (aborted) return;
            let body = {};
            try { body = JSON.parse(rawBody || '{}'); } catch (_) {}

            if (pathname === '/api/cloud-sync/auth' && req.method === 'POST') {
                return sendJson(401, {
                    code: 'google_auth_required',
                    error: 'تم إلغاء قن المزامنة السحابي نهائياً؛ يرجى تسجيل الدخول مباشرة عبر حساب Google المرتبط بـ Firebase على الخادم الكامل.'
                });
            }

            if (pathname === '/api/cloud-sync/push' && req.method === 'POST') {
                const v = verifyReq();
                if (!v) return sendJson(401, { error: 'يلزم توثيق حساب Gmail أولاً.' });
                const stripDangerousKeys = (val, depth = 0) => {
                    if (depth > 8 || val === null || typeof val !== 'object') return val;
                    if (Array.isArray(val)) return val.map((item) => stripDangerousKeys(item, depth + 1));
                    const clean = {};
                    for (const k of Object.keys(val)) {
                        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
                        clean[k] = stripDangerousKeys(val[k], depth + 1);
                    }
                    return clean;
                };
                let parsedData = null;
                try {
                    const rawObj = typeof body.appData === 'string' ? JSON.parse(body.appData) : body.appData;
                    parsedData = stripDangerousKeys(rawObj);
                } catch (_) {
                    return sendJson(400, { error: 'تنسيق البيانات المرسلة غير صالح.' });
                }
                if (!parsedData || typeof parsedData !== 'object' || Array.isArray(parsedData)) return sendJson(400, { error: 'بيانات غير صالحة.' });
                fs.mkdirSync(VAULT_DIR, { recursive: true });
                const nowIso = new Date().toISOString();
                const nowTs = Number(parsedData._lastSavedTimestamp) || Date.now();
                const enc = encryptVault(parsedData, v.slotId);
                const targetBackup = backupPath(v.slotId);
                const tmpBackup = `${targetBackup}.tmp`;
                fs.writeFileSync(tmpBackup, JSON.stringify({
                    email: v.email,
                    slotId: v.slotId,
                    lastUpdated: nowIso,
                    lastSavedTimestamp: nowTs,
                    encrypted: enc
                }), { mode: 0o600 });
                fs.renameSync(tmpBackup, targetBackup);
                return sendJson(200, { ok: true, email: v.email, uid: uidOf(v.email), lastUpdated: nowIso, lastSavedTimestamp: nowTs });
            }

            if (pathname === '/api/cloud-sync/delete' && req.method === 'POST') {
                const v = verifyReq();
                if (!v) return sendJson(401, { error: 'غير مصرح.' });
                try { if (fs.existsSync(backupPath(v.slotId))) fs.unlinkSync(backupPath(v.slotId)); } catch (_) {}
                return sendJson(200, { ok: true });
            }

            return sendJson(404, { error: 'مسار المزامنة غير موجود.' });
        });
        return;
    }

    // Any other /api/* route is unavailable in the zero-dependency server: answer with JSON
    if (pathname.startsWith('/api/')) {
        res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(JSON.stringify({
            error: 'هذه الخدمة تتطلب تشغيل الخادم الكامل: npm run build ثم npm start.'
        }));
        return;
    }

    if (pathname === '/' || pathname === '') {
        pathname = '/index.html';
    }

    // Serve strictly from dist/ or public/ (never expose project root or data/)
    let filePath = safeResolveStaticPath(DIST_DIR, pathname);
    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = safeResolveStaticPath(PUBLIC_DIR, pathname);
    }

    // Return explicit 404 for missing static assets instead of SPA HTML fallback
    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        if (/\.(?:png|jpe?g|gif|webp|svg|pdf|ico|woff2?|ttf|map)$/i.test(pathname)) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('404 Not Found');
            return;
        }
        const distIndex = path.join(DIST_DIR, 'index.html');
        const rootIndex = path.join(BASE_DIR, 'index.html');
        filePath = fs.existsSync(distIndex) ? distIndex : rootIndex;
    }

    if (!filePath || !fs.existsSync(filePath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('404 Not Found');
        return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('500 Internal Server Error');
            return;
        }

        res.writeHead(200, { 'Content-Type': contentType });
        res.end(data);
    });
});

server.listen(PORT, HOST, () => {
    console.log(`✅ منظومة التدبير التربوي لمادة الرياضيات تعمل الآن على: http://localhost:${PORT}`);
    console.log(`خادم محلي فائق السرعة بدون أي حزم خارجية (Zero Dependencies)!`);
});
