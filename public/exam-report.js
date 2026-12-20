/* escape-fallback */ if (typeof window !== 'undefined') {
    if (!window.escapeHtml) window.escapeHtml = (v) => (v === null || v === undefined) ? '' : String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    if (!window.escapeJsAttr) window.escapeJsAttr = (v) => (v === null || v === undefined) ? '' : String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/**
 * ====================================================================
 * وحدة تقرير الفرض المحروس البيداغوجي - مادة الرياضيات (السلك الثانوي التأهيلي)
 * Supervised Exam Report Module (Fiche de rapport de devoir surveillé)
 * ====================================================================
 * تتضمن:
 * 1. معلومات الفرض: المستوى، القسم، رقم الفرض، الدورة، تاريخ التمرير، تاريخ التصحيح، المدة، المعامل.
 * 2. محتوى الفرض: الدروس المشمولة، المفاهيم والقدرات المستهدفة، سلم التنقيط.
 * 3. لوحة الإحصائيات الشاملة: المسجلون، الحاضرون، الغائبون، أعلى وأدنى نقطة، معدل القسم، نسبة المتحكمين.
 * 4. توزيع النقط حسب الفئات المعيارية المغربية ([0-5[، [5-10[، [10-14[، [14-18[، [18-20]).
 * 5. جدول لائحة القسم (3 خانات: الرقم الترتيبي، أسماء التلميذ، النقط).
 * 6. جدول الترتيب الاستحقاقي التنازلي (مرتب وفق النقط من أعلى معدل إلى أدنى معدل).
 * 7. لائحة خاصة بأسماء وتفاصيل التلاميذ الغائبين عن الفرض.
 * 8. تشخيص التعثرات والصعوبات المرصودة أثناء التصحيح.
 * 9. قرارات وخطة المعالجة والدعم البيداغوجي المبرمجة.
 * 10. حفظ وطباعة رسمية نظيفة مهيأة مباشرة للورق A4 للإدارة التربوية والتفتيش.
 */

(function (window) {
    'use strict';

    const STORAGE_KEY = 'smart_school_exam_reports_v1';

    // State
    let currentExamReport = null;
    let cachedExamStudentsData = {
        allStudents: [],
        rankedMarks: [],
        absents: [],
        totalStudents: 0
    };

    /**
     * استرجاع جميع تقارير الفروض المحفوظة
     */
    function getStoredExamReports() {
        if (window.db && window.db.examReports && typeof window.db.examReports === 'object') {
            return window.db.examReports;
        }
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {
            console.warn('Error loading exam reports from storage:', e);
        }
        return {};
    }

    /**
     * حفظ تقرير في قاعدة البيانات والتخزين المحلي
     */
    function persistExamReport(report) {
        if (!report || !report.id) return;
        if (!window.db) window.db = {};
        if (!window.db.examReports) window.db.examReports = {};
        window.db.examReports[report.id] = report;

        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(window.db.examReports));
        } catch (e) {
            console.warn('Error saving exam report to storage:', e);
        }

        if (typeof window.saveDB === 'function') {
            window.saveDB();
        }
    }

    function generateReportKey(className, semester, examNumber) {
        const safeClass = (className || 'default').replace(/\s+/g, '_');
        return `exam_rep_${safeClass}_${semester}_f${examNumber}`;
    }

    function getTeacherName() {
        if (window.db && window.db.teacherProfile && window.db.teacherProfile.name) {
            return window.db.teacherProfile.name;
        }
        if (window.db && window.db.teacher && window.db.teacher.name) {
            return window.db.teacher.name;
        }
        try {
            const raw = localStorage.getItem('smart_school_teacher_profile');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed.name) return parsed.name;
            }
        } catch (e) {}
        return 'أستاذ مادة الرياضيات';
    }

    function getAppLocalNow() {
        try {
            if (typeof window.getAppNow === 'function') {
                const n = window.getAppNow();
                if (n instanceof Date && !isNaN(n.getTime())) return n;
            }
        } catch (_) {}
        return new Date();
    }

    function formatLocalYMD(dateObj) {
        const d = (dateObj instanceof Date && !isNaN(dateObj.getTime())) ? dateObj : getAppLocalNow();
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    function addDaysLocalYMD(days, baseDate) {
        const d = (baseDate instanceof Date && !isNaN(baseDate.getTime())) ? new Date(baseDate.getTime()) : getAppLocalNow();
        d.setDate(d.getDate() + (days || 0));
        return formatLocalYMD(d);
    }

    function getDefaultAcademicYear() {
        const now = getAppLocalNow();
        const y = now.getFullYear();
        const m = now.getMonth();
        return m >= 8 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
    }

    function safeLogoUrl(rawUrl, fallbackPath) {
        const str = typeof rawUrl === 'string' ? rawUrl.trim() : '';
        if (!str) return fallbackPath;
        if (/^(https?:\/\/|\/|data:image\/(?:png|jpeg|jpg|gif|webp|svg\+xml);base64,)/i.test(str)) {
            return escapeHtml(str);
        }
        return fallbackPath;
    }

    function escapeJsAttr(str) {
        if (str === null || str === undefined) return '';
        const jsEscaped = String(str)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'")
            .replace(/"/g, '\\"')
            .replace(/\r/g, '\\r')
            .replace(/\n/g, '\\n')
            .replace(/</g, '\\x3c')
            .replace(/>/g, '\\x3e');
        return escapeHtml(jsEscaped);
    }

    function getSchoolMetadata() {
        const tp = (window.db && window.db.teacherProfile) || {};
        const st = (window.db && window.db.settings) || {};
        const school = tp.school || st.schoolName || 'الثانوية التأهيلية';
        const year = tp.academicYear || st.academicYear || getDefaultAcademicYear();
        const academy = tp.academy || st.academy || 'الأكاديمية الجهوية للتربية والتكوين';
        const direction = tp.directorate || st.directorate || 'المديرية الإقليمية';
        return { school, year, academy, direction };
    }

    function getOfficialSchoolHeaderMeta() {
        return {
            ...getSchoolMetadata(),
            teacher: getTeacherName()
        };
    }

    function normalizeExamKey(rawVal) {
        const str = String(rawVal || 'f1').trim().toLowerCase();
        if (/^f[1-4]$/.test(str)) return str;
        if (/^[1-4]$/.test(str)) return `f${str}`;
        const m = str.match(/[1-4]/);
        return m ? `f${m[0]}` : 'f1';
    }

    function getExamNumberFromKey(rawVal) {
        return parseInt(normalizeExamKey(rawVal).replace('f', ''), 10) || 1;
    }

    /**
     * القسم المحدد حالياً في واجهات تقرير الفرض.
     * الأولوية: منتقي تقرير الفرض، ثم منتقي الفرض التعويضي، ثم القسم النشط.
     */
    function getSelectedClassForReport() {
        const readValue = (id) => {
            const el = document.getElementById(id);
            const val = el && typeof el.value === 'string' ? el.value.trim() : '';
            if (!val || val === '__ALL__') return '';
            if (val === '__MULTI__' || val.startsWith('__MULTI__')) {
                const res = typeof window.resolveReportTargetClasses === 'function' ? window.resolveReportTargetClasses(val) : null;
                return (res && res.classes && res.classes[0]) ? res.classes[0] : '';
            }
            return val;
        };
        const directClass = readValue('examReportClassSelect')
            || readValue('reportClassSelect')
            || readValue('massarMakeupClassSelect')
            || readValue('classSelect')
            || (typeof window.activeClass === 'string' && window.activeClass !== '__ALL__' ? window.activeClass.trim() : '')
            || (window.db && typeof window.db.currentClass === 'string' && window.db.currentClass !== '__ALL__' ? window.db.currentClass.trim() : '');
        if (directClass) return directClass;

        const dbClasses = (window.db && window.db.classes && typeof window.db.classes === 'object')
            ? Object.keys(window.db.classes).filter(k => k && k !== '__ALL__' && !k.startsWith('__MULTI__'))
            : [];
        if (dbClasses.length > 0) return dbClasses[0];

        const fallbackSel = document.getElementById('reportClassSelect') || document.getElementById('classSelect');
        if (fallbackSel && fallbackSel.options) {
            for (let i = 0; i < fallbackSel.options.length; i++) {
                const optVal = (fallbackSel.options[i].value || '').trim();
                if (optVal && optVal !== '__ALL__' && !optVal.startsWith('__MULTI__')) {
                    return optVal;
                }
            }
        }
        return '';
    }

    /**
     * استخراج النقط والتلاميذ من قاعدة البيانات
     */
    function getMakeupExamKey(className, semester, examKey, studentId) {
        return `${className}__${semester}__${examKey}__${studentId}`;
    }

    function getOrInitMakeupExamsRegistry() {
        if (!window.db) return {};
        if (!window.db.makeupExams || typeof window.db.makeupExams !== 'object') {
            window.db.makeupExams = {};
        }
        return window.db.makeupExams;
    }

    /**
     * استخراج النقط والتلاميذ من قاعدة البيانات مع ربط سجل الفروض التعويضية (المذكرة 142-08)
     */
    function extractExamMarksFromDB(className, semester, examKey, updateCache = true) {
        const marks = [];
        const absents = [];
        const allStudents = [];
        const completedMakeups = [];

        if (!window.db || !window.db.classes || !window.db.classes[className]) {
            return { marks, absents, allStudents, rankedMarks: [], completedMakeups: [], totalStudents: 0 };
        }

        const students = Array.isArray(window.db.classes[className])
            ? window.db.classes[className]
            : (window.db.classes[className].students || []);

        const classGrades = (window.db.grades && window.db.grades[className]) ? window.db.grades[className] : {};
        const makeupRegistry = getOrInitMakeupExamsRegistry();

        const normExamKey = normalizeExamKey(examKey);

        students.forEach((std, idx) => {
            const orderNum = idx + 1;
            const stdRecord = classGrades[std.id];
            let val = undefined;

            if (typeof window.getStudentGradesBySemester === 'function') {
                const semGrades = window.getStudentGradesBySemester(className, std.id, semester);
                if (semGrades && semGrades[normExamKey] !== undefined) {
                    val = semGrades[normExamKey];
                }
            }
            if (val === undefined && stdRecord) {
                if (semester === 's2') {
                    if (stdRecord.s2 && stdRecord.s2[normExamKey] !== undefined) val = stdRecord.s2[normExamKey];
                } else {
                    if (stdRecord.s1 && stdRecord.s1[normExamKey] !== undefined) val = stdRecord.s1[normExamKey];
                    else if (stdRecord[normExamKey] !== undefined) val = stdRecord[normExamKey];
                }
            }
            if (val === undefined && std && std.grades) {
                if (semester === 's2' && std.grades.s2 && std.grades.s2[normExamKey] !== undefined) {
                    val = std.grades.s2[normExamKey];
                } else if (semester !== 's2' && std.grades.s1 && std.grades.s1[normExamKey] !== undefined) {
                    val = std.grades.s1[normExamKey];
                } else if (std.grades[normExamKey] !== undefined) {
                    val = std.grades[normExamKey];
                }
            }

            const mKey = getMakeupExamKey(className, semester, normExamKey, std.id);
            const makeupInfo = makeupRegistry[mKey] || null;

            const normalizedStr = (val !== undefined && val !== null) ? String(val).trim() : '';
            const isAbsVal = (normalizedStr === 'غ' || normalizedStr.toLowerCase() === 'abs' || normalizedStr.toUpperCase() === 'A' || normalizedStr === 'غائب');
            let markNum = null;
            if (!isAbsVal && normalizedStr !== '') {
                const parsed = parseFloat(normalizedStr.replace(',', '.'));
                if (!isNaN(parsed) && parsed >= 0 && parsed <= 20) markNum = parsed;
            }

            const isAbs = isAbsVal || (markNum === null && makeupInfo && makeupInfo.status !== 'completed');

            const studentObj = {
                order: orderNum,
                id: std.id,
                name: std.name || `تلميذ(ة) ${orderNum}`,
                massar: std.massar || std.massarCode || std.cne || '---',
                mark: markNum,
                isAbsent: isAbs,
                rawVal: val,
                makeupInfo: makeupInfo
            };

            allStudents.push(studentObj);

            if (isAbs) {
                absents.push(studentObj);
            } else if (markNum !== null) {
                marks.push(studentObj);
                if (makeupInfo && makeupInfo.status === 'completed') {
                    completedMakeups.push(studentObj);
                }
            }
        });

        // ترتيب النقط تنازلياً من أعلى معدل إلى أدنى معدل مع الترتيب المعياري للتساوي (1، 1، 3)
        const sortedMarks = [...marks].sort((a, b) => b.mark - a.mark);
        let currentRank = 1;
        const rankedMarks = sortedMarks.map((m, idx) => {
            if (idx > 0 && Math.abs(m.mark - sortedMarks[idx - 1].mark) >= 0.001) {
                currentRank = idx + 1;
            }
            let apprec = '';
            let appColor = '#334155';
            if (m.mark >= 16) { apprec = 'ممتاز (Très bien)'; appColor = '#15803d'; }
            else if (m.mark >= 14) { apprec = 'جيد جداً (Bien)'; appColor = '#0369a1'; }
            else if (m.mark >= 12) { apprec = 'جيد (Assez bien)'; appColor = '#0284c7'; }
            else if (m.mark >= 10) { apprec = 'متوسط (Passable)'; appColor = '#4338ca'; }
            else if (m.mark >= 8) { apprec = 'دون المتوسط (Insuffisant)'; appColor = '#d97706'; }
            else { apprec = 'تعثر / ضعيف (Faible)'; appColor = '#dc2626'; }

            return {
                rank: currentRank,
                order: m.order,
                id: m.id,
                name: m.name,
                massar: m.massar,
                mark: m.mark,
                appreciation: apprec,
                appColor,
                makeupInfo: m.makeupInfo || null
            };
        });

        if (updateCache !== false) {
            cachedExamStudentsData = {
                allStudents,
                rankedMarks,
                absents,
                completedMakeups,
                totalStudents: students.length
            };
        }

        return {
            marks,
            absents,
            allStudents,
            rankedMarks,
            completedMakeups,
            totalStudents: students.length
        };
    }

    /**
     * احتساب الإحصائيات وتوزيع الفئات من مجموعة النقط
     */
    function computeExamStats(marksList, totalStudents, absentsCount) {
        const presentCount = marksList.length;
        const absentCount = absentsCount !== undefined ? absentsCount : (totalStudents - presentCount);

        if (presentCount === 0) {
            return {
                totalStudents,
                presentCount: 0,
                absentCount,
                minMark: 0,
                maxMark: 0,
                avgMark: 0,
                medianMark: 0,
                stdDev: 0,
                cvPct: 0,
                passCount: 0,
                passRate: 0,
                failCount: 0,
                failRate: 0,
                distribution: {
                    veryLow: { count: 0, percent: 0, label: 'أقل من 5 [0 - 4.99]' },
                    low: { count: 0, percent: 0, label: 'دون المتوسط [5 - 9.99]' },
                    medium: { count: 0, percent: 0, label: 'متوسط إلى حسن [10 - 13.99]' },
                    good: { count: 0, percent: 0, label: 'جيد [14 - 17.99]' },
                    excellent: { count: 0, percent: 0, label: 'ممتاز [18 - 20]' }
                }
            };
        }

        const values = marksList.map(m => m.mark);
        const minMark = Math.min(...values);
        const maxMark = Math.max(...values);
        const sum = values.reduce((a, b) => a + b, 0);
        const avgResult = sum / presentCount;
        const avgMark = parseFloat(avgResult.toFixed(2));

        // القيمة الوسطية (Median) والانحراف الطرازي (Standard Deviation σ) ومعامل الاختلاف (CV%)
        const sortedVals = [...values].sort((a, b) => a - b);
        const midIdx = Math.floor(sortedVals.length / 2);
        const medianRaw = sortedVals.length % 2 !== 0
            ? sortedVals[midIdx]
            : (sortedVals[midIdx - 1] + sortedVals[midIdx]) / 2;
        const medianMark = parseFloat(medianRaw.toFixed(2));

        const variance = values.reduce((acc, v) => acc + Math.pow(v - avgResult, 2), 0) / presentCount;
        const stdDev = parseFloat(Math.sqrt(variance).toFixed(2));
        const cvPct = avgResult > 0 ? parseFloat(((Math.sqrt(variance) / avgResult) * 100).toFixed(1)) : 0;

        const passMarks = values.filter(v => v >= 10);
        const passCount = passMarks.length;
        const passRate = parseFloat(((passCount / presentCount) * 100).toFixed(1));
        const failCount = presentCount - passCount;
        const failRate = parseFloat(((failCount / presentCount) * 100).toFixed(1));

        // Distribution buckets
        const cVeryLow = values.filter(v => v < 5).length;
        const cLow = values.filter(v => v >= 5 && v < 10).length;
        const cMedium = values.filter(v => v >= 10 && v < 14).length;
        const cGood = values.filter(v => v >= 14 && v < 18).length;
        const cExcellent = values.filter(v => v >= 18).length;

        const distribution = {
            veryLow: { count: cVeryLow, percent: parseFloat(((cVeryLow / presentCount) * 100).toFixed(1)), label: 'أقل من 5 (تعثر حاد)' },
            low: { count: cLow, percent: parseFloat(((cLow / presentCount) * 100).toFixed(1)), label: 'دون المتوسط [5 - 9.99]' },
            medium: { count: cMedium, percent: parseFloat(((cMedium / presentCount) * 100).toFixed(1)), label: 'متوسط إلى حسن [10 - 13.99]' },
            good: { count: cGood, percent: parseFloat(((cGood / presentCount) * 100).toFixed(1)), label: 'جيد [14 - 17.99]' },
            excellent: { count: cExcellent, percent: parseFloat(((cExcellent / presentCount) * 100).toFixed(1)), label: 'ممتاز [18 - 20]' }
        };

        return {
            totalStudents,
            presentCount,
            absentCount,
            minMark,
            maxMark,
            avgMark,
            medianMark,
            stdDev,
            cvPct,
            passCount,
            passRate,
            failCount,
            failRate,
            distribution
        };
    }

    /**
     * تهيئة واجهة تقرير الفرض المحروس
     */
    function initExamReportSection() {
        const currentCls = getSelectedClassForReport();
        if (currentCls) {
            loadOrBuildReportForForm(currentCls);
        }
    }

    function updateStreamNormBadge(className, examNum) {
        const badge = document.getElementById('examReportStreamNormBadge');
        if (!badge) return;
        if (!className || !window.GradesCalculator || typeof window.GradesCalculator.getStreamOfficialConfig !== 'function') {
            badge.textContent = 'المذكرة 142-08';
            badge.style.background = '#eff6ff';
            badge.style.color = '#1e40af';
            badge.style.borderColor = '#bfdbfe';
            return;
        }
        const cfg = window.GradesCalculator.getStreamOfficialConfig(className);
        if (examNum > cfg.examsPerSemester) {
            badge.textContent = `⚠️ ${className}: المقرر ${window.arCount ? window.arCount(cfg.examsPerSemester, 'exam') : cfg.examsPerSemester + ' فروض'}/دورة (معامل ${cfg.coefficient})`;
            badge.style.background = '#fef2f2';
            badge.style.color = '#b91c1c';
            badge.style.borderColor = '#fca5a5';
        } else {
            badge.textContent = `✓ ${cfg.label || className} · معامل ${cfg.coefficient} · ${window.arCount ? window.arCount(cfg.examsPerSemester, 'exam') : cfg.examsPerSemester + ' فروض'}/دورة`;
            badge.style.background = '#eff6ff';
            badge.style.color = '#1e40af';
            badge.style.borderColor = '#bfdbfe';
        }
    }

    function loadOrBuildReportForForm(className) {
        if (!className) {
            className = getSelectedClassForReport();
        }

        const semSelect = document.getElementById('examReportSemester');
        const numSelect = document.getElementById('examReportNumber');
        const semester = semSelect ? semSelect.value : 's1';
        const examNum = getExamNumberFromKey(numSelect ? numSelect.value : 1);

        updateStreamNormBadge(className, examNum);

        const reportKey = generateReportKey(className, semester, examNum);
        const storedReports = getStoredExamReports();
        const existing = storedReports[reportKey];

        const todayStr = formatLocalYMD(getAppLocalNow());
        const defaultCorrection = addDaysLocalYMD(7);

        // استخلاص معطيات الفرض المحروس الرسمية من المذكرة 142-08 والمقرر الوزاري
        let defaultTopics = '';
        let defaultDuration = '2h';
        let defaultCoef = (typeof window.getSubjectCoefForClass === 'function')
            ? window.getSubjectCoefForClass(className)
            : ((window.GradesCalculator && typeof window.GradesCalculator.getStreamOfficialConfig === 'function')
                ? window.GradesCalculator.getStreamOfficialConfig(className).coefficient
                : 1);
        let defaultScale = 'التمرين 1 (تطبيق مباشر للمفاهيم - 30%): 6 ن | التمرين 2 (استحضار وتوظيف - 50%): 10 ن | التمرين 3 (توليف واستدلال - 20%): 4 ن';

        const streamOfficialCfg = (window.GradesCalculator && typeof window.GradesCalculator.getStreamOfficialConfig === 'function')
            ? window.GradesCalculator.getStreamOfficialConfig(className)
            : null;
        if (streamOfficialCfg && streamOfficialCfg.examDurationHours) {
            defaultDuration = `${streamOfficialCfg.examDurationHours}h`;
        }

        if (typeof window.getCurriculumLevelForClass === 'function' && window.MOROCCAN_SECONDARY_MATH_CURRICULUM) {
            const trackKey = window.getCurriculumLevelForClass(className);
            const lvlData = window.MOROCCAN_SECONDARY_MATH_CURRICULUM[trackKey];
            if (lvlData) {
                if (!streamOfficialCfg || streamOfficialCfg.code !== 'ART') {
                    if (typeof lvlData.examDuration === 'number' && lvlData.examDuration >= 1 && lvlData.examDuration <= 4) {
                        defaultDuration = `${lvlData.examDuration}h`;
                    } else if (typeof lvlData.examDuration === 'string' && /^\d+h$/.test(lvlData.examDuration.trim())) {
                        defaultDuration = lvlData.examDuration.trim();
                    } else {
                        defaultDuration = lvlData.examDuration === 1 ? '1h' : '2h';
                    }
                }
                if (!defaultCoef) {
                    defaultCoef = lvlData.coefficient || 1;
                }
                let matchedOfficialWeightsScale = '';
                const semObj = lvlData.semesters && lvlData.semesters[semester];
                if (semObj && Array.isArray(semObj.examSchedule)) {
                    const exMatch = semObj.examSchedule.find(e => e.examNumber === examNum) || semObj.examSchedule[examNum - 1];
                    if (exMatch) {
                        if (exMatch.topics) {
                            defaultTopics = exMatch.topics;
                        }
                        if (exMatch.officialWeights && typeof window.parseOfficialWeightsTo20Scale === 'function') {
                            const parsedWeights = window.parseOfficialWeightsTo20Scale(exMatch.officialWeights);
                            matchedOfficialWeightsScale = (parsedWeights && typeof parsedWeights === 'object')
                                ? (parsedWeights.formattedScale || '')
                                : String(parsedWeights || '');
                        }
                    }
                }
                if (matchedOfficialWeightsScale) {
                    defaultScale = matchedOfficialWeightsScale;
                } else if (lvlData.cadreReferentiel && Array.isArray(lvlData.cadreReferentiel.domains) && lvlData.cadreReferentiel.domains.length > 0) {
                    defaultScale = lvlData.cadreReferentiel.domains.map((d, i) => `التمرين ${i + 1} (${d.domain} - وزن ${d.weight}%): ${Math.max(2, Math.round(d.weight * 0.2))} ن`).join(' | ');
                }
            }
        }

        if (!defaultTopics) {
            const upperCls = String(className || '').toUpperCase();
            if (upperCls.includes('1BAC') || upperCls.includes('أولى باك')) {
                defaultTopics = examNum === 1
                    ? 'مبادئ في المنطق الرياضي + عموميات حول الدوال العددية (مجموعة التعريف، الزوجية، الرتابة)'
                    : (examNum === 2 ? 'المرجح في المستوى + الجداء السلمي وتطبيقاته في الهندسة' : 'الحساب المثلثي + المتتاليات العددية');
            } else if (upperCls.includes('2BAC') || upperCls.includes('ثانية باك')) {
                defaultTopics = examNum === 1
                    ? 'الاتصال والاشتقاق + دراسة الدوال العددية ومبرهنة القيم الوسيطية'
                    : (examNum === 2 ? 'الدوال اللوغاريتمية والأسية + المتتاليات العددية' : 'الأعداد العقدية + حساب التكامل والمعادلات التفاضلية');
            } else if (upperCls.includes('TCS') || upperCls.includes('TCT') || upperCls.includes('TCL') || upperCls.includes('مشترك')) {
                defaultTopics = examNum === 1
                    ? 'مجموعات الأعداد والحسابيات في N + الحساب المتجهي في المستوى'
                    : (examNum === 2 ? 'الإسقاط في المستوى والترتيب في IR + المستقيم في المستوى' : 'الحدوديات والمعادلات والمتراجحات والنظمات + الحساب المثلثي (الجزء 1)');
            } else {
                defaultTopics = `المفاهيم الرياضية المقررة في الفرض المحروس رقم ${examNum} (${semester === 's1' ? 'الدورة الأولى' : 'الدورة الثانية'})`;
            }
        }

        if (existing) {
            if (existing.gradingScale && (typeof existing.gradingScale === 'object' || String(existing.gradingScale).includes('[object Object]'))) {
                existing.gradingScale = defaultScale;
            }
            currentExamReport = existing;
        } else {
            currentExamReport = {
                id: reportKey,
                className,
                semester,
                examNumber: examNum,
                passDate: todayStr,
                correctionDate: defaultCorrection,
                duration: defaultDuration,
                coefficient: defaultCoef,
                topics: defaultTopics,
                gradingScale: defaultScale,
                difficulties: '• صعوبة في صياغة الاستدلال الرياضي السليم وتبرير مراحل البرهان.\n• ارتباك في توظيف جدول التغيرات والتأويل الهندسي للنهايات والمشتقات.\n• أخطاء إجرائية في الحساب الجبري وتبسيط التعابير الرياضية.',
                remediation: '• تخصيص حصة التصحيح والدعم المندمج وفق المذكرة 142-08 لمعالجة التعثرات المرصودة.\n• توزيع بطاقات تمارين علاجية متدرجة حسب المستويات المهارية للإطار المرجعي.\n• برمجة أنشطة تذكيرية مركزة في بداية الحصص المقبلة.',
                stats: null,
                updatedAt: new Date().toISOString()
            };
        }

        populateExamReportUI(currentExamReport);
        autoCalculateExamStats(false);
    }

    function populateExamReportUI(rep) {
        if (!rep) return;

        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val !== undefined && val !== null ? val : '';
        };

        setVal('examReportPassDate', rep.passDate);
        setVal('examReportCorrectionDate', rep.correctionDate);
        setVal('examReportDuration', rep.duration || '2h');
        setVal('examReportCoef', rep.coefficient || 1);
        setVal('examReportTopics', rep.topics);
        setVal('examReportGradingScale', rep.gradingScale);
        setVal('examReportDifficulties', rep.difficulties);
        setVal('examReportRemediation', rep.remediation);

        if (rep.stats) {
            renderExamStatsUI(rep.stats);
        }

        updateExamReportStatusBadge(rep);
    }

    /**
     * احتساب الإحصائيات وعرض الجداول
     */
    function autoCalculateExamStats(notifyUser = true) {
        const className = getSelectedClassForReport();
        const semester = document.getElementById('examReportSemester')?.value || 's1';
        const examNum = getExamNumberFromKey(document.getElementById('examReportNumber')?.value || 1);
        const examKey = `f${examNum}`;

        updateStreamNormBadge(className, examNum);

        if (!className) {
            if (notifyUser && typeof window.showNotification === 'function') {
                window.showNotification('يرجى اختيار القسم أولاً لاحتساب إحصائيات الفرض.', 'warning');
            }
            return;
        }

        const { marks, absents, allStudents, rankedMarks, totalStudents } = extractExamMarksFromDB(className, semester, examKey);
        const stats = computeExamStats(marks, totalStudents, absents.length);

        if (currentExamReport) {
            currentExamReport.stats = stats;
        }

        renderExamStatsUI(stats);
        renderExamTablesUI(allStudents, rankedMarks, absents);
        renderExamProgressionComparison(className, semester, examNum);

        if (notifyUser && typeof window.showNotification === 'function') {
            if (stats.presentCount > 0) {
                window.showNotification(`⚡ تم استيراد واحتساب إحصائيات ${window.arCount ? window.arCount(stats.presentCount, 'student') : stats.presentCount + ' تلميذ'} بنجاح (معدل القسم: ${stats.avgMark}/20).`, 'success');
            } else {
                window.showNotification(`⚠️ لم يتم العثور على نقط مسجلة للفرض ${examNum} بهذا القسم.`, 'warning');
            }
        }
    }

    function renderExamStatsUI(stats) {
        if (!stats) return;

        const setText = (id, txt) => {
            const el = document.getElementById(id);
            if (el) el.textContent = txt;
        };

        setText('examStatTotal', stats.totalStudents);
        setText('examStatPresent', stats.presentCount);
        setText('examStatAbsent', stats.absentCount);
        setText('examStatMax', stats.presentCount > 0 ? stats.maxMark : '--');
        setText('examStatMin', stats.presentCount > 0 ? stats.minMark : '--');
        setText('examStatAvg', stats.presentCount > 0 ? `${stats.avgMark}/20` : '--');
        setText('examStatPassRate', `${stats.passRate}% (${window.arCount ? window.arCount(stats.passCount, 'student') : stats.passCount + ' تلميذ'})`);
        setText('examStatFailRate', `${stats.failRate}% (${window.arCount ? window.arCount(stats.failCount, 'student') : stats.failCount + ' تلميذ'})`);
        setText('examStatMedian', stats.presentCount > 0 && stats.medianMark !== undefined ? `${stats.medianMark}/20` : '--');
        setText('examStatStdDev', stats.presentCount > 0 && stats.stdDev !== undefined ? stats.stdDev : '--');

        if (stats.presentCount > 0 && stats.cvPct !== undefined) {
            const homLabel = stats.cvPct <= 20 ? 'متجانس' : (stats.cvPct <= 30 ? 'مقبول' : 'متشتت');
            setText('examStatCV', `${stats.cvPct}% (${homLabel})`);
        } else {
            setText('examStatCV', '--');
        }

        const avgEl = document.getElementById('examStatAvg');
        if (avgEl) {
            if (stats.avgMark >= 12) avgEl.style.color = '#15803d';
            else if (stats.avgMark >= 10) avgEl.style.color = '#2563eb';
            else avgEl.style.color = '#dc2626';
        }

        const dist = stats.distribution;
        if (dist) {
            const renderBar = (key, countId, pctId, barId) => {
                const item = dist[key];
                if (!item) return;
                setText(countId, item.count);
                setText(pctId, `${item.percent}%`);
                const bar = document.getElementById(barId);
                if (bar) bar.style.width = `${Math.min(100, Math.max(0, item.percent))}%`;
            };

            renderBar('veryLow', 'distCount_veryLow', 'distPct_veryLow', 'distBar_veryLow');
            renderBar('low', 'distCount_low', 'distPct_low', 'distBar_low');
            renderBar('medium', 'distCount_medium', 'distPct_medium', 'distBar_medium');
            renderBar('good', 'distCount_good', 'distPct_good', 'distBar_good');
            renderBar('excellent', 'distCount_excellent', 'distPct_excellent', 'distBar_excellent');
        }

        // رندرة قرص النسب المئوية الدائري (Pie / Donut Chart) للفرض
        renderExamReportPieChart(stats);
    }

    let currentExamPieMode = 'tiers'; // 'tiers' | 'pass' | 'presence'

    function switchExamPieChartMode(mode) {
        currentExamPieMode = mode || 'tiers';
        ['btnExamPieModeTiers', 'btnExamPieModePass', 'btnExamPieModePresence'].forEach(id => {
            const b = document.getElementById(id);
            if (b) b.classList.remove('active');
        });
        const activeBtn = document.getElementById(mode === 'pass' ? 'btnExamPieModePass' : (mode === 'presence' ? 'btnExamPieModePresence' : 'btnExamPieModeTiers'));
        if (activeBtn) activeBtn.classList.add('active');

        if (currentExamReport && currentExamReport.stats) {
            renderExamReportPieChart(currentExamReport.stats);
        }
    }

    /**
     * بناء قرص النسب المئوية كـ SVG نقي عالي الدقة يظهر في الواجهة والطباعة الورقية
     */
    function buildExamReportPieChartSVG(stats, mode = 'tiers', isForPrint = false) {
        if (!stats) return '<div style="text-align:center; color:#94a3b8; padding:20px;">لا تتوفر إحصائيات لعرض القرص</div>';

        let slices = [];
        if (mode === 'pass') {
            const passPct = stats.passRate || 0;
            const failPct = stats.failRate || 0;
            slices = [
                { label: 'المتحكمون (≥ 10/20)', count: stats.passCount || 0, percent: passPct, color: '#16a34a' },
                { label: 'دون المعدل (< 10/20)', count: stats.failCount || 0, percent: failPct, color: '#dc2626' }
            ];
        } else if (mode === 'presence') {
            const total = stats.totalStudents || 1;
            const presPct = stats.totalStudents > 0 ? parseFloat(((stats.presentCount / total) * 100).toFixed(1)) : 0;
            const absPct = stats.totalStudents > 0 ? parseFloat(((stats.absentCount / total) * 100).toFixed(1)) : 0;
            slices = [
                { label: 'الحاضرون في الفرض', count: stats.presentCount || 0, percent: presPct, color: '#2563eb' },
                { label: 'الغائبون عن الفرض', count: stats.absentCount || 0, percent: absPct, color: '#dc2626' }
            ];
        } else {
            // 'tiers' (المذكرة 142-08)
            const d = stats.distribution || {};
            slices = [
                { label: '[18 - 20] ممتاز', count: d.excellent?.count || 0, percent: d.excellent?.percent || 0, color: '#15803d' },
                { label: '[14 - 17.99] جيد', count: d.good?.count || 0, percent: d.good?.percent || 0, color: '#0d9488' },
                { label: '[10 - 13.99] متوسط إلى حسن', count: d.medium?.count || 0, percent: d.medium?.percent || 0, color: '#2563eb' },
                { label: '[5 - 9.99] دون المتوسط', count: d.low?.count || 0, percent: d.low?.percent || 0, color: '#ea580c' },
                { label: '[0 - 4.99] تعثر حاد', count: d.veryLow?.count || 0, percent: d.veryLow?.percent || 0, color: '#dc2626' }
            ];
        }

        const validSlices = slices.filter(s => s.percent > 0);
        const totalPct = validSlices.reduce((sum, s) => sum + s.percent, 0);

        const size = isForPrint ? 120 : 210;
        const cx = size / 2;
        const cy = size / 2;
        const r = size * 0.42;
        const innerR = size * 0.22;

        let pathsHtml = '';
        if (validSlices.length === 0) {
            pathsHtml = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2" />
                         <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#ffffff" />
                         <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="${isForPrint ? '9' : '11'}" fill="#94a3b8" font-family="Cairo, sans-serif" font-weight="700">لا توجد نقط</text>`;
        } else if (validSlices.length === 1 || validSlices[0].percent >= 99.9) {
            const s = validSlices[0];
            pathsHtml = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${s.color}" />
                         <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#ffffff" />
                         <text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="${isForPrint ? '11' : '13'}" font-weight="900" fill="${s.color}">${s.percent}%</text>
                         <text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="${isForPrint ? '7.5' : '9'}" font-weight="700" fill="#475569">100% للقسم</text>`;
        } else {
            let currentAngle = -Math.PI / 2; // start from top
            validSlices.forEach(s => {
                const sliceAngle = (s.percent / totalPct) * (Math.PI * 2);
                const nextAngle = currentAngle + sliceAngle;

                const x1 = cx + r * Math.cos(currentAngle);
                const y1 = cy + r * Math.sin(currentAngle);
                const x2 = cx + r * Math.cos(nextAngle);
                const y2 = cy + r * Math.sin(nextAngle);

                const x1_in = cx + innerR * Math.cos(currentAngle);
                const y1_in = cy + innerR * Math.sin(currentAngle);
                const x2_in = cx + innerR * Math.cos(nextAngle);
                const y2_in = cy + innerR * Math.sin(nextAngle);

                const largeArc = sliceAngle > Math.PI ? 1 : 0;
                const pathD = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x2_in.toFixed(2)} ${y2_in.toFixed(2)} A ${innerR} ${innerR} 0 ${largeArc} 0 ${x1_in.toFixed(2)} ${y1_in.toFixed(2)} Z`;

                pathsHtml += `<path d="${pathD}" fill="${s.color}" stroke="#ffffff" stroke-width="${isForPrint ? '1.2' : '1.8'}">
                    <title>${window.escapeHtml(s.label)}: ${s.percent}% (${window.arCount ? window.arCount(s.count, 'student') : s.count + ' تلميذ'})</title>
                </path>`;

                // Position percentage text in middle of slice
                if (sliceAngle > 0.38) {
                    const midAngle = currentAngle + sliceAngle / 2;
                    const textR = (r + innerR) / 2;
                    const tx = cx + textR * Math.cos(midAngle);
                    const ty = cy + textR * Math.sin(midAngle) + (isForPrint ? 3 : 4);
                    pathsHtml += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="${isForPrint ? '7.5' : '10'}" font-weight="900" font-family="sans-serif">${Math.round(s.percent)}%</text>`;
                }

                currentAngle = nextAngle;
            });

            // Center donut badge
            pathsHtml += `
                <circle cx="${cx}" cy="${cy}" r="${innerR}" fill="#ffffff" stroke="#e2e8f0" stroke-width="1" />
                <text x="${cx}" y="${cy - (isForPrint ? 3 : 4)}" text-anchor="middle" font-size="${isForPrint ? '8.5' : '11'}" font-weight="900" fill="#1e3a8a" font-family="Cairo, sans-serif">${stats.avgMark ? stats.avgMark + '/20' : '--'}</text>
                <text x="${cx}" y="${cy + (isForPrint ? 7 : 9)}" text-anchor="middle" font-size="${isForPrint ? '6.5' : '8.5'}" font-weight="800" fill="#15803d" font-family="Cairo, sans-serif">نجاح ${stats.passRate || 0}%</text>
            `;
        }

        const legendHtml = `
            <div style="display: flex; flex-direction: column; gap: ${isForPrint ? '2px' : '5px'}; justify-content: center; min-width: ${isForPrint ? '150px' : '200px'}; font-size: ${isForPrint ? '7pt' : '11px'}; font-family: 'Cairo', sans-serif;">
                ${slices.map(s => `
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: ${isForPrint ? '4px' : '8px'}; padding: ${isForPrint ? '1px 5px' : '2.5px 7px'}; border-radius: 4px; background: #f8fafc; border: 1px solid #e2e8f0;">
                        <div style="display: flex; align-items: center; gap: 4px;">
                            <span style="width: ${isForPrint ? '7px' : '10px'}; height: ${isForPrint ? '7px' : '10px'}; border-radius: 2px; background: ${s.color}; display: inline-block; flex-shrink: 0;"></span>
                            <span style="font-weight: 700; color: #334155;">${window.escapeHtml(s.label)}</span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 4px;">
                            <span style="font-weight: 800; color: #0f172a; font-size: ${isForPrint ? '7pt' : '10.5px'};">${s.count} ت</span>
                            <span style="background: ${s.color}; color: #ffffff; padding: 1px 4px; border-radius: 3px; font-weight: 900; font-size: ${isForPrint ? '6.5pt' : '9.5px'}; min-width: ${isForPrint ? '28px' : '36px'}; text-align: center;">${s.percent}%</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        return `
            <div style="display: flex; align-items: center; justify-content: center; flex-wrap: ${isForPrint ? 'nowrap' : 'wrap'}; gap: ${isForPrint ? '8px' : '14px'}; padding: ${isForPrint ? '2px' : '4px'}; direction: rtl;">
                <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display: block; overflow: visible; flex-shrink: 0;">
                    ${pathsHtml}
                </svg>
                ${legendHtml}
            </div>
        `;
    }

    function renderExamReportPieChart(stats) {
        const container = document.getElementById('examReportPieChartContainer');
        if (!container) return;
        container.innerHTML = buildExamReportPieChartSVG(stats, currentExamPieMode, false);
    }

    /**
     * رندرة الجداول الثلاثة المطلوبة بدقة:
     * 1. جدول به 3 خانات: الرقم الترتيبي، أسماء التلميذ، النقط
     * 2. جدول آخر فيه النقط مرتب وفق النقط من أعلى معدل إلى أدنى معدل
     * 3. لائحة خاصة بأسماء الغائبين
     */
    function renderExamTablesUI(allStudents, rankedMarks, absents) {
        // 1. Table 1: Roster order (3 columns: الرقم الترتيبي | اسم التلميذ | النقطة)
        const tbodyRoster = document.getElementById('examReportRosterTbody');
        if (tbodyRoster) {
            if (!allStudents || allStudents.length === 0) {
                tbodyRoster.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:16px; color:#64748b;">لا توجد بيانات تلاميذ مسجلة لهذا القسم.</td></tr>`;
            } else {
                tbodyRoster.innerHTML = allStudents.map(std => {
                    let markCell = '';
                    if (std.isAbsent) {
                        markCell = `<span style="background:#fee2e2; color:#dc2626; padding:3px 10px; border-radius:6px; font-weight:800; font-size:0.78rem;">غائب</span>`;
                    } else if (std.mark !== null && std.mark !== undefined) {
                        const color = std.mark >= 10 ? '#15803d' : '#dc2626';
                        const bg = std.mark >= 10 ? '#f0fdf4' : '#fef2f2';
                        markCell = `<span style="background:${bg}; color:${color}; padding:3px 10px; border-radius:6px; font-weight:900; font-size:0.86rem; border:1px solid ${color}40;">${std.mark.toFixed(2)} / 20</span>`;
                    } else {
                        markCell = `<span style="color:#94a3b8; font-size:0.78rem;">--</span>`;
                    }

                    const cleanMassar = (std.massar && std.massar !== '---') ? std.massar : '';
                    return `
                        <tr data-massar="${escapeHtml(cleanMassar)}" data-name="${escapeHtml(std.name)}" style="border-bottom: 1px solid #e2e8f0; transition: background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                            <td style="padding: 8px 12px; text-align: center; font-weight: 800; color: #475569; width: 80px;">${std.order}</td>
                            <td style="padding: 8px 14px; text-align: right; font-weight: 700; color: #0f172a;">
                                <span>${escapeHtml(std.name)}</span>
                                ${cleanMassar ? `<span style="font-size: 0.68rem; color: #64748b; font-weight: 600; margin-right: 6px;">(${escapeHtml(cleanMassar)})</span>` : ''}
                            </td>
                            <td style="padding: 8px 12px; text-align: center; width: 120px;">${markCell}</td>
                        </tr>
                    `;
                }).join('');
            }
        }

        // 2. Table 2: Ranked order descending (من أعلى معدل إلى أدنى معدل)
        const tbodyRanked = document.getElementById('examReportRankedTbody');
        if (tbodyRanked) {
            if (!rankedMarks || rankedMarks.length === 0) {
                tbodyRanked.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:16px; color:#64748b;">لا توجد نقط مسجلة لتصنيف التلاميذ حالياً.</td></tr>`;
            } else {
                tbodyRanked.innerHTML = rankedMarks.map(rm => {
                    let rankIcon = rm.rank;
                    if (rm.rank === 1) rankIcon = '🥇 1';
                    else if (rm.rank === 2) rankIcon = '🥈 2';
                    else if (rm.rank === 3) rankIcon = '🥉 3';

                    const markBg = rm.mark >= 10 ? '#f0fdf4' : '#fef2f2';
                    const markColor = rm.mark >= 10 ? '#15803d' : '#dc2626';
                    const cleanMassar = (rm.massar && rm.massar !== '---') ? rm.massar : '';

                    return `
                        <tr data-massar="${escapeHtml(cleanMassar)}" data-name="${escapeHtml(rm.name)}" style="border-bottom: 1px solid #e2e8f0; transition: background 0.15s;" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='transparent'">
                            <td style="padding: 8px 10px; text-align: center; font-weight: 900; color: #1e3a8a; width: 75px;">${rankIcon}</td>
                            <td style="padding: 8px 12px; text-align: right; font-weight: 700; color: #0f172a;">
                                <span>${escapeHtml(rm.name)}</span>
                                <span style="font-size: 0.72rem; color: #64748b; margin-right: 6px;">(رقم ${rm.order}${cleanMassar ? ` · ${escapeHtml(cleanMassar)}` : ''})</span>
                            </td>
                            <td style="padding: 8px 10px; text-align: center; width: 110px;">
                                <span style="background:${markBg}; color:${markColor}; padding:3px 9px; border-radius:6px; font-weight:900; font-size:0.86rem; border:1px solid ${markColor}40;">${rm.mark.toFixed(2)}</span>
                            </td>
                            <td style="padding: 8px 10px; text-align: center; font-weight: 800; font-size: 0.78rem; color:${rm.appColor}; width: 140px;">
                                ${rm.appreciation}
                            </td>
                        </tr>
                    `;
                }).join('');
            }
        }

        // 3. Section 3: Absent students list & Makeup Exam System (Note 142-08)
        const absentsContainer = document.getElementById('examReportAbsentsContainer');
        const absentsCountBadge = document.getElementById('examReportAbsentsCountBadge');
        if (absentsCountBadge) {
            absentsCountBadge.textContent = absents ? absents.length : 0;
        }

        const completedMakeups = (cachedExamStudentsData && cachedExamStudentsData.completedMakeups) || [];

        if (absentsContainer) {
            const completedBannerHtml = completedMakeups.length > 0 ? `
                <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 9px; padding: 8px 12px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
                    <div style="font-size: 0.8rem; font-weight: 800; color: #166534; display: flex; align-items: center; gap: 6px;">
                        <span>✅ تلاميذ اجتازوا الفرض التعويضي وتم مسك نقطهم (${completedMakeups.length}):</span>
                        ${completedMakeups.map(c => `<span style="background:#dcfce7; color:#15803d; padding:2px 8px; border-radius:6px; border:1px solid #86efac; font-size:0.74rem;">${escapeHtml(c.name)} (${c.mark !== null ? c.mark.toFixed(2) : '--'}/20)</span>`).join(' ')}
                    </div>
                    <button type="button" onclick="window.printOfficialMakeupExamConvocation()" style="background:#ffffff; color:#15803d; border:1px solid #86efac; border-radius:6px; padding:4px 10px; font-size:0.74rem; font-weight:800; cursor:pointer;">
                        🖨️ طباعة محضر الفرض التعويضي
                    </button>
                </div>
            ` : '';

            if (!absents || absents.length === 0) {
                absentsContainer.innerHTML = `
                    ${completedBannerHtml}
                    <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 8px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
                        <div style="color: #166534; font-weight: 800; font-size: 0.84rem;">
                            ✅ لا يوجد أي تلميذ غائب حالياً عن هذا الفرض المحروس (نسبة الحضور 100%).
                        </div>
                        <button type="button" onclick="window.openMakeupExamManagerModal()" style="background: linear-gradient(135deg, #be123c, #9f1239); color: #ffffff; border: none; border-radius: 7px; padding: 6px 12px; font-size: 0.76rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 2px 5px rgba(190,18,60,0.2);">
                            <span>🔄</span>
                            <span>تسجيل غياب / برمجة فرض تعويضي (المذكرة 142-08)</span>
                        </button>
                    </div>
                `;
            } else {
                absentsContainer.innerHTML = `
                    ${completedBannerHtml}
                    <div style="background: #fff1f2; border: 1.5px solid #fecdd3; border-radius: 10px; padding: 12px; margin-bottom: 8px;">
                        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; border-bottom: 1px solid #fecdd3; padding-bottom: 8px;">
                            <div>
                                <strong style="color: #9f1239; font-size: 0.88rem; display: flex; align-items: center; gap: 6px;">
                                    <span>⚠️ نظام تدبير الفرض المحروس التعويضي للمتغيبين (${window.arCount ? window.arCount(absents.length, 'student') : absents.length + ' تلميذ'}) — المذكرة الوزارية 142-08</span>
                                </strong>
                                <div style="font-size: 0.73rem; color: #be123c; font-weight: 700; margin-top: 2px;">
                                    يمكنك تحديد تبرير الغياب، برمجة تاريخ الفرض التعويضي ومزامنته مع التقويم، أو مسك النقطة التعويضية مباشرة:
                                </div>
                            </div>
                            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                                <button type="button" onclick="window.openMakeupExamManagerModal()" style="background: linear-gradient(135deg, #be123c, #9f1239); color: #ffffff; border: none; border-radius: 7px; padding: 6px 12px; font-size: 0.76rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 2px 6px rgba(190,18,60,0.25);">
                                    <span>📅</span>
                                    <span>برمجة وتدبير الفرض التعويضي (${absents.length})</span>
                                </button>
                                <button type="button" onclick="window.printOfficialMakeupExamConvocation()" style="background: linear-gradient(135deg, #1e3a8a, #2563eb); color: #ffffff; border: none; border-radius: 7px; padding: 6px 12px; font-size: 0.76rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 2px 6px rgba(30,58,138,0.25);">
                                    <span>🖨️</span>
                                    <span>طباعة محضر واستدعاء الفرض التعويضي (A4)</span>
                                </button>
                            </div>
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 8px;">
                            ${absents.map(std => {
                                const info = std.makeupInfo || {};
                                const justStatus = info.justification || 'justified_medical';
                                const makeupDate = info.makeupDate || '';
                                const makeupRoom = info.room || 'قاعة الرياضيات';
                                const isJustified = justStatus !== 'unjustified';
                                const badgeBg = makeupDate ? '#dbeafe' : (isJustified ? '#fef3c7' : '#ffe4e6');
                                const badgeColor = makeupDate ? '#1e40af' : (isJustified ? '#b45309' : '#9f1239');
                                const badgeText = makeupDate
                                    ? `📅 مبرمج: ${makeupDate}`
                                    : (isJustified ? '⏳ غائب بمبرر (في انتظار التمرير)' : '🚫 غياب غير مبرر');

                                return `
                                <div class="exam-absent-student-card" data-massar="${escapeHtml(std.massar || '')}" data-name="${escapeHtml(std.name || '')}" style="background: #ffffff; border: 1.5px solid #fda4af; border-radius: 9px; padding: 9px 11px; display: flex; flex-direction: column; gap: 7px; box-shadow: 0 1px 3px rgba(159,18,57,0.06);">
                                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 6px;">
                                        <div>
                                            <div style="font-weight: 800; color: #881337; font-size: 0.84rem;">#${std.order} ${escapeHtml(std.name)}</div>
                                            <div style="font-size: 0.70rem; color: #64748b;">مسار: <strong>${escapeHtml(std.massar || '---')}</strong> ${makeupRoom ? `| ${escapeHtml(makeupRoom)}` : ''}</div>
                                        </div>
                                        <span style="background: ${badgeBg}; color: ${badgeColor}; font-size: 0.69rem; font-weight: 800; padding: 3px 8px; border-radius: 6px; white-space: nowrap;">
                                            ${escapeHtml(badgeText)}
                                        </span>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap; border-top: 1px dashed #fecdd3; padding-top: 6px;">
                                        <select onchange="window.quickUpdateMakeupJustification('${escapeJsAttr(std.id)}', this.value)" style="flex: 1; min-width: 120px; padding: 4px 6px; font-size: 0.72rem; font-weight: 700; border: 1px solid #cbd5e1; border-radius: 5px; background: #f8fafc; color: #1e293b;">
                                            <option value="justified_medical" ${justStatus === 'justified_medical' ? 'selected' : ''}>✅ مبرر (شهادة طبية)</option>
                                            <option value="justified_admin" ${justStatus === 'justified_admin' ? 'selected' : ''}>✅ مبرر (عذر إداري/عائلي)</option>
                                            <option value="pending" ${justStatus === 'pending' ? 'selected' : ''}>⏳ في طور الإدلاء بالمبرر</option>
                                            <option value="unjustified" ${justStatus === 'unjustified' ? 'selected' : ''}>❌ بدون مبرر مقبول (00/20)</option>
                                        </select>
                                        <div style="display: flex; align-items: center; gap: 4px;">
                                            <input type="number" id="inlineMakeupMark_${escapeHtml(std.id)}" min="0" max="20" step="0.25" placeholder="النقطة /20" style="width: 78px; padding: 4px 6px; font-size: 0.75rem; font-weight: 800; border: 1.5px solid #059669; border-radius: 5px; text-align: center; background: #f0fdf4; color: #065f46;">
                                            <button type="button" onclick="window.applyMakeupExamMarkInline('${escapeJsAttr(std.id)}')" style="background: #059669; color: #ffffff; border: none; border-radius: 5px; padding: 4px 8px; font-size: 0.72rem; font-weight: 800; cursor: pointer; white-space: nowrap;" title="حفظ نقطة الفرض التعويضي وتحديث التقرير ومسك النقط">
                                                💾 مسك
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            }
        }
    }

    /**
     * تصفية والبحث في جداول الفرض (بالاسم أو رقم مسار أو الرقم الترتيبي)
     */
    function filterExamReportStudents(query) {
        const q = (query || '').trim().toLowerCase();
        const matchesQuery = (el) => {
            if (!q) return true;
            const txt = (el.textContent || '').toLowerCase();
            const massar = (el.getAttribute('data-massar') || '').toLowerCase();
            const name = (el.getAttribute('data-name') || '').toLowerCase();
            return txt.includes(q) || massar.includes(q) || name.includes(q);
        };

        const trRoster = document.querySelectorAll('#examReportRosterTbody tr');
        trRoster.forEach(tr => {
            tr.style.display = matchesQuery(tr) ? '' : 'none';
        });

        const trRanked = document.querySelectorAll('#examReportRankedTbody tr');
        trRanked.forEach(tr => {
            tr.style.display = matchesQuery(tr) ? '' : 'none';
        });

        const absentCards = document.querySelectorAll('#examReportAbsentsContainer .exam-absent-student-card');
        absentCards.forEach(card => {
            card.style.display = matchesQuery(card) ? '' : 'none';
        });
    }

    /**
     * التبديل بين طرق عرض الجداول في الواجهة
     */
    function switchExamReportTableView(mode) {
        const rosterBox = document.getElementById('examReportRosterBox');
        const rankedBox = document.getElementById('examReportRankedBox');
        const absentsBox = document.getElementById('examReportAbsentsBoxWrapper');

        const btnRoster = document.getElementById('btnExamTabRoster');
        const btnRanked = document.getElementById('btnExamTabRanked');
        const btnAbsents = document.getElementById('btnExamTabAbsents');
        const btnSplit = document.getElementById('btnExamTabSplit');

        if (btnRoster) btnRoster.classList.toggle('active', mode === 'roster');
        if (btnRanked) btnRanked.classList.toggle('active', mode === 'ranked');
        if (btnAbsents) btnAbsents.classList.toggle('active', mode === 'absents');
        if (btnSplit) btnSplit.classList.toggle('active', mode === 'split');

        if (mode === 'split') {
            if (rosterBox) rosterBox.style.display = 'block';
            if (rankedBox) rankedBox.style.display = 'block';
            if (absentsBox) absentsBox.style.display = 'block';
        } else if (mode === 'roster') {
            if (rosterBox) rosterBox.style.display = 'block';
            if (rankedBox) rankedBox.style.display = 'none';
            if (absentsBox) absentsBox.style.display = 'none';
        } else if (mode === 'ranked') {
            if (rosterBox) rosterBox.style.display = 'none';
            if (rankedBox) rankedBox.style.display = 'block';
            if (absentsBox) absentsBox.style.display = 'none';
        } else if (mode === 'absents') {
            if (rosterBox) rosterBox.style.display = 'none';
            if (rankedBox) rankedBox.style.display = 'none';
            if (absentsBox) absentsBox.style.display = 'block';
        }
    }

    function updateExamReportStatusBadge(rep) {
        const badge = document.getElementById('examReportStatusBadge');
        if (!badge) return;
        const stored = getStoredExamReports();
        if (stored[rep.id]) {
            badge.textContent = 'محفوظ في المنظومة ✓';
            badge.style.background = '#dcfce7';
            badge.style.color = '#15803d';
            badge.style.borderColor = '#86efac';
        } else {
            badge.textContent = 'مسودة قيد التحرير';
            badge.style.background = '#fef3c7';
            badge.style.color = '#b45309';
            badge.style.borderColor = '#fde68a';
        }
    }

    function saveCurrentExamReport() {
        const className = getSelectedClassForReport();
        const semester = document.getElementById('examReportSemester')?.value || 's1';
        const examNum = getExamNumberFromKey(document.getElementById('examReportNumber')?.value || 1);

        if (!className) {
            if (typeof window.showNotification === 'function') {
                window.showNotification('يرجى اختيار القسم لحفظ التقرير.', 'warning');
            }
            return;
        }

        const getVal = id => document.getElementById(id)?.value || '';

        const reportKey = generateReportKey(className, semester, examNum);
        const reportData = {
            id: reportKey,
            className,
            semester,
            examNumber: examNum,
            passDate: getVal('examReportPassDate'),
            correctionDate: getVal('examReportCorrectionDate'),
            duration: getVal('examReportDuration'),
            coefficient: parseFloat(getVal('examReportCoef')) || 1,
            topics: getVal('examReportTopics'),
            gradingScale: getVal('examReportGradingScale'),
            difficulties: getVal('examReportDifficulties'),
            remediation: getVal('examReportRemediation'),
            stats: currentExamReport ? currentExamReport.stats : null,
            teacherName: getTeacherName(),
            savedAt: new Date().toISOString()
        };

        currentExamReport = reportData;
        persistExamReport(reportData);
        updateExamReportStatusBadge(reportData);

        if (typeof window.showNotification === 'function') {
            window.showNotification(`💾 تم حفظ تقرير الفرض المحروس رقم ${examNum} لقسم (${className}) بنجاح!`, 'success');
        }
    }

    /**
     * طباعة رسمية نظيفة مجهزة للورق A4 للإدارة التربوية والتفتيش
     * تشمل:
     * 1. معلومات الفرض ومحتواه
     * 2. الإحصائيات العامة
     * 3. جدول لائحة القسم (3 خانات: الرقم الترتيبي، اسم التلميذ، النقطة)
     * 4. جدول الترتيب الاستحقاقي التنازلي من أعلى نقطة إلى أدنى نقطة
     * 5. لائحة التلاميذ الغائبين عن الفرض المحروس
     * 6. تشخيص التعثرات وخطة الدعم
     */
    function printOfficialExamReport(directOnly = false) {
        if (typeof autoCalculateExamStats === 'function') {
            autoCalculateExamStats(false);
        }
        const resolvedClass = getSelectedClassForReport();
        const className = resolvedClass || 'قسم غير محدد';
        const semester = document.getElementById('examReportSemester')?.value || 's1';
        const examNum = String(getExamNumberFromKey(document.getElementById('examReportNumber')?.value || 1));
        const examKey = `f${examNum}`;
        const getVal = id => document.getElementById(id)?.value || '';

        const passDate = getVal('examReportPassDate') || (currentExamReport && currentExamReport.passDate) || formatLocalYMD(getAppLocalNow());
        const correctionDate = getVal('examReportCorrectionDate') || (currentExamReport && currentExamReport.correctionDate) || addDaysLocalYMD(7);
        const duration = getVal('examReportDuration') || (currentExamReport && currentExamReport.duration) || '2h';
        const coef = getVal('examReportCoef') || (currentExamReport && currentExamReport.coefficient) || '1';
        const topics = getVal('examReportTopics') || (currentExamReport && currentExamReport.topics) || 'غير محدد';
        let rawGradingScale = getVal('examReportGradingScale') || (currentExamReport && currentExamReport.gradingScale) || '';
        if (typeof rawGradingScale === 'object') {
            rawGradingScale = rawGradingScale.formattedScale || '';
        }
        if (String(rawGradingScale).includes('[object Object]') || !String(rawGradingScale).trim()) {
            rawGradingScale = 'التمرين 1 (تطبيق مباشر للمفاهيم - 30%): 6 ن | التمرين 2 (استحضار وتوظيف - 50%): 10 ن | التمرين 3 (توليف واستدلال - 20%): 4 ن';
        }
        const gradingScale = String(rawGradingScale).trim();
        const difficulties = getVal('examReportDifficulties') || (currentExamReport && currentExamReport.difficulties) || 'لم تسجل صعوبات خاصة';
        const remediation = getVal('examReportRemediation') || (currentExamReport && currentExamReport.remediation) || 'مواصلة الدعم والتتبع المستمر';

        // استخراج البيانات مباشرة للفرض المحدد لضمان عدم تأثر الصفحة الثانية بأي عملية مسح أو مقارنة فروض أخرى
        const freshExtracted = resolvedClass
            ? extractExamMarksFromDB(resolvedClass, semester, examKey, true)
            : cachedExamStudentsData;
        const allStudents = (freshExtracted && Array.isArray(freshExtracted.allStudents) && freshExtracted.allStudents.length > 0)
            ? freshExtracted.allStudents
            : (cachedExamStudentsData.allStudents || []);
        const rankedMarks = (freshExtracted && Array.isArray(freshExtracted.rankedMarks) && freshExtracted.rankedMarks.length > 0)
            ? freshExtracted.rankedMarks
            : (cachedExamStudentsData.rankedMarks || []);
        const absents = (freshExtracted && Array.isArray(freshExtracted.absents))
            ? freshExtracted.absents
            : (cachedExamStudentsData.absents || []);

        const freshStats = (freshExtracted && Array.isArray(freshExtracted.marks) && (freshExtracted.totalStudents > 0 || allStudents.length > 0))
            ? computeExamStats(freshExtracted.marks, freshExtracted.totalStudents || allStudents.length, absents.length)
            : null;

        const stats = freshStats || ((currentExamReport && currentExamReport.stats) ? currentExamReport.stats : {
            totalStudents: allStudents.length, presentCount: rankedMarks.length, absentCount: absents.length, minMark: 0, maxMark: 0, avgMark: 0,
            passCount: 0, passRate: 0, failCount: 0, failRate: 0,
            distribution: {
                veryLow: { count: 0, percent: 0 }, low: { count: 0, percent: 0 },
                medium: { count: 0, percent: 0 }, good: { count: 0, percent: 0 },
                excellent: { count: 0, percent: 0 }
            }
        });

        const teacher = getTeacherName();
        const meta = getSchoolMetadata();
        const semLabel = semester === 's1' ? 'الدورة الأولى' : 'الدورة الثانية';

        const studentCount = (allStudents && allStudents.length) || 0;

        // ضبط التحجيم والتنسيق الديناميكي لجدولي كشف النقط والترتيب الاستحقاقي لضمان حصر التقرير في صفحتين اثنتين وملء الصفحة 2 بأناقة واكتمال
        let tableFontSize = '8.1pt';
        let apprecFontSize = '7.3pt';
        let tablePadding = '3.2px 4px';
        let tableLineHeight = '1.25';
        if (studentCount > 42) {
            tableFontSize = '6.1pt';
            apprecFontSize = '5.8pt';
            tablePadding = '0.7px 2px';
            tableLineHeight = '1.08';
        } else if (studentCount > 36) {
            tableFontSize = '6.6pt';
            apprecFontSize = '6.2pt';
            tablePadding = '1.1px 2.5px';
            tableLineHeight = '1.12';
        } else if (studentCount > 30) {
            tableFontSize = '7.1pt';
            apprecFontSize = '6.5pt';
            tablePadding = '1.5px 3px';
            tableLineHeight = '1.15';
        } else if (studentCount > 22) {
            tableFontSize = '7.7pt';
            apprecFontSize = '7pt';
            tablePadding = '2.5px 4px';
            tableLineHeight = '1.2';
        }

        // توليد أسطر جدول لائحة القسم (3 أعمدة: الرقم الترتيبي، اسم التلميذ، النقطة)
        const rosterRowsHtml = (allStudents && allStudents.length > 0)
            ? allStudents.map(std => {
                const markTxt = std.isAbsent ? '<span style="color:#dc2626; font-weight:bold;">غائب</span>' : (std.mark !== null ? `<span style="font-weight:bold; color:${std.mark >= 10 ? '#15803d' : '#dc2626'};">${std.mark.toFixed(2)}</span>` : '--');
                return `
                    <tr>
                        <td style="text-align: center; font-weight: bold; width: 38px; padding: ${tablePadding}; line-height: ${tableLineHeight}; white-space: nowrap;">${std.order}</td>
                        <td style="text-align: right; padding: ${tablePadding}; padding-right: 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 165px; line-height: ${tableLineHeight};">${escapeHtml(std.name)}</td>
                        <td style="text-align: center; width: 60px; padding: ${tablePadding}; line-height: ${tableLineHeight}; white-space: nowrap;">${markTxt}</td>
                    </tr>
                `;
            }).join('')
            : '<tr><td colspan="3" style="text-align:center;">لا توجد بيانات</td></tr>';

        // توليد أسطر جدول الترتيب الاستحقاقي (4 أعمدة: الرتبة، اسم التلميذ، النقطة، التقدير)
        const rankedRowsHtml = (rankedMarks && rankedMarks.length > 0)
            ? rankedMarks.map(rm => `
                <tr>
                    <td style="text-align: center; font-weight: bold; width: 34px; padding: ${tablePadding}; line-height: ${tableLineHeight}; white-space: nowrap;">${rm.rank}</td>
                    <td style="text-align: right; padding: ${tablePadding}; padding-right: 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 145px; line-height: ${tableLineHeight};">${escapeHtml(rm.name)}</td>
                    <td style="text-align: center; font-weight: 900; width: 48px; padding: ${tablePadding}; color:#1e3a8a; line-height: ${tableLineHeight}; white-space: nowrap;">${rm.mark.toFixed(2)}</td>
                    <td style="text-align: center; font-size: ${apprecFontSize}; width: 98px; padding: ${tablePadding}; line-height: ${tableLineHeight}; white-space: nowrap;">${rm.appreciation}</td>
                </tr>
            `).join('')
            : '<tr><td colspan="4" style="text-align:center;">لا توجد نقط مسجلة</td></tr>';

        const failingStudents = (rankedMarks || []).filter(rm => rm.mark < 10);
        const excStudents = (rankedMarks || []).filter(rm => rm.mark >= 14);

        // بطاقة رصد عتبة النجاح (10/20) والتلاميذ المعنيين بالدعم البيداغوجي الاستدراكي
        const remediationFollowupHtml = (failingStudents && failingStudents.length > 0)
            ? `
                <div style="border: 1.2px solid #ea580c; border-radius: 5px; background: #fff7ed; padding: 3px 8px; font-size: 7.2pt; margin-top: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #fed7aa; padding-bottom: 2px; margin-bottom: 2px;">
                        <span style="font-weight: 800; color: #9a3412;">
                            🎯 رصد عتبة النجاح (10/20) والتلاميذ المعنيين بالدعم البيداغوجي الاستدراكي (${window.arCount ? window.arCount(failingStudents.length, 'student') : failingStudents.length + ' تلميذ'} دون المعدل):
                        </span>
                        <span style="color: #c2410c; font-weight: 700; font-size: 6.8pt;">
                            صيغة المعالجة: حصص الدعم والتقوية (1h30) والأنشطة العلاجية الممركزة
                        </span>
                    </div>
                    <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                        ${failingStudents.map(s => `
                            <span style="background: #ffffff; border: 1px solid #fdba74; padding: 1px 5px; border-radius: 4px; color: #9a3412; font-weight: 700; font-size: 7pt;">
                                #${s.order} ${escapeHtml(s.name)} (<strong style="color: #dc2626;">${s.mark.toFixed(2)}</strong>)
                            </span>
                        `).join('')}
                    </div>
                </div>
            `
            : `
                <div style="border: 1px solid #86efac; border-radius: 5px; background: #f0fdf4; padding: 3px 8px; font-size: 7.2pt; color: #166534; display: flex; justify-content: space-between; align-items: center; margin-top: 4px;">
                    <span style="font-weight: 800;">
                        🎉 تميز وتحكم شامل: جميع التلاميذ الحاضرين تجاوزوا عتبة 10/20 بنسبة نجاح 100%.
                    </span>
                    <span style="font-weight: 700;">
                        عدد الحاصلين على ميزة حسن فما فوق: <strong style="color: #15803d;">${window.arCount ? window.arCount(excStudents.length, 'student') : excStudents.length + ' تلميذ'}(ة)</strong>
                    </span>
                </div>
            `;

        // تحليل إحصائي تركيبي للأقسام المتوسطة والصغيرة لضمان امتلاء الصفحة الثانية بشكل متوازن
        const extraAnalyticsHtml = (studentCount < 32)
            ? `
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 4px; font-size: 7.2pt;">
                    <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 4px; padding: 3px 6px; text-align: center;">
                        <span style="color: #166534; font-weight: 700;">المتحكمون (>=10):</span>
                        <strong style="color: #15803d; font-size: 8pt; display: block;">${window.arCount ? window.arCount(stats.passCount, 'student') : stats.passCount + ' تلميذ'} (${stats.passRate}%)</strong>
                    </div>
                    <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 4px; padding: 3px 6px; text-align: center;">
                        <span style="color: #991b1b; font-weight: 700;">غير المتحكمين (<10):</span>
                        <strong style="color: #dc2626; font-size: 8pt; display: block;">${window.arCount ? window.arCount(stats.failCount, 'student') : stats.failCount + ' تلميذ'} (${stats.failRate}%)</strong>
                    </div>
                    <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 4px; padding: 3px 6px; text-align: center;">
                        <span style="color: #1e40af; font-weight: 700;">المدى النقطي (Étendue):</span>
                        <strong style="color: #1d4ed8; font-size: 8pt; display: block;">${(stats.maxMark - stats.minMark).toFixed(2)} نقطة</strong>
                    </div>
                    <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 4px; padding: 3px 6px; text-align: center;">
                        <span style="color: #334155; font-weight: 700;">المعدل الحسابي العام:</span>
                        <strong style="color: #0f172a; font-size: 8pt; display: block;">${stats.avgMark} / 20</strong>
                    </div>
                </div>
            `
            : '';

        // لائحة الغائبين بتصميم شريطي مدمج مع وضعية الفرض التعويضي (المذكرة 142-08)
        const absentsHtml = (absents && absents.length > 0)
            ? `
                <div style="border: 1.2px solid #dc2626; border-radius: 5px; padding: 3px 8px; background: #fef2f2; font-size: 7.5pt;">
                    <div style="font-weight: 800; color: #991b1b; margin-bottom: 2px;">
                        ⚠️ لائحة التلاميذ الغائبين عن الفرض (${window.arCount ? window.arCount(absents.length, 'student') : absents.length + ' تلميذ'} - تدبير الفرض التعويضي وفق المذكرة 142-08):
                    </div>
                    <div style="display: flex; flex-wrap: wrap; gap: 5px;">
                        ${absents.map(std => {
                            const info = std.makeupInfo || {};
                            const mDate = info.makeupDate ? ` — تعويضي يوم: ${info.makeupDate}` : ' — مبرمج للتعويض';
                            return `
                            <span style="background: #ffffff; border: 1px solid #fca5a5; padding: 1px 6px; border-radius: 4px; color: #b91c1c; font-weight: 700;">
                                #${std.order} ${escapeHtml(std.name)} (${escapeHtml(std.massar || 'مسار')}${escapeHtml(mDate)})
                            </span>
                            `;
                        }).join('')}
                    </div>
                </div>
            `
            : `
                <div style="border: 1px solid #86efac; border-radius: 5px; padding: 2.5px 8px; background: #f0fdf4; font-size: 7.5pt; color: #166534; text-align: center; font-weight: 800;">
                    ✅ لا يوجد تلاميذ غائبون عن هذا الفرض المحروس (نسبة الحضور بالقسم 100%).
                </div>
            `;

        // معايير المستويات المهارية الرسمية حسب المذكرة الوزارية 142-08 (الصفحة 9) وحسب الشعبة
        const upperClsForCriteria = String(className || '').toUpperCase();
        const curricKeyForCriteria = (typeof window.getCurriculumLevelForClass === 'function')
            ? window.getCurriculumLevelForClass(className || '')
            : '';
        const isLitOrArtCriteria = (
            curricKeyForCriteria === 'TCL' ||
            curricKeyForCriteria === '1BAC_LSH' ||
            curricKeyForCriteria === '2BAC_LSH' ||
            curricKeyForCriteria === '1BAC_ARTS' ||
            curricKeyForCriteria === '2BAC_ARTS' ||
            /\b(TCL|TCO|LSH|LET|SH|ARTS?|LITT)\b|آداب|أدبي|أصيل|إنسانية|فنون تطبيقية|الفنون التطبيقية/i.test(String(upperClsForCriteria || '').replace(/_/g, ' '))
        );
        const note142CriteriaText = isLitOrArtCriteria
            ? '60% المستوى المهاري 1 (تطبيق مباشر للمعارف الأساسية) · 40% المستوى المهاري 2 (استحضار وتوظيف مكتسبات في وضعيات مألوفة) — وفق المذكرة 142-08 ص 9 (الشعب الأدبية والأصيلة والفنون التطبيقية).'
            : '40% المستوى المهاري 1 (تطبيق مباشر للمعارف) · 45% المستوى المهاري 2 (استحضار وتوظيف في وضعيات مألوفة، متوازن مع م1) · 10% إلى 20% المستوى المهاري 3 (توليف ووضعيات غير مألوفة) — وفق المذكرة 142-08 ص 9.';

        const htmlContent = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>تقرير الفرض المحروس رقم ${escapeHtml(examNum)} - ${escapeHtml(className)} - ${escapeHtml(meta.school)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Aref+Ruqaa:wght@400;700&family=Cairo:wght@400;600;700;800;900&family=Harmattan:wght@400;700&family=Marhey:wght@400;600;700&family=Noto+Naskh+Arabic:wght@400;600;700&family=Reem+Kufi:wght@400;600;700&family=Scheherazade+New:wght@400;700&display=swap" rel="stylesheet">
    <style>
        @page {
            size: A4 portrait;
            margin: 6mm 8mm 6mm 8mm !important;
        }
        * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
        }
        html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            font-family: ${typeof window.getSelectedPrintFontFamily === 'function' ? window.getSelectedPrintFontFamily() : "'Cairo', 'Amiri', 'Traditional Arabic', Tahoma, sans-serif"};
            color: #0f172a;
            direction: rtl;
            width: 100%;
            line-height: 1.3;
            font-size: 8pt;
        }
        .teacher-handwritten-note {
            font-family: ${typeof window.getSelectedHandwritingFontFamily === 'function' ? window.getSelectedHandwritingFontFamily() : "'Aref Ruqaa', 'Marhey', serif"} !important;
            font-size: 8.2pt !important;
            line-height: 1.4 !important;
        }
        .signature-handwritten {
            font-family: ${typeof window.getSelectedHandwritingFontFamily === 'function' ? window.getSelectedHandwritingFontFamily() : "'Aref Ruqaa', serif"} !important;
            color: #1e3a8a;
        }
        .report-page {
            width: 100%;
            max-width: 210mm;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            background: #ffffff;
            margin: 0 auto;
        }
        @media screen {
            .report-page {
                min-height: 274mm;
                border: 1px solid #cbd5e1;
                box-shadow: 0 4px 16px rgba(0,0,0,0.08);
                padding: 5mm 7mm;
                margin-bottom: 18px;
                border-radius: 4px;
            }
        }
        .report-page-1 {
            page-break-after: always !important;
            break-after: page !important;
            page-break-before: auto !important;
            break-before: auto !important;
        }
        .report-page-2 {
            page-break-after: auto !important;
            break-after: auto !important;
            page-break-before: auto !important;
            break-before: auto !important;
            margin-top: 0 !important;
            margin-bottom: 0 !important;
        }
        .header-box {
            border: 1.5px solid #1e3a8a;
            border-radius: 6px;
            padding: 5px 8px;
            margin-bottom: 5px;
            background: #f8fafc;
        }
        .header-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1px solid #cbd5e1;
            padding-bottom: 3px;
            margin-bottom: 3px;
            font-size: 7.6pt;
        }
        .report-title {
            text-align: center;
            font-size: 11.5pt;
            font-weight: 900;
            color: #1e3a8a;
            margin: 1px 0;
        }
        .report-subtitle {
            text-align: center;
            font-size: 7.2pt;
            color: #475569;
            margin-bottom: 4px;
        }
        .meta-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 3px;
            background: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 5px;
            padding: 4px 6px;
            font-size: 7.5pt;
        }
        .meta-item {
            display: flex;
            flex-direction: column;
        }
        .meta-label {
            font-weight: 800;
            color: #1e3a8a;
            font-size: 7pt;
        }
        .section-box {
            border: 1.2px solid #cbd5e1;
            border-radius: 5px;
            margin-bottom: 5px;
            overflow: visible;
            page-break-inside: avoid;
        }
        .section-header {
            background: #1e3a8a;
            color: #ffffff;
            font-weight: 800;
            padding: 2.5px 7px;
            font-size: 8pt;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .section-body {
            padding: 4px 7px;
            background: #ffffff;
            font-size: 7.6pt;
        }
        .stats-table, .print-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 7.6pt;
            text-align: center;
        }
        .stats-table th, .stats-table td, .print-table th, .print-table td {
            border: 1px solid #94a3b8;
            padding: 2px 3.5px;
        }
        .stats-table th, .print-table th {
            background: #f1f5f9;
            color: #1e293b;
            font-weight: bold;
        }
        .signatures {
            display: flex;
            justify-content: space-between;
            margin-top: 3px;
            padding-top: 3px;
            border-top: 1.2px dashed #94a3b8;
            page-break-inside: avoid;
        }
        .sig-block {
            width: 32%;
            text-align: center;
            font-size: 7.5pt;
            min-height: 38px;
        }
        .page-footer-bar {
            border-top: 1px solid #cbd5e1;
            padding-top: 2.5px;
            margin-top: 2.5px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 6.8pt;
            color: #64748b;
        }
        /* Suppression totale des URL et liens dans les en-têtes et pieds de page */
        a[href]:after, a:after {
            content: none !important;
            display: none !important;
        }
        @media print {
            html, body {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                margin: 0 !important;
                padding: 0 !important;
                width: 100% !important;
                height: auto !important;
                background: #ffffff !important;
            }
            .no-print { display: none !important; }
            .report-page {
                display: block !important;
                border: none !important;
                box-shadow: none !important;
                padding: 0 !important;
                margin: 0 !important;
                min-height: 0 !important;
                height: auto !important;
                max-height: none !important;
                box-sizing: border-box !important;
                overflow: visible !important;
            }
            .print-table thead, .stats-table thead {
                display: table-header-group !important;
            }
            .print-table tr, .stats-table tr, .signatures {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
            }
            .report-page-1 {
                page-break-before: auto !important;
                break-before: auto !important;
                page-break-after: always !important;
                break-after: page !important;
            }
            .report-page-2 {
                page-break-before: auto !important;
                break-before: auto !important;
                page-break-after: auto !important;
                break-after: auto !important;
            }
        }
    </style>
</head>
<body>

    <!-- ============================================================== -->
    <!-- الصفحة 1: بطاقة التقرير البيداغوجي والإحصائي للفرض (وفق المذكرة 142-08) -->
    <!-- ============================================================== -->
    <div class="report-page report-page-1">
        <div>
            <!-- الشريط الرسمي ثلاثي الألوان -->
            <div style="height: 3px; background: linear-gradient(90deg, #1e3a8a 0%, #d4af37 50%, #15803d 100%); border-radius: 2px; margin-bottom: 5px;"></div>

            <!-- ترويسة التقرير الرسمية -->
            <div class="header-box">
                <div class="header-top">
                    <div style="text-align: right; width: 33%; line-height: 1.35;">
                        <strong style="color: #0f172a; font-size: 9pt;">المملكة المغربية</strong><br>
                        <span style="color: #1e3a8a; font-weight: 800;">وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</span><br>
                        <span>${escapeHtml(meta.academy)}</span><br>
                        <span>${escapeHtml(meta.direction)}</span><br>
                        <strong>المؤسسة:</strong> <span style="color: #1e3a8a;">${escapeHtml(meta.school)}</span>
                    </div>
                    <div style="text-align: center; width: 34%; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                        <div style="font-size: 8.5pt; font-weight: 900; color: #15803d;">مادة الرياضيات · السلك الثانوي التأهيلي</div>
                        <div style="font-size: 7.8pt; color: #475569; font-weight: 700; margin-top: 2px;">الموسم الدراسي: <strong>${escapeHtml(meta.year)}</strong></div>
                    </div>
                    <div style="text-align: left; width: 33%; line-height: 1.35;">
                        <div style="display: flex; align-items: center; justify-content: flex-start; gap: 6px; margin-bottom: 3px;">
                            <img src="${safeLogoUrl(window.db && window.db.teacherProfile && (window.db.teacherProfile.schoolLogo || window.db.teacherProfile.institutionLogo), '/institution-logo.svg')}" alt="" style="width: 38px; height: 38px; object-fit: contain; border-radius: 50%; border: 1px solid #d4af37; padding: 1.5px; background: #ffffff;" onerror="this.onerror=null; this.src='/institution-logo.svg';">
                            <img src="${safeLogoUrl(window.db && window.db.teacherProfile && (window.db.teacherProfile.teacherLogo || window.db.teacherProfile.photo), '/logo.svg')}" alt="" style="width: 38px; height: 38px; object-fit: contain; border-radius: 50%; border: 1px solid #1e3a8a; padding: 1.5px; background: #ffffff;" onerror="this.onerror=null; this.src='/logo.svg';">
                        </div>
                        مادة: <strong>الرياضيات</strong> · القسم: <strong style="color: #1e3a8a;">${escapeHtml(className)}</strong><br>
                        الأستاذ(ة): <strong>${escapeHtml(teacher)}</strong>
                    </div>
                </div>

                <div class="report-title">
                    بطاقة تقرير وتتبع الفرض المحروس رقم ${examNum} (${semLabel})
                </div>
                <div class="report-subtitle">
                    وثيقة بيداغوجية رسمية لمادة الرياضيات - مطابقة لمقتضيات المذكرة الوزارية رقم 142-08 والتوجيهات التربوية الرسمية
                </div>

                <div class="meta-grid">
                    <div class="meta-item"><span class="meta-label">القسم:</span> <span>${escapeHtml(className)}</span></div>
                    <div class="meta-item"><span class="meta-label">الأستاذ(ة):</span> <span>${escapeHtml(teacher)}</span></div>
                    <div class="meta-item"><span class="meta-label">تاريخ التمرير:</span> <span>${escapeHtml(passDate)}</span></div>
                    <div class="meta-item"><span class="meta-label">تاريخ التصحيح:</span> <span>${escapeHtml(correctionDate)}</span></div>
                    <div class="meta-item"><span class="meta-label">مدة الإنجاز:</span> <span>${escapeHtml(duration)}</span></div>
                    <div class="meta-item"><span class="meta-label">معامل الفرض:</span> <span>${escapeHtml(coef)}</span></div>
                    <div class="meta-item"><span class="meta-label">عدد المسجلين:</span> <span>${window.arCount ? window.arCount(stats.totalStudents, 'student') : stats.totalStudents + ' تلميذ'}</span></div>
                    <div class="meta-item"><span class="meta-label">نسبة الحاصلين على المعدل:</span> <span style="font-weight: 800; color: #15803d;">${stats.passRate}% (${stats.avgMark}/20)</span></div>
                </div>
            </div>

            <!-- 1. المحتوى وسلّم التنقيط -->
            <div class="section-box">
                <div class="section-header">
                    <span>1. محتوى الفرض والأهداف والكفايات المقومة (المذكرة الوزارية 142-08)</span>
                </div>
                <div class="section-body">
                    <div style="line-height: 1.4;">${escapeHtml(topics)}</div>
                    <div style="margin-top: 3px; padding: 3px 6px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 4px; font-size: 7.4pt; color: #334155;">
                        <strong>معايير بناء موضوع الفرض (المذكرة 142-08):</strong> ${note142CriteriaText}
                    </div>
                    ${gradingScale ? `<div style="margin-top: 3px; padding-top: 3px; border-top: 1px dashed #cbd5e1; font-size: 7.4pt; color: #475569;"><strong>سلّم التنقيط وتوزيع التمارين:</strong> ${escapeHtml(gradingScale)}</div>` : ''}
                </div>
            </div>

            <!-- 2. النتائج والإحصائيات العامة وتوزيع النقط الدائري -->
            <div class="section-box">
                <div class="section-header">
                    <span>2. النتائج والمؤشرات الإحصائية العامة وتوزيع النقط (المذكرة 142-08)</span>
                </div>
                <div class="section-body" style="padding: 4px 6px;">
                    <table class="stats-table">
                        <thead>
                            <tr>
                                <th>المسجلون</th>
                                <th>الحاضرون</th>
                                <th>الغائبون</th>
                                <th>أعلى نقطة</th>
                                <th>أدنى نقطة</th>
                                <th>معدل القسم</th>
                                <th>القيمة الوسطية</th>
                                <th>الانحراف (σ)</th>
                                <th>المتحكمون (≥10)</th>
                                <th>دون المعدل (&lt;10)</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td><strong>${stats.totalStudents}</strong></td>
                                <td><strong>${stats.presentCount}</strong></td>
                                <td style="color: #dc2626;"><strong>${stats.absentCount}</strong></td>
                                <td style="color: #15803d; font-weight: bold;">${stats.maxMark} / 20</td>
                                <td style="color: #dc2626; font-weight: bold;">${stats.minMark} / 20</td>
                                <td style="color: #1e3a8a; font-weight: 900; background: #f0f9ff;">${stats.avgMark} / 20</td>
                                <td style="color: #0369a1; font-weight: 800; background: #f8fafc;">${stats.medianMark !== undefined ? stats.medianMark : stats.avgMark} / 20</td>
                                <td style="color: #6d28d9; font-weight: 800; background: #faf5ff;" title="معامل الاختلاف: ${stats.cvPct || 0}%">${stats.stdDev !== undefined ? stats.stdDev : '0.00'}</td>
                                <td style="color: #15803d; font-weight: bold; background: #f0fdf4;">${stats.passCount} (${stats.passRate}%)</td>
                                <td style="color: #dc2626; font-weight: bold; background: #fef2f2;">${stats.failCount} (${stats.failRate}%)</td>
                            </tr>
                        </tbody>
                    </table>

                    <div style="display: grid; grid-template-columns: 1.12fr 0.88fr; gap: 6px; align-items: center; border-top: 1px dashed #cbd5e1; padding-top: 4px; margin-top: 4px;">
                        <!-- جدول مجالات التحكم للمذكرة 142 -->
                        <div>
                            <div style="font-weight: 800; color: #1e3a8a; font-size: 7.5pt; margin-bottom: 2px;">
                                📊 توزيع النقط حسب فئات التحكم (المذكرة 142-08):
                            </div>
                            <table class="stats-table" style="font-size: 7.2pt;">
                                <thead>
                                    <tr>
                                        <th style="background: #fee2e2; color: #991b1b; padding: 2px 3px;">[0 - 4.99]<br>تعثر حاد</th>
                                        <th style="background: #ffedd5; color: #9a3412; padding: 2px 3px;">[5 - 9.99]<br>دون المتوسط</th>
                                        <th style="background: #e0e7ff; color: #3730a3; padding: 2px 3px;">[10 - 13.99]<br>متوسط - حسن</th>
                                        <th style="background: #e0f2fe; color: #075985; padding: 2px 3px;">[14 - 17.99]<br>جيد</th>
                                        <th style="background: #dcfce7; color: #166534; padding: 2px 3px;">[18 - 20]<br>ممتاز</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td>${stats.distribution?.veryLow?.count || 0}<br><span style="font-size: 6.5pt; color: #64748b;">(${stats.distribution?.veryLow?.percent || 0}%)</span></td>
                                        <td>${stats.distribution?.low?.count || 0}<br><span style="font-size: 6.5pt; color: #64748b;">(${stats.distribution?.low?.percent || 0}%)</span></td>
                                        <td>${stats.distribution?.medium?.count || 0}<br><span style="font-size: 6.5pt; color: #64748b;">(${stats.distribution?.medium?.percent || 0}%)</span></td>
                                        <td>${stats.distribution?.good?.count || 0}<br><span style="font-size: 6.5pt; color: #64748b;">(${stats.distribution?.good?.percent || 0}%)</span></td>
                                        <td>${stats.distribution?.excellent?.count || 0}<br><span style="font-size: 6.5pt; color: #64748b;">(${stats.distribution?.excellent?.percent || 0}%)</span></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <!-- قرص النسب المئوية الدائري المصغر -->
                        <div style="display: flex; flex-direction: column; align-items: center; justify-content: center;">
                            <div style="font-weight: 800; color: #1e3a8a; font-size: 7.2pt; margin-bottom: 1px; text-align: center;">
                                🥧 التمثيل الدائري للنسب المئوية (المذكرة 142-08)
                            </div>
                            ${buildExamReportPieChartSVG(stats, 'tiers', true)}
                        </div>
                    </div>
                </div>
            </div>

            <!-- 3. تشخيص التعثرات وخطة المعالجة والدعم البيداغوجي المبرمجة -->
            <div class="section-box" style="margin-bottom: 4px;">
                <div class="section-header">
                    <span>3. تشخيص التعثرات وخطة المعالجة والدعم البيداغوجي المبرمجة</span>
                </div>
                <div class="section-body" style="padding: 4px 8px; font-size: 7.8pt;">
                    <div style="margin-bottom: 3px;">
                        <strong style="color: #991b1b;">⚠️ التعثرات والصعوبات المرصودة أثناء التصحيح:</strong>
                        <div class="teacher-handwritten-note" style="white-space: pre-wrap; font-size: 8.5pt; color: #334155; padding: 1px 4px; line-height: 1.45;">${escapeHtml(difficulties)}</div>
                    </div>
                    <div style="border-top: 1px dashed #cbd5e1; padding-top: 3px;">
                        <strong style="color: #166534;">🌱 خطة المعالجة وقرارات الدعم البيداغوجي المبرمجة:</strong>
                        <div class="teacher-handwritten-note" style="white-space: pre-wrap; font-size: 8.5pt; color: #166534; padding: 1px 4px; line-height: 1.45;">${escapeHtml(remediation)}</div>
                    </div>
                </div>
            </div>

            <!-- التوقيعات الرسمية المعتمدة -->
            <div class="signatures">
                <div class="sig-block">
                    <span style="font-weight: bold; color: #1e3a8a;">توقيع أستاذ المادة:</span><br>
                    <strong class="signature-handwritten" style="font-size: 9.2pt;">${escapeHtml(teacher)}</strong>
                </div>
                <div class="sig-block">
                    <span style="font-weight: bold; color: #475569;">تأشيرة وملاحظات المفتش التربوي:</span><br>
                    <span style="color: #94a3b8; font-size: 7.5pt;">..................................</span>
                </div>
                <div class="sig-block">
                    <span style="font-weight: bold; color: #475569;">تأشيرة السيد رئيس المؤسسة:</span><br>
                    <span style="color: #94a3b8; font-size: 7.5pt;">..................................</span>
                </div>
            </div>
        </div>

        <!-- تذييل الصفحة 1 -->
        <div class="page-footer-bar">
            <span>منظومة التدبير التربوي - مادة الرياضيات - ${escapeHtml(teacher)} · تقرير الفرض المحروس رقم ${examNum} (${escapeHtml(className)})</span>
            <span style="font-weight: 900; color: #1e3a8a;">الصفحة 1 من 2</span>
        </div>
    </div>

    <!-- ============================================================== -->
    <!-- الصفحة 2: كشف النقط الرسمي والترتيب الاستحقاقي ولائحة الغياب -->
    <!-- ============================================================== -->
    <div class="report-page report-page-2">
        <div style="display: block; width: 100%;">
            <div>
                <!-- الشريط الرسمي ثلاثي الألوان -->
                <div style="height: 3px; background: linear-gradient(90deg, #1e3a8a 0%, #d4af37 50%, #15803d 100%); border-radius: 2px; margin-bottom: 5px;"></div>

                <!-- ترويسة الصفحة الثانية المصغرة -->
                <div style="border: 1.5px solid #1e3a8a; border-radius: 6px; padding: 5px 8px; background: #f8fafc; margin-bottom: 6px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin-bottom: 3px; font-size: 7.5pt;">
                        <div style="font-weight: 700; color: #0f172a;">المملكة المغربية · وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل · ${escapeHtml(meta.school)}</div>
                        <div style="font-weight: 800; color: #15803d;">مادة الرياضيات · السلك الثانوي التأهيلي (${escapeHtml(meta.year)})</div>
                        <div style="font-weight: 700; color: #1e3a8a;">الأستاذ(ة): ${escapeHtml(teacher)}</div>
                    </div>
                    <div style="text-align: center; font-size: 10.5pt; font-weight: 900; color: #1e3a8a; margin: 1px 0;">
                        ملحق تقرير الفرض المحروس رقم ${examNum} (${semLabel}): كشف النقط الرسمي والترتيب الاستحقاقي
                    </div>
                    <div style="display: flex; justify-content: space-around; align-items: center; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 4px; padding: 2.5px 6px; font-size: 7.5pt; margin-top: 2px;">
                        <span>القسم: <strong style="color: #1e3a8a;">${escapeHtml(className)}</strong></span>
                        <span>تاريخ التمرير: <strong>${escapeHtml(passDate)}</strong></span>
                        <span>عدد التلاميذ: <strong>${stats.totalStudents}</strong></span>
                        <span>الحاضرون: <strong style="color: #15803d;">${stats.presentCount}</strong></span>
                        <span>الغائبون: <strong style="color: #dc2626;">${stats.absentCount}</strong></span>
                        <span>معدل القسم: <strong style="color: #1e3a8a;">${stats.avgMark} / 20</strong></span>
                        <span>نسبة الحاصلين على المعدل: <strong style="color: #15803d;">${stats.passRate}%</strong></span>
                    </div>
                </div>

                <!-- الجداول المزدوجة المتوازية جنباً إلى جنب -->
                <div style="display: grid; grid-template-columns: 0.90fr 1.10fr; gap: 6px; align-items: start;">
                    <!-- جدول كشف نقط القسم حسب الترتيب التسلسلي (3 خانات) -->
                    <div style="border: 1.2px solid #cbd5e1; border-radius: 5px; overflow: visible;">
                        <div style="background: #1e3a8a; color: #ffffff; font-weight: 800; font-size: 7.6pt; padding: 2.5px 6px; text-align: center;">
                            📋 كشف نقط القسم حسب الترتيب التسلسلي (3 خانات)
                        </div>
                        <table class="print-table" style="font-size: ${tableFontSize};">
                            <thead>
                                <tr style="background: #f1f5f9; color: #1e293b;">
                                    <th style="width: 38px; padding: ${tablePadding};">ر.ت</th>
                                    <th style="padding: ${tablePadding}; text-align: right; padding-right: 5px;">اسم التلميذ(ة)</th>
                                    <th style="width: 60px; padding: ${tablePadding};">النقطة / 20</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${rosterRowsHtml}
                            </tbody>
                        </table>
                    </div>

                    <!-- جدول الترتيب الاستحقاقي للقسم (4 خانات) -->
                    <div style="border: 1.2px solid #cbd5e1; border-radius: 5px; overflow: visible;">
                        <div style="background: #0284c7; color: #ffffff; font-weight: 800; font-size: 7.6pt; padding: 2.5px 6px; text-align: center;">
                            🏆 الترتيب الاستحقاقي (من أعلى نقطة إلى أدنى نقطة)
                        </div>
                        <table class="print-table" style="font-size: ${tableFontSize};">
                            <thead>
                                <tr style="background: #f0f9ff; color: #0369a1;">
                                    <th style="width: 34px; padding: ${tablePadding};">الرتبة</th>
                                    <th style="padding: ${tablePadding}; text-align: right; padding-right: 5px;">اسم التلميذ(ة)</th>
                                    <th style="width: 48px; padding: ${tablePadding};">النقطة</th>
                                    <th style="width: 98px; padding: ${tablePadding};">التقدير</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${rankedRowsHtml}
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- لائحة التلاميذ الغائبين عن الفرض -->
                <div style="margin-top: 3px;">
                    ${absentsHtml}
                </div>

                <!-- بطاقة رصد عتبة التحكم (10/20) والتلاميذ المعنيين بالدعم البيداغوجي -->
                ${remediationFollowupHtml}

                <!-- تحليل إحصائي تركيبي للأقسام المتوسطة والصغيرة لملء الفراغ بأناقة -->
                ${extraAnalyticsHtml}
            </div>

            <div>
                <!-- شريط التأشيرات والمصادقة الإدارية والتفتيشية الثلاثية الرسمية المعتمدة -->
                <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; margin-top: 4px; padding-top: 3px; border-top: 1.2px dashed #94a3b8; page-break-inside: avoid; break-inside: avoid;">
                    <!-- إشهاد أستاذ المادة -->
                    <div style="border: 1px solid #cbd5e1; border-radius: 5px; background: #f8fafc; padding: 3px 5px; text-align: center; font-size: 7pt;">
                        <div style="font-weight: 800; color: #1e3a8a; border-bottom: 1px solid #e2e8f0; padding-bottom: 1.5px; margin-bottom: 1.5px;">
                            توقيع وإشهاد أستاذ المادة
                        </div>
                        <div style="font-size: 6.4pt; color: #475569; margin-bottom: 1px;">
                            يشهد بصحة النقط ومطابقتها لأوراق التحرير
                        </div>
                        <div class="signature-handwritten" style="font-size: 8.5pt; font-weight: 800; color: #1e3a8a; min-height: 18px; display: flex; align-items: center; justify-content: center;">
                            ${escapeHtml(teacher)}
                        </div>
                        <div style="font-size: 6.3pt; color: #64748b;">
                            بتاريخ: ${escapeHtml(correctionDate !== '---' ? correctionDate : passDate)}
                        </div>
                    </div>

                    <!-- تأشيرة وملاحظات المفتش التربوي -->
                    <div style="border: 1px solid #cbd5e1; border-radius: 5px; background: #f8fafc; padding: 3px 5px; text-align: center; font-size: 7pt;">
                        <div style="font-weight: 800; color: #334155; border-bottom: 1px solid #e2e8f0; padding-bottom: 1.5px; margin-bottom: 1.5px;">
                            تأشيرة وملاحظات المفتش التربوي
                        </div>
                        <div style="font-size: 6.4pt; color: #475569; margin-bottom: 1px;">
                            ملاحظات حول سلم التنقيط وتوزيع النقط
                        </div>
                        <div style="min-height: 18px; color: #94a3b8; font-size: 6.8pt; display: flex; align-items: center; justify-content: center;">
                            ..................................................
                        </div>
                        <div style="font-size: 6.3pt; color: #64748b;">
                            التأشيرة والخاتم: .......................
                        </div>
                    </div>

                    <!-- مصادقة وخاتم رئيس المؤسسة -->
                    <div style="border: 1px solid #cbd5e1; border-radius: 5px; background: #f8fafc; padding: 3px 5px; text-align: center; font-size: 7pt;">
                        <div style="font-weight: 800; color: #15803d; border-bottom: 1px solid #e2e8f0; padding-bottom: 1.5px; margin-bottom: 1.5px;">
                            مصادقة وخاتم رئيس المؤسسة
                        </div>
                        <div style="font-size: 6.4pt; color: #475569; margin-bottom: 1px;">
                            اطلع عليه وأدرج بسجل المراقبة المستمرة
                        </div>
                        <div style="min-height: 18px; color: #94a3b8; font-size: 6.8pt; display: flex; align-items: center; justify-content: center;">
                            ..................................................
                        </div>
                        <div style="font-size: 6.3pt; color: #64748b;">
                            المؤسسة: ${escapeHtml(meta.school)}
                        </div>
                    </div>
                </div>

                <!-- تذييل الصفحة 2 -->
                <div class="page-footer-bar">
                    <span>منظومة التدبير التربوي - مادة الرياضيات - ${escapeHtml(teacher)} · كشف نقط الفرض المحروس رقم ${examNum} (${escapeHtml(className)})</span>
                    <span style="font-weight: 900; color: #1e3a8a;">الصفحة 2 من 2</span>
                </div>
            </div>
        </div>
    </div>

</body>
</html>
        `;

        if (!directOnly && typeof window.openCustomPrintPreviewModal === 'function') {
            window.openCustomPrintPreviewModal(htmlContent, {
                title: `تقرير_الفرض_المحروس_${examNum}_${className}`,
                orientation: 'portrait',
                margins: { preset: 'narrow', top: 6, right: 8, bottom: 6, left: 8 },
                subtitle: `تقرير إحصائي وتربوي مفصل من صفحتين (A4) — القسم: ${className} | الفرض المحروس رقم ${examNum}`
            });
            return;
        }

        // الطباعة عبر iframe خفي لتفادي حظر النوافذ المنبثقة وبدون روابط التطبيق
        let iframe = document.getElementById('examReportPrintIframe');
        if (!iframe) {
            iframe = document.createElement('iframe');
            iframe.id = 'examReportPrintIframe';
            iframe.style.position = 'fixed';
            iframe.style.right = '0';
            iframe.style.bottom = '0';
            iframe.style.width = '0';
            iframe.style.height = '0';
            iframe.style.border = '0';
            document.body.appendChild(iframe);
        }

        const doc = iframe.contentWindow.document;
        doc.open();
        doc.write(htmlContent);
        doc.close();

        setTimeout(() => {
            try {
                const iWin = iframe.contentWindow;
                iWin.onafterprint = () => {
                    try { doc.body.innerHTML = ''; } catch (e) {}
                };
                iWin.focus();
                iWin.print();
                setTimeout(() => {
                    try { if (doc && doc.body) doc.body.innerHTML = ''; } catch (e) {}
                }, 45000);
            } catch (e) {
                window.print();
            }
        }, 350);
    }

    function escapeHtml(str) {
        if (window.SafeHtml && typeof window.SafeHtml.escapeHtml === 'function') return window.SafeHtml.escapeHtml(str);
        return str === null || str === undefined ? '' : String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    /**
     * =========================================================================
     * النقطة 3: نظام الفرض المحروس التعويضي للمتغيبين بمبرر (وفق المذكرة 142-08)
     * =========================================================================
     */
    function getJustificationLabel(code) {
        switch (code) {
            case 'justified_medical': return 'مبرر مقبول (شهادة طبية مصادق عليها)';
            case 'justified_admin': return 'مبرر مقبول (ترخيص إداري / ظرف عائلي)';
            case 'pending': return 'في طور الإدلاء بالمبرر لدى الحراسة العامة';
            case 'unjustified': return 'غياب بدون مبرر مقبول (يستوجب 00/20 إن لم يبرر)';
            default: return 'مبرر مقبول (شهادة طبية)';
        }
    }

    function quickUpdateMakeupJustification(studentId, justificationCode) {
        const className = getSelectedClassForReport();
        const semester = document.getElementById('examReportSemester')?.value || 's1';
        const examKey = normalizeExamKey(document.getElementById('examReportNumber')?.value || 'f1');
        if (!className) return;

        const registry = getOrInitMakeupExamsRegistry();
        const mKey = getMakeupExamKey(className, semester, examKey, studentId);
        if (!registry[mKey]) {
            registry[mKey] = {
                className,
                semester,
                examKey,
                studentId,
                justification: justificationCode,
                makeupDate: '',
                timeSlot: '10:00 - 11:00',
                room: 'قاعة الرياضيات',
                status: 'scheduled',
                updatedAt: new Date().toISOString()
            };
        } else {
            registry[mKey].justification = justificationCode;
            registry[mKey].updatedAt = new Date().toISOString();
        }

        if (typeof window.saveData === 'function') window.saveData();
        autoCalculateExamStats(false);
        if (typeof window.showToast === 'function') {
            window.showToast('تم تحيين وضعية تبرير الغياب للتلميذ(ة) بنجاح', 'success');
        }
    }

    function applyMakeupExamMarkInline(studentId, customInputId, overrideClass, overrideSemester, overrideExamKey) {
        const className = overrideClass || getSelectedClassForReport() || document.getElementById('massarMakeupClassSelect')?.value || '';
        const semester = overrideSemester || document.getElementById('examReportSemester')?.value || document.getElementById('massarMakeupSemesterSelect')?.value || 's1';
        const examKey = normalizeExamKey(overrideExamKey || document.getElementById('examReportNumber')?.value || document.getElementById('massarMakeupExamSelect')?.value || 'f1');
        if (!className || !window.db) return;

        const inputEl = document.getElementById(customInputId || `inlineMakeupMark_${studentId}`);
        if (!inputEl) return;

        const rawVal = (inputEl.value || '').trim().replace(',', '.');
        const parsed = parseFloat(rawVal);
        if (isNaN(parsed) || parsed < 0 || parsed > 20) {
            if (typeof window.showToast === 'function') {
                window.showToast('يرجى إدخال نقطة صحيحة محصورة بين 0 و 20 للفرض التعويضي', 'warning');
            }
            inputEl.focus();
            return;
        }

        if (!window.db.grades) window.db.grades = {};
        if (!window.db.grades[className]) window.db.grades[className] = {};
        if (!window.db.grades[className][studentId]) {
            window.db.grades[className][studentId] = { s1: {}, s2: {} };
        }
        if (!window.db.grades[className][studentId][semester]) {
            window.db.grades[className][studentId][semester] = {};
        }

        // تحديث النقطة في سجل النقط الرسمي للقسم (مع مزامنة gradesS1 / gradesS2)
        window.db.grades[className][studentId][semester][examKey] = parsed;
        const semBucketKey = semester === 's2' ? 'gradesS2' : 'gradesS1';
        if (!window.db[semBucketKey]) window.db[semBucketKey] = {};
        if (!window.db[semBucketKey][className]) window.db[semBucketKey][className] = {};
        if (!window.db[semBucketKey][className][studentId]) window.db[semBucketKey][className][studentId] = {};
        window.db[semBucketKey][className][studentId][examKey] = parsed;
        if (semester === 's1' || window.activeSemester === semester) {
            window.db.grades[className][studentId][examKey] = parsed;
        }

        // توثيق اجتياز الفرض التعويضي في سجل الفروض التعويضية
        const registry = getOrInitMakeupExamsRegistry();
        const mKey = getMakeupExamKey(className, semester, examKey, studentId);
        const existing = registry[mKey] || {};
        registry[mKey] = {
            ...existing,
            className,
            semester,
            examKey,
            studentId,
            justification: existing.justification || existing.justificationType || 'justified_medical',
            justificationType: existing.justificationType || existing.justification || 'justified_medical',
            makeupDate: existing.makeupDate || formatLocalYMD(getAppLocalNow()),
            timeSlot: existing.timeSlot || '10:00 - 11:00',
            room: existing.room || 'قاعة الرياضيات',
            makeupMark: parsed,
            mark: parsed,
            status: 'completed',
            completedAt: new Date().toISOString()
        };

        if (typeof window.saveData === 'function') window.saveData();
        if (typeof window.saveDB === 'function') window.saveDB();
        if (typeof window.renderGradesTable === 'function') {
            try { window.renderGradesTable(); } catch (_) {}
        }
        if (typeof window.renderStudents === 'function') {
            try { window.renderStudents(); } catch (_) {}
        }

        try {
            autoCalculateExamStats(false);
            saveCurrentExamReport();
        } catch (_) {}

        if (typeof renderMassarMakeupSchedulerTable === 'function') {
            renderMassarMakeupSchedulerTable();
        }

        const modalEl = document.getElementById('makeupExamManagerModalOverlay');
        if (modalEl && modalEl.style.display !== 'none') {
            openMakeupExamManagerModal();
        }

        if (typeof window.showToast === 'function') {
            window.showToast(`✅ تم مسك نقطة الفرض التعويضي (${parsed.toFixed(2)}/20) وتحيين سجل النقط وإحصائيات القسم آلياً`, 'success');
        }
    }

    function markStudentAbsentForCurrentExam(studentId) {
        const className = getSelectedClassForReport();
        const semester = document.getElementById('examReportSemester')?.value || 's1';
        const examKey = normalizeExamKey(document.getElementById('examReportNumber')?.value || 'f1');
        if (!className || !studentId || !window.db) return;

        if (!window.db.grades) window.db.grades = {};
        if (!window.db.grades[className]) window.db.grades[className] = {};
        if (!window.db.grades[className][studentId]) {
            window.db.grades[className][studentId] = { s1: {}, s2: {} };
        }
        if (!window.db.grades[className][studentId][semester]) {
            window.db.grades[className][studentId][semester] = {};
        }

        window.db.grades[className][studentId][semester][examKey] = 'غ';
        const absSemBucketKey = semester === 's2' ? 'gradesS2' : 'gradesS1';
        if (!window.db[absSemBucketKey]) window.db[absSemBucketKey] = {};
        if (!window.db[absSemBucketKey][className]) window.db[absSemBucketKey][className] = {};
        if (!window.db[absSemBucketKey][className][studentId]) window.db[absSemBucketKey][className][studentId] = {};
        window.db[absSemBucketKey][className][studentId][examKey] = 'غ';
        if (semester === 's1' || window.activeSemester === semester) {
            window.db.grades[className][studentId][examKey] = 'غ';
        }

        const registry = getOrInitMakeupExamsRegistry();
        const mKey = getMakeupExamKey(className, semester, examKey, studentId);
        const defaultMakeupDate = addDaysLocalYMD(3);

        registry[mKey] = {
            className,
            semester,
            examKey,
            studentId,
            justification: 'justified_medical',
            makeupDate: defaultMakeupDate,
            timeSlot: '10:00 - 11:00',
            room: 'قاعة الرياضيات',
            status: 'scheduled',
            updatedAt: new Date().toISOString()
        };

        if (typeof window.saveData === 'function') window.saveData();
        autoCalculateExamStats(false);
        openMakeupExamManagerModal();

        if (typeof window.showToast === 'function') {
            window.showToast('تم تسجيل التلميذ(ة) ضمن لائحة المتغيبين المعنيين بالفرض التعويضي', 'success');
        }
    }

    function openMakeupExamManagerModal() {
        const className = getSelectedClassForReport();
        if (!className) {
            if (typeof window.showToast === 'function') {
                window.showToast('يرجى اختيار القسم أولاً لتدبير الفروض التعويضية', 'warning');
            }
            return;
        }

        const semester = document.getElementById('examReportSemester')?.value || 's1';
        const examKey = normalizeExamKey(document.getElementById('examReportNumber')?.value || 'f1');
        const examNum = examKey.replace('f', '');
        const semLabel = semester === 's2' ? 'الدورة الثانية' : 'الدورة الأولى';

        const extracted = extractExamMarksFromDB(className, semester, examKey);
        const absents = extracted.absents || [];
        const completedMakeups = extracted.completedMakeups || [];
        const allStudents = extracted.allStudents || [];

        const defaultDate = addDaysLocalYMD(3);
        const firstInfo = (absents[0] && absents[0].makeupInfo) || {};
        const unifiedDate = firstInfo.makeupDate || defaultDate;
        const unifiedTime = firstInfo.timeSlot || '10:00 - 11:00';
        const unifiedRoom = firstInfo.room || 'قاعة الرياضيات';
        const unifiedTopics = firstInfo.topics || (document.getElementById('examReportTopics')?.value || `نفس الدروس والكفايات المقررة في الفرض المحروس رقم ${examNum} (موضوع مكافئ وفق المذكرة 142-08)`);

        let modal = document.getElementById('makeupExamManagerModalOverlay');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'makeupExamManagerModalOverlay';
            modal.style.cssText = 'position:fixed; inset:0; background:rgba(15,23,42,0.72); z-index:99995; display:flex; align-items:center; justify-content:center; padding:16px; backdrop-filter:blur(3px); direction:rtl;';
            document.body.appendChild(modal);
        }

        const nonAbsentStudents = allStudents.filter(s => !s.isAbsent);

        modal.innerHTML = `
            <div style="background:#ffffff; width:100%; max-width:920px; max-height:92vh; border-radius:16px; border:2px solid #fda4af; box-shadow:0 24px 50px rgba(15,23,42,0.35); display:flex; flex-direction:column; overflow:hidden;">
                <!-- Header -->
                <div style="background:linear-gradient(135deg, #881337 0%, #be123c 55%, #1e3a8a 100%); color:#ffffff; padding:14px 20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <span style="font-size:1.5rem; background:rgba(255,255,255,0.18); width:42px; height:42px; border-radius:10px; display:inline-flex; align-items:center; justify-content:center;">🔄</span>
                        <div>
                            <h3 style="margin:0; font-size:1.05rem; font-weight:900; color:#ffffff;">
                                نظام برمجة وتدبير الفرض المحروس التعويضي (المذكرة الوزارية 142-08)
                            </h3>
                            <div style="font-size:0.78rem; color:#ffe4e6; font-weight:700;">
                                القسم: ${escapeHtml(className)} | الفرض المحروس رقم ${examNum} (${semLabel}) | الغائبون حالياً: ${absents.length} | المستدركون: ${completedMakeups.length}
                            </div>
                        </div>
                    </div>
                    <button type="button" onclick="document.getElementById('makeupExamManagerModalOverlay').style.display='none'" style="background:rgba(255,255,255,0.2); color:#ffffff; border:1px solid rgba(255,255,255,0.35); border-radius:8px; padding:5px 12px; font-weight:800; cursor:pointer;">
                        ✖ إغلاق
                    </button>
                </div>

                <!-- Body -->
                <div style="padding:16px 20px; overflow-y:auto; flex:1; display:flex; flex-direction:column; gap:14px;">
                    <!-- 1. إعدادات برمجة حصة الفرض التعويضي ومزامنة التقويم -->
                    <div style="background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:12px; padding:12px 14px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                            <div style="font-weight:900; color:#1e3a8a; font-size:0.88rem;">
                                📅 1. برمجة موعد الحصة التعويضية ومزامنتها مع جدول الحصص والتقويم التربوي
                            </div>
                            <span style="font-size:0.72rem; background:#dbeafe; color:#1e40af; padding:2px 8px; border-radius:6px; font-weight:800;">
                                تطبق المذكرة 142-08 على المتغيبين بعذر مقبول
                            </span>
                        </div>
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:10px; margin-bottom:10px;">
                            <div>
                                <label style="font-size:0.75rem; font-weight:800; color:#334155; display:block; margin-bottom:3px;">تاريخ إجراء الفرض التعويضي:</label>
                                <input type="date" id="makeupModalDate" value="${escapeHtml(unifiedDate)}" style="width:100%; padding:6px 8px; border:1.5px solid #94a3b8; border-radius:7px; font-weight:800; font-size:0.82rem;">
                            </div>
                            <div>
                                <label style="font-size:0.75rem; font-weight:800; color:#334155; display:block; margin-bottom:3px;">الحصة / التوقيت الزمني:</label>
                                <input type="text" id="makeupModalTime" value="${escapeHtml(unifiedTime)}" placeholder="مثال: 10:00 - 11:00" style="width:100%; padding:6px 8px; border:1.5px solid #94a3b8; border-radius:7px; font-weight:700; font-size:0.82rem;">
                            </div>
                            <div>
                                <label style="font-size:0.75rem; font-weight:800; color:#334155; display:block; margin-bottom:3px;">القاعة / الفضاء:</label>
                                <input type="text" id="makeupModalRoom" value="${escapeHtml(unifiedRoom)}" placeholder="مثال: قاعة الرياضيات 4" style="width:100%; padding:6px 8px; border:1.5px solid #94a3b8; border-radius:7px; font-weight:700; font-size:0.82rem;">
                            </div>
                        </div>
                        <div style="margin-bottom:10px;">
                            <label style="font-size:0.75rem; font-weight:800; color:#334155; display:block; margin-bottom:3px;">مضامين ومواضيع الفرض التعويضي (موضوع مكافئ للفرض الأصلي):</label>
                            <input type="text" id="makeupModalTopics" value="${escapeHtml(unifiedTopics)}" style="width:100%; padding:6px 10px; border:1px solid #cbd5e1; border-radius:7px; font-size:0.8rem;">
                        </div>
                        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                <select id="makeupQuickAddAbsentStudent" style="padding:6px 10px; border:1px solid #cbd5e1; border-radius:7px; font-size:0.78rem; font-weight:700; min-width:210px;">
                                    <option value="">-- إضافة تلميذ(ة) إلى لائحة الغائبين (غ) --</option>
                                    ${nonAbsentStudents.map(s => `<option value="${escapeHtml(s.id)}">#${s.order} ${escapeHtml(s.name)} (${s.mark !== null ? s.mark + '/20' : 'بدون نقطة'})</option>`).join('')}
                                </select>
                                <button type="button" onclick="const sel=document.getElementById('makeupQuickAddAbsentStudent'); if(sel && sel.value) window.markStudentAbsentForCurrentExam(sel.value);" style="background:#f1f5f9; color:#be123c; border:1px solid #fda4af; border-radius:7px; padding:6px 10px; font-size:0.76rem; font-weight:800; cursor:pointer;">
                                    ➕ تسجيل كغائب (غ)
                                </button>
                            </div>
                            <button type="button" onclick="window.saveAllMakeupExamSchedules(true)" style="background:linear-gradient(135deg, #0284c7, #1e3a8a); color:#ffffff; border:none; border-radius:8px; padding:7px 14px; font-size:0.8rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 2px 6px rgba(2,132,199,0.25);">
                                <span>🗓️</span>
                                <span>حفظ البرمجة ومزامنتها مع التقويم وجدول الحصص</span>
                            </button>
                        </div>
                    </div>

                    <!-- 2. جدول التلاميذ الغائبين ومسك النقط التعويضية -->
                    <div style="border:1.5px solid #fecdd3; border-radius:12px; overflow:hidden;">
                        <div style="background:#fff1f2; padding:9px 14px; border-bottom:1px solid #fecdd3; display:flex; justify-content:space-between; align-items:center;">
                            <strong style="color:#9f1239; font-size:0.86rem;">📋 2. لائحة التلاميذ المعنيين بالفرض التعويضي ومسك النقط (${window.arCount ? window.arCount(absents.length, 'student') : absents.length + ' تلميذ'})</strong>
                            <span style="font-size:0.73rem; color:#be123c; font-weight:700;">إدخال النقطة هنا يحدّث سجل النقط والتقرير آلياً</span>
                        </div>
                        ${absents.length === 0 ? `
                            <div style="padding:20px; text-align:center; color:#15803d; font-weight:800; font-size:0.86rem; background:#f0fdf4;">
                                ✅ لا يوجد تلاميذ غائبون حالياً في هذا الفرض. يمكنك اختيار تلميذ من القائمة أعلاه لتسجيل غيابه وبرمجة فرض تعويضي له.
                            </div>
                        ` : `
                            <div style="overflow-x:auto;">
                                <table style="width:100%; border-collapse:collapse; font-size:0.8rem; text-align:right;">
                                    <thead>
                                        <tr style="background:#f8fafc; color:#1e293b; border-bottom:1px solid #e2e8f0;">
                                            <th style="padding:8px 10px; width:50px; text-align:center;">ر.ت</th>
                                            <th style="padding:8px 10px;">اسم التلميذ(ة) ورقم مسار</th>
                                            <th style="padding:8px 10px; width:220px;">وضعية التبرير الإداري</th>
                                            <th style="padding:8px 10px; width:130px; text-align:center;">تاريخ التعويض</th>
                                            <th style="padding:8px 10px; width:190px; text-align:center;">مسك نقطة الفرض التعويضي</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${absents.map(std => {
                                            const info = std.makeupInfo || {};
                                            const justStatus = info.justification || 'justified_medical';
                                            const stdDate = info.makeupDate || unifiedDate;
                                            return `
                                            <tr style="border-bottom:1px solid #f1f5f9;">
                                                <td style="padding:8px 10px; text-align:center; font-weight:800; color:#475569;">${std.order}</td>
                                                <td style="padding:8px 10px;">
                                                    <div style="font-weight:800; color:#0f172a;">${escapeHtml(std.name)}</div>
                                                    <div style="font-size:0.71rem; color:#64748b;">مسار: ${escapeHtml(std.massar || '---')}</div>
                                                </td>
                                                <td style="padding:8px 10px;">
                                                    <select onchange="window.quickUpdateMakeupJustification('${escapeJsAttr(std.id)}', this.value)" style="width:100%; padding:5px 7px; border:1px solid #cbd5e1; border-radius:6px; font-size:0.75rem; font-weight:700;">
                                                        <option value="justified_medical" ${justStatus === 'justified_medical' ? 'selected' : ''}>✅ مبرر (شهادة طبية)</option>
                                                        <option value="justified_admin" ${justStatus === 'justified_admin' ? 'selected' : ''}>✅ مبرر (ترخيص إداري/عائلي)</option>
                                                        <option value="pending" ${justStatus === 'pending' ? 'selected' : ''}>⏳ في طور التبرير</option>
                                                        <option value="unjustified" ${justStatus === 'unjustified' ? 'selected' : ''}>❌ بدون مبرر مقبول</option>
                                                    </select>
                                                </td>
                                                <td style="padding:8px 10px; text-align:center; font-weight:800; color:#1e40af;">
                                                    ${escapeHtml(stdDate)}
                                                </td>
                                                <td style="padding:8px 10px; text-align:center;">
                                                    <div style="display:inline-flex; align-items:center; gap:5px;">
                                                        <input type="number" id="modalMakeupMark_${escapeHtml(std.id)}" min="0" max="20" step="0.25" placeholder="0 - 20" style="width:76px; padding:5px; border:1.5px solid #059669; border-radius:6px; text-align:center; font-weight:800; background:#f0fdf4;">
                                                        <button type="button" onclick="window.applyMakeupExamMarkInline('${escapeJsAttr(std.id)}', 'modalMakeupMark_${escapeJsAttr(std.id)}')" style="background:#059669; color:#fff; border:none; border-radius:6px; padding:5px 10px; font-size:0.75rem; font-weight:800; cursor:pointer;">
                                                            💾 مسك النقطة
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                            `;
                                        }).join('')}
                                    </tbody>
                                </table>
                            </div>
                        `}
                    </div>

                    ${completedMakeups.length > 0 ? `
                        <div style="background:#f0fdf4; border:1.5px solid #86efac; border-radius:10px; padding:10px 14px;">
                            <div style="font-weight:800; color:#166534; font-size:0.82rem; margin-bottom:6px;">
                                ✅ سجل التلاميذ الذين اجتازوا الفرض التعويضي وتم مسك نقطهم (${completedMakeups.length}):
                            </div>
                            <div style="display:flex; flex-wrap:wrap; gap:6px;">
                                ${completedMakeups.map(c => `
                                    <span style="background:#ffffff; border:1px solid #86efac; padding:4px 10px; border-radius:7px; font-size:0.76rem; font-weight:800; color:#15803d;">
                                        #${c.order} ${escapeHtml(c.name)} — النقطة التعويضية: <strong>${c.mark !== null ? c.mark.toFixed(2) : '--'}/20</strong>
                                    </span>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>

                <!-- Footer -->
                <div style="background:#f8fafc; border-top:1px solid #e2e8f0; padding:12px 20px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <div style="font-size:0.75rem; color:#475569; font-weight:700;">
                        💡 المرجع القانوني: المذكرة الوزارية رقم 142-08 الخاصة بالتقويم التربوي بالسلك الثانوي لمادة الرياضيات.
                    </div>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button type="button" onclick="window.saveAllMakeupExamSchedules(false); window.printOfficialMakeupExamConvocation();" style="background:linear-gradient(135deg, #1e3a8a, #2563eb); color:#ffffff; border:none; border-radius:8px; padding:8px 16px; font-size:0.82rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:6px; box-shadow:0 3px 8px rgba(30,58,138,0.28);">
                            <span>🖨️</span>
                            <span>معاينة وطباعة محضر واستدعاء الفرض التعويضي (A4)</span>
                        </button>
                    </div>
                </div>
            </div>
        `;

        modal.style.display = 'flex';
    }

    function saveAllMakeupExamSchedules(syncWithCalendar = true) {
        const className = getSelectedClassForReport();
        if (!className) return;

        const semester = document.getElementById('examReportSemester')?.value || 's1';
        const examKey = normalizeExamKey(document.getElementById('examReportNumber')?.value || 'f1');
        const examNum = examKey.replace('f', '');

        const makeupDate = document.getElementById('makeupModalDate')?.value || addDaysLocalYMD(3);
        const timeSlot = document.getElementById('makeupModalTime')?.value || '10:00 - 11:00';
        const room = document.getElementById('makeupModalRoom')?.value || 'قاعة الرياضيات';
        const topics = document.getElementById('makeupModalTopics')?.value || '';

        const extracted = extractExamMarksFromDB(className, semester, examKey);
        const absents = extracted.absents || [];
        const registry = getOrInitMakeupExamsRegistry();

        absents.forEach(std => {
            const mKey = getMakeupExamKey(className, semester, examKey, std.id);
            const existing = registry[mKey] || {};
            registry[mKey] = {
                ...existing,
                className,
                semester,
                examKey,
                studentId: std.id,
                studentName: std.name,
                massar: std.massar,
                justification: existing.justification || 'justified_medical',
                makeupDate,
                timeSlot,
                room,
                topics,
                status: 'scheduled',
                updatedAt: new Date().toISOString()
            };
        });

        // مزامنة الحصة التعويضية مع التقويم التربوي وجدول الحصص
        if (syncWithCalendar && window.db) {
            if (!Array.isArray(window.db.agenda)) window.db.agenda = [];
            const eventId = `makeup_${className}_${semester}_${examKey}`;
            const eventTitle = `فرض محروس تعويضي رقم ${examNum} (${className}) — ${window.arCount ? window.arCount(absents.length, 'student') : absents.length + ' تلميذ'}`;
            const eventObj = {
                id: eventId,
                title: eventTitle,
                date: makeupDate,
                time: timeSlot,
                type: 'exam_makeup',
                category: 'فرض تعويضي (المذكرة 142-08)',
                className: className,
                room: room,
                notes: `إجراء الفرض المحروس التعويضي رقم ${examNum} لفائدة التلاميذ المتغيبين بمبرر (${absents.map(s => s.name).join('، ')}). الموضوع: ${topics}`
            };

            const existingIdx = window.db.agenda.findIndex(e => e && e.id === eventId);
            if (existingIdx >= 0) {
                window.db.agenda[existingIdx] = eventObj;
            } else {
                window.db.agenda.push(eventObj);
            }

            if (Array.isArray(window.db.events)) {
                const evIdx = window.db.events.findIndex(e => e && e.id === eventId);
                if (evIdx >= 0) window.db.events[evIdx] = eventObj;
                else window.db.events.push(eventObj);
            }
        }

        if (typeof window.saveData === 'function') window.saveData();
        autoCalculateExamStats(false);

        if (syncWithCalendar && typeof window.showToast === 'function') {
            window.showToast(`✅ تم حفظ برمجة الفرض التعويضي ليوم ${makeupDate} ومزامنتها مع التقويم التربوي`, 'success');
        }
    }

    /**
     * طباعة محضر واستدعاء اجتياز الفرض المحروس التعويضي (ورقة A4 رسمية)
     */
    function printOfficialMakeupExamConvocation(overrideClass, overrideSemester, overrideExamKey) {
        const className = overrideClass || getSelectedClassForReport() || document.getElementById('massarMakeupClassSelect')?.value || '';
        if (!className) return;

        const semester = overrideSemester || document.getElementById('examReportSemester')?.value || document.getElementById('massarMakeupSemesterSelect')?.value || 's1';
        const examKey = normalizeExamKey(overrideExamKey || document.getElementById('examReportNumber')?.value || document.getElementById('massarMakeupExamSelect')?.value || 'f1');
        const examNum = examKey.replace('f', '');
        const semLabel = semester === 's2' ? 'الدورة الثانية' : 'الدورة الأولى';

        const meta = getOfficialSchoolHeaderMeta();
        const teacher = (document.getElementById('examReportTeacherName')?.value || meta.teacher || '').trim();
        const originalPassDate = document.getElementById('examReportPassDate')?.value || '---';

        const extracted = extractExamMarksFromDB(className, semester, examKey);
        const absents = extracted.absents || [];
        const completedMakeups = extracted.completedMakeups || [];
        let targetList = [...absents, ...completedMakeups];

        // دمج التلاميذ المسجلين في سجل الفروض التعويضية لهذا الفرض حتى لو لم تكن نقطتهم 'غ' بعد
        const registry = getOrInitMakeupExamsRegistry();
        Object.values(registry).forEach(regEntry => {
            if (regEntry && regEntry.className === className && regEntry.semester === semester && regEntry.examKey === examKey) {
                const alreadyIn = targetList.some(t => String(t.id) === String(regEntry.studentId));
                if (!alreadyIn) {
                    targetList.push({
                        id: regEntry.studentId,
                        order: regEntry.order || targetList.length + 1,
                        name: regEntry.studentName || '---',
                        massar: regEntry.massar || '---',
                        mark: regEntry.makeupMark !== undefined ? regEntry.makeupMark : (regEntry.mark !== undefined ? regEntry.mark : null),
                        isAbsent: regEntry.status !== 'completed',
                        makeupInfo: regEntry
                    });
                }
            }
        });

        const firstInfo = (targetList[0] && targetList[0].makeupInfo) || {};
        const makeupDate = document.getElementById('makeupModalDate')?.value || document.getElementById('massarMakeupDateInput')?.value || firstInfo.makeupDate || addDaysLocalYMD(3);
        const timeSlot = document.getElementById('makeupModalTime')?.value || document.getElementById('massarMakeupStartTimeSelect')?.value || firstInfo.timeSlot || '10:00 - 11:00';
        const room = document.getElementById('makeupModalRoom')?.value || document.getElementById('massarMakeupRoomInput')?.value || firstInfo.room || 'قاعة الرياضيات';
        const topics = document.getElementById('makeupModalTopics')?.value || document.getElementById('massarMakeupTopicsInput')?.value || firstInfo.topics || document.getElementById('examReportTopics')?.value || `موضوع مكافئ للفرض المحروس رقم ${examNum} يغطي نفس الكفايات والمضامين المقررة`;

        const fontFamily = typeof window.getSelectedPrintFontFamily === 'function'
            ? window.getSelectedPrintFontFamily()
            : "'Cairo', 'Amiri', sans-serif";
        const hwFontFamily = typeof window.getSelectedHandwritingFontFamily === 'function'
            ? window.getSelectedHandwritingFontFamily()
            : "'Aref Ruqaa', 'Marhey', serif";

        const rowsHtml = targetList.length > 0
            ? targetList.map((std, i) => {
                const info = std.makeupInfo || {};
                const justLabel = getJustificationLabel(info.justification || 'justified_medical');
                const mDate = info.makeupDate || makeupDate;
                const markDisplay = (std.mark !== null && std.mark !== undefined && !std.isAbsent)
                    ? `<strong>${std.mark.toFixed(2)} / 20</strong>`
                    : '....................';
                const statusLabel = (!std.isAbsent && std.mark !== null) ? 'تم الاجتياز ومسك النقطة' : 'مدعو(ة) للاجتياز';
                return `
                    <tr>
                        <td style="text-align:center; font-weight:800;">${i + 1}</td>
                        <td style="text-align:center; font-weight:700;">#${std.order}</td>
                        <td style="text-align:right; padding-right:8px; font-weight:800;">${escapeHtml(std.name)}</td>
                        <td style="text-align:center;">${escapeHtml(std.massar || '---')}</td>
                        <td style="text-align:right; padding-right:6px; font-size:8pt;">${escapeHtml(justLabel)}</td>
                        <td style="text-align:center; font-weight:800; color:#1e3a8a;">${escapeHtml(mDate)}</td>
                        <td style="text-align:center;"></td>
                        <td style="text-align:center;">${markDisplay}</td>
                        <td style="text-align:center; font-size:7.8pt;">${escapeHtml(statusLabel)}</td>
                    </tr>
                `;
            }).join('')
            : Array.from({ length: 5 }).map((_, i) => `
                <tr>
                    <td style="text-align:center; padding:8px;">${i + 1}</td>
                    <td></td><td></td><td></td><td></td>
                    <td style="text-align:center;">${escapeHtml(makeupDate)}</td>
                    <td></td><td></td><td></td>
                </tr>
            `).join('');

        const slipsTargets = targetList.filter(t => t.isAbsent);
        const slipsSource = slipsTargets.length > 0
            ? slipsTargets
            : (absents.length > 0 ? absents : [{ name: '........................................', order: '..', massar: '............' }]);

        const convocationsSlipsHtml = slipsSource.map(std => `
            <div style="border: 1.5px dashed #1e3a8a; border-radius: 8px; padding: 8px 12px; background: #f8fafc; margin-top: 6px; page-break-inside: avoid; break-inside: avoid;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; margin-bottom: 5px; font-size: 8pt;">
                    <strong>✂️ وصل استدعاء لاجتياز الفرض المحروس التعويضي رقم ${escapeHtml(examNum)} (${escapeHtml(className)}) — مادة الرياضيات</strong>
                    <span style="color: #1e3a8a; font-weight: 800;">المؤسسة: ${escapeHtml(meta.school)}</span>
                </div>
                <div style="font-size: 8.5pt; line-height: 1.55;">
                    يتعين على التلميذ(ة): <strong style="color: #1e3a8a;">${escapeHtml(std.name)}</strong> (الرقم الترتيبي: <strong>${escapeHtml(std.order)}</strong> | رمز مسار: <strong>${escapeHtml(std.massar || '---')}</strong>) الحضور لاجتياز <strong>الفرض المحروس التعويضي رقم ${escapeHtml(examNum)}</strong> في مادة الرياضيات، وذلك يوم: <strong style="color: #991b1b;">${escapeHtml((std.makeupInfo && std.makeupInfo.makeupDate) || makeupDate)}</strong> على الساعة: <strong>${escapeHtml((std.makeupInfo && std.makeupInfo.timeSlot) || timeSlot)}</strong> بـ: <strong>${escapeHtml((std.makeupInfo && std.makeupInfo.room) || room)}</strong>، تعويضاً عن الفرض المجرى بتاريخ ${escapeHtml(originalPassDate)} (عملاً بمقتضيات المذكرة الوزارية 142-08).
                </div>
                <div style="display: flex; justify-content: space-between; margin-top: 6px; font-size: 8pt; color: #334155;">
                    <div>توقيع أستاذ(ة) المادة: <span class="hw-text">${escapeHtml(teacher)}</span></div>
                    <div>تأشيرة الحراسة العامة للخارجية: ........................</div>
                    <div>توقيع التلميذ(ة) بالعلم والاستلام: ........................</div>
                </div>
            </div>
        `).join('');

        const htmlContent = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <title>محضر واستدعاء الفرض المحروس التعويضي رقم ${escapeHtml(examNum)} - ${escapeHtml(className)}</title>
    <link href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Aref+Ruqaa:wght@400;700&family=Cairo:wght@400;600;700;800;900&family=Harmattan:wght@400;700&family=Marhey:wght@400;600;700&family=Noto+Naskh+Arabic:wght@400;600;700&family=Reem+Kufi:wght@400;600;700&family=Scheherazade+New:wght@400;700&display=swap" rel="stylesheet">
    <style>
        @page { size: A4 portrait; margin: 6mm 8mm !important; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        html, body {
            margin: 0 !important; padding: 0 !important;
            width: 210mm; min-height: 297mm;
            font-family: ${fontFamily};
            color: #0f172a; direction: rtl; background: #ffffff;
        }
        .page-container {
            width: 100%; max-width: 210mm; min-height: 282mm;
            padding: 4mm 6mm;
            display: flex; flex-direction: column; justify-content: space-between;
        }
        .hw-text {
            font-family: ${hwFontFamily} !important;
            color: #1e3a8a;
            font-size: 9.5pt;
        }
        table.official-table {
            width: 100%; border-collapse: collapse; font-size: 8.4pt; margin-top: 6px;
        }
        table.official-table th, table.official-table td {
            border: 1px solid #64748b; padding: 5px 5px;
        }
        table.official-table th {
            background: #1e3a8a; color: #ffffff; font-weight: 800; text-align: center;
        }
    </style>
</head>
<body>
    <div class="page-container">
        <div>
            <div style="height: 4px; background: linear-gradient(90deg, #1e3a8a 0%, #d4af37 50%, #15803d 100%); border-radius: 2px; margin-bottom: 6px;"></div>
            <div style="border: 1.8px solid #1e3a8a; border-radius: 8px; padding: 8px 12px; background: #f8fafc;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; padding-bottom: 5px; margin-bottom: 6px; font-size: 8.5pt;">
                    <div style="line-height: 1.4;">
                        <strong>المملكة المغربية</strong><br>
                        <span style="color: #1e3a8a; font-weight: 800;">وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</span><br>
                        <span>${escapeHtml(meta.academy)} — ${escapeHtml(meta.direction)}</span><br>
                        <strong>المؤسسة: ${escapeHtml(meta.school)}</strong>
                    </div>
                    <div style="text-align: center;">
                        <div style="font-size: 13pt; font-weight: 900; color: #991b1b;">محضر واستدعاء اجتياز الفرض المحروس التعويضي رقم ${examNum}</div>
                        <div style="font-size: 8.5pt; font-weight: 800; color: #1e3a8a; margin-top: 2px;">تطبيقاً لمقتضيات المذكرة الوزارية رقم 142-08 الخاصة بالتقويم التربوي</div>
                        <div style="font-size: 8pt; color: #475569; margin-top: 2px;">الموسم الدراسي: ${escapeHtml(meta.year)} | ${semLabel}</div>
                    </div>
                    <div style="text-align: left; line-height: 1.4;">
                        <strong>المادة:</strong> الرياضيات<br>
                        <strong>القسم:</strong> <span style="color: #1e3a8a; font-weight: 900;">${escapeHtml(className)}</span><br>
                        <strong>الأستاذ(ة):</strong> ${escapeHtml(teacher)}
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; font-size: 8.2pt;">
                    <div><strong style="color:#1e3a8a;">تاريخ الفرض الأصلي:</strong> ${escapeHtml(originalPassDate)}</div>
                    <div><strong style="color:#991b1b;">تاريخ الفرض التعويضي:</strong> <strong>${escapeHtml(makeupDate)}</strong></div>
                    <div><strong style="color:#1e3a8a;">الحصة والتوقيت:</strong> ${escapeHtml(timeSlot)}</div>
                    <div><strong style="color:#1e3a8a;">القاعة:</strong> ${escapeHtml(room)}</div>
                </div>
            </div>

            <div style="margin-top: 8px; border: 1.2px solid #cbd5e1; border-radius: 6px; padding: 6px 10px; background: #ffffff; font-size: 8.4pt;">
                <strong style="color: #1e3a8a;">📌 موضوع الفرض المحروس التعويضي والضوابط البيداغوجية (المذكرة 142-08):</strong>
                <div class="hw-text" style="margin-top: 3px; line-height: 1.5;">${escapeHtml(topics)}</div>
            </div>

            <div style="margin-top: 8px;">
                <div style="font-weight: 900; color: #1e3a8a; font-size: 9pt; margin-bottom: 3px;">
                    📋 جدول التلاميذ المدعوين لاجتياز الفرض المحروس التعويضي ومحضر الحضور والنقط:
                </div>
                <table class="official-table">
                    <thead>
                        <tr>
                            <th style="width: 32px;">ر.م</th>
                            <th style="width: 42px;">الترتيب</th>
                            <th>الاسم الكامل للتلميذ(ة)</th>
                            <th style="width: 85px;">رمز مسار</th>
                            <th style="width: 155px;">طبيعة التبرير الإداري</th>
                            <th style="width: 82px;">تاريخ الإجراء</th>
                            <th style="width: 75px;">توقيع الحضور</th>
                            <th style="width: 72px;">النقطة / 20</th>
                            <th style="width: 95px;">الوضعية</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rowsHtml}
                    </tbody>
                </table>
            </div>

            <div style="margin-top: 8px;">
                ${convocationsSlipsHtml}
            </div>
        </div>

        <div>
            <div style="display: flex; justify-content: space-between; border-top: 1.5px dashed #94a3b8; padding-top: 6px; margin-top: 6px; font-size: 8.5pt;">
                <div style="width: 32%; text-align: center;">
                    <strong>توقيع أستاذ(ة) مادة الرياضيات:</strong><br>
                    <span class="hw-text">${escapeHtml(teacher)}</span>
                </div>
                <div style="width: 32%; text-align: center;">
                    <strong>تأشيرة الحراسة العامة للخارجية:</strong><br>
                    <span style="color:#94a3b8;">....................................</span>
                </div>
                <div style="width: 32%; text-align: center;">
                    <strong>خاتم وتأشيرة السيد مدير المؤسسة:</strong><br>
                    <span style="color:#94a3b8;">....................................</span>
                </div>
            </div>
            <div style="border-top: 1px solid #cbd5e1; padding-top: 3px; margin-top: 4px; display: flex; justify-content: space-between; font-size: 7.2pt; color: #64748b;">
                <span>المملكة المغربية · وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل · محضر الفرض المحروس التعويضي رقم ${examNum} (${escapeHtml(className)}) — المذكرة 142-08</span>
                <span>صفحة رسمية A4 (1/1)</span>
            </div>
        </div>
    </div>
</body>
</html>
        `;

        if (typeof window.openCustomPrintPreviewModal === 'function') {
            window.openCustomPrintPreviewModal(htmlContent, {
                title: `محضر_الفرض_التعويضي_${examNum}_${className}`,
                orientation: 'portrait',
                subtitle: `محضر واستدعاء اجتياز الفرض المحروس التعويضي رقم ${examNum} (المذكرة 142-08) — القسم: ${className}`
            });
        }
    }

    /**
     * ====================================================================
     * وحدة الفروض التعويضية المتكاملة (المذكرة الوزارية 142-08)
     * مع الربط التلقائي بجدول الحصص الأسبوعي والتقويم السنوي لتجنب التعارض الزمني
     * ====================================================================
     */

    const TIMETABLE_STANDARD_SLOTS = [
        { code: 'm1', start: '08:00', end: '10:00', label: '08:00 - 10:00 (الحصة الصباحية 1)', period: 'morning' },
        { code: 'm2', start: '10:00', end: '12:00', label: '10:00 - 12:00 (الحصة الصباحية 2)', period: 'morning' },
        { code: 'm3', start: '12:00', end: '13:00', label: '12:00 - 13:00 (الحصة الصباحية 3)', period: 'morning' },
        { code: 'e1', start: '13:00', end: '15:00', label: '13:00 - 15:00 (الحصة المسائية 1)', period: 'evening' },
        { code: 'e2', start: '15:00', end: '17:00', label: '15:00 - 17:00 (الحصة المسائية 2)', period: 'evening' },
        { code: 'e3', start: '17:00', end: '18:00', label: '17:00 - 18:00 (الحصة المسائية 3)', period: 'evening' }
    ];

    function parseHourMinuteToMinutes(timeStr) {
        if (!timeStr) return 600;
        const m = String(timeStr).match(/(\d{1,2}):(\d{2})/);
        if (!m) return 600;
        return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    }

    function extractTimetableDayRecord(dayIdx) {
        if (!window.db || !window.db.timetable) return null;
        const dayNamesWithHamza = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
        const dayNamesNoHamza = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
        const dayNamesEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const dayNamesEnLower = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const d1 = dayNamesWithHamza[dayIdx];
        const d2 = dayNamesNoHamza[dayIdx];
        const d3 = dayNamesEn[dayIdx];
        const d4 = dayNamesEnLower[dayIdx];
        return window.db.timetable[d1] || window.db.timetable[d2] || window.db.timetable[d3] || window.db.timetable[d4] || window.db.timetable[dayIdx] || null;
    }

    function getTimetableSlotsForDayIndex(dayIdx) {
        const tt = extractTimetableDayRecord(dayIdx);
        const sessions = [];
        if (!tt) return sessions;

        TIMETABLE_STANDARD_SLOTS.forEach(slotDef => {
            let cls = (tt[slotDef.code + '_class'] || '').trim();
            if (!cls && typeof tt[slotDef.code] === 'string' && tt[slotDef.code].trim()) {
                // يدعم الصيغة النصية المباشرة في جدول الحصص (مثلاً '2BAC-SM-1 - رياضيات' أو '2BAC-SM-1')
                cls = tt[slotDef.code].split(/\s+[-–—]\s+/)[0].trim();
            } else if (!cls && tt[slotDef.code] && typeof tt[slotDef.code] === 'object') {
                cls = String(tt[slotDef.code].className || tt[slotDef.code].class || '').trim();
            }
            const customTime = (tt[slotDef.code + '_time'] || (tt[slotDef.code] && tt[slotDef.code].time) || '').trim();
            const room = (tt[slotDef.code + '_room'] || (tt[slotDef.code] && tt[slotDef.code].room) || tt.room || '').trim();
            if (cls) {
                let startStr = slotDef.start;
                let endStr = slotDef.end;
                if (customTime && customTime.includes('-')) {
                    const parts = customTime.split('-').map(s => s.trim());
                    if (parts[0]) startStr = parts[0];
                    if (parts[1]) endStr = parts[1];
                }
                sessions.push({
                    slotCode: slotDef.code,
                    className: cls,
                    startTime: startStr,
                    endTime: endStr,
                    startMin: parseHourMinuteToMinutes(startStr),
                    endMin: parseHourMinuteToMinutes(endStr),
                    room: room || 'قاعة الرياضيات'
                });
            }
        });

        // دعم بنية جدول الحصص المبسط (morningClass / eveningClass) إن لم تكن الحصص التفصيلية معبأة
        if (sessions.length === 0) {
            if (tt.morningClass && String(tt.morningClass).trim()) {
                sessions.push({
                    slotCode: 'm1',
                    className: String(tt.morningClass).trim(),
                    startTime: '08:00',
                    endTime: '10:00',
                    startMin: parseHourMinuteToMinutes('08:00'),
                    endMin: parseHourMinuteToMinutes('10:00'),
                    room: tt.morningRoom || 'قاعة الرياضيات'
                });
            }
            if (tt.eveningClass && String(tt.eveningClass).trim()) {
                sessions.push({
                    slotCode: 'e1',
                    className: String(tt.eveningClass).trim(),
                    startTime: '13:00',
                    endTime: '15:00',
                    startMin: parseHourMinuteToMinutes('13:00'),
                    endMin: parseHourMinuteToMinutes('15:00'),
                    room: tt.eveningRoom || 'قاعة الرياضيات'
                });
            }
        }

        return sessions;
    }

    /**
     * فحص التوافق والتعارض الزمني ليوم وتوقيت محدد مع جدول الحصص، العطل، الرخص، والفروض المبرمجة
     */
    function evaluateMakeupSlotConflict(dateStr, startTimeStr, durationMins = 60, targetClassName = '') {
        if (!dateStr) {
            return { status: 'warning', hasConflict: true, reason: 'يرجى تحديد تاريخ إجراء الفرض التعويضي.' };
        }
        const [y, m, d] = dateStr.split('-').map(Number);
        const dateObj = new Date(y, (m || 1) - 1, d || 1);
        const dayIdx = dateObj.getDay();
        const dayNames = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
        const dayLabel = dayNames[dayIdx] || '';

        if (dayIdx === 0) {
            return {
                status: 'conflict',
                hasConflict: true,
                dayLabel,
                reason: `يوم الأحد (${dateStr}) يوم عطلة أسبوعية رسمية — لا يمكن برمجة فرض محروس تعويضي فيه.`
            };
        }

        // فحص العطل الرسمية
        if (typeof window.getOfficialHolidayForDate === 'function') {
            const hol = window.getOfficialHolidayForDate(dateStr);
            if (hol) {
                return {
                    status: 'conflict',
                    hasConflict: true,
                    dayLabel,
                    reason: `التاريخ يصادف عطلة مدرسية رسمية (${hol.title}) — يرجى اختيار يوم دراسة فعلي.`
                };
            }
        }

        // فحص رخص الأستاذ
        if (typeof window.getTeacherLeaveForDate === 'function') {
            const lv = window.getTeacherLeaveForDate(dateStr);
            if (lv) {
                return {
                    status: 'conflict',
                    hasConflict: true,
                    dayLabel,
                    reason: `التاريخ يصادف رخصة إدارية/طبية مسجلة للأستاذ (${lv.typeLabel || lv.title || 'رخصة'}).`
                };
            }
        }

        const startMin = parseHourMinuteToMinutes(startTimeStr || '10:00');
        const endMin = startMin + (parseInt(durationMins, 10) || 60);

        // فحص جدول الحصص الأسبوعي للأستاذ
        const daySessions = getTimetableSlotsForDayIndex(dayIdx);
        for (let i = 0; i < daySessions.length; i++) {
            const sess = daySessions[i];
            const overlaps = (startMin < sess.endMin && endMin > sess.startMin);
            if (overlaps) {
                if (targetClassName && sess.className === targetClassName) {
                    return {
                        status: 'class_session_match',
                        hasConflict: false,
                        dayLabel,
                        matchedSession: sess,
                        reason: `✅ توافق مثالي (${dayLabel} ${dateStr} — ${startTimeStr}): يصادف حصة رسمية للقسم المعني (${sess.className}) في جدول الحصص (${sess.startTime} - ${sess.endTime}) بالقاعة (${sess.room}).`
                    };
                } else {
                    return {
                        status: 'conflict',
                        hasConflict: true,
                        dayLabel,
                        conflictingSession: sess,
                        reason: `⚠️ تعارض زمني مع جدول الحصص (${dayLabel} ${dateStr} — ${startTimeStr}): لديك حصة تدريس مبرمجة مع قسم آخر (${sess.className}) من ${sess.startTime} إلى ${sess.endTime}.`
                    };
                }
            }
        }

        // فحص التعارض مع فروض تعويضية أو أحداث أخرى مبرمجة لقسم آخر في نفس التاريخ والتوقيت
        const registry = getOrInitMakeupExamsRegistry();
        const otherMakeupConflict = Object.values(registry).find(e =>
            e && e.makeupDate === dateStr &&
            e.className && targetClassName && e.className !== targetClassName &&
            Math.abs(parseHourMinuteToMinutes(e.timeSlot || '10:00') - startMin) < 60
        );
        if (otherMakeupConflict) {
            return {
                status: 'conflict',
                hasConflict: true,
                dayLabel,
                reason: `⚠️ تعارض مع فرض تعويضي آخر مبرمج للقسم (${otherMakeupConflict.className}) في نفس التاريخ والتوقيت (${otherMakeupConflict.timeSlot}).`
            };
        }

        return {
            status: 'free_slot',
            hasConflict: false,
            dayLabel,
            reason: `✅ حصة شاغرة متوافقة (${dayLabel} ${dateStr} الساعة ${startTimeStr}): لا يوجد أي تعارض مع جدول حصصك الأسبوعي أو العطل الرسمية.`
        };
    }

    /**
     * توليد قائمة الحصص المقترحة الخالية من التعارض خلال الأيام الدراسية القادمة
     * (تعطي الأولوية لحصص نفس القسم في جدول الحصص + الحصص الشاغرة للأستاذ)
     */
    function generateSuggestedConflictFreeSlots(targetClassName = '', maxSuggestions = 6) {
        const suggestions = [];
        const candidateStartTimes = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
        const now = getAppLocalNow();

        for (let offset = 1; offset <= 12 && suggestions.length < maxSuggestions; offset++) {
            const d = new Date(now.getTime() + offset * 86400000);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            const dateStr = `${y}-${m}-${day}`;
            const dayIdx = d.getDay();
            if (dayIdx === 0) continue;

            // أولاً: فحص ما إذا كان للقسم المعني حصة رسمية في جدول الحصص في هذا اليوم
            const daySessions = getTimetableSlotsForDayIndex(dayIdx);
            const ownSession = daySessions.find(s => targetClassName && s.className === targetClassName);
            if (ownSession) {
                const evalRes = evaluateMakeupSlotConflict(dateStr, ownSession.startTime, 60, targetClassName);
                if (!evalRes.hasConflict) {
                    suggestions.push({
                        dateStr,
                        timeStr: ownSession.startTime,
                        room: ownSession.room || 'قاعة الرياضيات',
                        dayLabel: evalRes.dayLabel,
                        type: 'class_session',
                        badgeText: `حصة ${targetClassName} (${ownSession.startTime})`
                    });
                    if (suggestions.length >= maxSuggestions) break;
                }
            }

            // ثانياً: اقتراح حصة شاغرة للأستاذ في نفس اليوم بدون تعارض مع الأقسام الأخرى
            for (let tIdx = 0; tIdx < candidateStartTimes.length; tIdx++) {
                const tStr = candidateStartTimes[tIdx];
                if (ownSession && ownSession.startTime === tStr) continue;
                const evalRes = evaluateMakeupSlotConflict(dateStr, tStr, 60, targetClassName);
                if (!evalRes.hasConflict) {
                    suggestions.push({
                        dateStr,
                        timeStr: tStr,
                        room: 'قاعة الرياضيات',
                        dayLabel: evalRes.dayLabel,
                        type: 'free_slot',
                        badgeText: `فترة شاغرة (${tStr})`
                    });
                    break; // اقتراح فترة شاغرة واحدة لكل يوم لتنويع الأيام
                }
            }
        }

        return suggestions;
    }

    function selectSuggestedMakeupSlot(dateStr, timeStr, roomStr) {
        const dateInput = document.getElementById('massarMakeupDateInput');
        if (dateInput && dateStr) dateInput.value = dateStr;

        const timeSelect = document.getElementById('massarMakeupStartTimeSelect');
        if (timeSelect && timeStr) {
            const exists = Array.from(timeSelect.options).some(opt => opt.value === timeStr);
            if (!exists) {
                const opt = document.createElement('option');
                opt.value = timeStr;
                opt.textContent = `${timeStr} (حصة جدول الحصص)`;
                timeSelect.appendChild(opt);
            }
            timeSelect.value = timeStr;
        }

        const roomInput = document.getElementById('massarMakeupRoomInput');
        if (roomInput && roomStr) roomInput.value = roomStr;

        checkMassarMakeupScheduleConflicts();

        if (typeof window.showToast === 'function') {
            window.showToast(`✅ تم اعتماد الموعد (${dateStr} الساعة ${timeStr}) بدون أي تعارض مع جدول الحصص`, 'success');
        }
    }

    function initMassarMakeupScheduler() {
        const clsSel = document.getElementById('massarMakeupClassSelect');
        if (clsSel && window.db && window.db.classes) {
            const classes = Object.keys(window.db.classes);
            if (classes.length > 0) {
                const preferred = clsSel.dataset.preferredClass || '';
                const activeCls = document.getElementById('classSelect')?.value || window.activeClass || '';
                const currentVal = clsSel.value;
                clsSel.innerHTML = classes.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
                if (preferred && classes.includes(preferred)) {
                    clsSel.value = preferred;
                    delete clsSel.dataset.preferredClass;
                } else if (activeCls && classes.includes(activeCls)) {
                    clsSel.value = activeCls;
                } else if (currentVal && classes.includes(currentVal)) {
                    clsSel.value = currentVal;
                }
            }
        }

        const dateInput = document.getElementById('massarMakeupDateInput');
        if (dateInput && !dateInput.value) {
            const targetClass = clsSel ? clsSel.value : '';
            const suggested = generateSuggestedConflictFreeSlots(targetClass, 1);
            if (suggested.length > 0) {
                dateInput.value = suggested[0].dateStr;
                const timeSel = document.getElementById('massarMakeupStartTimeSelect');
                if (timeSel && suggested[0].timeStr) timeSel.value = suggested[0].timeStr;
            } else {
                dateInput.value = addDaysLocalYMD(3);
            }
        }

        onMassarMakeupFilterChange();
    }

    function onMassarMakeupFilterChange() {
        const className = document.getElementById('massarMakeupClassSelect')?.value || '';
        const examKey = document.getElementById('massarMakeupExamSelect')?.value || 'f1';

        // تحديث شارة المعامل وعدد الفروض وفق المذكرة الوزارية 142-08
        const badge = document.getElementById('massarMakeupClassNormBadge');
        if (badge && className) {
            let coef = 4, exams = 3;
            if (window.GradesCalculator && typeof window.GradesCalculator.getStreamOfficialConfig === 'function') {
                const cfg = window.GradesCalculator.getStreamOfficialConfig(className);
                coef = cfg.coefficient || coef;
                exams = cfg.examsPerSemester || exams;
            } else {
                const up = className.toUpperCase();
                if (up.includes('SM') || className.includes('رياضية')) { coef = 9; exams = 4; }
                else if (up.includes('STE') || up.includes('STM') || className.includes('تكنولوجية')) { coef = 7; exams = 3; }
                else if (up.includes('PC') || up.includes('SVT') || up.includes('EXP') || className.includes('تجريبية')) { coef = 7; exams = 3; }
                else if (up.includes('ECO') || up.includes('SGC') || className.includes('اقتصاد') || className.includes('تدبير')) { coef = 4; exams = 3; }
                else if (up.includes('ART') || className.includes('فنون تطبيقية')) { coef = 4; exams = 2; }
                else if (up.includes('LSH') || className.includes('آداب') || className.includes('إنسانية')) { coef = 1; exams = 2; }
                else if (up.includes('TCL') || up.includes('TCO')) { coef = 2; exams = 2; }
                else if (up.includes('TCS') || up.includes('TCT') || className.includes('مشترك علمي')) { coef = 4; exams = 3; }
            }
            badge.textContent = `معامل ${coef} • ${window.arCount ? window.arCount(exams, 'exam') : exams + ' فروض'}`;
        }

        // تحديث موضوع الفرض التلقائي
        const topicsInput = document.getElementById('massarMakeupTopicsInput');
        if (topicsInput && (!topicsInput.value || topicsInput.value.includes('المقررة في الفرض'))) {
            const examNum = examKey.replace('f', '');
            topicsInput.value = `نفس الدروس والكفايات المقررة في الفرض المحروس رقم ${examNum} (موضوع مكافئ وفق المذكرة 142-08)`;
        }

        populateMassarMakeupAddStudentSelect(className);
        checkMassarMakeupScheduleConflicts();
        renderMassarMakeupSchedulerTable();
    }

    function getStudentAttendanceRecordsForMakeup(className, studentId) {
        const rawRecords = window.db && window.db.records;
        if (!rawRecords) return [];
        if (Array.isArray(rawRecords)) {
            return rawRecords.filter(r => r && r.className === className && String(r.studentId) === String(studentId));
        }
        if (typeof rawRecords === 'object' && rawRecords[className]) {
            const classRecs = rawRecords[className];
            if (Array.isArray(classRecs)) {
                return classRecs.filter(r => r && String(r.studentId) === String(studentId));
            }
            if (Array.isArray(classRecs[studentId])) {
                return classRecs[studentId];
            }
        }
        return [];
    }

    function populateMassarMakeupAddStudentSelect(className) {
        const sel = document.getElementById('massarMakeupAddStudentSelect');
        if (!sel) return;
        if (!className || !window.db || !window.db.classes || !window.db.classes[className]) {
            sel.innerHTML = '<option value="">-- اختر القسم أولاً --</option>';
            return;
        }

        const semester = document.getElementById('massarMakeupSemesterSelect')?.value || 's1';
        const examKey = document.getElementById('massarMakeupExamSelect')?.value || 'f1';
        const classGrades = (window.db.grades && window.db.grades[className]) || {};

        const students = Array.isArray(window.db.classes[className]) ? window.db.classes[className] : (window.db.classes[className].students || []);
        sel.innerHTML = students.map((std, idx) => {
            const semObj = (typeof window.getStudentGradesBySemester === 'function')
                ? (window.getStudentGradesBySemester(className, std.id, semester) || {})
                : ((classGrades[std.id] && classGrades[std.id][semester]) || classGrades[std.id] || {});
            const rawMark = semObj[examKey];
            const recs = getStudentAttendanceRecordsForMakeup(className, std.id);
            const justCount = recs.filter(r => r && r.status === 'مبرر').length;
            let statusTag = '';
            if (rawMark === 'غ' || rawMark === 'ABS') {
                statusTag = ' — [مسجل غائب "غ" في الفرض]';
            } else if (justCount > 0 && (rawMark === undefined || rawMark === null || rawMark === '')) {
                statusTag = ` — [لديه ${justCount} غياب مبرر بالسجل]`;
            } else if (rawMark !== undefined && rawMark !== null && rawMark !== '') {
                statusTag = ` — [النقطة الحالية: ${rawMark}/20]`;
            } else {
                statusTag = ' — [بدون نقطة]';
            }
            return `<option value="${escapeHtml(std.id)}">#${std.orderNum || (idx + 1)} ${escapeHtml(std.name)} (${escapeHtml(std.massar || '---')})${escapeHtml(statusTag)}</option>`;
        }).join('');
    }

    /**
     * رصد واستيراد تلقائي للتلاميذ المتغيبين بمبرر في الفرض المختار
     * يدمج بين:
     * 1) التلاميذ المرصود لهم رمز 'غ' في سجل النقط (db.grades)
     * 2) التلاميذ الذين ليست لهم نقطة في الفرض ولديهم غياب مبرر ('مبرر') في سجل الغياب (db.records)
     */
    function autoDetectJustifiedAbsentsForMassarMakeup(notify = true) {
        const className = document.getElementById('massarMakeupClassSelect')?.value || '';
        const semester = document.getElementById('massarMakeupSemesterSelect')?.value || 's1';
        const examKey = document.getElementById('massarMakeupExamSelect')?.value || 'f1';

        if (!className) {
            if (typeof window.showToast === 'function') window.showToast('يرجى اختيار القسم أولاً.', 'warning');
            return;
        }

        // التأكد من اختيار موعد خالٍ من التعارض قبل البرمجة التلقائية
        let defaultDate = document.getElementById('massarMakeupDateInput')?.value || '';
        let defaultTime = document.getElementById('massarMakeupStartTimeSelect')?.value || '10:00';
        const conflictCheck = evaluateMakeupSlotConflict(defaultDate, defaultTime, 60, className);
        if (conflictCheck.hasConflict) {
            const suggestions = generateSuggestedConflictFreeSlots(className, 1);
            if (suggestions.length > 0) {
                defaultDate = suggestions[0].dateStr;
                defaultTime = suggestions[0].timeStr;
                const dIn = document.getElementById('massarMakeupDateInput');
                if (dIn) dIn.value = defaultDate;
                const tIn = document.getElementById('massarMakeupStartTimeSelect');
                if (tIn) tIn.value = defaultTime;
            }
        }

        const defaultRoom = document.getElementById('massarMakeupRoomInput')?.value || 'قاعة الرياضيات';
        const defaultTopics = document.getElementById('massarMakeupTopicsInput')?.value || '';

        const extracted = extractExamMarksFromDB(className, semester, examKey);
        const absents = [...(extracted.absents || [])];
        const allStudents = extracted.allStudents || [];

        // رصد التلاميذ الذين ليس لديهم نقطة في الفرض ولديهم غياب مبرر في سجل المواظبة
        allStudents.forEach(std => {
            const alreadyInAbsents = absents.some(a => String(a.id) === String(std.id));
            if (!alreadyInAbsents && (std.mark === null || std.mark === undefined)) {
                const stdRecs = getStudentAttendanceRecordsForMakeup(className, std.id);
                const justifiedRec = stdRecs.find(r => r && r.status === 'مبرر');
                if (justifiedRec) {
                    absents.push({
                        ...std,
                        justifiedRecordDate: justifiedRec.date
                    });
                }
            }
        });

        const registry = getOrInitMakeupExamsRegistry();
        let addedCount = 0;

        absents.forEach(std => {
            const mKey = getMakeupExamKey(className, semester, examKey, std.id);
            if (!registry[mKey]) {
                const justRefText = std.justifiedRecordDate
                    ? `غياب مبرر مسجل بتاريخ ${std.justifiedRecordDate} (المذكرة 142-08)`
                    : 'شهادة طبية / عذر مقبول — وصل الإدارة';
                registry[mKey] = {
                    studentId: std.id,
                    studentName: std.name,
                    massar: std.massar || '---',
                    order: std.order || 1,
                    className,
                    semester,
                    examKey,
                    makeupDate: defaultDate,
                    timeSlot: defaultTime,
                    room: defaultRoom,
                    topics: defaultTopics,
                    justification: 'justified_medical',
                    justificationType: 'justified_medical',
                    justificationRef: justRefText,
                    status: 'scheduled',
                    createdAt: new Date().toISOString()
                };
                addedCount++;
            }
        });

        if (typeof window.saveDB === 'function') window.saveDB();
        checkMassarMakeupScheduleConflicts();
        renderMassarMakeupSchedulerTable();

        if (notify && typeof window.showToast === 'function') {
            if (addedCount > 0) {
                window.showToast(`✅ تم رصد وإدراج ${window.arCount ? window.arCount(addedCount, 'student') : addedCount + ' تلميذ'}(ة) مستفيد من الفرض التعويضي وربطهم بأقرب حصة متوافقة (${defaultDate} - ${defaultTime})!`, 'success');
            } else if (absents.length === 0) {
                window.showToast('لم يتم رصد أي تلميذ متغيب بعذر أو مسجل بـ (غ) في هذا الفرض؛ يمكنك إدراج تلميذ يدوياً من القائمة أدناه.', 'info');
            } else {
                window.showToast(`جميع التلاميذ المتغيبين (${absents.length}) مدرجون مسبقاً في الجدول.`, 'info');
            }
        }
    }

    function autoPickNextFreeSlotForMassarMakeup() {
        const className = document.getElementById('massarMakeupClassSelect')?.value || '';
        const suggestions = generateSuggestedConflictFreeSlots(className, 4);

        if (suggestions.length > 0) {
            const best = suggestions[0];
            selectSuggestedMakeupSlot(best.dateStr, best.timeStr, best.room);
        } else {
            const targetDate = getAppLocalNow();
            targetDate.setDate(targetDate.getDate() + 3);
            if (targetDate.getDay() === 0) targetDate.setDate(targetDate.getDate() + 1);
            const dateStr = formatLocalYMD(targetDate);
            selectSuggestedMakeupSlot(dateStr, '10:00', 'قاعة الرياضيات');
        }
    }

    function checkMassarMakeupScheduleConflicts() {
        const className = document.getElementById('massarMakeupClassSelect')?.value || '';
        const dateVal = document.getElementById('massarMakeupDateInput')?.value || '';
        const timeVal = document.getElementById('massarMakeupStartTimeSelect')?.value || '10:00';
        const durationVal = parseInt(document.getElementById('massarMakeupDurationSelect')?.value || '60', 10);
        const box = document.getElementById('massarMakeupConflictStatusBox');
        const kpiConflict = document.getElementById('massarMakeupKpiConflictStatus');
        const freeSlotsBox = document.getElementById('massarMakeupFreeSlotsBox');
        const freeSlotsList = document.getElementById('massarMakeupFreeSlotsList');

        const evalRes = evaluateMakeupSlotConflict(dateVal, timeVal, durationVal, className);

        if (box) {
            if (evalRes.status === 'conflict') {
                box.style.background = '#fef2f2';
                box.style.borderColor = '#fca5a5';
                box.style.color = '#b91c1c';
                box.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                        <span>${escapeHtml(evalRes.reason)}</span>
                        <button type="button" onclick="window.autoPickNextFreeSlotForMassarMakeup()" style="background:#dc2626; color:#fff; border:none; border-radius:6px; padding:4px 10px; font-size:0.74rem; font-weight:800; cursor:pointer;">
                            ⚡ تصحيح تلقائي وتجنب التعارض
                        </button>
                    </div>
                `;
            } else if (evalRes.status === 'warning') {
                box.style.background = '#fef3c7';
                box.style.borderColor = '#fde68a';
                box.style.color = '#b45309';
                box.innerHTML = `⚠️ ${escapeHtml(evalRes.reason)}`;
            } else if (evalRes.status === 'class_session_match') {
                box.style.background = '#ecfdf5';
                box.style.borderColor = '#6ee7b7';
                box.style.color = '#047857';
                box.innerHTML = `${escapeHtml(evalRes.reason)}`;
            } else {
                box.style.background = '#f0fdf4';
                box.style.borderColor = '#86efac';
                box.style.color = '#15803d';
                box.innerHTML = `${escapeHtml(evalRes.reason)}`;
            }
        }

        if (kpiConflict) {
            if (evalRes.hasConflict) {
                kpiConflict.textContent = '⚠️ يوجد تعارض';
                kpiConflict.style.color = '#dc2626';
            } else {
                kpiConflict.textContent = '0 تعارض ✅';
                kpiConflict.style.color = '#7c3aed';
            }
        }

        // عرض الحصص المقترحة من جدول الحصص الأسبوعي للأستاذ للنقر المباشر
        if (freeSlotsBox && freeSlotsList) {
            const suggestions = generateSuggestedConflictFreeSlots(className, 6);
            if (suggestions.length > 0) {
                freeSlotsBox.style.display = 'block';
                freeSlotsList.innerHTML = suggestions.map(s => {
                    const isSelected = (s.dateStr === dateVal && s.timeStr === timeVal);
                    const isClassSess = (s.type === 'class_session');
                    const bg = isSelected ? '#1e3a8a' : (isClassSess ? '#ecfdf5' : '#f8fafc');
                    const color = isSelected ? '#ffffff' : (isClassSess ? '#047857' : '#334155');
                    const border = isSelected ? '#1e3a8a' : (isClassSess ? '#6ee7b7' : '#cbd5e1');
                    return `
                        <button type="button"
                            onclick="window.selectSuggestedMakeupSlot('${window.escapeJsAttr(s.dateStr)}', '${window.escapeJsAttr(s.timeStr)}', '${window.escapeJsAttr(s.room)}')"
                            style="background:${bg}; color:${color}; border:1.5px solid ${border}; border-radius:7px; padding:4px 9px; font-size:0.73rem; font-weight:800; cursor:pointer; display:inline-flex; align-items:center; gap:5px; transition:all 0.15s;"
                            title="انقر لاعتماد هذا الموعد الخالي من التعارض في جدول الحصص">
                            <span>${isClassSess ? '🏫' : '🕒'}</span>
                            <span>${escapeHtml(s.dayLabel)} ${escapeHtml(s.dateStr.slice(5))}</span>
                            <span style="opacity:0.9;">• ${escapeHtml(s.badgeText)}</span>
                        </button>
                    `;
                }).join('');
            } else {
                freeSlotsBox.style.display = 'none';
            }
        }
    }

    function addStudentToMassarMakeupSchedule() {
        const className = document.getElementById('massarMakeupClassSelect')?.value || '';
        const semester = document.getElementById('massarMakeupSemesterSelect')?.value || 's1';
        const examKey = document.getElementById('massarMakeupExamSelect')?.value || 'f1';
        const studentId = document.getElementById('massarMakeupAddStudentSelect')?.value;

        if (!className || !studentId) {
            if (typeof window.showToast === 'function') window.showToast('يرجى اختيار القسم والتلميذ.', 'warning');
            return;
        }

        const clsObj = window.db && window.db.classes && window.db.classes[className];
        if (!clsObj) return;
        const students = Array.isArray(clsObj) ? clsObj : (clsObj.students || []);
        const std = students.find(s => String(s.id) === String(studentId));
        if (!std) return;

        let dateVal = document.getElementById('massarMakeupDateInput')?.value || addDaysLocalYMD(3);
        let timeVal = document.getElementById('massarMakeupStartTimeSelect')?.value || '10:00';
        const durationVal = parseInt(document.getElementById('massarMakeupDurationSelect')?.value || '60', 10);

        // التحقق التلقائي من عدم وجود تعارض زمني مع جدول الحصص قبل الإدراج
        const evalRes = evaluateMakeupSlotConflict(dateVal, timeVal, durationVal, className);
        if (evalRes.hasConflict) {
            const suggestions = generateSuggestedConflictFreeSlots(className, 1);
            if (suggestions.length > 0) {
                dateVal = suggestions[0].dateStr;
                timeVal = suggestions[0].timeStr;
                const dIn = document.getElementById('massarMakeupDateInput');
                if (dIn) dIn.value = dateVal;
                const tIn = document.getElementById('massarMakeupStartTimeSelect');
                if (tIn) tIn.value = timeVal;
                checkMassarMakeupScheduleConflicts();
                if (typeof window.showToast === 'function') {
                    window.showToast(`⚡ تم تعديل الموعد تلقائياً إلى (${evalRes.dayLabel || ''} ${dateVal} الساعة ${timeVal}) لتجنب التعارض مع جدول الحصص`, 'info');
                }
            }
        }

        const roomVal = document.getElementById('massarMakeupRoomInput')?.value || 'قاعة الرياضيات';
        const topicsVal = document.getElementById('massarMakeupTopicsInput')?.value || '';
        const justType = document.getElementById('massarMakeupAddJustifType')?.value || 'justified_medical';
        const justTypeLabels = {
            justified_medical: 'شهادة طبية مصادق عليها',
            justified_admin: 'ترخيص إداري / نشاط رسمي',
            justified_force: 'قوة قاهرة / ظرف عائلي مبرر'
        };
        const rawJustRef = (document.getElementById('massarMakeupAddJustifRef')?.value || '').trim();
        const justRef = rawJustRef || justTypeLabels[justType] || 'مبرر قانوني مقبول (المذكرة 142-08)';

        // إذا لم تكن للتلميذ نقطة مسجلة في هذا الفرض، نثبت الرمز 'غ' في سجل النقط إلى حين اجتياز الفرض التعويضي
        if (!window.db.grades) window.db.grades = {};
        if (!window.db.grades[className]) window.db.grades[className] = {};
        if (!window.db.grades[className][std.id]) window.db.grades[className][std.id] = { s1: {}, s2: {} };
        if (!window.db.grades[className][std.id][semester]) window.db.grades[className][std.id][semester] = {};
        const semGradesLookup = (typeof window.getStudentGradesBySemester === 'function')
            ? (window.getStudentGradesBySemester(className, std.id, semester) || {})
            : window.db.grades[className][std.id][semester];
        const curMark = semGradesLookup[examKey];
        if (curMark === undefined || curMark === null || curMark === '') {
            window.db.grades[className][std.id][semester][examKey] = 'غ';
            const schedBucketKey = semester === 's2' ? 'gradesS2' : 'gradesS1';
            if (!window.db[schedBucketKey]) window.db[schedBucketKey] = {};
            if (!window.db[schedBucketKey][className]) window.db[schedBucketKey][className] = {};
            if (!window.db[schedBucketKey][className][std.id]) window.db[schedBucketKey][className][std.id] = {};
            window.db[schedBucketKey][className][std.id][examKey] = 'غ';
            if (semester === 's1' || window.activeSemester === semester) window.db.grades[className][std.id][examKey] = 'غ';
        }

        const registry = getOrInitMakeupExamsRegistry();
        const mKey = getMakeupExamKey(className, semester, examKey, std.id);

        registry[mKey] = {
            studentId: std.id,
            studentName: std.name,
            massar: std.massar || '---',
            order: std.orderNum || 1,
            className,
            semester,
            examKey,
            makeupDate: dateVal,
            timeSlot: timeVal,
            duration: durationVal,
            room: roomVal,
            topics: topicsVal,
            justification: justType,
            justificationType: justType,
            justificationRef: justRef,
            status: 'scheduled',
            updatedAt: new Date().toISOString()
        };

        if (typeof window.saveDB === 'function') window.saveDB();
        if (typeof window.renderStudents === 'function') {
            try { window.renderStudents(); } catch (_) {}
        }
        populateMassarMakeupAddStudentSelect(className);
        renderMassarMakeupSchedulerTable();

        if (typeof window.showToast === 'function') {
            window.showToast(`✅ تم إدراج التلميذ(ة) ${std.name} في الفرض التعويضي (${dateVal} - ${timeVal}) وفق المذكرة 142-08!`, 'success');
        }
    }

    function saveMassarMakeupScheduleAndSync(notify = true) {
        const className = document.getElementById('massarMakeupClassSelect')?.value || '';
        const semester = document.getElementById('massarMakeupSemesterSelect')?.value || 's1';
        const examKey = document.getElementById('massarMakeupExamSelect')?.value || 'f1';
        const examNum = examKey.replace('f', '');
        const dateVal = document.getElementById('massarMakeupDateInput')?.value || addDaysLocalYMD(3);
        const timeVal = document.getElementById('massarMakeupStartTimeSelect')?.value || '10:00';
        const roomVal = document.getElementById('massarMakeupRoomInput')?.value || 'قاعة الرياضيات';
        const topicsVal = document.getElementById('massarMakeupTopicsInput')?.value || '';

        const registry = getOrInitMakeupExamsRegistry();
        const classEntries = Object.values(registry).filter(e => e && e.className === className && e.semester === semester && e.examKey === examKey);

        // تحديث مواعيد التلاميذ المبرمجين في هذا الفرض إذا لم يجتازوه بعد
        classEntries.forEach(entry => {
            if (entry.status !== 'completed') {
                entry.makeupDate = dateVal;
                entry.timeSlot = timeVal;
                entry.room = roomVal;
                if (topicsVal) entry.topics = topicsVal;
                entry.updatedAt = new Date().toISOString();
            }
        });

        // مزامنة الحصة التعويضية مع الأجندة والتقويم السنوي وجدول الفروض
        if (window.db && className && classEntries.length > 0) {
            if (!Array.isArray(window.db.agenda)) window.db.agenda = [];
            const eventId = `makeup_${className}_${semester}_${examKey}`;
            const eventTitle = `فرض تعويضي رقم ${examNum} (${className}) — ${window.arCount ? window.arCount(classEntries.length, 'student') : classEntries.length + ' تلميذ'}`;
            const eventObj = {
                id: eventId,
                title: eventTitle,
                date: dateVal,
                time: timeVal,
                type: 'exam_makeup',
                category: 'فرض تعويضي (المذكرة 142-08)',
                className: className,
                room: roomVal,
                notes: `فرض محروس تعويضي رقم ${examNum} (المذكرة 142-08) للتلاميذ: ${classEntries.map(s => s.studentName).join('، ')}. الموضوع: ${topicsVal}`
            };

            const existingIdx = window.db.agenda.findIndex(e => e && e.id === eventId);
            if (existingIdx >= 0) window.db.agenda[existingIdx] = eventObj;
            else window.db.agenda.push(eventObj);

            if (!Array.isArray(window.db.calendarEvents)) window.db.calendarEvents = [];
            const calIdx = window.db.calendarEvents.findIndex(e => e && e.id === eventId);
            if (calIdx >= 0) window.db.calendarEvents[calIdx] = { ...eventObj, isOfficial: false };
            else window.db.calendarEvents.push({ ...eventObj, isOfficial: false });
        }

        if (typeof window.saveDB === 'function') window.saveDB();
        if (typeof window.renderCalendar === 'function') {
            try { window.renderCalendar(); } catch (_) {}
        }
        renderMassarMakeupSchedulerTable();

        if (notify && typeof window.showToast === 'function') {
            window.showToast(`✅ تم حفظ برمجة الفرض التعويضي (${dateVal} - ${timeVal}) ومزامنتها مع جدول الحصص والتقويم السنوي!`, 'success');
        }
    }

    function printMassarMakeupConvocationFromGuide() {
        const className = document.getElementById('massarMakeupClassSelect')?.value || '';
        const semester = document.getElementById('massarMakeupSemesterSelect')?.value || 's1';
        const examKey = document.getElementById('massarMakeupExamSelect')?.value || 'f1';
        if (typeof window.printOfficialMakeupExamConvocation === 'function') {
            window.printOfficialMakeupExamConvocation(className, semester, examKey);
        }
    }

    function renderMassarMakeupSchedulerTable() {
        const container = document.getElementById('massarMakeupRegistryTableContainer');
        const countPill = document.getElementById('massarMakeupTableCountPill');

        const currentClass = document.getElementById('massarMakeupClassSelect')?.value || '';
        const currentSem = document.getElementById('massarMakeupSemesterSelect')?.value || 's1';
        const currentExam = document.getElementById('massarMakeupExamSelect')?.value || 'f1';
        const scope = document.getElementById('massarMakeupScopeSelect')?.value || 'current';

        const registry = getOrInitMakeupExamsRegistry();
        const allRegistryEntries = Object.values(registry).filter(Boolean);

        // تحديث شارات العدد في الشريط العلوي وتبويب الفروض التعويضية
        const tabBadge = document.getElementById('massarTabMakeupCountBadge');
        if (tabBadge) tabBadge.textContent = String(allRegistryEntries.length);

        const gradesBarBadge = document.getElementById('gradesMakeupBadgeCount');
        if (gradesBarBadge) {
            const activeCls = document.getElementById('classSelect')?.value || window.activeClass || currentClass;
            const clsCount = activeCls ? allRegistryEntries.filter(e => e.className === activeCls).length : allRegistryEntries.length;
            gradesBarBadge.textContent = String(clsCount);
        }

        // تحديث مؤشرات KPI الأربعة
        let entries = [...allRegistryEntries];
        if (scope === 'current') {
            entries = entries.filter(e => e.className === currentClass && e.semester === currentSem && e.examKey === currentExam);
        } else if (scope === 'all_class') {
            entries = entries.filter(e => e.className === currentClass);
        }

        const completedCount = entries.filter(e => e.status === 'completed' || (e.makeupMark !== undefined && e.makeupMark !== null && e.makeupMark !== '') || (e.mark !== undefined && e.mark !== null && e.mark !== '')).length;
        const scheduledCount = entries.length - completedCount;

        const kpiEligible = document.getElementById('massarMakeupKpiEligible');
        const kpiScheduled = document.getElementById('massarMakeupKpiScheduled');
        const kpiCompleted = document.getElementById('massarMakeupKpiCompleted');
        if (kpiEligible) kpiEligible.textContent = String(entries.length);
        if (kpiScheduled) kpiScheduled.textContent = String(scheduledCount);
        if (kpiCompleted) kpiCompleted.textContent = String(completedCount);

        if (countPill) countPill.textContent = `${window.arCount ? window.arCount(entries.length, 'student') : entries.length + ' تلميذ'}`;
        if (!container) return;

        if (entries.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 24px 16px; color: #64748b; font-size: 0.82rem;">
                    لا توجد فروض تعويضية مبرمجة حالياً في هذا النطاق. اضغط على زر <strong>"🔍 استيراد تلقائي للمتغيبين بمبرر"</strong> أو أدرج تلميذاً من القائمة أعلاه.
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <table style="width: 100%; border-collapse: collapse; font-size: 0.78rem;">
                <thead>
                    <tr style="background: #f1f5f9; color: #1e293b; text-align: right; border-bottom: 2px solid #cbd5e1;">
                        <th style="padding: 7px 10px;">التلميذ(ة)</th>
                        <th style="padding: 7px 10px;">القسم والفرض</th>
                        <th style="padding: 7px 10px;">تاريخ وتوقيت الفرض التعويضي</th>
                        <th style="padding: 7px 10px;">حالة جدول الحصص</th>
                        <th style="padding: 7px 10px;">المبرر القانوني (142-08)</th>
                        <th style="padding: 7px 10px;">نقطة الفرض التعويضي</th>
                        <th style="padding: 7px 10px; text-align: center;">إجراءات</th>
                    </tr>
                </thead>
                <tbody>
                    ${entries.map(e => {
                        const mKey = getMakeupExamKey(e.className, e.semester, e.examKey, e.studentId);
                        const markVal = (e.makeupMark !== undefined && e.makeupMark !== null && e.makeupMark !== '')
                            ? e.makeupMark
                            : ((e.mark !== undefined && e.mark !== null && e.mark !== '') ? e.mark : '');
                        const isCompleted = (e.status === 'completed' || markVal !== '');
                        const slotCheck = evaluateMakeupSlotConflict(e.makeupDate, e.timeSlot || '10:00', e.duration || 60, e.className);
                        const conflictBadge = slotCheck.hasConflict
                            ? `<span style="background:#fef2f2; color:#dc2626; border:1px solid #fca5a5; padding:2px 6px; border-radius:999px; font-size:0.68rem; font-weight:800;">⚠️ تعارض زمني</span>`
                            : (slotCheck.status === 'class_session_match'
                                ? `<span style="background:#ecfdf5; color:#047857; border:1px solid #6ee7b7; padding:2px 6px; border-radius:999px; font-size:0.68rem; font-weight:800;">🏫 حصة القسم</span>`
                                : `<span style="background:#f0fdf4; color:#15803d; border:1px solid #86efac; padding:2px 6px; border-radius:999px; font-size:0.68rem; font-weight:800;">✅ بدون تعارض</span>`);
                        const inputId = `massarMakeupMarkInput_${e.className}_${e.semester}_${e.examKey}_${e.studentId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
                        return `
                            <tr style="border-bottom: 1px solid #e2e8f0; transition: background 0.15s; background:${isCompleted ? '#f0fdf435' : ''};" onmouseover="this.style.background='#f8fafc'" onmouseout="this.style.background='${isCompleted ? '#f0fdf435' : ''}'">
                                <td style="padding: 7px 10px; font-weight: 800; color: #0f172a;">
                                    ${escapeHtml(e.studentName || '---')}
                                    <div style="font-size: 0.68rem; color: #64748b; font-weight: 600;">${escapeHtml(e.massar || '---')}</div>
                                </td>
                                <td style="padding: 7px 10px; font-weight: 700; color: #1e3a8a;">
                                    ${escapeHtml(e.className)}
                                    <div style="font-size: 0.68rem; color: #475569;">${escapeHtml((e.examKey || 'f1').toUpperCase())} • ${escapeHtml((e.semester || 's1').toUpperCase())}</div>
                                </td>
                                <td style="padding: 7px 10px; font-weight: 700; color: #334155;">
                                    📅 ${escapeHtml(e.makeupDate || '---')}
                                    <div style="font-size: 0.7rem; color: #0369a1;">🕒 ${escapeHtml(e.timeSlot || '10:00')} • ${escapeHtml(e.room || 'قاعة الرياضيات')}</div>
                                </td>
                                <td style="padding: 7px 10px;">
                                    ${conflictBadge}
                                </td>
                                <td style="padding: 7px 10px; font-size: 0.72rem; color: #0369a1; font-weight: 700;">
                                    ${escapeHtml(e.justificationRef || 'مبرر قانوني مقبول')}
                                </td>
                                <td style="padding: 7px 10px;">
                                    <div style="display: flex; align-items: center; gap: 4px;">
                                        <input type="number" min="0" max="20" step="0.25" value="${escapeHtml(markVal)}"
                                            id="${escapeHtml(inputId)}"
                                            placeholder="نقطة /20"
                                            style="width: 68px; padding: 3px 5px; border: 1.5px solid ${isCompleted ? '#10b981' : '#cbd5e1'}; border-radius: 5px; text-align: center; font-weight: 800; font-size: 0.78rem; background: #fff;">
                                        <button type="button" onclick="window.applyMakeupExamMarkInline('${escapeJsAttr(e.studentId)}', '${escapeJsAttr(inputId)}', '${escapeJsAttr(e.className)}', '${escapeJsAttr(e.semester)}', '${escapeJsAttr(e.examKey)}')"
                                            style="background: #059669; color: #fff; border: none; border-radius: 5px; padding: 4px 8px; font-size: 0.72rem; font-weight: 800; cursor: pointer;" title="حفظ النقطة وتحديث سجل النقط الرسمي للقسم">
                                            ${isCompleted ? 'تحديث' : 'مسك'}
                                        </button>
                                    </div>
                                </td>
                                <td style="padding: 7px 10px; text-align: center;">
                                    <button type="button" onclick="window.deleteMassarMakeupScheduleEntry('${escapeJsAttr(mKey)}')"
                                        style="background: #fee2e2; color: #dc2626; border: 1px solid #fca5a5; border-radius: 5px; padding: 3px 7px; font-size: 0.72rem; font-weight: 700; cursor: pointer;" title="حذف من جدول الفروض التعويضية">
                                        🗑️
                                    </button>
                                </td>
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;
    }

    function deleteMassarMakeupScheduleEntry(mKey) {
        const registry = getOrInitMakeupExamsRegistry();
        if (registry[mKey]) {
            delete registry[mKey];
            if (typeof window.saveDB === 'function') window.saveDB();
            renderMassarMakeupSchedulerTable();
            if (typeof window.showToast === 'function') window.showToast('تم حذف السجل بنجاح.', 'info');
        }
    }

    /**
     * مقارنة تطور الفروض المحروسة للقسم في الدورة الحالية (F1 -> F2 -> F3 -> F4)
     */
    function computeExamProgressionForClass(className, semester) {
        if (!className) return [];
        const cfg = (window.GradesCalculator && typeof window.GradesCalculator.getStreamOfficialConfig === 'function')
            ? window.GradesCalculator.getStreamOfficialConfig(className)
            : { examsPerSemester: 3 };
        const maxExams = Math.min(4, Math.max(2, cfg.examsPerSemester || 3));
        const items = [];
        let prevAvg = null;

        for (let i = 1; i <= maxExams; i++) {
            const examKey = `f${i}`;
            const { marks, absents, totalStudents } = extractExamMarksFromDB(className, semester, examKey, false);
            const stats = computeExamStats(marks, totalStudents, absents.length);
            let delta = null;
            if (stats.presentCount > 0 && prevAvg !== null) {
                delta = parseFloat((stats.avgMark - prevAvg).toFixed(2));
            }
            if (stats.presentCount > 0) {
                prevAvg = stats.avgMark;
            }
            items.push({
                examNumber: i,
                examKey,
                presentCount: stats.presentCount,
                absentCount: stats.absentCount,
                avgMark: stats.avgMark,
                passRate: stats.passRate,
                delta
            });
        }
        return items;
    }

    function renderExamProgressionComparison(className, semester, activeExamNum) {
        const container = document.getElementById('examReportProgressionStrip');
        if (!container) return;
        if (!className) {
            container.innerHTML = `<div style="font-size:0.76rem; color:#64748b;">اختر قسماً لعرض مقارنة تطور الفروض...</div>`;
            return;
        }
        const items = computeExamProgressionForClass(className, semester || 's1');
        container.innerHTML = items.map(item => {
            const isCurrent = item.examNumber === activeExamNum;
            const hasData = item.presentCount > 0;
            let deltaHtml = '';
            if (item.delta !== null) {
                const up = item.delta >= 0;
                deltaHtml = `<span style="font-size:0.68rem; font-weight:800; color:${up ? '#15803d' : '#dc2626'}; background:${up ? '#dcfce7' : '#fee2e2'}; padding:1px 6px; border-radius:4px;">${up ? '+' : ''}${item.delta} ${up ? '↑' : '↓'}</span>`;
            }
            return `
                <button type="button" onclick="const sel=document.getElementById('examReportNumber'); if(sel){sel.value='${window.escapeJsAttr(item.examNumber)}'; window.loadOrBuildReportForForm();}"
                    style="text-align:right; background:${isCurrent ? '#eff6ff' : '#f8fafc'}; border:${isCurrent ? '2px solid #2563eb' : '1px solid #cbd5e1'}; border-radius:8px; padding:7px 10px; cursor:pointer; display:flex; flex-direction:column; gap:3px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                        <strong style="font-size:0.78rem; color:#1e3a8a;">الفرض ${window.escapeHtml(item.examNumber)} (F${window.escapeHtml(item.examNumber)})</strong>
                        ${deltaHtml}
                    </div>
                    <div style="font-size:0.86rem; font-weight:900; color:${hasData ? (item.avgMark >= 10 ? '#15803d' : '#dc2626') : '#94a3b8'};">
                        ${hasData ? `${item.avgMark}/20` : 'غير مرصود'}
                    </div>
                    <div style="font-size:0.68rem; color:#64748b; font-weight:700;">
                        ${hasData ? `التحكم: ${item.passRate}% · غياب: ${item.absentCount}` : 'بانتظار مسك النقط'}
                    </div>
                </button>
            `;
        }).join('');
    }

    /**
     * توليد التشخيص الآلي للتعثرات وخطة المعالجة البيداغوجية استناداً إلى نتائج القسم والمذكرة 142-08
     */
    function generateAutoExamPedagogicalDiagnostics() {
        const className = getSelectedClassForReport();
        const semester = document.getElementById('examReportSemester')?.value || 's1';
        const examNum = getExamNumberFromKey(document.getElementById('examReportNumber')?.value || 1);
        const examKey = `f${examNum}`;
        if (!className) {
            if (typeof window.showNotification === 'function') {
                window.showNotification('يرجى اختيار القسم أولاً لتوليد التشخيص الآلي.', 'warning');
            }
            return null;
        }

        const { marks, absents, totalStudents } = extractExamMarksFromDB(className, semester, examKey);
        const stats = computeExamStats(marks, totalStudents, absents.length);
        const topics = (document.getElementById('examReportTopics')?.value || '').trim();

        const diffLines = [];
        const remLines = [];

        if (stats.presentCount === 0) {
            diffLines.push('• لم تُرصد بعد نقط الحاضرين لهذا الفرض؛ يرجى مسك النقط لاستخلاص مؤشرات التعثر بدقة.');
            remLines.push('• استكمال مسك نقط الفرض ثم تفعيل المعالجة المندمجة حسب فئات التحكم.');
        } else {
            const severeCount = (stats.distribution?.veryLow?.count || 0);
            const lowCount = (stats.distribution?.low?.count || 0);
            const highCount = (stats.distribution?.good?.count || 0) + (stats.distribution?.excellent?.count || 0);

            if (stats.avgMark < 10) {
                diffLines.push(`• تدنّي المعدل العام للقسم (${stats.avgMark}/20) مع ارتفاع نسبة المتعثرين دون المعدل إلى ${stats.failRate}% (${window.arCount ? window.arCount(stats.failCount, 'student') : stats.failCount + ' تلميذ'}).`);
            } else if (stats.avgMark < 12) {
                diffLines.push(`• تحكم متوسط للقسم (المعدل: ${stats.avgMark}/20، القيمة الوسطية: ${stats.medianMark}/20) يتطلب تعزيز مهارات التوليف والبرهان.`);
            } else {
                diffLines.push(`• أداء إيجابي عام للقسم (المعدل: ${stats.avgMark}/20، نسبة التحكم: ${stats.passRate}%).`);
            }

            if (stats.cvPct > 30) {
                diffLines.push(`• تباين وتشتت ملحوظ في مستويات التلاميذ (معامل الاختلاف CV = ${stats.cvPct}%، الانحراف المعياري σ = ${stats.stdDev}).`);
            } else {
                diffLines.push(`• تجانس نسبي في أداء القسم (معامل الاختلاف CV = ${stats.cvPct}%، الانحراف المعياري σ = ${stats.stdDev}).`);
            }

            if (severeCount > 0) {
                diffLines.push(`• تعثر حاد في التعلمات الأساسية لدى ${window.arCount ? window.arCount(severeCount, 'student') : severeCount + ' تلميذ'}(ة) في مجال [0 - 4.99]، خصوصاً في تطبيق القواعد والمنهجية الرياضية.`);
            }
            if (lowCount > 0) {
                diffLines.push(`• صعوبات مرحلية لدى ${window.arCount ? window.arCount(lowCount, 'student') : lowCount + ' تلميذ'}(ة) ضمن فئة [5 - 9.99] في توظيف المفاهيم والانتقال من الحساب المباشر إلى الاستدلال.`);
            }
            if (topics) {
                diffLines.push(`• المحاور التي تستلزم تثبيتاً إضافياً: ${topics}.`);
            }

            // خطة المعالجة
            remLines.push(`• تخصيص حصة تصحيح تفاعلية وفق المذكرة 142-08 للوقوف على الأخطاء المنهجية الشائعة وإعادة بناء الحل النموذجي.`);
            if (stats.failCount > 0) {
                remLines.push(`• تكوين مجموعات دعم علاجي مركزة لفائدة التلاميذ دون المعدل (${window.arCount ? window.arCount(stats.failCount, 'student') : stats.failCount + ' تلميذ'}) مع بطاقات تمارين متدرجة الصعوبة.`);
            }
            if (stats.cvPct > 30) {
                remLines.push(`• اعتماد بيداغوجيا الفارقية وتنشيط التعلم بالقرين (Tutorat par les pairs) بين الفئة المتفوقة (${window.arCount ? window.arCount(highCount, 'student') : highCount + ' تلميذ'} ≥ 14) والفئة المتعثرة.`);
            }
            if (absents.length > 0) {
                remLines.push(`• برمجة فرض محروس تعويضي مكافئ لفائدة ${window.arCount ? window.arCount(absents.length, 'student') : absents.length + ' تلميذ'}(ة) متغيب(ة) بمبرر مقبول ومزامنته مع الحراسة العامة.`);
            }
            if (highCount > 0) {
                remLines.push(`• اقتراح مسائل أولمبية وتوليفية مفتوحة لإغناء رصيد التلاميذ المتفوقين (${window.arCount ? window.arCount(highCount, 'student') : highCount + ' تلميذ'}).`);
            }
        }

        const difficultiesText = diffLines.join('\n');
        const remediationText = remLines.join('\n');

        const diffEl = document.getElementById('examReportDifficulties');
        const remEl = document.getElementById('examReportRemediation');
        if (diffEl) diffEl.value = difficultiesText;
        if (remEl) remEl.value = remediationText;

        if (currentExamReport) {
            currentExamReport.difficulties = difficultiesText;
            currentExamReport.remediation = remediationText;
            currentExamReport.stats = stats;
        }

        if (typeof window.showNotification === 'function') {
            window.showNotification('✨ تم توليد التشخيص البيداغوجي وخطة المعالجة آلياً بناءً على مؤشرات القسم.', 'success');
        }
        return { difficulties: difficultiesText, remediation: remediationText, stats };
    }

    /**
     * بناء وتصدير بطاقة نتائج الفرض نحو تطبيق إنتاج الوثائق التربوية (.json)
     */
    function buildCompanionExamFeedbackPayload() {
        const className = getSelectedClassForReport();
        const semester = document.getElementById('examReportSemester')?.value || 's1';
        const examNum = getExamNumberFromKey(document.getElementById('examReportNumber')?.value || 1);
        const examKey = `f${examNum}`;
        const { marks, absents, totalStudents } = extractExamMarksFromDB(className, semester, examKey);
        const stats = computeExamStats(marks, totalStudents, absents.length);
        let streamCfg = (window.GradesCalculator && typeof window.GradesCalculator.getStreamOfficialConfig === 'function')
            ? window.GradesCalculator.getStreamOfficialConfig(className)
            : null;
        if (!streamCfg) {
            const upCls = String(className || '').toUpperCase();
            let fallbackCoef = 4, fallbackExams = 3;
            if (upCls.includes('SM') || String(className || '').includes('رياضية')) { fallbackCoef = 9; fallbackExams = 4; }
            else if (upCls.includes('STE') || upCls.includes('STM') || String(className || '').includes('تكنولوجية') || upCls.includes('PC') || upCls.includes('SVT') || upCls.includes('EXP') || String(className || '').includes('تجريبية')) { fallbackCoef = 7; fallbackExams = 3; }
            else if (upCls.includes('ECO') || upCls.includes('SGC') || String(className || '').includes('اقتصاد') || String(className || '').includes('تدبير')) { fallbackCoef = 4; fallbackExams = 3; }
            else if (upCls.includes('ART') || String(className || '').includes('فنون')) { fallbackCoef = 4; fallbackExams = 2; }
            else if (upCls.includes('LSH') || String(className || '').includes('آداب') || String(className || '').includes('إنسانية')) { fallbackCoef = 1; fallbackExams = 2; }
            else if (upCls.includes('TCL') || upCls.includes('TCO')) { fallbackCoef = 2; fallbackExams = 2; }
            streamCfg = { coefficient: fallbackCoef, examsPerSemester: fallbackExams, label: className };
        }

        return {
            protocol: 'PEDAGOGICAL_COMPANION_BRIDGE_V1',
            kind: 'exam_feedback',
            exportedAt: new Date().toISOString(),
            className,
            semester,
            examNumber: examNum,
            examKey,
            stream: streamCfg,
            topics: document.getElementById('examReportTopics')?.value || '',
            gradingScale: document.getElementById('examReportGradingScale')?.value || '',
            stats,
            strugglingStudentsCount: stats.failCount,
            absentsCount: absents.length,
            difficulties: document.getElementById('examReportDifficulties')?.value || '',
            remediation: document.getElementById('examReportRemediation')?.value || ''
        };
    }

    function exportExamFeedbackToCompanionJson() {
        const payload = buildCompanionExamFeedbackPayload();
        if (!payload.className) {
            if (typeof window.showNotification === 'function') {
                window.showNotification('يرجى اختيار القسم أولاً لتصدير بطاقة الفرض.', 'warning');
            }
            return payload;
        }
        const jsonStr = JSON.stringify(payload, null, 2);
        try {
            if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
                const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `exam_feedback_${payload.className}_${payload.semester}_f${payload.examNumber}.json`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
        } catch (e) {
            console.warn('Export companion JSON download fallback:', e);
        }
        if (typeof window.showNotification === 'function') {
            window.showNotification(`📤 تم تصدير بطاقة تشخيص الفرض رقم ${payload.examNumber} (${payload.className}) بصيغة JSON للتطبيق الموازي.`, 'success');
        }
        return payload;
    }

    // Expose methods globally
    window.getOfficialSchoolHeaderMeta = getOfficialSchoolHeaderMeta;
    window.normalizeExamKey = normalizeExamKey;
    window.initExamReportSection = initExamReportSection;
    window.loadOrBuildReportForForm = loadOrBuildReportForForm;
    window.autoCalculateExamStats = autoCalculateExamStats;
    window.saveCurrentExamReport = saveCurrentExamReport;
    window.printOfficialExamReport = printOfficialExamReport;
    window.filterExamReportStudents = filterExamReportStudents;
    window.switchExamReportTableView = switchExamReportTableView;
    window.switchExamPieChartMode = switchExamPieChartMode;
    window.buildExamReportPieChartSVG = buildExamReportPieChartSVG;
    window.generateAutoExamPedagogicalDiagnostics = generateAutoExamPedagogicalDiagnostics;
    window.computeExamProgressionForClass = computeExamProgressionForClass;
    window.renderExamProgressionComparison = renderExamProgressionComparison;
    window.buildCompanionExamFeedbackPayload = buildCompanionExamFeedbackPayload;
    window.exportExamFeedbackToCompanionJson = exportExamFeedbackToCompanionJson;
    window.openMakeupExamManagerModal = openMakeupExamManagerModal;
    window.quickUpdateMakeupJustification = quickUpdateMakeupJustification;
    window.applyMakeupExamMarkInline = applyMakeupExamMarkInline;
    window.markStudentAbsentForCurrentExam = markStudentAbsentForCurrentExam;
    window.saveAllMakeupExamSchedules = saveAllMakeupExamSchedules;
    window.printOfficialMakeupExamConvocation = printOfficialMakeupExamConvocation;
    window.initMassarMakeupScheduler = initMassarMakeupScheduler;
    window.onMassarMakeupFilterChange = onMassarMakeupFilterChange;
    window.autoDetectJustifiedAbsentsForMassarMakeup = autoDetectJustifiedAbsentsForMassarMakeup;
    window.autoPickNextFreeSlotForMassarMakeup = autoPickNextFreeSlotForMassarMakeup;
    window.selectSuggestedMakeupSlot = selectSuggestedMakeupSlot;
    window.evaluateMakeupSlotConflict = evaluateMakeupSlotConflict;
    window.checkMassarMakeupScheduleConflicts = checkMassarMakeupScheduleConflicts;
    window.addStudentToMassarMakeupSchedule = addStudentToMassarMakeupSchedule;
    window.saveMassarMakeupScheduleAndSync = saveMassarMakeupScheduleAndSync;
    window.printMassarMakeupConvocationFromGuide = printMassarMakeupConvocationFromGuide;
    window.renderMassarMakeupSchedulerTable = renderMassarMakeupSchedulerTable;
    window.deleteMassarMakeupScheduleEntry = deleteMassarMakeupScheduleEntry;
    window.prefillOfficialNote142ExamContent = function () {
        const className = getSelectedClassForReport();
        const semesterEl = document.getElementById('examReportSemester');
        const examNumEl = document.getElementById('examReportNumber');
        const semester = semesterEl ? semesterEl.value : 's1';
        const examNum = examNumEl ? parseInt(examNumEl.value, 10) || 1 : 1;

        if (!className || typeof window.getCurriculumLevelForClass !== 'function' || !window.MOROCCAN_SECONDARY_MATH_CURRICULUM) {
            if (typeof window.showToast === 'function') window.showToast('يرجى اختيار قسم محدد أولاً لاستيراد بيانات المذكرة 142-08', 'warning');
            return;
        }
        const trackKey = window.getCurriculumLevelForClass(className);
        const lvlData = window.MOROCCAN_SECONDARY_MATH_CURRICULUM[trackKey];
        if (!lvlData) return;

        const durEl = document.getElementById('examReportDuration');
        const coefEl = document.getElementById('examReportCoef');
        const topicsEl = document.getElementById('examReportTopics');
        const scaleEl = document.getElementById('examReportGradingScale');

        if (durEl) {
            if (typeof lvlData.examDuration === 'number' && lvlData.examDuration >= 1 && lvlData.examDuration <= 4) {
                durEl.value = `${lvlData.examDuration}h`;
            } else {
                durEl.value = lvlData.examDuration === 1 ? '1h' : '2h';
            }
        }
        if (coefEl && lvlData.coefficient) coefEl.value = lvlData.coefficient;

        const semObj = lvlData.semesters && lvlData.semesters[semester];
        const exMatch = (semObj && Array.isArray(semObj.examSchedule))
            ? (semObj.examSchedule.find(e => e.examNumber === examNum) || semObj.examSchedule[examNum - 1])
            : null;

        if (exMatch) {
            if (topicsEl && exMatch.topics) topicsEl.value = exMatch.topics;
            if (scaleEl && exMatch.officialWeights && typeof window.parseOfficialWeightsTo20Scale === 'function') {
                const parsedScale = window.parseOfficialWeightsTo20Scale(exMatch.officialWeights);
                const formattedScale = (parsedScale && typeof parsedScale === 'object')
                    ? (parsedScale.formattedScale || '')
                    : String(parsedScale || '');
                if (formattedScale) scaleEl.value = formattedScale;
            }
        }
        if (typeof window.showToast === 'function') {
            window.showToast(`✅ تم استيراد الدروس والباريم الرسمي للفرض ${examNum} (${semester === 's1' ? 'الدورة 1' : 'الدورة 2'}) وفق المذكرة 142-08`, 'success');
        }
    };

    window.openCurrentExamSpecificationTable = function () {
        const className = getSelectedClassForReport();
        const semesterEl = document.getElementById('examReportSemester');
        const examNumEl = document.getElementById('examReportNumber');
        const semester = semesterEl ? semesterEl.value : 's1';
        const examNum = examNumEl ? parseInt(examNumEl.value, 10) || 1 : 1;

        if (typeof window.openSpecificationTableFromCurriculum === 'function') {
            const trackKey = (typeof window.getCurriculumLevelForClass === 'function' && className)
                ? window.getCurriculumLevelForClass(className)
                : 'TCS';
            window.openSpecificationTableFromCurriculum(trackKey, semester, examNum);
        } else if (typeof window.buildSpecificationPdfHTML === 'function' && typeof window.openCustomPrintPreviewModal === 'function') {
            const htmlDoc = window.buildSpecificationPdfHTML(className || 'TCS', { semester, examNumber: examNum });
            window.openCustomPrintPreviewModal(htmlDoc, {
                title: `جدول_التخصيص_الرسمي_142_08_${className || 'الرياضيات'}_الفرض_${examNum}`,
                orientation: 'portrait'
            });
        }
    };

    window.cleanupExamReportMemory = function () {
        cachedExamStudentsData = {
            allStudents: [],
            rankedMarks: [],
            absents: [],
            completedMakeups: [],
            totalStudents: 0
        };
        const f = document.getElementById('examReportPrintIframe');
        if (f) f.remove();
    };

})(window);
