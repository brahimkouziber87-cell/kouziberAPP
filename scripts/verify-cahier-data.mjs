/**
 * سكربت تحقق آلي من سلامة بيانات دفتر النصوص المدمجة من المرجع (مستوحى من verify-data.ts).
 * يعمل في الذاكرة دون تعديل أي ملف.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const ctx = { console, TextEncoder, Uint8Array, Uint32Array, ArrayBuffer, DataView, Set, Date, Buffer };
ctx.globalThis = ctx;
ctx.window = ctx;
vm.createContext(ctx);
for (const rel of [
    'public/core/safe-html.js',
    'public/cahier-didactics.js',
    'public/core/zip-builder.js',
    'public/core/tab-lock.js',
    'public/cahier-lesson-prep.js'
]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });
}

const didactics = ctx.CahierDidactics;
const zip = ctx.ZipBuilder;
const tabLock = ctx.TabLock;
const prep = ctx.CahierLessonPrep;

const lessonKeys = Object.keys(didactics.LESSON_DIDACTICS);
assert.ok(lessonKeys.length >= 80, `Expected >= 80 didactic lessons, got ${lessonKeys.length}`);

const requiredFields = ['prerequisites', 'orientations', 'extensions', 'difficulties', 'remediation'];
for (const key of lessonKeys) {
    const entry = didactics.LESSON_DIDACTICS[key];
    for (const f of requiredFields) {
        assert.ok(Array.isArray(entry[f]), `${key}.${f} must be an array`);
    }
}

const tbKeys = Object.keys(didactics.OFFICIAL_TEXTBOOKS_BY_TRACK);
assert.equal(tbKeys.length, 15, `Expected 15 official textbook tracks, got ${tbKeys.length}`);
assert.ok(didactics.getOfficialTextbooksForTrack('2BSE', 'ar').includes('المفيد'));
assert.ok(didactics.getOfficialTextbooksForTrack('2BSE', 'biof').includes('Al Moufid'));

const bytes = zip.buildZipArchive([
    { path: 'cahier_textes/main.tex', content: '\\documentclass{article}\\begin{document}OK\\end{document}' },
    { path: 'cahier_textes/README.txt', content: 'Compile with XeLaTeX' }
]);
assert.equal(bytes[0], 0x50);
assert.equal(bytes[1], 0x4b);
assert.equal(bytes[2], 0x03);
assert.equal(bytes[3], 0x04);

assert.equal(tabLock.isTabReadOnly(), false);
assert.equal(tabLock.blockIfReadOnly(() => {}), false);

const sheetAr = prep.generateLessonPrepSheet({
    title: 'الاتصال',
    levelKey: '2BSE_S1',
    chapterId: 'L1',
    trackCode: '2BSE',
    lang: 'ar',
    items: [{ badge: 'تعريف', text: 'الاتصال في نقطة', durationMin: 20 }]
});
assert.ok(sheetAr.prerequisites.length > 0, '2BSE_S1|L1 must pull prerequisites from CahierDidactics');
assert.ok(prep.buildLessonPrepTex(sheetAr).includes('وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل'));

console.log(`OK: Verified ${lessonKeys.length} didactic lessons, ${tbKeys.length} textbook tracks, ZIP (${bytes.length}B), TabLock & LessonPrep.`);
