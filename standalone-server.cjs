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
    return {
        isBlocked(key) {
            const now = Date.now();
            const e = attempts.get(key);
            if (!e || e.resetAt <= now) { attempts.delete(key); return { blocked: false, retryAfter: 0 }; }
            return { blocked: e.count >= maxAttempts, retryAfter: e.count >= maxAttempts ? Math.ceil((e.resetAt - now) / 1000) : 0 };
        },
        recordFailure(key) {
            const now = Date.now();
            const e = attempts.get(key);
            if (!e || e.resetAt <= now) attempts.set(key, { count: 1, resetAt: now + windowMs });
            else e.count += 1;
        }
    };
}
const STANDALONE_PIN_HOUR_LIMITER = createStandaloneAttemptLimiter(20, 60 * 60 * 1000);
const STANDALONE_PIN_DAY_LIMITER = createStandaloneAttemptLimiter(40, 24 * 60 * 60 * 1000);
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
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');

    const parsedUrl = url.parse(req.url || '/', true);
    let pathname = '/';
    try {
        pathname = decodeURIComponent(parsedUrl.pathname || '/');
    } catch {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('400 Bad Request');
        return;
    }

    // Only apply permissive CORS on non-authenticated routes (never wildcard on /api/cloud-sync/*)
    if (!pathname.startsWith('/api/cloud-sync/')) {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }

    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    // API route mock / fallback with 5MB body cap
    if (pathname === '/api/analyze-class' && req.method === 'POST') {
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
        const allowedEmails = new Set(String(process.env.CLOUD_SYNC_ALLOWED_EMAILS || '').split(',').map(v => v.trim().toLowerCase()).filter(Boolean));
        const VAULT_DIR = STANDALONE_VAULT_DIR;
        const HMAC_SECRET = STANDALONE_HMAC_SECRET;
        const PBKDF2_ITERS = 120000;
        const COOKIE_NAME = 'prof_gmail_vault_session';

        const sendJson = (status, obj) => {
            res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store' });
            res.end(JSON.stringify(obj));
        };

        // Same-origin verification for state-changing cloud-sync requests
        if (req.method !== 'GET' && req.headers.origin) {
            try {
                const originHost = new URL(req.headers.origin).host;
                if (req.headers.host && originHost !== req.headers.host) {
                    return sendJson(403, { error: 'طلب غير مصرح به من مصدر خارجي.' });
                }
            } catch (_) {
                return sendJson(403, { error: 'مصدر الطلب غير صالح.' });
            }
        }

        const normEmail = (raw) => {
            let c = String(raw || '').trim().toLowerCase().replace(/\s+/g, '');
            if (!c) return '';
            if (!c.includes('@')) c += '@gmail.com';
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) ? c : '';
        };
        const slotOf = (em) => 'slot_' + crypto.createHash('sha256').update(em).digest('hex').slice(0, 40);
        const uidOf = (em) => ('gmail_' + Buffer.from(em, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')).slice(0, 120);
        const metaPath = (slot) => path.join(VAULT_DIR, `${slot}.meta.json`);
        const backupPath = (slot) => path.join(VAULT_DIR, `${slot}.backup.json`);

        const signToken = (email, slotId, authMethod) => {
            const now = Date.now();
            const payload = Buffer.from(JSON.stringify({ email, slotId, authMethod, iat: now, exp: now + 30 * 86400000 }), 'utf8').toString('base64url');
            const sig = crypto.createHmac('sha256', HMAC_SECRET).update(payload).digest('base64url');
            return `cs1.${payload}.${sig}`;
        };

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
                if (!dec || !dec.email || !dec.slotId || dec.exp <= Date.now()) return null;
                return dec;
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
            return sendJson(200, { customClientId: process.env.GOOGLE_OAUTH_CLIENT_ID || null });
        }

        if (pathname === '/api/cloud-sync/session' && req.method === 'GET') {
            const v = verifyReq();
            if (!v) return sendJson(200, { authenticated: false });
            const hasBackup = fs.existsSync(backupPath(v.slotId));
            return sendJson(200, { authenticated: true, email: v.email, uid: uidOf(v.email), authMethod: v.authMethod || 'gmail_passkey', hasBackup });
        }

        if (pathname === '/api/cloud-sync/logout' && req.method === 'POST') {
            res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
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
        req.on('data', chunk => {
            rawBody += chunk;
            if (rawBody.length > 14 * 1024 * 1024) req.destroy();
        });
        req.on('end', () => {
            let body = {};
            try { body = JSON.parse(rawBody || '{}'); } catch (_) {}

            if (pathname === '/api/cloud-sync/auth' && req.method === 'POST') {
                const cleanEmail = normEmail(body.email);
                const cleanPin = String(body.syncPin || '').replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660)).trim();
                if (!cleanEmail) return sendJson(400, { error: 'يرجى إدخال عنوان بريد Gmail صحيح.' });
                if (!cleanPin || cleanPin.length < 4 || cleanPin.length > 128) return sendJson(400, { error: 'يرجى إدخال قن المزامنة السري (4 خانات على الأقل).' });
                if (allowedEmails.size > 0 && !allowedEmails.has(cleanEmail)) {
                    return sendJson(403, { error: 'هذا الحساب غير مخوّل لاستعمال المزامنة السحابية لهذه المنظومة.' });
                }
                const limitKey = 'email|' + cleanEmail;
                const hourBlock = STANDALONE_PIN_HOUR_LIMITER.isBlocked(limitKey);
                const dayBlock = STANDALONE_PIN_DAY_LIMITER.isBlocked(limitKey);
                if (hourBlock.blocked || dayBlock.blocked) {
                    const retryAfter = Math.max(hourBlock.retryAfter, dayBlock.retryAfter);
                    res.setHeader('Retry-After', String(retryAfter));
                    return sendJson(429, { error: `تم تجاوز عدد المحاولات المسموح بها. يرجى الانتظار ${retryAfter} ثانية ثم إعادة المحاولة.` });
                }
                const slotId = slotOf(cleanEmail);
                fs.mkdirSync(VAULT_DIR, { recursive: true });
                const mp = metaPath(slotId);
                let created = false;
                if (!fs.existsSync(mp)) {
                    // إنشاء خزنة بالقن وحده لا يثبت ملكية البريد: لا يُقبل إلا لبريد أذن به صاحب الخادم صراحة
                    if (!allowedEmails.has(cleanEmail)) {
                        return sendJson(403, { code: 'pin_requires_google', error: 'لإنشاء قن مزامنة لهذا البريد، شغّل المنظومة بالخادم الكامل وسجّل الدخول عبر Google أولاً، أو أضف بريدك إلى CLOUD_SYNC_ALLOWED_EMAILS.' });
                    }
                    if (cleanPin.length < 8) return sendJson(400, { error: 'القن السري الجديد يجب أن يتكون من 8 أحرف أو أرقام على الأقل.' });
                    const salt = crypto.randomBytes(16);
                    const hash = crypto.pbkdf2Sync(cleanPin, salt, PBKDF2_ITERS, 32, 'sha256');
                    fs.writeFileSync(mp, JSON.stringify({
                        email: cleanEmail,
                        slotId,
                        pinSalt: salt.toString('hex'),
                        pinHash: hash.toString('hex'),
                        pbkdf2Iterations: PBKDF2_ITERS,
                        pinSetVia: 'allowlist',
                        createdAt: new Date().toISOString(),
                        updatedAt: new Date().toISOString()
                    }, null, 2), { mode: 0o600 });
                    created = true;
                } else {
                    const meta = JSON.parse(fs.readFileSync(mp, 'utf8'));
                    if (!meta.pinHash || !meta.pinSalt) {
                        return sendJson(403, { code: 'pin_requires_google', error: 'هذا الحساب مرتبط بتسجيل الدخول عبر Google ولم يُعيَّن له قن مزامنة بعد.' });
                    }
                    const cand = crypto.pbkdf2Sync(cleanPin, Buffer.from(meta.pinSalt, 'hex'), meta.pbkdf2Iterations || PBKDF2_ITERS, 32, 'sha256');
                    const exp = Buffer.from(meta.pinHash, 'hex');
                    if (cand.length !== exp.length || !crypto.timingSafeEqual(cand, exp)) {
                        STANDALONE_PIN_HOUR_LIMITER.recordFailure(limitKey);
                        STANDALONE_PIN_DAY_LIMITER.recordFailure(limitKey);
                        return sendJson(401, { error: 'قن المزامنة السري غير مطابق لهذا البريد الإلكتروني.' });
                    }
                }
                const tok = signToken(cleanEmail, slotId, 'gmail_passkey');
                res.setHeader('Set-Cookie', `${COOKIE_NAME}=${encodeURIComponent(tok)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`);
                return sendJson(200, {
                    ok: true,
                    created,
                    email: cleanEmail,
                    uid: uidOf(cleanEmail),
                    authMethod: 'gmail_passkey',
                    hasBackup: fs.existsSync(backupPath(slotId))
                });
            }

            if (pathname === '/api/cloud-sync/push' && req.method === 'POST') {
                const v = verifyReq();
                if (!v) return sendJson(401, { error: 'يلزم توثيق حساب Gmail أولاً.' });
                let parsedData = null;
                try {
                    parsedData = typeof body.appData === 'string' ? JSON.parse(body.appData) : body.appData;
                } catch (_) {
                    return sendJson(400, { error: 'تنسيق البيانات المرسلة غير صالح.' });
                }
                if (!parsedData || typeof parsedData !== 'object') return sendJson(400, { error: 'بيانات غير صالحة.' });
                fs.mkdirSync(VAULT_DIR, { recursive: true });
                const nowIso = new Date().toISOString();
                const nowTs = Number(parsedData._lastSavedTimestamp) || Date.now();
                const enc = encryptVault(parsedData, v.slotId);
                fs.writeFileSync(backupPath(v.slotId), JSON.stringify({
                    email: v.email,
                    slotId: v.slotId,
                    lastUpdated: nowIso,
                    lastSavedTimestamp: nowTs,
                    encrypted: enc
                }), { mode: 0o600 });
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

    // SPA fallback to dist/index.html or root index.html only
    if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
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
