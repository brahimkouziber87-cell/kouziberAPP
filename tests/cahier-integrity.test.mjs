// دفتر النصوص: لا معلومات مضللة في الوثيقة الرسمية (مزامنة مسار، توقيت مفترض، أسبوع دراسي بدون عطل)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

// تقويم 2026/2027 مبسط: انطلاق الدراسة الثلاثاء 8 شتنبر، عطلتان بينيتان، ويوم عطلة منفرد
const MILESTONES = [{ id: 'ms_classes_start_2026', category: 'start', title: 'انطلاق الدراسة الفعلية', startDate: '2026-09-08', endDate: '2026-09-08' }];
const HOLIDAYS = [
    { startDate: '2026-10-18', endDate: '2026-10-25' },
    { startDate: '2026-11-06', endDate: '2026-11-06' },
    { startDate: '2026-12-06', endDate: '2026-12-13' }
];

function loadStructuredCahier({ withCalendar = true } = {}) {
    const dom = new JSDOM('<!doctype html><html dir="rtl" lang="ar"><body></body></html>', { url: 'https://localhost:3000/' });
    const win = dom.window;
    win.db = { classes: {}, lessonLogs: {} };
    if (withCalendar) {
        win.getAcademicMilestones = () => MILESTONES;
        win.getOfficialHolidays = () => HOLIDAYS;
    }
    const sandbox = {
        window: win, self: win, document: win.document, navigator: win.navigator, console,
        Math, Date, Number, String, Boolean, Array, Object, JSON, RegExp, Error, Map, Set, Promise,
        parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent,
        setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {}
    };
    vm.createContext(sandbox);
    vm.runInContext(read('public/structured-cahier-selector.js'), sandbox, { filename: 'structured-cahier-selector.js' });
    return win.StructuredCahier;
}

test('school week counts from the real start of classes and skips weeks that are entirely holidays', () => {
    const { computeSchoolWeekNumber: week } = loadStructuredCahier();
    assert.equal(week('2026-09-08'), 1, 'first week of classes');
    assert.equal(week('2026-09-14'), 2);
    assert.equal(week('2026-10-30'), 7, 'the 19-24 Oct holiday week is not counted');
    assert.equal(week('2026-11-06'), 8, 'a single holiday day does not remove its week');
    assert.equal(week('2026-12-04'), 12);
    assert.equal(week('2026-12-09'), 12, 'a date inside a holiday week keeps the last school week');
    assert.equal(week('2026-12-14'), 13, 'the 7-12 Dec holiday week is not counted');
});

test('school week falls back to 1 September for another school year or when no calendar is loaded', () => {
    assert.equal(loadStructuredCahier().computeSchoolWeekNumber('2025-10-01'), 5);
    assert.equal(loadStructuredCahier({ withCalendar: false }).computeSchoolWeekNumber('2026-09-29'), 5);
});

test('annual pacing compares actual progress with the expected share of the current school week', () => {
    const { getAnnualPacing } = loadStructuredCahier();
    const late = getAnnualPacing(0, '2026-12-04');
    assert.equal(late.week, 12);
    assert.equal(late.expectedPct, 35);
    assert.equal(late.status, 'late');
    assert.match(late.label, /متأخر عن التوزيع السنوي بـ 35%/);
    assert.equal(getAnnualPacing(30, '2026-12-04').status, 'on_track');
    assert.equal(getAnnualPacing(50, '2026-12-04').status, 'ahead');
});

test('the official print uses the same pacing rule as the screen', () => {
    const appSrc = read('public/app.js');
    assert.ok(appSrc.includes('window.StructuredCahier.getAnnualPacing(completionPct)'), 'print banner must compare with the expected weekly progress');
    assert.ok(!/pacingStatusText = 'في بداية التدرج السنوي للمقرر';[\s\S]{0,400}\$\{pacingStatusText\} \(\$\{completionPct\}%\)/.test(appSrc), 'print must not show a date-blind pacing label');
});

test('the Massar "sync" is described as a local export, never as a transmission to Massar', () => {
    const src = read('public/structured-cahier-selector.js');
    assert.ok(!src.includes('ربط تلقائي بمسار'), 'no "auto-linked with Massar" label');
    assert.ok(!src.includes('تم تفعيل الربط التلقائي للأنشطة المنجزة مع منظومة مسار'));
    assert.ok(!/تمت مزامنة[^`]*منظومة مسار/.test(src), 'export toast must not claim a sync with Massar');
    assert.ok(src.includes('ارفعه يدوياً إلى منصة مسار'), 'export toast tells the teacher to upload the file');
});

test('an empty time list is filled with a blank first choice and saving without a time is refused', () => {
    const appSrc = read('public/app.js');
    const start = appSrc.indexOf('        function updateLessonLogTimeSlotOptions(');
    const end = appSrc.indexOf('        function onLessonLogTimeSlotChanged(');
    assert.ok(start > 0 && end > start, 'time slot helpers found in app.js');
    const dom = new JSDOM('<!doctype html><body><select id="lessonLogTimeSlot"></select><input id="lessonLogCustomTime"><select id="lessonLogDuration"><option value="2" selected>2</option></select></body>', { url: 'https://localhost:3000/' });
    const win = dom.window;
    const toasts = [];
    win.notifySafeToast = (m) => toasts.push(m);
    const sandbox = { window: win, document: win.document, String, Array, Object };
    vm.createContext(sandbox);
    vm.runInContext(
        'function getStandardSlotsForDuration() { return [{ value: "08:00 - 10:00", label: "08:00 - 10:00" }, { value: "10:00 - 12:00", label: "10:00 - 12:00" }]; }\n' +
        appSrc.slice(start, end),
        sandbox, { filename: 'lesson-log-time-slot.vm.js' }
    );
    const select = win.document.getElementById('lessonLogTimeSlot');
    assert.equal(win.requireLessonLogFormTimeSlot(), null, 'no time chosen → save refused');
    assert.equal(toasts.length, 1);
    assert.ok(select.options.length > 1, 'the empty list was filled so the teacher can pick a time');
    assert.equal(select.options[0].value, '');
    assert.equal(select.value, '', 'no time is pre-selected');
    select.value = '10:00 - 12:00';
    assert.equal(win.requireLessonLogFormTimeSlot(), '10:00 - 12:00');
    select.value = 'custom';
    win.document.getElementById('lessonLogCustomTime').value = ' 09:15 - 11:15 ';
    assert.equal(win.readLessonLogFormTimeSlot(), '09:15 - 11:15');
});

test('official headers never assume a region or school when the teacher profile is empty', () => {
    const appSrc = read('public/app.js');
    assert.ok(!/\|\|\s*'[^']*جهة الرباط[^']*'/.test(appSrc), 'no Rabat-Salé-Kénitra default academy');
    assert.ok(appSrc.includes("const academy = teacher.academy || blankLine;"), 'inspection cover leaves the academy blank');
    assert.ok(appSrc.includes("(db.teacherProfile && db.teacherProfile.school) || '..............................';"), 'official header leaves the school blank');
    assert.ok(appSrc.includes('وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل'), 'ministry name confirmed by the teacher is kept');
});

test('a session is never saved with an assumed time slot', () => {
    const appSrc = read('public/app.js');
    const scSrc = read('public/structured-cahier-selector.js');
    assert.ok(!/getElementById\('lessonLogTimeSlot'\)\?\.value \|\| '08:00 - 10:00'/.test(appSrc + scSrc), 'no 08:00 - 10:00 fallback when reading the form');
    assert.ok(appSrc.includes("const timeSlot = requireLessonLogFormTimeSlot();\n") || appSrc.includes("const timeSlot = requireLessonLogFormTimeSlot();\r\n"), 'manual save requires a time slot');
    assert.ok(scSrc.includes("window.requireLessonLogFormTimeSlot() === null) return;"), 'structured quick save requires a time slot');
    assert.ok(appSrc.includes("placeholderOpt.textContent = '— حدد توقيت الحصة —';"), 'time list starts with an empty choice');
    assert.ok(!/log\.timeSlot \|\| '08:00 - 10:00'/.test(appSrc), 'old sessions without a time show "unspecified", not 08:00 - 10:00');
});
