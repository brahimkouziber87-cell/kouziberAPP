/* escape-fallback */ if (typeof window !== 'undefined') {
    if (!window.escapeHtml) window.escapeHtml = (v) => (v === null || v === undefined) ? '' : String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
/**
 * ====================================================================
 * نظام توليد الملخص الأسبوعي الآلي للغياب (7 أيام) وإرساله للإدارة
 * Automated Weekly Absence Summary (7 Days) & 1-Click Admin Dispatch
 * ====================================================================
 * يتيح للأستاذ توليد ملخص أسبوعي آلي دقيق يرصد التلاميذ الذين تجاوزوا
 * عتبة غياب محددة خلال آخر 7 أيام، مع استعراض الحصص والمبررات،
 * وخيار إرسال التقرير وتوثيقه رسمياً لدى إدارة المؤسسة بنقرة واحدة.
 */

(function (window) {
    'use strict';

    // الحالة العامة للملخص الأسبوعي
    const _weeklyState = {
        classFilter: 'all',
        threshold: 3, // الافتراضي: 3 ساعات غياب في الأسبوع
        absenceType: 'all', // 'all' | 'unjustified' | 'justified'
        endDate: '', // سيتم ضبطه تلقائياً على تاريخ اليوم
        sort: 'hours_desc' // 'hours_desc' | 'severity' | 'name' | 'class'
    };

    const ARABIC_WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

    function escapeHtml(str) {
        if (window.SafeHtml && typeof window.SafeHtml.escapeHtml === 'function') return window.SafeHtml.escapeHtml(str);
        return str === null || str === undefined ? '' : String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function escapeJsAttr(str) {
        return escapeHtml(String(str ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r|\n/g, ' '));
    }

    function getClassStudentsSafe(className) {
        const raw = window.db && window.db.classes ? window.db.classes[className] : null;
        return Array.isArray(raw) ? raw : (raw && Array.isArray(raw.students) ? raw.students : []);
    }

    function getDynamicAcademicYear() {
        const now = (typeof window.getAppNow === 'function') ? window.getAppNow() : new Date();
        const y = now.getFullYear();
        const m = now.getMonth() + 1;
        return m >= 8 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
    }

    function sanitizeFilenamePart(str) {
        return String(str || '').replace(/[\\/?*[\]:"<>|\s]+/g, '_').replace(/^_+|_+$/g, '');
    }

    /**
     * الحصول على تاريخ اليوم بنسق YYYY-MM-DD
     */
    function getTodayIsoDate() {
        const now = (typeof window.getAppNow === 'function') ? window.getAppNow() : new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    /**
     * طرح عدد أيام من تاريخ معين بنسق YYYY-MM-DD
     */
    function subtractDaysIso(dateStr, days) {
        try {
            const [y, m, d] = dateStr.split('-').map(Number);
            const dateObj = new Date(y, m - 1, d);
            dateObj.setDate(dateObj.getDate() - days);
            const resY = dateObj.getFullYear();
            const resM = String(dateObj.getMonth() + 1).padStart(2, '0');
            const resD = String(dateObj.getDate()).padStart(2, '0');
            return `${resY}-${resM}-${resD}`;
        } catch (e) {
            return dateStr;
        }
    }

    /**
     * اسم يوم الأسبوع بالعربية من تاريخ YYYY-MM-DD
     */
    function getArabicDayName(dateStr) {
        try {
            const [y, m, d] = dateStr.split('-').map(Number);
            const dateObj = new Date(y, m - 1, d);
            return ARABIC_WEEKDAYS[dateObj.getDay()] || '';
        } catch (e) {
            return '';
        }
    }

    /**
     * حساب معطيات الملخص الأسبوعي الآلي (7 أيام)
     */
    function getWeeklyAbsenceSummaryData(customOpts = {}) {
        const db = window.db || {};
        const classes = db.classes || {};
        const records = db.records || [];
        const behaviors = db.behaviors || {};

        const opts = { ..._weeklyState, ...customOpts };
        const endDate = opts.endDate || getTodayIsoDate();
        const startDate = subtractDaysIso(endDate, 6); // 7 أيام كاملة تشمل تاريخ البداية والنهاية
        const threshold = parseFloat(opts.threshold) || 3;
        const classFilter = opts.classFilter || 'all';
        const absenceType = opts.absenceType || 'all';

        const atRiskStudents = [];
        let allStudentsCount = 0;
        let totalPeriodAbsenceHours = 0;
        let unjustifiedHoursSum = 0;
        let justifiedHoursSum = 0;

        const classAbsenceStats = {};
        const weekdayAbsenceMap = {};
        ARABIC_WEEKDAYS.forEach(day => { weekdayAbsenceMap[day] = 0; });

        // تجميع الأقسام المطلوب فحصها
        const targetClasses = (classFilter === 'all')
            ? Object.keys(classes)
            : (classes[classFilter] ? [classFilter] : []);

        targetClasses.forEach(className => {
            classAbsenceStats[className] = {
                totalStudents: getClassStudentsSafe(className).length,
                atRiskCount: 0,
                absenceHours: 0
            };
        });

        // خريطة لتسريع البحث عن غيابات التلميذ في فترة الـ 7 أيام
        // studentId_className -> array of records in range
        const studentWeeklyRecords = new Map();

        for (let i = 0; i < records.length; i++) {
            const r = records[i];
            if (!r || !r.date) continue;

            // التحقق من نطاق الـ 7 أيام
            if (r.date < startDate || r.date > endDate) continue;

            // التحقق من حالة الغياب
            const isUnjustified = (r.status === 'غائب');
            const isJustified = (r.status === 'مبرر');
            if (!isUnjustified && !isJustified) continue;

            // فلترة نوع الغياب إذا حُدد
            if (absenceType === 'unjustified' && !isUnjustified) continue;
            if (absenceType === 'justified' && !isJustified) continue;

            // استثناء العطل الرسمية ورخص الأستاذ المعفاة
            if (typeof window.isRecordProtectedHolidayOrLeave === 'function' && window.isRecordProtectedHolidayOrLeave(r)) {
                continue;
            }
            if (typeof window.isAbsenceDisabledOnDate === 'function' && window.isAbsenceDisabledOnDate(r.date, r.session)) {
                continue;
            }

            const dur = (typeof window.getRecordAbsenceDuration === 'function')
                ? window.getRecordAbsenceDuration(r)
                : (r.part === 'h1' || r.part === 'h2' ? 1 : (parseFloat(r.duration) || 1));
            totalPeriodAbsenceHours += dur;
            if (isUnjustified) unjustifiedHoursSum += dur;
            if (isJustified) justifiedHoursSum += dur;

            const dayName = getArabicDayName(r.date);
            if (weekdayAbsenceMap[dayName] !== undefined) {
                weekdayAbsenceMap[dayName] += dur;
            }

            const recCls = r.className || r.class || '';
            const key = `${r.studentId}_${recCls}`;
            if (!studentWeeklyRecords.has(key)) {
                studentWeeklyRecords.set(key, []);
            }
            studentWeeklyRecords.get(key).push({
                date: r.date,
                dayName,
                session: r.session || '1',
                duration: dur,
                part: r.part || 'all',
                status: r.status,
                justification: r.justification || ''
            });
        }

        // فحص تلاميذ الأقسام المستهدفة
        targetClasses.forEach(className => {
            const studentList = getClassStudentsSafe(className);
            allStudentsCount += studentList.length;
            const classBehaviors = behaviors[className] || {};

            studentList.forEach(std => {
                const key = `${std.id}_${className}`;
                const weeklyRecs = studentWeeklyRecords.get(key) || [];

                let weeklyUnjustified = 0;
                let weeklyJustified = 0;

                weeklyRecs.forEach(rec => {
                    const dur = (typeof window.getRecordAbsenceDuration === 'function')
                        ? window.getRecordAbsenceDuration(rec)
                        : (rec.part === 'h1' || rec.part === 'h2' ? 1 : (parseFloat(rec.duration) || 1));
                    if (rec.status === 'غائب') weeklyUnjustified += dur;
                    else if (rec.status === 'مبرر') weeklyJustified += dur;
                });

                const weeklyTotal = weeklyUnjustified + weeklyJustified;

                // تحديث إحصائيات القسم
                if (classAbsenceStats[className]) {
                    classAbsenceStats[className].absenceHours += weeklyTotal;
                }

                // حساب الغياب التراكمي طيلة الموسم للتلميذ لتقديم سياق بيداغوجي للإدارة
                let allTimeAbsenceHours = 0;
                for (let j = 0; j < records.length; j++) {
                    const r = records[j];
                    const recCls = r.className || r.class || '';
                    if (String(r.studentId) === String(std.id) && recCls === className && (r.status === 'غائب' || r.status === 'مبرر')) {
                        if (typeof window.isRecordProtectedHolidayOrLeave === 'function' && window.isRecordProtectedHolidayOrLeave(r)) continue;
                        allTimeAbsenceHours += (typeof window.getRecordAbsenceDuration === 'function')
                            ? window.getRecordAbsenceDuration(r)
                            : (r.part === 'h1' || r.part === 'h2' ? 1 : (parseFloat(r.duration) || 1));
                    }
                }

                // هل تجاوز التلميذ العتبة المحددة خلال الـ 7 أيام؟
                if (weeklyTotal >= threshold && weeklyTotal > 0) {
                    if (classAbsenceStats[className]) {
                        classAbsenceStats[className].atRiskCount++;
                    }

                    const beh = classBehaviors[std.id] || { status: 'منضبط', note: '' };

                    // تصنيف درجة الخطورة
                    let severity = 'warning'; // 'critical' | 'warning' | 'notice'
                    let severityLabel = 'تنبيه غياب أسبوعي';
                    let severityBadgeColor = '#ea580c';
                    let severityBg = '#fff7ed';

                    if (weeklyTotal >= 4 || weeklyUnjustified >= 4 || (beh.status === 'مشوش')) {
                        severity = 'critical';
                        severityLabel = 'إنذار غياب حرج (إحالة عاجلة)';
                        severityBadgeColor = '#dc2626';
                        severityBg = '#fef2f2';
                    } else if (weeklyTotal >= threshold && weeklyUnjustified >= 2) {
                        severity = 'warning';
                        severityLabel = 'تجاوز عتبة الغياب الأسبوعية';
                        severityBadgeColor = '#c2410c';
                        severityBg = '#fff7ed';
                    } else {
                        severity = 'notice';
                        severityLabel = 'متابعة أسبوعية عادية';
                        severityBadgeColor = '#d97706';
                        severityBg = '#fefce8';
                    }

                    // ترتيب الحصص حسب التاريخ
                    weeklyRecs.sort((a, b) => b.date.localeCompare(a.date));

                    atRiskStudents.push({
                        student: std,
                        id: std.id,
                        name: std.name || 'تلميذ غير مسمى',
                        massar: std.massar || 'غير مسجل',
                        orderNumber: std.orderNum || std.orderNumber || '',
                        phone: std.phone || '',
                        className,
                        weeklyTotalHours: weeklyTotal,
                        weeklyUnjustifiedHours: weeklyUnjustified,
                        weeklyJustifiedHours: weeklyJustified,
                        weeklySessions: weeklyRecs,
                        allTimeAbsenceHours,
                        behaviorStatus: beh.status || 'منضبط',
                        behaviorNote: beh.note || '',
                        severity,
                        severityLabel,
                        severityBadgeColor,
                        severityBg
                    });
                }
            });
        });

        // ترتيب النتائج حسب المحدد
        if (opts.sort === 'hours_desc') {
            atRiskStudents.sort((a, b) => b.weeklyTotalHours - a.weeklyTotalHours || b.weeklyUnjustifiedHours - a.weeklyUnjustifiedHours);
        } else if (opts.sort === 'severity') {
            const rank = { critical: 3, warning: 2, notice: 1 };
            atRiskStudents.sort((a, b) => (rank[b.severity] || 0) - (rank[a.severity] || 0) || b.weeklyTotalHours - a.weeklyTotalHours);
        } else if (opts.sort === 'name') {
            atRiskStudents.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ar'));
        } else if (opts.sort === 'class') {
            atRiskStudents.sort((a, b) => (a.className || '').localeCompare(b.className || '', 'ar') || b.weeklyTotalHours - a.weeklyTotalHours);
        }

        // تحديد القسم الأكثر غياباً
        let topClass = 'لا يوجد';
        let maxClassHours = 0;
        Object.keys(classAbsenceStats).forEach(c => {
            if (classAbsenceStats[c].absenceHours > maxClassHours) {
                maxClassHours = classAbsenceStats[c].absenceHours;
                topClass = c;
            }
        });

        // تحديد يوم الذروة في الـ 7 أيام
        let peakDayName = 'لا يوجد';
        let maxDayHours = 0;
        Object.keys(weekdayAbsenceMap).forEach(d => {
            if (weekdayAbsenceMap[d] > maxDayHours) {
                maxDayHours = weekdayAbsenceMap[d];
                peakDayName = d;
            }
        });

        const atRiskAbsenceHours = atRiskStudents.reduce((acc, s) => acc + s.weeklyTotalHours, 0);
        const unjustifiedPercent = totalPeriodAbsenceHours > 0
            ? Math.round((unjustifiedHoursSum / totalPeriodAbsenceHours) * 100)
            : 0;

        return {
            startDate,
            endDate,
            threshold,
            classFilter,
            absenceType,
            sort: opts.sort,
            students: atRiskStudents,
            allStudentsCount,
            totalPeriodAbsenceHours,
            atRiskAbsenceHours,
            unjustifiedHoursSum,
            justifiedHoursSum,
            unjustifiedPercent,
            classAbsenceStats,
            topClass,
            peakDayName,
            periodDaysCount: 7
        };
    }

    /**
     * رسم وعرض بطاقة الملخص الأسبوعي الآلي في لوحة القيادة
     */
    function renderWeeklyAbsenceSummaryCard() {
        const container = document.getElementById('dashWeeklyAbsenceSection');
        if (!container) return;

        // تهيئة تاريخ النهاية إذا لم يكن مضبوطاً
        if (!_weeklyState.endDate) {
            _weeklyState.endDate = getTodayIsoDate();
        }

        const data = getWeeklyAbsenceSummaryData();
        const classes = window.db && window.db.classes ? Object.keys(window.db.classes) : [];

        // خيارات الأقسام
        let classOptionsHtml = `<option value="all" ${data.classFilter === 'all' ? 'selected' : ''}>جميع الأقسام معاً (${classes.length})</option>`;
        classes.forEach(c => {
            classOptionsHtml += `<option value="${escapeHtml(c)}" ${data.classFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`;
        });

        const hasStudents = data.students.length > 0;

        let studentsListHtml = '';
        if (!hasStudents) {
            studentsListHtml = `
                <div style="text-align: center; padding: 32px 20px; background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 1.5px dashed #a7f3d0; border-radius: 12px; margin-top: 14px;">
                    <div style="width: 52px; height: 52px; border-radius: 50%; background: #d1fae5; color: #059669; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 10px; box-shadow: 0 4px 10px rgba(5, 150, 105, 0.15);">
                        <span data-lucide="shield-check" data-size="28"></span>
                    </div>
                    <h4 style="margin: 0 0 6px 0; color: #065f46; font-size: 1.05rem; font-weight: 800;">
                        ممتاز! انضباط تام أو عدم تجاوز لعتبة الغياب خلال آخر 7 أيام
                    </h4>
                    <p style="margin: 0 auto; max-width: 580px; font-size: 0.82rem; color: #047857; line-height: 1.6;">
                        لم يتم تسجيل أي تلميذ تجاوز عتبة <strong>${escapeHtml(data.threshold)} ساعات غياب</strong> في الفترة من <strong>${escapeHtml(data.startDate)}</strong> إلى <strong>${escapeHtml(data.endDate)}</strong>.
                        يمكنك خفض العتبة (مثلاً إلى ساعتين أو ساعة واحدة) لرصد الغيابات الطفيفة، أو مراجعة تاريخ نهاية الأسبوع.
                    </p>
                    <div style="display: flex; justify-content: center; gap: 8px; margin-top: 14px; flex-wrap: wrap;">
                        <button type="button" onclick="setWeeklySummaryThreshold(2)" style="background: #ffffff; color: #059669; border: 1px solid #6ee7b7; padding: 6px 14px; border-radius: 8px; font-size: 0.78rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">
                            <span>فحص عتبة ساعتين (≥ 2 س)</span>
                        </button>
                        <button type="button" onclick="setWeeklySummaryThreshold(1)" style="background: #ffffff; color: #059669; border: 1px solid #6ee7b7; padding: 6px 14px; border-radius: 8px; font-size: 0.78rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">
                            <span>فحص كافة الغيابات (≥ 1 س)</span>
                        </button>
                    </div>
                </div>
            `;
        } else {
            // توليد جدول وبطاقات التلاميذ المتجاوزين
            const rowsHtml = data.students.map((item, index) => {
                const sessionsBadges = item.weeklySessions.map(s => `
                    <span style="display: inline-flex; align-items: center; gap: 4px; background: ${s.status === 'غائب' ? '#fee2e2' : '#fef3c7'}; color: ${s.status === 'غائب' ? '#b91c1c' : '#b45309'}; border: 1px solid ${s.status === 'غائب' ? '#fca5a5' : '#fde68a'}; font-size: 0.7rem; font-weight: 700; padding: 2px 7px; border-radius: 6px; margin: 2px;">
                        <span>${escapeHtml(s.dayName)} ${escapeHtml(s.date.slice(5))}: ح${escapeHtml(s.session)} (${escapeHtml(s.duration)}س)</span>
                        <span style="font-size: 0.65rem; opacity: 0.85;">[${escapeHtml(s.status)}]</span>
                    </span>
                `).join('');

                return `
                    <tr style="border-bottom: 1px solid #f1f5f9; transition: background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                        <td style="padding: 12px 10px; font-weight: 800; color: #475569; text-align: center; font-size: 0.82rem;">
                            ${index + 1}
                        </td>
                        <td style="padding: 12px 10px;">
                            <div style="font-weight: 800; color: #0f172a; font-size: 0.88rem;">${escapeHtml(item.name)}</div>
                            <div style="font-size: 0.72rem; color: #64748b; margin-top: 2px; display: flex; align-items: center; gap: 6px;">
                                <span>مسار: <strong>${escapeHtml(item.massar)}</strong></span>
                                ${item.orderNumber ? `<span>• رقم: ${escapeHtml(item.orderNumber)}</span>` : ''}
                            </div>
                        </td>
                        <td style="padding: 12px 10px;">
                            <span style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; font-size: 0.75rem; font-weight: 800; padding: 3px 9px; border-radius: 6px; display: inline-block;">
                                ${escapeHtml(item.className)}
                            </span>
                        </td>
                        <td style="padding: 12px 10px; text-align: center;">
                            <div style="display: inline-flex; align-items: baseline; gap: 4px;">
                                <span style="font-size: 1.15rem; font-weight: 900; color: ${item.severityBadgeColor};">${item.weeklyTotalHours}</span>
                                <span style="font-size: 0.75rem; font-weight: 700; color: #64748b;">س</span>
                            </div>
                            <div style="font-size: 0.68rem; color: #64748b; margin-top: 1px;">
                                <span style="color: #dc2626;">غير مبرر: ${item.weeklyUnjustifiedHours}س</span>
                                ${item.weeklyJustifiedHours > 0 ? ` | <span style="color: #d97706;">مبرر: ${item.weeklyJustifiedHours}س</span>` : ''}
                            </div>
                        </td>
                        <td style="padding: 12px 10px;">
                            <div style="display: flex; flex-wrap: wrap; gap: 3px; max-width: 380px;">
                                ${sessionsBadges}
                            </div>
                        </td>
                        <td style="padding: 12px 10px; text-align: center;">
                            <span style="font-size: 0.82rem; font-weight: 800; color: #475569;">
                                ${item.allTimeAbsenceHours} س
                            </span>
                        </td>
                        <td style="padding: 12px 10px; text-align: center;">
                            <span style="background: ${item.severityBg}; color: ${item.severityBadgeColor}; border: 1px solid ${item.severityBadgeColor}40; font-size: 0.72rem; font-weight: 800; padding: 3px 8px; border-radius: 999px; display: inline-flex; align-items: center; gap: 4px; white-space: nowrap;">
                                <span style="width: 6px; height: 6px; border-radius: 50%; background: ${item.severityBadgeColor};"></span>
                                ${escapeHtml(item.severityLabel)}
                            </span>
                        </td>
                        <td style="padding: 12px 10px; text-align: center;">
                            <div style="display: flex; align-items: center; justify-content: center; gap: 5px;">
                                <button type="button" onclick="notifyParentWeeklyAbsence('${escapeJsAttr(item.id)}', '${escapeJsAttr(item.className)}')" title="إشعار ولي الأمر عبر WhatsApp بحالات غياب هذا الأسبوع" style="background: #25d366; color: #fff; border: none; border-radius: 7px; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: transform 0.15s;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
                                    <span data-lucide="message-circle" data-size="14"></span>
                                </button>
                                <button type="button" onclick="openStudentPortfolio('${escapeJsAttr(item.id)}', '${escapeJsAttr(item.className)}')" title="معاينة الملف التربوي الشامل للتلميذ" style="background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; border-radius: 7px; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: background 0.15s;" onmouseover="this.style.background='#e2e8f0'" onmouseout="this.style.background='#f1f5f9'">
                                    <span data-lucide="user" data-size="14"></span>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');

            studentsListHtml = `
                <div style="overflow-x: auto; margin-top: 14px; border: 1px solid #e2e8f0; border-radius: 10px; background: #fff;">
                    <table style="width: 100%; border-collapse: collapse; text-align: right; font-size: 0.82rem;">
                        <thead>
                            <tr style="background: #f8fafc; border-bottom: 1.5px solid #e2e8f0; color: #475569; font-weight: 800; font-size: 0.78rem;">
                                <th style="padding: 10px 8px; text-align: center; width: 40px;">#</th>
                                <th style="padding: 10px 10px;">التلميذ ورقم مسار</th>
                                <th style="padding: 10px 10px;">القسم</th>
                                <th style="padding: 10px 10px; text-align: center;">غياب الأسبوع (7 أيام)</th>
                                <th style="padding: 10px 10px;">الحصص المغاب عنها في الأسبوع</th>
                                <th style="padding: 10px 10px; text-align: center;" title="إجمالي غياب التلميذ طيلة الموسم الدراسي">المجموع التراكمي</th>
                                <th style="padding: 10px 10px; text-align: center;">مستوى الإجراء</th>
                                <th style="padding: 10px 8px; text-align: center; width: 80px;">إجراءات</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rowsHtml}
                        </tbody>
                    </table>
                </div>
            `;
        }

        container.innerHTML = `
            <!-- بطاقة الملخص الأسبوعي الآلي لحالات الغياب (رصد 7 أيام) -->
            <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-top: 4px solid #0284c7; border-radius: 14px; box-shadow: 0 4px 16px rgba(15, 23, 42, 0.05); padding: 20px; margin-bottom: 16px;">
                <!-- Header Row -->
                <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px; margin-bottom: 16px; border-bottom: 1px solid #f1f5f9; padding-bottom: 14px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color: #ffffff; width: 44px; height: 44px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(2, 132, 199, 0.35);">
                            <span data-lucide="file-check-2" data-size="24"></span>
                        </span>
                        <div>
                            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                                <h3 style="margin: 0; font-size: 1.12rem; font-weight: 800; color: #0f172a;">
                                    الملخص الأسبوعي الآلي لحالات الغياب (رصد 7 أيام)
                                </h3>
                                <span style="font-size: 0.72rem; background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; padding: 2px 9px; border-radius: 999px; font-weight: 800;">
                                    توليد ذكي ومباشر ⚡
                                </span>
                                ${hasStudents ? `
                                    <span style="font-size: 0.72rem; background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; padding: 2px 9px; border-radius: 999px; font-weight: 800;">
                                        🚨 ${window.arCount ? window.arCount(data.students.length, 'student') : data.students.length + ' تلميذ'} تجاوزوا العتبة
                                    </span>
                                ` : `
                                    <span style="font-size: 0.72rem; background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; padding: 2px 9px; border-radius: 999px; font-weight: 800;">
                                        ✓ انضباط تام
                                    </span>
                                `}
                            </div>
                            <p style="margin: 3px 0 0 0; font-size: 0.8rem; color: #64748b;">
                                رصد تلقائي للتلاميذ المتجاوزين لعتبة الغياب خلال آخر 7 أيام
                                (من <strong style="color: #0369a1;">${escapeHtml(data.startDate)}</strong> إلى <strong style="color: #0369a1;">${escapeHtml(data.endDate)}</strong>)
                                مع خيار إرسال التقرير الرسمي للإدارة التربوية بنقرة واحدة.
                            </p>
                        </div>
                    </div>

                    <!-- Primary Action Button: 1-Click Send to Administration -->
                    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <button type="button" id="btnWeeklySummarySendOneClick" onclick="sendWeeklySummaryToAdminOneClick()" class="btn-action weekly-send-btn-glow" style="background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 50%, #1e40af 100%); color: #ffffff; border: none; font-weight: 800; font-size: 0.88rem; display: inline-flex; align-items: center; gap: 8px; padding: 9px 18px; border-radius: 10px; box-shadow: 0 4px 14px rgba(37, 99, 235, 0.4); cursor: pointer; transition: all 0.2s;" title="إرسال التقرير الأسبوعي وتوثيقه فوراً لدى الإدارة والحراسة العامة بنقرة واحدة">
                            <span data-lucide="send" data-size="17"></span>
                            <span>إرسال التقرير للإدارة بنقرة واحدة 🚀</span>
                        </button>
                        <button type="button" onclick="openWeeklyAbsenceSummaryModal()" class="btn-action" style="background: linear-gradient(135deg, #059669 0%, #047857 100%); color: #ffffff; border: none; font-weight: 700; font-size: 0.82rem; display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 8px; box-shadow: 0 2px 6px rgba(5, 150, 105, 0.25); cursor: pointer;" title="معاينة وطباعة الوثيقة الرسمية أو تحميلها كملف PDF">
                            <span data-lucide="printer" data-size="15"></span>
                            <span>معاينة وطباعة (PDF)</span>
                        </button>
                        <button type="button" onclick="copyWeeklySummaryAdminText()" class="btn-action" style="background: #f8fafc; color: #334155; border: 1px solid #cbd5e1; font-weight: 700; font-size: 0.82rem; display: inline-flex; align-items: center; gap: 5px; padding: 8px 12px; border-radius: 8px; cursor: pointer;" title="نسخ نص التقرير للمراسلات الرسمية أو مسار">
                            <span data-lucide="copy" data-size="14"></span>
                            <span>نسخ الملخص</span>
                        </button>
                    </div>
                </div>

                <!-- KPI Metric Tiles Grid (4 Indicators) -->
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-bottom: 14px;">
                    <!-- 1. المتجاوزون للعتبة -->
                    <div style="background: ${hasStudents ? '#fef2f2' : '#f0fdf4'}; border: 1px solid ${hasStudents ? '#fecaca' : '#bbf7d0'}; border-radius: 10px; padding: 12px 14px;">
                        <div style="font-size: 0.74rem; font-weight: 700; color: ${hasStudents ? '#991b1b' : '#166534'};">
                            التلاميذ المتجاوزون للعتبة (≥ ${escapeHtml(data.threshold)}س)
                        </div>
                        <div style="display: flex; align-items: baseline; gap: 6px; margin-top: 4px;">
                            <span style="font-size: 1.6rem; font-weight: 900; color: ${hasStudents ? '#dc2626' : '#15803d'}; line-height: 1.1;">
                                ${data.students.length}
                            </span>
                            <span style="font-size: 0.78rem; font-weight: 700; color: #64748b;">تلميذ</span>
                        </div>
                        <div style="font-size: 0.7rem; color: #64748b; margin-top: 2px;">
                            من أصل ${window.arCount ? window.arCount(data.allStudentsCount, 'student') : data.allStudentsCount + ' تلميذ'}
                        </div>
                    </div>

                    <!-- 2. إجمالي ساعات غياب الأسبوع للمتعثرين -->
                    <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 12px 14px;">
                        <div style="font-size: 0.74rem; font-weight: 700; color: #1e40af;">
                            ساعات غياب المتجاوزين (7 أيام)
                        </div>
                        <div style="display: flex; align-items: baseline; gap: 6px; margin-top: 4px;">
                            <span style="font-size: 1.6rem; font-weight: 900; color: #1d4ed8; line-height: 1.1;">
                                ${data.atRiskAbsenceHours}
                            </span>
                            <span style="font-size: 0.78rem; font-weight: 700; color: #3b82f6;">ساعة</span>
                        </div>
                        <div style="font-size: 0.7rem; color: #64748b; margin-top: 2px;">
                            إجمالي كافة الأقسام: ${data.totalPeriodAbsenceHours}س
                        </div>
                    </div>

                    <!-- 3. نسبة الغياب غير المبرر -->
                    <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 10px; padding: 12px 14px;">
                        <div style="font-size: 0.74rem; font-weight: 700; color: #9a3412;">
                            نسبة الغياب غير المبرر في الأسبوع
                        </div>
                        <div style="display: flex; align-items: baseline; gap: 6px; margin-top: 4px;">
                            <span style="font-size: 1.6rem; font-weight: 900; color: #ea580c; line-height: 1.1;">
                                ${data.unjustifiedPercent}%
                            </span>
                            <span style="font-size: 0.75rem; font-weight: 700; color: #c2410c;">(${data.unjustifiedHoursSum}س)</span>
                        </div>
                        <div style="font-size: 0.7rem; color: #64748b; margin-top: 2px;">
                            المبرر: ${data.justifiedHoursSum}س
                        </div>
                    </div>

                    <!-- 4. القسم الأعلى غياباً ويوم الذروة -->
                    <div style="background: #faf5ff; border: 1px solid #e9d5ff; border-radius: 10px; padding: 12px 14px;">
                        <div style="font-size: 0.74rem; font-weight: 700; color: #6b21a8;">
                            القسم الأعلى تسجيلاً ويوم الذروة
                        </div>
                        <div style="display: flex; align-items: center; gap: 6px; margin-top: 4px;">
                            <span style="font-size: 1.05rem; font-weight: 900; color: #7c3aed; line-height: 1.2;">
                                ${escapeHtml(data.topClass)}
                            </span>
                        </div>
                        <div style="font-size: 0.7rem; color: #6b21a8; font-weight: 700; margin-top: 3px;">
                            يوم الذروة: <span style="color: #dc2626;">${escapeHtml(data.peakDayName)}</span>
                        </div>
                    </div>
                </div>

                <!-- Interactive Filters & Parameters Bar -->
                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;">
                    <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center; flex: 1;">
                        <!-- Class Filter -->
                        <div>
                            <label style="font-size: 0.74rem; font-weight: 700; color: #475569; display: block; margin-bottom: 3px;">القسم:</label>
                            <select id="weeklyFilterClass" onchange="onWeeklySummaryFilterChange('classFilter', this.value)" style="padding: 6px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.8rem; font-weight: 700; color: #334155; background: #fff; cursor: pointer;">
                                ${classOptionsHtml}
                            </select>
                        </div>

                        <!-- Threshold Selector -->
                        <div>
                            <label style="font-size: 0.74rem; font-weight: 700; color: #475569; display: block; margin-bottom: 3px;">عتبة الغياب خلال 7 أيام:</label>
                            <select id="weeklyFilterThreshold" onchange="onWeeklySummaryFilterChange('threshold', this.value)" style="padding: 6px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.8rem; font-weight: 700; color: #334155; background: #fff; cursor: pointer;">
                                <option value="2" ${data.threshold === 2 ? 'selected' : ''}>غياب ≥ ساعتان (تنبيه مبكر)</option>
                                <option value="3" ${data.threshold === 3 ? 'selected' : ''}>غياب ≥ 3 ساعات (افتراضي موصى به)</option>
                                <option value="4" ${data.threshold === 4 ? 'selected' : ''}>غياب ≥ 4 ساعات (حرج)</option>
                                <option value="5" ${data.threshold === 5 ? 'selected' : ''}>غياب ≥ 5 ساعات (إنذار أقصى)</option>
                                <option value="1" ${data.threshold === 1 ? 'selected' : ''}>غياب ≥ ساعة واحدة (رصد شامل)</option>
                            </select>
                        </div>

                        <!-- Absence Type Filter -->
                        <div>
                            <label style="font-size: 0.74rem; font-weight: 700; color: #475569; display: block; margin-bottom: 3px;">نوع الغياب:</label>
                            <select id="weeklyFilterType" onchange="onWeeklySummaryFilterChange('absenceType', this.value)" style="padding: 6px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.8rem; font-weight: 700; color: #334155; background: #fff; cursor: pointer;">
                                <option value="all" ${data.absenceType === 'all' ? 'selected' : ''}>الكل (غير مبرر ومبرر)</option>
                                <option value="unjustified" ${data.absenceType === 'unjustified' ? 'selected' : ''}>غير مبرر فقط 🔴</option>
                                <option value="justified" ${data.absenceType === 'justified' ? 'selected' : ''}>مبرر فقط 🟡</option>
                            </select>
                        </div>

                        <!-- End Date Picker -->
                        <div>
                            <label style="font-size: 0.74rem; font-weight: 700; color: #475569; display: block; margin-bottom: 3px;">تاريخ نهاية الـ 7 أيام:</label>
                            <input type="date" id="weeklyFilterEndDate" value="${window.escapeHtml(data.endDate)}" onchange="onWeeklySummaryFilterChange('endDate', this.value)" style="padding: 5px 9px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.8rem; font-weight: 700; color: #334155; background: #fff; cursor: pointer;">
                        </div>

                        <!-- Sort Selector -->
                        <div>
                            <label style="font-size: 0.74rem; font-weight: 700; color: #475569; display: block; margin-bottom: 3px;">الترتيب:</label>
                            <select id="weeklyFilterSort" onchange="onWeeklySummaryFilterChange('sort', this.value)" style="padding: 6px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.8rem; font-weight: 700; color: #334155; background: #fff; cursor: pointer;">
                                <option value="hours_desc" ${data.sort === 'hours_desc' ? 'selected' : ''}>الأكثر غياباً أولاً</option>
                                <option value="severity" ${data.sort === 'severity' ? 'selected' : ''}>الأشد خطورة أولاً</option>
                                <option value="class" ${data.sort === 'class' ? 'selected' : ''}>حسب القسم</option>
                                <option value="name" ${data.sort === 'name' ? 'selected' : ''}>أبجدياً حسب الاسم</option>
                            </select>
                        </div>
                    </div>

                    <!-- Reset to Today / Refresh Button -->
                    <div style="display: flex; align-items: flex-end; gap: 6px; padding-top: 14px;">
                        <button type="button" onclick="resetWeeklySummaryToToday()" title="إعادة تعيين تاريخ الأسبوع إلى اليوم" style="background: #ffffff; color: #475569; border: 1px solid #cbd5e1; padding: 6px 10px; border-radius: 8px; font-size: 0.78rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                            <span data-lucide="calendar" data-size="13"></span>
                            <span>أسبوع اليوم</span>
                        </button>
                        <button type="button" onclick="renderWeeklyAbsenceSummaryCard()" title="تحديث الحساب الآن" style="background: #e2e8f0; color: #1e293b; border: none; padding: 6px 10px; border-radius: 8px; font-size: 0.78rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 4px;">
                            <span data-lucide="refresh-cw" data-size="13"></span>
                            <span>تحديث</span>
                        </button>
                    </div>
                </div>

                <!-- Students List Display -->
                ${studentsListHtml}

                <!-- Quick Send Footer Reminder -->
                ${hasStudents ? `
                    <div style="margin-top: 14px; background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); border: 1px solid #bbf7d0; border-radius: 10px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                            <span style="color: #15803d;"><span data-lucide="check-circle" data-size="18"></span></span>
                            <span style="font-size: 0.82rem; font-weight: 700; color: #166534;">
                                التقرير جاهز ومكتمل البيانات. بالنقر على زر <strong>"إرسال التقرير للإدارة بنقرة واحدة"</strong> سيتم توثيق الكشف فورياً في سجل المراسلات الإدارية وتفعيل متابعة الرد.
                            </span>
                        </div>
                        <button type="button" onclick="sendWeeklySummaryToAdminOneClick()" style="background: #15803d; color: #ffffff; border: none; font-weight: 800; font-size: 0.82rem; display: inline-flex; align-items: center; gap: 6px; padding: 7px 15px; border-radius: 8px; cursor: pointer; box-shadow: 0 2px 6px rgba(21, 128, 61, 0.3);">
                            <span data-lucide="send" data-size="14"></span>
                            <span>إرسال فوري الآن</span>
                        </button>
                    </div>
                ` : ''}
            </div>
        `;

        if (window.renderLucide) window.renderLucide();
    }

    /**
     * تغيير أحد فلاتر الملخص الأسبوعي
     */
    function onWeeklySummaryFilterChange(key, value) {
        if (key === 'threshold') {
            _weeklyState.threshold = parseFloat(value) || 3;
        } else {
            _weeklyState[key] = value;
        }
        renderWeeklyAbsenceSummaryCard();
    }
    window.onWeeklySummaryFilterChange = onWeeklySummaryFilterChange;

    /**
     * ضبط عتبة الغياب سريعاً
     */
    function setWeeklySummaryThreshold(val) {
        _weeklyState.threshold = parseFloat(val) || 3;
        renderWeeklyAbsenceSummaryCard();
    }
    window.setWeeklySummaryThreshold = setWeeklySummaryThreshold;

    /**
     * إعادة تعيين النطاق الزمني لآخر 7 أيام حتى اليوم
     */
    function resetWeeklySummaryToToday() {
        _weeklyState.endDate = getTodayIsoDate();
        renderWeeklyAbsenceSummaryCard();
    }
    window.resetWeeklySummaryToToday = resetWeeklySummaryToToday;

    // =========================================================================
    // ميزة إرسال التقرير للإدارة بنقرة واحدة (One-Click Administration Dispatch)
    // =========================================================================

    /**
     * إرسال التقرير للإدارة بنقرة واحدة
     */
    async function sendWeeklySummaryToAdminOneClick() {
        const data = getWeeklyAbsenceSummaryData();

        if (data.students.length === 0) {
            // تنبيه الأستاذ في حال عدم وجود تلاميذ متجاوزين
            const proceed = await window.showConfirmDialog(
                `لا توجد حالات تجاوزت عتبة ${window.arCount ? window.arCount(data.threshold, 'hour') : data.threshold + ' ساعات'} في الفترة المحددة (${data.startDate} إلى ${data.endDate}).\n` +
                `هل ترغب بإرسال "تقرير استقرار المواظبة وخلو القسم من الغيابات الحرجة" للإدارة؟`
            );
            if (!proceed) return;
        }

        // 1. توليد رقم إشاري رسمي للتقرير الأسبوعي
        const nowObj = (typeof window.getAppNow === 'function') ? window.getAppNow() : new Date();
        const yy = String(nowObj.getFullYear()).slice(-2);
        const mm = String(nowObj.getMonth() + 1).padStart(2, '0');
        const dd = String(nowObj.getDate()).padStart(2, '0');
        const dateCode = `${yy}${mm}${dd}`;
        const randomCode = Math.floor(100 + Math.random() * 900);
        const slipNumber = `WK-${dateCode}-${randomCode}`;

        const teacherName = (window.db && window.db.teacherProfile && window.db.teacherProfile.name)
            ? window.db.teacherProfile.name
            : ((window.db && window.db.profile && window.db.profile.name) ? window.db.profile.name : 'أستاذ المادة');
        const targetClassLabel = (data.classFilter === 'all') ? 'كافة الأقسام' : data.classFilter;
        const title = `تقرير الغياب الأسبوعي الآلي (7 أيام: ${data.startDate} إلى ${data.endDate}) - ${targetClassLabel}`;

        // 2. إنشاء كشف المتابعة الإداري وإدراجه في db.adminFollowUpSlips
        if (!window.db.adminFollowUpSlips || !Array.isArray(window.db.adminFollowUpSlips)) {
            window.db.adminFollowUpSlips = [];
        }

        const criticalStudents = data.students.filter(s => s.severity === 'critical');
        const studentsNamesList = data.students.map(s => `${s.name} (${s.className}: ${s.weeklyTotalHours}س)`).join('، ');

        const newSlip = {
            id: 'slip_weekly_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
            slipNumber,
            title,
            className: targetClassLabel,
            sentAt: nowObj.toISOString(),
            sentBy: teacherName,
            targetOffice: 'الحراسة العامة للخارجية / إدارة المؤسسة',
            channel: 'إرسال رقمي وإداري فوري (بنقرة واحدة)',
            studentsCount: data.students.length,
            criticalCount: criticalStudents.length,
            urgency: 'high',
            status: 'pending',
            reminderCount: 0,
            remindedAt: null,
            notes: `ملخص أسبوعي آلي (7 أيام: ${data.startDate} إلى ${data.endDate}) - عتبة الاحتساب: ${window.arCount ? window.arCount(data.threshold, 'hour') : data.threshold + ' ساعات'}. إجمالي ساعات الغياب: ${data.atRiskAbsenceHours}س. التلاميذ المتجاوزون: ${studentsNamesList || 'لا توجد تجاوزات'}.`,
            createdAt: nowObj.toISOString(),
            isWeeklyReport: true,
            period: {
                startDate: data.startDate,
                endDate: data.endDate,
                threshold: data.threshold
            },
            studentsSnapshot: data.students.map(s => ({
                id: s.id,
                name: s.name,
                massar: s.massar,
                className: s.className,
                weeklyHours: s.weeklyTotalHours,
                unjustifiedHours: s.weeklyUnjustifiedHours,
                justifiedHours: s.weeklyJustifiedHours,
                sessionsCount: s.weeklySessions.length,
                severity: s.severity
            }))
        };

        window.db.adminFollowUpSlips.unshift(newSlip);

        // 3. تسجيل الإجراء في السجل الكرونولوجي
        if (typeof window.recordAdminAction === 'function') {
            window.recordAdminAction({
                actionType: 'weekly_admin_report_sent',
                title: 'إرسال الملخص الأسبوعي للغياب للإدارة بنقرة واحدة',
                className: targetClassLabel,
                details: `تم توثيق وإرسال تقرير الغياب الأسبوعي (7 أيام: ${data.startDate} إلى ${data.endDate}) بنقرة واحدة برقم إشاري [${slipNumber}]، متضمناً ${window.arCount ? window.arCount(data.students.length, 'student') : data.students.length + ' تلميذ'} تجاوزوا عتبة ${data.threshold}س للإدارة التربوية والحراسة العامة.`
            });
        }

        // 4. حفظ قاعدة البيانات
        if (typeof window.saveDB === 'function') {
            window.saveDB();
        }

        // 5. تحديث مكونات لوحة القيادة التفاعلية
        if (typeof window.renderAdminFollowUpHub === 'function') {
            window.renderAdminFollowUpHub();
        }
        if (typeof window.updateFollowUpBadges === 'function') {
            window.updateFollowUpBadges();
        }
        if (typeof window.renderDashboardTimeline === 'function') {
            window.renderDashboardTimeline();
        }

        // 6. عرض نافذة التأكيد والخيارات السريعة للإرسال الرقمي والطباعة
        showWeeklySummarySendSuccessModal(newSlip, data);
    }
    window.sendWeeklySummaryToAdminOneClick = sendWeeklySummaryToAdminOneClick;

    /**
     * إظهار نافذة تأكيد الإرسال والخيارات الفورية (WhatsApp للإدارة، إيميل، طباعة)
     */
    function showWeeklySummarySendSuccessModal(slip, summaryData) {
        let modal = document.getElementById('weeklySummarySuccessModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'weeklySummarySuccessModal';
            modal.style.cssText = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(15, 23, 42, 0.75); z-index: 10025; display: flex; align-items: center; justify-content: center; padding: 15px; backdrop-filter: blur(5px);';
            document.body.appendChild(modal);
        }

        const count = summaryData.students.length;
        const criticalCount = summaryData.students.filter(s => s.severity === 'critical').length;

        modal.innerHTML = `
            <div style="background: #ffffff; border-radius: 16px; width: 100%; max-width: 640px; padding: 24px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35); text-align: right; font-family: 'Cairo', sans-serif;">
                <!-- Header Icon -->
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; border-bottom: 1.5px solid #e2e8f0; padding-bottom: 14px;">
                    <div style="display: flex; align-items: center; gap: 12px;">
                        <span style="width: 44px; height: 44px; border-radius: 12px; background: #dcfce7; color: #15803d; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(22, 101, 52, 0.15);">
                            <span data-lucide="check-check" data-size="24"></span>
                        </span>
                        <div>
                            <h3 style="margin: 0; font-size: 1.2rem; font-weight: 800; color: #0f172a;">
                                تم إرسال وتوثيق التقرير الأسبوعي للإدارة بنجاح!
                            </h3>
                            <div style="font-size: 0.78rem; color: #64748b; margin-top: 2px;">
                                تم تسجيل الوثيقة برقم إشاري رسمي وبدء عداد تتبع الرد (48 ساعة)
                            </div>
                        </div>
                    </div>
                    <button type="button" onclick="closeWeeklySummarySuccessModal()" style="background: #f1f5f9; border: none; border-radius: 8px; width: 32px; height: 32px; cursor: pointer; color: #64748b; font-size: 1.1rem; display: flex; align-items: center; justify-content: center;">✕</button>
                </div>

                <!-- Slip Card Info -->
                <div style="background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 1.5px solid #a7f3d0; border-radius: 12px; padding: 14px 18px; margin-bottom: 18px;">
                    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; font-size: 0.82rem;">
                        <div>
                            <span style="color: #64748b; font-size: 0.75rem;">الرقم الإشاري الرسمي:</span>
                            <div style="font-weight: 900; color: #065f46; font-size: 0.95rem;">${escapeHtml(slip.slipNumber)}</div>
                        </div>
                        <div>
                            <span style="color: #64748b; font-size: 0.75rem;">الجهة المرسل إليها:</span>
                            <div style="font-weight: 800; color: #0f172a;">${escapeHtml(slip.targetOffice)}</div>
                        </div>
                        <div>
                            <span style="color: #64748b; font-size: 0.75rem;">فترة التقرير (7 أيام):</span>
                            <div style="font-weight: 800; color: #1e3a8a;">من ${window.escapeHtml(summaryData.startDate)} إلى ${window.escapeHtml(summaryData.endDate)}</div>
                        </div>
                        <div>
                            <span style="color: #64748b; font-size: 0.75rem;">عدد الحالات المتضمنة:</span>
                            <div style="font-weight: 900; color: #b91c1c;">${window.arCount ? window.arCount(count, 'student') : count + ' تلميذ'} (${criticalCount} حرج)</div>
                        </div>
                    </div>
                </div>

                <!-- Instant Dispatch Buttons -->
                <div style="margin-bottom: 16px;">
                    <div style="font-size: 0.82rem; font-weight: 800; color: #334155; margin-bottom: 8px;">
                        إجراءات التواصل والمشاركة الفورية المتاحة للإدارة:
                    </div>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 8px;">
                        <!-- WhatsApp to Admin -->
                        <button type="button" onclick="sendWeeklySummaryWhatsAppToAdmin()" style="background: #25d366; color: #ffffff; border: none; padding: 10px 14px; border-radius: 10px; font-weight: 800; font-size: 0.84rem; display: flex; align-items: center; justify-content: center; gap: 7px; cursor: pointer; box-shadow: 0 3px 8px rgba(37, 211, 102, 0.3);">
                            <span data-lucide="message-circle" data-size="16"></span>
                            <span>إرسال فوري عبر WhatsApp للحارس العام</span>
                        </button>

                        <!-- Print Official PDF -->
                        <button type="button" onclick="openWeeklyAbsenceSummaryModal(); closeWeeklySummarySuccessModal();" style="background: #1e293b; color: #ffffff; border: none; padding: 10px 14px; border-radius: 10px; font-weight: 800; font-size: 0.84rem; display: flex; align-items: center; justify-content: center; gap: 7px; cursor: pointer; box-shadow: 0 3px 8px rgba(30, 41, 59, 0.3);">
                            <span data-lucide="printer" data-size="16"></span>
                            <span>معاينة وطباعة الكشف الرسمي (PDF)</span>
                        </button>

                        <!-- Email to Administration -->
                        <button type="button" onclick="sendWeeklySummaryEmailToAdmin()" style="background: #2563eb; color: #ffffff; border: none; padding: 10px 14px; border-radius: 10px; font-weight: 800; font-size: 0.84rem; display: flex; align-items: center; justify-content: center; gap: 7px; cursor: pointer; box-shadow: 0 3px 8px rgba(37, 99, 235, 0.3);">
                            <span data-lucide="mail" data-size="16"></span>
                            <span>إرسال بريد إلكتروني للإدارة</span>
                        </button>

                        <!-- Copy Text -->
                        <button type="button" onclick="copyWeeklySummaryAdminText()" style="background: #f8fafc; color: #334155; border: 1px solid #cbd5e1; padding: 10px 14px; border-radius: 10px; font-weight: 700; font-size: 0.84rem; display: flex; align-items: center; justify-content: center; gap: 7px; cursor: pointer;">
                            <span data-lucide="copy" data-size="16"></span>
                            <span>نسخ نص التقرير للمنظومة الإدارية</span>
                        </button>
                    </div>
                </div>

                <!-- Footer Close -->
                <div style="border-top: 1px solid #e2e8f0; padding-top: 12px; display: flex; justify-content: flex-end;">
                    <button type="button" onclick="closeWeeklySummarySuccessModal()" style="background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1; padding: 8px 18px; border-radius: 8px; font-weight: 700; font-size: 0.82rem; cursor: pointer;">
                        إغلاق
                    </button>
                </div>
            </div>
        `;

        modal.style.display = 'flex';
        if (window.renderLucide) window.renderLucide();
    }
    window.showWeeklySummarySendSuccessModal = showWeeklySummarySendSuccessModal;

    function closeWeeklySummarySuccessModal() {
        const modal = document.getElementById('weeklySummarySuccessModal');
        if (modal) modal.style.display = 'none';
    }
    window.closeWeeklySummarySuccessModal = closeWeeklySummarySuccessModal;

    // =========================================================================
    // نافذة معاينة وطباعة التقرير الأسبوعي الرسمي (Print / PDF Official Document)
    // =========================================================================

    /**
     * فتح نافذة معاينة وطباعة التقرير الأسبوعي الرسمي
     */
    function openWeeklyAbsenceSummaryModal() {
        let modal = document.getElementById('weeklyAbsenceSummaryModal');
        if (!modal) {
            console.error('Modal weeklyAbsenceSummaryModal not found in DOM');
            return;
        }

        updateWeeklyAbsenceSummaryPreview();
        modal.style.display = 'flex';
        if (window.renderLucide) window.renderLucide();
    }
    window.openWeeklyAbsenceSummaryModal = openWeeklyAbsenceSummaryModal;

    function closeWeeklyAbsenceSummaryModal() {
        const modal = document.getElementById('weeklyAbsenceSummaryModal');
        if (modal) modal.style.display = 'none';
    }
    window.closeWeeklyAbsenceSummaryModal = closeWeeklyAbsenceSummaryModal;

    /**
     * تحديث معاينة الوثيقة الرسمية
     */
    function updateWeeklyAbsenceSummaryPreview() {
        const container = document.getElementById('weeklyAbsenceSummaryPreviewContainer');
        if (!container) return;

        const data = getWeeklyAbsenceSummaryData();
        const db = window.db || {};
        const profile = db.teacherProfile || db.profile || {};
        const teacherName = profile.name || 'أستاذ المادة';
        const subjectName = profile.subject || 'الرياضيات';
        const schoolName = profile.school || profile.institution || 'المؤسسة التعليمية';
        const academy = profile.academy || 'الأكاديمية الجهوية للتربية والتكوين';
        const directorate = profile.directorate || 'المديرية الإقليمية';
        const season = profile.academicYear || profile.schoolYear || getDynamicAcademicYear();
        const printFont = typeof window.getSelectedPrintFontFamily === 'function' ? window.getSelectedPrintFontFamily() : "'Cairo', sans-serif";
        const hwFont = typeof window.getSelectedHandwritingFontFamily === 'function' ? window.getSelectedHandwritingFontFamily() : "'Aref Ruqaa', serif";

        const now = (typeof window.getAppNow === 'function') ? window.getAppNow() : new Date();
        const printDate = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(now.getDate()).padStart(2, '0')}`;

        const rows = data.students.map((s, idx) => {
            const sessionsSummary = s.weeklySessions.map(sec =>
                `${sec.dayName} ${sec.date.slice(5)} (ح${sec.session}: ${sec.duration}س - ${sec.status})`
            ).join(' | ');

            return `
                <tr style="border-bottom: 1px solid #cbd5e1; font-size: 11px;">
                    <td style="padding: 6px; text-align: center; font-weight: bold;">${idx + 1}</td>
                    <td style="padding: 6px; font-weight: bold;">${escapeHtml(s.name)}</td>
                    <td style="padding: 6px; text-align: center; font-family: monospace;">${escapeHtml(s.massar)}</td>
                    <td style="padding: 6px; text-align: center;">${escapeHtml(s.className)}</td>
                    <td style="padding: 6px; text-align: center; font-weight: 900; color: #dc2626;">${s.weeklyTotalHours} س</td>
                    <td style="padding: 6px; text-align: center;">${s.weeklyUnjustifiedHours}س غير مبرر / ${s.weeklyJustifiedHours}س مبرر</td>
                    <td style="padding: 6px; font-size: 10px; color: #334155;">${escapeHtml(sessionsSummary)}</td>
                    <td style="padding: 6px; text-align: center; font-weight: bold;">${s.allTimeAbsenceHours} س</td>
                    <td style="padding: 6px; text-align: center; font-size: 10px;">
                        ${s.severity === 'critical' ? 'استدعاء فوري لولي الأمر وتوقيع التزام' : 'إشعار وتنبيه بالغياب واستفسار كتابي'}
                    </td>
                </tr>
            `;
        }).join('');

        const emptyMessage = data.students.length === 0 ? `
            <tr>
                <td colspan="9" style="text-align: center; padding: 24px; color: #059669; font-weight: bold;">
                    ✓ لم تسجل أي حالة تجاوز لعتبة الغياب المحددة (${window.arCount ? window.arCount(data.threshold, 'hour') : data.threshold + ' ساعات'}) خلال هذه الفترة (7 أيام: ${window.escapeHtml(data.startDate)} إلى ${window.escapeHtml(data.endDate)}).
                </td>
            </tr>
        ` : '';

        container.innerHTML = `
            <!-- ورقة الطباعة الرسمية A4 -->
            <div class="weekly-official-sheet" style="background: #ffffff; color: #0f172a; font-family: ${printFont}; line-height: 1.4; padding: 10px;">
                <!-- الترويسة الوزارية الرسمية -->
                <div style="border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 14px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; text-align: center;">
                        <div style="text-align: right; font-size: 11px; font-weight: 700; width: 33%;">
                            <div>المملكة المغربية</div>
                            <div>وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</div>
                            <div>${escapeHtml(academy)}</div>
                            <div>${escapeHtml(directorate)}</div>
                            <div>مؤسسة: <strong>${escapeHtml(schoolName)}</strong></div>
                        </div>
                        <div style="text-align: center; width: 34%;">
                            <div style="font-size: 1.35rem; font-weight: 900; color: #1e3a8a; letter-spacing: -0.5px;">
                                تقرير أسبوعي عن غياب التلاميذ
                            </div>
                            <div style="font-size: 0.85rem; font-weight: 800; color: #b91c1c; margin-top: 3px;">
                                (حالات تجاوز عتبة الغياب خلال 7 أيام)
                            </div>
                            <div style="font-size: 0.72rem; color: #475569; margin-top: 2px;">
                                الموسم الدراسي: ${escapeHtml(season)}
                            </div>
                        </div>
                        <div style="text-align: left; font-size: 11px; font-weight: 700; width: 33%;">
                            <div>أستاذ(ة) المادة: <strong>${escapeHtml(teacherName)}</strong></div>
                            <div>مادة التدريس: <strong>${escapeHtml(subjectName)}</strong></div>
                            <div>الفترة المشمولة: <strong>${window.escapeHtml(data.startDate)} إلى ${window.escapeHtml(data.endDate)}</strong></div>
                            <div>تاريخ التوليد: <strong>${printDate}</strong></div>
                        </div>
                    </div>
                </div>

                <!-- بيانات المرجع والعتبة -->
                <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; font-size: 11px;">
                    <div><strong>القسم المستهدف:</strong> ${data.classFilter === 'all' ? 'كافة الأقسام المسندة' : escapeHtml(data.classFilter)}</div>
                    <div><strong>عتبة الاحتساب:</strong> ≥ ${window.arCount ? window.arCount(data.threshold, 'hour') : data.threshold + ' ساعات'} غياب خلال 7 أيام</div>
                    <div><strong>عدد الحالات المتجاوزة:</strong> <span style="color: #dc2626; font-weight: 900;">${window.arCount ? window.arCount(data.students.length, 'student') : data.students.length + ' تلميذ'}</span></div>
                    <div><strong>إجمالي ساعات غياب الأسبوع:</strong> <strong>${window.arCount ? window.arCount(data.atRiskAbsenceHours, 'hour') : data.atRiskAbsenceHours + ' ساعة'}</strong></div>
                </div>

                <!-- جدول التلاميذ المتجاوزين -->
                <table style="width: 100%; border-collapse: collapse; border: 1.5px solid #0f172a; margin-bottom: 14px; font-size: 11px;">
                    <thead>
                        <tr style="background: #1e293b; color: #ffffff; font-weight: 800; text-align: center;">
                            <th style="padding: 6px; border: 1px solid #334155; width: 30px;">#</th>
                            <th style="padding: 6px; border: 1px solid #334155; text-align: right;">الاسم الكامل للتلميذ</th>
                            <th style="padding: 6px; border: 1px solid #334155;">رقم مسار</th>
                            <th style="padding: 6px; border: 1px solid #334155;">القسم</th>
                            <th style="padding: 6px; border: 1px solid #334155;">ساعات 7 أيام</th>
                            <th style="padding: 6px; border: 1px solid #334155;">تفصيل الغياب</th>
                            <th style="padding: 6px; border: 1px solid #334155; text-align: right;">الحصص المغاب عنها في الأسبوع</th>
                            <th style="padding: 6px; border: 1px solid #334155;" title="الغياب التراكمي في السنة">التراكمي</th>
                            <th style="padding: 6px; border: 1px solid #334155;">الإجراء الإداري المقترح</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                        ${emptyMessage}
                    </tbody>
                </table>

                <!-- توصيات وملاحظات الحراسة العامة -->
                <div style="background: #f8fafc; border: 1px dashed #94a3b8; border-radius: 6px; padding: 10px 12px; margin-bottom: 16px; font-size: 11px; line-height: 1.5;">
                    <div style="font-weight: 800; color: #1e293b; margin-bottom: 4px;">📌 ملاحظات وتوصيات أستاذ المادة الموجهة للحراسة العامة للخارجية:</div>
                    <ul class="teacher-handwritten-note" style="margin: 0; padding-right: 18px; color: #334155; font-family: ${hwFont}; font-size: 12.5px;">
                        <li>يُرجى إشعار أولياء أمور التلاميذ المذكورين أعلاه والتأكد من إدلائهم بالمبررات القانونية للغياب في الآجال المنصوص عليها.</li>
                        <li>التلاميذ المتجاوزون لـ 4 ساعات غياب أسبوعياً يمثلون حالة إنذار عاجلة تتطلب استدعاء فورياً للحراسة العامة لتفادي الهدر المدرسي.</li>
                        <li>إرجاع نسخة مؤشرة من هذا الكشف مع التدابير المتخذة لتوثيقها في ملف المواظبة التربوية.</li>
                    </ul>
                </div>

                <!-- خانات التوقيع والمصادقة الرسمية -->
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; text-align: center; margin-top: 18px; font-size: 11px;">
                    <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 8px; min-height: 90px; display: flex; flex-direction: column; justify-content: space-between;">
                        <div style="font-weight: 800; color: #1e293b;">توقيع وخاتم أستاذ(ة) المادة:</div>
                        <div class="signature-handwritten" style="font-family: ${hwFont}; font-size: 13px; color: #1e3a8a; font-weight: 700; margin-top: 8px;">${escapeHtml(teacherName)}</div>
                        <div style="color: #64748b; font-size: 10px; margin-top: 18px;">(حرر بتاريخ: ${printDate})</div>
                    </div>
                    <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 8px; min-height: 90px; display: flex; flex-direction: column; justify-content: space-between;">
                        <div style="font-weight: 800; color: #1e293b;">تأشيرة وملاحظات الحراسة العامة / إدارة المؤسسة:</div>
                        <div style="color: #64748b; font-size: 10px; margin-top: 35px;">(تاريخ الاستلام والتوقيع)</div>
                    </div>
                </div>
                <div style="margin-top: 14px; padding-top: 8px; border-top: 1.5px solid #cbd5e1; text-align: center; font-size: 11px; font-weight: 800; color: #1e3a8a;">
                    منظومة التدبير التربوي - مادة الرياضيات - السلك الثانوي التأهيلي
                </div>
            </div>
        `;
    }
    window.updateWeeklyAbsenceSummaryPreview = updateWeeklyAbsenceSummaryPreview;

    /**
     * طباعة الوثيقة الرسمية للملخص الأسبوعي
     */
    function printWeeklyAbsenceSummaryOfficialDocument() {
        const container = document.getElementById('weeklyAbsenceSummaryPreviewContainer');
        if (!container) return;

        // تسجيل إجراء الطباعة في السجل الكرونولوجي
        if (typeof window.recordAdminAction === 'function') {
            window.recordAdminAction({
                actionType: 'weekly_report_print',
                title: 'طباعة كشف الغياب الأسبوعي الرسمي (7 أيام)',
                details: 'أمر طباعة مباشر للوثيقة الرسمية الخاصة بالتلاميذ المتجاوزين للعتبة للإدارة التربوية'
            });
        }

        const printContent = container.innerHTML;
        if (typeof window.printDocumentDirectly === 'function') {
            window.printDocumentDirectly(printContent, 'تقرير الغياب الأسبوعي الرسمي (7 أيام) - الموجه للإدارة', 'portrait');
            return;
        }

        // استخدام iframe مخفي لتفادي حظر window.open في المتصفحات
        let printFrame = document.getElementById('weeklySummaryPrintIframe');
        if (!printFrame) {
            printFrame = document.createElement('iframe');
            printFrame.id = 'weeklySummaryPrintIframe';
            printFrame.style.cssText = 'position: fixed; right: -9999px; bottom: -9999px; width: 0; height: 0; border: none;';
            document.body.appendChild(printFrame);
        }

        const frameDoc = printFrame.contentWindow.document;
        frameDoc.open();
        frameDoc.write(`
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
                <meta charset="UTF-8">
                <title>تقرير الغياب الأسبوعي الرسمي (7 أيام) - الموجه للإدارة</title>
                <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@400;700&family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
                <style>
                    @page { size: A4 portrait; margin: 12mm 10mm; }
                    body { font-family: 'Cairo', 'Amiri', sans-serif; direction: rtl; margin: 0; padding: 0; color: #000; background: #fff; }
                    table { width: 100%; border-collapse: collapse; }
                    th, td { border: 1px solid #333; padding: 5px 6px; font-size: 11px; }
                    th { background-color: #f1f5f9 !important; color: #000 !important; font-weight: bold; }
                    .weekly-official-sheet { padding: 0; }
                </style>
            </head>
            <body>
                ${printContent}
            </body>
            </html>
        `);
        frameDoc.close();

        setTimeout(() => {
            try {
                const iWin = printFrame.contentWindow;
                iWin.onafterprint = () => {
                    try { iWin.document.body.innerHTML = ''; } catch (e) {}
                };
                iWin.focus();
                iWin.print();
                setTimeout(() => {
                    try { if (iWin && iWin.document && iWin.document.body) iWin.document.body.innerHTML = ''; } catch (e) {}
                }, 45000);
            } catch (err) {
                window.print();
            }
        }, 350);
    }
    window.printWeeklyAbsenceSummaryOfficialDocument = printWeeklyAbsenceSummaryOfficialDocument;

    /**
     * تنزيل كملف PDF
     */
    async function downloadWeeklyAbsenceSummaryPdf() {
        const container = document.getElementById('weeklyAbsenceSummaryPreviewContainer');
        if (!container) return;

        if (typeof window.html2pdf !== 'function' && typeof window.ensureHtml2PdfLoaded === 'function') {
            await window.ensureHtml2PdfLoaded();
        }
        if (typeof window.html2pdf === 'function') {
            const data = getWeeklyAbsenceSummaryData();
            const opt = {
                margin: [10, 10, 10, 10],
                filename: `تقرير_الغياب_الأسبوعي_${sanitizeFilenamePart(data.startDate)}_إلى_${sanitizeFilenamePart(data.endDate)}.pdf`,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };
            window.html2pdf().set(opt).from(container).save();
        } else {
            // الرجوع إلى أمر الطباعة وتحديد حفظ بتنسيق PDF
            printWeeklyAbsenceSummaryOfficialDocument();
        }
    }
    window.downloadWeeklyAbsenceSummaryPdf = downloadWeeklyAbsenceSummaryPdf;

    // =========================================================================
    // قنوات الإرسال المباشرة (WhatsApp, Email, Copy Text)
    // =========================================================================

    /**
     * تجهيز نص المراسلة الرسمية المنسق
     */
    function generateWeeklyAdminMemoText(data) {
        const db = window.db || {};
        const profile = db.teacherProfile || db.profile || {};
        const teacherName = profile.name || 'أستاذ المادة';
        const schoolName = profile.school || profile.institution || 'المؤسسة';
        const subject = profile.subject || 'الرياضيات';

        let text = `📄 *تقرير الغياب الأسبوعي الآلي (رصد 7 أيام)*\n`;
        text += `🏛️ *المؤسسة:* ${schoolName}\n`;
        text += `👨‍🏫 *الأستاذ:* ${teacherName} (${subject})\n`;
        text += `📅 *الفترة:* من ${data.startDate} إلى ${data.endDate}\n`;
        text += `⚠️ *العتبة المعتمدة:* ≥ ${window.arCount ? window.arCount(data.threshold, 'hour') : data.threshold + ' ساعات'} غياب\n`;
        text += `👥 *القسم:* ${data.classFilter === 'all' ? 'كافة الأقسام' : data.classFilter}\n`;
        text += `📊 *إجمالي الحالات المتجاوزة:* ${window.arCount ? window.arCount(data.students.length, 'student') : data.students.length + ' تلميذ'}\n`;
        text += `⏱️ *ساعات غياب الأسبوع:* ${window.arCount ? window.arCount(data.atRiskAbsenceHours, 'hour') : data.atRiskAbsenceHours + ' ساعة'}\n`;
        text += `────────────────────\n`;

        if (data.students.length === 0) {
            text += `✅ *النتيجة:* لا توجد حالات تجاوزت عتبة الغياب المحددة خلال هذا الأسبوع.\n`;
        } else {
            text += `🚨 *لائحة التلاميذ المتجاوزين للعتبة:*\n\n`;
            data.students.forEach((s, idx) => {
                text += `${idx + 1}. *${s.name}* (${s.className})\n`;
                text += `   - مسار: ${s.massar}\n`;
                text += `   - غياب الأسبوع: ${s.weeklyTotalHours}س (${s.weeklyUnjustifiedHours}س غير مبرر)\n`;
                text += `   - الحصص: ${s.weeklySessions.map(sec => `${sec.dayName} ح${sec.session}`).join('، ')}\n`;
                text += `   - المجموع التراكمي: ${s.allTimeAbsenceHours}س\n`;
                text += `   - الإجراء المقترح: ${s.severity === 'critical' ? 'استدعاء فوري لولي الأمر' : 'تنبيه بالغياب واستفسار'}\n\n`;
            });
        }

        text += `────────────────────\n`;
        text += `📌 *المرجو من الحراسة العامة اتخاذ الإجراءات الإدارية وتأكيد الاستلام.*`;
        return text;
    }

    /**
     * إرسال التقرير عبر WhatsApp للحارس العام / الإدارة
     */
    function sendWeeklySummaryWhatsAppToAdmin() {
        const data = getWeeklyAbsenceSummaryData();
        const text = generateWeeklyAdminMemoText(data);
        const encoded = encodeURIComponent(text);
        const url = `https://api.whatsapp.com/send?text=${encoded}`;
        window.openSafeExternalUrl(url, '_blank');
    }
    window.sendWeeklySummaryWhatsAppToAdmin = sendWeeklySummaryWhatsAppToAdmin;

    /**
     * إرسال التقرير عبر البريد الإلكتروني (Gmail / Email) للإدارة
     */
    function sendWeeklySummaryEmailToAdmin() {
        const data = getWeeklyAbsenceSummaryData();
        const text = generateWeeklyAdminMemoText(data);
        const subject = `تقرير الغياب الأسبوعي (${data.startDate} إلى ${data.endDate}) - ${data.classFilter === 'all' ? 'كافة الأقسام' : data.classFilter}`;

        // محاولة الفتح المباشر عبر واجهة Gmail على الويب
        const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
        const win = window.openSafeExternalUrl(gmailUrl, '_blank');
        if (!win || win.closed || typeof win.closed === 'undefined') {
            window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
        }
    }
    window.sendWeeklySummaryEmailToAdmin = sendWeeklySummaryEmailToAdmin;

    /**
     * نسخ نص التقرير الإداري للمنظومة
     */
    function copyWeeklySummaryAdminText() {
        const data = getWeeklyAbsenceSummaryData();
        const text = generateWeeklyAdminMemoText(data);

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                showToast('✅ تم نسخ نص التقرير الأسبوعي بنجاح إلى الحافظة!');
            }).catch(() => {
                fallbackCopy(text);
            });
        } else {
            fallbackCopy(text);
        }
    }
    window.copyWeeklySummaryAdminText = copyWeeklySummaryAdminText;

    function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand('copy');
            showToast('✅ تم نسخ نص التقرير الأسبوعي بنجاح!');
        } catch (e) {
            window.notifySafeToast('يرجى نسخ النص يدوياً');
        }
        document.body.removeChild(ta);
    }

    /**
     * إشعار ولي الأمر بحالات غياب التلميذ في هذا الأسبوع عبر WhatsApp
     */
    function notifyParentWeeklyAbsence(studentId, className) {
        const db = window.db || {};
        const studentList = getClassStudentsSafe(className);
        const student = studentList.find(s => String(s.id) === String(studentId));
        if (!student) return;

        const data = getWeeklyAbsenceSummaryData({ classFilter: className });
        const studentItem = data.students.find(s => s.id === studentId);
        if (!studentItem) return;

        const teacherName = (db.teacherProfile && db.teacherProfile.name) || (db.profile && db.profile.name) || 'أستاذ المادة';
        const sessionsStr = studentItem.weeklySessions.map(sec => `${sec.dayName} ${sec.date} (حصة ${sec.session})`).join('، ');

        let msg = `السلام عليكم ورحمة الله،\n`;
        msg += `نحيطكم علماً بأن ابنكم/ابنتكم التلميذ(ة) *${student.name}* (قسم: ${className}) قد راكم(ت) خلال الأسبوع المنصرم (${data.startDate} إلى ${data.endDate}) ما مجموعه *${window.arCount ? window.arCount(studentItem.weeklyTotalHours, 'hour') : studentItem.weeklyTotalHours + ' ساعات'} غياب*، وذلك في الحصص التالية:\n`;
        msg += `(${sessionsStr})\n\n`;
        msg += `نرجو منكم الحرص على انضباط التلميذ(ة) وتقديم مبرر الغياب لإدارة المؤسسة تفادياً لأي إجراء إداري قد يؤثر على مساره الدراسي.\n\n`;
        msg += `مع تحيات أستاذ المادة: ${teacherName}`;

        const phone = (student.phone || '').replace(/[^0-9]/g, '');
        const encoded = encodeURIComponent(msg);
        const url = phone ? `https://api.whatsapp.com/send?phone=${phone}&text=${encoded}` : `https://api.whatsapp.com/send?text=${encoded}`;
        window.openSafeExternalUrl(url, '_blank');
    }
    window.notifyParentWeeklyAbsence = notifyParentWeeklyAbsence;

    function showToast(msg) {
        const toast = document.createElement('div');
        toast.style.cssText = 'position: fixed; bottom: 25px; left: 50%; transform: translateX(-50%); background: #1e293b; color: #ffffff; padding: 12px 24px; border-radius: 10px; font-size: 0.88rem; font-weight: 700; z-index: 10050; box-shadow: 0 10px 25px rgba(0,0,0,0.25); border: 1px solid #3b82f6;';
        toast.textContent = msg;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.3s';
            setTimeout(() => toast.remove(), 300);
        }, 2800);
    }

    // =========================================================================
    // ويدجت جدول التتبع الأسبوعي لغياب التلاميذ (الساعات المفقودة عبر الأسبوع الدراسي الحالي)
    // =========================================================================
    const _weeklyTrackingMatrixState = {
        weekOffset: 0, // 0 = الأسبوع الدراسي الحالي، -1 = الأسبوع السابق، +1 = الأسبوع الموالي
        classFilter: 'all',
        scopeFilter: 'absent_only', // 'absent_only' | 'all_students'
        typeFilter: 'all', // 'all' | 'unjustified' | 'justified'
        searchQuery: ''
    };

    function getSchoolWeekDaysArray(weekOffset = 0) {
        const now = (typeof window.getAppNow === 'function') ? new Date(window.getAppNow()) : new Date();
        now.setHours(12, 0, 0, 0);
        // تحديد يوم الإثنين لبداية الأسبوع الدراسي الحالي (الأحد = 0 يعود للإثنين السابق بـ -6 أيام)
        const dayOfWeek = now.getDay();
        const diffToMonday = dayOfWeek === 0 ? -6 : (1 - dayOfWeek);
        const monday = new Date(now);
        monday.setDate(now.getDate() + diffToMonday + (weekOffset * 7));

        const dayNamesAr = ['الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
        const days = [];
        for (let i = 0; i < 6; i++) {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const iso = `${yyyy}-${mm}-${dd}`;
            days.push({
                index: i,
                dayName: dayNamesAr[i],
                date: iso,
                shortDate: `${mm}/${dd}`
            });
        }
        return days;
    }

    function getWeeklyTrackingMatrixData() {
        const db = window.db || { classes: {}, records: [] };
        const classesMap = db.classes || {};
        const allRecords = Array.isArray(db.records) ? db.records : [];
        const weekDays = getSchoolWeekDaysArray(_weeklyTrackingMatrixState.weekOffset);
        const dateToIdx = {};
        weekDays.forEach((wd, idx) => { dateToIdx[wd.date] = idx; });

        const startDate = weekDays[0].date;
        const endDate = weekDays[weekDays.length - 1].date;

        // فهرسة سجلات الأسبوع والرصيد التراكمي
        const weekRecordsByStudent = new Map();
        const annualHoursByStudent = new Map();

        for (let i = 0; i < allRecords.length; i++) {
            const r = allRecords[i];
            const recCls = r ? (r.className || r.class || '') : '';
            if (!r || !r.studentId || !recCls) continue;
            if (typeof window.isRecordProtectedHolidayOrLeave === 'function' && window.isRecordProtectedHolidayOrLeave(r)) {
                continue;
            }
            const isAbs = (r.status === 'غائب' || r.status === 'مبرر');
            const dur = (typeof window.getRecordAbsenceDuration === 'function')
                ? window.getRecordAbsenceDuration(r)
                : (r.part === 'h1' || r.part === 'h2' ? 1 : (parseFloat(r.duration || r.hours) || 1));
            const key = `${recCls}:::${r.studentId}`;

            if (isAbs) {
                annualHoursByStudent.set(key, (annualHoursByStudent.get(key) || 0) + dur);
            }

            const dayIdx = dateToIdx[r.date];
            if (dayIdx !== undefined) {
                if (!weekRecordsByStudent.has(key)) {
                    weekRecordsByStudent.set(key, []);
                }
                weekRecordsByStudent.get(key).push({ ...r, dayIdx, duration: dur });
            }
        }

        const classKeys = _weeklyTrackingMatrixState.classFilter === 'all'
            ? Object.keys(classesMap)
            : (classesMap[_weeklyTrackingMatrixState.classFilter] ? [_weeklyTrackingMatrixState.classFilter] : []);

        const allEvaluatedRows = [];
        const dailyTotals = [0, 0, 0, 0, 0, 0];
        const dailyUnjustifiedTotals = [0, 0, 0, 0, 0, 0];
        let grandWeekLostHours = 0;
        let grandWeekUnjustified = 0;
        let grandWeekJustified = 0;
        let totalAbsentStudentsCount = 0;
        let totalStudentsInScope = 0;

        classKeys.forEach(cName => {
            const students = getClassStudentsSafe(cName);
            students.forEach(std => {
                if (!std || !std.id) return;
                totalStudentsInScope++;
                const key = `${cName}:::${std.id}`;
                const wRecs = weekRecordsByStudent.get(key) || [];
                const annualHrs = annualHoursByStudent.get(key) || 0;

                const dayHours = [0, 0, 0, 0, 0, 0];
                const dayUnjustified = [0, 0, 0, 0, 0, 0];
                const dayJustified = [0, 0, 0, 0, 0, 0];
                const dayNotes = [[], [], [], [], [], []];
                let weekLateCount = 0;
                let weekMissedHw = 0;

                wRecs.forEach(r => {
                    const idx = r.dayIdx;
                    if (r.status === 'غائب' || r.status === 'مبرر') {
                        const isJust = (r.status === 'مبرر');
                        if (_weeklyTrackingMatrixState.typeFilter === 'unjustified' && isJust) return;
                        if (_weeklyTrackingMatrixState.typeFilter === 'justified' && !isJust) return;

                        dayHours[idx] += r.duration;
                        if (isJust) {
                            dayJustified[idx] += r.duration;
                        } else {
                            dayUnjustified[idx] += r.duration;
                        }
                        const sessLabel = r.timeSlot || r.session || '1';
                        dayNotes[idx].push(`ح${sessLabel} (${r.duration}س ${isJust ? 'مبرر' : 'غير مبرر'})`);
                    } else if (r.status === 'متأخر') {
                        weekLateCount++;
                    }
                    if (r.homework === 'لم ينجز') {
                        weekMissedHw++;
                    }
                });

                const weekTotal = dayHours.reduce((a, b) => a + b, 0);
                const weekUnjust = dayUnjustified.reduce((a, b) => a + b, 0);
                const weekJust = dayJustified.reduce((a, b) => a + b, 0);

                if (weekTotal > 0) {
                    totalAbsentStudentsCount++;
                    grandWeekLostHours += weekTotal;
                    grandWeekUnjustified += weekUnjust;
                    grandWeekJustified += weekJust;
                    for (let d = 0; d < 6; d++) {
                        dailyTotals[d] += dayHours[d];
                        dailyUnjustifiedTotals[d] += dayUnjustified[d];
                    }
                }

                allEvaluatedRows.push({
                    id: std.id,
                    name: std.name || 'بدون اسم',
                    massar: std.massar || std.code || std.id || '-',
                    orderNum: std.orderNum || '',
                    className: cName,
                    dayHours,
                    dayUnjustified,
                    dayJustified,
                    dayNotes,
                    weekTotal,
                    weekUnjust,
                    weekJust,
                    weekLateCount,
                    weekMissedHw,
                    annualHrs
                });
            });
        });

        // تطبيق فلتر البحث ونطاق العرض
        const q = (_weeklyTrackingMatrixState.searchQuery || '').trim().toLowerCase();
        let filteredRows = allEvaluatedRows.filter(row => {
            if (_weeklyTrackingMatrixState.scopeFilter === 'absent_only' && row.weekTotal <= 0) {
                return false;
            }
            if (q) {
                const matchName = row.name.toLowerCase().includes(q);
                const matchMassar = String(row.massar).toLowerCase().includes(q);
                const matchClass = row.className.toLowerCase().includes(q);
                if (!matchName && !matchMassar && !matchClass) return false;
            }
            return true;
        });

        // ترتيب: الأكثر ساعات مفقودة في الأسبوع أولاً، ثم التراكمي، ثم الاسم
        filteredRows.sort((a, b) => {
            if (b.weekTotal !== a.weekTotal) return b.weekTotal - a.weekTotal;
            if (b.annualHrs !== a.annualHrs) return b.annualHrs - a.annualHrs;
            return a.name.localeCompare(b.name, 'ar');
        });

        // تحديد يوم الذروة في الأسبوع
        let peakDayIdx = -1;
        let peakDayHours = 0;
        for (let d = 0; d < 6; d++) {
            if (dailyTotals[d] > peakDayHours) {
                peakDayHours = dailyTotals[d];
                peakDayIdx = d;
            }
        }
        const peakDayLabel = peakDayIdx >= 0 ? `${weekDays[peakDayIdx].dayName} (${weekDays[peakDayIdx].shortDate})` : 'لا يوجد';

        return {
            weekDays,
            startDate,
            endDate,
            weekOffset: _weeklyTrackingMatrixState.weekOffset,
            classFilter: _weeklyTrackingMatrixState.classFilter,
            scopeFilter: _weeklyTrackingMatrixState.scopeFilter,
            typeFilter: _weeklyTrackingMatrixState.typeFilter,
            searchQuery: _weeklyTrackingMatrixState.searchQuery,
            rows: filteredRows,
            allEvaluatedCount: allEvaluatedRows.length,
            totalStudentsInScope,
            totalAbsentStudentsCount,
            grandWeekLostHours,
            grandWeekUnjustified,
            grandWeekJustified,
            dailyTotals,
            dailyUnjustifiedTotals,
            peakDayLabel,
            peakDayHours
        };
    }

    function renderWeeklyTrackingMatrixWidget() {
        const container = document.getElementById('dashWeeklyTrackingMatrixCard');
        if (!container) return;

        const data = getWeeklyTrackingMatrixData();
        const classes = window.db && window.db.classes ? Object.keys(window.db.classes) : [];

        let classOptionsHtml = `<option value="all" ${data.classFilter === 'all' ? 'selected' : ''}>جميع الأقسام (${classes.length})</option>`;
        classes.forEach(c => {
            classOptionsHtml += `<option value="${escapeHtml(c)}" ${data.classFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`;
        });

        const weekLabelBadge = data.weekOffset === 0
            ? 'الأسبوع الدراسي الحالي'
            : (data.weekOffset < 0 ? `قبل ${Math.abs(data.weekOffset)} أسبوع` : `بعد ${data.weekOffset} أسبوع`);

        const dayHeadersHtml = data.weekDays.map(wd => `
            <th style="padding: 9px 6px; text-align: center; border-left: 1px solid #e2e8f0; min-width: 72px; background: #f1f5f9;">
                <div style="font-size: 0.78rem; font-weight: 800; color: #0f172a;">${escapeHtml(wd.dayName)}</div>
                <div style="font-size: 0.68rem; font-weight: 700; color: #0f766e; font-family: monospace;">${escapeHtml(wd.shortDate)}</div>
            </th>
        `).join('');

        let tableBodyHtml = '';
        if (data.rows.length === 0) {
            tableBodyHtml = `
                <tr>
                    <td colspan="12" style="padding: 28px 16px; text-align: center; background: #f0fdf4; color: #065f46;">
                        <div style="font-size: 0.95rem; font-weight: 800; margin-bottom: 4px;">
                            ✓ لم تُسجّل أي ساعات مفقودة مطابقة لمعايير التصفية خلال هذا الأسبوع (${window.escapeHtml(data.startDate)} إلى ${window.escapeHtml(data.endDate)})
                        </div>
                        <div style="font-size: 0.78rem; color: #047857; margin-bottom: 10px;">
                            يمكنك عرض الجدول الشامل لكافة تلاميذ القسم أو الانتقال إلى الأسبوع السابق لمعاينة الساعات المسجلة.
                        </div>
                        <div style="display: inline-flex; gap: 8px; flex-wrap: wrap; justify-content: center;">
                            ${data.scopeFilter === 'absent_only' ? `
                                <button type="button" onclick="setWeeklyTrackingMatrixFilter('scopeFilter', 'all_students')" style="background: #0f766e; color: #ffffff; border: none; padding: 6px 14px; border-radius: 8px; font-size: 0.78rem; font-weight: 800; cursor: pointer;">
                                    عرض كافة التلاميذ في الجدول (${data.totalStudentsInScope})
                                </button>
                            ` : ''}
                            <button type="button" onclick="shiftWeeklyTrackingMatrixWeek(-1)" style="background: #ffffff; color: #0f766e; border: 1px solid #0f766e; padding: 6px 14px; border-radius: 8px; font-size: 0.78rem; font-weight: 800; cursor: pointer;">
                                ◀ معاينة الأسبوع السابق
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        } else {
            tableBodyHtml = data.rows.map((row, idx) => {
                const dayCells = row.dayHours.map((hrs, dIdx) => {
                    if (hrs <= 0) {
                        return `<td style="padding: 8px 6px; text-align: center; border-left: 1px solid #f1f5f9; color: #cbd5e1; font-weight: 700;">—</td>`;
                    }
                    const uHrs = row.dayUnjustified[dIdx];
                    const jHrs = row.dayJustified[dIdx];
                    const isUnjust = uHrs > 0;
                    const bg = isUnjust ? '#fee2e2' : '#e0f2fe';
                    const col = isUnjust ? '#b91c1c' : '#0369a1';
                    const brd = isUnjust ? '#fca5a5' : '#bae6fd';
                    const tip = (row.dayNotes[dIdx] || []).join(' | ');
                    return `
                        <td style="padding: 8px 6px; text-align: center; border-left: 1px solid #f1f5f9; background: ${isUnjust ? '#fff5f5' : '#f0f9ff'};" title="${escapeHtml(tip)}">
                            <span style="display: inline-block; background: ${bg}; color: ${col}; border: 1px solid ${brd}; padding: 2px 7px; border-radius: 6px; font-size: 0.76rem; font-weight: 900;">
                                ${hrs} س
                            </span>
                            <div style="font-size: 0.63rem; color: ${col}; font-weight: 700; margin-top: 2px;">
                                ${isUnjust && jHrs > 0 ? `${uHrs}غ + ${jHrs}م` : (isUnjust ? 'غير مبرر' : 'مبرر')}
                            </div>
                        </td>
                    `;
                }).join('');

                const totalBadgeBg = row.weekTotal >= 4 ? '#fee2e2' : (row.weekTotal > 0 ? '#ffedd5' : '#dcfce7');
                const totalBadgeCol = row.weekTotal >= 4 ? '#dc2626' : (row.weekTotal > 0 ? '#ea580c' : '#15803d');

                return `
                    <tr style="border-bottom: 1px solid #e2e8f0; transition: background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                        <td style="padding: 9px 8px; text-align: center; font-weight: 800; color: #64748b; font-size: 0.78rem;">${idx + 1}</td>
                        <td style="padding: 9px 10px;">
                            <div style="font-weight: 800; color: #0f172a; font-size: 0.85rem; cursor: pointer;" onclick="if(typeof openStudentQuickModal==='function') openStudentQuickModal('${escapeJsAttr(row.className)}', '${escapeJsAttr(row.id)}')">
                                ${escapeHtml(row.name)}
                            </div>
                            <div style="font-size: 0.7rem; color: #64748b; font-family: monospace;">
                                مسار: ${escapeHtml(row.massar)} ${row.orderNum ? `| #${escapeHtml(row.orderNum)}` : ''}
                            </div>
                        </td>
                        <td style="padding: 9px 8px; text-align: center;">
                            <span style="background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; padding: 2px 8px; border-radius: 6px; font-size: 0.74rem; font-weight: 800;">
                                ${escapeHtml(row.className)}
                            </span>
                        </td>
                        ${dayCells}
                        <td style="padding: 9px 8px; text-align: center; background: #fafafa; border-right: 1.5px solid #e2e8f0;">
                            <span style="background: ${totalBadgeBg}; color: ${totalBadgeCol}; padding: 3px 9px; border-radius: 999px; font-size: 0.84rem; font-weight: 900; display: inline-block;">
                                ${row.weekTotal} س
                            </span>
                            ${row.weekTotal > 0 ? `
                                <div style="font-size: 0.66rem; color: #64748b; margin-top: 2px; font-weight: 700;">
                                    غ: ${row.weekUnjust}س | م: ${row.weekJust}س
                                </div>
                            ` : ''}
                        </td>
                        <td style="padding: 9px 8px; text-align: center; font-weight: 800; color: ${row.annualHrs >= 10 ? '#dc2626' : '#334155'}; font-size: 0.82rem;">
                            ${row.annualHrs} س
                        </td>
                        <td style="padding: 9px 8px; text-align: center;">
                            <div style="display: inline-flex; gap: 4px; align-items: center; justify-content: center;">
                                <button type="button" onclick="if(typeof openStudentWhatsAppReminderModal==='function') openStudentWhatsAppReminderModal('${escapeJsAttr(row.className)}', '${escapeJsAttr(row.id)}', 'ai_absence')" title="توليد ملخص بيداغوجي ذكي بالذكاء الاصطناعي لغياب التلميذ وإرساله لولي الأمر عبر واتساب" style="background: linear-gradient(135deg, #25d366, #059669); color: #ffffff; border: none; padding: 4px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 3px;">
                                    ✨ واتساب AI
                                </button>
                                <button type="button" onclick="if(typeof openStudentDigitalPortfolio==='function') openStudentDigitalPortfolio('${escapeJsAttr(row.className)}', '${escapeJsAttr(row.id)}')" title="فتح ملف الإنجاز الرقمي للتلميذ" style="background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; padding: 4px 7px; border-radius: 6px; font-size: 0.7rem; font-weight: 700; cursor: pointer;">
                                    📋 الملف
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
        }

        const footerDayTotalsHtml = data.dailyTotals.map((tot) => `
            <td style="padding: 9px 6px; text-align: center; border-left: 1px solid #cbd5e1; font-weight: 900; color: ${tot > 0 ? '#dc2626' : '#64748b'}; font-size: 0.8rem; background: #f1f5f9;">
                ${tot > 0 ? `${tot} س` : '0 س'}
            </td>
        `).join('');

        container.innerHTML = `
            <!-- Header Bar -->
            <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 12px; margin-bottom: 14px; border-bottom: 1px solid #f1f5f9; padding-bottom: 12px;">
                <div style="display: flex; align-items: center; gap: 12px;">
                    <span style="background: linear-gradient(135deg, #0f766e 0%, #0d9488 100%); color: #ffffff; width: 42px; height: 42px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(15, 118, 110, 0.3);">
                        <span data-lucide="table-2" data-size="22"></span>
                    </span>
                    <div>
                        <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                            <h3 style="margin: 0; font-size: 1.08rem; font-weight: 900; color: #0f172a;">
                                جدول التتبع الأسبوعي لغياب التلاميذ (الساعات المفقودة)
                            </h3>
                            <span style="font-size: 0.72rem; background: #ccfbf1; color: #115e59; border: 1px solid #99f6e4; padding: 2px 9px; border-radius: 999px; font-weight: 800;">
                                ${escapeHtml(weekLabelBadge)}
                            </span>
                            <span style="font-size: 0.72rem; background: ${data.grandWeekLostHours > 0 ? '#fee2e2' : '#dcfce7'}; color: ${data.grandWeekLostHours > 0 ? '#b91c1c' : '#15803d'}; border: 1px solid ${data.grandWeekLostHours > 0 ? '#fecaca' : '#bbf7d0'}; padding: 2px 9px; border-radius: 999px; font-weight: 800;">
                                إجمالي الساعات المفقودة: ${window.arCount ? window.arCount(data.grandWeekLostHours, 'hour') : data.grandWeekLostHours + ' ساعة'}
                            </span>
                        </div>
                        <p style="margin: 3px 0 0 0; font-size: 0.79rem; color: #64748b;">
                            توزيع تفصيلي لعدد الساعات المفقودة لكل تلميذ عبر أيام الأسبوع الدراسي من
                            <strong style="color: #0f766e;">الإثنين ${window.escapeHtml(data.startDate)}</strong> إلى <strong style="color: #0f766e;">السبت ${window.escapeHtml(data.endDate)}</strong> مع إمكانية التصدير المباشر.
                        </p>
                    </div>
                </div>

                <!-- Week Switcher & Export Buttons -->
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                    <div style="display: inline-flex; align-items: center; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 2px;">
                        <button type="button" onclick="shiftWeeklyTrackingMatrixWeek(-1)" style="background: transparent; border: none; padding: 5px 9px; font-size: 0.75rem; font-weight: 800; color: #334155; cursor: pointer; border-radius: 6px;" title="الأسبوع الدراسي السابق">
                            ◀ السابق
                        </button>
                        <button type="button" onclick="shiftWeeklyTrackingMatrixWeek(0)" style="background: ${data.weekOffset === 0 ? '#0f766e' : 'transparent'}; color: ${data.weekOffset === 0 ? '#ffffff' : '#0f766e'}; border: none; padding: 5px 10px; font-size: 0.75rem; font-weight: 800; cursor: pointer; border-radius: 6px;" title="العودة إلى الأسبوع الدراسي الحالي">
                            الأسبوع الحالي
                        </button>
                        <button type="button" onclick="shiftWeeklyTrackingMatrixWeek(1)" style="background: transparent; border: none; padding: 5px 9px; font-size: 0.75rem; font-weight: 800; color: #334155; cursor: pointer; border-radius: 6px;" title="الأسبوع الدراسي الموالي">
                            الموالي ▶
                        </button>
                    </div>

                    <button type="button" onclick="exportWeeklyTrackingMatrixExcel()" style="background: linear-gradient(135deg, #059669 0%, #047857 100%); color: #ffffff; border: none; padding: 7px 13px; border-radius: 8px; font-size: 0.78rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 2px 6px rgba(5, 150, 105, 0.25);" title="تصدير جدول التتبع الأسبوعي للساعات المفقودة بصيغة Excel">
                        <span data-lucide="file-spreadsheet" data-size="14"></span>
                        <span>تصدير Excel</span>
                    </button>
                    <button type="button" onclick="printWeeklyTrackingMatrixOfficialPDF()" style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); color: #ffffff; border: none; padding: 7px 13px; border-radius: 8px; font-size: 0.78rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.25);" title="طباعة أو تصدير جدول التتبع الأسبوعي بصيغة PDF رسمية A4">
                        <span data-lucide="printer" data-size="14"></span>
                        <span>تصدير / طباعة PDF</span>
                    </button>
                    <button type="button" onclick="copyWeeklyTrackingMatrixText()" style="background: #f8fafc; color: #334155; border: 1px solid #cbd5e1; padding: 7px 11px; border-radius: 8px; font-size: 0.78rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;" title="نسخ ملخص جدول التتبع الأسبوعي كنص منسق">
                        <span data-lucide="copy" data-size="14"></span>
                        <span>نسخ الكشف</span>
                    </button>
                </div>
            </div>

            <!-- Summary KPI Strip -->
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(175px, 1fr)); gap: 10px; margin-bottom: 14px;">
                <div style="background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 10px; padding: 10px 12px;">
                    <div style="font-size: 0.72rem; font-weight: 700; color: #115e59;">تلاميذ سُجل غيابهم هذا الأسبوع</div>
                    <div style="font-size: 1.45rem; font-weight: 900; color: #0f766e; margin-top: 2px;">
                        ${data.totalAbsentStudentsCount} <span style="font-size: 0.75rem; font-weight: 700; color: #64748b;">/ ${window.arCount ? window.arCount(data.totalStudentsInScope, 'student') : data.totalStudentsInScope + ' تلميذ'}</span>
                    </div>
                </div>
                <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 10px; padding: 10px 12px;">
                    <div style="font-size: 0.72rem; font-weight: 700; color: #991b1b;">إجمالي الساعات المفقودة (الأسبوع)</div>
                    <div style="font-size: 1.45rem; font-weight: 900; color: #dc2626; margin-top: 2px;">
                        ${data.grandWeekLostHours} س <span style="font-size: 0.72rem; font-weight: 700; color: #7f1d1d;">(${data.grandWeekUnjustified}س غير مبرر)</span>
                    </div>
                </div>
                <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 10px 12px;">
                    <div style="font-size: 0.72rem; font-weight: 700; color: #1e40af;">الساعات المبررة خلال الأسبوع</div>
                    <div style="font-size: 1.45rem; font-weight: 900; color: #1d4ed8; margin-top: 2px;">
                        ${data.grandWeekJustified} س
                    </div>
                </div>
                <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 10px 12px;">
                    <div style="font-size: 0.72rem; font-weight: 700; color: #92400e;">اليوم الأعلى فقداناً للساعات</div>
                    <div style="font-size: 1.05rem; font-weight: 900; color: #b45309; margin-top: 5px;">
                        ${escapeHtml(data.peakDayLabel)} ${data.peakDayHours > 0 ? `(${data.peakDayHours} س)` : ''}
                    </div>
                </div>
            </div>

            <!-- Filters Bar -->
            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;">
                <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center; flex: 1;">
                    <div>
                        <label style="font-size: 0.72rem; font-weight: 700; color: #475569; margin-left: 4px;">القسم:</label>
                        <select onchange="setWeeklyTrackingMatrixFilter('classFilter', this.value)" style="padding: 6px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.78rem; font-weight: 700; color: #0f172a; background: #ffffff; cursor: pointer;">
                            ${classOptionsHtml}
                        </select>
                    </div>
                    <div>
                        <label style="font-size: 0.72rem; font-weight: 700; color: #475569; margin-left: 4px;">نطاق الجدول:</label>
                        <select onchange="setWeeklyTrackingMatrixFilter('scopeFilter', this.value)" style="padding: 6px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.78rem; font-weight: 700; color: #0f172a; background: #ffffff; cursor: pointer;">
                            <option value="absent_only" ${data.scopeFilter === 'absent_only' ? 'selected' : ''}>التلاميذ ذوو الساعات المفقودة هذا الأسبوع فقط</option>
                            <option value="all_students" ${data.scopeFilter === 'all_students' ? 'selected' : ''}>جميع تلاميذ القسم (كشف أسبوعي شامل)</option>
                        </select>
                    </div>
                    <div>
                        <label style="font-size: 0.72rem; font-weight: 700; color: #475569; margin-left: 4px;">نوع الغياب:</label>
                        <select onchange="setWeeklyTrackingMatrixFilter('typeFilter', this.value)" style="padding: 6px 10px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.78rem; font-weight: 700; color: #0f172a; background: #ffffff; cursor: pointer;">
                            <option value="all" ${data.typeFilter === 'all' ? 'selected' : ''}>الكل (غير مبرر + مبرر)</option>
                            <option value="unjustified" ${data.typeFilter === 'unjustified' ? 'selected' : ''}>غير مبرر فقط 🔴</option>
                            <option value="justified" ${data.typeFilter === 'justified' ? 'selected' : ''}>مبرر فقط 🔵</option>
                        </select>
                    </div>
                </div>
                <div style="min-width: 210px; flex: 0 1 260px;">
                    <input type="text" value="${escapeHtml(data.searchQuery)}" oninput="setWeeklyTrackingMatrixFilter('searchQuery', this.value)" placeholder="بحث باسم التلميذ أو رقم مسار..." style="width: 100%; padding: 6px 12px; border-radius: 8px; border: 1px solid #cbd5e1; font-size: 0.78rem; background: #ffffff; margin-bottom: 0;">
                </div>
            </div>

            <!-- Matrix Table -->
            <div style="overflow-x: auto; border: 1.5px solid #cbd5e1; border-radius: 10px; background: #ffffff;">
                <table style="width: 100%; border-collapse: collapse; text-align: right; font-size: 0.8rem;">
                    <thead>
                        <tr style="background: #f8fafc; border-bottom: 2px solid #cbd5e1; color: #1e293b; font-weight: 800;">
                            <th style="padding: 9px 8px; text-align: center; width: 38px;">ر.ت</th>
                            <th style="padding: 9px 10px; min-width: 165px;">التلميذ(ة) ورقم مسار</th>
                            <th style="padding: 9px 8px; text-align: center; width: 85px;">القسم</th>
                            ${dayHeadersHtml}
                            <th style="padding: 9px 8px; text-align: center; background: #f0fdfa; color: #0f766e; border-right: 1.5px solid #cbd5e1; width: 105px;">مجموع الأسبوع</th>
                            <th style="padding: 9px 8px; text-align: center; width: 80px;" title="مجموع ساعات الغياب التراكمية منذ بداية السنة">التراكمي</th>
                            <th style="padding: 9px 8px; text-align: center; width: 135px;">إجراءات سريعة</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableBodyHtml}
                    </tbody>
                    <tfoot>
                        <tr style="border-top: 2px solid #94a3b8; background: #f1f5f9; font-weight: 900;">
                            <td colspan="3" style="padding: 9px 12px; text-align: left; color: #0f172a; font-size: 0.8rem;">
                                المجموع اليومي للساعات المفقودة:
                            </td>
                            ${footerDayTotalsHtml}
                            <td style="padding: 9px 8px; text-align: center; background: #ccfbf1; color: #115e59; font-size: 0.86rem; font-weight: 900; border-right: 1.5px solid #99f6e4;">
                                ${data.grandWeekLostHours} س
                            </td>
                            <td colspan="2" style="padding: 9px 8px; text-align: center; font-size: 0.72rem; color: #475569;">
                                (${window.arCount ? window.arCount(data.totalAbsentStudentsCount, 'student') : data.totalAbsentStudentsCount + ' تلميذ'} غائب)
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        `;

        if (window.renderLucide) window.renderLucide();
    }

    function setWeeklyTrackingMatrixFilter(key, val) {
        _weeklyTrackingMatrixState[key] = val;
        renderWeeklyTrackingMatrixWidget();
    }

    function shiftWeeklyTrackingMatrixWeek(offsetDelta) {
        if (offsetDelta === 0) {
            _weeklyTrackingMatrixState.weekOffset = 0;
        } else {
            _weeklyTrackingMatrixState.weekOffset += offsetDelta;
        }
        renderWeeklyTrackingMatrixWidget();
    }

    async function exportWeeklyTrackingMatrixExcel() {
        const data = getWeeklyTrackingMatrixData();
        const rowsToExport = data.rows;
        if (rowsToExport.length === 0) {
            showToast('⚠️ لا توجد بيانات حالية في الجدول لتصديرها؛ يمكنك تغيير النطاق لعرض كافة التلاميذ.');
            return;
        }

        const headers = [
            'ر.ت',
            'الاسم الكامل للتلميذ(ة)',
            'رقم مسار',
            'القسم',
            ...data.weekDays.map(wd => `${wd.dayName} (${wd.date})`),
            'مجموع الساعات المفقودة (الأسبوع)',
            'ساعات غير مبررة (الأسبوع)',
            'ساعات مبررة (الأسبوع)',
            'الرصيد التراكمي السنوي (س)'
        ];

        const aoa = [headers];
        rowsToExport.forEach((r, idx) => {
            aoa.push([
                idx + 1,
                r.name,
                r.massar,
                r.className,
                ...r.dayHours.map(h => h > 0 ? h : 0),
                r.weekTotal,
                r.weekUnjust,
                r.weekJust,
                r.annualHrs
            ]);
        });

        // سطر المجموع
        aoa.push([
            '',
            'المجموع اليومي للساعات المفقودة',
            '',
            data.classFilter === 'all' ? 'كافة الأقسام' : data.classFilter,
            ...data.dailyTotals,
            data.grandWeekLostHours,
            data.grandWeekUnjustified,
            data.grandWeekJustified,
            ''
        ]);

        const filename = sanitizeFilenamePart(`جدول_التتبع_الأسبوعي_للغياب_${data.startDate}_إلى_${data.endDate}`);

        if (!window.XLSX && typeof window.ensureXlsxLoaded === 'function') {
            await window.ensureXlsxLoaded();
        }
        if (window.XLSX && window.XLSX.utils) {
            const ws = window.XLSX.utils.aoa_to_sheet(aoa);
            const wb = window.XLSX.utils.book_new();
            window.XLSX.utils.book_append_sheet(wb, ws, 'التتبع الأسبوعي');
            window.XLSX.writeFile(wb, `${filename}.xlsx`);
            showToast('✅ تم تصدير جدول التتبع الأسبوعي بصيغة Excel بنجاح!');
        } else {
            // CSV UTF-8 BOM fallback (with spreadsheet formula injection neutralization)
            const safeCell = (cell) => (typeof window.csvSafeCell === 'function')
                ? window.csvSafeCell(cell)
                : `"${(/^[=+\-@\t\r]/.test(String(cell ?? '')) ? "'" + String(cell ?? '') : String(cell ?? '')).replace(/"/g, '""')}"`;
            const csvContent = '\uFEFF' + aoa.map(row => row.map(safeCell).join(';')).join('\n');
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = `${filename}.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showToast('✅ تم تنزيل جدول التتبع الأسبوعي بصيغة CSV/Excel بنجاح!');
        }
    }

    function printWeeklyTrackingMatrixOfficialPDF() {
        const data = getWeeklyTrackingMatrixData();
        const db = window.db || {};
        const profile = db.teacherProfile || db.profile || {};
        const teacherName = profile.name || 'أستاذ المادة';
        const subjectName = profile.subject || 'مادة الرياضيات';
        const schoolName = profile.school || profile.institution || 'المؤسسة التعليمية';
        const academy = profile.academy || 'الأكاديمية الجهوية للتربية والتكوين';
        const directorate = profile.directorate || 'المديرية الإقليمية';
        const season = profile.academicYear || profile.schoolYear || getDynamicAcademicYear();

        const dayHeaders = data.weekDays.map(wd => `
            <th style="border: 1px solid #1e293b; padding: 5px 4px; text-align: center; background: #f1f5f9; font-size: 10.5px;">
                <div>${wd.dayName}</div>
                <div style="font-size: 9.5px; color: #334155;">${wd.shortDate}</div>
            </th>
        `).join('');

        const bodyRows = data.rows.length > 0 ? data.rows.map((r, idx) => `
            <tr>
                <td style="border: 1px solid #334155; padding: 5px; text-align: center; font-weight: bold;">${idx + 1}</td>
                <td style="border: 1px solid #334155; padding: 5px; font-weight: bold; text-align: right;">${escapeHtml(r.name)}</td>
                <td style="border: 1px solid #334155; padding: 5px; text-align: center; font-family: monospace;">${escapeHtml(r.massar)}</td>
                <td style="border: 1px solid #334155; padding: 5px; text-align: center;">${escapeHtml(r.className)}</td>
                ${r.dayHours.map((h, dIdx) => `
                    <td style="border: 1px solid #334155; padding: 5px; text-align: center; font-weight: ${h > 0 ? '900' : '400'}; color: ${h > 0 ? (r.dayUnjustified[dIdx] > 0 ? '#dc2626' : '#0369a1') : '#94a3b8'};">
                        ${h > 0 ? `${h} س` : '—'}
                    </td>
                `).join('')}
                <td style="border: 1px solid #334155; padding: 5px; text-align: center; font-weight: 900; color: #dc2626; background: #fef2f2;">${r.weekTotal} س</td>
                <td style="border: 1px solid #334155; padding: 5px; text-align: center; font-size: 10px;">${r.weekUnjust}س غ / ${r.weekJust}س م</td>
                <td style="border: 1px solid #334155; padding: 5px; text-align: center; font-weight: bold;">${r.annualHrs} س</td>
            </tr>
        `).join('') : `
            <tr>
                <td colspan="13" style="border: 1px solid #334155; padding: 18px; text-align: center; font-weight: bold; color: #059669;">
                    ✓ لم تسجل أي ساعات مفقودة خلال هذا الأسبوع الدراسي (${window.escapeHtml(data.startDate)} إلى ${window.escapeHtml(data.endDate)}).
                </td>
            </tr>
        `;

        const footerTotals = data.dailyTotals.map(t => `
            <td style="border: 1px solid #1e293b; padding: 6px; text-align: center; font-weight: 900; background: #f1f5f9;">${t} س</td>
        `).join('');

        const htmlContent = `
            <div style="font-family: 'Cairo', sans-serif; direction: rtl; color: #0f172a; padding: 8px;">
                <div style="border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; font-size: 11px;">
                    <div style="width: 33%; line-height: 1.45; font-weight: 700;">
                        <div>المملكة المغربية</div>
                        <div>وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</div>
                        <div>${escapeHtml(academy)} - ${escapeHtml(directorate)}</div>
                        <div>المؤسسة: <strong>${escapeHtml(schoolName)}</strong></div>
                    </div>
                    <div style="width: 34%; text-align: center;">
                        <div style="font-size: 16px; font-weight: 900; color: #0f766e;">جدول التتبع الأسبوعي لغياب التلاميذ</div>
                        <div style="font-size: 11px; font-weight: 800; color: #334155; margin-top: 2px;">ملخص الساعات المفقودة من ${window.escapeHtml(data.startDate)} إلى ${window.escapeHtml(data.endDate)}</div>
                        <div style="font-size: 10px; color: #64748b;">الموسم الدراسي: ${escapeHtml(season)}</div>
                    </div>
                    <div style="width: 33%; text-align: left; line-height: 1.45; font-weight: 700;">
                        <div>الأستاذ(ة): <strong>${escapeHtml(teacherName)}</strong></div>
                        <div>المادة: <strong>${escapeHtml(subjectName)}</strong></div>
                        <div>القسم: <strong>${data.classFilter === 'all' ? 'جميع الأقسام' : escapeHtml(data.classFilter)}</strong></div>
                        <div>إجمالي ساعات الأسبوع: <strong style="color:#dc2626;">${window.arCount ? window.arCount(data.grandWeekLostHours, 'hour') : data.grandWeekLostHours + ' ساعة'}</strong></div>
                    </div>
                </div>

                <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 14px;">
                    <thead>
                        <tr style="background: #e2e8f0; color: #0f172a; font-weight: 900;">
                            <th style="border: 1px solid #1e293b; padding: 6px; width: 28px;">#</th>
                            <th style="border: 1px solid #1e293b; padding: 6px; text-align: right;">اسم التلميذ(ة)</th>
                            <th style="border: 1px solid #1e293b; padding: 6px; width: 75px;">رقم مسار</th>
                            <th style="border: 1px solid #1e293b; padding: 6px; width: 65px;">القسم</th>
                            ${dayHeaders}
                            <th style="border: 1px solid #1e293b; padding: 6px; width: 65px; background: #ccfbf1;">مجموع الأسبوع</th>
                            <th style="border: 1px solid #1e293b; padding: 6px; width: 80px;">التفصيل</th>
                            <th style="border: 1px solid #1e293b; padding: 6px; width: 55px;">التراكمي</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${bodyRows}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td colspan="4" style="border: 1px solid #1e293b; padding: 6px; text-align: left; font-weight: 900; background: #f1f5f9;">المجموع اليومي للساعات المفقودة:</td>
                            ${footerTotals}
                            <td style="border: 1px solid #1e293b; padding: 6px; text-align: center; font-weight: 900; background: #ccfbf1; color: #0f766e;">${data.grandWeekLostHours} س</td>
                            <td colspan="2" style="border: 1px solid #1e293b; padding: 6px; text-align: center; font-size: 10px; background: #f1f5f9;">غ: ${data.grandWeekUnjustified}س | م: ${data.grandWeekJustified}س</td>
                        </tr>
                    </tfoot>
                </table>

                <div style="display: flex; justify-content: space-between; margin-top: 16px; font-size: 11px; font-weight: 800;">
                    <div>توقيع أستاذ المادة (${escapeHtml(teacherName)}): ..............................</div>
                    <div>تأشيرة الحراسة العامة للخارجية: ..............................</div>
                </div>

                <div style="margin-top: 18px; padding-top: 8px; border-top: 1.5px solid #cbd5e1; text-align: center; font-size: 11px; font-weight: 800; color: #1e3a8a;">
                    منظومة التدبير التربوي - مادة الرياضيات - ${escapeHtml(teacherName)}
                </div>
            </div>
        `;

        if (typeof window.openCustomPrintPreviewModal === 'function') {
            window.openCustomPrintPreviewModal(htmlContent, {
                title: sanitizeFilenamePart(`جدول_التتبع_الأسبوعي_${data.startDate}_${data.endDate}`),
                orientation: 'landscape',
                subtitle: `جدول التتبع الأسبوعي للساعات المفقودة (${data.startDate} إلى ${data.endDate})`
            });
        } else if (typeof window.printDocumentDirectly === 'function') {
            window.printDocumentDirectly(htmlContent, `جدول التتبع الأسبوعي للغياب`, 'landscape');
        }
    }

    function copyWeeklyTrackingMatrixText() {
        const data = getWeeklyTrackingMatrixData();
        let txt = `📊 *جدول التتبع الأسبوعي لغياب التلاميذ (الساعات المفقودة)*\n`;
        txt += `📅 *الأسبوع الدراسي:* من الإثنين ${data.startDate} إلى السبت ${data.endDate}\n`;
        txt += `🏫 *القسم:* ${data.classFilter === 'all' ? 'جميع الأقسام' : data.classFilter}\n`;
        txt += `⏱️ *إجمالي الساعات المفقودة:* ${window.arCount ? window.arCount(data.grandWeekLostHours, 'hour') : data.grandWeekLostHours + ' ساعة'} (${data.grandWeekUnjustified}س غير مبررة / ${data.grandWeekJustified}س مبررة)\n`;
        txt += `────────────────────\n`;

        if (data.rows.length === 0) {
            txt += `✅ لم تسجل أي ساعات مفقودة خلال هذا الأسبوع.\n`;
        } else {
            data.rows.forEach((r, idx) => {
                const daysBreak = [];
                r.dayHours.forEach((h, dIdx) => {
                    if (h > 0) daysBreak.push(`${data.weekDays[dIdx].dayName}: ${h}س`);
                });
                txt += `${idx + 1}. *${r.name}* (${r.className}) — المجموع: *${r.weekTotal} س* [${daysBreak.join(' ، ')}] (التراكمي: ${r.annualHrs}س)\n`;
            });
        }
        txt += `────────────────────\n`;
        txt += `*منظومة التدبير التربوي - مادة الرياضيات - السلك الثانوي التأهيلي*`;

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt).then(() => {
                showToast('✅ تم نسخ جدول التتبع الأسبوعي إلى الحافظة بنجاح!');
            }).catch(() => fallbackCopy(txt));
        } else {
            fallbackCopy(txt);
        }
    }

    // تصدير الدوال للنافذة العالمية
    window.renderWeeklyAbsenceSummaryCard = renderWeeklyAbsenceSummaryCard;
    window.getWeeklyAbsenceSummaryData = getWeeklyAbsenceSummaryData;
    window.renderWeeklyTrackingMatrixWidget = renderWeeklyTrackingMatrixWidget;
    window.setWeeklyTrackingMatrixFilter = setWeeklyTrackingMatrixFilter;
    window.shiftWeeklyTrackingMatrixWeek = shiftWeeklyTrackingMatrixWeek;
    window.exportWeeklyTrackingMatrixExcel = exportWeeklyTrackingMatrixExcel;
    window.printWeeklyTrackingMatrixOfficialPDF = printWeeklyTrackingMatrixOfficialPDF;
    window.copyWeeklyTrackingMatrixText = copyWeeklyTrackingMatrixText;

    // التهيئة التلقائية للويدجت عند جاهزية الصفحة
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            setTimeout(() => {
                try { renderWeeklyTrackingMatrixWidget(); } catch (e) { console.error(e); }
                try { renderWeeklyAbsenceSummaryCard(); } catch (e) { console.error(e); }
            }, 250);
        });
    } else {
        setTimeout(() => {
            try { renderWeeklyTrackingMatrixWidget(); } catch (e) { console.error(e); }
            try { renderWeeklyAbsenceSummaryCard(); } catch (e) { console.error(e); }
        }, 250);
    }

})(window);

