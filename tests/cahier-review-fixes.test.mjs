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
