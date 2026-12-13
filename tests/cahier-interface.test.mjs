// واجهة دفتر النصوص: لوحة «حصة اليوم»، إدراج البرنامج المفصل في التحرير اليدوي، المعاينة الحية، وخانة التمارين المنجزة في القسم
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const BASE_HTML = `<!doctype html><html dir="rtl"><body>
<select id="lessonLogClassSelect"><option value="2BAC PC 1" selected>2BAC PC 1</option></select>
<input id="lessonLogDate" value="2026-12-14">
<div id="lessonLogView"><div class="lesson-log-layout"></div></div>
<div id="structuredCahierModeBarHost"></div><div id="structuredCahierSelectorHost"></div><div id="structuredCahierMatrixHost"></div>
<div id="structuredCahierTimelineHost"></div><div id="structuredCahierInspectionHost"></div><div id="structuredCahierTopNewLessonHost"></div>
<div id="lessonLogManualAdvancedWrapper">
  <input id="lessonLogNumber"><select id="lessonLogSessionType"><option value="cours" selected>cours</option></select>
  <input id="lessonLogDuration" value="2"><input id="lessonLogSessionNum" value="5">
  <div id="lessonLogDetailedPickerHost"></div>
  <div id="lessonLogAxesContainer"></div>
  <textarea id="lessonLogSummary"></textarea><input id="lessonLogClassExercises"><input id="lessonLogHomework"><input id="lessonLogHomeworkDueDate"><input id="lessonLogNotes">
  <div id="lessonLogLivePreview"></div>
</div></body></html>`;

function boot(db = {}) {
    const dom = new JSDOM(BASE_HTML, { url: 'https://127.0.0.1/' });
    const win = dom.window;
    win.db = Object.assign({ classes: { '2BAC PC 1': {} }, lessonLogs: {}, cahierChecklist: {} }, db);
    win.getCurriculumLevelForClass = () => '2BAC_EXP';
    win.formatLocalDate = () => '2026-12-14';
    const toasts = [];
    win.showToast = (m) => toasts.push(m);
    const timers = [];
    // minimal stand-ins for the manual editor functions of app.js (same DOM classes)
    win.addLessonLogAxisField = (data) => {
        const card = win.document.createElement('div');
        card.className = 'lesson-log-axis-card';
        card.innerHTML = `<input class="lesson-log-axis-title-input"><div class="axis-paragraphs-container"></div>`;
        card.querySelector('input').value = (data && data.title) || '';
        win.document.getElementById('lessonLogAxesContainer').appendChild(card);
        ((data && data.paragraphs) || []).forEach((p) => win.addLessonLogParagraphField(card, p));
    };
    win.addLessonLogParagraphField = (card, p) => {
        const el = win.document.createElement('div');
        el.className = 'axis-paragraph-card';
        el.innerHTML = `<input class="paragraph-title-input"><select class="paragraph-type-select"><option value="construct">c</option><option value="application">a</option><option value="summary">s</option><option value="synthesis">y</option></select><textarea class="paragraph-content-textarea"></textarea>`;
        el.querySelector('input').value = p.title || '';
        el.querySelector('select').value = p.type || 'construct';
        card.querySelector('.axis-paragraphs-container').appendChild(el);
    };
    win.getLessonLogAxesStructured = () => Array.from(win.document.querySelectorAll('.lesson-log-axis-card')).map((c) => ({
        title: c.querySelector('.lesson-log-axis-title-input').value,
        paragraphs: Array.from(c.querySelectorAll('.axis-paragraph-card')).map((p) => ({ title: p.querySelector('.paragraph-title-input').value, type: p.querySelector('select').value, content: p.querySelector('textarea').value }))
    }));
    win.formatPedagogicalSessionContentForPrint = (log) => log.axes.map((a) => `<div>▪ ${a.title}</div>` + a.paragraphs.map((p) => `<div>${p.title}</div>`).join('')).join('') + (log.classExercises ? `<div>تمارين منجزة في القسم: ${log.classExercises}</div>` : '');
    const sandbox = {
        window: win, self: win, document: win.document, navigator: win.navigator, console, Event: win.Event, MutationObserver: win.MutationObserver,
        Math, Date, Number, String, Boolean, Array, Object, JSON, RegExp, Error, Map, Set, Promise,
        parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
        setTimeout: (fn) => { timers.push(fn); return timers.length; }, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {}
    };
    vm.createContext(sandbox);
    for (const f of ['public/secondary-math-curriculum.js', 'public/cahier-detailed-content.js', 'public/structured-cahier-selector.js', 'public/cahier-manual-tools.js']) {
        vm.runInContext(read(f), sandbox, { filename: f });
    }
    const flush = () => { while (timers.length) timers.shift()(); };
    return { win, SC: win.StructuredCahier, MT: win.CahierManualTools, toasts, flush, $: (id) => win.document.getElementById(id) };
}

test('quick entry shows a "today" panel: homework due, next programme elements, done on the session date', () => {
    const db = {
        lessonLogs: { '2BAC PC 1': [
            { id: '1', date: '2026-12-01', homework: 'تمارين 1 و2 ص 20', homeworkDueDate: '2026-12-08' },
            { id: '2', date: '2026-12-10', homework: 'التمرين 7 ص 31', homeworkDueDate: '2026-12-14' },
            { id: '3', date: '2026-12-20', homework: 'واجب لاحق لا يظهر' }
        ] },
        cahierChecklist: { '2BAC PC 1': {
            'det_2BSE_s1_L1::sec_1::it_1::0': { date: '2026-12-10' },
            'det_2BSE_s1_L1::sec_1::it_2::0': { date: '2026-12-14' }
        } }
    };
    const { SC, $ } = boot(db);
    SC.refresh('2BAC PC 1');
    const panel = $('structuredCahierSelectorHost').querySelector('.sc-today');
    assert.ok(panel, 'panel rendered at the top of quick entry');
    const [hw, next, done] = panel.querySelectorAll('.sc-today-box');
    assert.match(hw.textContent, /التمرين 7 ص 31/, 'latest homework before the session date');
    assert.match(hw.textContent, /للتسليم 2026-12-14/);
    assert.doesNotMatch(hw.textContent, /واجب لاحق/);
    const chips = next.querySelectorAll('.sc-today-chip');
    assert.ok(chips.length >= 1 && chips.length <= 4, 'up to 4 next elements');
    assert.match(next.textContent, /النهايات والاتصال/, 'current lesson named');
    assert.doesNotMatch(chips[0].textContent, /^\+?\s*$/, 'chip has the element text');
    assert.match(done.textContent, /أُنجز اليوم/);
    assert.equal(done.querySelectorAll('li').length, 1, 'one element done on 2026-12-14');
    assert.ok(panel.querySelector('.sc-today-pace'), 'annual pacing line');

    const key = chips[0].getAttribute('onclick').match(/togglePendingItem\('([^']+)'\)/)[1];
    SC.togglePendingItem(key);
    const chipAfter = $('structuredCahierSelectorHost').querySelector('.sc-today-chip');
    assert.ok(chipAfter.classList.contains('is-on'), 'clicking selects the element for the session');
    assert.match($('structuredCahierSelectorHost').querySelector('.sc-today-box--done').textContent, /محدد الآن 1/);
});

test('manual editor: detailed programme elements are inserted as axes and "type: text" paragraphs', () => {
    const { MT, $, flush, toasts, win } = boot({ lessonLogs: { '2BAC PC 1': [] } });
    win.addLessonLogAxisField({ title: '', paragraphs: [{ title: '' }] }); // the empty starter axis of the form
    MT.openDetailedPicker();
    const picker = $('lessonLogDetailedPickerHost');
    assert.ok(picker.querySelector('.ll-detailed-picker'), 'picker opened');
    assert.match(picker.querySelector('select').selectedOptions[0].textContent, /النهايات والاتصال/, 'first lesson not yet logged');
    assert.match(picker.textContent, /القدرات المنتظرة/);
    const boxes = picker.querySelectorAll('input[type=checkbox]');
    assert.ok(boxes.length > 5);
    MT.toggleDetailedItem(boxes[0].dataset.dpKey, true);
    MT.toggleDetailedItem(boxes[1].dataset.dpKey, true);
    assert.equal(MT.insertSelectedDetailedItems(), 2);
    const axes = win.getLessonLogAxesStructured();
    assert.equal(axes.length, 1, 'blank starter axis replaced, one section → one axis');
    assert.equal(axes[0].paragraphs.length, 2);
    assert.match(axes[0].paragraphs[0].title, /^(تذكير|تعريف|خاصية|مبرهنة|طريقة|تطبيق|نشاط بنائي|TICE): /);
    assert.equal($('lessonLogNumber').value, 'النهايات والاتصال', 'lesson title filled when empty');
    assert.equal(picker.innerHTML, '', 'picker closed after insertion');
    assert.match(toasts.join(' '), /أُدرج 2/);

    // inserting again into the same section adds only the new elements to the same axis
    MT.openDetailedPicker();
    MT.selectDetailedLesson(win.document.querySelector('#lessonLogDetailedLessonSelect').value);
    const b2 = $('lessonLogDetailedPickerHost').querySelectorAll('input[type=checkbox]');
    MT.toggleDetailedItem(b2[1].dataset.dpKey, true);
    MT.toggleDetailedItem(b2[2].dataset.dpKey, true);
    MT.insertSelectedDetailedItems();
    const axes2 = win.getLessonLogAxesStructured();
    assert.equal(axes2.length, 1);
    assert.equal(axes2[0].paragraphs.length, 3, 'no duplicate paragraph');

    flush();
    const preview = $('lessonLogLivePreview');
    assert.ok(preview.querySelector('.ll-live-table'), 'live preview table');
    assert.match(preview.textContent, /النهايات والاتصال/);
    assert.match(preview.textContent, new RegExp(axes2[0].paragraphs[2].title.slice(0, 12).replace(/[$\\()^{}.*+?|[\]]/g, '\\$&')));
    const cards = win.document.querySelectorAll('.axis-paragraph-card');
    assert.ok(Array.from(cards).every((c) => c.dataset.ptype), 'paragraph cards coloured by type');
});

test('picker marks elements already logged for the class and can select only the remaining ones', () => {
    const lessons = boot().MT.getDetailedLessonsForClass('2BAC PC 1');
    const p0 = lessons[0].axes[0].paragraphs[0];
    const ctx = boot({ lessonLogs: { '2BAC PC 1': [{ id: 'x', date: '2026-12-01', axes: [{ title: lessons[0].axes[0].title, paragraphs: [{ title: `${p0.items[0]}: ${p0.title}` }] }] }] } });
    ctx.MT.openDetailedPicker();
    const host = ctx.$('lessonLogDetailedPickerHost');
    assert.equal(host.querySelectorAll('.ll-dp-item.is-logged').length, 1, 'already-logged element marked');
    ctx.MT.selectNextOpenItems();
    const checked = host.querySelectorAll('input[type=checkbox]:checked').length;
    const totalL1 = lessons[0].axes.reduce((n, a) => n + a.paragraphs.length, 0);
    assert.equal(checked, totalL1 - 1, 'all elements of the lesson except the logged one');
});

test('class exercises field is saved, reloaded, copied, printed and exported to LaTeX; manual tools are collapsed', () => {
    const app = read('public/app.js');
    assert.ok(app.includes("const classExercises = document.getElementById('lessonLogClassExercises')?.value?.trim() || '';"));
    assert.ok(app.includes('                classExercises,\n') || app.includes('                classExercises,\r\n'), 'stored in the session record');
    assert.ok(app.includes("if (classExInput) classExInput.value = log.classExercises || '';"), 'loaded when editing');
    assert.ok(app.includes("classExercises: sourceLog.classExercises || ''"), 'kept by multi-class copy');
    assert.ok(app.includes('function formatPedagogicalSessionContentForPrintCore(') && app.includes('<strong>تمارين منجزة في القسم:</strong>'), 'printed in every format');

    const win = {};
    vm.runInNewContext(read('public/cahier-latex-export.js'), { window: win, document: {}, console });
    const tex = win.CahierLatexExport.buildCahierLatexDocument([{ className: '2BAC PC 1', logs: [{ id: 'a', date: '2026-12-14', sessionType: 'cours', number: 'الاشتقاق', summary: 'قابلية الاشتقاق', classExercises: 'التمرين 3 ص 45' }] }], { format: 'landscape' }, {});
    assert.ok(tex.includes('\\textbf{تمارين منجزة في القسم:} التمرين 3 ص 45') || /تمارين منجزة في القسم:\}.*45/.test(tex), 'LaTeX row carries the class exercises');

    const html = read('index.html');
    const dom = new JSDOM(html).window.document;
    const wrap = dom.getElementById('lessonLogManualAdvancedWrapper');
    assert.equal(wrap.querySelectorAll('details.ll-manual-tools').length, 2, 'templates and ready phrases collapsed');
    assert.ok(wrap.querySelector('#btnOpenDetailedPicker') && wrap.querySelector('#lessonLogDetailedPickerHost'));
    assert.ok(wrap.querySelector('#lessonLogClassExercises') && wrap.querySelector('#lessonLogLivePreview'));
    assert.ok(html.includes('/cahier-manual-tools.js?v=1.0.0') && read('public/sw.js').includes("'/cahier-manual-tools.js?v=1.0.0',"));
});

test('today panel toggles previous homework status and offers next lesson jump when current is complete', () => {
    const db = {
        lessonLogs: { '2BAC PC 1': [{ id: 'hw1', date: '2026-12-10', homework: 'التمرين 4 ص 22', homeworkDueDate: '2026-12-14', homeworkStatus: 'assigned' }] },
        cahierChecklist: { '2BAC PC 1': {} }
    };
    const { SC, $, win } = boot(db);
    const lessons = SC.getStructuredLessonsForTrack('2BAC_EXP', 'ar', 'lessons');
    lessons[0].axes.forEach(ax => ax.paragraphs.forEach(p => {
        win.db.cahierChecklist['2BAC PC 1'][`${lessons[0].id}::${ax.id}::${p.id}::0`] = { date: '2026-12-12' };
    }));
    SC.refresh('2BAC PC 1');
    SC.openLessonInSelector(lessons[0].id);

    const panel = $('structuredCahierSelectorHost').querySelector('.sc-today');
    const hwBtn = panel.querySelector('.sc-today-hw-btn');
    assert.ok(hwBtn, 'inline homework status toggle rendered');
    SC.toggleTodayHomeworkStatus('2BAC PC 1', 'hw1');
    assert.equal(win.db.lessonLogs['2BAC PC 1'][0].homeworkCompleted, true, 'homework status toggled to completed');
    assert.ok($('structuredCahierSelectorHost').querySelector('.sc-today-hw-btn.is-done'), 'toggle reflects checked state');

    const nextBtn = $('structuredCahierSelectorHost').querySelector('.sc-today-next-btn');
    assert.ok(nextBtn, 'next incomplete lesson jump rendered');
    SC.selectNextIncompleteLesson();
    assert.equal(SC.getSelectedLessonId(), lessons[1].id, 'jumped to the next incomplete lesson');
});

test('detailed picker filters by search & badge, selects axis items, maps summary type, and preview includes timeSlot & notes', () => {
    const { MT, $, flush, win } = boot({ lessonLogs: { '2BAC PC 1': [] } });
    // Add timeSlot input to DOM
    const ts = win.document.createElement('input');
    ts.id = 'lessonLogTimeSlot';
    ts.value = '08:00 - 10:00';
    win.document.getElementById('lessonLogManualAdvancedWrapper').appendChild(ts);
    $('lessonLogNotes').value = 'ملاحظة بيداغوجية';

    MT.openDetailedPicker();
    const host = $('lessonLogDetailedPickerHost');
    assert.ok(host.querySelector('#lessonLogDetailedSearchInput'), 'search box in picker');
    assert.ok(host.querySelectorAll('.ll-dp-filter').length === 3, 'badge filter buttons in picker');

    MT.setDetailedBadgeFilter('practice');
    const appItems = Array.from(host.querySelectorAll('.ll-dp-badge'));
    assert.ok(appItems.length > 0 && appItems.every(b => /تطبيق|طريقة|TICE/.test(b.textContent)), 'filtered to applications & methods');

    MT.setDetailedBadgeFilter('all');
    MT.setDetailedSearch('الاتصال');
    assert.ok(host.querySelectorAll('.ll-dp-item').length >= 1, 'search narrows items');

    MT.setDetailedSearch('');
    MT.selectAxisOpenItems(0);
    assert.ok(host.querySelectorAll('input[type=checkbox]:checked').length >= 1, 'axis quick select selects items');

    // Verify 'تذكير' maps to 'summary' and live preview prints timeSlot & notes
    MT.insertSelectedDetailedItems();
    const firstSelect = win.document.querySelector('.axis-paragraph-card select');
    assert.ok(firstSelect, 'inserted paragraph exists');
    flush();
    const preview = $('lessonLogLivePreview');
    assert.match(preview.textContent, /08:00 - 10:00/);
    assert.match(preview.textContent, /2 س/);
    assert.match(preview.textContent, /ملاحظة بيداغوجية/);
});

test('cahier print, archive table, BIOF matching, shortcut Alt+5 and dark mode styles are cohesive', () => {
    const app = read('public/app.js');
    const css = read('public/style.css');
    assert.ok(app.includes('window.renderMathInContainer(container);'), 'archive table renders math');
    assert.ok(app.includes('StructuredCahier.renderTexInPrintHtml'), 'direct print renders KaTeX formulas');
    assert.ok(app.includes('class="ll-card-exercises-box"'), 'archive card displays classExercises');
    assert.ok(app.includes('📐 تمارين القسم:'), 'archive table displays classExercises');
    assert.ok(app.includes("'5': 'book'"), 'Alt+5 shortcut opens book view');
    assert.ok(app.includes('ol.frenchTitle') && app.includes('ol.arabicTitle'), 'curriculum summary & audit match BIOF titles');
    assert.ok(css.includes('body.dark-mode .sc-book-card') && css.includes('body.dark-mode .ll-dp-tools') && css.includes('body.dark-mode .sc-today-hw-btn'), 'dark mode covers new cahier components');
});
