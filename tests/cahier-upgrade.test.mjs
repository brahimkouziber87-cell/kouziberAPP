// ترقية الأقسام الجارية إلى المحتوى المفصل مع نقل التقدم عبر جدول مطابقة يؤكده الأستاذ
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const HTML = `<!doctype html><html dir="rtl"><body>
<select id="lessonLogClassSelect"><option value="C1" selected>C1</option></select><input id="lessonLogDate" value="2026-12-14">
<div id="lessonLogView"><div class="lesson-log-layout"></div></div>
<div id="structuredCahierModeBarHost"></div><div id="structuredCahierSelectorHost"></div><div id="structuredCahierMatrixHost"></div>
<div id="structuredCahierTimelineHost"></div><div id="structuredCahierInspectionHost"></div><div id="structuredCahierTopNewLessonHost"></div></body></html>`;

function boot(level, classes = ['C1']) {
    const win = new JSDOM(HTML, { url: 'https://127.0.0.1/' }).window;
    win.db = { classes: Object.fromEntries(classes.map(c => [c, {}])), lessonLogs: {}, cahierChecklist: {} };
    const toasts = [];
    win.showToast = (m) => toasts.push(m);
    const sb = { window: win, self: win, document: win.document, navigator: win.navigator, console, Math, Date, Number, String, Boolean, Array, Object, JSON, RegExp, Error, Map, Set, Promise,
        parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {} };
    vm.createContext(sb);
    for (const f of ['public/secondary-math-curriculum.js', 'public/cahier-detailed-content.js', 'public/structured-cahier-selector.js']) vm.runInContext(read(f), sb, { filename: f });
    win.getCurriculumLevelForClass = () => level; // after the curriculum file, which defines its own
    const SC = win.StructuredCahier;
    const legacy = SC.getStructuredLessonsForTrack(level, 'ar', 'lessons', { forceLegacy: true });
    const keysOf = (l) => l.axes.flatMap(ax => ax.paragraphs.flatMap(p => p.items.map((_, i) => `${l.id}::${ax.id}::${p.id}::${i}`)));
    const tick = (cls, lesson, n, date = (i) => `2026-10-${String(1 + i).padStart(2, '0')}`) => {
        win.db.cahierChecklist[cls] = win.db.cahierChecklist[cls] || {};
        keysOf(lesson).slice(0, n).forEach((k, i) => { win.db.cahierChecklist[cls][k] = { date: date(i) }; });
    };
    return { win, SC, legacy, keysOf, tick, toasts };
}

test('lesson matching follows titles: split lessons, parts one/two, plane vs space, French titles', () => {
    const titles = (SC, plan) => {
        const det = new Map(plan.detailed.map(d => [d.id, d.title]));
        return Object.fromEntries(plan.classes[0].rows.map(r => [r.legacyTitle, [...r.targets].map(t => det.get(t))]));
    };
    {
        const { SC, legacy, tick } = boot('2BAC_EXP');
        legacy.forEach(l => tick('C1', l, 1));
        const m = titles(SC, SC.buildUpgradePlan('2BAC_EXP'));
        assert.deepEqual(m['الاشتقاق – دراسة الدوال'], ['الاشتقاق', 'دراسة الدوال'], 'one old lesson → two detailed lessons');
        assert.deepEqual(m['الأعداد العقدية'], ['الأعداد العقدية'], 'found in the other semester');
        assert.deepEqual(m['حساب الاحتمالات'], ['حساب الاحتمالات']);
    }
    {
        const { SC, legacy, tick } = boot('TCS');
        legacy.forEach(l => tick('C1', l, 1));
        const m = titles(SC, SC.buildUpgradePlan('TCS'));
        assert.deepEqual(m['الحساب المثلثي - الجزء الأول'], ['الحساب المثلثي (الجزء 1)']);
        assert.equal(m[Object.keys(m).find(k => k.startsWith('الحساب المثلثي - الجزء الثاني'))][0], 'الحساب المثلثي (الجزء 2)');
    }
    {
        const { SC, tick } = boot('1BAC_SM');
        ['ar', 'fr'].forEach(lang => SC.getStructuredLessonsForTrack('1BAC_SM', lang, 'lessons', { forceLegacy: true }).forEach(l => tick('C1', l, 1)));
        const m = titles(SC, SC.buildUpgradePlan('1BAC_SM'));
        assert.deepEqual(m['المرجح في المستوى'], ['المرجح في المستوى'], 'French "dans le plan" does not create false matches');
        assert.ok(!m[Object.keys(m).find(k => k.startsWith('الجداء السلمي والجداء المتجهي في الفضاء'))].includes('الجداء السلمي في المستوى وتطبيقاته'), 'space lesson never mapped to the plane one');
        assert.deepEqual(m['Barycentre dans le plan'], ['المرجح في المستوى'], 'BIOF ticks are carried too');
    }
});

test('confirming the upgrade carries progress in programme order, with the old dates, and deletes nothing', () => {
    const { SC, win, legacy, keysOf, tick, toasts } = boot('2BAC_EXP');
    tick('C1', legacy[0], keysOf(legacy[0]).length);               // limits: complete
    tick('C1', legacy[1], Math.round(keysOf(legacy[1]).length / 2)); // derivation + study: half
    const before = JSON.parse(JSON.stringify(win.db.cahierChecklist.C1));
    assert.equal(SC.isDetailedContentActive('2BAC_EXP'), false, 'running class protected until the teacher decides');

    const plan = SC.buildUpgradePlan('2BAC_EXP');
    const rows = plan.classes[0].rows;
    assert.equal(rows.length, 2);
    assert.equal(rows[0].autoPct, 100);

    const marked = SC.applyUpgradePlan('2BAC_EXP');
    assert.ok(marked > 0);
    assert.equal(SC.isDetailedContentActive('2BAC_EXP'), true, 'level now uses the detailed content');
    const det = SC.getStructuredLessonsForTrack('2BAC_EXP', 'ar', 'lessons');
    const recs = win.db.cahierChecklist.C1;
    const l1Keys = keysOf(det[0]);
    assert.ok(l1Keys.every(k => recs[k] && recs[k].migratedFromLegacy), 'limits fully carried over');
    assert.ok(l1Keys.every(k => /^2026-10-\d\d$/.test(recs[k].date)), 'dates taken from the old ticks');
    const deriv = keysOf(det[1]);
    const study = keysOf(det[2]);
    const carried = [...deriv, ...study].filter(k => recs[k]).length;
    assert.equal(carried, rows[1].toMark, 'half of derivation+study, filled in order');
    assert.ok(deriv.slice(0, Math.min(carried, deriv.length)).every(k => recs[k]), 'first elements first');
    for (const k of Object.keys(before)) assert.deepEqual(recs[k], before[k], 'old ticks kept unchanged');
    assert.equal(win.db.cahierDetailedContent['__upgrade_2BAC_EXP'].marked, marked, 'upgrade recorded');
    assert.match(toasts.join(' '), /تمت الترقية/);
});

test('the teacher can change the target lesson, exclude a lesson, or change the carried percentage', () => {
    const { SC, legacy, keysOf, tick } = boot('2BAC_EXP');
    tick('C1', legacy[0], keysOf(legacy[0]).length);
    tick('C1', legacy[2], 2);
    const lid0 = legacy[0].id;
    SC.setUpgradePercent('C1', lid0, 50);
    let plan = SC.buildUpgradePlan('2BAC_EXP');
    const det0 = plan.detailed[0];
    assert.equal(plan.classes[0].rows[0].pct, 50);
    assert.equal(plan.classes[0].rows[0].toMark, Math.round(keysOf(det0).length / 2));
    SC.setUpgradeTarget(lid0, '');
    plan = SC.buildUpgradePlan('2BAC_EXP');
    assert.deepEqual([...plan.classes[0].rows[0].targets], [], 'excluded');
    SC.setUpgradeTarget(lid0, plan.detailed[3].id);
    plan = SC.buildUpgradePlan('2BAC_EXP');
    assert.deepEqual([...plan.classes[0].rows[0].targets], [plan.detailed[3].id], 'retargeted');
});

test('the notice offers the upgrade table for running classes, one table per class', () => {
    const { SC, win, legacy, keysOf, tick } = boot('2BAC_EXP', ['C1', 'C2']);
    tick('C1', legacy[0], keysOf(legacy[0]).length);
    tick('C2', legacy[0], 3);
    SC.refresh('C1');
    const bar = () => win.document.getElementById('structuredCahierModeBarHost');
    assert.ok(bar().querySelector('#btnDetailedUpgrade'), 'upgrade button for levels with progress');
    assert.match(bar().querySelector('#btnDetailedContentOn').textContent, /دون نقل/);
    SC.setUpgradePanelOpen(true);
    const panel = bar().querySelector('.sc-upgrade-panel');
    assert.ok(panel);
    assert.equal(panel.querySelectorAll('.sc-upgrade-class').length, 2, 'one table per class of the level');
    assert.match(panel.textContent, /لا يُحذف شيء/);
    assert.ok(panel.querySelector('select option[value=""]'), 'option to exclude a lesson');
    SC.setUpgradePanelOpen(false);
    assert.equal(bar().querySelector('.sc-upgrade-panel'), null);
});
