// عرض «الدفتر والبرنامج»: بطاقات الدروس القابلة للطي، مؤشرا العناصر والساعات، والتأشير والتاريخ والملاحظة من البطاقة
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const HTML = `<!doctype html><html dir="rtl"><body>
<select id="lessonLogClassSelect"><option value="2BAC PC 1" selected>2BAC PC 1</option></select><input id="lessonLogDate" value="2026-12-14">
<div id="lessonLogView"><div class="lesson-log-layout"></div></div>
<div id="structuredCahierModeBarHost"></div><div id="structuredCahierSelectorHost"></div><div id="structuredCahierMatrixHost"></div>
<div id="structuredCahierTimelineHost"></div><div id="structuredCahierInspectionHost"></div><div id="structuredCahierTopNewLessonHost"></div></body></html>`;

function boot(db = {}) {
    const win = new JSDOM(HTML, { url: 'https://127.0.0.1/' }).window;
    win.db = Object.assign({ classes: { '2BAC PC 1': {} }, lessonLogs: {}, cahierChecklist: {} }, db);
    win.formatLocalDate = () => '2026-12-14';
    const sb = { window: win, self: win, document: win.document, navigator: win.navigator, console, Event: win.Event, Math, Date, Number, String, Boolean, Array, Object, JSON, RegExp, Error, Map, Set, Promise,
        parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {} };
    vm.createContext(sb);
    for (const f of ['public/secondary-math-curriculum.js', 'public/cahier-detailed-content.js', 'public/structured-cahier-selector.js']) vm.runInContext(read(f), sb, { filename: f });
    win.getCurriculumLevelForClass = () => '2BAC_EXP';
    const SC = win.StructuredCahier;
    SC.refresh('2BAC PC 1');
    return { win, SC, doc: win.document, host: () => win.document.getElementById('structuredCahierBookHost') };
}

test('the mode bar opens the "cahier and programme" view with one collapsible card per lesson', () => {
    const { SC, doc, host } = boot({
        cahierChecklist: { '2BAC PC 1': {
            'det_2BSE_s1_L1::sec_1::it_1::0': { date: '2026-10-02' },
            'det_2BSE_s1_L1::sec_1::it_2::0': { date: '2026-10-05', migratedFromLegacy: true }
        } },
        lessonLogs: { '2BAC PC 1': [{ id: 'a', date: '2026-10-05', structuredLessonId: 'det_2BSE_s1_L1', duration: '2', number: 'النهايات والاتصال' }] }
    });
    assert.ok(doc.getElementById('btnModeBookView'), 'mode button');
    SC.setMode('book');
    assert.equal(doc.querySelector('#lessonLogView .lesson-log-layout').style.display, 'none', 'session form hidden like the other tracking views');
    assert.equal(host().style.display, 'block');
    const cards = host().querySelectorAll('.sc-book-card');
    const lessons = SC.getStructuredLessonsForTrack('2BAC_EXP', 'ar', 'lessons');
    assert.equal(cards.length, lessons.length);
    const first = cards[0];
    assert.ok(first.classList.contains('sc-book-card--progress'));
    assert.match(first.querySelector('summary').textContent, /قيد الإنجاز/);
    assert.match(first.querySelector('summary').textContent, /العناصر 2\/\d+/);
    assert.match(first.querySelector('summary').textContent, /الساعات 2\/\d+/, 'hours logged out of the planned envelope');
    assert.match(first.querySelector('summary').textContent, /آخر إنجاز 2026-10-05/);
    assert.equal(first.querySelector('.sc-book-body').innerHTML.trim(), '', 'body built lazily');
    assert.match(host().querySelector('.sc-book-summary').textContent, /1 قيد الإنجاز/);
});

test('opening a card shows capacities, sections and every element with its state, date and note', () => {
    const { SC, host, win } = boot({ cahierChecklist: { '2BAC PC 1': { 'det_2BSE_s1_L1::sec_1::it_2::0': { date: '2026-10-05', migratedFromLegacy: true } } } });
    SC.setMode('book');
    const id = 'det_2BSE_s1_L1';
    host().querySelector('.sc-book-card').open = true;
    SC.toggleBookLesson(id, true);
    const body = host().querySelector('.sc-book-body');
    assert.match(body.textContent, /القدرات المنتظرة/);
    const items = body.querySelectorAll('.sc-book-item');
    const lesson = SC.getStructuredLessonsForTrack('2BAC_EXP', 'ar', 'lessons')[0];
    assert.equal(items.length, lesson.axes.reduce((n, a) => n + a.paragraphs.length, 0));
    const done = body.querySelectorAll('.sc-book-item.is-done');
    assert.equal(done.length, 1);
    assert.equal(done[0].querySelector('.sc-book-date').value, '2026-10-05');
    assert.ok(done[0].querySelector('.sc-book-tag'), 'migrated element tagged');
    assert.ok(items[0].querySelector('.sc-book-badge'), 'type badge');
    SC.updateMatrixNote('det_2BSE_s1_L1::sec_1::it_1::0', 'برهان في الحصة الموالية');
    SC.toggleBookLesson(id, false);
    SC.toggleBookLesson(id, true);
    SC.renderBookView();
    assert.equal(host().querySelector('.sc-book-note').value, 'برهان في الحصة الموالية', 'note kept');
    assert.ok(win.db.cahierChecklist['__notes_2BAC_EXP']);
});

test('ticking from a card records the element on the chosen date and refreshes the card', () => {
    const { SC, host, win } = boot();
    SC.setMode('book');
    SC.setMatrixDate('2026-12-10');
    SC.setBookAllOpen(true);
    assert.equal(host().querySelectorAll('.sc-book-card[open]').length, host().querySelectorAll('.sc-book-card').length);
    SC.toggleMatrixCell('2BAC PC 1', 'det_2BSE_s1_L1', 'sec_1', 'it_1', 0, true);
    assert.equal(win.db.cahierChecklist['2BAC PC 1']['det_2BSE_s1_L1::sec_1::it_1::0'].date, '2026-12-10');
    const card = host().querySelector('.sc-book-card');
    assert.match(card.querySelector('summary').textContent, /العناصر 1\//, 'card re-rendered');
    assert.ok((win.db.lessonLogs['2BAC PC 1'] || []).some(l => l.date === '2026-12-10'), 'linked session log created like the grid view');
    SC.toggleMatrixCell('2BAC PC 1', 'det_2BSE_s1_L1', 'sec_1', 'it_1', 0, false);
    assert.equal(win.db.cahierChecklist['2BAC PC 1']['det_2BSE_s1_L1::sec_1::it_1::0'], undefined);
    SC.setBookAllOpen(false);
    assert.equal(host().querySelectorAll('.sc-book-card[open]').length, 0);
});

test('filters by semester, status and text; hours over the envelope are flagged', () => {
    const logs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(i => ({ id: String(i), date: `2026-10-${String(i).padStart(2, '0')}`, structuredLessonId: 'det_2BSE_s1_L1', duration: '2' }));
    const { SC, host } = boot({ lessonLogs: { '2BAC PC 1': logs }, cahierChecklist: { '2BAC PC 1': { 'det_2BSE_s1_L1::sec_1::it_1::0': { date: '2026-10-01' } } } });
    SC.setMode('book');
    const first = host().querySelector('.sc-book-card');
    assert.ok(first.querySelector('.sc-book-warn'), '24 h logged for an unfinished lesson is flagged');
    SC.setBookFilter('semester', 's2');
    assert.ok(Array.from(host().querySelectorAll('.sc-book-title small')).every(s => /الأسدس الثاني/.test(s.textContent)));
    SC.setBookFilter('semester', 'all');
    SC.setBookFilter('status', 'progress');
    assert.equal(host().querySelectorAll('.sc-book-card').length, 1);
    SC.setBookFilter('status', 'all');
    SC.setBookFilter('search', 'الاحتمالات');
    assert.equal(host().querySelectorAll('.sc-book-card').length, 1);
    assert.match(host().querySelector('.sc-book-title').textContent, /حساب الاحتمالات/);
});

test('book view supports per-axis tick, jumping back to selector, and preserves search input focus', () => {
    const { SC, host, doc, win } = boot();
    SC.setMode('book');
    const id = 'det_2BSE_s1_L1';
    const lesson = SC.getStructuredLessonsForTrack('2BAC_EXP', 'ar', 'lessons')[0];
    host().querySelector('.sc-book-card').open = true;
    SC.toggleBookLesson(id, true);

    const axisBtn = host().querySelector('.sc-book-axis-btn');
    assert.ok(axisBtn, 'per-axis quick tick button exists');
    SC.toggleMatrixAxisForClass('2BAC PC 1', id, lesson.axes[0].id, true);
    const markedCount = Object.keys(win.db.cahierChecklist['2BAC PC 1'] || {}).filter(k => k.startsWith(`${id}::${lesson.axes[0].id}::`)).length;
    assert.equal(markedCount, lesson.axes[0].paragraphs.length, 'all paragraphs in axis ticked');

    const searchInput = doc.getElementById('scBookSearchInput');
    assert.ok(searchInput && searchInput.getAttribute('oninput').includes('setBookFilter'), 'live oninput search enabled');
    SC.setBookFilter('search', 'النهايات');
    assert.equal(doc.getElementById('scBookSearchInput').value, 'النهايات');

    SC.openLessonInSelector(id);
    assert.equal(SC.getMode(), 'selector', 'switches back to selector mode');
    assert.equal(SC.getSelectedLessonId(), id, 'targets the chosen lesson');
});
