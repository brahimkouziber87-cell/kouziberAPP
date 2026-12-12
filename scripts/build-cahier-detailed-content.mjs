// يولّد public/cahier-detailed-content.js من ملفات البرنامج المفصل في تطبيق «دفتر النصوص التفاعلي v2».
// الاستعمال (يتطلب tsx لقراءة ملفات TypeScript):
//   npx tsx scripts/build-cahier-detailed-content.mjs "<مسار تطبيق_دفتر_النصوص_v2/src/data>"
// يُعاد تشغيله كلما حُدِّث البرنامج في التطبيق الأصلي؛ لا يُعدَّل الملف المولَّد يدويا.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const srcDir = process.argv[2];
if (!srcDir || !fs.existsSync(srcDir)) {
    console.error('Usage: npx tsx scripts/build-cahier-detailed-content.mjs <path-to-src/data>');
    process.exit(1);
}
const load = async (file, exportName) => (await import(pathToFileURL(path.join(srcDir, file)).href))[exportName];

const raw = {
    ...(await load('curricula_2bac.ts', 'CURRICULA_2BAC')),
    ...(await load('curricula_1bac_tc.ts', 'CURRICULA_1BAC_TC')),
    ...(await load('curricula_lsh.ts', 'CURRICULA_LSH'))
};

const clean = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const out = {};
let items = 0;
for (const key of Object.keys(raw).sort()) {
    const lv = raw[key];
    const chapters = (lv.chapters || []).map((ch) => ({
        id: ch.id,
        ar: clean(ch.ar),
        fr: clean(ch.fr),
        h: Number(ch.h) || 0,
        w: clean(ch.w),
        capacities: (ch.capacities || []).map(clean),
        capacitiesFR: (ch.capacitiesFR || []).map(clean),
        sections: (ch.sections || []).map((sec) => ({
            ar: clean(sec.ar),
            fr: clean(sec.fr),
            items: (sec.items || []).map((it) => {
                items++;
                const o = { badge: clean(it.badge), ar: clean(it.ar), fr: clean(it.fr) };
                if (it.weight !== undefined && Number(it.weight) !== 1) o.weight = Number(it.weight);
                return o;
            })
        }))
    })).filter((ch) => ch.sections.some((s) => s.items.length));
    if (!chapters.length) continue;
    out[key] = {
        key,
        trackCode: lv.trackCode,
        semester: Number(lv.semester) || 1,
        weeklyHours: Number(lv.weeklyHours) || 0,
        chapters
    };
}

const header = [
    '/**',
    ' * البرنامج المفصل لدفتر النصوص: عناصر كل درس بنصها الرياضي ونوعها (تعريف، خاصية، مبرهنة…)',
    ' * والقدرات المنتظرة، بالعربية والفرنسية. مصدره تطبيق «دفتر النصوص التفاعلي v2» للأستاذ.',
    ' * ملف مولَّد بالسكربت scripts/build-cahier-detailed-content.mjs — لا يُعدَّل يدويا.',
    ` * المستويات: ${Object.keys(out).join('، ')} · عدد العناصر: ${items}`,
    ' */'
].join('\n');
const target = path.join(process.cwd(), 'public', 'cahier-detailed-content.js');
fs.writeFileSync(target, `${header}\nwindow.CAHIER_DETAILED_CONTENT = ${JSON.stringify(out, null, 1)};\n`);
console.log(`wrote ${target}: ${Object.keys(out).length} level-semesters, ${items} items, ${fs.statSync(target).size} bytes`);
