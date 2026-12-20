/**
 * محرك التقرير الأسبوعي الموحد الجاهز للطباعة A4 (مستوحى من weeklyReport.ts).
 */
(function (root) {
    'use strict';

    function esc(val) {
        if (root && root.SafeHtml && typeof root.SafeHtml.escapeHtml === 'function') {
            return root.SafeHtml.escapeHtml(val);
        }
        return val === null || val === undefined
            ? ''
            : String(val).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function toIsoDate(d) {
        return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
    }

    function parseIso(str) {
        const m = String(str || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!m) return new Date();
        return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    }

    function getWeekBounds(refDateStr) {
        const d = parseIso(refDateStr);
        const day = d.getUTCDay(); // 0=Sun..6=Sat
        const diffToMon = day === 0 ? -6 : 1 - day;
        const mon = new Date(d.getTime());
        mon.setUTCDate(d.getUTCDate() + diffToMon);
        const sun = new Date(mon.getTime());
        sun.setUTCDate(mon.getUTCDate() + 6);
        return { from: toIsoDate(mon), to: toIsoDate(sun) };
    }

    function inRange(dateStr, from, to) {
        const clean = String(dateStr || '').slice(0, 10);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return false;
        return clean >= from && clean <= to;
    }

    function buildWeeklyReportSummary(db, options) {
        const opts = options || {};
        const bounds = opts.fromDate && opts.toDate
            ? { from: String(opts.fromDate).slice(0, 10), to: String(opts.toDate).slice(0, 10) }
            : getWeekBounds(opts.refDate || toIsoDate(new Date()));
        const classFilter = opts.className && opts.className !== 'ALL' ? String(opts.className) : 'ALL';
        const data = db || {};
        const lessonLogsMap = (data.lessonLogs && typeof data.lessonLogs === 'object') ? data.lessonLogs : {};
        const records = Array.isArray(data.records) ? data.records : [];
        const classNames = classFilter === 'ALL'
            ? Array.from(new Set(Object.keys(data.classes || {}).concat(Object.keys(lessonLogsMap))))
            : [classFilter];

        const activeDays = new Set();
        const chronologicalEntries = [];
        const classSummaries = [];
        let totalLessonSessions = 0;
        let totalHours = 0;
        let totalAbsences = 0;
        let totalExams = 0;
        let totalHomework = 0;

        classNames.forEach(function (cls) {
            const logs = Array.isArray(lessonLogsMap[cls]) ? lessonLogsMap[cls] : [];
            let clsSessions = 0;
            let clsHours = 0;
            let clsAbs = 0;
            let clsExams = 0;
            let clsHomework = 0;
            const entries = [];

            logs.forEach(function (lg) {
                if (!lg || !inRange(lg.date, bounds.from, bounds.to)) return;
                const dKey = String(lg.date).slice(0, 10);
                activeDays.add(dKey);
                const durMatch = String(lg.duration || '').replace(',', '.').match(/\d+(?:\.\d+)?/);
                const hours = durMatch ? Number(durMatch[0]) : 0;
                const isExam = /فرض|محروس|اختبار|examen|ds\b|devoir\s*surveill/i.test(String((lg.type || '') + ' ' + (lg.number || '')));
                const hasHw = Boolean(lg.homework && String(lg.homework).trim());
                clsSessions += 1;
                clsHours += hours;
                if (isExam) clsExams += 1;
                if (hasHw) clsHomework += 1;
                const entry = {
                    kind: isExam ? 'exam' : 'lesson',
                    date: dKey,
                    className: cls,
                    title: String(lg.number || lg.title || ''),
                    content: String(lg.content || ''),
                    homework: String(lg.homework || ''),
                    note: String(lg.notes || lg.observations || ''),
                    hours: hours
                };
                entries.push(entry);
                chronologicalEntries.push(entry);
            });

            records.forEach(function (rec) {
                if (!rec || rec.className !== cls || !inRange(rec.date, bounds.from, bounds.to)) return;
                if (rec.status === 'absent' || rec.type === 'absence' || rec.absent === true) {
                    clsAbs += 1;
                    activeDays.add(String(rec.date).slice(0, 10));
                }
            });

            totalLessonSessions += clsSessions;
            totalHours += clsHours;
            totalAbsences += clsAbs;
            totalExams += clsExams;
            totalHomework += clsHomework;

            classSummaries.push({
                className: cls,
                sessionsCount: clsSessions,
                hours: Number(clsHours.toFixed(2)),
                absencesCount: clsAbs,
                examsCount: clsExams,
                homeworkCount: clsHomework,
                entries: entries.sort(function (a, b) { return a.date.localeCompare(b.date); })
            });
        });

        chronologicalEntries.sort(function (a, b) { return a.date.localeCompare(b.date); });

        return {
            fromDate: bounds.from,
            toDate: bounds.to,
            classFilter: classFilter,
            totalActivities: chronologicalEntries.length,
            totalLessonSessions: totalLessonSessions,
            totalHours: Number(totalHours.toFixed(2)),
            totalAbsences: totalAbsences,
            totalExams: totalExams,
            totalHomework: totalHomework,
            activeDaysCount: activeDays.size,
            classSummaries: classSummaries,
            chronologicalEntries: chronologicalEntries
        };
    }

    function buildWeeklyReportPrintHtml(summary, teacherProfile) {
        const s = summary || { fromDate: '', toDate: '', totalLessonSessions: 0, totalHours: 0, totalAbsences: 0, totalExams: 0, classSummaries: [], chronologicalEntries: [] };
        const tp = teacherProfile || {};
        const teacherName = esc(tp.name || '');
        const school = esc(tp.school || '');
        const academy = esc(tp.academy || '');
        const year = esc(tp.academicYear || '');
        const rows = (s.chronologicalEntries || []).map(function (e, idx) {
            return '<tr>' +
                '<td>' + (idx + 1) + '</td>' +
                '<td>' + esc(e.date) + '</td>' +
                '<td>' + esc(e.className) + '</td>' +
                '<td><strong>' + esc(e.title) + '</strong>' + (e.content ? '<br><small>' + esc(e.content) + '</small>' : '') + '</td>' +
                '<td>' + esc(e.hours || '-') + '</td>' +
                '<td>' + esc(e.homework || '—') + '</td>' +
                '<td>' + esc(e.note || '—') + '</td>' +
                '</tr>';
        }).join('');

        return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
            '<title>التقرير الأسبوعي — ' + esc(s.fromDate) + ' / ' + esc(s.toDate) + '</title>' +
            '<style>@page{size:A4;margin:12mm;}body{font-family:Cairo,Arial,sans-serif;color:#0f172a;font-size:11.5px;line-height:1.5;}header{border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;}.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0;}.kpi{border:1px solid #cbd5e1;border-radius:6px;padding:6px 8px;background:#f8fafc;text-align:center;}.kpi strong{display:block;font-size:16px;color:#1e3a8a;}table{width:100%;border-collapse:collapse;margin-top:8px;}th,td{border:1px solid #cbd5e1;padding:5px;vertical-align:top;}th{background:#f1f5f9;font-weight:800;}footer{margin-top:18px;display:flex;justify-content:space-between;font-weight:700;}</style></head><body>' +
            '<header><div><div><strong>المملكة المغربية</strong></div><div>وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</div>' + (academy ? '<div>الأكاديمية الجهوية: ' + academy + '</div>' : '') + (school ? '<div>المؤسسة: ' + school + '</div>' : '') + '</div>' +
            '<div style="text-align:left;"><div><strong>التقرير الأسبوعي الموحد</strong></div><div>من ' + esc(s.fromDate) + ' إلى ' + esc(s.toDate) + '</div>' + (teacherName ? '<div>الأستاذ(ة): ' + teacherName + '</div>' : '') + (year ? '<div>الموسم: ' + year + '</div>' : '') + '</div></header>' +
            '<section class="kpis">' +
            '<div class="kpi"><strong>' + esc(s.totalLessonSessions) + '</strong><span>الحصص المنجزة</span></div>' +
            '<div class="kpi"><strong>' + esc(s.totalHours) + ' س</strong><span>الغلاف الزمني</span></div>' +
            '<div class="kpi"><strong>' + esc(s.totalAbsences) + '</strong><span>حالات الغياب</span></div>' +
            '<div class="kpi"><strong>' + esc(s.totalExams) + '</strong><span>الفروض المحروسة</span></div>' +
            '</section>' +
            '<table><thead><tr><th>#</th><th>التاريخ</th><th>القسم</th><th>المحتوى المنجز</th><th>المدة (س)</th><th>الواجب المنزلي</th><th>الملاحظات</th></tr></thead><tbody>' +
            (rows || '<tr><td colspan="7" style="text-align:center;">لا توجد حصص مسجلة في هذا الأسبوع</td></tr>') +
            '</tbody></table>' +
            '<footer><span>توقيع الأستاذ(ة)</span><span>توقيع الإدارة التربوية</span><span>توقيع السيد(ة) المفتش(ة)</span></footer>' +
            '</body></html>';
    }

    const api = {
        getWeekBounds: getWeekBounds,
        buildWeeklyReportSummary: buildWeeklyReportSummary,
        buildWeeklyReportPrintHtml: buildWeeklyReportPrintHtml
    };

    if (root) root.WeeklyReportEngine = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
