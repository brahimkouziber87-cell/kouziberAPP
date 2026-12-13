// تصدير دفتر النصوص بصيغة LaTeX: ملف مستقل سليم يُترجَم بـ XeLaTeX، دون معطيات شخصية ولا جهة مفترضة
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { JSDOM } from 'jsdom';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function loadExporter() {
    const win = {};
    vm.runInNewContext(read('public/cahier-latex-export.js'), { window: win, document: {}, console }, { filename: 'cahier-latex-export.js' });
    return win;
}

const LOGS = [
    {
        id: 'a', date: '2026-09-14', sessionNum: '1', timeSlot: '08:00 - 10:00', duration: '2', sessionType: 'cours', number: 'النهايات والاتصال 📌',
        axes: [{ title: 'الاتصال في نقطة', paragraphs: [
            { title: '1) الاتصال في نقطة', type: 'construct', content: 'تعريف: $\\lim_{x\\to x_0} f(x)=f(x_0)$\nمثال: π≈3.14 و 50% & #_' },
            { title: 'تطبيق', type: 'application', content: 'تمرين 3 ص 12 $$\\int_0^1 x\\,dx$$' }
        ] }],
        homework: 'تمارين 4 و5 ص 13', homeworkDueDate: '2026-09-16', notes: 'صيغة $\\input{secret}$'
    },
    { id: 'b', date: '2026-09-16', sessionNum: '2', timeSlot: '', duration: '1', sessionType: 'controle', number: 'النهايات والاتصال', title: 'فرض محروس 1', summary: 'إنجاز الفرض {أ} ~ ^ \\ok' },
    { id: 'c', date: '2026-09-21', sessionNum: '3', timeSlot: '10:00 - 12:00', duration: '2', sessionType: 'cours', number: 'الاشتقاق', axes: ['قابلية الاشتقاق في نقطة'] }
];

const DEPS = {
    teacher: { name: 'أستاذ تجريبي', subject: 'الرياضيات', academicYear: '2026/2027', phone: '0600000000', cin: 'AB123456', email: 'x@example.com' },
    durationHours: (l) => Number(l.duration) || 2,
    sessionTypes: { cours: { short: '📘 درس ومفاهيم' }, controle: { short: 'فرض محروس (Contrôle)' } },
    paragraphTypes: { construct: { badge: 'نشاط بناء' }, application: { badge: 'تطبيق' } },
    normalizeLessonTitle: (t) => String(t).replace(/[^\p{L}\p{N} ]/gu, '').trim()
};

function build(format, extra = {}) {
    const { CahierLatexExport } = loadExporter();
    return CahierLatexExport.buildCahierLatexDocument([{ className: '2BAC PC 1', logs: LOGS }], Object.assign({ format }, extra), DEPS);
}

function stripComments(tex) {
    return tex.split('\n').map(l => l.replace(/(^|[^\\])%.*$/, '$1')).join('\n');
}

test('LaTeX export builds a standalone XeLaTeX document with balanced structure', () => {
    for (const format of ['landscape', 'grouped_lessons', 'portrait_table', 'inspection_dossier']) {
        const tex = build(format, { optCover: true });
        const body = stripComments(tex);
        assert.ok(tex.startsWith('% دفتر النصوص'), format);
        assert.ok(tex.includes('\\documentclass[11pt,a4paper') && tex.includes('\\setmainlanguage[numerals=maghrib]{arabic}'), format + ': arabic main language');
        assert.ok(tex.includes('\\providecommand\\UseMathForPositioningText{}'), format + ': bidi/array compatibility for recent TeX Live');
        assert.equal((body.match(/\\begin\{/g) || []).length, (body.match(/\\end\{/g) || []).length, format + ': \\begin/\\end balanced');
        let depth = 0;
        for (let i = 0; i < body.length; i++) {
            if (body[i] === '\\') { i++; continue; }
            if (body[i] === '{') depth++;
            if (body[i] === '}') { depth--; assert.ok(depth >= 0, format + ': no stray closing brace'); }
        }
        assert.equal(depth, 0, format + ': braces balanced');
        assert.ok(tex.trim().endsWith('\\end{document}'));
    }
    assert.ok(build('landscape').includes(',landscape]{article}'));
    assert.ok(!build('portrait_table').includes('landscape'));
});

test('LaTeX export keeps formulas, escapes text, and writes Latin runs and decimals left-to-right', () => {
    const tex = build('landscape');
    assert.ok(tex.includes('$\\lim_{x\\to x_0} f(x)=f(x_0)$'), 'inline formula kept as is');
    assert.ok(tex.includes('$\\displaystyle \\int_0^1 x\\,dx$'), 'display formula kept inline in the table cell');
    assert.ok(tex.includes('50\\% \\& \\#\\_'), 'special characters escaped in text');
    assert.ok(tex.includes('\\textfrench{\\$\\textbackslash{}input\\{secret\\}\\$}'), 'a formula with a forbidden command stays plain text');
    assert.ok(!/\\input\{secret\}/.test(stripComments(tex).replace(/\\textbackslash\{\}input/g, '')), 'no executable \\input');
    assert.ok(tex.includes('\\{أ\\} \\~{} \\^{} \\textbackslash{}\\textfrench{ok}'), 'braces, tilde, caret, backslash escaped');
    assert.ok(tex.includes('\\ensuremath{\\pi}\\ensuremath{\\approx}\\textfrench{3.14}'), 'unicode math symbols to LaTeX, decimals left-to-right');
    assert.ok(tex.includes('\\textfrench{2BAC PC 1}'), 'class name left-to-right');
    assert.ok(tex.includes('\\mbox{\\textfrench{08:00 - 10:00}}'), 'time slot kept on one line, left-to-right');
    assert.ok(tex.includes('\\textfrench{1.2}- تطبيق'), 'paragraph numbers left-to-right');
    assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(tex), 'no emoji in the exported file');
    assert.ok(tex.includes('توقيت غير محدد'), 'missing time is said, never invented');
});

test('LaTeX export prints the confirmed ministry name, no assumed region and no personal data', () => {
    const tex = build('inspection_dossier');
    assert.ok(tex.includes('وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل'));
    assert.ok(tex.includes('الأكاديمية الجهوية للتربية والتكوين: ................................'), 'empty academy stays dotted');
    assert.ok(!/الرباط|سلا|القنيطرة/.test(tex), 'no assumed region');
    for (const secret of ['0600000000', 'AB123456', 'x@example.com']) assert.ok(!tex.includes(secret), 'personal data not printed: ' + secret);
    assert.ok(tex.includes('ملف التفتيش التربوي ودفتر النصوص') && tex.includes('\\begin{titlepage}'), 'dossier has a cover page');
    assert.ok(tex.includes('حصيلة الدروس المنجزة والغلاف الزمني'), 'dossier has the lessons summary');
    assert.ok(tex.includes('تأشيرة السيد(ة) المفتش(ة) التربوي(ة)'), 'visa boxes');
    const noVisas = build('landscape', { optVisas: false, optHomework: false, optLessonsSummary: false, optHeader: false });
    assert.ok(!noVisas.includes('تأشيرة') && !noVisas.includes('الواجب') && !noVisas.includes('حصيلة الدروس') && !noVisas.includes('المملكة المغربية'), 'options are respected');
});

test('grouped format inserts one heading row per lesson', () => {
    const tex = build('grouped_lessons');
    assert.equal((tex.match(/\\multicolumn\{6\}\{\|l\|\}/g) || []).length, 2, 'two lessons → two heading rows');
});

test('LaTeX export converts extended math symbols and renders recorded pedagogical visas', () => {
    const symbolLogs = [{
        id: 'sym',
        date: '2026-10-01',
        sessionNum: '1',
        timeSlot: '08:00 - 10:00',
        duration: '2',
        sessionType: 'cours',
        number: 'المنطق والدوال',
        axes: [{
            title: 'التكافؤ والتركيب',
            paragraphs: [
                { title: '1) تكافؤ', type: 'construct', content: 'P ↔ Q و x ↦ f∘g(x) على 𝔻 حيث A ⊆ B و P ∧ Q ∨ R' },
                { title: '2) هندسة', type: 'construct', content: 'D ⊥ Δ و D ∥ D′ و a ≡ b' }
            ]
        }]
    }];
    const { CahierLatexExport } = loadExporter();
    const texWithVisas = CahierLatexExport.buildCahierLatexDocument(
        [{ className: '2BAC PC 1', logs: symbolLogs }],
        { format: 'landscape', optVisas: true },
        Object.assign({}, DEPS, {
            visasByClass: {
                '2BAC PC 1': [
                    { date: '2026-10-15', role: 'inspector', officerName: 'المفتش التربوي', notes: 'دفتر منظم ومطابق للتوجيهات' }
                ]
            }
        })
    );
    assert.ok(texWithVisas.includes('\\ensuremath{\\leftrightarrow}'));
    assert.ok(texWithVisas.includes('\\ensuremath{\\mapsto}'));
    assert.ok(texWithVisas.includes('\\ensuremath{\\circ}'));
    assert.ok(texWithVisas.includes('\\ensuremath{\\mathbb{D}}'));
    assert.ok(texWithVisas.includes('\\ensuremath{\\subseteq}'));
    assert.ok(texWithVisas.includes('\\ensuremath{\\wedge}'));
    assert.ok(texWithVisas.includes('\\ensuremath{\\vee}'));
    assert.ok(texWithVisas.includes('\\ensuremath{\\perp}'));
    assert.ok(texWithVisas.includes('\\ensuremath{\\parallel}'));
    assert.ok(texWithVisas.includes('\\ensuremath{\\equiv}'));
    assert.ok(texWithVisas.includes('سجل التأشيرات والملاحظات التربوية المسجلة'));
    assert.ok(texWithVisas.includes('دفتر منظم ومطابق للتوجيهات'));

    const texNoVisas = CahierLatexExport.buildCahierLatexDocument(
        [{ className: '2BAC PC 1', logs: symbolLogs }],
        { format: 'landscape', optVisas: false },
        Object.assign({}, DEPS, { visasByClass: { '2BAC PC 1': [{ date: '2026-10-15', role: 'director', notes: 'ملاحظة' }] } })
    );
    assert.ok(!texNoVisas.includes('سجل التأشيرات'));
});

test('print window offers the LaTeX export and shares its filter with the PDF', () => {
    const appSrc = read('public/app.js');
    assert.ok(appSrc.includes('function getCahierPdfFilteredLogs(className, opts = {}) {') && appSrc.includes('window.getCahierPdfFilteredLogs = getCahierPdfFilteredLogs;'));
    assert.ok(appSrc.includes('const logs = getCahierPdfFilteredLogs(className, { scope, lessonFilter, typeFilter, sortOrder, dateFrom, dateTo });'), 'PDF uses the shared filter');
    const html = read('index.html');
    assert.ok(html.includes('<script defer src="/cahier-latex-export.js?v=1.0.0"></script>'));
    assert.ok(read('public/sw.js').includes("'/cahier-latex-export.js?v=1.0.0',"));

    const win = {};
    vm.runInNewContext(read('public/modals-templates.js'), { window: win, document: { addEventListener() {}, readyState: 'complete', getElementById: () => null, querySelector: () => null, createElement: () => ({}) }, console });
    let tpl = '';
    const walk = (o, d = 0) => { if (!o || d > 3) return; for (const v of Object.values(o)) { if (typeof v === 'string' && v.includes('btnDownloadCahierPdf')) tpl += v; else if (v && typeof v === 'object') walk(v, d + 1); } };
    walk(win);
    const doc = new JSDOM(`<body>${tpl}</body>`).window.document;
    const btn = doc.getElementById('btnExportCahierLatex');
    assert.ok(btn && btn.getAttribute('onclick').includes('exportCahierDeTextesLatex'), 'LaTeX button in the print window');
    assert.equal(btn.previousElementSibling && btn.previousElementSibling.id, 'btnDownloadCahierPdf', 'next to the PDF button');
});

test('exportCahierDeTextesLatex reads the print window, filters like the PDF and downloads a .tex file', () => {
    const dom = new JSDOM(`<body>
        <select id="cahierPdfClassSelect"><option value="2BAC PC 1" selected>2BAC PC 1</option></select>
        <select id="cahierPdfFormat"><option value="portrait_table" selected>x</option></select>
        <input type="checkbox" id="cahierPdfOptVisas">
    </body>`, { url: 'http://127.0.0.1/' });
    const w = dom.window;
    let filterArgs = null, downloaded = null, toast = null, blobText = null;
    w.db = { teacherProfile: { name: 'أستاذ', academicYear: '2026/2027' }, lessonLogs: {} };
    w.getCahierPdfFilteredLogs = (cls, opts) => { filterArgs = { cls, opts }; return LOGS; };
    w.showToast = (m) => { toast = m; };
    w.URL.createObjectURL = () => 'blob:x';
    w.URL.revokeObjectURL = () => {};
    w.Blob = class { constructor(parts) { blobText = parts.join(''); } };
    w.HTMLAnchorElement.prototype.click = function () { downloaded = this.download; };
    vm.runInNewContext(read('public/cahier-latex-export.js'), { window: w, document: w.document, Blob: w.Blob, URL: w.URL, setTimeout, console });
    const res = w.exportCahierDeTextesLatex();
    assert.equal(filterArgs.cls, '2BAC PC 1');
    assert.equal(filterArgs.opts.format, 'portrait_table');
    assert.equal(downloaded, 'دفتر_النصوص_2BAC_PC_1_2026-2027.tex');
    assert.ok(blobText.includes('\\begin{document}') && !blobText.includes('تأشيرة'), 'unchecked visas option respected');
    assert.equal(res.fileName, downloaded);
    assert.ok(/LaTeX/.test(toast));
});

const xelatex = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['xelatex'], { encoding: 'utf8' });
const hasXelatex = xelatex.status === 0;

test('exported file compiles with XeLaTeX (skipped when XeLaTeX is not installed)', { skip: !hasXelatex && 'xelatex not installed', timeout: 240000 }, () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cahier-tex-'));
    try {
        const file = path.join(dir, 'cahier.tex');
        fs.writeFileSync(file, build('inspection_dossier', { optCover: true }));
        const r = spawnSync('xelatex', ['-interaction=nonstopmode', '-halt-on-error', 'cahier.tex'], { cwd: dir, encoding: 'utf8', timeout: 220000 });
        const log = fs.existsSync(path.join(dir, 'cahier.log')) ? fs.readFileSync(path.join(dir, 'cahier.log'), 'utf8') : r.stdout;
        assert.equal(r.status, 0, 'xelatex failed:\n' + (log.match(/^!.*$/m) || [''])[0]);
        assert.ok(fs.existsSync(path.join(dir, 'cahier.pdf')));
        assert.ok(!/Missing character/.test(log), 'every character has a glyph');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});
