// إصلاحات مراجعة دفتر النصوص: إعادة البناء من الحصص، ساعات الدرس، وتأشير بطاقات الدروس
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const read = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
const HTML = `<!doctype html><html dir="rtl"><body><select id="lessonLogClassSelect"><option value="C1" selected>C1</option></select>
<div id="lessonLogView"><div class="lesson-log-layout"></div></div><div id="structuredCahierModeBarHost"></div><div id="structuredCahierSelectorHost"></div>
<div id="structuredCahierMatrixHost"></div><div id="structuredCahierTimelineHost"></div><div id="structuredCahierInspectionHost"></div></body></html>`;

function boot(level, db = {}) {
    const win = new JSDOM(HTML, { url: 'https://127.0.0.1/' }).window;
    win.db = Object.assign({ classes: { C1: {} }, lessonLogs: {}, cahierChecklist: {} }, db);
    const toasts = [];
    win.showToast = (m) => toasts.push(m);
    const sb = { window: win, self: win, document: win.document, navigator: win.navigator, console, Math, Date, Number, String, Boolean, Array, Object, JSON, RegExp, Error, Map, Set, Promise,
        parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {} };
    vm.createContext(sb);
    for (const f of ['public/secondary-math-curriculum.js', 'public/cahier-detailed-content.js', 'public/structured-cahier-selector.js']) vm.runInContext(read(f), sb, { filename: f });
    win.getCurriculumLevelForClass = () => level;
    return { win, SC: win.StructuredCahier, toasts };
}

test('rebuilding ticks from a manual session marks only the elements it mentions', () => {
    const { win, SC } = boot('2BAC_EXP');
    const L = SC.getStructuredLessonsForTrack('2BAC_EXP', 'ar', 'lessons')[0];
    const ax = L.axes[0];
    const defs = ax.paragraphs.filter(p => p.badge === 'تعريف');
    assert.ok(defs.length >= 2, 'section has two definitions');
    win.db.lessonLogs.C1 = [{ id: 'm', date: '2026-12-01', number: L.title, axes: [{ title: ax.title, paragraphs: [{ title: `تعريف: ${defs[0].title}`, type: 'construct' }] }] }];
    SC.refresh('C1');
    const keys = Object.keys(win.db.cahierChecklist.C1 || {});
    assert.deepEqual(keys, [`${L.id}::${ax.id}::${defs[0].id}::0`], 'the other definition of the section is not ticked');
});

test('lesson hours: a detailed session counts only for its own lesson, never across part one / part two', () => {
    const { SC, win } = boot('TCS');
    const ls = SC.getStructuredLessonsForTrack('TCS', 'ar', 'lessons');
    const p1 = ls.find(l => /الجزء 1/.test(l.title));
    const p2 = ls.find(l => /الجزء 2/.test(l.title));
    win.db.lessonLogs.C1 = [
        { id: 'a', date: '2026-11-01', number: p1.title, structuredLessonId: p1.id, duration: '2' },
        { id: 'b', date: '2026-11-03', number: 'الحساب المثلثي - الجزء الأول', duration: '2' }
    ];
    assert.equal(SC.getLessonOfficialMeta('TCS', p1, 'C1').loggedHours, 4, 'linked session + old session of part one');
    assert.equal(SC.getLessonOfficialMeta('TCS', p2, 'C1').loggedHours, 0, 'nothing leaks into part two');
});

test('ticking from the lesson cards works whatever part was selected before', () => {
    const { SC, win } = boot('TCS');
    SC.refresh('C1');
    SC.setPart('exams');
    SC.setMode('book');
    const L = SC.getStructuredLessonsForTrack('TCS', 'ar', 'lessons')[0];
    const ax = L.axes[0];
    const p = ax.paragraphs[0];
    SC.toggleMatrixCell('C1', L.id, ax.id, p.id, 0, true);
    assert.ok(win.db.cahierChecklist.C1[`${L.id}::${ax.id}::${p.id}::0`], 'tick saved');
});

test('confirming the upgrade shows a single message', () => {
    const { SC, win, toasts } = boot('2BAC_EXP');
    const old = SC.getStructuredLessonsForTrack('2BAC_EXP', 'ar', 'lessons', { forceLegacy: true })[0];
    win.db.cahierChecklist.C1 = { [`${old.id}::${old.axes[0].id}::${old.axes[0].paragraphs[0].id}::0`]: { date: '2026-10-01' } };
    SC.applyUpgradePlan('2BAC_EXP');
    assert.equal(toasts.length, 1);
    assert.match(toasts[0], /تمت الترقية/);
});

test('grid print renders formulas with KaTeX when available, and keeps the raw text otherwise', () => {
    const fakeKatex = { renderToString: (tex, o) => `<span class="katex${o.displayMode ? ' katex-display' : ''}">${tex.replace(/</g, '&lt;')}</span>` };
    const run = (withKatex) => {
        const { SC, win } = boot('2BAC_EXP');
        if (withKatex) win.katex = fakeKatex;
        SC.refresh('C1');
        SC.printStructuredMatrix(false);
        const iframe = win.document.getElementById('structuredCahierPrintIframe');
        return iframe.contentWindow.document.documentElement.outerHTML;
    };
    const rendered = run(true);
    assert.match(rendered, /<span class="katex">x_0<\/span>/, 'element formula rendered');
    assert.match(rendered, /data-katex-print[^>]*katex\.min\.css|katex\.min\.css[^>]*data-katex-print/, 'KaTeX stylesheet added to the print page');
    assert.doesNotMatch(rendered.split('<body')[1], /\$x_0\$/, 'no raw delimiters left');
    const raw = run(false);
    assert.match(raw, /\$x_0\$/, 'without KaTeX the formula stays readable as text');
    assert.doesNotMatch(raw, /data-katex-print/);
});

test('renderTexInPrintHtml unescapes the TeX, handles display math and leaves tags and the head alone', () => {
    const { SC } = boot('2BAC_EXP');
    const seen = [];
    const kx = { renderToString: (tex, o) => { seen.push([tex, o.displayMode]); return '<k/>'; } };
    const html = '<html><head><style>.a{}</style></head><body><td title="$a$">si $a &lt; b$ et $$\\int_0^1 f$$</td></body></html>';
    const out = SC.renderTexInPrintHtml(html, kx);
    assert.deepEqual(JSON.parse(JSON.stringify(seen)), [['a < b', false], ['\\int_0^1 f', true]]);
    assert.ok(out.includes('title="$a$"'), 'attributes untouched');
    assert.ok(out.includes('<style>.a{}</style>'), 'head kept');
    assert.equal(SC.renderTexInPrintHtml(html, null), html);
});

test('lesson hours: each session counts for exactly one lesson', () => {
    const { SC, win } = boot('2BAC_EXP');
    const ls = SC.getStructuredLessonsForTrack('2BAC_EXP', 'ar', 'lessons');
    const deriv = ls.find(l => l.title === 'الاشتقاق');
    const study = ls.find(l => l.title === 'دراسة الدوال');
    const limits = ls.find(l => l.title === 'النهايات والاتصال');
    win.db.lessonLogs.C1 = [
        { id: 'old', date: '2026-10-01', number: 'الاشتقاق – دراسة الدوال', duration: '2' },
        { id: 'lnk', date: '2026-10-02', number: 'النهايات والاتصال', structuredLessonId: deriv.id, duration: '1' },
        { id: 'lim', date: '2026-10-03', number: 'النهايات و الاتصال', duration: '2' }
    ];
    const h = (l) => SC.getLessonOfficialMeta('2BAC_EXP', l, 'C1').loggedHours;
    assert.equal(h(deriv) + h(study), 3, 'the old split-title session is counted once (2 h) + the linked one (1 h)');
    assert.equal(h(deriv), 3, 'goes to the first matching lesson, plus the session linked to it');
    assert.equal(h(study), 0);
    assert.equal(h(limits), 2, 'a linked session never counts for another lesson by its title');
    const total = ls.reduce((n, l) => n + h(l), 0);
    assert.equal(total, 5, 'no session counted twice across the programme');
});
