/**
 * تقسيم البيانات الديداكتيكية ومراجع الكتب إلى ملفات JSON خفيفة حسب المسلك
 * داخل public/data/didactics/<TRACK>.json للتحميل عند الطلب (مع إبقاء cahier-didactics.js كما هو).
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'public', 'data', 'didactics');

const ctx = { console };
ctx.globalThis = ctx;
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/cahier-didactics.js'), 'utf8'), ctx);

const { LESSON_DIDACTICS, OFFICIAL_TEXTBOOKS_BY_TRACK } = ctx.CahierDidactics;
const byTrack = {};

for (const [key, value] of Object.entries(LESSON_DIDACTICS)) {
    const levelKey = key.split('|')[0];
    const track = levelKey.replace(/_(?:S1|S2|Y)$/, '');
    if (!byTrack[track]) {
        byTrack[track] = {
            track,
            textbooks: OFFICIAL_TEXTBOOKS_BY_TRACK[track] || null,
            lessons: {}
        };
    }
    byTrack[track].lessons[key] = value;
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const manifest = [];
for (const [track, payload] of Object.entries(byTrack)) {
    const file = path.join(OUT_DIR, `${track}.json`);
    const text = JSON.stringify(payload);
    fs.writeFileSync(file, text, 'utf8');
    manifest.push({ track, lessonsCount: Object.keys(payload.lessons).length, bytes: Buffer.byteLength(text, 'utf8') });
}
fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify({ tracks: manifest }, null, 2), 'utf8');
console.log(`[split-didactics] Generated ${manifest.length} track JSON files in public/data/didactics/`);
