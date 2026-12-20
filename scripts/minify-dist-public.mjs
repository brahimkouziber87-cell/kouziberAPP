/**
 * تصغير ملفات dist/*.js وdist/style.css فقط عبر esbuild أثناء البناء،
 * مع إبقاء ملفات المصدر المقروءة داخل public/ سليمة تماماً لقراءة الاختبارات.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

function collectTargets(dir) {
    const out = [];
    if (!fs.existsSync(dir)) return out;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            // Skip Vite-bundled dist/assets (already minified)
            if (full === path.join(DIST_DIR, 'assets')) continue;
            out.push(...collectTargets(full));
        } else if (
            /\.(?:js|css)$/i.test(entry.name) &&
            !entry.name.endsWith('.min.js') &&
            !entry.name.endsWith('.min.css') &&
            entry.name !== 'server.cjs' &&
            entry.name !== 'sw.js'
        ) {
            out.push(full);
        }
    }
    return out;
}

const targets = collectTargets(DIST_DIR);
let beforeBytes = 0;
let afterBytes = 0;
let okCount = 0;
let skippedCount = 0;

for (const filePath of targets) {
    const src = fs.readFileSync(filePath, 'utf8');
    const origLen = Buffer.byteLength(src, 'utf8');
    beforeBytes += origLen;
    const isCss = filePath.endsWith('.css');
    try {
        const res = await esbuild.transform(src, {
            loader: isCss ? 'css' : 'js',
            minify: true,
            target: isCss ? 'es2020' : 'es2020',
            legalComments: 'none',
            charset: 'utf8'
        });
        const newLen = Buffer.byteLength(res.code, 'utf8');
        if (newLen < origLen) {
            fs.writeFileSync(filePath, res.code, 'utf8');
            afterBytes += newLen;
        } else {
            afterBytes += origLen;
        }
        okCount += 1;
    } catch (err) {
        afterBytes += origLen;
        skippedCount += 1;
        console.warn(`[minify-dist] skipped ${path.relative(DIST_DIR, filePath)}: ${err.message}`);
    }
}

const savedMB = ((beforeBytes - afterBytes) / (1024 * 1024)).toFixed(2);
const pct = beforeBytes > 0 ? (((beforeBytes - afterBytes) / beforeBytes) * 100).toFixed(1) : '0.0';
console.log(
    `[minify-dist] ${okCount} minified (${skippedCount} skipped): ${(beforeBytes / 1048576).toFixed(2)} MB -> ${(afterBytes / 1048576).toFixed(2)} MB (saved ${savedMB} MB / -${pct}%)`
);
