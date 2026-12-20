/* escape-fallback */ if (typeof window !== 'undefined') {
    if (!window.escapeHtml) window.escapeHtml = (v) => (v === null || v === undefined) ? '' : String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    if (!window.escapeJsAttr) window.escapeJsAttr = (v) => (v === null || v === undefined) ? '' : String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/**
 * ============================================================================
 * محرك دفتر النصوص الهيكلي الذكي بدون كتابة (القوائم المنسدلة + وضع العلامة)
 * Structured Zero-Typing Cahier de Textes Engine (Cascading Dropdowns & Checklist Matrix)
 * المسار: /public/structured-cahier-selector.js
 * ============================================================================
 * مستوحى ومطابق للنموذج الرسمي المعتمد لدفتر النصوص (الثانوي التأهيلي — مسار عربي + خيار فرنسية BIOF):
 * - هيكلة رباعية دقيقة: الدرس ← المحور الرئيسي ← الفقرة المرقمة ← عناصر الإنجاز الديداكتيكية
 * - دعم الأجزاء الأربعة الرسمية لدفتر النصوص: انطلاق السنة، الدروس، المراقبة المستمرة، والملحق
 * - طريقتان متكاملتان لتجاوز الكتابة اليدوية:
 *   1) قوائم منسدلة مترابطة + وضع علامة (✓) للتدوين الفوري وحفظ الحصة لقسم أو عدة أقسام متوازية
 *   2) دفتر النصوص الشبكي التفاعلي بوضع العلامة وتاريخ الإنجاز وأسبوع الإنجاز للأقسام المتوازية
 * - طباعة وتصدير PDF مطابق للنموذج الرسمي مع تأشيرات المفتش والمدير/الناظر
 * ============================================================================
 */
(function (window) {
    'use strict';

    function esc(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escJsAttr(str) {
        return esc(String(str == null ? '' : str)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'")
            .replace(/"/g, '\\"')
            .replace(/</g, '\\u003c')
            .replace(/>/g, '\\u003e')
            .replace(/\r?\n/g, ' '));
    }

    function getCurrentMoroccanSchoolYear() {
        const now = new Date();
        const y = now.getFullYear();
        return now.getMonth() >= 8 ? `${y} / ${y + 1}` : `${y - 1} / ${y}`;
    }

    function formatWeekBadge(rawWeek, isFr) {
        if (rawWeek === null || rawWeek === undefined || rawWeek === '') return '';
        const str = String(rawWeek).trim();
        const numMatch = str.match(/\d+/);
        if (isFr) {
            return numMatch ? `S${numMatch[0]}` : str;
        }
        if (/^الأسبوع\b/.test(str)) return str;
        return numMatch ? `الأسبوع ${numMatch[0]}` : str;
    }

    function normTitle(s) {
        return String(s || '')
            .trim()
            .toLowerCase()
            .replace(/[\s\-_،,.:;()[\]«»]+/g, ' ')
            .replace(/(^|\s)ال/g, '$1')
            .trim();
    }

    function isTitleMatchNormalized(a, b) {
        const na = normTitle(a);
        const nb = normTitle(b);
        if (!na || !nb) return false;
        if (na === nb || na.includes(nb) || nb.includes(na)) return true;
        const aTokens = na.split(' ').filter(w => w.length >= 3);
        const bTokens = nb.split(' ').filter(w => w.length >= 3);
        if (aTokens.length === 0 || bTokens.length === 0) return false;
        const overlap = aTokens.filter(w => bTokens.includes(w)).length;
        return overlap >= Math.min(2, aTokens.length, bTokens.length);
    }

    function detectClassIsBiof(className) {
        const s = String(className || '').trim().toUpperCase();
        if (!s) return false;
        return /(BIOF|TRCS\s*F|TRCS\s*BF|TC\s*SF|PCF|PC\s*F|PC\s*FR|SVT\s*F|SVT\s*FR|SEF|SMF|SM\s*F|FR\b|خ\s*ف|خيار\s*فرنس|فرنسية)/.test(s);
    }

    function isLiteraryOrArtsTrack(levelKey) {
        return ['TCL', 'TCLSH', '1BAC_LSH', '2BAC_LSH', '1BAC_ARTS', '2BAC_ARTS'].includes(String(levelKey || '').trim());
    }

    function getDefaultSessionDurationForTrack(levelKey) {
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = levelKey && cur[levelKey] ? cur[levelKey] : null;
        if (trackObj && Number(trackObj.weeklyHours) > 0) {
            return Number(trackObj.weeklyHours) <= 3 ? 1 : 2;
        }
        return isLiteraryOrArtsTrack(levelKey) ? 1 : 2;
    }

    function parseDurationHours(rawVal, levelKey) {
        if (rawVal !== null && rawVal !== undefined && rawVal !== '') {
            const parsed = parseFloat(String(rawVal).replace(/[^\d.]/g, ''));
            if (Number.isFinite(parsed) && parsed > 0) return parsed;
        }
        return getDefaultSessionDurationForTrack(levelKey);
    }

    // الأسبوع الدراسي الفعلي: يُعدّ من تاريخ انطلاق الدراسة الفعلية (التقويم السنوي)، ولا تُحتسب الأسابيع
    // التي تقع كلها في عطلة رسمية. أسبوع فيه يوم دراسي واحد على الأقل (الإثنين-السبت) يُعدّ أسبوعاً دراسياً.
    const _schoolWeekCache = { key: '', map: new Map() };

    function toIsoLocal(d) {
        const p = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    }

    const _schoolBasisCache = { year: null, at: 0, value: null };

    function getSchoolCalendarBasis(academicStartYear) {
        const now = Date.now();
        if (_schoolBasisCache.year === academicStartYear && now - _schoolBasisCache.at < 3000) return _schoolBasisCache.value;
        const value = buildSchoolCalendarBasis(academicStartYear);
        _schoolBasisCache.year = academicStartYear; _schoolBasisCache.at = now; _schoolBasisCache.value = value;
        return value;
    }

    function buildSchoolCalendarBasis(academicStartYear) {
        let startIso = '';
        const holidayDays = new Set();
        try {
            const ms = typeof window.getAcademicMilestones === 'function' ? (window.getAcademicMilestones() || []) : [];
            const classesStart = ms.find(m => m && (/^ms_classes_start/.test(String(m.id || '')) || (m.category === 'start' && /انطلاق الدراسة الفعلية|التحاق التلاميذ/.test(String(m.title || '')))));
            if (classesStart && /^\d{4}-\d{2}-\d{2}$/.test(String(classesStart.startDate || ''))) startIso = classesStart.startDate;
            const hols = typeof window.getOfficialHolidays === 'function' ? (window.getOfficialHolidays() || []) : [];
            hols.forEach(h => {
                if (!h || !/^\d{4}-\d{2}-\d{2}$/.test(String(h.startDate || ''))) return;
                const end = /^\d{4}-\d{2}-\d{2}$/.test(String(h.endDate || '')) ? h.endDate : h.startDate;
                const cur = new Date(h.startDate + 'T00:00:00');
                const last = new Date(end + 'T00:00:00');
                for (let guard = 0; cur <= last && guard < 120; guard++) {
                    holidayDays.add(toIsoLocal(cur));
                    cur.setDate(cur.getDate() + 1);
                }
            });
        } catch (e) { /* التقويم غير متاح: نعتمد البداية الافتراضية */ }
        // التقويم السنوي يخص موسماً واحداً: لموسم آخر نعود إلى 1 شتنبر بدون عطل
        if (!startIso || Number(startIso.slice(0, 4)) !== academicStartYear) {
            return { startIso: `${academicStartYear}-09-01`, holidayDays: new Set() };
        }
        return { startIso, holidayDays };
    }

    function computeSchoolWeekNumber(dateStr) {
        if (!dateStr) return 1;
        const d = new Date(dateStr + 'T00:00:00');
        if (isNaN(d.getTime())) return 1;
        const academicStartYear = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
        const basis = getSchoolCalendarBasis(academicStartYear);
        const cacheKey = `${basis.startIso}|${basis.holidayDays.size}`;
        if (_schoolWeekCache.key !== cacheKey) { _schoolWeekCache.key = cacheKey; _schoolWeekCache.map.clear(); }
        if (_schoolWeekCache.map.has(dateStr)) return _schoolWeekCache.map.get(dateStr);

        const start = new Date(basis.startIso + 'T00:00:00');
        const weekMonday = (x) => { const m = new Date(x); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
        const targetMonday = weekMonday(d);
        let count = 0;
        for (let mon = weekMonday(start), guard = 0; mon <= targetMonday && guard < 60; guard++, mon.setDate(mon.getDate() + 7)) {
            let hasSchoolDay = false;
            for (let i = 0; i < 6 && !hasSchoolDay; i++) { // الإثنين → السبت
                const day = new Date(mon); day.setDate(day.getDate() + i);
                if (day >= start && !basis.holidayDays.has(toIsoLocal(day))) hasSchoolDay = true;
            }
            if (hasSchoolDay) count++;
        }
        const result = Math.max(1, Math.min(44, count));
        _schoolWeekCache.map.set(dateStr, result);
        return result;
    }

    function formatShortDate(isoDate) {
        if (!isoDate) return '';
        const parts = String(isoDate).split('-');
        if (parts.length !== 3) return isoDate;
        return `${parts[2]}/${parts[1]}`;
    }

    // =========================================================================
    // 1. قاعدة البيانات الهيكلية الرباعية للدروس (عربي + BIOF فرنسي)
    //    (مستخرجة بدقة من النموذجين المرفقين ومستكملة لكافة دروس الثانوي التأهيلي)
    // =========================================================================

    const STRUCTURED_2BAC_EXP_AR = [
        // -------------------- الأسدس الأول --------------------
        {
            id: '2bac_ar_s1_01',
            semester: 's1',
            order: 1,
            title: 'النهايات و الاتصال',
            frenchTitle: 'Limites et continuité',
            hours: 16,
            axes: [
                {
                    id: 'ax_1',
                    title: 'أنشطة وتذكير',
                    paragraphs: [
                        { id: 'p_1', title: 'تذكير بالنهايات', items: ['نشاط', 'خاصيات', 'تمارين في النهايات'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'الاتصال في نقطة - الاتصال على مجال',
                    paragraphs: [
                        { id: 'p_1', title: '1) الاتصال في نقطة', items: ['نشاط', 'تعريف', 'مثال', 'ملاحظة - تطبيق'] },
                        { id: 'p_2', title: '2) الاتصال على اليمين – الاتصال على اليسار', items: ['تعريف', 'خاصيات', 'تطبيق'] },
                        { id: 'p_3', title: '3) الاتصال على مجال', items: ['تعريف', 'ملاحظة', 'مثال', 'خاصيات', 'تطبيق'] },
                        { id: 'p_4', title: '4) قصور دالة عددية', items: ['تعريف', 'نتيجة ، مثال'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'العمليات على الدوال المتصلة',
                    paragraphs: [
                        { id: 'p_1', title: '1) العمليات الأربع على الدوال المتصلة', items: ['خاصيات', 'مثال', 'تطبيق 1 ، تطبيق 2'] },
                        { id: 'p_2', title: '2) اتصال مركب دالتين', items: ['نشاط', 'خاصية', 'تطبيق', 'نتيجة - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'صورة مجال بدالة متصلة',
                    paragraphs: [
                        { id: 'p_1', title: '1) صورة قطعة – صورة مجال', items: ['خاصية - مقبولة -', 'ملاحظة'] },
                        { id: 'p_2', title: '2) صورة مجال بدالة متصلة ورتيبة قطعا', items: ['خاصية', 'تطبيق'] },
                        { id: 'p_3', title: '3) مبرهنة القيم الوسيطية', items: ['مبرهنة', 'نتائج - تطبيق'] },
                        { id: 'p_4', title: '4) طريقة التفرع الثنائية', items: ['طريقة - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_5',
                    title: 'الدالة العكسية لدالة متصلة ورتيبة قطعا على مجال',
                    paragraphs: [
                        { id: 'p_1', title: 'الدالة العكسية وخاصياتها', items: ['خاصية - تعريف', 'نتائج', 'خاصيات - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_6',
                    title: 'دالة الجذر من الرتبة n',
                    paragraphs: [
                        { id: 'p_1', title: '1) دالة الجذر النوني', items: ['نشاط', 'تعريف', 'ملاحظة', 'خاصيات - نتائج'] },
                        { id: 'p_2', title: '2) العمليات على الجذور', items: ['خاصيات', 'تطبيق'] },
                        { id: 'p_3', title: '3) اتصال ونهاية مركب دالة ودالة الجذر النوني', items: ['خاصيات', 'تطبيق'] },
                        { id: 'p_4', title: '4) القوة الجذرية لعدد حقيقي', items: ['خاصيات', 'ملاحظة', 'تطبيق', 'تمارين'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s1_02',
            semester: 's1',
            order: 2,
            title: 'الاشتقاق – دراسة الدوال',
            frenchTitle: 'Dérivation et étude des fonctions',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'الاشتقاق في نقطة - تذكير',
                    paragraphs: [
                        { id: 'p_1', title: '1) العدد المشتق', items: ['تعريف – التأويل الهندسي', 'تطبيق'] },
                        { id: 'p_2', title: '2) الاشتقاق على اليمين – الاشتقاق على اليسار', items: ['خاصية', 'مبرهنة - تطبيق'] },
                        { id: 'p_3', title: '3) العدد المشتق والتأويل الهندسي - خطاطة', items: ['خطاطة', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'الاشتقاق على مجال – تذكير',
                    paragraphs: [
                        { id: 'p_1', title: '1) الاشتقاق على مجال', items: ['خاصية - تطبيق', 'مشتقة بعض الدوال الاعتيادية – جدول'] },
                        { id: 'p_2', title: '2) العمليات على الدوال المشتقة – تذكير', items: ['جدول العمليات على الدوال المشتقة', 'تطبيق'] },
                        { id: 'p_3', title: '3) مشتقة مركب دالتين', items: ['نشاط – مبرهنة', 'خاصية - تطبيق'] },
                        { id: 'p_4', title: '4) مشتقة الدالة العكسية', items: ['خاصية - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'تغيرات دالة عددية',
                    paragraphs: [
                        { id: 'p_1', title: '1) تغيرات دالة عددية', items: ['مبرهنة', 'ملاحظة – انعدام المشتقة في نقط معزولة', 'تطبيق'] },
                        { id: 'p_2', title: '2) مطاريف دالة', items: ['تعريف - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'الفروع اللانهائية',
                    paragraphs: [
                        { id: 'p_1', title: 'الفروع اللانهائية والمقاربات', items: ['خطاطة الفروع اللانهائية – تذكير', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_5',
                    title: 'نقطة الانعطاف – التقعر والتحدب',
                    paragraphs: [
                        { id: 'p_1', title: '1) نقطة الانعطاف', items: ['تعريف - مبرهنة'] },
                        { id: 'p_2', title: '2) تقعر وتحدب منحنى دالة عددية', items: ['تعريف - مبرهنة - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_6',
                    title: 'محور تماثل – مركز تماثل منحنى دالة عددية',
                    paragraphs: [
                        { id: 'p_1', title: '1) محور تماثل', items: ['مبرهنة - تطبيق'] },
                        { id: 'p_2', title: '2) مركز تماثل منحنى دالة عددية', items: ['مبرهنة - تطبيق', 'تمارين'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s1_03',
            semester: 's1',
            order: 3,
            title: 'المتتاليات العددية',
            frenchTitle: 'Les suites numériques',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'البرهان بالترجع - تذكير',
                    paragraphs: [
                        { id: 'p_1', title: 'مبدأ الترجع', items: ['مبدأ الترجع – تذكير', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'عموميات حول المتتاليات – تذكير',
                    paragraphs: [
                        { id: 'p_1', title: 'رتابة ومحدودية متتالية والمتتاليات الحسابية والهندسية', items: ['نشاط – خلاصة', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'نهاية متتالية',
                    paragraphs: [
                        { id: 'p_1', title: '1) نهاية متتاليات مرجعية', items: ['خاصية - تطبيق'] },
                        { id: 'p_2', title: '2) تقارب متتالية عددية', items: ['تعريف - خاصية'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'مصاديق التقارب',
                    paragraphs: [
                        { id: 'p_1', title: 'مصاديق التقارب والرتابة والمحدودية', items: ['خاصيات - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_5',
                    title: 'نهاية متتاليات خاصة',
                    paragraphs: [
                        { id: 'p_1', title: '1) نهاية المتتالية qⁿ والمتتالية nᵅ', items: ['خاصيات - تطبيق'] },
                        { id: 'p_2', title: '2) نهاية المتتالية u_{n+1} = f(u_n)', items: ['خاصيات – تطبيق', 'تمارين'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s1_04',
            semester: 's1',
            order: 4,
            title: 'الدوال الأصلية',
            frenchTitle: 'Fonctions primitives',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'الدوال الأصلية لدالة عددية',
                    paragraphs: [
                        { id: 'p_1', title: 'تعريف وخاصيات الدوال الأصلية', items: ['تعريف', 'مثال', 'خاصية 1', 'خاصية 2', 'مثال 2', 'خاصية 3', 'خاصية 4', 'تطبيقات'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'جدول دوال أصلية لدوال اعتيادية',
                    paragraphs: [
                        { id: 'p_1', title: 'الدوال الأصلية الاعتيادية', items: ['خاصيات', 'تطبيقات'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'الدوال الأصلية والعمليات',
                    paragraphs: [
                        { id: 'p_1', title: 'العمليات على الدوال الأصلية', items: ['خاصيات', 'تطبيقات'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s1_05',
            semester: 's1',
            order: 5,
            title: 'الدوال اللوغاريتمية',
            frenchTitle: 'Fonctions logarithmes',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'دالة اللوغاريتم النيبيري',
                    paragraphs: [
                        { id: 'p_1', title: 'تعريف وخاصيات الدالة ln', items: ['نشاط تقديمي', 'تعريف', 'خاصيات', 'ملاحظة', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'دراسة دالة اللوغاريتم النيبيري',
                    paragraphs: [
                        { id: 'p_1', title: '1) جدول تغيرات الدالة ln', items: ['جدول تغيرات ln', 'نتائج'] },
                        { id: 'p_2', title: '2) منحنى الدالة ln', items: ['تمثيل الدالة ln', 'الفروع اللانهائية'] },
                        { id: 'p_3', title: '3) نهايات اعتيادية لدالة ln', items: ['نشاط', 'خاصيات', 'تطبيق'] },
                        { id: 'p_4', title: '4) الاشتقاق', items: ['تعريف', 'مثال', 'خاصيات', 'مثال 2', 'تطبيقات'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'دالة اللوغاريتم للأساس a',
                    paragraphs: [
                        { id: 'p_1', title: '1) دراسة دالة اللوغاريتم للأساس a', items: ['تعريف', 'نتائج', 'خاصية', 'تطبيق'] },
                        { id: 'p_2', title: '2) دالة اللوغاريتم العشري', items: ['تعريف', 'نتائج', 'تطبيق', 'تمارين توليفية'] }
                    ]
                }
            ]
        },
        // -------------------- الأسدس الثاني --------------------
        {
            id: '2bac_ar_s2_01',
            semester: 's2',
            order: 6,
            title: 'الأعداد العقدية',
            frenchTitle: 'Nombres complexes',
            hours: 20,
            examTarget: 'الفرض المحروس 3 (د1 - الجزء 1: 40%) + الفرض المحروس 1 (د2 - الجزء 2: 50%) — المذكرة 142-08 (جدول 8)',
            axes: [
                {
                    id: 'ax_1',
                    title: 'المجموعة ℂ',
                    paragraphs: [
                        { id: 'p_1', title: 'تعريف المجموعة ℂ', items: ['تعريف', 'مثال'] },
                        { id: 'p_2', title: 'الشكل الجبري لعدد عقدي', items: ['خاصية وتعريف', 'مثال', 'ملاحظة'] },
                        { id: 'p_3', title: 'تساوي عددين عقديين', items: ['خاصية', 'مثال', 'تمرين'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'التمثيل الهندسي لعدد عقدي',
                    paragraphs: [
                        { id: 'p_1', title: 'التمثيل الهندسي واللحق', items: ['تعريف', 'مثال', 'ملاحظة'] },
                        { id: 'p_2', title: 'لحق متجهة', items: ['تعريف', 'خاصية', 'مثال'] },
                        { id: 'p_3', title: 'لحق منتصف قطعة', items: ['خاصية', 'مثال', 'تمرين'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'العمليات على الأعداد العقدية',
                    paragraphs: [
                        {
                            id: 'p_1',
                            title: 'خاصيات العمليات الجبرية والتأويل الهندسي',
                            items: [
                                'مجموع وجداء عددين عقديين',
                                'مقلوب عدد عقدي غير منعدم - خارج عددين عقديين',
                                'ملاحظة',
                                'التأويل الهندسي لمجموع عددين عقديين',
                                'التأويل الهندسي لضرب عدد حقيقي في عدد عقدي'
                            ]
                        },
                        { id: 'p_2', title: 'تطبيقات هندسية للأعداد العقدية', items: ['خاصيات', 'ملاحظة', 'مثال', 'تطبيق'] },
                        { id: 'p_3', title: 'مرافق عدد عقدي', items: ['تعريف', 'مثال', 'خاصيات', 'تطبيق'] },
                        { id: 'p_4', title: 'معيار عدد عقدي', items: ['تعريف', 'مثال', 'خاصيات', 'ملاحظة', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'الشكل المثلثي لعدد عقدي',
                    paragraphs: [
                        { id: 'p_1', title: 'عمدة عدد عقدي', items: ['تعريف', 'خاصية', 'مثال', 'خاصيات'] },
                        { id: 'p_2', title: 'الشكل المثلثي لعدد عقدي غير منعدم', items: ['تعريف', 'خاصية', 'مثال'] },
                        { id: 'p_3', title: 'تساوي عددين عقديين ممثلين بشكلهما المثلثي', items: ['خاصية', 'مثال'] },
                        { id: 'p_4', title: 'العلاقة بين الشكل الجبري والشكل المثلثي لعدد عقدي', items: ['خاصية', 'مثال', 'نتائج', 'تطبيق', 'صيغة موافر: مثال'] },
                        { id: 'p_5', title: 'زاوية متجهتين وعمدة خارج لحقيهما', items: ['خاصية', 'نتائج', 'مثال', 'نتيجة - تطبيق'] }
                    ]
                },
                {
                    id: 'ax_5',
                    title: 'حل المعادلات من الدرجة الثانية في ℂ',
                    paragraphs: [
                        { id: 'p_1', title: 'حل المعادلة z² = a', items: ['خاصية', 'مثال'] },
                        { id: 'p_2', title: 'حل المعادلة az² + bz + c = 0', items: ['تعريف', 'خاصية', 'مثال', 'نتائج', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_6',
                    title: 'الترميز الأسي لعدد عقدي غير منعدم',
                    paragraphs: [
                        { id: 'p_1', title: 'الترميز الأسي والعمليات', items: ['تعريف', 'خاصيات', 'مثال'] },
                        { id: 'p_2', title: 'صيغتا أولير', items: ['خاصية', 'مثال', 'ملاحظة'] },
                        { id: 'p_3', title: 'صيغة موافر والإخطاط', items: ['خاصية', 'تطبيق: الإخطاط'] }
                    ]
                },
                {
                    id: 'ax_7',
                    title: 'الصيغة العقدية للتحويلات الاعتيادية في المستوى',
                    paragraphs: [
                        { id: 'p_1', title: 'الإزاحة', items: ['خاصية', 'مثال'] },
                        { id: 'p_2', title: 'التحاكي', items: ['خاصية', 'مثال'] },
                        { id: 'p_3', title: 'الدوران', items: ['خاصية', 'مثال', 'تمارين توليفية'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s2_02',
            semester: 's2',
            order: 7,
            title: 'الدوال الأسية',
            frenchTitle: 'Fonctions exponentielles',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'الدالة الأسية النيبيرية exp',
                    paragraphs: [
                        { id: 'p_1', title: '1) تعريف وخاصيات جبرية', items: ['نشاط تقديمي', 'تعريف', 'خاصيات', 'مثال', 'تطبيق'] },
                        { id: 'p_2', title: '2) المعادلات والمتراجحات الأسية', items: ['خاصية', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'دراسة الدالة الأسية النيبيرية',
                    paragraphs: [
                        { id: 'p_1', title: '1) النهايات الأساسية والتزايد المقارن', items: ['خاصيات', 'مثال', 'تطبيق'] },
                        { id: 'p_2', title: '2) الاشتقاق والدوال الأصلية', items: ['خاصية', 'جدول تغيرات والمنحنى', 'تطبيقات'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'الدالة الأسية للأساس a',
                    paragraphs: [
                        { id: 'p_1', title: 'تعريف وخاصيات الدالة x ↦ aˣ', items: ['تعريف', 'خاصيات', 'تطبيق', 'تمارين توليفية'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s2_03',
            semester: 's2',
            order: 8,
            title: 'المعادلات التفاضلية',
            frenchTitle: 'Équations différentielles',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'المعادلة التفاضلية من الرتبة الأولى y\' = ay + b',
                    paragraphs: [
                        { id: 'p_1', title: 'الحل العام والحل الخاص بشرط بدئي', items: ['تعريف', 'خاصية', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'المعادلة التفاضلية من الرتبة الثانية y\'\' + ay\' + by = 0',
                    paragraphs: [
                        { id: 'p_1', title: 'المعادلة المميزة والحل العام حسب إشارة Δ', items: ['تعريف', 'مبرهنة', 'مثال', 'تطبيق', 'تمارين'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s2_04',
            semester: 's2',
            order: 9,
            title: 'الحساب التكاملي',
            frenchTitle: 'Calcul intégral',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'تكامل دالة متصلة على قطعة',
                    paragraphs: [
                        { id: 'p_1', title: '1) تعريف وتأويل هندسي', items: ['نشاط', 'تعريف', 'مثال', 'تطبيق'] },
                        { id: 'p_2', title: '2) خاصيات التكامل (علاقة شال، الخطانية، الترتيب، القيمة المتوسطة)', items: ['خاصيات', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'تقنيات حساب التكامل',
                    paragraphs: [
                        { id: 'p_1', title: 'المكاملة بالأجزاء', items: ['خاصية', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'تطبيقات الحساب التكاملي',
                    paragraphs: [
                        { id: 'p_1', title: '1) حساب المساحات', items: ['خاصية', 'مثال', 'تطبيق'] },
                        { id: 'p_2', title: '2) حساب الحجوم (مجسم دوراني)', items: ['خاصية', 'تطبيق', 'تمارين توليفية'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s2_05',
            semester: 's2',
            order: 10,
            title: 'الهندسة الفضائية (الجداء السلمي والجداء المتجهي)',
            frenchTitle: 'Géométrie dans l\'espace',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'الجداء السلمي في الفضاء وتطبيقاته',
                    paragraphs: [
                        { id: 'p_1', title: '1) الصيغة التحليلية للجداء السلمي والتعامد', items: ['تذكير - خاصيات', 'تطبيق'] },
                        { id: 'p_2', title: '2) معادلة مستوى ومسافة نقطة عن مستوى', items: ['خاصية', 'مثال', 'تطبيق'] },
                        { id: 'p_3', title: '3) دراسة الفلكة (الأوضاع النسبية مع مستوى ومستقيم)', items: ['تعريف', 'خاصيات', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'الجداء المتجهي في الفضاء وتطبيقاته',
                    paragraphs: [
                        { id: 'p_1', title: '1) تعريف وتعبير تحليلي للجداء المتجهي u ∧ v', items: ['تعريف', 'خاصيات', 'مثال', 'تطبيق'] },
                        { id: 'p_2', title: '2) تطبيقات: مساحة مثلث، معادلة مستوى، مسافة نقطة عن مستقيم', items: ['خاصيات', 'تطبيق', 'تمارين توليفية'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_ar_s2_06',
            semester: 's2',
            order: 11,
            title: 'حساب الاحتمالات',
            frenchTitle: 'Calcul des probabilités',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'تذكير بالتعداد',
                    paragraphs: [
                        { id: 'p_1', title: 'المبدأ الأساسي للتعداد وأنماط السحب (nᵖ، Aₙᵖ، Cₙᵖ)', items: ['تذكير - خطاطة', 'أمثلة', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'احتمال حدث',
                    paragraphs: [
                        { id: 'p_1', title: '1) مصطلحات وفرضية تساوي الاحتمالات', items: ['تعريف', 'خاصيات', 'تطبيق'] },
                        { id: 'p_2', title: '2) الاحتمال الشرطي، شجرة الاحتمالات، واستقلالية حدثين', items: ['تعريف', 'خاصيات', 'مثال', 'تطبيق'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'المتغيرات العشوائية والقانون الحدي',
                    paragraphs: [
                        { id: 'p_1', title: '1) قانون الاحتمال، الأمل الرياضي، المغايرة والانحراف الطرازي', items: ['تعريف', 'خاصيات', 'تطبيق'] },
                        { id: 'p_2', title: '2) تكرار تجربة والقانون الحدي (ثنائي الحدين)', items: ['خاصية', 'مثال', 'تطبيق', 'تمارين توليفية'] }
                    ]
                }
            ]
        }
    ];

    // النسخة الفرنسية (BIOF) للثانية باكالوريا علوم تجريبية
    const STRUCTURED_2BAC_EXP_FR = [
        {
            id: '2bac_fr_s1_01',
            semester: 's1',
            order: 1,
            title: 'Limites et continuité',
            arabicTitle: 'النهايات و الاتصال',
            hours: 16,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Activités et rappels sur les limites',
                    paragraphs: [
                        { id: 'p_1', title: 'Rappels sur les limites', items: ['Activité', 'Propriétés', 'Exercices sur les limites'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Continuité en un point — Continuité sur un intervalle',
                    paragraphs: [
                        { id: 'p_1', title: '1) Continuité en un point', items: ['Activité', 'Définition', 'Exemple', 'Remarque - Application'] },
                        { id: 'p_2', title: '2) Continuité à droite et à gauche', items: ['Définition', 'Propriétés', 'Application'] },
                        { id: 'p_3', title: '3) Continuité sur un intervalle', items: ['Définition', 'Remarque', 'Exemple', 'Propriétés', 'Application'] },
                        { id: 'p_4', title: '4) Restriction d\'une fonction numérique', items: ['Définition', 'Conséquence - Exemple'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Opérations sur les fonctions continues',
                    paragraphs: [
                        { id: 'p_1', title: '1) Opérations usuelles sur les fonctions continues', items: ['Propriétés', 'Exemple', 'Application 1 - Application 2'] },
                        { id: 'p_2', title: '2) Continuité de la composée de deux fonctions', items: ['Activité', 'Propriété', 'Application', 'Conséquence - Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Image d\'un intervalle par une fonction continue',
                    paragraphs: [
                        { id: 'p_1', title: '1) Image d\'un segment — Image d\'un intervalle', items: ['Propriété admise', 'Remarque'] },
                        { id: 'p_2', title: '2) Image d\'un intervalle par une fonction continue et strictement monotone', items: ['Propriété', 'Application'] },
                        { id: 'p_3', title: '3) Théorème des valeurs intermédiaires (TVI)', items: ['Théorème', 'Conséquences - Application'] },
                        { id: 'p_4', title: '4) Méthode de dichotomie', items: ['Méthode - Application'] }
                    ]
                },
                {
                    id: 'ax_5',
                    title: 'Fonction réciproque d\'une fonction continue et strictement monotone',
                    paragraphs: [
                        { id: 'p_1', title: 'Existence et propriétés de f⁻¹', items: ['Théorème - Définition', 'Conséquences', 'Propriétés - Application'] }
                    ]
                },
                {
                    id: 'ax_6',
                    title: 'Fonction racine n-ième et puissances rationnelles',
                    paragraphs: [
                        { id: 'p_1', title: '1) Fonction racine n-ième', items: ['Activité', 'Définition', 'Remarque', 'Propriétés - Conséquences'] },
                        { id: 'p_2', title: '2) Opérations sur les racines n-ièmes', items: ['Propriétés', 'Application'] },
                        { id: 'p_3', title: '3) Continuité et limite de ⁿ√(u(x))', items: ['Propriétés', 'Application'] },
                        { id: 'p_4', title: '4) Puissance rationnelle d\'un réel strictement positif', items: ['Propriétés', 'Remarque', 'Application', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s1_02',
            semester: 's1',
            order: 2,
            title: 'Dérivation et étude des fonctions',
            arabicTitle: 'الاشتقاق – دراسة الدوال',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Dérivabilité en un point — Rappels',
                    paragraphs: [
                        { id: 'p_1', title: '1) Nombre dérivé et interprétation géométrique', items: ['Définition - Interprétation géométrique', 'Application'] },
                        { id: 'p_2', title: '2) Dérivabilité à droite et à gauche', items: ['Propriété', 'Théorème - Application'] },
                        { id: 'p_3', title: '3) Tableau récapitulatif des tangentes', items: ['Schéma', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Dérivabilité sur un intervalle',
                    paragraphs: [
                        { id: 'p_1', title: '1) Dérivées des fonctions usuelles', items: ['Propriété - Application', 'Tableau des dérivées usuelles'] },
                        { id: 'p_2', title: '2) Opérations sur les fonctions dérivables', items: ['Tableau des opérations', 'Application'] },
                        { id: 'p_3', title: '3) Dérivée de la composée de deux fonctions', items: ['Activité - Théorème', 'Propriété - Application'] },
                        { id: 'p_4', title: '4) Dérivée de la fonction réciproque f⁻¹', items: ['Propriété - Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Variations d\'une fonction et extremums',
                    paragraphs: [
                        { id: 'p_1', title: '1) Sens de variation', items: ['Théorème', 'Remarque', 'Application'] },
                        { id: 'p_2', title: '2) Extremums d\'une fonction', items: ['Définition - Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Branches infinies, concavité et symétrie',
                    paragraphs: [
                        { id: 'p_1', title: '1) Branches infinies', items: ['Schéma récapitulatif', 'Application'] },
                        { id: 'p_2', title: '2) Concavité, convexité et points d\'inflexion', items: ['Définition - Théorème', 'Application'] },
                        { id: 'p_3', title: '3) Axe et centre de symétrie', items: ['Théorème - Application', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s1_03',
            semester: 's1',
            order: 3,
            title: 'Les suites numériques',
            arabicTitle: 'المتتاليات العددية',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Raisonnement par récurrence et généralités (Rappels)',
                    paragraphs: [
                        { id: 'p_1', title: 'Rappels : récurrence, monotonie et suites usuelles', items: ['Principe de récurrence - Application', 'Activité - Résumé', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Limite et convergence d\'une suite',
                    paragraphs: [
                        { id: 'p_1', title: '1) Limites de suites de référence', items: ['Propriété - Application'] },
                        { id: 'p_2', title: '2) Convergence et critères de convergence', items: ['Définition - Propriétés', 'Théorèmes de comparaison', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Suites particulières',
                    paragraphs: [
                        { id: 'p_1', title: '1) Limites de qⁿ et nᵅ', items: ['Propriétés - Application'] },
                        { id: 'p_2', title: '2) Suite récurrente u_{n+1} = f(u_n)', items: ['Propriétés - Application', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s1_04',
            semester: 's1',
            order: 4,
            title: 'Fonctions primitives',
            arabicTitle: 'الدوال الأصلية',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Primitives d\'une fonction continue',
                    paragraphs: [
                        { id: 'p_1', title: 'Définition, existence et opérations', items: ['Définition', 'Exemple', 'Propriétés', 'Tableau des primitives usuelles', 'Applications'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s1_05',
            semester: 's1',
            order: 5,
            title: 'Fonctions logarithmes',
            arabicTitle: 'الدوال اللوغاريتمية',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Fonction logarithme népérien (ln)',
                    paragraphs: [
                        { id: 'p_1', title: 'Définition et propriétés algébriques', items: ['Activité introductive', 'Définition', 'Propriétés', 'Remarque', 'Exemple', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Étude de la fonction ln',
                    paragraphs: [
                        { id: 'p_1', title: '1) Variations et courbe de ln', items: ['Tableau de variations', 'Courbe représentative et branches infinies'] },
                        { id: 'p_2', title: '2) Limites usuelles de ln', items: ['Activité', 'Propriétés', 'Application'] },
                        { id: 'p_3', title: '3) Dérivation de ln(|u(x)|) et primitives', items: ['Propriétés', 'Exemple', 'Applications'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Logarithme de base a et logarithme décimal',
                    paragraphs: [
                        { id: 'p_1', title: '1) Fonction log_a', items: ['Définition', 'Conséquences', 'Application'] },
                        { id: 'p_2', title: '2) Logarithme décimal log', items: ['Définition', 'Application', 'Exercices de synthèse'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_01',
            semester: 's2',
            order: 6,
            title: 'Nombres complexes',
            arabicTitle: 'الأعداد العقدية',
            hours: 20,
            examTarget: 'DS 3 (S1 - Partie 1 : 40%) + DS 1 (S2 - Partie 2 : 50%) — Note 142-08 (Tableau 8)',
            axes: [
                {
                    id: 'ax_1',
                    title: 'L\'ensemble ℂ et forme algébrique',
                    paragraphs: [
                        { id: 'p_1', title: '1) Ensemble ℂ et écriture algébrique', items: ['Définition', 'Exemple', 'Égalité de deux complexes', 'Application'] },
                        { id: 'p_2', title: '2) Représentation géométrique et affixe', items: ['Définition', 'Affixe d\'un vecteur et d\'un milieu', 'Application'] },
                        { id: 'p_3', title: '3) Opérations, conjugué et module', items: ['Propriétés des opérations', 'Conjugué d\'un complexe', 'Module et distance', 'Applications géométriques'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Forme trigonométrique et notation exponentielle',
                    paragraphs: [
                        { id: 'p_1', title: '1) Argument et forme trigonométrique', items: ['Définition', 'Propriétés', 'Exemple', 'Application'] },
                        { id: 'p_2', title: '2) Angle orienté de deux vecteurs', items: ['Propriété', 'Conséquences', 'Application'] },
                        { id: 'p_3', title: '3) Notation exponentielle, Moivre et Euler', items: ['Définition', 'Formules d\'Euler', 'Formule de Moivre', 'Application : Linéarisation'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Équations du 2nd degré et transformations usuelles',
                    paragraphs: [
                        { id: 'p_1', title: '1) Résolution de az² + bz + c = 0 dans ℂ', items: ['Propriété', 'Exemple', 'Application'] },
                        { id: 'p_2', title: '2) Écriture complexe : Translation, Homothétie, Rotation', items: ['Translation', 'Homothétie', 'Rotation', 'Exercices de synthèse'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_02',
            semester: 's2',
            order: 7,
            title: 'Fonctions exponentielles',
            arabicTitle: 'الدوال الأسية',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Fonction exponentielle népérienne (exp)',
                    paragraphs: [
                        { id: 'p_1', title: '1) Définition et propriétés algébriques', items: ['Activité', 'Définition', 'Propriétés', 'Application'] },
                        { id: 'p_2', title: '2) Limites usuelles, dérivation et étude', items: ['Limites usuelles', 'Dérivée et primitives', 'Étude et courbe', 'Application'] },
                        { id: 'p_3', title: '3) Exponentielle de base a', items: ['Définition', 'Propriétés', 'Exercices de synthèse'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_03',
            semester: 's2',
            order: 8,
            title: 'Équations différentielles',
            arabicTitle: 'المعادلات التفاضلية',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Équations différentielles du 1er et 2nd ordre',
                    paragraphs: [
                        { id: 'p_1', title: '1) Équation y\' = ay + b', items: ['Définition', 'Propriété', 'Application'] },
                        { id: 'p_2', title: '2) Équation y\'\' + ay\' + by = 0', items: ['Équation caractéristique', 'Théorème', 'Application', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_04',
            semester: 's2',
            order: 9,
            title: 'Calcul intégral',
            arabicTitle: 'الحساب التكاملي',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Intégrale d\'une fonction continue',
                    paragraphs: [
                        { id: 'p_1', title: '1) Définition et propriétés', items: ['Définition', 'Relation de Chasles et linéarité', 'Intégrale et ordre', 'Valeur moyenne', 'Application'] },
                        { id: 'p_2', title: '2) Intégration par parties', items: ['Propriété', 'Exemple', 'Application'] },
                        { id: 'p_3', title: '3) Calcul d\'aires et de volumes', items: ['Aire d\'un domaine plan', 'Volume d\'un solide de révolution', 'Exercices de synthèse'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_05',
            semester: 's2',
            order: 10,
            title: 'Géométrie dans l\'espace (Produit scalaire et vectoriel)',
            arabicTitle: 'الهندسة الفضائية',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Produit scalaire et étude de la sphère',
                    paragraphs: [
                        { id: 'p_1', title: '1) Expression analytique, plan et distance', items: ['Propriétés', 'Équation d\'un plan', 'Distance point-plan', 'Application'] },
                        { id: 'p_2', title: '2) Étude analytique de la sphère', items: ['Définition', 'Intersection sphère-plan / sphère-droite', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Produit vectoriel dans l\'espace',
                    paragraphs: [
                        { id: 'p_1', title: 'Définition, coordonnées et applications', items: ['Définition', 'Expression analytique', 'Aire d\'un triangle et distance point-droite', 'Exercices de synthèse'] }
                    ]
                }
            ]
        },
        {
            id: '2bac_fr_s2_06',
            semester: 's2',
            order: 11,
            title: 'Calcul des probabilités',
            arabicTitle: 'حساب الاحتمالات',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Dénombrement et probabilité d\'un événement',
                    paragraphs: [
                        { id: 'p_1', title: '1) Rappels de dénombrement (nᵖ, Aₙᵖ, Cₙᵖ)', items: ['Rappel - Schéma', 'Application'] },
                        { id: 'p_2', title: '2) Probabilité, conditionnement et indépendance', items: ['Définition', 'Équiprobabilité', 'Probabilité conditionnelle', 'Arbre pondéré et indépendance', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Variables aléatoires et loi binomiale',
                    paragraphs: [
                        { id: 'p_1', title: 'Loi de probabilité, espérance, variance et loi binomiale', items: ['Définition', 'E(X), V(X), σ(X)', 'Loi binomiale', 'Exercices de synthèse'] }
                    ]
                }
            ]
        }
    ];

    // النسخة الفرنسية (BIOF) للجذع المشترك العلمي — مطابقة حرفياً لصفحات 35–56 من الملف المرفق الثاني!
    const STRUCTURED_TCS_FR = [
        {
            id: 'tcs_fr_s1_01',
            semester: 's1',
            order: 1,
            title: 'Ensemble des nombres entiers Naturels ℕ — Notions d\'Arithmétique',
            arabicTitle: 'الحسابيات في المجموعة IN',
            hours: 7,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Notation et vocabulaires — Diviseurs et multiples dans ℕ',
                    paragraphs: [
                        { id: 'p_1', title: '1. Division Euclidienne', items: ['Notation et vocabulaires', 'Définition', 'Exemple'] },
                        { id: 'p_2', title: '2. Les Diviseurs et les Multiples dans ℕ', items: ['Définition', 'Remarque', 'Exemple'] },
                        { id: 'p_3', title: '3. Critères de divisibilité', items: ['Propriété', 'Exemple'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Les nombres pairs et impairs — La parité',
                    paragraphs: [
                        { id: 'p_1', title: 'Parité d\'un entier naturel', items: ['Activité', 'Définition', 'Exemple', 'Application', 'Remarque'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Les nombres premiers',
                    paragraphs: [
                        { id: 'p_1', title: '1. Nombres premiers', items: ['Définition', 'Exemple', 'Remarque'] },
                        { id: 'p_2', title: '2. Décomposition en produit de facteurs premiers', items: ['Exemple', 'Théorème', 'Remarque', 'Méthode', 'Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Le PGCD et Le PPCM',
                    paragraphs: [
                        { id: 'p_1', title: '1. Le plus grand commun diviseur PGCD', items: ['Définition', 'Propriété', 'Exemple', 'Théorème', 'Application'] },
                        { id: 'p_2', title: '2. Le plus petit commun multiple PPCM', items: ['Définition', 'Exemple', 'Propriété', 'Théorème', 'Application', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_02',
            semester: 's1',
            order: 2,
            title: 'Calcul vectoriel',
            arabicTitle: 'الحساب المتجهي في المستوى',
            hours: 7,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Égalité de deux vecteurs — Somme de deux vecteurs',
                    paragraphs: [
                        { id: 'p_1', title: 'Égalité et somme de vecteurs (Relation de Chasles)', items: ['Activité', 'Propriété', 'Exemple', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Multiplication d\'un vecteur par un nombre réel',
                    paragraphs: [
                        { id: 'p_1', title: 'Produit d\'un vecteur par un réel', items: ['Activité', 'Définition', 'Application', 'Propriété', 'Exemple - Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Colinéarité de deux vecteurs — Alignement de trois points',
                    paragraphs: [
                        { id: 'p_1', title: 'Colinéarité et alignement', items: ['Activité', 'Définition et propriété', 'Exemple', 'Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Milieu d\'un segment',
                    paragraphs: [
                        { id: 'p_1', title: 'Caractérisation vectorielle du milieu', items: ['Propriétés', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_03',
            semester: 's1',
            order: 3,
            title: 'La projection dans le plan',
            arabicTitle: 'الإسقاط في المستوى',
            hours: 5,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Projection sur une droite',
                    paragraphs: [
                        { id: 'p_1', title: '1. Projection sur une droite parallèlement à une droite', items: ['Activité', 'Définition', 'Remarque'] },
                        { id: 'p_2', title: '2. Cas particulier : projection orthogonale', items: ['Définition', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Théorème de Thalès',
                    paragraphs: [
                        { id: 'p_1', title: '1. Théorème de Thalès direct', items: ['Propriétés', 'Application'] },
                        { id: 'p_2', title: '2. Réciproque du théorème de Thalès', items: ['Propriétés', 'Exemples'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Conservation du coefficient de colinéarité',
                    paragraphs: [
                        { id: 'p_1', title: 'Conservation par projection', items: ['Propriétés', 'Application', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_04',
            semester: 's1',
            order: 4,
            title: 'Ensemble des nombres réels et sous-ensembles',
            arabicTitle: 'المجموعات IR و Q و D و Z و IN',
            hours: 8,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Les ensembles des nombres ℕ ; ℤ ; ID ; ℚ et ℝ',
                    paragraphs: [
                        { id: 'p_1', title: '1. L\'ensemble des entiers naturels ℕ', items: ['Activité', 'Définition', 'Notation'] },
                        { id: 'p_2', title: '2. L\'ensemble des entiers relatifs ℤ', items: ['Définition', 'Remarque'] },
                        { id: 'p_3', title: '3. L\'ensemble des décimaux ID', items: ['Définition', 'Exemples'] },
                        { id: 'p_4', title: '4. L\'ensemble des rationnels ℚ', items: ['Définition', 'Exemple'] },
                        { id: 'p_5', title: '5. L\'ensemble des réels ℝ et la droite graduée', items: ['Définition', 'Remarque', 'La droite graduée', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Opérations dans ℝ — Puissances — Racines — Identités remarquables',
                    paragraphs: [
                        { id: 'p_1', title: '1. Opérations dans ℝ', items: ['Propriétés', 'Application'] },
                        { id: 'p_2', title: '2. Les Puissances et notation scientifique', items: ['Propriétés', 'Application', 'Puissances de 10 - Définition', 'Notation scientifique'] },
                        { id: 'p_3', title: '3. Racine carrée d\'un nombre positif', items: ['Définition', 'Exemple', 'Propriété et opérations sur les racines carrées', 'Application'] },
                        { id: 'p_4', title: '4. Les identités remarquables', items: ['Application 1', 'Application 2', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_05',
            semester: 's1',
            order: 5,
            title: 'L\'Ordre dans ℝ',
            arabicTitle: 'الترتيب في المجموعة IR',
            hours: 8,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Ordre et opérations',
                    paragraphs: [
                        { id: 'p_1', title: '1. Ordre dans ℝ', items: ['Activité', 'Définition', 'Propriétés', 'Application', 'Exemples'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Les intervalles de ℝ',
                    paragraphs: [
                        { id: 'p_1', title: '1. Intervalles bornés et non bornés', items: ['Intervalles bornés', 'Intervalles non bornés', 'Remarques', 'Application'] },
                        { id: 'p_2', title: '2. Intersection et réunion de deux intervalles', items: ['Définition', 'Exemples', 'Application'] },
                        { id: 'p_3', title: '3. Amplitude, centre et rayon d\'un intervalle', items: ['Définition', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'La Valeur absolue',
                    paragraphs: [
                        { id: 'p_1', title: '1. La valeur absolue', items: ['Activité', 'Définition', 'Remarques', 'Exemples'] },
                        { id: 'p_2', title: '2. Distance entre deux réels', items: ['Définition', 'Propriétés', 'Application'] },
                        { id: 'p_3', title: '3. Valeur absolue et intervalles', items: ['Propriétés', 'Exemples', 'Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Approximations — Approximations décimales',
                    paragraphs: [
                        { id: 'p_1', title: '1. Approximation par excès — Approximation par défaut', items: ['Définition', 'Exemples'] },
                        { id: 'p_2', title: '2. Valeur approchée', items: ['Définition', 'Exemples', 'Remarque'] },
                        { id: 'p_3', title: '3. Approximation décimale', items: ['Définition', 'Exemples', 'Application', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_06',
            semester: 's1',
            order: 6,
            title: 'La droite dans le plan',
            arabicTitle: 'المستقيم في المستوى',
            hours: 10,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Repère du plan — Coordonnées d\'un point et d\'un vecteur',
                    paragraphs: [
                        { id: 'p_1', title: '1) Repère du plan', items: ['Définition'] },
                        {
                            id: 'p_2',
                            title: '2) Coordonnées d\'un point — Coordonnées d\'un vecteur',
                            items: [
                                'Activité',
                                'Définition et propriété',
                                'Multiplication d\'un vecteur par un scalaire',
                                'Coordonnées d\'une somme de deux vecteurs',
                                'Coordonnées du milieu et distance entre deux points',
                                'Égalité de deux vecteurs',
                                'Application'
                            ]
                        }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Colinéarité de deux vecteurs',
                    paragraphs: [
                        { id: 'p_1', title: '1) Déterminant de deux vecteurs', items: ['Définition - Exemple', 'Remarque'] },
                        { id: 'p_2', title: '2) Colinéarité de deux vecteurs', items: ['Propriété', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Droite définie par un point et un vecteur',
                    paragraphs: [
                        { id: 'p_1', title: '1. Vecteur directeur d\'une droite', items: ['Définition', 'Remarque - Exemple'] },
                        { id: 'p_2', title: '2. Équation cartésienne d\'une droite', items: ['Activité - Définition', 'Remarque - Propriété', 'Exemple - Application'] },
                        { id: 'p_3', title: '3. Représentation paramétrique d\'une droite', items: ['Activité - Définition', 'Remarque - Application'] },
                        { id: 'p_4', title: '4. Équation réduite et coefficient directeur', items: ['Propriété - Exemple'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Positions relatives et droites particulières',
                    paragraphs: [
                        { id: 'p_1', title: '1. Positions relatives de deux droites', items: ['Propriété - Exemple'] },
                        { id: 'p_2', title: '2. Droites particulières : parallèles à (OX) ou (OY)', items: ['Propriété', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_07',
            semester: 's1',
            order: 7,
            title: 'Les polynômes',
            arabicTitle: 'الحدوديات',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Définition d\'un polynôme',
                    paragraphs: [
                        { id: 'p_1', title: 'Notion et degré d\'un polynôme', items: ['Activité', 'Définition - Exemple', 'Remarque', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Les opérations sur les polynômes',
                    paragraphs: [
                        { id: 'p_1', title: '1. Égalité de deux polynômes', items: ['Propriétés', 'Application'] },
                        { id: 'p_2', title: '2. Somme de deux polynômes', items: ['Définition', 'Exemple', 'Propriétés'] },
                        { id: 'p_3', title: '3. Produit de deux polynômes', items: ['Définition', 'Exemple', 'Propriétés', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'La division par (x - α)',
                    paragraphs: [
                        { id: 'p_1', title: '1. Division euclidienne par (x - α)', items: ['Définition et Propriétés', 'Exemple', 'Remarque et Application'] },
                        { id: 'p_2', title: '2. Racine d\'un polynôme', items: ['Définition', 'Application'] },
                        { id: 'p_3', title: '3. La divisibilité par (x - α)', items: ['Définition', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s1_08',
            semester: 's1',
            order: 8,
            title: 'Les équations, les inéquations et les systèmes',
            arabicTitle: 'المعادلات والمتراجحات والنظمات',
            hours: 14,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Équations et inéquations du premier degré à une inconnue',
                    paragraphs: [
                        { id: 'p_1', title: '1. Équations du premier degré — Rappel', items: ['Activité', 'Définition', 'Exemple', 'Application'] },
                        { id: 'p_2', title: '2. Inéquations du premier degré — Signe du binôme ax + b', items: ['Activité', 'Définition - Exemple', 'Tableau de signe', 'Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Équation du second degré à une inconnue',
                    paragraphs: [
                        { id: 'p_1', title: '1. Définition et forme canonique du trinôme ax² + bx + c', items: ['Définition - Exemple', 'Forme canonique - Activité', 'Propriété', 'Application'] },
                        { id: 'p_2', title: '2. Résolution par le discriminant Δ', items: ['Définition du discriminant - Exemple', 'Ensemble des solutions - Propriété', 'Application'] },
                        { id: 'p_3', title: '3. Somme et produit des solutions', items: ['Propriété', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Factorisation et signe du trinôme ax² + bx + c',
                    paragraphs: [
                        { id: 'p_1', title: '1. Factorisation du trinôme', items: ['Propriété', 'Application'] },
                        { id: 'p_2', title: '2. Signe du trinôme ax² + bx + c', items: ['Propriété', 'Exemple', 'Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Système de deux équations du premier degré à deux inconnues',
                    paragraphs: [
                        { id: 'p_1', title: '1. Équation du 1er degré à deux inconnues', items: ['Définition', 'Exemple'] },
                        { id: 'p_2', title: '2. Système de deux équations — Méthode de Cramer', items: ['Activité', 'Propriété', 'Application'] }
                    ]
                }
            ]
        },
        // -------------------- الأسدس الثاني (TCS BIOF) --------------------
        {
            id: 'tcs_fr_s2_01',
            semester: 's2',
            order: 9,
            title: 'Trigonométrie',
            arabicTitle: 'الحساب المثلثي',
            hours: 20,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Le cercle trigonométrique — Les abscisses curvilignes',
                    paragraphs: [
                        { id: 'p_1', title: '1. Le cercle trigonométrique et unités de mesure des angles', items: ['Orientation et cercle trigonométrique', 'Unités de mesure (Radian, Degré, Grade)', 'Activité - Définition', 'Remarque - Application'] },
                        { id: 'p_2', title: '2. Abscisse curviligne — Abscisse curviligne principale', items: ['Définition', 'Remarque', 'Exemple'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Angles orientés',
                    paragraphs: [
                        { id: 'p_1', title: '1. Angles orientés par deux demi-droites et mesures', items: ['Définition', 'Notion - Remarque'] },
                        { id: 'p_2', title: '2. Propriété (Relation de Chasles)', items: ['Propriété', 'Conséquences', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Les lignes trigonométriques',
                    paragraphs: [
                        { id: 'p_1', title: '1. Cosinus, Sinus et Tangente — Signe et relations', items: ['Définition - Remarque - Propriété', 'Signe de cos(x), sin(x), tan(x) - Application', 'Relations entre lignes trigonométriques - Application'] }
                    ]
                },
                {
                    id: 'ax_4',
                    title: 'Équations et inéquations trigonométriques',
                    paragraphs: [
                        { id: 'p_1', title: '1. Équations cos(x)=a, sin(x)=a, tan(x)=a', items: ['cos(x) = a et sin(x) = a', 'Remarque - Application', 'tan(x) = a - Application'] },
                        { id: 'p_2', title: '2. Inéquations trigonométriques', items: ['Propriété', 'Exemple', 'Application'] },
                        { id: 'p_3', title: '3. Angles inscrits, quadrilatères inscriptibles et loi des sinus', items: ['Angle inscrit - Angle au centre', 'Quadrilatères inscriptibles', 'Loi des sinus dans un triangle - Application'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s2_02',
            semester: 's2',
            order: 10,
            title: 'Les fonctions numériques — Généralités',
            arabicTitle: 'عموميات حول الدوال العددية والدوال المرجعية',
            hours: 20,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Généralités sur les fonctions numériques',
                    paragraphs: [
                        { id: 'p_1', title: '1. Fonction numérique d\'une variable réelle', items: ['Définition', 'Vocabulaire', 'Exemple', 'Application'] },
                        { id: 'p_2', title: '2. Ensemble de définition d\'une fonction', items: ['Activité', 'Définition', 'Remarque', 'Techniques', 'Application'] },
                        { id: 'p_3', title: '3. Égalité et représentation graphique', items: ['Égalité de deux fonctions - Exemple', 'Représentation graphique - Remarque - Exemple'] },
                        { id: 'p_4', title: '4. Fonction paire — Fonction impaire', items: ['Fonction paire - Interprétation graphique - Application', 'Fonction impaire - Interprétation graphique - Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Variations, extremums et résolution graphique',
                    paragraphs: [
                        { id: 'p_1', title: '1. Sens de variation et taux de variation', items: ['Activité - Propriété - Application', 'Taux de variation - Définition - Exemple'] },
                        { id: 'p_2', title: '2. Monotonie et parité — Maximums et minimums', items: ['Monotonie et parité - Applications', 'Extremums - Définition - Applications'] },
                        { id: 'p_3', title: '3. Résolution graphique des équations et inéquations', items: ['Propriété', 'Application'] }
                    ]
                },
                {
                    id: 'ax_3',
                    title: 'Fonctions usuelles',
                    paragraphs: [
                        { id: 'p_1', title: '1. Fonction affine et Parabole (ax² et ax²+bx+c)', items: ['Fonction affine - Définition', 'Parabole x ↦ ax² - Propriété - Application', 'Parabole x ↦ ax² + bx + c - Propriété - Application'] },
                        { id: 'p_2', title: '2. Hyperbole (a/x) et Fonction Homographique (ax+b)/(cx+d)', items: ['Hyperbole x ↦ a/x - Propriété - Application', 'Fonction homographique - Définition - Propriétés - Application'] },
                        { id: 'p_3', title: '3. Les fonctions cosinus et sinus', items: ['Définition - Remarque', 'Variations de sin et cos', 'Courbes représentatives de sin et cos'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s2_03',
            semester: 's2',
            order: 11,
            title: 'Produit scalaire dans le plan',
            arabicTitle: 'الجداء السلمي في المستوى',
            hours: 10,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Produit scalaire de deux vecteurs',
                    paragraphs: [
                        { id: 'p_1', title: '1. Définition par projeté orthogonal', items: ['Définition', 'Application'] },
                        { id: 'p_2', title: '2. Formule trigonométrique du produit scalaire', items: ['Définition', 'Exemple'] },
                        { id: 'p_3', title: '3. Propriétés et orthogonalité de deux vecteurs', items: ['Propriétés - Application - Méthode', 'Orthogonalité - Propriétés - Remarque - Application'] }
                    ]
                },
                {
                    id: 'ax_2',
                    title: 'Applications du produit scalaire',
                    paragraphs: [
                        { id: 'p_1', title: '1. Théorème d\'Al-Kashi', items: ['Théorème', 'Résultats', 'Application'] },
                        { id: 'p_2', title: '2. Théorème de la médiane', items: ['Théorème', 'Application'] },
                        { id: 'p_3', title: '3. Relations métriques dans un triangle rectangle', items: ['Théorème', 'Application', 'Exercice'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s2_04',
            semester: 's2',
            order: 12,
            title: 'Les transformations usuelles dans le plan',
            arabicTitle: 'التحويلات الاعتيادية في المستوى',
            hours: 8,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Symétries, Translation et Homothétie',
                    paragraphs: [
                        { id: 'p_1', title: '1. Symétrie axiale, centrale et translation', items: ['Définition', 'Propriétés caractéristiques', 'Application'] },
                        { id: 'p_2', title: '2. Homothétie et conservation des propriétés géométriques', items: ['Définition', 'Propriété caractéristique', 'Images de figures usuelles', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s2_05',
            semester: 's2',
            order: 13,
            title: 'Statistique descriptive',
            arabicTitle: 'الإحصاء الوصفي',
            hours: 6,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Paramètres de position et de dispersion',
                    paragraphs: [
                        { id: 'p_1', title: '1. Effectifs, fréquences et diagrammes', items: ['Définition', 'Tableau statistique', 'Application'] },
                        { id: 'p_2', title: '2. Mode, moyenne, médiane et dispersion', items: ['Paramètres de position', 'Variance et écart-type', 'Exercices'] }
                    ]
                }
            ]
        },
        {
            id: 'tcs_fr_s2_06',
            semester: 's2',
            order: 14,
            title: 'Géométrie dans l\'espace',
            arabicTitle: 'الهندسة الفضائية',
            hours: 12,
            axes: [
                {
                    id: 'ax_1',
                    title: 'Positions relatives, parallélisme et orthogonalité dans l\'espace',
                    paragraphs: [
                        { id: 'p_1', title: '1. Axiomes et positions relatives', items: ['Définition', 'Propriétés', 'Exemple'] },
                        { id: 'p_2', title: '2. Parallélisme dans l\'espace', items: ['Théorèmes du parallélisme', 'Application'] },
                        { id: 'p_3', title: '3. Orthogonalité dans l\'espace', items: ['Définition', 'Propriétés', 'Exercices'] }
                    ]
                }
            ]
        }
    ];

    // الأجزاء الرسمية الثلاثة المكملة لدفتر النصوص (الجزء الأول، الثالث، والرابع — مطابق للملف الثاني)
    const OFFICIAL_PARTS_TEMPLATES = {
        startup: {
            ar: [
                {
                    id: 'part1_startup_ar',
                    semester: 's1',
                    order: 0,
                    title: 'الجزء الأول: انطلاق السنة الدراسية والتقويم التشخيصي',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'الإجراءات الافتتاحية لانطلاق الموسم الدراسي',
                            paragraphs: [
                                { id: 'p_1', title: '1) الالتحاق والتعاقد الديداكتيكي', items: ['الالتحاق بمقر العمل وتوقيع محضر الدخول', 'الاجتماعات التحضيرية ومجالس المؤسسة', 'استقبال التلاميذ وتقديم البرنامج السنوي', 'التعاقد الديداكتيكي وتحديد منهجية العمل'] }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'التقويم التشخيصي والدعم الاستدراكي',
                            paragraphs: [
                                { id: 'p_1', title: '1) تمرير وتصحيح رائز التقويم التشخيصي', items: ['تمرير رائز التقويم التشخيصي', 'تصحيح جماعي واستثمار نتائج الرائز', 'تفييء المتعلمين حسب مواطن التعثر'] },
                                { id: 'p_2', title: '2) حصص التذكير والدعم الوقائي', items: ['تذكير بالمكتسبات القبلية الأساسية', 'تمارين داعمة واستدراكية', 'ملاحظات عامة حول انطلاق الدروس'] }
                            ]
                        }
                    ]
                }
            ],
            fr: [
                {
                    id: 'part1_startup_fr',
                    semester: 's1',
                    order: 0,
                    title: 'Partie 1 : Rentrée scolaire et Évaluation diagnostique',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'Démarrage de l\'année scolaire',
                            paragraphs: [
                                { id: 'p_1', title: '1) Prise de service et contrat didactique', items: ['Prise de service et réunions préparatoires', 'Accueil des élèves et présentation du programme', 'Contrat didactique et méthodologie'] }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'Évaluation diagnostique et remédiation',
                            paragraphs: [
                                { id: 'p_1', title: '1) Test diagnostique et remédiation', items: ['Passation du test diagnostique', 'Correction et exploitation des résultats', 'Séances de rappel et soutien préventif'] }
                            ]
                        }
                    ]
                }
            ]
        },
        exams: {
            ar: [
                {
                    id: 'part3_exams_s1_ar',
                    semester: 's1',
                    order: 1,
                    title: 'المراقبة المستمرة — الأسدس الأول (الفروض والتقارير)',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'الفرض المحروس رقم 1 (الدورة الأولى)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 1', items: ['توزيع ومناقشة الفرض المنزلي رقم 1', 'إنجاز وتمرير الفرض المحروس رقم 1 (ساعتان)', 'تصحيح الفرض المحروس رقم 1 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'الفرض المحروس رقم 2 (الدورة الأولى)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 2', items: ['توزيع ومناقشة الفرض المنزلي رقم 2', 'إنجاز وتمرير الفرض المحروس رقم 2 (ساعتان)', 'تصحيح الفرض المحروس رقم 2 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        },
                        {
                            id: 'ax_3',
                            title: 'الفرض المحروس رقم 3 (الدورة الأولى)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 3', items: ['توزيع ومناقشة الفرض المنزلي رقم 3', 'إنجاز وتمرير الفرض المحروس رقم 3 (ساعتان)', 'تصحيح الفرض المحروس رقم 3 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        }
                    ]
                },
                {
                    id: 'part3_exams_s2_ar',
                    semester: 's2',
                    order: 2,
                    title: 'المراقبة المستمرة — الأسدس الثاني (الفروض والتقارير)',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'الفرض المحروس رقم 1 (الدورة الثانية)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 1', items: ['توزيع ومناقشة الفرض المنزلي رقم 1', 'إنجاز وتمرير الفرض المحروس رقم 1 (ساعتان)', 'تصحيح الفرض المحروس رقم 1 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'الفرض المحروس رقم 2 (الدورة الثانية)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 2', items: ['توزيع ومناقشة الفرض المنزلي رقم 2', 'إنجاز وتمرير الفرض المحروس رقم 2 (ساعتان)', 'تصحيح الفرض المحروس رقم 2 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        },
                        {
                            id: 'ax_3',
                            title: 'الفرض المحروس رقم 3 (الدورة الثانية)',
                            paragraphs: [
                                { id: 'p_1', title: 'محطات الفرض المحروس 3', items: ['توزيع ومناقشة الفرض المنزلي رقم 3', 'إنجاز وتمرير الفرض المحروس رقم 3 (ساعتان)', 'تصحيح الفرض المحروس رقم 3 وعناصر الإجابة', 'تقييم وإحصاء نقط الفرض وتقرير الفرض'] }
                            ]
                        }
                    ]
                }
            ],
            fr: [
                {
                    id: 'part3_exams_s1_fr',
                    semester: 's1',
                    order: 1,
                    title: 'Contrôle Continu — Semestre 1 (DS & Rapports)',
                    axes: [
                        { id: 'ax_1', title: 'Devoir Surveillé n° 1 (S1)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 1', items: ['Correction du Devoir Libre n° 1', 'Passation du Devoir Surveillé n° 1 (2h)', 'Correction du DS n° 1 et éléments de réponse', 'Analyse statistique et rapport du DS n° 1'] }] },
                        { id: 'ax_2', title: 'Devoir Surveillé n° 2 (S1)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 2', items: ['Correction du Devoir Libre n° 2', 'Passation du Devoir Surveillé n° 2 (2h)', 'Correction du DS n° 2 et éléments de réponse', 'Analyse statistique et rapport du DS n° 2'] }] },
                        { id: 'ax_3', title: 'Devoir Surveillé n° 3 (S1)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 3', items: ['Correction du Devoir Libre n° 3', 'Passation du Devoir Surveillé n° 3 (2h)', 'Correction du DS n° 3 et éléments de réponse', 'Analyse statistique et rapport du DS n° 3'] }] }
                    ]
                },
                {
                    id: 'part3_exams_s2_fr',
                    semester: 's2',
                    order: 2,
                    title: 'Contrôle Continu — Semestre 2 (DS & Rapports)',
                    axes: [
                        { id: 'ax_1', title: 'Devoir Surveillé n° 1 (S2)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 1', items: ['Correction du Devoir Libre n° 1', 'Passation du Devoir Surveillé n° 1 (2h)', 'Correction du DS n° 1 et éléments de réponse', 'Analyse statistique et rapport du DS n° 1'] }] },
                        { id: 'ax_2', title: 'Devoir Surveillé n° 2 (S2)', paragraphs: [{ id: 'p_1', title: 'Étapes du DS 2', items: ['Correction du Devoir Libre n° 2', 'Passation du Devoir Surveillé n° 2 (2h)', 'Correction du DS n° 2 et éléments de réponse', 'Analyse statistique et rapport du DS n° 2'] }] },
                        {
                            id: 'ax_3',
                            title: 'Devoir Surveillé n° 3 (S2)',
                            paragraphs: [{ id: 'p_1', title: 'Étapes du DS 3', items: ['Correction du Devoir Libre n° 3', 'Passation du Devoir Surveillé n° 3 (2h)', 'Correction du DS n° 3 et éléments de réponse', 'Analyse statistique et rapport du DS n° 3'] }]
                        }
                    ]
                }
            ]
        },
        annex: {
            ar: [
                {
                    id: 'part4_annex_ar',
                    semester: 's1',
                    order: 99,
                    title: 'الجزء الرابع: الملحق التربوي، الدعم، والأنشطة المندمجة',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'الدعم التربوي والمعالجة المركزة',
                            paragraphs: [
                                {
                                    id: 'p_1',
                                    title: '1) الدعم المندمج والاستدراكي',
                                    items: [
                                        'حصة دعم ومعالجة التعثرات بعد الفرض المحروس',
                                        'حصة دعم استدراكية خارج استعمال الزمن الرسمي',
                                        'دعم وتثبيت الكفايات الأساسية للفئة المتعثرة',
                                        'مراجعة مركزة وتحضير للامتحان الجهوي / الوطني'
                                    ]
                                }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'الأنشطة المندمجة والمباريات العلمية',
                            paragraphs: [
                                {
                                    id: 'p_1',
                                    title: '1) أولمبياد الرياضيات والنادي العلمي',
                                    items: [
                                        'تأطير التلاميذ المتفوقين لأولمبياد الرياضيات',
                                        'أنشطة النادي العلمي والرياضيات التطبيقية',
                                        'توظيف البرمجيات الرياضية (GeoGebra / LaTeX)'
                                    ]
                                }
                            ]
                        },
                        {
                            id: 'ax_3',
                            title: 'المجالس والتتبع الإداري والتربوي (المذكرة 155)',
                            paragraphs: [
                                {
                                    id: 'p_1',
                                    title: '1) المجالس والزيارات الصفية',
                                    items: [
                                        'اجتماع الفريق التربوي لمادة الرياضيات',
                                        'مجلس القسم وتحليل النتائج الدورية',
                                        'تتبع المراقبة الإدارية والزيارات التفتيشية'
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ],
            fr: [
                {
                    id: 'part4_annex_fr',
                    semester: 's1',
                    order: 99,
                    title: 'Partie 4 : Annexe pédagogique, Soutien et Activités intégrées',
                    axes: [
                        {
                            id: 'ax_1',
                            title: 'Soutien pédagogique et remédiation ciblée',
                            paragraphs: [
                                {
                                    id: 'p_1',
                                    title: '1) Soutien intégré et rattrapage',
                                    items: [
                                        'Séance de soutien et remédiation post-DS',
                                        'Séance de rattrapage hors emploi du temps officiel',
                                        'Consolidation des compétences de base',
                                        'Révision ciblée et préparation à l\'examen régional / national'
                                    ]
                                }
                            ]
                        },
                        {
                            id: 'ax_2',
                            title: 'Activités intégrées et olympiades',
                            paragraphs: [
                                {
                                    id: 'p_1',
                                    title: '1) Olympiades de mathématiques et club scientifique',
                                    items: [
                                        'Encadrement des élèves aux olympiades de mathématiques',
                                        'Activités du club scientifique',
                                        'Utilisation des outils numériques (GeoGebra / LaTeX)'
                                    ]
                                }
                            ]
                        },
                        {
                            id: 'ax_3',
                            title: 'Conseils et suivi administratif (Note 155)',
                            paragraphs: [
                                {
                                    id: 'p_1',
                                    title: '1) Conseils et visites pédagogiques',
                                    items: [
                                        'Réunion de coordination de l\'équipe pédagogique',
                                        'Conseil de classe et analyse des résultats',
                                        'Suivi administratif et visites d\'inspection'
                                    ]
                                }
                            ]
                        }
                    ]
                }
            ]
        }
    };

    // =========================================================================
    // 2. مولّد الهيكل الرباعي المطور لكافة المستويات والمسالك (12 مسلكاً — عربي وفرنسي BIOF)
    // =========================================================================
    const _generatedSyllabusCache = {};

    const MATH_AR_TO_FR_PHRASES = [
        ['تذكير بالنهايات والاشتقاق ودراسة الدوال الحدودية والجذرية', 'Rappels sur les limites, la dérivation et l\'étude des fonctions polynômes et rationnelles'],
        ['معادلة المماس، إشارة المشتقة، جدول التغيرات، والتمثيل المبياني', 'Équation de la tangente, signe de la dérivée, tableau de variations et représentation graphique'],
        ['تعريف وخاصيات الدالة ln والمعادلات والمتراجحات اللوغاريتمية', 'Définition et propriétés de la fonction ln, équations et inéquations logarithmiques'],
        ['النهايات الاعتيادية ومشتقة الدالة ln∘u ودراسة دوال لوغاريتمية', 'Limites usuelles, dérivée de ln∘u et étude de fonctions logarithmiques'],
        ['تعريف وخاصيات الدالة exp والمعادلات والمتراجحات الأسية', 'Définition et propriétés de la fonction exp, équations et inéquations exponentielles'],
        ['النهايات الاعتيادية ومشتقة e^{u(x)} ودراسة وتمثيل دوال أسية', 'Limites usuelles, dérivée de exp(u) et étude de fonctions exponentielles'],
        ['احتمال حدث، تساوي الاحتمالات، والعمليات على الأحداث', 'Probabilité d\'un événement, équiprobabilité et opérations sur les événements'],
        ['الاحتمال الشرطي، استقلالية حدثين، والمتغير العشوائي', 'Probabilité conditionnelle, indépendance et variable aléatoire'],
        ['العمليات المنطقية: النفي، العطف، الفصل، الاستلزام والتكافؤ', 'Opérations logiques : négation, conjonction, disjonction, implication et équivalence'],
        ['الاستدلال بفصل الحالات والمثال المضاد', 'Raisonnement par disjonction des cas et par contre-exemple'],
        ['تطبيقات التصغير والتكبير والسلم الهندسي والنسب المئوية', 'Applications de réduction, agrandissement, échelle géométrique et pourcentages'],
        ['المميز Δ، جدول الإشارة، وحل نظمتي معادلتين خطيتين', 'Discriminant Δ, tableau de signes et résolution de systèmes linéaires'],
        ['التمثيل المبياني، القيم القصوى والدنيا، ومعدل التغير', 'Représentation graphique, extremums et taux de variation'],
        ['تمثيل الشلجم والهذلول والحل المبياني للمعادلات والمتراجحات', 'Représentation de la parabole et de l\'hyperbole et résolution graphique'],
        ['الأساس، صيغة الحد العام، ومجموع حدود متتابعة', 'Raison, terme général et somme de termes consécutifs'],
        ['استثمار المتتاليات في الأنماط الهندسية والإنشاءات', 'Exploitation des suites dans les motifs géométriques et constructions'],
        ['استقامية النقط، التوازي والتعامد، والمسافة', 'Alignement des points, parallélisme, orthogonalité et distance'],
        ['الإزاحة، التحاكي، التماثل، والدوران وتوظيفها في الزخرفة والتصميم', 'Translation, homothétie, symétrie et rotation appliquées au design'],
        ['العمليات على النهايات وإزالة الأشكال غير المحددة البسيطة', 'Opérations sur les limites et levée des formes indéterminées'],
        ['تفسير النهايات هندسياً باستنتاج المقاربات', 'Interprétation géométrique des limites et asymptotes'],
        ['التأويل الهندسي للعدد المشتق وإنشاء المماس', 'Interprétation géométrique du nombre dérivé et construction de la tangente'],
        ['مشتقات الدوال الحدودية والمتخاطة وجدول التغيرات', 'Dérivées des fonctions polynômes et homographiques et tableau de variations'],
        ['مركز ومحور التماثل والمقاربات', 'Centre et axe de symétrie et asymptotes'],
        ['رسم المنحنيات انطلاقاً من جدول التغيرات ونقط التقاطع', 'Tracé des courbes à partir du tableau de variations et points d\'intersection'],
        ['تمثيل المكعب والهرم والأسطوانة والموشور وتوازي وتقاطع المستويات', 'Représentation en perspective du cube, pyramide, cylindre et positions relatives'],
        ['حساب مساحات وحجوم المجسمات الاعتيادية وتطبيقاتها الفنية', 'Calcul des aires et volumes des solides usuels et applications artistiques'],
        ['حساب عدد الإمكانيات في الوضعيات المتسلسلة', 'Dénombrement des possibilités dans des situations séquentielles'],
        ['السحب بالتتابع بإحلال وبدون إحلال والسحب في آن واحد', 'Tirages successifs avec ou sans remise et tirage simultané'],
        ['شجرة الاحتمالات، صيغة الاحتمالات الكلية، والمتغير العشوائي', 'Arbre pondéré, formule des probabilités totales et variable aléatoire'],
        ['حساب المشتقات الاعتيادية وتحديد الفروع اللانهائية', 'Calcul des dérivées usuelles et détermination des branches infinies'],
        ['دراسة الرتابة والمطاريف وإنشاء المنحنى (Cf)', 'Étude de la monotonie, extremums et tracé de la courbe (Cf)'],
        ['نهايات التزايد المقارن وجدول التغيرات وإنشاء المنحنى المبياني', 'Limites de croissance comparée, tableau de variations et tracé graphique']
    ];

    const MATH_AR_TO_FR_TERMS = [
        ['المجموعات العددية', 'Ensembles de nombres'],
        ['الحساب المتجهي', 'Calcul vectoriel'],
        ['الإسقاط في المستوى', 'Projection dans le plan'],
        ['الترتيب في المجموعة', 'Ordre dans'],
        ['الترتيب والمجالات', 'Ordre et intervalles'],
        ['القيمة المطلقة', 'Valeur absolue'],
        ['التقريبات العشرية', 'Approximations décimales'],
        ['الحدوديات', 'Polynômes'],
        ['القسمة الإقليدية', 'Division euclidienne'],
        ['المعادلات والمتراجحات', 'Équations et inéquations'],
        ['النظمات', 'Systèmes linéaires'],
        ['المستقيم في المستوى', 'Droite dans le plan'],
        ['معادلة ديكارتية', 'Équation cartésienne'],
        ['تمثيل بارامتري', 'Représentation paramétrique'],
        ['الحساب المثلثي', 'Calcul trigonométrique'],
        ['الدائرة المثلثية', 'Cercle trigonométrique'],
        ['الأفصول المنحني', 'Abscisse curviligne'],
        ['النسب المثلثية', 'Rapports trigonométriques'],
        ['عموميات حول الدوال', 'Généralités sur les fonctions'],
        ['مجموعة التعريف', 'Ensemble de définition'],
        ['الزوجية والدورية', 'Parité et périodicité'],
        ['الزوجية', 'Parité'],
        ['رتابة دالة', 'Monotonie d\'une fonction'],
        ['تغيرات دالة', 'Variations d\'une fonction'],
        ['معدل التغير', 'Taux de variation'],
        ['القيم القصوى والدنيا', 'Valeurs maximales et minimales'],
        ['المطاريف', 'Extremums'],
        ['الشلجم', 'Parabole'],
        ['الهذلول', 'Hyperbole'],
        ['التحويلات الاعتيادية', 'Transformations usuelles'],
        ['التحويلات الهندسية', 'Transformations géométriques'],
        ['الإزاحة', 'Translation'],
        ['التحاكي', 'Homothétie'],
        ['الدوران', 'Rotation'],
        ['التماثل المحوري', 'Symétrie axiale'],
        ['التماثل المركزي', 'Symétrie centrale'],
        ['الجداء السلمي', 'Produit scalaire'],
        ['مبرهنة الكاشي', 'Théorème d\'Al-Kashi'],
        ['مبرهنة المتوسط', 'Théorème de la médiane'],
        ['الهندسة الفضائية', 'Géométrie dans l\'espace'],
        ['الأوضاع النسبية', 'Positions relatives'],
        ['التوازي والتعامد', 'Parallélisme et orthogonalité'],
        ['المساحات والحجوم', 'Aires et volumes'],
        ['الإحصاء', 'Statistiques'],
        ['الحصيص المتراكم', 'Effectif cumulé'],
        ['التردد المتراكم', 'Fréquence cumulée'],
        ['المعدل الحسابي', 'Moyenne arithmétique'],
        ['القيمة الوسطية', 'Médiane'],
        ['المنوال', 'Mode'],
        ['المغايرة', 'Variance'],
        ['الانحراف الطرازي', 'Écart-type'],
        ['مبادئ في المنطق', 'Notions de logique'],
        ['العبارات', 'Propositions'],
        ['العبارة', 'Proposition'],
        ['الدالة العبارية', 'Fonction propositionnelle'],
        ['الدوال العبارية', 'Fonctions propositionnelles'],
        ['المكممات', 'Quantificateurs'],
        ['العمليات المنطقية', 'Opérations logiques'],
        ['الاستلزام', 'Implication'],
        ['التكافؤ', 'Équivalence'],
        ['أنماط الاستدلال', 'Types de raisonnement'],
        ['الاستدلال بالترجع', 'Raisonnement par récurrence'],
        ['الاستدلال بالخلف', 'Raisonnement par l\'absurde'],
        ['الاستدلال بفصل الحالات', 'Disjonction des cas'],
        ['المثال المضاد', 'Contre-exemple'],
        ['الاستلزام المضاد للعكس', 'Contraposée'],
        ['المجموعات والتطبيقات', 'Ensembles et applications'],
        ['التباين', 'Injectivité'],
        ['الشمول', 'Surjectivité'],
        ['التقابل', 'Bijectivité'],
        ['المرجح في المستوى', 'Barycentre dans le plan'],
        ['خاصية التجميعية', 'Propriété d\'associativité'],
        ['تحليلاتية الجداء السلمي', 'Produit scalaire analytique'],
        ['معادلة الدائرة', 'Équation du cercle'],
        ['المتتاليات العددية', 'Suites numériques'],
        ['المتتالية الحسابية', 'Suite arithmétique'],
        ['المتتالية الهندسية', 'Suite géométrique'],
        ['المتتاليات الحسابية والهندسية', 'Suites arithmétiques et géométriques'],
        ['المتتاليات المكفوفة', 'Suites bornées'],
        ['المتتاليات الترجعية', 'Suites récurrentes'],
        ['مصاديق التقارب', 'Critères de convergence'],
        ['نهاية متتالية', 'Limite d\'une suite'],
        ['نهاية دالة عددية', 'Limite d\'une fonction numérique'],
        ['النهايات والاتصال', 'Limites et continuité'],
        ['الاتصال في نقطة', 'Continuité en un point'],
        ['الاتصال على مجال', 'Continuité sur un intervalle'],
        ['مبرهنة القيم الوسيطية', 'Théorème des valeurs intermédiaires (TVI)'],
        ['الدالة العكسية', 'Fonction réciproque'],
        ['الجذر من الرتبة', 'Racine n-ième'],
        ['الاشتقاق ودراسة الدوال', 'Dérivation et étude des fonctions'],
        ['قابلية الاشتقاق', 'Dérivabilité'],
        ['العدد المشتق', 'Nombre dérivé'],
        ['معادلة المماس', 'Équation de la tangente'],
        ['الدالة المشتقة', 'Fonction dérivée'],
        ['مبرهنة رول', 'Théorème de Rolle'],
        ['التزايدات المنتهية', 'Accroissements finis (TAF)'],
        ['جدول التغيرات', 'Tableau de variations'],
        ['الفروع اللانهائية', 'Branches infinies'],
        ['المقاربات', 'Asymptotes'],
        ['نقط الانعطاف', 'Points d\'inflexion'],
        ['التقعر', 'Concavité'],
        ['التمثيل المبياني', 'Représentation graphique'],
        ['الإنشاء المبياني', 'Construction graphique'],
        ['الدوال الأصلية', 'Fonctions primitives'],
        ['الدالة الأصلية', 'Fonction primitive'],
        ['الدالة اللوغاريتمية النبيرية', 'Fonction logarithme népérien'],
        ['الدوال اللوغاريتمية', 'Fonctions logarithmes'],
        ['الدالة الأسية النبيرية', 'Fonction exponentielle népérienne'],
        ['الدوال الأسية', 'Fonctions exponentielles'],
        ['الأعداد العقدية', 'Nombres complexes'],
        ['الشكل الجبري', 'Forme algébrique'],
        ['الشكل المثلثي', 'Forme trigonométrique'],
        ['الترميز الأسي', 'Notation exponentielle'],
        ['المرافق والمعيار والعمدة', 'Conjugué, module et argument'],
        ['صيغة موافر', 'Formule de Moivre'],
        ['صيغتا أولير', 'Formules d\'Euler'],
        ['الجذور النونية', 'Racines n-ièmes'],
        ['المعادلات التفاضلية', 'Équations différentielles'],
        ['الحساب التكاملي', 'Calcul intégral'],
        ['المكاملة بالأجزاء', 'Intégration par parties'],
        ['المكاملة بتغيير المتغير', 'Intégration par changement de variable'],
        ['علاقة شال', 'Relation de Chasles'],
        ['القيمة المتوسطة', 'Valeur moyenne'],
        ['حساب المساحات والحجوم', 'Calcul d\'aires et de volumes'],
        ['الجداء المتجهي', 'Produit vectoriel'],
        ['الفلكة', 'Sphère'],
        ['التعداد', 'Dénombrement'],
        ['المبدأ الأساسي للتعداد', 'Principe fondamental du dénombrement'],
        ['شجرة الاختيارات', 'Arbre des choix'],
        ['الترتيبات', 'Arrangements'],
        ['التبديلات', 'Permutations'],
        ['التأليفات', 'Combinaisons'],
        ['حساب الاحتمالات', 'Calcul des probabilités'],
        ['الاحتمال الشرطي', 'Probabilité conditionnelle'],
        ['شجرة الاحتمالات', 'Arbre de probabilités'],
        ['صيغة الاحتمالات الكلية', 'Formule des probabilités totales'],
        ['استقلالية حدثين', 'Indépendance de deux événements'],
        ['المتغير العشوائي', 'Variable aléatoire'],
        ['المتغيرات العشوائية', 'Variables aléatoires'],
        ['الأمل الرياضي', 'Espérance mathématique'],
        ['القانون الحدي', 'Loi binomiale'],
        ['الحسابيات في', 'Arithmétique dans'],
        ['الموافقة بترديد', 'Congruence modulo'],
        ['الأعداد الأولية', 'Nombres premiers'],
        ['القاسم المشترك الأكبر', 'PGCD'],
        ['المضاعف المشترك الأصغر', 'PPCM'],
        ['مبرهنة بيزو', 'Théorème de Bézout'],
        ['مبرهنة غوص', 'Théorème de Gauss'],
        ['مبرهنة فيرما', 'Théorème de Fermat'],
        ['البنيات الجبرية', 'Structures algébriques'],
        ['قانون التركيب الداخلي', 'Loi de composition interne'],
        ['الزمرة', 'Groupe'],
        ['الحلقة', 'Anneau'],
        ['الجسم', 'Corps'],
        ['الفضاءات المتجهية', 'Espaces vectoriels'],
        ['المصفوفات', 'Matrices'],
        ['العمليات على المصفوفات', 'Opérations sur les matrices'],
        ['محددة مصفوفة', 'Déterminant d\'une matrice'],
        ['مقلوب مصفوفة', 'Inverse d\'une matrice'],
        ['الرياضيات المالية', 'Mathématiques financières'],
        ['الفوائد البسيطة', 'Intérêts simples'],
        ['الفوائد المركبة', 'Intérêts composés'],
        ['الدفعات', 'Annuités'],
        ['استهلاك القروض', 'Amortissement des emprunts'],
        ['الكلفة الكلية والحدية', 'Coût total et coût marginal'],
        ['الربح الأقصى', 'Profit maximal'],
        ['فائض المستهلك وفائض المنتج', 'Surplus du consommateur et du producteur'],
        ['التناسبية', 'Proportionnalité'],
        ['النسب المئوية', 'Pourcentages'],
        ['التمثيل بالمنظور', 'Représentation en perspective'],
        ['الدالة المكبورة', 'Fonction majorée'],
        ['الدوال المكبورة', 'Fonctions majorées, minorées et bornées'],
        ['المصغورة', 'minorée'],
        ['المحدودة', 'bornée'],
        ['مقارنة دالتين', 'Comparaison de deux fonctions'],
        ['الوضع النسبي', 'Position relative de deux courbes'],
        ['صورة مجال', 'Image d\'un intervalle'],
        ['مركب دالتين', 'Composée de deux fonctions'],
        ['الدوال المرجعية', 'Fonctions de référence'],
        ['الدالتين المرجعيتين', 'Fonctions de référence'],
        ['الدوال الدورية', 'Fonctions périodiques'],
        ['مرجح نقطتين', 'Barycentre de deux points pondérés'],
        ['الخاصية المميزة', 'Propriété caractéristique'],
        ['إحداثيات المرجح', 'Coordonnées du barycentre'],
        ['مجموعات النقط', 'Ensemble de points dans le plan'],
        ['الصيغة التحليلية للجداء السلمي', 'Expression analytique du produit scalaire'],
        ['المتجهة المنظمية', 'Vecteur normal'],
        ['متجهة منظمية', 'Vecteur normal'],
        ['مسافة نقطة عن مستقيم', 'Distance d\'un point à une droite'],
        ['مسافة نقطة عن مستوى', 'Distance d\'un point à un plan'],
        ['المتتالية المكبورة', 'Suite majorée, minorée et bornée'],
        ['رتابة متتالية', 'Monotonie d\'une suite'],
        ['المتتاليات الحسابية', 'Suites arithmétiques'],
        ['المتتاليات الهندسية', 'Suites géométriques'],
        ['الحد العام', 'Terme général'],
        ['مجموع حدود متتابعة', 'Somme de termes consécutifs'],
        ['صيغ التحويل', 'Formules de transformation trigonométrique'],
        ['صيغ الجمع والتحويل', 'Formules d\'addition et de transformation'],
        ['تحويل جداء إلى مجموع', 'Transformation de produits en sommes'],
        ['تحويل الجداء إلى مجموع', 'Transformation de produits en sommes'],
        ['خاصيات الحفاظ', 'Propriétés de conservation'],
        ['مركب دورانين', 'Composée de deux rotations'],
        ['صور الأشكال الهندسية', 'Images des figures géométriques usuelles'],
        ['النهاية المنتهية واللانهائية', 'Limite finie et limite infinie'],
        ['النهايات عند عدد', 'Limites en un point et à l\'infini'],
        ['النهاية على اليمين واليسار', 'Limite à droite et à gauche'],
        ['النهاية على اليمين وعلى اليسار', 'Limite à droite et à gauche'],
        ['العمليات على النهايات', 'Opérations sur les limites'],
        ['الأشكال غير المحددة', 'Formes indéterminées'],
        ['النهايات والترتيب', 'Limites et ordre (théorème des gendarmes)'],
        ['النهايات المثلثية', 'Limites trigonométriques usuelles'],
        ['المشتقة الثانية', 'Dérivée seconde'],
        ['عناصر تماثل منحنى', 'Éléments de symétrie d\'une courbe'],
        ['عناصر التماثل', 'Éléments de symétrie'],
        ['محور التماثل', 'Axe de symétrie'],
        ['مركز التماثل', 'Centre de symétrie'],
        ['المعلم في الفضاء', 'Repère dans l\'espace et coordonnées'],
        ['المعلم في المستوى', 'Repère dans le plan et coordonnées'],
        ['محددة ثلاث متجهات', 'Déterminant de trois vecteurs (coplanarité)'],
        ['محددة متجهتين', 'Déterminant de deux vecteurs (colinéarité)'],
        ['شرط استقامية متجهتين', 'Condition de colinéarité de deux vecteurs'],
        ['التمثيل البارامتري لمستقيم', 'Représentation paramétrique d\'une droite'],
        ['المعادلة الديكارتية لمستوى', 'Équation cartésienne d\'un plan'],
        ['معادلة مستقيم', 'Équation d\'une droite'],
        ['الدراسة التحليلية للفلكة', 'Étude analytique de la sphère'],
        ['المتتاليات المتجاورة', 'Suites adjacentes'],
        ['مبرهنة التقارب المشترك', 'Convergence des suites adjacentes'],
        ['توظيف IAF', 'Application de l\'inégalité des accroissements finis (IAF)'],
        ['متفاوتة التزايدات المنتهية', 'Inégalité des accroissements finis (IAF)'],
        ['التضمن، التقاطع، الاتحاد', 'Inclusion, intersection, réunion et complémentaire'],
        ['مجموعة أجزاء مجموعة', 'Ensemble des parties P(E)'],
        ['الجداء الديكارتي', 'Produit cartésien'],
        ['الصورة المباشرة والصورة العكسية', 'Image directe et image réciproque'],
        ['الصورة المباشرة', 'Image directe et image réciproque'],
        ['قصور وتمديد تطبيق', 'Restriction et prolongement d\'une application'],
        ['مركب تطبيقين', 'Composée de deux applications'],
        ['التطبيق العكسي', 'Application réciproque'],
        ['مفهوم النهاية بالتعريف المكمم', 'Définition quantifiée de la limite'],
        ['النهايات الاعتيادية', 'Limites usuelles'],
        ['التزايد المقارن', 'Croissances comparées'],
        ['دالة اللوغاريتم النبيري', 'Fonction logarithme népérien (ln)'],
        ['الدالة ln', 'Fonction logarithme népérien (ln)'],
        ['اللوغاريتم العشري', 'Logarithme décimal (log)'],
        ['الدالة الأسية للأساس a', 'Fonction exponentielle de base a'],
        ['الدالة exp', 'Fonction exponentielle (exp)'],
        ['مشتقة exp∘u', 'Dérivée de exp(u)'],
        ['مشتقة ln∘u', 'Dérivée de ln(u)'],
        ['مشتقة ln∘|u|', 'Dérivée de ln|u|'],
        ['دوال القوى', 'Fonctions puissances'],
        ['الدوال المعرفة بتكامل', 'Fonctions définies par une intégrale'],
        ['مجموع ريمان', 'Sommes de Riemann'],
        ['المتتاليات التكاملية', 'Suites définies par une intégrale'],
        ['المعادلات من الدرجة الثانية', 'Équations du second degré'],
        ['معادلات ومتراجحات من الدرجة الأولى', 'Équations et inéquations du premier degré'],
        ['نظمة معادلتين', 'Système de deux équations du premier degré'],
        ['نظمات معادلتين', 'Systèmes d\'équations linéaires'],
        ['حل نظمتي معادلتين خطيتين', 'Résolution de systèmes de deux équations linéaires'],
        ['البرمجة الخطية', 'Programmation linéaire'],
        ['ترييض المسائل', 'Mise en équation de problèmes'],
        ['التمثيل العقدي للتحويلات', 'Écriture complexe des transformations'],
        ['استقلالية الأحداث', 'Indépendance des événements'],
        ['تكرار التجارب المستقلة', 'Épreuves indépendantes répétées (Bernoulli)'],
        ['فرضية تساوي الاحتمالات', 'Hypothèse d\'équiprobabilité'],
        ['احتمال حدث', 'Probabilité d\'un événement'],
        ['وسيطات الوضع ووسيطات التشتت', 'Paramètres de position et de dispersion'],
        ['التمثيلات المبيانية', 'Représentations graphiques statistiques'],
        ['تنظيم المعطيات', 'Organisation des données statistiques'],
        ['الحصيصات والترددات', 'Effectifs et fréquences'],
        ['الحل المبياني للمعادلات', 'Résolution graphique d\'équations et d\'inéquations'],
        ['دالة حدودية', 'Fonction polynôme'],
        ['دالة متخاطة', 'Fonction homographique'],
        ['الدوال الحدودية والمتخاطة', 'Fonctions polynômes et homographiques'],
        ['الدراسة الشاملة لدالة', 'Plan d\'étude complète d\'une fonction'],
        ['دراسة الدوال', 'Étude et représentation de fonctions'],
        ['دراسة وتمثيل الدوال', 'Étude et représentation graphique de fonctions'],
        ['القوى، الجذور المربعة، والمتطابقات الهامة', 'Puissances, racines carrées et identités remarquables'],
        ['الاستدلال المباشر', 'Raisonnement direct'],
        ['جدول الحقيقة', 'Table de vérité'],
        ['قوانين مورغان', 'Lois de De Morgan'],
        ['المكمم الكوني والوجودي', 'Quantificateurs universel (∀) et existentiel (∃)'],
        ['القسمة في Z', 'Divisibilité dans Z'],
        ['خوارزمية إقليدس', 'Algorithme d\'Euclide'],
        ['التفكيك إلى جداء عوامل أولية', 'Décomposition en produit de facteurs premiers'],
        ['التفكيك لوحدانية العوامل الأولية', 'Décomposition en produit de facteurs premiers'],
        ['التفكيك الأولي', 'Décomposition en facteurs premiers'],
        ['نظم العد', 'Systèmes de numération'],
        ['طريقة التفرع الثنائي', 'Méthode de dichotomie'],
        ['وحدانية الحلول', 'Existence et unicité des solutions'],
        ['وحدانية حل المعادلة', 'Existence et unicité de la solution'],
        ['وحدانية النهاية', 'Unicité de la limite'],
        ['دالة الجذر من الرتبة n', 'Fonction racine n-ième'],
        ['خاصيات الجذر النوني', 'Propriétés de la racine n-ième'],
        ['دالة Arctan', 'Fonction Arctan'],
        ['التشاكل', 'Morphisme de structures'],
        ['تشاكل بنيات جبرية', 'Morphisme de structures algébriques'],
        ['الجزء المستقر', 'Partie stable'],
        ['المماثل', 'Élément symétrique et élément neutre'],
        ['التجميعية', 'Associativité et commutativité'],
        ['عموميات حول المتتاليات', 'Généralités sur les suites (monotonie et suites bornées)'],
        ['تطبيقات عددية وهندسية للمتتاليات', 'Applications numériques et géométriques des suites'],
        ['قواعد الحساب الجبري', 'Règles du calcul algébrique'],
        ['تبسيط التعابير العددية', 'Simplification d\'expressions numériques'],
        ['الكتابة العلمية', 'Écriture scientifique'],
        ['مقارنة عددين', 'Comparaison de deux nombres réels'],
        ['تقاطع واتحاد المجالات', 'Intersection et réunion d\'intervalles'],
        ['التأطيرات البسيطة', 'Encadrements usuels'],
        ['تطبيقات في التأطير', 'Applications à l\'encadrement'],
        ['تأطير النهاية', 'Encadrement de la limite'],
        ['تأطير تكامل', 'Encadrement d\'une intégrale'],
        ['حساب نسب الزيادة والتخفيض', 'Calcul des taux d\'augmentation et de réduction'],
        ['النسبة المئوية للزيادة والتخفيض', 'Pourcentages d\'augmentation et de réduction'],
        ['المعامل الضربي', 'Coefficient multiplicateur'],
        ['السعر الأصلي', 'Prix initial'],
        ['السعر بعد الزيادة أو التخفيض', 'Prix après augmentation ou réduction'],
        ['الأسعار في المعاملات الاقتصادية', 'Calcul des prix dans les transactions économiques'],
        ['تطبيقات في المعاملات اليومية', 'Applications aux transactions courantes'],
        ['جدول إشارة الحدانية', 'Tableau de signes du binôme'],
        ['جدول إشارة ثلاثية الحدود', 'Tableau de signes du trinôme du second degré'],
        ['إشارة ثلاثية الحدود', 'Factorisation et signe du trinôme'],
        ['جدول الإشارة', 'Tableau de signes'],
        ['طريقة المميز', 'Méthode du discriminant Δ'],
        ['المميز', 'Discriminant Δ et résolution'],
        ['حل المتراجحات', 'Résolution d\'inéquations'],
        ['المتراجحات الأسية', 'Inéquations exponentielles'],
        ['المتراجحات المثلثية', 'Inéquations trigonométriques'],
        ['المتراجحات مبيانياً', 'Résolution graphique d\'inéquations'],
        ['تحديد مجموعة الحلول', 'Détermination de l\'ensemble des solutions'],
        ['منطقة الحلول مبيانياً', 'Détermination graphique de la région des solutions'],
        ['طريقة التعويض', 'Méthode de substitution'],
        ['الحل الجبري بالتعويض', 'Résolution algébrique par substitution'],
        ['التأليفة الخطية', 'Méthode de combinaison linéaire'],
        ['طريقة المحددة', 'Méthode du déterminant (formules de Cramer)'],
        ['المتسلسلات الإحصائية', 'Séries statistiques par valeurs et par classes'],
        ['الترددات المتجمعة', 'Fréquences cumulées'],
        ['المخطط بالأعمدة', 'Diagramme en barres (histogramme)'],
        ['المخطط العصوي', 'Diagramme en bâtons'],
        ['المضلع الإحصائي', 'Polygone statistique'],
        ['المخطط القطاعي', 'Diagramme circulaire (sectoriel)'],
        ['إحداثيات متجهة ومنتصف قطعة', 'Coordonnées d\'un vecteur et du milieu d\'un segment'],
        ['صيغ الإحداثيات', 'Formules des coordonnées dans le repère'],
        ['المسافة بين نقطتين', 'Distance entre deux points dans un repère orthonormé'],
        ['استقامية ثلاث نقط', 'Alignement de trois points'],
        ['استقامية النقط', 'Alignement des points'],
        ['استقامية وتداور أربع نقط', 'Alignement et cocyclicité de quatre points'],
        ['توازي مستقيمين', 'Parallélisme de deux droites'],
        ['توازي وتقاطع مستقيمين', 'Parallélisme et intersection de deux droites'],
        ['تقاطع وتوازي وتعامد مستقيمين', 'Intersection, parallélisme et orthogonalité de deux droites'],
        ['تعامد مستقيمين', 'Orthogonalité de deux droites'],
        ['تعامد المستقيمات', 'Orthogonalité de droites'],
        ['تعامد مستويين', 'Orthogonalité de deux plans'],
        ['توازي مستقيم ومستوى', 'Parallélisme d\'une droite et d\'un plan'],
        ['مستقيم ومستوى', 'Positions relatives d\'une droite et d\'un plan'],
        ['مستويين تحليلياً', 'Étude analytique des positions relatives de deux plans'],
        ['تقاطع المستويات', 'Intersection de plans dans l\'espace'],
        ['تحديد الميل والأرتوب عند الأصل', 'Coefficient directeur et ordonnée à l\'origine'],
        ['الصورة والسابق', 'Image et antécédent par une fonction'],
        ['نقط تقاطع منحنيين', 'Points d\'intersection de deux courbes'],
        ['نقط التقاطع مع المحورين', 'Points d\'intersection avec les axes du repère'],
        ['مبيانياً', 'Résolution et interprétation graphique'],
        ['الدالة الفردية', 'Fonction impaire'],
        ['تماثل المنحنى', 'Symétrie de la courbe représentative'],
        ['البراهين الجبرية على تماثل المنحنى', 'Démonstrations algébriques des éléments de symétrie'],
        ['توظيفها في اختصار الدراسة', 'Réduction du domaine d\'étude par symétrie ou périodicité'],
        ['تحديد الدور', 'Détermination de la période et réduction du domaine d\'étude'],
        ['حساب النهايات', 'Calcul des limites aux bornes'],
        ['نهايات الدوال', 'Limites des fonctions numériques'],
        ['اللا جذرية عند نقطة', 'Limites des fonctions irrationnelles en un point et à l\'infini'],
        ['مبرهنات الترتيب', 'Théorèmes de comparaison et d\'encadrement'],
        ['مبرهنة الدركيين', 'Théorème des gendarmes (encadrement)'],
        ['تقنيات التعميل والمرافق', 'Techniques de factorisation et d\'expression conjuguée'],
        ['اتصال الدوال الاعتيادية', 'Continuité des fonctions usuelles'],
        ['اتصال واشتقاق', 'Continuité et dérivabilité'],
        ['الاتصال والنهايات', 'Continuité et limites'],
        ['الاتصال والاشتقاق', 'Continuité et dérivation'],
        ['الاشتقاق وتطبيقاته', 'Dérivation et ses applications'],
        ['الاشتقاق على اليمين واليسار', 'Dérivabilité à droite et à gauche'],
        ['الاشتقاق', 'Dérivation'],
        ['النهايات', 'Limites'],
        ['نصف المماس', 'Demi-tangente et interprétation géométrique'],
        ['التأويل الهندسي', 'Interprétation géométrique du nombre dérivé'],
        ['إنشاء المماس', 'Construction géométrique de la tangente'],
        ['حساب المشتقات', 'Calcul des fonctions dérivées'],
        ['حساب المشتقة', 'Calcul de la fonction dérivée'],
        ['مشتقات الدوال', 'Dérivées des fonctions usuelles et composées'],
        ['المشتقة النونية', 'Dérivée n-ième et dérivées successives'],
        ['مشتقة', 'Dérivée de fonction'],
        ['إشارة المشتقة', 'Signe de la dérivée et sens de variation'],
        ['تقعر المنحنى', 'Concavité de la courbe et points d\'inflexion'],
        ['دراسة تقعر المنحنى', 'Étude de la concavité de la courbe (Cf)'],
        ['إثبات المتفاوتات', 'Démonstration d\'inégalités à l\'aide de la dérivation'],
        ['الاستمثال', 'Problèmes d\'optimisation'],
        ['المقارب الأفقي', 'Asymptotes horizontale et verticale'],
        ['المقاربين الأفقي والعمودي', 'Asymptotes horizontale et verticale'],
        ['المقارب المائل', 'Asymptote oblique'],
        ['إنشاء المنحنى', 'Construction de la courbe représentative (Cf)'],
        ['الإنشاء الهندسي المتقن للمنحنى', 'Construction géométrique précise de la courbe'],
        ['إنشاء منحنيات', 'Construction des courbes de fonctions'],
        ['تمثيل دوال', 'Représentation graphique de fonctions'],
        ['دراسة وتمثيل دوال', 'Étude et représentation graphique de fonctions'],
        ['دراسة دوال', 'Étude complète de fonctions'],
        ['المناقشة المبيانية', 'Discussion graphique des solutions d\'une équation'],
        ['مناقشة حلول المعادلة', 'Discussion graphique suivant les valeurs du paramètre m'],
        ['جدول تغيرات ومطاريف دالة', 'Tableau de variations et extremums d\'une fonction'],
        ['الكلفة الحدية', 'Modélisation du coût marginal et du coût total'],
        ['دالة الكلفة والربح', 'Fonctions de coût, revenu et profit'],
        ['ربحاً أقصى', 'Quantité de production maximisant le profit'],
        ['المسائل الاقتصادية', 'Modélisation et résolution de problèmes économiques'],
        ['تطبيقاته الاقتصادية', 'Applications économiques et financières'],
        ['تطبيقاتها الاقتصادية', 'Applications économiques et de gestion'],
        ['متتالية هندسية مساعدة', 'Exploitation d\'une suite géométrique auxiliaire'],
        ['المتتالية المساعدة الهندسية', 'Suite géométrique auxiliaire pour le terme général et la limite'],
        ['التوظيفات المالية', 'Modélisation des placements financiers'],
        ['مدة التوظيف المالي', 'Détermination de la durée de placement financier'],
        ['الفائدة البسيطة والمركبة', 'Intérêts simples et intérêts composés'],
        ['وجود دالة أصلية', 'Existence et détermination de fonctions primitives'],
        ['شرطاً بدئياً', 'Primitive vérifiant une condition initiale'],
        ['القواعد الجبرية', 'Propriétés et règles de calcul algébrique'],
        ['الخاصية الجبرية المميزة', 'Propriété algébrique fondamentale du logarithme et nombre e'],
        ['قواعد الحساب على', 'Règles de calcul algébrique sur l\'exponentielle'],
        ['الترميز', 'Notation et propriétés fondamentales'],
        ['النمو الأسي', 'Modèles de croissance exponentielle'],
        ['حساب التكاملات', 'Calcul d\'intégrales'],
        ['التكامل والترتيب', 'Intégrale et ordre (positivité, linéarité)'],
        ['صيغة تغيير المتغير', 'Formule d\'intégration par changement de variable'],
        ['مساحة حيز مستو', 'Calcul de l\'aire d\'un domaine plan'],
        ['مساحة مثلث', 'Coordonnées du produit vectoriel et aire d\'un triangle'],
        ['السحب والفرز', 'Calcul des probabilités dans des situations de tirage'],
        ['السحب بالتتابع', 'Tirages successifs avec ou sans remise'],
        ['السحب في آن واحد', 'Tirage simultané et combinaisons'],
        ['تشكيل اللجان', 'Modélisation et dénombrement de comités'],
        ['مراقبة الجودة', 'Applications au contrôle de qualité'],
        ['حساب P_A(B)', 'Calcul de probabilités conditionnelles P_A(B) et P(A∩B)'],
        ['حساب P(A)', 'Calcul de la probabilité P(A) = card(A)/card(Ω)'],
        ['الحدث المضاد', 'Probabilité de l\'événement contraire'],
        ['اتحاد وتقاطع حدثين', 'Probabilité de la réunion et de l\'intersection d\'événements'],
        ['العمليات على الأحداث', 'Opérations sur les événements'],
        ['قانون احتمال', 'Loi de probabilité d\'une variable aléatoire X'],
        ['دالة التجزيء', 'Fonction de répartition, espérance E(X), variance V(X) et écart-type σ(X)'],
        ['حدثان مستقلان', 'Événements indépendants'],
        ['التجارب العشوائية المستقلة', 'Épreuves aléatoires indépendantes'],
        ['تجربة برنولي', 'Épreuve de Bernoulli et loi binomiale'],
        ['جمع مصفوفتين', 'Addition de deux matrices'],
        ['ضرب مصفوفة في عدد', 'Multiplication d\'une matrice par un scalaire'],
        ['جداء مصفوفتين', 'Produit de deux matrices carrées d\'ordre 2 et 3'],
        ['مصفوفة الوحدة', 'Matrice identité et inverse matriciel'],
        ['الحساب المصفوفي', 'Applications du calcul matriciel en économie et gestion'],
        ['التصغير والتكبير', 'Applications d\'agrandissement et de réduction'],
        ['السلم الهندسي', 'Échelle géométrique et proportions'],
        ['تمثيل المكعب والهرم', 'Représentation du cube, pyramide, cylindre et prisme'],
        ['مساحات وحجوم المجسمات', 'Calcul des aires et des volumes des solides usuels'],
        ['تطبيقاتها الفنية', 'Applications artistiques et de design'],
        ['الحل العام', 'Solution générale et solution particulière'],
        ['المعادلة المميزة', 'Équation caractéristique du second degré'],
        ['الحالات الثلاث للمميز', 'Les trois cas du discriminant Δ'],
        ['الشروط البدئية', 'Détermination de la solution vérifiant les conditions initiales'],
        ['تغيرات المتغير المرتبطة بها', 'Équations se ramenant à une équation différentielle linéaire'],
        ['العمليات المتجهية', 'Opérations vectorielles dans l\'espace'],
        ['الارتباط الخطي', 'Colinéarité et dépendance linéaire de vecteurs'],
        ['استوائية ثلاث متجهات', 'Coplanarité de trois vecteurs'],
        ['تحديد معادلة مستوى', 'Détermination de l\'équation cartésienne d\'un plan'],
        ['معادلة مستوى معرف بنقطة', 'Équation d\'un plan défini par un point et un vecteur normal'],
        ['منظم متجهة', 'Expression analytique du produit scalaire et norme d\'un vecteur'],
        ['تقاطع فلكة ومستوى', 'Intersection d\'une sphère et d\'un plan ou d\'une droite'],
        ['مجموعة فارغة) ومستوى مماس لفلكة', 'Cas d\'intersection et équation du plan tangent à une sphère'],
        ['المستوى المماس لفلكة', 'Plan tangent à une sphère'],
        ['توجيه الفضاء', 'Orientation de l\'espace et repère orthonormé direct'],
        ['الإحداثيات التحليلية', 'Coordonnées analytiques du produit vectoriel'],
        ['إحداثيات u ∧ v', 'Coordonnées du produit vectoriel u ∧ v et calcul d\'aires'],
        ['متجهات الفضاء', 'Vecteurs de l\'espace'],
        ['تحليلية الفضاء', 'Géométrie analytique dans l\'espace'],
        ['قيمة حقيقة عبارة', 'Valeur de vérité et négation d\'une proposition'],
        ['العطف، الفصل، النفي', 'Conjonction, disjonction et négation logique'],
        ['ترتيبها في التعبير عن الخاصيات', 'Ordre des quantificateurs dans l\'expression des propriétés'],
        ['بفصل الحالات، بمثال مضاد', 'Raisonnement par disjonction des cas, contre-exemple et récurrence'],
        ['العمليات الجبرية على المجموعات', 'Propriétés des opérations algébriques sur les ensembles'],
        ['العمليات على المجموعات المنتهية', 'Opérations sur les ensembles finis et cardinal'],
        ['تعريف التطبيق', 'Définition d\'une application'],
        ['تساوي تطبيقين', 'Égalité de deux applications'],
        ['إثبات الكف', 'Majoration, minoration et monotonie'],
        ['مجموعة تعريف g∘f', 'Ensemble de définition de la fonction composée g∘f'],
        ['رتابة المركب', 'Monotonie de la composée de deux fonctions'],
        ['وجود ووحدانية المرجح', 'Existence et unicité du barycentre'],
        ['صيغة الاختزال', 'Propriété d\'associativité et formule de réduction'],
        ['تحديد المعاملات', 'Détermination des coefficients barycentriques'],
        ['تلاقي المستقيمات', 'Applications au concours de droites et lieux géométriques'],
        ['التعبير المثلثي والمتجهي', 'Expressions trigonométrique et vectorielle du produit scalaire'],
        ['علاقة الكاشي', 'Théorème d\'Al-Kashi et relations métriques'],
        ['حساب المساحات والزوايا', 'Calcul d\'aires et de mesures d\'angles'],
        ['المعادلة الديكارتية والتمثيل البارامتري لدائرة', 'Équation cartésienne et représentation paramétrique d\'un cercle'],
        ['البرهان على صيغ الجمع', 'Démonstration des formules d\'addition trigonométriques'],
        ['استنتاج صيغ الضعف', 'Formules de duplication (angle double)'],
        ['النصف بدلالة t = tan(x/2)', 'Formules de l\'angle moitié en fonction de t = tan(x/2)'],
        ['المعادلات المثلثية الأساسية', 'Résolution des équations trigonométriques fondamentales'],
        ['معادلة a·cos(x)', 'Résolution de l\'équation a·cos(x) + b·sin(x) = c'],
        ['الوسط الحسابي والهندسي', 'Moyennes arithmétique et géométrique'],
        ['دراسة متتاليات من النمط', 'Étude des suites récurrentes affines et homographiques'],
        ['التعريف بـ (ε، α)', 'Définition quantifiée (ε, α) de la limite'],
        ['التعريف بـ ε', 'Définition quantifiée (ε, N) de la convergence'],
        ['نهايات sin(x)/x', 'Limites trigonométriques fondamentales en 0'],
        ['الإنشاء الهندسي لصورة نقطة', 'Construction géométrique de l\'image d\'un point, segment et droite'],
        ['الحفاظ على المسافة', 'Conservation de la distance, des angles orientés et du barycentre'],
        ['إثبات تساوي المسافات', 'Applications à l\'égalité de distances et à l\'orthogonalité'],
        ['إنشاء الأشكال الهندسية', 'Construction de configurations géométriques'],
        ['المعادلة y"+ω²y=0', 'Équation différentielle harmonique y" + ω²y = 0'],
        ['قواسم ومضاعفات عدد صحيح', 'Diviseurs et multiples d\'un entier relatif'],
        ['تحديد بواقي القسمة', 'Applications à la détermination des restes de division'],
        ['تحديد PGCD و PPCM', 'Détermination du PGCD et du PPCM'],
        ['مبدأ الجداء', 'Principe fondamental du produit et de la somme'],
        ['صيغ n^p و A_n^p', 'Formules des arrangements A_n^p, n^p et factorielle n!'],
        ['حساب A_n^p', 'Calcul de A_n^p, n^p et n!'],
        ['خاصيات الأعداد C_n^p', 'Propriétés des coefficients binomiaux C_n^p'],
        ['حساب C_n^p', 'Calcul des combinaisons C_n^p et tirage simultané'],
        ['نشر (a+b)^n', 'Formule du binôme de Newton (a+b)^n'],
        ['الصيغة التحليلية', 'Expression analytique dans un repère orthonormé'],
        ['إثبات وجود', 'Applications du TVI à l\'existence de solutions'],
        ['حل المعادلات المرتبطة بها', 'Résolution d\'équations et d\'inéquations associées'],
        ['حل معادلات ومتراجحات', 'Résolution d\'équations et d\'inéquations'],
        ['حل المعادلة', 'Résolution d\'équations'],
        ['حل المعادلات', 'Résolution d\'équations'],
        ['صيغة اشتقاق f^{-1}', 'Formule de dérivation de la fonction réciproque'],
        ['مبرهنتي رول و TAF', 'Démonstration du théorème de Rolle et du TAF'],
        ['كل متتالية تزايدية ومكبورة متقاربة', 'Théorème de convergence monotone (suite croissante majorée)'],
        ['نهايات الترتيب', 'Critères de convergence par comparaison'],
        ['تعريف المتتاليتين المتجاورتين', 'Définition de deux suites adjacentes'],
        ['تساوي نهايتهما', 'Convergence vers une limite commune'],
        ['استقرار المجال', 'Stabilité d\'un intervalle par une fonction'],
        ['رتابة المتتالية', 'Sens de variation d\'une suite récurrente'],
        ['المعادلات اللوغاريتمية', 'Équations et inéquations logarithmiques'],
        ['نهايات ln(x)', 'Limites fondamentales de la fonction ln'],
        ['تعريف log_a(x)', 'Logarithme de base a : définition et propriétés'],
        ['العلاقة log(10^r)', 'Relation fondamentale log(10^r) = r'],
        ['خاصيات log(a·b)', 'Propriétés algébriques du logarithme décimal'],
        ['نهايات e^x', 'Limites fondamentales de la fonction exponentielle'],
        ['تعريف exp كدالة عكسية', 'Définition de exp comme bijection réciproque de ln'],
        ['تعريف x^α', 'Fonctions puissances x^α = exp(α·ln(x)) et dérivation'],
        ['العمليات في C', 'Opérations algébriques dans l\'ensemble C'],
        ['التمثيل الهندسي', 'Représentation géométrique et affixe'],
        ['الخاصيات الجبرية للمرافق والمعيار', 'Propriétés du conjugué et du module |z|'],
        ['صيغتا دي موافر وأولير', 'Formules de De Moivre et d\'Euler'],
        ['تطبيقاتهما في الإخطاط المثلثي', 'Applications à la linéarisation trigonométrique'],
        ['حساب المجاميع', 'Calcul de sommes trigonométriques'],
        ['تحديد الجذرين المربعين لعدد عقدي', 'Détermination des racines carrées d\'un nombre complexe'],
        ['مجموع وجداء الحلين', 'Relations entre coefficients et racines (somme et produit)'],
        ['طبيعة التحويل', 'Nature et éléments caractéristiques des transformations complexes'],
        ['خاصيات الموافقة', 'Propriétés de la congruence modulo n'],
        ['مبرهنتا بوزو وغوص', 'Théorèmes de Bézout et de Gauss'],
        ['المعادلات الديوفانتية', 'Résolution des équations diophantiennes ax + by = c dans Z²'],
        ['خاصيات الحساب في زمرة', 'Règles de calcul dans un groupe'],
        ['الشرط المميز للزمرة الجزئية', 'Caractérisation d\'un sous-groupe'],
        ['توزيعية قانون على آخر', 'Distributivité d\'une loi sur une autre'],
        ['قواسم الصفر', 'Diviseurs de zéro et anneau intègre'],
        ['الفضاء المتجهي', 'Espace vectoriel réel et sous-espace vectoriel'],
        ['الأساس r، صيغة', 'Raison r et terme général d\'une suite arithmétique'],
        ['الأساس q، صيغة', 'Raison q et terme général d\'une suite géométrique'],
        ['نهاية q^n', 'Limites des suites géométriques q^n et puissances n^k'],
        ['حل f(x)', 'Résolution graphique d\'équations et d\'inéquations'],
        ['نفي عبارة مكممة', 'Négation d\'une proposition quantifiée'],
        ['جداول الحقيقة', 'Tables de vérité et lois logiques'],
        ['التأويل الجبري', 'Interprétation algébrique'],
        ['الهندسي للمحدودية', 'Interprétation géométrique d\'une fonction bornée'],
        ['القيم القصوية والدنوية', 'Valeurs maximales et minimales (extremums)'],
        ['القيم القصوية', 'Extremums (valeurs maximales et minimales)'],
        ['الدنوية المحلية والمطلقة', 'Extremums locaux et absolus'],
        ['دالة الجذر المربع ودالة المكعب', 'Variations et représentation des fonctions racine carrée et cube'],
        ['تعريف المرجح', 'Définition et propriétés du barycentre'],
        ['تحديد مركز ثقل مثلث', 'Centre de gravité d\'un triangle'],
        ['حساب إحداثيات', 'Calcul des coordonnées dans le repère'],
        ['شرط تعامد متجهتين', 'Condition d\'orthogonalité de deux vecteurs'],
        ['مساحة المثلث', 'Déterminant et calcul de l\'aire d\'un triangle'],
        ['دائرة معرفة بمركز وشعاع', 'Cercle défini par son centre et son rayon ou par un diamètre'],
        ['تحديد مماس الدائرة', 'Équation de la droite tangente à un cercle'],
        ['حساب الحدود وتوظيف الترجع', 'Calcul de termes et raisonnement par récurrence sur les suites'],
        ['متتاليات مساعدة', 'Suites auxiliaires pour l\'expression du terme général'],
        ['إثبات صيغ الجمع والفرق', 'Formules d\'addition et de soustraction trigonométriques'],
        ['تبسيط المجاميع', 'Simplification de sommes trigonométriques'],
        ['الجداءات المثلثية', 'Transformation de produits trigonométriques'],
        ['إثبات المتطابقات المثلثية', 'Démonstration d\'identités trigonométriques'],
        ['تحديد الحلول في مجال معلوم', 'Détermination des solutions dans un intervalle donné'],
        ['حالات خاصة (نصف دورة وربع دورة)', 'Cas particuliers : demi-tour et quart de tour'],
        ['صورة مستقيم، قطعة', 'Image d\'une droite, d\'un segment et d\'un cercle'],
        ['الجذرية عند المحدات', 'Limites des fonctions rationnelles aux bornes'],
        ['تقنيات إزالة عدم التعيين بالتعميل', 'Levée d\'indétermination par factorisation'],
        ['الضرب في المرافق', 'Multiplication par l\'expression conjuguée'],
        ['تغيير المتغير', 'Changement de variable'],
        ['الدوال المثلثية', 'Fonctions trigonométriques'],
        ['تطبيقاتها في التأطير', 'Applications à l\'encadrement'],
        ['مسألة شاملة وفق الإطار المرجعي', 'Problème de synthèse selon le cadre référentiel national'],
        ['الدالة اللوغاريتمية', 'Fonction logarithme népérien'],
        ['مجموعات الأعداد', 'Ensembles de nombres'],
        ['الدوال العددية', 'Fonctions numériques'],
        ['الهندسة المستوية', 'Géométrie plane'],
        ['الحساب العددي', 'Calcul numérique'],
        ['الحسابيات', 'Arithmétique'],
        ['المرجح', 'Barycentre'],
        ['الإسقاط', 'Projection dans le plan'],
        ['الاتصال', 'Continuité']
    ];

    const FRENCH_TRACK_LABELS = {
        TCS: 'Tronc Commun Scientifique (BIOF)',
        TCL: 'Tronc Commun Lettres et SHS',
        TCLSH: 'Tronc Commun Lettres et SHS',
        '1BAC_EXP': '1ère Bac Sciences Expérimentales (BIOF)',
        '1BAC_SM': '1ère Bac Sciences Mathématiques (BIOF)',
        '1BAC_ECO': '1ère Bac Sciences Économiques et Gestion',
        '1BAC_LSH': '1ère Bac Lettres et Sciences Humaines',
        '1BAC_ARTS': '1ère Bac Arts Appliqués',
        '2BAC_EXP': '2ème Bac Sciences Expérimentales (PC / SVT — BIOF)',
        '2BAC_SM': '2ème Bac Sciences Mathématiques (A & B — BIOF)',
        '2BAC_ECO': '2ème Bac Sciences Économiques et Gestion',
        '2BAC_LSH': '2ème Bac Lettres et Sciences Humaines',
        '2BAC_ARTS': '2ème Bac Arts Appliqués'
    };

    const FRENCH_DOMAIN_LABELS = {
        'التحليل': 'Analyse',
        'الجبر': 'Algèbre',
        'الهندسة': 'Géométrie',
        'الاحتمالات': 'Probabilités',
        'الإحصاء': 'Statistiques',
        'الحسابيات': 'Arithmétique',
        'الأعداد العقدية': 'Nombres complexes',
        'البنيات الجبرية': 'Structures algébriques'
    };

    function getTrackLabelForLang(trackObj, levelKey, isFr) {
        if (!isFr) {
            return (trackObj && (trackObj.shortName || trackObj.name)) || levelKey;
        }
        if (FRENCH_TRACK_LABELS[levelKey]) return FRENCH_TRACK_LABELS[levelKey];
        if (trackObj && trackObj.frenchName && !/[\u0600-\u06FF]/.test(trackObj.frenchName)) {
            return trackObj.frenchName;
        }
        return String(levelKey || '').replace(/_/g, '-');
    }

    function getTrackDomainsForLang(trackObj, isFr) {
        const rawDomains = (trackObj && trackObj.cadreReferentiel && Array.isArray(trackObj.cadreReferentiel.domains))
            ? trackObj.cadreReferentiel.domains.map(d => (d && (d.domain || d.name)) || '').filter(Boolean)
            : [];
        if (!isFr) {
            return rawDomains.length > 0 ? rawDomains.join('، ') : 'التحليل والجبر والهندسة والاحتمالات';
        }
        if (rawDomains.length === 0) {
            return 'Analyse, Algèbre, Géométrie et Probabilités';
        }
        const frList = [];
        rawDomains.forEach(dName => {
            const s = String(dName || '').trim();
            if (!/[\u0600-\u06FF]/.test(s)) {
                if (s && !frList.includes(s)) frList.push(s);
                return;
            }
            let matchedAny = false;
            for (const [arD, frD] of Object.entries(FRENCH_DOMAIN_LABELS)) {
                if (s.includes(arD)) {
                    matchedAny = true;
                    if (!frList.includes(frD)) frList.push(frD);
                }
            }
            if (!matchedAny) {
                const tr = translateMathTextToFrench(s, 'Domaine du programme', 1);
                if (tr && !frList.includes(tr)) frList.push(tr);
            }
        });
        return frList.length > 0 ? frList.join(', ') : 'Analyse, Algèbre, Géométrie et Probabilités';
    }

    function extractCleanMathTokens(raw) {
        const candidates = raw.match(/[A-Za-z0-9_^{}\[\]()+=<>≤≥≠±∞Δℝℤℚℕℂ'∘\/·-]+/g) || [];
        const cleaned = [];
        for (let i = 0; i < candidates.length; i++) {
            let tok = candidates[i].trim().replace(/^[\/·\-]+|[\/·\-]+$/g, '');
            // Strip unbalanced outer parentheses
            const openCount = (tok.match(/\(/g) || []).length;
            const closeCount = (tok.match(/\)/g) || []).length;
            if (openCount !== closeCount) {
                tok = tok.replace(/^\(+|\)+$/g, '');
            }
            // Collapse double outer parens like ((Cf)) -> (Cf)
            tok = tok.replace(/^\(\(([^()]+)\)\)$/, '($1)');
            // Must contain at least one Latin letter or mathematical set/symbol (never pure digits or percentages)
            if (!/[A-Za-zℝℤℚℕℂΔ∞]/.test(tok)) continue;
            if (tok.length < 2 && !/[ℝℤℚℕℂΔ]/.test(tok)) continue;
            if (!cleaned.includes(tok)) cleaned.push(tok);
        }
        return cleaned;
    }

    function translateMathTextToFrench(arText, fallbackFrTitle, idx) {
        const raw = String(arText || '').trim();
        if (!raw) return fallbackFrTitle || `Section ${idx || 1}`;
        if (!/[\u0600-\u06FF]/.test(raw)) return raw;

        // Handle didactic wrapper prefixes from decomposeAxisIntoParagraphs
        const prefix1 = 'التأطير النظري، التعاريف والخاصيات الأساسية:';
        const prefix2 = 'تقنيات الحساب، التأويل، والتمارين التطبيقية:';
        if (raw.startsWith(prefix1)) {
            const inner = raw.slice(prefix1.length).trim();
            const innerFr = translateMathTextToFrench(inner, fallbackFrTitle, idx);
            return `Cadre théorique, définitions et propriétés : ${innerFr}`;
        }
        if (raw.startsWith(prefix2)) {
            const inner = raw.slice(prefix2.length).trim();
            const innerFr = translateMathTextToFrench(inner, fallbackFrTitle, idx);
            return `Techniques de calcul, interprétation et applications : ${innerFr}`;
        }

        for (let i = 0; i < MATH_AR_TO_FR_PHRASES.length; i++) {
            const [arP, frP] = MATH_AR_TO_FR_PHRASES[i];
            if (raw.includes(arP)) return frP;
        }

        const matchedTerms = [];
        for (let i = 0; i < MATH_AR_TO_FR_TERMS.length; i++) {
            const [arT, frT] = MATH_AR_TO_FR_TERMS[i];
            if (raw.includes(arT) && !matchedTerms.includes(frT)) {
                matchedTerms.push(frT);
            }
        }

        const mathTokens = extractCleanMathTokens(raw);

        if (matchedTerms.length > 0) {
            const base = matchedTerms.slice(0, 3).join(', ');
            const extraMath = mathTokens.filter(tok => !base.includes(tok)).slice(0, 2).join(' ; ');
            return extraMath ? `${base} (${extraMath})` : base;
        }

        if (fallbackFrTitle) {
            const extraMath = mathTokens.slice(0, 2).join(' ; ');
            return extraMath
                ? `${fallbackFrTitle} (${extraMath})`
                : `${fallbackFrTitle} — Section ${idx || 1}`;
        }

        return `Notions fondamentales et applications (${idx || 1})`;
    }

    function translateWeightedTopicsToFrench(rawText, fallbackFrTitle, exNum) {
        const raw = String(rawText || '').trim();
        if (!raw) return '';
        if (!/[\u0600-\u06FF]/.test(raw)) return raw;

        const segments = raw.split(/\s*\+\s*/).map(s => s.trim()).filter(Boolean);
        return segments.map((seg, sIdx) => {
            const pctMatch = seg.match(/\((\d+\s*%)\)\s*$/);
            const pctSuffix = pctMatch ? ` (${pctMatch[1].replace(/\s+/g, '')})` : '';
            const topicPart = pctMatch ? seg.slice(0, pctMatch.index).trim() : seg;
            const frTopic = translateMathTextToFrench(topicPart, fallbackFrTitle || 'Chapitre évalué', exNum || (sIdx + 1));
            return `${frTopic}${pctSuffix}`;
        }).join(' + ');
    }

    function buildPart1StartupForTrack(levelKey, effLang) {
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = cur[levelKey] || (levelKey === '2BAC_TECH' ? cur['2BAC_EXP'] : (levelKey === '1BAC_TECH' ? cur['1BAC_EXP'] : null));
        const baseList = (OFFICIAL_PARTS_TEMPLATES.startup && (OFFICIAL_PARTS_TEMPLATES.startup[effLang] || OFFICIAL_PARTS_TEMPLATES.startup.ar)) || [];
        if (!trackObj) return baseList;

        const isFr = effLang === 'fr';
        const trackLabel = getTrackLabelForLang(trackObj, levelKey, isFr);
        const wkHours = Number(trackObj.weeklyHours) || 4;
        const coeff = Number(trackObj.coefficient) || 4;
        const numExams = Number(trackObj.examsPerSemester || trackObj.numberOfExams) || 3;
        const numHomeworks = Number(trackObj.homeworksPerSemester || numExams) || numExams;
        const examDur = Number(trackObj.examDuration || trackObj.examDurationHours) || 2;
        const isLitOrArts = isLiteraryOrArtsTrack(levelKey);

        let prereqScopeAr = 'مكتسبات السلك الإعدادي (الحساب العددي، المعادلات، الدوال الخطية والتآلفية، مبرهنة فيتاغورس وطاليس)';
        let prereqScopeFr = 'Acquis du cycle collégial (calcul numérique, équations, fonctions affines, théorèmes de Pythagore et Thalès)';
        if (levelKey === 'TCL' || levelKey === 'TCLSH') {
            prereqScopeAr = 'مكتسبات السلك الإعدادي (الحساب العددي، التناسبية، المعادلات والنظمات من الدرجة الأولى، الإحصاء)';
            prereqScopeFr = 'Acquis du cycle collégial (calcul numérique, proportionnalité, équations et systèmes du 1er degré, statistique)';
        } else if (levelKey === '1BAC_LSH' || levelKey === '1BAC_ARTS') {
            prereqScopeAr = 'مكتسبات الجذع المشترك (الحساب العددي، التناسبية، المعادلات والمتراجحات، الإحصاء، عموميات الدوال)';
            prereqScopeFr = 'Prérequis du Tronc Commun (calcul numérique, proportionnalité, équations/inéquations, statistique, fonctions)';
        } else if (levelKey === '2BAC_LSH' || levelKey === '2BAC_ARTS') {
            prereqScopeAr = 'مكتسبات السنة الأولى بكالوريا (التعداد، المتتاليات العددية، النهايات والاشتقاق، دراسة الدوال الحدودية والمتناظرة)';
            prereqScopeFr = 'Prérequis de la 1ère Bac (dénombrement, suites numériques, limites et dérivation, étude des fonctions usuelles)';
        } else if (String(levelKey).startsWith('1BAC')) {
            prereqScopeAr = 'مكتسبات الجذع المشترك (المجموعات العددية، الحدوديات، المعادلات والمتراجحات، الحساب المتجهي والمثلثي، عموميات الدوال)';
            prereqScopeFr = 'Prérequis du Tronc Commun (ensembles de nombres, polynômes, équations, calcul vectoriel et trigonométrique, fonctions)';
        } else if (String(levelKey).startsWith('2BAC')) {
            prereqScopeAr = 'مكتسبات السنة الأولى بكالوريا (المنطق، المتتاليات، النهايات، الاشتقاق، دراسة الدوال، والتعداد)';
            prereqScopeFr = 'Prérequis de la 1ère Bac (logique, suites, limites, dérivation, étude de fonctions et dénombrement)';
        }

        const skillLevelsItemFr = isLitOrArts
            ? 'Explication des niveaux d\'habiletés du cadre référentiel Note 142-08 (N1 : 60%, N2 : 40%)'
            : 'Explication des niveaux d\'habiletés du cadre référentiel Note 142-08 (N1 : 40%, N2 : 45%, N3 : 15%)';
        const skillLevelsItemAr = isLitOrArts
            ? 'شرح المستويات المهارية للإطار المرجعي (المذكرة 142-08: م1 تطبيق مباشر 60%، م2 استحضار وتوليف 40%)'
            : 'شرح المستويات المهارية للإطار المرجعي (المذكرة 142-08: م1 تطبيق مباشر 40%، م2 استحضار وتوظيف 45%، م3 توليف وحل مسائل 15%)';

        return [
            {
                id: isFr ? 'part1_startup_fr' : 'part1_startup_ar',
                semester: 's1',
                order: 0,
                title: isFr
                    ? `Partie 1 : Rentrée scolaire et Évaluation diagnostique (${trackLabel})`
                    : `الجزء الأول: انطلاق السنة الدراسية والتقويم التشخيصي (${trackLabel})`,
                axes: [
                    {
                        id: 'ax_1',
                        title: isFr
                            ? `1. Dispositions d'ouverture et contrat didactique — ${trackLabel}`
                            : `1. الإجراءات الافتتاحية والتعاقد الديداكتيكي — ${trackLabel}`,
                        paragraphs: [
                            {
                                id: 'p_1',
                                title: isFr ? '1) Prise de service et présentation du curriculum officiel' : '1) الالتحاق وتقديم البرنامج السنوي الرسمي',
                                items: isFr
                                    ? [
                                        'Prise de service, signature du PV de rentrée et réunions de coordination pédagogique',
                                        `Accueil des élèves et présentation du programme annuel (${wkHours}h/semaine — Coefficient ${coeff})`,
                                        'Présentation des fournitures scolaires, gestion du cahier de cours et d\'exercices'
                                    ]
                                    : [
                                        'الالتحاق بمقر العمل وتوقيع محضر الدخول واجتماعات التنسيق التربوي',
                                        `استقبال التلاميذ وتقديم البرنامج السنوي الرسمي (${wkHours} س أسبوعياً — المعامل ${coeff})`,
                                        'تحديد المستلزمات الدراسية وتنظيم دفتر الدروس ودفتر التمارين'
                                    ]
                            },
                            {
                                id: 'p_2',
                                title: isFr ? '2) Contrat didactique et modalités d\'évaluation (Note 142-08)' : '2) التعاقد الديداكتيكي وضوابط التقويم (المذكرة 142-08)',
                                items: isFr
                                    ? [
                                        `Présentation du système de contrôle continu : ${numExams} DS (${examDur}h par DS) et ${numHomeworks} Devoirs Libres (DL) par semestre`,
                                        skillLevelsItemFr,
                                        'Méthodologie de rédaction mathématique rigoureuse et participation active en classe'
                                    ]
                                    : [
                                        `توضيح نظام المراقبة المستمرة: ${window.arCount ? window.arCount(numExams, ['فرض محروس', 'فرضان محروسان', 'فروض محروسة']) : numExams + ' فروض محروسة'} (${examDur} س للفرض) و ${window.arCount ? window.arCount(numHomeworks, ['فرض منزلي', 'فرضان منزليان', 'فروض منزلية']) : numHomeworks + ' فروض منزلية'} في كل أسدس`,
                                        skillLevelsItemAr,
                                        'التعاقد حول منهجية التحرير الرياضي السليم والمشاركة الصفية الفعالة'
                                    ]
                            }
                        ]
                    },
                    {
                        id: 'ax_2',
                        title: isFr
                            ? '2. Évaluation diagnostique et soutien préventif (Note 142-08)'
                            : '2. التقويم التشخيصي والدعم الاستدراكي الوقائي (المذكرة 142-08)',
                        paragraphs: [
                            {
                                id: 'p_1',
                                title: isFr ? '1) Passation et analyse du test diagnostique' : '1) تمرير وتصحيح واستثمار رائز التقويم التشخيصي',
                                items: isFr
                                    ? [
                                        `Passation du test diagnostique ciblant : ${prereqScopeFr}`,
                                        'Correction collective au tableau et analyse diagnostique des erreurs fréquentes',
                                        'Dépouillement statistique, catégorisation des élèves selon les lacunes et élaboration du plan de soutien'
                                    ]
                                    : [
                                        `تمرير رائز التقويم التشخيصي حول: ${prereqScopeAr}`,
                                        'تصحيح جماعي تفاعلي على السبورة وتشخيص الأخطاء والتمثلات الشائعة',
                                        'تفريغ وإحصاء النتائج وتفييء المتعلمين حسب مواطن التعثر وبناء خطة الدعم'
                                    ]
                            },
                            {
                                id: 'p_2',
                                title: isFr ? '2) Séances de remédiation et consolidation des prérequis' : '2) حصص التذكير وتثبيت المكتسبات القبلية الضرورية',
                                items: isFr
                                    ? [
                                        'Séance de rappel et remédiation sur le calcul algébrique, équations, inéquations et signes',
                                        'Séance de consolidation sur les fonctions, représentations graphiques et configurations géométriques',
                                        'Bilan de la phase diagnostique et lancement officiel du premier chapitre du semestre 1'
                                    ]
                                    : [
                                        'حصة تذكير ومعالجة في الحساب الجبري والمعادلات والمتراجحات وجداول الإشارة',
                                        'حصة دعم وتثبيت في الدوال العددية والتمثيل المبياني والهندسة المستوية/التحليلية',
                                        'تقويم أثر الدعم الوقائي والشروع الرسمي في أول درس من مقرر الأسدس الأول'
                                    ]
                            }
                        ]
                    }
                ]
            }
        ];
    }

    function buildPart4AnnexForTrack(levelKey, effLang) {
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = cur[levelKey] || (levelKey === '2BAC_TECH' ? cur['2BAC_EXP'] : (levelKey === '1BAC_TECH' ? cur['1BAC_EXP'] : null));
        const baseList = (OFFICIAL_PARTS_TEMPLATES.annex && (OFFICIAL_PARTS_TEMPLATES.annex[effLang] || OFFICIAL_PARTS_TEMPLATES.annex.ar)) || [];
        if (!trackObj) return baseList;

        const isFr = effLang === 'fr';
        const trackLabel = getTrackLabelForLang(trackObj, levelKey, isFr);
        const domains = getTrackDomainsForLang(trackObj, isFr);

        const is2BacNationalMath = ['2BAC_EXP', '2BAC_SM', '2BAC_ECO', '2BAC_ARTS', '2BAC_TECH'].includes(levelKey);
        const is1BacRegionalMath = levelKey === '1BAC_LSH';
        const examPrepAr = is2BacNationalMath
            ? 'حصص المراجعة الشاملة والتحضير للامتحان الوطني الموحد للبكالوريا وفق الإطار المرجعي المحين'
            : (is1BacRegionalMath
                ? 'حصص المراجعة المركزة والتحضير للامتحان الجهوي الموحد للسنة الأولى بكالوريا وفق الإطار المرجعي'
                : 'حصص التوليف والمراجعة المرحلية وتثبيت الكفايات الأساسية استعداداً للانتقال السلس للمستوى الموالي');
        const examPrepFr = is2BacNationalMath
            ? 'Séances de révision générale et préparation à l\'Examen National Unifié du Baccalauréat selon le Cadre Référentiel'
            : (is1BacRegionalMath
                ? 'Séances de révision ciblée et préparation à l\'Examen Régional Unifié (1ère Bac) selon le Cadre Référentiel'
                : 'Séances de synthèse semestrielle et consolidation des compétences fondamentales pour le niveau suivant');

        return [
            {
                id: isFr ? 'part4_annex_fr' : 'part4_annex_ar',
                semester: 's1',
                order: 99,
                title: isFr
                    ? `Partie 4 : Annexe pédagogique, Soutien et Activités intégrées (${trackLabel})`
                    : `الجزء الرابع: الملحق التربوي، الدعم، والأنشطة المندمجة (${trackLabel})`,
                axes: [
                    {
                        id: 'ax_1',
                        title: isFr
                            ? `1. Soutien pédagogique, remédiation et préparation aux examens (${trackLabel})`
                            : `1. الدعم التربوي والمعالجة والتحضير للامتحانات (${trackLabel})`,
                        paragraphs: [
                            {
                                id: 'p_1',
                                title: isFr ? '1) Soutien intégré post-DS et remédiation par groupes de besoin' : '1) الدعم المندمج بعد الفروض والمعالجة حسب فئات الحاجة',
                                items: isFr
                                    ? [
                                        'Séance de soutien et remédiation ciblée suite à l\'analyse des erreurs des Devoirs Surveillés',
                                        'Séance de rattrapage et accompagnement méthodologique pour les élèves en difficulté',
                                        `Consolidation des domaines du programme (${domains})`
                                    ]
                                    : [
                                        'حصة دعم ومعالجة مركزة للتعثرات المرصودة بعد تصحيح الفروض المحروسة',
                                        'حصة دعم استدراكية ومواكبة منهجية للمتعلمين المتعثرين',
                                        `تثبيت المجالات المضمونية للمسلك (${domains})`
                                    ]
                            },
                            {
                                id: 'p_2',
                                title: isFr ? '2) Synthèse, annales et préparation aux épreuves' : '2) المراجعة التوليفية واشتغال على نماذج الامتحانات الإشهادية',
                                items: isFr
                                    ? [
                                        examPrepFr,
                                        'Résolution commentée de sujets types et problèmes de synthèse (habiletés N2 et N3)',
                                        'Entraînement à la gestion du temps et à la rédaction mathématique conforme au barème officiel'
                                    ]
                                    : [
                                        examPrepAr,
                                        'حل ومناقشة مواضيع نموذجية ومسائل توليفية (المستويان المهاريان م2 وم3)',
                                        'تدريب المتعلمين على تدبير زمن الإنجاز ومنهجية التحرير وفق سلم التنقيط الرسمي'
                                    ]
                            }
                        ]
                    },
                    {
                        id: 'ax_2',
                        title: isFr
                            ? '2. Activités intégrées, Olympiades et TICE (GeoGebra / LaTeX)'
                            : '2. الأنشطة المندمجة، أولمبياد الرياضيات، وإدماج تكنولوجيا المعلومات (TICE)',
                        paragraphs: [
                            {
                                id: 'p_1',
                                title: isFr ? '1) Olympiades de mathématiques, club scientifique et outils numériques' : '1) أولمبياد الرياضيات والنادي العلمي والبرمجيات التفاعلية',
                                items: isFr
                                    ? [
                                        'Encadrement des élèves excellents pour les Olympiades de Mathématiques et concours scientifiques',
                                        'Exploitation de GeoGebra pour la visualisation dynamique des courbes, suites et configurations géométriques',
                                        'Activités du club scientifique, histoire des mathématiques et modélisation appliquée'
                                    ]
                                    : [
                                        'تأطير وتدريب التلاميذ المتفوقين للمشاركة في أولمبياد الرياضيات والمباريات العلمية',
                                        'توظيف برمجية GeoGebra في التجريب والملاحظة الهندسية والتمثيل الديناميكي للدوال والمتتاليات',
                                        'أنشطة النادي العلمي، تاريخ الرياضيات، والنمذجة الرياضية التطبيقية'
                                    ]
                            }
                        ]
                    },
                    {
                        id: 'ax_3',
                        title: isFr
                            ? '3. Conseils pédagogiques et suivi administratif (Note 155 & Note 142-08)'
                            : '3. المجالس التربوية والتتبع الإداري والتفتيشي (المذكرة 155 والمذكرة 142-08)',
                        paragraphs: [
                            {
                                id: 'p_1',
                                title: isFr ? '1) Coordination pédagogique, conseils de classe et visas d\'inspection' : '1) التنسيق التربوي ومجالس الأقسام وتأشير الإدارة والتفتيش',
                                items: isFr
                                    ? [
                                        'Réunion de coordination de l\'équipe pédagogique de mathématiques (harmonisation de la progression et des DS)',
                                        'Participation aux conseils de classe et analyse périodique des résultats scolaires',
                                        'Présentation du cahier de textes au contrôle administratif et aux visites d\'inspection pédagogique'
                                    ]
                                    : [
                                        'اجتماع الفريق التربوي لمادة الرياضيات لتنسيق التدرج السنوي وتوحيد مواصفات الفروض',
                                        'المشاركة في مجالس الأقسام وتحليل النتائج الدورية للأسدس الأول والثاني',
                                        'تقديم دفتر النصوص للمراقبة الإدارية الدورية والتأشير التربوي للسيد المفتش'
                                    ]
                            }
                        ]
                    }
                ]
            }
        ];
    }

    function buildPart3ExamsForTrack(levelKey, effLang) {
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = cur[levelKey];
        const baseList = (OFFICIAL_PARTS_TEMPLATES.exams && (OFFICIAL_PARTS_TEMPLATES.exams[effLang] || OFFICIAL_PARTS_TEMPLATES.exams.ar)) || [];
        if (!trackObj || !trackObj.semesters) return baseList;

        const isFr = effLang === 'fr';
        const trackLabel = getTrackLabelForLang(trackObj, levelKey, isFr);
        return ['s1', 's2'].map((semKey, sIdx) => {
            const semObj = trackObj.semesters[semKey];
            const sched = (semObj && Array.isArray(semObj.examSchedule)) ? semObj.examSchedule : [];
            if (sched.length === 0) return baseList[sIdx] || baseList[0];

            const axes = sched.map((ex, eIdx) => {
                const exNum = ex.examNumber || ex.num || (eIdx + 1);
                const rawExamWeek = ex.examWeek || ex.week || '';
                const examWkLabel = formatWeekBadge(rawExamWeek, isFr);
                const hwWkLabel = formatWeekBadge(ex.homeworkWeek, isFr);
                const hwCorrWkLabel = formatWeekBadge(ex.homeworkCorrectionWeek, isFr);
                const corrWkLabel = formatWeekBadge(ex.correctionWeek, isFr);
                const durH = Number(ex.durationHours) || Number(trackObj.examDurationHours) || 2;
                const topicsText = ex.topics
                    ? (isFr ? translateWeightedTopicsToFrench(ex.topics, 'Chapitres évalués', exNum) : ex.topics)
                    : '';
                const weightsText = ex.officialWeights
                    ? (isFr ? translateWeightedTopicsToFrench(ex.officialWeights, 'Pondération officielle', exNum) : ex.officialWeights)
                    : '';
                const topicsInfo = topicsText ? (isFr ? `Contenus : ${topicsText}` : `المضامين: ${topicsText}`) : '';
                const weightsInfo = weightsText ? (isFr ? `Barème (Note 142-08) : ${weightsText}` : `الأوزان (المذكرة 142-08): ${weightsText}`) : '';
                const subHeader = [topicsInfo, weightsInfo].filter(Boolean).join(' — ');
                return {
                    id: `ax_${eIdx + 1}`,
                    title: isFr
                        ? `Devoir Surveillé n° ${exNum} (${semKey.toUpperCase()})${examWkLabel ? ' — ' + examWkLabel : ''}`
                        : `الفرض المحروس رقم ${exNum} (${sIdx === 0 ? 'الدورة 1' : 'الدورة 2'})${examWkLabel ? ' — ' + examWkLabel : ''}`,
                    paragraphs: [
                        {
                            id: 'p_1',
                            title: subHeader || (isFr ? `Étapes du DS n° ${exNum}` : `محطات الفرض المحروس رقم ${exNum}`),
                            items: isFr
                                ? [
                                    `Distribution et consignation du sujet du Devoir Libre n° ${exNum}${hwWkLabel ? ' (' + hwWkLabel + ')' : ''}`,
                                    `Correction collective du Devoir Libre n° ${exNum}${hwCorrWkLabel ? ' (' + hwCorrWkLabel + ')' : ''}`,
                                    `Passation et consignation du sujet et barème du DS n° ${exNum} (${durH}h)`,
                                    `Correction du DS n° ${exNum}, barème de notation et éléments de réponse${corrWkLabel ? ' (' + corrWkLabel + ')' : ''}`,
                                    `Statistiques des notes, rapport du DS n° ${exNum} et remédiation`
                                ]
                                : [
                                    `توزيع وتدوين موضوع الفرض المنزلي رقم ${exNum}${hwWkLabel ? ' (' + hwWkLabel + ')' : ''}`,
                                    `تصحيح الفرض المنزلي رقم ${exNum} على السبورة${hwCorrWkLabel ? ' (' + hwCorrWkLabel + ')' : ''}`,
                                    `تمرير وتدوين موضوع الفرض المحروس رقم ${exNum} وسلم التنقيط (${durH} س)`,
                                    `تصحيح الفرض المحروس رقم ${exNum} وعناصر الإجابة${corrWkLabel ? ' (' + corrWkLabel + ')' : ''}`,
                                    `تقييم وإحصاء نقط الفرض رقم ${exNum} وتقديم تقرير عنه والدعم المندمج`
                                ]
                        }
                    ]
                };
            });

            return {
                id: `part3_exams_${levelKey}_${effLang}_${semKey}`,
                semester: semKey,
                order: sIdx + 1,
                title: isFr
                    ? `Contrôle Continu — Semestre ${sIdx + 1} (${trackLabel})`
                    : `المراقبة المستمرة — ${sIdx === 0 ? 'الأسدس الأول' : 'الأسدس الثاني'} (${trackLabel})`,
                axes
            };
        });
    }

    function applyCustomParagraphItems(lessonsList) {
        const store = ensureChecklistStore();
        const customMap = (store && typeof store.__customItems === 'object') ? store.__customItems : null;
        const orderMap = (store && typeof store.__customOrder === 'object') ? store.__customOrder : null;

        return (lessonsList || []).map(ls => {
            const lsOrder = (orderMap && orderMap[ls.id]) ? orderMap[ls.id] : null;
            let axesList = (ls.axes || []).map(ax => {
                let parasList = (ax.paragraphs || []).map(p => {
                    if (!customMap) return p;
                    const pKey = `${ls.id}::${ax.id}::${p.id}`;
                    const extras = Array.isArray(customMap[pKey]) ? customMap[pKey] : [];
                    if (extras.length === 0) return p;
                    const merged = [...(p.items || [])];
                    extras.forEach(itemText => {
                        if (itemText && !merged.includes(itemText)) merged.push(itemText);
                    });
                    return { ...p, items: merged };
                });

                if (lsOrder && lsOrder.paragraphsOrder && Array.isArray(lsOrder.paragraphsOrder[ax.id])) {
                    const pOrder = lsOrder.paragraphsOrder[ax.id];
                    parasList = [...parasList].sort((a, b) => {
                        const ia = pOrder.indexOf(a.id);
                        const ib = pOrder.indexOf(b.id);
                        if (ia === -1 && ib === -1) return 0;
                        if (ia === -1) return 1;
                        if (ib === -1) return -1;
                        return ia - ib;
                    });
                }

                return { ...ax, paragraphs: parasList };
            });

            if (lsOrder && Array.isArray(lsOrder.axesOrder)) {
                const aOrder = lsOrder.axesOrder;
                axesList = [...axesList].sort((a, b) => {
                    const ia = aOrder.indexOf(a.id);
                    const ib = aOrder.indexOf(b.id);
                    if (ia === -1 && ib === -1) return 0;
                    if (ia === -1) return 1;
                    if (ib === -1) return -1;
                    return ia - ib;
                });
            }

            return { ...ls, axes: axesList };
        });
    }

    function buildDidacticItemsForParagraph(paraTextAr, pIdx, totalParas, isLastAxis, levelKey, effLang) {
        const isFr = effLang === 'fr';
        const txt = String(paraTextAr || '');
        const isGeom = /متجه|إسقاط|مستقيم|هندسة|تحويل|إزاحة|تحاكي|دوران|سلمي|دائرة|مرجح|فضاء|فلكة|منظور|عقدية|مبيان/.test(txt);
        const isAnalysis = /دالة|دوال|نهايات|نهاية|اتصال|اشتقاق|مشتق|مماس|تغيرات|مقارب|لوغاريتم|أسية|أصلية|تكامل|تفاضلية/.test(txt);
        const isProbStat = /إحصاء|تعداد|احتمال|سحب|شجرة|عشوائي|معدل|مغايرة|ترتيبات|تأليفات/.test(txt);
        const isAlgLogic = /منطق|عبار|مكمم|استدلال|ترجع|حسابيات|موافق|أولي|زمرة|حلقة|جسم|فضاءات|مصفوف|حدوديات|معادل|متراجح|نظم/.test(txt);
        const isEcoFin = /مالي|فوائد|دفعات|قروض|كلفة|ربح|اقتصاد|فائض/.test(txt);

        const items = [];
        if (pIdx === 0) {
            items.push(isFr ? 'Activité préparatoire et construction du concept' : 'نشاط بنائي واستكشاف المفهوم');
            items.push(isFr ? 'Définition, notations et vocabulaire mathématique' : 'تعريف وترميز ومصطلحات رياضية');
        } else {
            items.push(isFr ? 'Propriété fondamentale / Théorème' : 'خاصية أساسية / مبرهنة');
            if (isAlgLogic || String(levelKey).includes('SM')) {
                items.push(isFr ? 'Démonstration et étapes du raisonnement' : 'البرهان الرياضي ومراحل الاستدلال');
            } else {
                items.push(isFr ? 'Explication, remarques et cas particuliers' : 'توضيح وملاحظات وحالات خاصة');
            }
        }

        if (isGeom) {
            items.push(isFr ? 'Figure géométrique, construction et interprétation' : 'الإنشاء الهندسي والتأويل في المستوى / الفضاء');
        } else if (isAnalysis) {
            items.push(isFr ? 'Interprétation graphique / Tableau de signes ou de variations' : 'التأويل المبياني وجدول الإشارة أو التغيرات');
        } else if (isProbStat) {
            items.push(isFr ? 'Schématisation (arbre / tableau) et calcul numérique' : 'النمذجة (شجرة الاختيارات / جدول) والحساب العددي');
        } else if (isEcoFin) {
            items.push(isFr ? 'Modélisation économique / financière et interprétation' : 'النمذجة المالية / الاقتصادية وتأويل النتائج');
        } else {
            items.push(isFr ? 'Exemple illustratif commenté' : 'مثال توضيحي مشروح');
        }

        items.push(isFr ? 'Application directe (Habileté N1 — Note 142-08)' : 'تطبيق مباشر على السبورة (المستوى المهاري م1)');

        if (pIdx === totalParas - 1) {
            items.push(
                isLastAxis
                    ? (isFr ? 'Exercices de synthèse et problèmes (Habiletés N2 / N3)' : 'سلسلة تمارين توليفية ومسائل (المستويان م2 / م3)')
                    : (isFr ? 'Exercice d\'application et de consolidation (N2)' : 'تمرين تطبيقي وداعم لتثبيت المحور (م2)')
            );
        }
        return items;
    }

    function decomposeAxisIntoParagraphs(ax, axIdx, totalAxes, ls, levelKey, effLang) {
        const isFr = effLang === 'fr';
        const rawTitleAr = String(ax.title || `المحور ${axIdx + 1}`).trim();
        const rawDescAr = String(ax.desc || '').trim();
        const lsFrTitle = ls.frenchTitle || ls.title || '';

        const rawParts = rawDescAr
            .split(/[،,;؛]+/)
            .map(s => s.replace(/^و\s+/, '').trim())
            .filter(Boolean);

        let segmentsAr = [];
        for (let i = 0; i < rawParts.length; i++) {
            const p = rawParts[i];
            const wordCount = p.split(/\s+/).length;
            if (segmentsAr.length > 0 && (wordCount <= 1 || p.length < 11)) {
                segmentsAr[segmentsAr.length - 1] += '، ' + p;
            } else if (segmentsAr.length === 0 && rawParts.length > 1 && (wordCount <= 1 || p.length < 11)) {
                rawParts[i + 1] = p + '، ' + rawParts[i + 1];
            } else {
                segmentsAr.push(p);
            }
        }

        if (segmentsAr.length < 2 && rawDescAr.length > 0) {
            const conjParts = rawDescAr
                .split(/\s+و(?=[اأإآبتثجحخدذرزسشصضطظعغفقكلمنهوي])/)
                .map(s => s.trim())
                .filter(Boolean);
            const conjMerged = [];
            for (let i = 0; i < conjParts.length; i++) {
                const p = conjParts[i];
                if (conjMerged.length > 0 && (p.split(/\s+/).length < 2 || p.length < 12)) {
                    conjMerged[conjMerged.length - 1] += ' و' + p;
                } else if (conjMerged.length === 0 && conjParts.length > 1 && (p.split(/\s+/).length < 2 || p.length < 12)) {
                    conjParts[i + 1] = p + ' و' + conjParts[i + 1];
                } else {
                    conjMerged.push(p);
                }
            }
            if (conjMerged.length >= 2) {
                segmentsAr = conjMerged;
            }
        }

        if (segmentsAr.length < 2) {
            const concept = rawDescAr || rawTitleAr;
            segmentsAr = [
                `التأطير النظري، التعاريف والخاصيات الأساسية: ${concept}`,
                `تقنيات الحساب، التأويل، والتمارين التطبيقية: ${rawTitleAr}`
            ];
        }

        const finalSegments = segmentsAr.slice(0, 4);
        const isLastAxis = axIdx === totalAxes - 1;

        return finalSegments.map((segAr, pIdx) => {
            const cleanSegAr = segAr.replace(/^\d+[\)\-\.]\s*/, '').trim();
            const segTitle = isFr
                ? translateMathTextToFrench(cleanSegAr, lsFrTitle, pIdx + 1)
                : cleanSegAr;

            return {
                id: `p_${pIdx + 1}`,
                title: `${pIdx + 1}) ${segTitle}`,
                items: buildDidacticItemsForParagraph(cleanSegAr, pIdx, finalSegments.length, isLastAxis, levelKey, effLang)
            };
        });
    }

    function mergeImportedAndCustomLessons(lessonsList, levelKey, effLang, effPart) {
        if (effPart !== 'lessons') return lessonsList || [];
        const store = ensureChecklistStore();
        const overridesMap = (store && typeof store.__customLessonOverrides === 'object') ? store.__customLessonOverrides : null;
        const customLessonsMap = (store && typeof store.__customLessons === 'object') ? store.__customLessons : null;

        let mergedList = (lessonsList || []).map(ls => {
            if (overridesMap && overridesMap[ls.id]) {
                const ov = overridesMap[ls.id];
                return {
                    ...ls,
                    title: ov.title || ls.title,
                    axes: Array.isArray(ov.axes) && ov.axes.length > 0 ? ov.axes : ls.axes,
                    hours: ov.hours || ls.hours,
                    isAdoptedCustom: true
                };
            }
            return ls;
        });

        const bucketKey = `${levelKey}__${effLang}`;
        const extraLessons = (customLessonsMap && Array.isArray(customLessonsMap[bucketKey]))
            ? customLessonsMap[bucketKey]
            : [];
        if (extraLessons.length > 0) {
            const existingIds = new Set(mergedList.map(l => l.id));
            extraLessons.forEach(cl => {
                if (cl && cl.id && !existingIds.has(cl.id)) {
                    mergedList.push(cl);
                    existingIds.add(cl.id);
                }
            });
        }
        return mergedList;
    }

    // =========================================================================
    // 2-مكرر. البرنامج المفصل (public/cahier-detailed-content.js)
    //    عناصر كل درس بنصها الرياضي ونوعها والقدرات المنتظرة. كل قسم (I، II…) محور،
    //    وكل عنصر فقرة عنوانها نص العنصر، وعنصرها الوحيد القابل للتأشير هو نوعه (تعريف، خاصية…).
    //    معرّفات الدروس تبدأ بـ det_ فلا تختلط بالمحتوى السابق ولا بعلاماته.
    // =========================================================================
    const DETAILED_LEVEL_MAP = {
        '2BAC_EXP': '2BSE', '2BAC_TECH': '2BSE', '2BAC_SM': '2BSM', '2BAC_ECO': '2BECO',
        '1BAC_EXP': '1BSE', '1BAC_TECH': '1BSE', '1BAC_SM': '1BSM', '1BAC_LSH': '1BLSH',
        'TCS': 'TCS', 'TCT': 'TCT', 'TCL': 'TCLSH', 'TCLSH': 'TCLSH'
    };
    const DETAILED_BADGE_FR = {
        'تذكير': 'Rappel', 'نشاط بنائي': 'Activité', 'تعريف': 'Définition', 'خاصية': 'Propriété',
        'مبرهنة': 'Théorème', 'طريقة': 'Méthode', 'تطبيق': 'Application', 'TICE': 'TICE'
    };
    const _detailedLessonsCache = {};
    const _detailedLegacyCache = { key: '', value: false };

    function getDetailedContentCode(levelKey) {
        return DETAILED_LEVEL_MAP[levelKey] || null;
    }

    function hasDetailedContent(levelKey) {
        const code = getDetailedContentCode(levelKey);
        const all = window.CAHIER_DETAILED_CONTENT;
        return Boolean(code && all && (all[code + '_S1'] || all[code + '_S2']));
    }

    function buildDetailedLessonsForLevel(levelKey, effLang) {
        const code = getDetailedContentCode(levelKey);
        const all = window.CAHIER_DETAILED_CONTENT || {};
        const cacheKey = `${code}__${effLang}`;
        if (_detailedLessonsCache[cacheKey]) return _detailedLessonsCache[cacheKey];
        const isFr = effLang === 'fr';
        const lessons = [];
        [1, 2].forEach(sem => {
            const lv = all[`${code}_S${sem}`];
            if (!lv || !Array.isArray(lv.chapters)) return;
            lv.chapters.forEach(ch => {
                const capacities = (isFr && ch.capacitiesFR && ch.capacitiesFR.length) ? ch.capacitiesFR : (ch.capacities || []);
                lessons.push({
                    id: `det_${code}_s${sem}_${ch.id}`,
                    semester: `s${sem}`,
                    order: lessons.length + 1,
                    title: (isFr && ch.fr) ? ch.fr : ch.ar,
                    frenchTitle: ch.fr || '',
                    arabicTitle: ch.ar || '',
                    hours: Number(ch.h) || 8,
                    weeksLabel: ch.w || '',
                    capacities: capacities.slice(),
                    competency: capacities.join(' · '),
                    examTarget: '',
                    detailed: true,
                    axes: (ch.sections || []).map((sec, si) => ({
                        id: `sec_${si + 1}`,
                        title: (isFr && sec.fr) ? sec.fr : sec.ar,
                        paragraphs: (sec.items || []).map((it, ii) => ({
                            id: `it_${ii + 1}`,
                            title: (isFr && it.fr) ? it.fr : it.ar,
                            badge: it.badge,
                            weight: Number(it.weight) || 1,
                            detailed: true,
                            items: [isFr ? (DETAILED_BADGE_FR[it.badge] || it.badge) : it.badge]
                        }))
                    }))
                });
            });
        });
        _detailedLessonsCache[cacheKey] = lessons;
        return lessons;
    }

    function getClassesOfLevel(levelKey) {
        const classesObj = (window.db && window.db.classes) ? window.db.classes : {};
        const allNames = Array.isArray(classesObj)
            ? classesObj.map(c => typeof c === 'string' ? c : ((c && (c.name || c.id)) || '')).filter(Boolean)
            : Object.keys(classesObj);
        const getLvl = typeof window.getCurriculumLevelForClass === 'function' ? window.getCurriculumLevelForClass : null;
        return getLvl ? allNames.filter(c => getLvl(c) === levelKey) : [];
    }

    /** هل لأقسام هذا المستوى علامات أو حصص مرتبطة بدروس المحتوى السابق؟ */
    function levelHasLegacyLessonProgress(levelKey) {
        const classes = getClassesOfLevel(levelKey);
        if (!classes.length) return false;
        const store = ensureChecklistStore();
        const logsAll = (window.db && window.db.lessonLogs) || {};
        const fingerprint = classes.map(c => `${c}:${Object.keys(store[c] || {}).length}:${(logsAll[c] || []).length}`).join('|');
        const cacheKey = `${levelKey}|${fingerprint}`;
        if (_detailedLegacyCache.key === cacheKey) return _detailedLegacyCache.value;

        const legacyIds = new Set();
        ['ar', 'fr'].forEach(lang => {
            getStructuredLessonsForTrack(levelKey, lang, 'lessons', { forceLegacy: true }).forEach(l => { if (l && l.id) legacyIds.add(l.id); });
        });
        const value = classes.some(cls => {
            const keys = Object.keys(store[cls] || {});
            if (keys.some(k => legacyIds.has(k.split('::')[0]))) return true;
            return (logsAll[cls] || []).some(l => l && l.structuredLessonId && legacyIds.has(l.structuredLessonId));
        });
        _detailedLegacyCache.key = cacheKey;
        _detailedLegacyCache.value = value;
        return value;
    }

    /**
     * المحتوى المفصل مفعَّل: باختيار الأستاذ إن اختار، وإلا تلقائيا للمستويات التي لم تُسجَّل
     * فيها علامات على دروس المحتوى السابق (حتى لا يتغير مؤشر الإنجاز في الأقسام الجارية).
     */
    function isDetailedContentActive(levelKey) {
        if (!hasDetailedContent(levelKey)) return false;
        const pref = (window.db && window.db.cahierDetailedContent && window.db.cahierDetailedContent[levelKey]) || '';
        if (pref === 'on') return true;
        if (pref === 'off') return false;
        return !levelHasLegacyLessonProgress(levelKey);
    }

    function setDetailedContentMode(levelKey, on, opts) {
        const lvl = levelKey || state.levelKey;
        if (!window.db || !hasDetailedContent(lvl)) return;
        if (!window.db.cahierDetailedContent || typeof window.db.cahierDetailedContent !== 'object') window.db.cahierDetailedContent = {};
        window.db.cahierDetailedContent[lvl] = on ? 'on' : 'off';
        Object.keys(_generatedSyllabusCache).forEach(k => delete _generatedSyllabusCache[k]);
        state.selectedLessonId = '';
        state.selectedAxisId = 'all';
        state.selectedParagraphId = 'all';
        state.matrixLessonId = 'all';
        state.pendingChecks && state.pendingChecks.clear && state.pendingChecks.clear();
        persistDbSafely();
        if (typeof window.showToast === 'function' && !(opts && opts.silent)) {
            window.showToast(on
                ? '✓ تم تفعيل المحتوى المفصل للدروس (نص التعريفات والخاصيات والمبرهنات والقدرات المنتظرة). الحصص المسجلة سابقا محفوظة كما هي.'
                : 'تم الرجوع إلى المحتوى السابق للدروس. الحصص المسجلة محفوظة كما هي.', 'success');
        }
        renderAll();
    }

    // =========================================================================
    // ترقية الأقسام الجارية إلى المحتوى المفصل مع نقل التقدم (جدول مطابقة يؤكده الأستاذ)
    //   - كل درس سابق فيه علامات يُطابَق آليا مع درس مفصل أو أكثر حسب العنوان.
    //   - تُنقل نسبة إنجازه إلى عناصر الدرس المفصل بترتيب البرنامج، بتواريخ العلامات السابقة.
    //   - لا يُحذف شيء: العلامات السابقة والحصص تبقى، ويمكن الرجوع إلى المحتوى السابق.
    // =========================================================================
    const UPGRADE_GENERIC_TOKENS = new Set(['دوال', 'دالة', 'عددية', 'عددي', 'مستوى', 'فضاء', 'حساب', 'جزء', 'أول', 'اول', 'ثاني', 'تطبيقاته', 'وتطبيقاته', 'تطبيقاتها', 'مبادئ', 'وتمثيلها', 'مبياني',
        'dans', 'les', 'des', 'une', 'sur', 'avec', 'pour', 'aux', 'plan', 'espace', 'fonction', 'fonctions', 'numérique', 'numériques', 'partie', 'application', 'applications', 'étude', 'calcul', 'notions']);
    const upgradeState = { open: false, targets: {}, percents: {} };

    function upgradeTokens(s) {
        return normTitle(String(s || '').replace(/ℤ/g, 'z').replace(/ℕ/g, 'in').replace(/ℝ/g, 'ir').replace(/[–—]/g, ' '))
            .split(' ')
            .map(w => (w.length > 4 && w.startsWith('و') ? w.slice(1) : w))
            .map(w => w.replace(/^ال/, ''))
            .filter((w, i, arr) => w.length >= 3 && arr.indexOf(w) === i);
    }

    /** رقم الجزء في العنوان (الجزء الأول / الجزء 2 / Partie 1…) أو 0 */
    function upgradePartNumber(s) {
        const t = String(s || '');
        if (/(الجزء|جزء|partie|part)\s*(الأول|الاول|1|I\b)/i.test(t)) return 1;
        if (/(الجزء|جزء|partie|part)\s*(الثاني|2|II\b)/i.test(t)) return 2;
        return 0;
    }

    function upgradeTitleScore(a, b) {
        const pa = upgradePartNumber(a);
        const pb = upgradePartNumber(b);
        if (pa && pb && pa !== pb) return 0;
        const inSpace = (t) => /فضاء|فضائي|espace/i.test(String(t || ''));
        if (inSpace(a) !== inSpace(b)) return 0;
        const ta = upgradeTokens(a);
        const tb = upgradeTokens(b);
        if (!ta.length || !tb.length) return 0;
        const shared = ta.filter(w => tb.includes(w));
        const strong = shared.filter(w => !UPGRADE_GENERIC_TOKENS.has(w));
        if (!strong.length) return 0;
        if (shared.length < 2 && Math.min(ta.length, tb.length) > 1) return 0;
        return shared.length / Math.min(ta.length, tb.length);
    }

    function getLegacyLessonsForLevel(levelKey) {
        const byId = new Map();
        ['ar', 'fr'].forEach(lang => getStructuredLessonsForTrack(levelKey, lang, 'lessons', { forceLegacy: true })
            .forEach(l => { if (l && l.id && !byId.has(l.id)) byId.set(l.id, l); }));
        return Array.from(byId.values());
    }

    function autoUpgradeTargets(legacyLesson, detailedLessons) {
        const names = [legacyLesson.title, legacyLesson.arabicTitle, legacyLesson.frenchTitle].filter(Boolean);
        const candidates = detailedLessons
            .filter(d => names.some(n => Math.max(upgradeTitleScore(n, d.arabicTitle), upgradeTitleScore(n, d.frenchTitle)) >= 0.6));
        const sameSemester = candidates.filter(d => d.semester === legacyLesson.semester);
        return (sameSemester.length ? sameSemester : candidates).map(d => d.id);
    }

    function listLessonItemKeys(lesson) {
        const keys = [];
        (lesson.axes || []).forEach(ax => (ax.paragraphs || []).forEach(p => (p.items || []).forEach((_, idx) => keys.push(makeItemKey(lesson.id, ax.id, p.id, idx)))));
        return keys;
    }

    /** خطة الترقية لكل قسم من أقسام المستوى: الدروس السابقة ذات العلامات ← الدروس المفصلة وعدد العناصر المنقولة */
    function buildUpgradePlan(levelKey) {
        const lvl = levelKey || state.levelKey;
        const detailed = buildDetailedLessonsForLevel(lvl, 'ar');
        const detById = new Map(detailed.map(d => [d.id, d]));
        const legacy = getLegacyLessonsForLevel(lvl);
        const store = ensureChecklistStore();
        const classes = getClassesOfLevel(lvl);

        const plan = classes.map(cls => {
            const recs = store[cls] || {};
            const rows = [];
            legacy.forEach(l => {
                const keys = listLessonItemKeys(l);
                const doneRecs = keys.map(k => recs[k]).filter(Boolean);
                if (!doneRecs.length) return;
                const override = upgradeState.targets[l.id];
                const targets = (override !== undefined ? (override ? [override] : []) : autoUpgradeTargets(l, detailed)).filter(id => detById.has(id));
                const autoPct = Math.round((doneRecs.length / keys.length) * 100);
                const pctKey = `${cls}::${l.id}`;
                const pct = upgradeState.percents[pctKey] !== undefined ? upgradeState.percents[pctKey] : autoPct;
                const dates = doneRecs.map(r => r.date).filter(Boolean).sort();
                rows.push({ legacyLessonId: l.id, legacyTitle: l.title, semester: l.semester, done: doneRecs.length, total: keys.length, autoPct, pct, dates, targets });
            });

            // توزيع العناصر: كل درس سابق يملأ دروسه المفصلة بالتتابع؛ وإذا اشترك أكثر من درس سابق في درس مفصل واحد يؤخذ المتوسط الموزون
            const perDetailed = new Map();
            rows.forEach(r => {
                const pool = r.targets.map(id => detById.get(id));
                const poolSize = pool.reduce((n, d) => n + listLessonItemKeys(d).length, 0);
                let remaining = Math.round((Math.max(0, Math.min(100, r.pct)) / 100) * poolSize);
                r.toMark = remaining;
                pool.forEach(d => {
                    const size = listLessonItemKeys(d).length;
                    const take = Math.min(size, remaining);
                    remaining -= take;
                    if (!perDetailed.has(d.id)) perDetailed.set(d.id, []);
                    perDetailed.get(d.id).push({ take, size, weight: r.total, single: r.targets.length === 1, dates: r.dates });
                });
            });
            const marks = [];
            perDetailed.forEach((contribs, detId) => {
                const d = detById.get(detId);
                const keys = listLessonItemKeys(d);
                let count;
                if (contribs.length > 1 && contribs.every(c => c.single)) {
                    const w = contribs.reduce((n, c) => n + c.weight, 0) || 1;
                    count = Math.round(contribs.reduce((n, c) => n + c.take * c.weight, 0) / w);
                } else {
                    count = Math.max(...contribs.map(c => c.take));
                }
                const dates = contribs.flatMap(c => c.dates).sort();
                keys.slice(0, count).forEach((k, i) => {
                    if (recs[k]) return;
                    const date = dates.length ? dates[Math.min(dates.length - 1, Math.floor((i * dates.length) / Math.max(1, count)))] : '';
                    marks.push({ key: k, date });
                });
            });
            return { className: cls, rows, marks };
        });
        return { levelKey: lvl, detailed, classes: plan.filter(p => p.rows.length) };
    }

    function applyUpgradePlan(levelKey) {
        const lvl = levelKey || state.levelKey;
        if (!hasDetailedContent(lvl)) return 0;
        const plan = buildUpgradePlan(lvl);
        const today = window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA');
        let marked = 0;
        plan.classes.forEach(c => c.marks.forEach(m => {
            const date = m.date || today;
            let week = null;
            try { week = computeSchoolWeekNumber(date); } catch (e) { week = null; }
            setClassCheckRecord(c.className, m.key, { date, week, sessionType: 'cours', updatedAt: new Date().toISOString(), migratedFromLegacy: true });
            marked++;
        }));
        if (!window.db.cahierDetailedContent || typeof window.db.cahierDetailedContent !== 'object') window.db.cahierDetailedContent = {};
        window.db.cahierDetailedContent[`__upgrade_${lvl}`] = { date: today, marked, classes: plan.classes.map(c => c.className) };
        upgradeState.open = false;
        upgradeState.targets = {};
        upgradeState.percents = {};
        setDetailedContentMode(lvl, true, { silent: true });
        if (typeof window.showToast === 'function') {
            window.showToast(`✓ تمت الترقية إلى المحتوى المفصل ونُقل التقدم: ${marked} عنصرا في ${plan.classes.length} ${plan.classes.length === 1 ? 'قسم' : 'أقسام'}. العلامات والحصص السابقة محفوظة.`, 'success');
        }
        return marked;
    }

    function buildUpgradePanelHtml(levelKey) {
        const plan = buildUpgradePlan(levelKey);
        const lvlJs = escJsAttr(plan.levelKey);
        const detOptions = (selected) => `<option value="" ${selected.length ? '' : 'selected'}>— لا يُنقل —</option>` + plan.detailed
            .map(d => `<option value="${esc(d.id)}" ${selected[0] === d.id ? 'selected' : ''}>${d.semester === 's2' ? 'أ2' : 'أ1'} · ${esc(d.title)}</option>`).join('');
        const tables = plan.classes.map(c => `
            <div class="sc-upgrade-class">
                <div class="sc-upgrade-class-title">${esc(c.className)} <small>· ${c.marks.length} عنصرا سيُؤشَّر في المحتوى المفصل</small></div>
                <table class="sc-upgrade-table">
                    <thead><tr><th>الدرس في المحتوى السابق</th><th>الإنجاز السابق</th><th>يقابله في المحتوى المفصل</th><th>النسبة المنقولة</th></tr></thead>
                    <tbody>${c.rows.map(r => {
                        const names = r.targets.map(id => (plan.detailed.find(d => d.id === id) || {}).title).filter(Boolean);
                        return `<tr>
                            <td>${esc(r.legacyTitle)}</td>
                            <td>${r.done}/${r.total} (${r.autoPct}%)</td>
                            <td>
                                <select onchange="window.StructuredCahier.setUpgradeTarget('${escJsAttr(r.legacyLessonId)}', this.value)">${detOptions(r.targets)}</select>
                                ${names.length > 1 ? `<div class="sc-upgrade-multi">يشمل: ${names.map(esc).join(' + ')}</div>` : ''}
                            </td>
                            <td><input type="number" min="0" max="100" step="5" value="${r.pct}" onchange="window.StructuredCahier.setUpgradePercent('${escJsAttr(c.className)}', '${escJsAttr(r.legacyLessonId)}', this.value)" aria-label="النسبة المنقولة"> %</td>
                        </tr>`;
                    }).join('')}</tbody>
                </table>
            </div>`).join('');
        return `
            <div class="sc-upgrade-panel" role="dialog" aria-label="ترقية الأقسام الجارية إلى المحتوى المفصل">
                <div class="sc-upgrade-intro">
                    <strong>نقل التقدم إلى المحتوى المفصل</strong>
                    <span>طابقنا كل درس سجلت فيه علامات مع ما يقابله في المحتوى المفصل. تُؤشَّر عناصر الدرس المفصل بترتيب البرنامج حسب النسبة المنقولة، وبتواريخ علاماتك السابقة. راجع الجدول وعدّل ما يلزم ثم أكّد. لا يُحذف شيء: الحصص المسجلة والعلامات السابقة تبقى كما هي.</span>
                </div>
                ${tables || '<div class="sc-today-muted">لا توجد علامات سابقة تحتاج إلى نقل.</div>'}
                <div class="sc-upgrade-actions">
                    <button type="button" class="sc-upgrade-confirm" onclick="window.StructuredCahier.applyUpgradePlan('${lvlJs}')">✓ تأكيد الترقية ونقل التقدم</button>
                    <button type="button" onclick="window.StructuredCahier.setUpgradePanelOpen(false)">إلغاء</button>
                </div>
            </div>`;
    }

    /** عرض الصيغ ($...$) في عناوين العناصر المفصلة */
    function renderDetailedMathIn(hostIds) {
        if (!isDetailedContentActive(state.levelKey) || typeof window.renderMathInContainer !== 'function') return;
        const hosts = hostIds.map(id => document.getElementById(id)).filter(h => h && h.textContent.includes('$'));
        if (!hosts.length) return;
        const run = () => hosts.forEach(h => { try { window.renderMathInContainer(h); } catch (e) {} });
        if (typeof window.renderMathInElement === 'function') run();
        else if (typeof window.ensureKatexLoaded === 'function') window.ensureKatexLoaded().then(run).catch(() => {});
    }

    /** شريط اختيار المحتوى (مفصل / سابق) لمستوى القسم الحالي */
    function buildDetailedContentNoticeHtml() {
        const lvl = state.levelKey;
        if (!hasDetailedContent(lvl)) return '';
        const active = isDetailedContentActive(lvl);
        const hasLegacy = levelHasLegacyLessonProgress(lvl);
        if (active) {
            return `<div class="sc-detailed-notice" style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; background:#f0fdf4; border:1px solid #86efac; color:#166534; padding:6px 10px; border-radius:8px; font-size:0.76rem; font-weight:800;">
                <span>📚 المحتوى المفصل للدروس مفعَّل: نص كل تعريف وخاصية ومبرهنة، والقدرات المنتظرة.</span>
                <button type="button" id="btnDetailedContentOff" onclick="window.StructuredCahier.setDetailedContentMode('${escJsAttr(lvl)}', false)" style="background:#ffffff; border:1px solid #86efac; color:#166534; padding:3px 9px; border-radius:6px; font-size:0.72rem; font-weight:800; cursor:pointer;">الرجوع إلى المحتوى السابق</button>
            </div>`;
        }
        return `<div class="sc-detailed-notice" style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; background:#eff6ff; border:1px solid #93c5fd; color:#1e3a8a; padding:6px 10px; border-radius:8px; font-size:0.76rem; font-weight:800;">
            <span>📚 يتوفر محتوى مفصل لهذا المستوى: نص التعريفات والخاصيات والمبرهنات والقدرات المنتظرة.${hasLegacy ? ' الحصص المسجلة تبقى كما هي، لكن مؤشر إنجاز الدروس يبدأ من جديد مع المحتوى المفصل.' : ''}</span>
            <span style="display:inline-flex; gap:6px; flex-wrap:wrap;">
                ${hasLegacy ? `<button type="button" id="btnDetailedUpgrade" onclick="window.StructuredCahier.setUpgradePanelOpen(${upgradeState.open ? 'false' : 'true'})" style="background:#047857; border:none; color:#ffffff; padding:4px 10px; border-radius:6px; font-size:0.72rem; font-weight:800; cursor:pointer;">${upgradeState.open ? 'إخفاء جدول الترقية' : 'الترقية مع نقل التقدم…'}</button>` : ''}
                <button type="button" id="btnDetailedContentOn" onclick="window.StructuredCahier.setDetailedContentMode('${escJsAttr(lvl)}', true)" style="background:#1d4ed8; border:none; color:#ffffff; padding:4px 10px; border-radius:6px; font-size:0.72rem; font-weight:800; cursor:pointer;">${hasLegacy ? 'استعمال المحتوى المفصل دون نقل' : 'استعمال المحتوى المفصل'}</button>
            </span>
        </div>${hasLegacy && upgradeState.open ? buildUpgradePanelHtml(lvl) : ''}`;
    }

    function getStructuredLessonsForTrack(levelKey, lang, part, opts) {
        const effLang = lang === 'fr' ? 'fr' : 'ar';
        const effPart = part || 'lessons';

        if (effPart === 'startup') {
            return applyCustomParagraphItems(buildPart1StartupForTrack(levelKey, effLang));
        }
        if (effPart === 'exams') {
            return applyCustomParagraphItems(buildPart3ExamsForTrack(levelKey, effLang));
        }
        if (effPart === 'annex') {
            return applyCustomParagraphItems(buildPart4AnnexForTrack(levelKey, effLang));
        }

        if (effPart !== 'lessons') {
            const partData = OFFICIAL_PARTS_TEMPLATES[effPart];
            return applyCustomParagraphItems((partData && (partData[effLang] || partData.ar)) || []);
        }

        if (!(opts && opts.forceLegacy) && isDetailedContentActive(levelKey)) {
            return applyCustomParagraphItems(mergeImportedAndCustomLessons(buildDetailedLessonsForLevel(levelKey, effLang), levelKey, effLang, effPart));
        }

        if (levelKey === '2BAC_EXP') {
            const base2Bac = effLang === 'fr' ? STRUCTURED_2BAC_EXP_FR : STRUCTURED_2BAC_EXP_AR;
            return applyCustomParagraphItems(mergeImportedAndCustomLessons(base2Bac, levelKey, effLang, effPart));
        }
        if (levelKey === 'TCS' && effLang === 'fr') {
            return applyCustomParagraphItems(mergeImportedAndCustomLessons(STRUCTURED_TCS_FR, levelKey, effLang, effPart));
        }

        const cacheKey = `${levelKey}__${effLang}`;
        if (_generatedSyllabusCache[cacheKey]) {
            return applyCustomParagraphItems(mergeImportedAndCustomLessons(_generatedSyllabusCache[cacheKey], levelKey, effLang, effPart));
        }

        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = cur[levelKey] || cur.TCS || cur['2BAC_EXP'];
        if (!trackObj || !trackObj.semesters) return [];

        const lessons = [];
        ['s1', 's2'].forEach(semKey => {
            const sem = trackObj.semesters[semKey];
            if (!sem || !Array.isArray(sem.lessons)) return;
            sem.lessons.forEach((ls, lsIdx) => {
                const rawAxes = Array.isArray(ls.axes) ? ls.axes : [];
                const builtAxes = rawAxes.map((ax, axIdx) => {
                    const rawTitleAr = ax.title || `المحور ${axIdx + 1}`;
                    const axTitle = effLang === 'fr'
                        ? translateMathTextToFrench(rawTitleAr, ls.frenchTitle || ls.title, axIdx + 1)
                        : rawTitleAr;
                    const paragraphs = decomposeAxisIntoParagraphs(ax, axIdx, rawAxes.length, ls, levelKey, effLang);

                    return {
                        id: `ax_${axIdx + 1}`,
                        title: axTitle,
                        paragraphs
                    };
                });

                lessons.push({
                    id: `${levelKey}_${effLang}_${semKey}_${ls.id || (lsIdx + 1)}`,
                    semester: semKey,
                    order: ls.order || (lessons.length + 1),
                    title: (effLang === 'fr' && ls.frenchTitle) ? ls.frenchTitle : ls.title,
                    frenchTitle: ls.frenchTitle || '',
                    arabicTitle: ls.title || '',
                    hours: ls.hours || ls.plannedHours || 8,
                    competency: ls.competency || '',
                    examTarget: ls.examTarget || '',
                    axes: builtAxes
                });
            });
        });

        _generatedSyllabusCache[cacheKey] = lessons;
        return applyCustomParagraphItems(mergeImportedAndCustomLessons(lessons, levelKey, effLang, effPart));
    }

    // =========================================================================
    // 3. طبقة التخزين والمزامنة الثنائية مع db.cahierChecklist و db.lessonLogs
    // =========================================================================
    function ensureChecklistStore() {
        if (!window.db || typeof window.db !== 'object') return {};
        if (!window.db.cahierChecklist || typeof window.db.cahierChecklist !== 'object') {
            window.db.cahierChecklist = {};
        }
        return window.db.cahierChecklist;
    }

    function makeItemKey(lessonId, axisId, paraId, itemIdx) {
        return `${lessonId}::${axisId}::${paraId}::${itemIdx}`;
    }

    function getClassCheckRecord(className, itemKey) {
        const store = ensureChecklistStore();
        const clsMap = store[className];
        if (!clsMap || typeof clsMap !== 'object') return null;
        return clsMap[itemKey] || null;
    }

    function setClassCheckRecord(className, itemKey, recordOrNull) {
        const store = ensureChecklistStore();
        if (!store[className] || typeof store[className] !== 'object') {
            store[className] = {};
        }
        if (recordOrNull) {
            store[className][itemKey] = recordOrNull;
        } else {
            delete store[className][itemKey];
        }
    }

    function getItemMetaNote(levelKey, itemKey) {
        const store = ensureChecklistStore();
        const notesKey = `__notes_${levelKey}`;
        return (store[notesKey] && store[notesKey][itemKey]) || '';
    }

    function setItemMetaNote(levelKey, itemKey, noteText) {
        const store = ensureChecklistStore();
        const notesKey = `__notes_${levelKey}`;
        if (!store[notesKey] || typeof store[notesKey] !== 'object') {
            store[notesKey] = {};
        }
        if (noteText && String(noteText).trim()) {
            store[notesKey][itemKey] = String(noteText).trim();
        } else {
            delete store[notesKey][itemKey];
        }
    }

    function getItemWeekStamp(levelKey, itemKey) {
        const store = ensureChecklistStore();
        const weeksKey = `__weeks_${levelKey}`;
        return (store[weeksKey] && store[weeksKey][itemKey]) || '';
    }

    function setItemWeekStamp(levelKey, itemKey, weekVal) {
        const store = ensureChecklistStore();
        const weeksKey = `__weeks_${levelKey}`;
        if (!store[weeksKey] || typeof store[weeksKey] !== 'object') {
            store[weeksKey] = {};
        }
        if (weekVal) {
            store[weeksKey][itemKey] = String(weekVal);
        } else {
            delete store[weeksKey][itemKey];
        }
    }

    function getParallelClassesForLevel(levelKey, activeClass) {
        const classesObj = (window.db && window.db.classes) ? window.db.classes : {};
        const allNames = Array.isArray(classesObj)
            ? classesObj.map(c => typeof c === 'string' ? c : ((c && (c.name || c.id)) || '')).filter(Boolean)
            : Object.keys(classesObj);
        const getLvl = typeof window.getCurriculumLevelForClass === 'function'
            ? window.getCurriculumLevelForClass
            : () => 'TCS';
        const matched = allNames.filter(c => getLvl(c) === levelKey);
        if (activeClass && !matched.includes(activeClass) && allNames.includes(activeClass)) {
            matched.unshift(activeClass);
        }
        if (matched.length === 0 && activeClass) return [activeClass];
        if (matched.length === 0 && allNames.length > 0) return [allNames[0]];
        return matched;
    }

    function countLessonCompletedItems(className, lesson) {
        let total = 0;
        let done = 0;
        (lesson.axes || []).forEach(ax => {
            (ax.paragraphs || []).forEach(p => {
                (p.items || []).forEach((_, idx) => {
                    total++;
                    if (className && getClassCheckRecord(className, makeItemKey(lesson.id, ax.id, p.id, idx))) {
                        done++;
                    }
                });
            });
        });
        return { total, done };
    }

    // مزامنة العناصر المؤشر عليها (✓) إلى سجل الحصص الرسمي db.lessonLogs[className]
    function resolveOfficialParagraphType(paraTitle, pickedItems) {
        const joined = `${paraTitle || ''} ${(pickedItems || []).join(' ')}`;
        if (/فرض|مراقبة|تقويم|رائز|تشخيصي|تفييئ|contrôle|devoir|évaluation|diagnostique|test/i.test(joined)) {
            return 'evaluation';
        }
        if (/توليف|مسألة|امتحان|وطني|تجريبي|تعمق|synthèse|problème|examen|approfondissement/i.test(joined)) {
            return 'synthesis';
        }
        if (/ملخص|خلاصة|تذكير|مكتسبات|قواعد|résumé|rappel|bilan|prérequis/i.test(joined) && !/تعريف|خاصية|مبرهنة|définition|propriété|théorème/i.test(joined)) {
            return 'summary';
        }
        const hasConcept = (pickedItems || []).some(t => /تعريف|نشاط|خاصية|مبرهنة|نتيجة|برهان|تأويل|مبيان|définition|activité|propriété|théorème|corollaire|interprétation/i.test(t));
        const hasApplication = (pickedItems || []).some(t => /تمارين|تمرين|تطبيق|مثال|أمثلة|سلسلة|تصحيح|exercice|application|exemple|série|correction/i.test(t));
        if (hasApplication && !hasConcept) {
            return 'application';
        }
        return 'construct';
    }

    function buildStructuredAxesFromSelection(lesson, selectedItemKeysSet) {
        const axesResult = [];
        (lesson.axes || []).forEach(ax => {
            const paraResult = [];
            (ax.paragraphs || []).forEach(p => {
                const pickedItems = [];
                (p.items || []).forEach((itemLabel, idx) => {
                    const key = makeItemKey(lesson.id, ax.id, p.id, idx);
                    if (selectedItemKeysSet.has(key)) {
                        pickedItems.push(itemLabel);
                    }
                });
                if (pickedItems.length > 0 && p.detailed) {
                    // عنصر من البرنامج المفصل: نوعه ثم نصه (مثال: «تعريف: الاتصال في نقطة ...»)
                    paraResult.push({
                        title: `${pickedItems[0]}: ${p.title}`,
                        type: /^(تطبيق|Application)$/.test(pickedItems[0]) ? 'application' : 'construct',
                        content: '',
                        techContent: ''
                    });
                } else if (pickedItems.length > 0) {
                    paraResult.push({
                        title: p.title,
                        type: resolveOfficialParagraphType(p.title, pickedItems),
                        content: pickedItems.join(' • '),
                        techContent: ''
                    });
                }
            });
            if (paraResult.length > 0) {
                axesResult.push({
                    title: ax.title,
                    color: '#f8fafc',
                    techNotes: '',
                    paragraphs: paraResult
                });
            }
        });
        return axesResult;
    }

    function buildSummaryFromStructuredAxes(lesson, structuredAxes, lang) {
        const lines = [];
        const isFr = lang === 'fr';
        lines.push(`${isFr ? 'Chapitre' : 'الدرس'}: ${lesson.title}`);
        structuredAxes.forEach((ax, aIdx) => {
            lines.push(`${aIdx + 1}. ${ax.title}:`);
            (ax.paragraphs || []).forEach(p => {
                lines.push(p.content ? `   - ${p.title}: ${p.content}` : `   - ${p.title}`);
            });
        });
        return lines.join('\n');
    }

    function persistDbSafely() {
        if (typeof window.saveDB === 'function') {
            try { window.saveDB(); } catch (e) {}
        }
        if (window.PedagogicalStore && typeof window.PedagogicalStore.notifyPedagogicalStoreUpdated === 'function') {
            try { window.PedagogicalStore.notifyPedagogicalStoreUpdated('structured-cahier-update'); } catch (e) {}
        }
    }

    function inferSessionTypeFromCheckedItems(part, structuredAxes, fallbackType) {
        const pickedTexts = [];
        (structuredAxes || []).forEach(ax => {
            if (ax.title) pickedTexts.push(ax.title);
            (ax.paragraphs || []).forEach(p => {
                if (p.content) pickedTexts.push(p.content);
            });
        });
        const combined = pickedTexts.join(' ');
        if (part === 'exams') {
            const hasPassation = /تمرير\s+وتدوين\s+موضوع\s+الفرض\s+المحروس|إنجاز\s+وتمرير\s+الفرض\s+المحروس|passation\s+et\s+consignation|passation\s+du\s+devoir\s+surveillé|passation.*ds\b/i.test(combined);
            const hasHomework = /فرض\s*منزلي|الفرض\s+المنزلي|devoir\s+libre/i.test(combined);
            const hasCorrection = /تصحيح|تقرير|عناصر\s+الإجابة|correction|statistiques|rapport/i.test(combined);
            if (hasPassation) return 'controle';
            if (hasHomework && !hasCorrection) return 'homework';
            if (hasCorrection && !hasHomework) return 'correction';
            if (hasHomework && /توزيع|distribution/i.test(combined)) return 'homework';
            if (hasCorrection) return 'correction';
            return 'controle';
        }
        if (part === 'startup') {
            return /دعم|استدراك|تذكير|remédiation|soutien|rappel/i.test(combined) ? 'soutien' : 'cours';
        }
        if (part === 'annex') {
            return /دعم|استدراك|معالجة|مراجعة|soutien|remédiation|rattrapage/i.test(combined) ? 'soutien' : 'exercices';
        }
        if (!fallbackType || fallbackType === 'cours') {
            const itemOnly = (structuredAxes || []).flatMap(ax => (ax.paragraphs || []).map(p => p.content || '')).join(' ');
            const hasConcept = /تعريف|نشاط|خاصية|مبرهنة|نتيجة|برهان|définition|activité|propriété|théorème|corollaire/i.test(itemOnly);
            const hasApp = /تمارين|تمرين|تطبيق|سلسلة|exercices?|application|série/i.test(itemOnly);
            if (hasApp && !hasConcept) return 'exercices';
        }
        return fallbackType || 'cours';
    }

    function computeNextSessionNum(logs) {
        if (!Array.isArray(logs) || logs.length === 0) return '1';
        let maxNum = logs.length;
        logs.forEach(l => {
            const parsed = parseInt(l && l.sessionNum, 10);
            if (Number.isFinite(parsed) && parsed > maxNum) maxNum = parsed;
        });
        return String(maxNum + 1);
    }

    function syncCheckedItemsToLessonLog(className, lesson, itemKeysArray, options) {
        if (!className || !lesson || !Array.isArray(itemKeysArray) || itemKeysArray.length === 0) return null;
        if (!window.db) return null;
        if (!window.db.lessonLogs) window.db.lessonLogs = {};
        if (!Array.isArray(window.db.lessonLogs[className])) window.db.lessonLogs[className] = [];

        const opts = options || {};
        const levelKeyForCls = (typeof window.getCurriculumLevelForClass === 'function' && window.getCurriculumLevelForClass(className)) || state.levelKey;
        const date = opts.date || document.getElementById('lessonLogDate')?.value || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
        const timeSlotSel = document.getElementById('lessonLogTimeSlot')?.value || '';
        const timeSlot = opts.timeSlot || (timeSlotSel === 'custom' ? String(document.getElementById('lessonLogCustomTime')?.value || '').trim() : timeSlotSel);
        const duration = opts.duration || document.getElementById('lessonLogDuration')?.value || String(getDefaultSessionDurationForTrack(levelKeyForCls));
        const formSessionType = document.getElementById('lessonLogSessionType')?.value || 'cours';
        const homework = opts.homework !== undefined ? opts.homework : (document.getElementById('lessonLogHomework')?.value?.trim() || '');
        const notes = opts.notes !== undefined ? opts.notes : (document.getElementById('lessonLogNotes')?.value?.trim() || '');
        const weekNum = opts.weekNum || computeSchoolWeekNumber(date);

        // If matrix quick-sync on same date & lesson, merge with existing auto-synced log for that date & lesson
        const logs = window.db.lessonLogs[className];
        let existingIdx = -1;
        if (opts.mergeSameDateLesson) {
            existingIdx = logs.findIndex(l =>
                l && l.date === date &&
                l.structuredLessonId === lesson.id &&
                l.source === 'STRUCTURED_CAHIER_CHECKLIST'
            );
        }

        const mergedKeys = new Set(itemKeysArray);
        if (existingIdx >= 0 && Array.isArray(logs[existingIdx].cahierItemIds)) {
            logs[existingIdx].cahierItemIds.forEach(k => mergedKeys.add(k));
        }

        const structuredAxes = buildStructuredAxesFromSelection(lesson, mergedKeys);
        const axesTitles = structuredAxes.map(a => a.title);
        const summary = buildSummaryFromStructuredAxes(lesson, structuredAxes, opts.lang || 'ar');
        const sessionType = opts.sessionType || inferSessionTypeFromCheckedItems(opts.part || 'lessons', structuredAxes, formSessionType);

        // Mark all itemKeys in db.cahierChecklist for this class
        itemKeysArray.forEach(k => {
            setClassCheckRecord(className, k, {
                date,
                week: weekNum,
                sessionType,
                updatedAt: new Date().toISOString()
            });
        });

        const sessionNumberStr = existingIdx >= 0 ? logs[existingIdx].sessionNum : computeNextSessionNum(logs);
        const isMassarAuto = state.massarAutoSync !== false;
        const massarSyncCode = `MSR-${state.levelKey}-${weekNum}-${sessionNumberStr}`;

        const record = {
            id: existingIdx >= 0 ? logs[existingIdx].id : `sc_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            date,
            weekNum,
            sessionNum: sessionNumberStr,
            timeSlot,
            duration,
            sessionType,
            number: lesson.title,
            title: axesTitles.join(' | '),
            axes: structuredAxes,
            summary,
            homework,
            homeworkDueDate: opts.homeworkDueDate || document.getElementById('lessonLogHomeworkDueDate')?.value || '',
            homeworkCompleted: existingIdx >= 0 ? Boolean(logs[existingIdx].homeworkCompleted) : false,
            notes,
            structuredLessonId: lesson.id,
            cahierPart: opts.part || 'lessons',
            cahierItemIds: Array.from(mergedKeys),
            source: 'STRUCTURED_CAHIER_CHECKLIST',
            massarSynced: isMassarAuto,
            massarSyncCode,
            massarTrack: state.levelKey,
            massarSemester: lesson.semester || state.semester || 's1',
            massarSyncedAt: isMassarAuto ? new Date().toISOString() : '',
            updatedAt: new Date().toISOString()
        };

        if (typeof window.resolveLessonLegalReference === 'function') {
            record.legalReference = window.resolveLessonLegalReference(className, record, sessionType);
        }

        if (existingIdx >= 0) {
            logs[existingIdx] = record;
        } else {
            logs.push(record);
        }

        if (isMassarAuto) {
            registerMassarSyncedRecord(className, record);
        }

        return record;
    }

    function registerMassarSyncedRecord(className, logRecord) {
        if (!className || !logRecord) return;
        const store = ensureChecklistStore();
        if (!store.__massarSyncRegistry || typeof store.__massarSyncRegistry !== 'object') {
            store.__massarSyncRegistry = {};
        }
        if (!store.__massarSyncRegistry[className] || typeof store.__massarSyncRegistry[className] !== 'object') {
            store.__massarSyncRegistry[className] = { lastSyncedAt: '', records: {} };
        }
        const reg = store.__massarSyncRegistry[className];
        reg.lastSyncedAt = new Date().toISOString();
        reg.records[logRecord.id] = {
            id: logRecord.id,
            syncCode: logRecord.massarSyncCode || `MSR-${state.levelKey}-${logRecord.weekNum || 1}`,
            date: logRecord.date,
            lesson: logRecord.number,
            axes: logRecord.title,
            sessionType: logRecord.sessionType,
            duration: logRecord.duration,
            syncedAt: reg.lastSyncedAt
        };
    }

    function getMassarSyncStatsForClass(className) {
        if (!className || !window.db || !window.db.lessonLogs) {
            return { totalLogs: 0, syncedLogs: 0, syncedAxes: 0, lastSyncedAt: '' };
        }
        const logs = Array.isArray(window.db.lessonLogs[className]) ? window.db.lessonLogs[className] : [];
        const store = ensureChecklistStore();
        const reg = (store.__massarSyncRegistry && store.__massarSyncRegistry[className]) || null;
        let syncedLogs = 0;
        let syncedAxes = 0;
        logs.forEach(l => {
            if (!l) return;
            if (l.massarSynced || (reg && reg.records && reg.records[l.id])) {
                syncedLogs++;
                syncedAxes += Array.isArray(l.axes) ? l.axes.length : 1;
            }
        });
        return {
            totalLogs: logs.length,
            syncedLogs,
            syncedAxes,
            lastSyncedAt: (reg && reg.lastSyncedAt) || ''
        };
    }

    function removeItemFromAutoSyncedLog(className, lesson, itemKey, dateStr) {
        if (!window.db || !window.db.lessonLogs || !Array.isArray(window.db.lessonLogs[className])) return;
        const logs = window.db.lessonLogs[className];
        const idx = logs.findIndex(l =>
            l &&
            l.source === 'STRUCTURED_CAHIER_CHECKLIST' &&
            l.structuredLessonId === lesson.id &&
            (!dateStr || l.date === dateStr) &&
            Array.isArray(l.cahierItemIds) &&
            l.cahierItemIds.includes(itemKey)
        );
        if (idx < 0) return;
        const remaining = logs[idx].cahierItemIds.filter(k => k !== itemKey);
        if (remaining.length === 0) {
            logs.splice(idx, 1);
        } else {
            const set = new Set(remaining);
            const structuredAxes = buildStructuredAxesFromSelection(lesson, set);
            logs[idx].cahierItemIds = remaining;
            logs[idx].axes = structuredAxes;
            logs[idx].title = structuredAxes.map(a => a.title).join(' | ');
            logs[idx].summary = buildSummaryFromStructuredAxes(lesson, structuredAxes, state.lang);
            logs[idx].updatedAt = new Date().toISOString();
        }
    }

    // =========================================================================
    // 4. الحالة الداخلية للمكوّن (UI State)
    // =========================================================================
    const state = {
        mode: 'selector', // 'selector' | 'matrix' | 'timeline'
        part: 'lessons',  // 'lessons' | 'startup' | 'exams'
        levelKey: '2BAC_EXP',
        lang: 'ar',       // 'ar' | 'fr'
        semester: 's1',   // 's1' | 's2' | 'all'
        selectedLessonId: '',
        selectedAxisId: 'all',
        selectedParagraphId: 'all',
        selectorSearch: '',
        pendingChecks: new Set(),
        parallelTargets: new Set(),
        showManualEditor: false,
        matrixDate: (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA')),
        matrixLessonId: 'all',
        matrixSearch: '',
        matrixNotebookStyle: true,
        matrixFullBinderPrint: false,
        customElementText: '',
        showNewLessonDropdown: false,
        newLessonDropdownAnchor: 'selector', // 'top' | 'selector'
        newLessonDropdownScope: 'all_tracks', // 'track' | 'all_tracks'
        newLessonSearchQuery: '',
        massarAutoSync: true,
        autoSyncAnnualDistribution: true,
        includeGuidanceNotesInAdminReport: true,
        timelineSemester: 'all', // 'all' | 's1' | 's2'
        timelineFilter: 'all',   // 'all' | 'completed' | 'in_progress' | 'planned'
        progressCardExpanded: false,
        progressCardSemester: 'all', // 'all' | 's1' | 's2'
        progressCardStatus: 'all',   // 'all' | 'completed' | 'in_progress' | 'planned'
        progressCardSearch: '',
        progressCardExpandedLessons: new Set(),
        dragContext: null,
        lastSyncedClass: ''
    };

    function reconstructChecklistFromExistingLogs(className) {
        if (!className || !window.db || !window.db.lessonLogs) return 0;
        const logs = Array.isArray(window.db.lessonLogs[className]) ? window.db.lessonLogs[className] : [];
        if (logs.length === 0) return 0;

        let classLevelKey = state.levelKey;
        if (typeof window.getCurriculumLevelForClass === 'function') {
            const detected = window.getCurriculumLevelForClass(className);
            if (detected) classLevelKey = detected;
        }

        const lessonsAr = getStructuredLessonsForTrack(classLevelKey, 'ar', 'lessons');
        const lessonsFr = getStructuredLessonsForTrack(classLevelKey, 'fr', 'lessons');
        const fallbackAr = classLevelKey !== state.levelKey ? getStructuredLessonsForTrack(state.levelKey, 'ar', 'lessons') : [];
        const fallbackFr = classLevelKey !== state.levelKey ? getStructuredLessonsForTrack(state.levelKey, 'fr', 'lessons') : [];
        const allCatalog = [...lessonsAr, ...lessonsFr, ...fallbackAr, ...fallbackFr];
        let syncedCount = 0;

        const normStr = (s) => String(s || '').trim().toLowerCase().replace(/[\s\-_،,.:;()[\]«»]+/g, ' ');
        const stripOrderPrefix = (s) => normStr(String(s || '').replace(/^(المحور|محور|فقرة|الفقرة|درس|الدرس|axe|paragraphe|chapitre)?\s*[0-9ivx]+[\s)\-.:—]+/i, ''));

        logs.forEach(log => {
            if (!log) return;
            const date = log.date || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
            const weekNum = log.weekNum || computeSchoolWeekNumber(date);
            const sType = log.sessionType || 'cours';

            if (Array.isArray(log.cahierItemIds) && log.cahierItemIds.length > 0) {
                log.cahierItemIds.forEach(itemKey => {
                    if (!getClassCheckRecord(className, itemKey)) {
                        setClassCheckRecord(className, itemKey, { date, week: weekNum, sessionType: sType, updatedAt: new Date().toISOString() });
                        setItemWeekStamp(classLevelKey, itemKey, weekNum);
                        syncedCount++;
                    }
                });
                return;
            }

            const logLessonTitle = normStr(log.number || log.lesson || log.title || '');
            const strippedLessonTitle = stripOrderPrefix(log.number || log.lesson || log.title || '');
            if (!logLessonTitle && !log.structuredLessonId) return;

            const matchedLesson = allCatalog.find(ls => {
                if (log.structuredLessonId && ls.id === log.structuredLessonId) return true;
                const t1 = normStr(ls.title);
                const t2 = normStr(ls.arabicTitle);
                const t3 = normStr(ls.frenchTitle);
                const s1 = stripOrderPrefix(ls.title);
                return (t1 && (logLessonTitle.includes(t1) || t1.includes(logLessonTitle))) ||
                       (s1 && strippedLessonTitle && (strippedLessonTitle.includes(s1) || s1.includes(strippedLessonTitle))) ||
                       (t2 && (logLessonTitle.includes(t2) || t2.includes(logLessonTitle))) ||
                       (t3 && (logLessonTitle.includes(t3) || t3.includes(logLessonTitle)));
            });
            if (!matchedLesson) return;

            const logAxes = Array.isArray(log.axes) ? log.axes : [];
            const fullLogText = normStr(`${log.title || ''} ${log.summary || ''} ${log.content || ''} ${logAxes.map(a => (typeof a === 'object' ? `${a.title || ''} ${(a.paragraphs || []).map(p => `${p.title || ''} ${p.content || ''}`).join(' ')}` : a)).join(' ')}`);

            let anyAxisMatchedForLog = false;
            (matchedLesson.axes || []).forEach(ax => {
                const axNorm = normStr(ax.title);
                const axStripped = stripOrderPrefix(ax.title);
                const axisMentioned = Boolean(
                    (axNorm && fullLogText.includes(axNorm)) ||
                    (axStripped && axStripped.length >= 4 && fullLogText.includes(axStripped)) ||
                    logAxes.some(la => {
                        const laTitle = stripOrderPrefix(typeof la === 'object' ? la.title : la);
                        return laTitle && axStripped && (laTitle.includes(axStripped) || axStripped.includes(laTitle));
                    })
                );

                // فحص الفقرات المذكورة صراحةً داخل هذا المحور
                const mentionedParas = new Set();
                (ax.paragraphs || []).forEach(p => {
                    const pNorm = stripOrderPrefix(p.title);
                    if (pNorm && pNorm.length >= 3 && fullLogText.includes(pNorm)) {
                        mentionedParas.add(p.id);
                    }
                });

                (ax.paragraphs || []).forEach(p => {
                    const paraMentioned = mentionedParas.has(p.id);
                    // إذا ذُكر المحور في الحصة دون تخصيص فقرة بعينها، يتم اعتبار فقرات المحور منجزة ومزامنتها مع التوزيع السنوي
                    const shouldMarkEntireParagraph = paraMentioned || (axisMentioned && mentionedParas.size === 0);

                    if (axisMentioned || paraMentioned) {
                        anyAxisMatchedForLog = true;
                        const pItems = p.items || [];
                        const explicitlyMentionedItemIndices = [];
                        pItems.forEach((itemLabel, idx) => {
                            const iNorm = normStr(itemLabel);
                            if (iNorm && iNorm.length >= 3 && fullLogText.includes(iNorm)) {
                                explicitlyMentionedItemIndices.push(idx);
                            }
                        });

                        pItems.forEach((itemLabel, idx) => {
                            const key = makeItemKey(matchedLesson.id, ax.id, p.id, idx);
                            // لا تُؤشَّر إلا فقرة معنية بالحصة (مذكورة، أو المحور كله دون تخصيص فقرة)؛
                            // ذكرُ كلمة مثل «تعريف» أو «مثال» في الحصة لا يكفي لتأشير فقرات أخرى من المحور.
                            const shouldCheckItem = shouldMarkEntireParagraph && (p.detailed || explicitlyMentionedItemIndices.length === 0
                                ? true
                                : explicitlyMentionedItemIndices.includes(idx));
                            if (shouldCheckItem) {
                                if (!getClassCheckRecord(className, key)) {
                                    setClassCheckRecord(className, key, { date, week: weekNum, sessionType: sType, updatedAt: new Date().toISOString() });
                                    setItemWeekStamp(classLevelKey, key, weekNum);
                                    syncedCount++;
                                }
                            }
                        });
                    }
                });
            });

            if (!anyAxisMatchedForLog && Array.isArray(matchedLesson.axes) && matchedLesson.axes.length > 0) {
                const firstAx = matchedLesson.axes[0];
                const firstPara = Array.isArray(firstAx.paragraphs) && firstAx.paragraphs[0];
                if (firstAx && firstPara && Array.isArray(firstPara.items)) {
                    firstPara.items.forEach((_, idx) => {
                        const key = makeItemKey(matchedLesson.id, firstAx.id, firstPara.id, idx);
                        if (!getClassCheckRecord(className, key)) {
                            setClassCheckRecord(className, key, { date, week: weekNum, sessionType: sType, updatedAt: new Date().toISOString() });
                            setItemWeekStamp(classLevelKey, key, weekNum);
                            syncedCount++;
                        }
                    });
                }
            }
        });

        return syncedCount;
    }

    function syncStateWithActiveClass(forceClass) {
        const cls = forceClass || document.getElementById('lessonLogClassSelect')?.value || '';
        if (!cls) return;
        const store = ensureChecklistStore();
        if (typeof store.__includeGuidanceNotesInAdminReport === 'boolean') {
            state.includeGuidanceNotesInAdminReport = store.__includeGuidanceNotesInAdminReport;
        }
        if (state.lastSyncedClass !== cls) {
            state.lastSyncedClass = cls;
            if (typeof window.getCurriculumLevelForClass === 'function') {
                const detectedLvl = window.getCurriculumLevelForClass(cls);
                if (detectedLvl) state.levelKey = detectedLvl;
            }
            state.lang = detectClassIsBiof(cls) ? 'fr' : 'ar';
            state.parallelTargets = new Set([cls]);
            state.pendingChecks.clear();
            state.selectedLessonId = '';
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.selectorSearch = '';
            state.progressCardSearch = '';
            state.progressCardSemester = 'all';
            state.progressCardStatus = 'all';
            if (state.progressCardExpandedLessons) state.progressCardExpandedLessons.clear();
            reconstructChecklistFromExistingLogs(cls);
        }
    }

    function getFilteredLessons() {
        const all = getStructuredLessonsForTrack(state.levelKey, state.lang, state.part);
        if (state.part !== 'lessons' || state.semester === 'all') return all;
        const filtered = all.filter(l => l.semester === state.semester);
        return filtered.length > 0 ? filtered : all;
    }

    function getActiveLesson() {
        const list = getFilteredLessons();
        if (list.length === 0) return null;
        let found = list.find(l => l.id === state.selectedLessonId);
        if (!found) {
            // اختر تلقائياً أول درس غير مكتمل للقسم الحالي
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            found = list.find(l => {
                const c = countLessonCompletedItems(cls, l);
                return c.total > 0 && c.done < c.total;
            }) || list[0];
            state.selectedLessonId = found.id;
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
        }
        return found;
    }

    /**
     * الدرس الذي تُنسب إليه حصة في برنامج معيّن (معرّف واحد أو ''):
     *  1) الدرس المرتبط بها (structuredLessonId) إن كان في هذا البرنامج، أو مقابله بالترتيب في نسخة اللغة الأخرى؛
     *  2) وإلا الدرس الأقرب عنوانا (upgradeTitleScore ≥ 0.6، وعند التساوي الأسبق في البرنامج)؛
     *  3) وإلا أول درس يطابق العنوان بالطريقة السابقة دون تعارض الجزء الأول/الثاني.
     * الحصص المرتبطة بدروس المحتوى السابق بعد الترقية تمر بالخطوتين 2 و3.
     */
    const _logLessonCache = { key: '', map: new Map() };
    function resolveLogLessonId(log, levelKey, ownCatalog, catalogs) {
        const linked = String((log && log.structuredLessonId) || '');
        const lNum = String((log && (log.number || log.lesson)) || '').trim();
        const cacheKey = `${levelKey}|${ownCatalog.map(x => x.id).join(',')}`;
        if (_logLessonCache.key !== cacheKey) { _logLessonCache.key = cacheKey; _logLessonCache.map = new Map(); }
        const memoKey = `${linked}\u0001${lNum}`;
        if (_logLessonCache.map.has(memoKey)) return _logLessonCache.map.get(memoKey);

        let result = '';
        if (linked) {
            if (ownCatalog.some(x => x.id === linked)) result = linked;
            else {
                for (const c of catalogs) {
                    const idx = c.findIndex(x => x.id === linked);
                    if (idx >= 0 && c.length === ownCatalog.length) { result = ownCatalog[idx].id; break; }
                }
            }
        }
        if (!result && lNum) {
            let best = null;
            let bestScore = 0;
            ownCatalog.forEach(x => {
                const sc = Math.max(...[x.title, x.arabicTitle, x.frenchTitle].filter(Boolean).map(t => (normTitle(t) === normTitle(lNum) ? 1 : upgradeTitleScore(lNum, t))), 0);
                if (sc > bestScore) { bestScore = sc; best = x; }
            });
            if (best && bestScore >= 0.6) result = best.id;
            else {
                const p = upgradePartNumber(lNum);
                const hit = ownCatalog.find(x => [x.title, x.arabicTitle, x.frenchTitle].filter(Boolean)
                    .some(t => isTitleMatchNormalized(lNum, t) && !(p && upgradePartNumber(t) && upgradePartNumber(t) !== p)));
                if (hit) result = hit.id;
            }
        }
        _logLessonCache.map.set(memoKey, result);
        return result;
    }

    // استخراج المعطيات التربوية الرسمية للدرس (التوجيهات التربوية 2007 + المذكرة 142-08)
    function getLessonOfficialMeta(levelKey, lesson, className) {
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const track = cur[levelKey] || cur.TCS || {};
        const s1Lessons = ((track.semesters && track.semesters.s1 && track.semesters.s1.lessons) || []).map(ol => ({ ...ol, _sem: 's1' }));
        const s2Lessons = ((track.semesters && track.semesters.s2 && track.semesters.s2.lessons) || []).map(ol => ({ ...ol, _sem: 's2' }));
        const allOfficial = [...s1Lessons, ...s2Lessons];

        let matched = null;
        if (lesson) {
            const candidateTitles = [lesson.title, lesson.arabicTitle, lesson.frenchTitle].filter(Boolean);
            matched = allOfficial.find(ol => {
                const offTitles = [ol.title, ol.frenchTitle].filter(Boolean);
                return candidateTitles.some(ct => offTitles.some(ot => isTitleMatchNormalized(ct, ot)));
            });
            if (!matched && lesson.order) {
                const sameSemPool = lesson.semester === 's2' ? s2Lessons : (lesson.semester === 's1' ? s1Lessons : allOfficial);
                matched = sameSemPool.find(ol => ol.order === lesson.order) || null;
            }
        }

        const plannedHours = (lesson && Number(lesson.hours)) || (matched && Number(matched.hours)) || 8;
        const examTarget = (lesson && lesson.examTarget) || (matched && matched.examTarget) || 'الفرض المحروس المبرمج وفق المذكرة 142-08';
        const competency = (matched && matched.competency) || (lesson && lesson.competency) || 'تملك المفاهيم الرياضية وتوظيفها في حل مسائل وتطبيقات وفق التوجيهات التربوية 2007.';

        let loggedHours = 0;
        const catalogs = (className && lesson) ? ['ar', 'fr'].map(lg => getStructuredLessonsForTrack(levelKey, lg, 'lessons')) : [];
        const ownCatalog = catalogs.find(c => c.some(x => x.id === lesson.id));
        if (ownCatalog && window.db && window.db.lessonLogs && Array.isArray(window.db.lessonLogs[className])) {
            // كل حصة تُحسب لدرس واحد فقط: درسها المرتبط إن وُجد في البرنامج، وإلا الأقرب عنوانا
            window.db.lessonLogs[className].forEach(l => {
                if (l && resolveLogLessonId(l, levelKey, ownCatalog, catalogs) === lesson.id) {
                    loggedHours += parseDurationHours(l.duration ?? l.hours, levelKey);
                }
            });
        } else if (className && lesson && window.db && window.db.lessonLogs && Array.isArray(window.db.lessonLogs[className])) {
            window.db.lessonLogs[className].forEach(l => {
                if (!l) return;
                const lNum = String(l.number || l.lesson || '').trim();
                const matchesTitle = [lesson.title, lesson.arabicTitle, lesson.frenchTitle]
                    .filter(Boolean)
                    .some(t => isTitleMatchNormalized(lNum, t));
                const linkedId = String(l.structuredLessonId || '');
                const partClash = upgradePartNumber(lNum) && upgradePartNumber(lesson.title || lesson.arabicTitle) && upgradePartNumber(lNum) !== upgradePartNumber(lesson.title || lesson.arabicTitle);
                if (linkedId === lesson.id || (matchesTitle && !partClash && !linkedId.startsWith('det_'))) {
                    loggedHours += parseDurationHours(l.duration ?? l.hours, levelKey);
                }
            });
        }

        const isLitTrack = ['TCL', 'TCLSH', '1BAC_LSH', '2BAC_LSH', '1BAC_ARTS', '2BAC_ARTS'].includes(levelKey);
        const taxonomySummary = isLitTrack
            ? 'م1: تطبيق مباشر (60%) · م2: استحضار وتوليف (40%)'
            : 'م1: تطبيق مباشر (40%) · م2: استحضار وتوظيف (45%) · م3: توليف وتعمق (15%)';

        return {
            trackName: track.shortName || track.name || levelKey,
            coefficient: track.coefficient ?? 5,
            weeklyHours: track.weeklyHours ?? 5,
            examsPerSemester: track.examsPerSemester ?? track.numberOfExams ?? 3,
            examDurationHours: Number(track.examDurationHours || track.examDuration) || 2,
            continuousWeight: track.continuousWeight ?? 0,
            note142Summary: track.note142Summary || taxonomySummary,
            taxonomySummary,
            plannedHours,
            loggedHours,
            examTarget,
            competency
        };
    }

    // توليد وقراءة الملاحظات التوجيهية البيداغوجية لكل فقرة (التوجيهات التربوية 2007 + المذكرة 142-08)
    function getDefaultParagraphGuidanceNote(lesson, axis, paragraph) {
        const pTitle = String((paragraph && paragraph.title) || '');
        const itemsJoined = Array.isArray(paragraph && paragraph.items) ? paragraph.items.join(' ') : '';
        const text = `${pTitle} ${itemsJoined}`;

        if (/توليف|مسائل|امتحان|وطني|تجريبي|تعمق|synthèse|problème|examen/i.test(text)) {
            return 'توجيه بيداغوجي (مذكرة 142-08): التركيز على وضعيات التوليف والتعمق (15%) والربط بين المفاهيم وبناء الاستدلال الرياضي.';
        }
        if (/مبيان|هندس|تأويل|مماس|فرع|مقارب|إنشاء|منحنى|graphique|géométrique|interprétation|tangente|branche|courbe/i.test(text)) {
            return 'توجيه بيداغوجي (التوجيهات التربوية 2007): ربط التأويل المبياني والهندسي بالصياغة الجبرية وتدريب المتعلمين على القراءة المبيانية الدقيقة.';
        }
        if (/مبرهنة|برهان|استدلال|ترجع|تفاوت|رتابة|théorème|démonstration|récurrence|monotonie/i.test(text)) {
            return 'توجيه بيداغوجي: التحقق من شروط تطبيق المبرهنة بدقة وتنمية مهارة البرهان الرياضي واستحضار المكتسبات (45% وفق المذكرة 142-08).';
        }
        if (/تطبيق|تمارين|حساب|عمليات|جدول|نهايات|مشتقة|application|exercice|calcul|tableau|limite|dérivée/i.test(text)) {
            return 'توجيه بيداغوجي: تثبيت القواعد والمهارات الإجرائية عبر تطبيقات مباشرة ومتدرجة (40% وفق مذكرة التقويم 142-08).';
        }
        return 'توجيه بيداغوجي (التوجيهات التربوية 2007): الانطلاق من نشاط بنائي لاستخلاص المفهوم وصياغة التعريف والخاصية مع أمثلة تطبيقية مباشرة.';
    }

    function getParagraphGuidanceNote(levelKey, lesson, axis, paragraph) {
        if (!lesson || !axis || !paragraph) return '';
        const store = ensureChecklistStore();
        const gKey = `__paraGuidance_${levelKey || state.levelKey}`;
        const pKey = `${lesson.id}::${axis.id}::${paragraph.id}`;
        if (store[gKey] && store[gKey][pKey]) {
            return store[gKey][pKey];
        }
        // Check if any item in this paragraph has a matrix note
        const itemNotes = [];
        (paragraph.items || []).forEach((_, idx) => {
            const n = getItemMetaNote(levelKey || state.levelKey, makeItemKey(lesson.id, axis.id, paragraph.id, idx));
            if (n) itemNotes.push(n);
        });
        if (itemNotes.length > 0) {
            return itemNotes.join(' · ');
        }
        return getDefaultParagraphGuidanceNote(lesson, axis, paragraph);
    }

    function setParagraphGuidanceNote(levelKey, lessonId, axisId, paraId, noteText) {
        const store = ensureChecklistStore();
        const gKey = `__paraGuidance_${levelKey || state.levelKey}`;
        if (!store[gKey] || typeof store[gKey] !== 'object') {
            store[gKey] = {};
        }
        const pKey = `${lessonId}::${axisId}::${paraId}`;
        const trimmed = String(noteText || '').trim();
        if (trimmed) {
            store[gKey][pKey] = trimmed;
        } else {
            delete store[gKey][pKey];
        }
    }

    // استخراج حصيلة المحاور والفقرات المنجزة للقسم لتصديرها إلى التقرير الإداري الشامل أو التوزيع السنوي الوزاري
    function getCompletedCahierReportForClass(className, options = {}) {
        const activeCls = document.getElementById('lessonLogClassSelect')?.value || '';
        const cls = className || activeCls || '';
        const includeGuidanceNotes = options.includeGuidanceNotes !== false;
        const scopeSem = options.semester || 'annual'; // 'annual' | 's1' | 's2'
        const includeAllLessons = Boolean(options.includeAllLessons);
        const includePendingChecks = Boolean(options.includePendingChecks) && (!cls || !activeCls || cls === activeCls);

        let levelKey = state.levelKey;
        if (cls && typeof window.getCurriculumLevelForClass === 'function') {
            const detected = window.getCurriculumLevelForClass(cls);
            if (detected) levelKey = detected;
        }
        const lang = cls ? (detectClassIsBiof(cls) ? 'fr' : 'ar') : state.lang;

        if (cls) {
            reconstructChecklistFromExistingLogs(cls);
        }

        const allLessons = getStructuredLessonsForTrack(levelKey, lang, 'lessons').filter(l => {
            if (scopeSem === 's1' || scopeSem === 's2') return l.semester === scopeSem;
            return true;
        });

        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = cur[levelKey] || cur.TCS || {};
        const todayIso = (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
        const todayWeek = computeSchoolWeekNumber(todayIso) || 1;

        let totalPlannedLessons = allLessons.length;
        let completedLessonsCount = 0;
        let inProgressLessonsCount = 0;
        let totalPlannedAxes = 0;
        let completedAxesCount = 0;
        let fullyCompletedAxesCount = 0;
        let inProgressAxesCount = 0;
        let totalPlannedParagraphs = 0;
        let completedParagraphsCount = 0;
        let fullyCompletedParagraphsCount = 0;
        let inProgressParagraphsCount = 0;
        let totalPlannedHours = 0;
        let totalLoggedHours = 0;
        let totalItemsAll = 0;
        let doneItemsAll = 0;

        const lessonsReport = [];

        allLessons.forEach((lesson, lIdx) => {
            const meta = getLessonOfficialMeta(levelKey, lesson, cls);
            let lessonTotalItems = 0;
            let lessonDoneItems = 0;

            const completedAxesList = [];
            (lesson.axes || []).forEach((ax, aIdx) => {
                totalPlannedAxes++;
                let axTotalItems = 0;
                let axDoneItems = 0;
                let axDoneParas = 0;
                let axFullyDoneParas = 0;
                const axTotalParas = (ax.paragraphs || []).length;
                let axLastDate = '';
                let axActualWeek = '';
                const completedParasList = [];

                (ax.paragraphs || []).forEach(p => {
                    totalPlannedParagraphs++;
                    const pItems = p.items || [];
                    const completedItemLabels = [];
                    let lastDate = '';
                    let weekNum = '';

                    pItems.forEach((itemLabel, idx) => {
                        axTotalItems++;
                        lessonTotalItems++;
                        const key = makeItemKey(lesson.id, ax.id, p.id, idx);
                        const rec = cls ? getClassCheckRecord(cls, key) : null;
                        const isPendingSelected = includePendingChecks && state.pendingChecks.has(key);
                        if (rec || isPendingSelected) {
                            axDoneItems++;
                            lessonDoneItems++;
                            completedItemLabels.push(itemLabel);
                            const effDate = (rec && rec.date) || todayIso;
                            const effWeek = (rec && rec.week) || computeSchoolWeekNumber(effDate) || todayWeek;
                            if (effDate && (!lastDate || effDate >= lastDate)) {
                                lastDate = effDate;
                                weekNum = effWeek;
                            }
                            if (effDate && (!axLastDate || effDate >= axLastDate)) {
                                axLastDate = effDate;
                                axActualWeek = effWeek;
                            }
                        }
                    });

                    const isParaFullyDone = pItems.length > 0 && completedItemLabels.length >= pItems.length;
                    const isParaStarted = completedItemLabels.length > 0;
                    if (isParaStarted) {
                        completedParagraphsCount++;
                        axDoneParas++;
                        if (isParaFullyDone) {
                            fullyCompletedParagraphsCount++;
                            axFullyDoneParas++;
                        } else {
                            inProgressParagraphsCount++;
                        }
                    }

                    if (isParaStarted || includeAllLessons) {
                        const paraPct = pItems.length > 0 ? Math.round((completedItemLabels.length / pItems.length) * 100) : 0;
                        completedParasList.push({
                            paraId: p.id,
                            title: p.title,
                            completedItems: completedItemLabels,
                            allItems: pItems,
                            doneCount: completedItemLabels.length,
                            totalCount: pItems.length,
                            pct: paraPct,
                            isFullyDone: isParaFullyDone,
                            status: isParaFullyDone ? 'completed' : (isParaStarted ? 'in_progress' : 'pending'),
                            statusLabel: isParaFullyDone
                                ? 'فقرة مكتملة في التوزيع السنوي ✓'
                                : (isParaStarted ? 'فقرة قيد الإنجاز في التوزيع السنوي ⏳' : 'فقرة مبرمجة في التوزيع السنوي ○'),
                            lastDate,
                            weekNum,
                            guidanceNote: includeGuidanceNotes ? getParagraphGuidanceNote(levelKey, lesson, ax, p) : ''
                        });
                    }
                });

                const isAxisFullyDone = axTotalItems > 0 && axDoneItems >= axTotalItems;
                const isAxisStarted = axDoneItems > 0;
                const axPct = axTotalItems > 0 ? Math.round((axDoneItems / axTotalItems) * 100) : 0;

                if (isAxisStarted) {
                    completedAxesCount++;
                    if (isAxisFullyDone) fullyCompletedAxesCount++;
                    else inProgressAxesCount++;
                }

                if (completedParasList.length > 0 || includeAllLessons) {
                    completedAxesList.push({
                        axisId: ax.id,
                        axisOrder: aIdx + 1,
                        title: ax.title,
                        doneItems: axDoneItems,
                        totalItems: axTotalItems,
                        doneParagraphs: axDoneParas,
                        fullyDoneParagraphs: axFullyDoneParas,
                        totalParagraphs: axTotalParas,
                        pct: axPct,
                        isFullyDone: isAxisFullyDone,
                        isInProgress: isAxisStarted && !isAxisFullyDone,
                        status: isAxisFullyDone ? 'completed' : (isAxisStarted ? 'in_progress' : 'pending'),
                        statusLabel: isAxisFullyDone
                            ? 'مكتمل الإنجاز وفق التوزيع السنوي الوزاري ✓'
                            : (isAxisStarted ? 'قيد الإنجاز في التوزيع السنوي الوزاري ⏳' : 'مبرمج في التوزيع السنوي الوزاري ○'),
                        lastDate: axLastDate,
                        actualWeek: axActualWeek,
                        paragraphs: completedParasList
                    });
                }
            });

            totalPlannedHours += meta.plannedHours;
            totalLoggedHours += meta.loggedHours;
            totalItemsAll += lessonTotalItems;
            doneItemsAll += lessonDoneItems;

            if (lessonTotalItems > 0 && lessonDoneItems >= lessonTotalItems) completedLessonsCount++;
            else if (lessonDoneItems > 0 || meta.loggedHours > 0) inProgressLessonsCount++;

            if (completedAxesList.length > 0 || meta.loggedHours > 0 || includeAllLessons) {
                const pct = lessonTotalItems > 0 ? Math.round((lessonDoneItems / lessonTotalItems) * 100) : (meta.loggedHours > 0 ? 50 : 0);
                lessonsReport.push({
                    lessonId: lesson.id,
                    order: lesson.order || (lIdx + 1),
                    title: lesson.title,
                    semester: lesson.semester || 's1',
                    semesterLabel: lesson.semester === 's2' ? 'الأسدس الثاني (د2)' : 'الأسدس الأول (د1)',
                    plannedHours: meta.plannedHours,
                    loggedHours: meta.loggedHours,
                    doneItems: lessonDoneItems,
                    totalItems: lessonTotalItems,
                    pct,
                    examTarget: meta.examTarget,
                    competency: meta.competency,
                    axes: completedAxesList
                });
            }
        });

        const overallProgressPct = totalItemsAll > 0 ? Math.round((doneItemsAll / totalItemsAll) * 100) : 0;
        const axesCompletionPct = totalPlannedAxes > 0 ? Math.round((completedAxesCount / totalPlannedAxes) * 100) : 0;
        const paragraphsCompletionPct = totalPlannedParagraphs > 0 ? Math.round((completedParagraphsCount / totalPlannedParagraphs) * 100) : 0;

        return {
            className: cls,
            levelKey,
            lang,
            trackName: trackObj.shortName || trackObj.name || levelKey,
            weeklyHours: trackObj.weeklyHours || 5,
            coefficient: trackObj.coefficient || 5,
            includeGuidanceNotes,
            totalPlannedLessons,
            totalLessonsCount: totalPlannedLessons,
            completedLessonsCount,
            inProgressLessonsCount,
            totalPlannedAxes,
            totalAxesCount: totalPlannedAxes,
            completedAxesCount,
            fullyCompletedAxesCount,
            inProgressAxesCount,
            axesCompletionPct,
            totalPlannedParagraphs,
            totalParagraphsCount: totalPlannedParagraphs,
            completedParagraphsCount,
            fullyCompletedParagraphsCount,
            inProgressParagraphsCount,
            paragraphsCompletionPct,
            totalPlannedHours,
            totalLoggedHours,
            totalItemsAll,
            doneItemsAll,
            completedItemsCount: doneItemsAll,
            overallProgressPct,
            overallCompletionPct: overallProgressPct,
            lessons: lessonsReport
        };
    }

    // بناء معطيات العرض الزمني (Timeline View) والتوزيع السنوي المعتمد من طرف وزارة التربية الوطنية (34 أسبوعاً)
    function buildAnnualTimelineDataset(className, options = {}) {
        const cls = className || document.getElementById('lessonLogClassSelect')?.value || '';
        const report = getCompletedCahierReportForClass(cls, {
            includeGuidanceNotes: true,
            includeAllLessons: true,
            includePendingChecks: options.includePendingChecks !== false,
            semester: 'annual'
        });
        const weeklyHours = Math.max(2, Number(report.weeklyHours) || 5);
        const todayIso = (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
        const currentSchoolWeek = Math.max(1, Math.min(34, computeSchoolWeekNumber(todayIso) || 1));

        let cumulativeHoursS1 = 0;
        let cumulativeHoursS2 = 0;

        const timelineLessons = report.lessons.map((ls) => {
            const isS2 = ls.semester === 's2';
            const baseWeekOffset = isS2 ? 17 : 0;
            const prevHours = isS2 ? cumulativeHoursS2 : cumulativeHoursS1;
            const nextHours = prevHours + ls.plannedHours;
            if (isS2) cumulativeHoursS2 = nextHours;
            else cumulativeHoursS1 = nextHours;

            const proposedStartWeek = Math.min(34, baseWeekOffset + Math.max(1, Math.floor(prevHours / weeklyHours) + 1));
            const proposedEndWeek = Math.min(34, Math.max(proposedStartWeek, baseWeekOffset + Math.ceil(nextHours / weeklyHours)));
            const lessonWeekSpan = Math.max(1, (proposedEndWeek - proposedStartWeek) + 1);

            // توزيع أسابيع الإنجاز المقترحة على محاور الدرس وفق التوزيع السنوي الوزاري
            const totalAxesInLesson = Math.max(1, (ls.axes || []).length);
            const enrichedAxes = (ls.axes || []).map((ax, aIdx) => {
                const relStart = Math.floor((aIdx / totalAxesInLesson) * lessonWeekSpan);
                const relEnd = Math.max(relStart, Math.ceil(((aIdx + 1) / totalAxesInLesson) * lessonWeekSpan) - 1);
                const axisProposedStartWeek = Math.min(34, proposedStartWeek + relStart);
                const axisProposedEndWeek = Math.min(34, Math.max(axisProposedStartWeek, proposedStartWeek + relEnd));
                return {
                    ...ax,
                    lessonId: ls.lessonId,
                    lessonOrder: ls.order,
                    lessonTitle: ls.title,
                    semester: ls.semester,
                    axisProposedStartWeek,
                    axisProposedEndWeek
                };
            });

            // حساب التقدم المفترض لهذا الدرس في الأسبوع الدراسي الحالي وفق التوزيع السنوي المقترح
            let expectedLessonPct = 0;
            if (currentSchoolWeek > proposedEndWeek) {
                expectedLessonPct = 100;
            } else if (currentSchoolWeek >= proposedStartWeek) {
                const span = Math.max(1, (proposedEndWeek - proposedStartWeek) + 1);
                const elapsed = (currentSchoolWeek - proposedStartWeek) + 1;
                expectedLessonPct = Math.min(100, Math.round((elapsed / span) * 100));
            }

            // استخراج تواريخ وأسابيع الإنجاز الفعلي للدرس
            const actualDates = [];
            const actualWeeks = [];
            enrichedAxes.forEach(ax => {
                (ax.paragraphs || []).forEach(p => {
                    if (p.lastDate) actualDates.push(p.lastDate);
                    if (p.weekNum) actualWeeks.push(Number(p.weekNum));
                });
            });
            actualDates.sort();
            actualWeeks.sort((a, b) => a - b);

            const firstActualDate = actualDates[0] || '';
            const lastActualDate = actualDates[actualDates.length - 1] || '';
            const firstActualWeek = actualWeeks[0] || null;
            const lastActualWeek = actualWeeks[actualWeeks.length - 1] || null;

            let status = 'planned'; // 'completed' | 'in_progress' | 'planned'
            if (ls.pct >= 100) status = 'completed';
            else if (ls.pct > 0 || ls.loggedHours > 0) status = 'in_progress';

            let pacingStatus = 'on_track'; // 'ahead' | 'on_track' | 'behind'
            let pacingLabel = 'مساير للتوزيع السنوي';
            let pacingColor = '#047857';
            let pacingBg = '#ecfdf5';

            if (ls.pct >= 100) {
                if (currentSchoolWeek < proposedStartWeek) {
                    pacingStatus = 'ahead';
                    pacingLabel = 'مكتمل قبل الموعد المقترح';
                    pacingColor = '#1d4ed8';
                    pacingBg = '#eff6ff';
                } else {
                    pacingStatus = 'on_track';
                    pacingLabel = 'مكتمل وفق التوزيع السنوي ✓';
                    pacingColor = '#047857';
                    pacingBg = '#ecfdf5';
                }
            } else if (ls.pct >= expectedLessonPct + 15) {
                pacingStatus = 'ahead';
                pacingLabel = 'متقدم عن التوزيع السنوي';
                pacingColor = '#1d4ed8';
                pacingBg = '#eff6ff';
            } else if (expectedLessonPct - ls.pct >= 25) {
                pacingStatus = 'behind';
                pacingLabel = 'متأخر عن التوزيع السنوي المقترح';
                pacingColor = '#b91c1c';
                pacingBg = '#fef2f2';
            } else if (ls.pct > 0) {
                pacingStatus = 'on_track';
                pacingLabel = 'قيد الإنجاز وفق التوزيع السنوي';
                pacingColor = '#0369a1';
                pacingBg = '#f0f9ff';
            } else {
                pacingStatus = 'on_track';
                pacingLabel = `مبرمج للأسبوع أ${proposedStartWeek} – أ${proposedEndWeek}`;
                pacingColor = '#475569';
                pacingBg = '#f8fafc';
            }

            return {
                ...ls,
                axes: enrichedAxes,
                proposedStartWeek,
                proposedEndWeek,
                expectedLessonPct,
                firstActualDate,
                lastActualDate,
                firstActualWeek,
                lastActualWeek,
                status,
                pacingStatus,
                pacingLabel,
                pacingColor,
                pacingBg
            };
        });

        // حساب نسبة التقدم السنوي المتوقعة حتى الأسبوع الحالي
        const pacing = getAnnualPacing(report.overallProgressPct, todayIso);
        const expectedAnnualPct = pacing.expectedPct;
        const actualAnnualPct = report.overallProgressPct;
        const diffPct = actualAnnualPct - expectedAnnualPct;

        const globalPacingLabel = pacing.label;
        const globalPacingColor = pacing.color;
        const globalPacingBg = pacing.bg;

        return {
            ...report,
            currentSchoolWeek,
            expectedAnnualPct,
            actualAnnualPct,
            diffPct,
            globalPacingLabel,
            globalPacingColor,
            globalPacingBg,
            timelineLessons
        };
    }

    // =========================================================================
    // 4-C. محرك المزامنة التلقائية للمحاور والفقرات مع التوزيع السنوي الوزاري المعتمد
    // =========================================================================
    function normalizeCurriculumKey(text) {
        return String(text || '')
            .trim()
            .toLowerCase()
            .replace(/^(المحور|محور|فقرة|الفقرة|درس|الدرس|axe|paragraphe|chapitre)?\s*[0-9ivx]+[\s)\-.:—]+/i, '')
            .replace(/[\s\-_،,.:;()[\]«»]+/g, ' ')
            .trim();
    }

    function getOfficialAnnualDistributionSyncState(className, options = {}) {
        const cls = className || document.getElementById('lessonLogClassSelect')?.value || '';
        const dataset = buildAnnualTimelineDataset(cls, {
            includePendingChecks: options.includePendingChecks !== false
        });

        const axesStatusMap = {};
        const paragraphsStatusMap = {};
        const allAxesList = [];
        const allParagraphsList = [];

        (dataset.timelineLessons || []).forEach(ls => {
            (ls.axes || []).forEach(ax => {
                const axisEntry = {
                    lessonId: ls.lessonId,
                    lessonOrder: ls.order,
                    lessonTitle: ls.title,
                    semester: ls.semester,
                    axisId: ax.axisId,
                    axisOrder: ax.axisOrder,
                    title: ax.title,
                    status: ax.status, // 'completed' | 'in_progress' | 'pending'
                    statusLabel: ax.statusLabel,
                    isCompleted: ax.isFullyDone,
                    isInProgress: ax.isInProgress,
                    pct: ax.pct,
                    doneItems: ax.doneItems,
                    totalItems: ax.totalItems,
                    doneParagraphs: ax.doneParagraphs,
                    fullyDoneParagraphs: ax.fullyDoneParagraphs,
                    totalParagraphs: ax.totalParagraphs,
                    proposedStartWeek: ax.axisProposedStartWeek,
                    proposedEndWeek: ax.axisProposedEndWeek,
                    actualWeek: ax.actualWeek || null,
                    lastDate: ax.lastDate || ''
                };

                axesStatusMap[`${ls.lessonId}::${ax.axisId}`] = axisEntry;
                const normAx = normalizeCurriculumKey(ax.title);
                if (normAx) {
                    axesStatusMap[normAx] = axisEntry;
                }
                allAxesList.push(axisEntry);

                (ax.paragraphs || []).forEach(p => {
                    const paraEntry = {
                        lessonId: ls.lessonId,
                        lessonTitle: ls.title,
                        axisId: ax.axisId,
                        axisTitle: ax.title,
                        paraId: p.paraId,
                        title: p.title,
                        status: p.status,
                        statusLabel: p.statusLabel,
                        isCompleted: p.isFullyDone,
                        pct: p.pct,
                        doneCount: p.doneCount,
                        totalCount: p.totalCount,
                        lastDate: p.lastDate || '',
                        weekNum: p.weekNum || null,
                        guidanceNote: p.guidanceNote || ''
                    };
                    paragraphsStatusMap[`${ls.lessonId}::${ax.axisId}::${p.paraId}`] = paraEntry;
                    const normP = normalizeCurriculumKey(p.title);
                    if (normP) {
                        paragraphsStatusMap[normP] = paraEntry;
                    }
                    allParagraphsList.push(paraEntry);
                });
            });
        });

        return {
            ...dataset,
            officialReference: 'التوزيع السنوي الرسمي لمادة الرياضيات — التوجيهات التربوية 2007 والمذكرة الوزارية 142-08',
            autoSyncEnabled: state.autoSyncAnnualDistribution !== false,
            lastSyncedAt: new Date().toISOString(),
            axesStatusMap,
            paragraphsStatusMap,
            allAxesList,
            allParagraphsList
        };
    }

    function getLessonAnnualDistributionProgress(className, lessonTitleOrId) {
        const cls = className || document.getElementById('lessonLogClassSelect')?.value || '';
        const syncState = getOfficialAnnualDistributionSyncState(cls);
        const queryNorm = normalizeCurriculumKey(lessonTitleOrId);

        const matchedLesson = (syncState.timelineLessons || []).find(ls => {
            if (ls.lessonId === lessonTitleOrId) return true;
            const tNorm = normalizeCurriculumKey(ls.title);
            return Boolean(queryNorm && tNorm && (tNorm === queryNorm || tNorm.includes(queryNorm) || queryNorm.includes(tNorm)));
        });

        if (!matchedLesson) return null;

        const axesList = matchedLesson.axes || [];
        const targetAxesCount = Math.max(1, axesList.length);
        const executedAxesCount = axesList.filter(a => a.doneItems > 0).length;
        const fullyCompletedAxesCount = axesList.filter(a => a.isFullyDone).length;
        const percent = matchedLesson.pct;
        const isCompleted = percent >= 100;

        let color = '#ea580c';
        let bg = '#fff7ed';
        let barGradient = 'linear-gradient(90deg, #f97316, #ea580c)';
        let statusLabel = `في بداية الإنجاز (أ${matchedLesson.proposedStartWeek}–أ${matchedLesson.proposedEndWeek})`;

        if (isCompleted) {
            color = '#059669';
            bg = '#ecfdf5';
            barGradient = 'linear-gradient(90deg, #10b981, #059669)';
            statusLabel = 'مكتمل الإنجاز وفق التوزيع السنوي الوزاري ✅';
        } else if (percent >= 60) {
            color = '#2563eb';
            bg = '#eff6ff';
            barGradient = 'linear-gradient(90deg, #3b82f6, #1d4ed8)';
            statusLabel = 'متقدم في التوزيع السنوي (قيد الاستكمال)';
        } else if (percent >= 30) {
            color = '#d97706';
            bg = '#fffbeb';
            barGradient = 'linear-gradient(90deg, #f59e0b, #d97706)';
            statusLabel = 'متوسط الإنجاز في التوزيع السنوي';
        } else if (percent === 0) {
            color = '#64748b';
            bg = '#f1f5f9';
            barGradient = 'linear-gradient(90deg, #cbd5e1, #94a3b8)';
            statusLabel = `مبرمج في التوزيع السنوي (أ${matchedLesson.proposedStartWeek}–أ${matchedLesson.proposedEndWeek})`;
        }

        return {
            lessonId: matchedLesson.lessonId,
            lessonOrder: matchedLesson.order,
            lessonTitle: matchedLesson.title,
            normKey: queryNorm || normalizeCurriculumKey(matchedLesson.title),
            targetAxesCount,
            executedAxesCount,
            fullyCompletedAxesCount,
            percent,
            isCompleted,
            color,
            bg,
            barGradient,
            statusLabel,
            proposedStartWeek: matchedLesson.proposedStartWeek,
            proposedEndWeek: matchedLesson.proposedEndWeek,
            plannedAxesList: axesList.map(a => a.title),
            taughtAxesList: axesList.filter(a => a.doneItems > 0).map(a => a.title),
            axesDetails: axesList
        };
    }

    // تصيير بطاقة التقدم والمزامنة التلقائية مع التوزيع السنوي الوزاري (#lessonLogCurriculumProgressCard)
    function renderOfficialAnnualDistributionProgressCard(className, isExpanded, options) {
        const card = document.getElementById('lessonLogCurriculumProgressCard');
        if (!card) return null;

        const opts = options || {};
        const listOnly = Boolean(opts.listOnly);
        const cls = className || document.getElementById('lessonLogClassSelect')?.value || '';
        const syncState = getOfficialAnnualDistributionSyncState(cls);
        const isFr = syncState.lang === 'fr';
        if (isExpanded !== undefined) {
            state.progressCardExpanded = Boolean(isExpanded);
            window._curriculumProgressExpanded = state.progressCardExpanded;
        }
        const expandedFlag = Boolean(state.progressCardExpanded);

        const badge = document.getElementById('curriculumProgressClassBadge');
        if (badge) {
            badge.textContent = cls ? `${cls} · ${syncState.trackName}` : syncState.trackName;
        }

        const overallContainer = document.getElementById('curriculumOverallProgressContainer');
        const listContainer = document.getElementById('curriculumLessonsProgressList');
        const toggleBtn = document.getElementById('btnToggleCurriculumProgressCard');
        const toggleText = document.getElementById('curriculumProgressToggleText');
        const toggleIcon = document.getElementById('curriculumProgressToggleIcon');
        const toggleCountBadge = document.getElementById('curriculumProgressToggleCountBadge');

        const allLessons = syncState.timelineLessons || [];
        const nextActiveLesson = allLessons.find(l => l.pct > 0 && l.pct < 100) || allLessons.find(l => l.pct === 0) || allLessons[allLessons.length - 1];
        const nextExamTarget = (nextActiveLesson && nextActiveLesson.examTarget)
            || ((nextActiveLesson && nextActiveLesson.semester === 's2') ? 'الفرض المحروس 1 (د2)' : 'الفرض المحروس 1 (د1)');

        if (toggleText) {
            toggleText.textContent = expandedFlag
                ? 'طي قائمة الدروس'
                : 'عرض كافة الدروس';
        }
        if (toggleCountBadge) {
            toggleCountBadge.textContent = `${window.arCount ? window.arCount(syncState.totalPlannedLessons, 'lesson') : syncState.totalPlannedLessons + ' درس'}`;
            toggleCountBadge.style.background = expandedFlag ? '#e2e8f0' : 'rgba(255, 255, 255, 0.22)';
            toggleCountBadge.style.color = expandedFlag ? '#0f172a' : '#ffffff';
        }
        if (toggleBtn) {
            toggleBtn.classList.toggle('is-expanded', expandedFlag);
            toggleBtn.style.background = expandedFlag
                ? '#f8fafc'
                : 'linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%)';
            toggleBtn.style.color = expandedFlag ? '#0f172a' : '#ffffff';
            toggleBtn.style.borderColor = expandedFlag ? '#94a3b8' : '#1d4ed8';
        }
        if (toggleIcon) {
            toggleIcon.setAttribute('data-lucide', expandedFlag ? 'chevron-up' : 'layers');
        }

        if (overallContainer && !listOnly) {
            const semFilter = state.progressCardSemester || 'all';
            const statusFilter = state.progressCardStatus || 'all';
            const searchQ = state.progressCardSearch || '';

            overallContainer.innerHTML = `
                <div class="sc-annual-dist-overall" style="background: #ffffff; border: 1.5px solid #dbeafe; border-radius: 12px; padding: 12px 14px; box-shadow: 0 2px 6px rgba(37, 99, 235, 0.04);">
                    <!-- Top Status Banner & Dual Comparison Bar -->
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; flex-wrap: wrap; gap: 8px;">
                        <div style="display: flex; align-items: center; gap: 7px; flex-wrap: wrap;">
                            <span style="background: #dcfce7; color: #166534; border: 1px solid #86efac; font-size: 0.72rem; font-weight: 900; padding: 2px 9px; border-radius: 6px; display: inline-flex; align-items: center; gap: 4px;">
                                <span>🔄</span>
                                <span>مزامنة تلقائية فورية مع التوزيع السنوي الوزاري ✓</span>
                            </span>
                            <span style="font-size: 0.74rem; font-weight: 800; color: ${syncState.globalPacingColor}; background: ${syncState.globalPacingBg}; border: 1px solid ${syncState.globalPacingColor}33; padding: 2px 9px; border-radius: 6px;">
                                ${esc(syncState.globalPacingLabel)}
                            </span>
                        </div>
                        <div style="display: flex; align-items: center; gap: 10px; font-size: 0.75rem; font-weight: 800; color: #334155; font-variant-numeric: tabular-nums;">
                            <span>الأسبوع الدراسي: <b style="color:#1d4ed8;">أ${syncState.currentSchoolWeek} / 34</b> (المتوقع وزارياً: <b>${syncState.expectedAnnualPct}%</b>)</span>
                            <span>الإنجاز الفعلي: <span id="annualDistSyncOverallPctBadge" style="background: #1e3a8a; color: #ffffff; padding: 2px 9px; border-radius: 6px; font-weight: 900;">${syncState.overallProgressPct}%</span></span>
                        </div>
                    </div>

                    <!-- Dual Progress Bar (Actual vs Official Expected Week Marker) -->
                    <div style="position: relative; width: 100%; height: 10px; background: #e2e8f0; border-radius: 9999px; overflow: hidden; margin-bottom: 12px;" title="الإنجاز الفعلي: ${syncState.overallProgressPct}% مقابل المتوقع وزارياً: ${syncState.expectedAnnualPct}%">
                        <div style="position: absolute; top: 0; right: 0; width: ${syncState.expectedAnnualPct}%; height: 100%; background: rgba(148, 163, 184, 0.35); border-left: 2px dashed #475569;"></div>
                        <div style="position: relative; width: ${syncState.overallProgressPct}%; height: 100%; background: linear-gradient(90deg, #059669, #2563eb); border-radius: 9999px; transition: width 0.35s ease;"></div>
                    </div>

                    <!-- 4 Executive KPI Cards -->
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 9px; margin-bottom: 10px; font-variant-numeric: tabular-nums;">
                        <!-- KPI 1: Lessons -->
                        <div class="sc-prog-kpi-card" style="background: #f8fafc; border: 1px solid #e2e8f0; border-right: 3.5px solid #2563eb; border-radius: 9px; padding: 8px 11px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.72rem; color: #475569; font-weight: 800;">
                                <span>حصيلة الدروس المقررة</span>
                                <span style="background: #eff6ff; color: #1d4ed8; padding: 1px 6px; border-radius: 4px; font-weight: 900;">${window.arCount ? window.arCount(syncState.totalPlannedLessons, 'lesson') : syncState.totalPlannedLessons + ' درس'}</span>
                            </div>
                            <div style="font-size: 0.92rem; font-weight: 900; color: #0f172a; margin-top: 3px;">
                                <span style="color: #059669;">${syncState.completedLessonsCount} مكتمل</span> · <span style="color: #2563eb;">${syncState.inProgressLessonsCount} جارٍ</span>
                            </div>
                            <div style="font-size: 0.7rem; color: #64748b; font-weight: 700; margin-top: 2px;">
                                المتبقي: ${Math.max(0, syncState.totalPlannedLessons - syncState.completedLessonsCount - syncState.inProgressLessonsCount)} دروس · الغلاف: ${syncState.totalLoggedHours}/${syncState.totalPlannedHours} س
                            </div>
                        </div>

                        <!-- KPI 2: Axes -->
                        <div class="sc-prog-kpi-card" style="background: #f0fdf4; border: 1px solid #bbf7d0; border-right: 3.5px solid #059669; border-radius: 9px; padding: 8px 11px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.72rem; color: #166534; font-weight: 800;">
                                <span>إنجاز المحاور الرسمية</span>
                                <span style="background: #dcfce7; color: #15803d; padding: 1px 6px; border-radius: 4px; font-weight: 900;">${syncState.axesCompletionPct}%</span>
                            </div>
                            <div style="font-size: 0.92rem; font-weight: 900; color: #064e3b; margin-top: 3px;">
                                <b id="annualDistSyncAxesCounter">${syncState.completedAxesCount} / ${syncState.totalPlannedAxes}</b> محور
                            </div>
                            <div style="font-size: 0.7rem; color: #15803d; font-weight: 700; margin-top: 2px;">
                                مكتمل كلياً: <b>${syncState.fullyCompletedAxesCount}</b> · قيد الإنجاز: <b>${syncState.inProgressAxesCount}</b>
                            </div>
                        </div>

                        <!-- KPI 3: Paragraphs -->
                        <div class="sc-prog-kpi-card" style="background: #eff6ff; border: 1px solid #bfdbfe; border-right: 3.5px solid #1d4ed8; border-radius: 9px; padding: 8px 11px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.72rem; color: #1e40af; font-weight: 800;">
                                <span>الفقرات البيداغوجية</span>
                                <span style="background: #dbeafe; color: #1e3a8a; padding: 1px 6px; border-radius: 4px; font-weight: 900;">${syncState.paragraphsCompletionPct}%</span>
                            </div>
                            <div style="font-size: 0.92rem; font-weight: 900; color: #1e3a8a; margin-top: 3px;">
                                <b id="annualDistSyncParasCounter">${syncState.completedParagraphsCount} / ${syncState.totalPlannedParagraphs}</b> فقرة
                            </div>
                            <div style="font-size: 0.7rem; color: #1d4ed8; font-weight: 700; margin-top: 2px;">
                                العناصر المنجزة: <b>${syncState.doneItemsAll} / ${syncState.totalItemsAll}</b> عنصر
                            </div>
                        </div>

                        <!-- KPI 4: Next Exam Milestone (Note 142-08) -->
                        <div class="sc-prog-kpi-card" style="background: #fffbeb; border: 1px solid #fde68a; border-right: 3.5px solid #d97706; border-radius: 9px; padding: 8px 11px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.72rem; color: #92400e; font-weight: 800;">
                                <span>محطة المراقبة المستمرة</span>
                                <span style="background: #fef3c7; color: #b45309; padding: 1px 6px; border-radius: 4px; font-weight: 900;">مذكرة 142-08</span>
                            </div>
                            <div style="font-size: 0.85rem; font-weight: 900; color: #78350f; margin-top: 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${esc(nextExamTarget)}">
                                🎯 ${esc(nextExamTarget)}
                            </div>
                            <div style="font-size: 0.7rem; color: #b45309; font-weight: 700; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                                الدرس الحالي: ${esc(nextActiveLesson ? nextActiveLesson.title : '-')}
                            </div>
                        </div>
                    </div>

                    <!-- Interactive Filter & Quick Search Toolbar -->
                    <div class="sc-prog-toolbar" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; padding-top: 8px; border-top: 1px dashed #cbd5e1;">
                        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                            <!-- Semester Pills -->
                            <div class="sc-prog-seg-group" style="display: inline-flex; background: #f1f5f9; padding: 2px; border-radius: 7px; border: 1px solid #cbd5e1; gap: 2px;">
                                ${[
                                    { id: 'all', label: 'السنة كاملة' },
                                    { id: 's1', label: 'الأسدس 1 (د1)' },
                                    { id: 's2', label: 'الأسدس 2 (د2)' }
                                ].map(s => `
                                    <button type="button" class="${semFilter === s.id ? 'is-active' : ''}" onclick="window.StructuredCahier.setProgressCardSemester('${s.id}')" style="padding: 3px 9px; border-radius: 5px; border: none; font-family: 'Cairo', sans-serif; font-size: 0.72rem; font-weight: 800; cursor: pointer; background: ${semFilter === s.id ? '#1e3a8a' : 'transparent'}; color: ${semFilter === s.id ? '#ffffff' : '#475569'};">
                                        ${s.label}
                                    </button>
                                `).join('')}
                            </div>

                            <!-- Status Filter Pills -->
                            <div class="sc-prog-seg-group" style="display: inline-flex; background: #f1f5f9; padding: 2px; border-radius: 7px; border: 1px solid #cbd5e1; gap: 2px;">
                                ${[
                                    { id: 'all', label: 'الكل' },
                                    { id: 'completed', label: 'مكتمل ✓' },
                                    { id: 'in_progress', label: 'قيد الإنجاز ⏳' },
                                    { id: 'planned', label: 'مبرمج ○' }
                                ].map(f => `
                                    <button type="button" class="${statusFilter === f.id ? 'is-active' : ''}" onclick="window.StructuredCahier.setProgressCardStatus('${window.escapeJsAttr(f.id)}')" style="padding: 3px 8px; border-radius: 5px; border: none; font-family: 'Cairo', sans-serif; font-size: 0.72rem; font-weight: 800; cursor: pointer; background: ${statusFilter === f.id ? '#0f172a' : 'transparent'}; color: ${statusFilter === f.id ? '#ffffff' : '#475569'};">
                                        ${f.label}
                                    </button>
                                `).join('')}
                            </div>
                        </div>

                        <!-- Search Input & All Paragraphs Expand Control -->
                        <div class="sc-prog-search-wrap" style="display: flex; align-items: center; gap: 6px; flex: 1; justify-content: flex-end; min-width: 240px;">
                            <input type="text" id="scProgressCardSearchInput" class="sc-prog-search-input" value="${esc(searchQ)}" oninput="window.StructuredCahier.setProgressCardSearch(this.value)" placeholder="🔍 بحث سريع في دروس ومحاور التوزيع السنوي..." style="flex: 1; max-width: 270px; padding: 5px 10px; border-radius: 7px; border: 1px solid #cbd5e1; background: #f8fafc; font-family: 'Cairo', sans-serif; font-size: 0.75rem; font-weight: 700; color: #0f172a;" />
                            <button type="button" class="sc-prog-all-paras-btn" onclick="window.StructuredCahier.toggleProgressCardAllParagraphs()" style="padding: 5px 10px; border-radius: 7px; border: 1px solid #cbd5e1; background: #ffffff; color: #1e3a8a; font-family: 'Cairo', sans-serif; font-size: 0.72rem; font-weight: 800; cursor: pointer; white-space: nowrap;">
                                ${state.progressCardExpandedLessons && state.progressCardExpandedLessons.size >= allLessons.length && allLessons.length > 0 ? 'طي كافة الفقرات ▴' : `تفصيل كافة الفقرات (${syncState.totalPlannedParagraphs}) ▾`}
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }

        if (listContainer) {
            const semFilter = state.progressCardSemester || 'all';
            const statusFilter = state.progressCardStatus || 'all';
            const searchQ = (state.progressCardSearch || '').trim().toLowerCase();

            let filteredLessons = allLessons.filter(ls => {
                if (semFilter !== 'all' && ls.semester !== semFilter) return false;
                if (statusFilter === 'completed' && ls.pct < 100) return false;
                if (statusFilter === 'in_progress' && (ls.pct <= 0 || ls.pct >= 100)) return false;
                if (statusFilter === 'planned' && ls.pct > 0) return false;
                if (searchQ) {
                    const hay = `${ls.title} ${(ls.axes || []).map(a => `${a.title} ${(a.paragraphs || []).map(p => p.title).join(' ')}`).join(' ')}`.toLowerCase();
                    if (!hay.includes(searchQ)) return false;
                }
                return true;
            });

            const hasActiveFilter = semFilter !== 'all' || statusFilter !== 'all' || Boolean(searchQ);
            let displayLessons = filteredLessons;
            if (!expandedFlag && !hasActiveFilter && filteredLessons.length > 4) {
                const activeOrDone = filteredLessons.filter(l => l.pct > 0 || l.lessonId === state.selectedLessonId);
                const upcoming = filteredLessons.filter(l => l.pct === 0 && l.lessonId !== state.selectedLessonId);
                displayLessons = [...activeOrDone, ...upcoming.slice(0, Math.max(1, 4 - activeOrDone.length))].slice(0, 5);
            }

            if (displayLessons.length === 0) {
                listContainer.innerHTML = `
                    <div style="padding: 16px; text-align: center; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 10px; color: #64748b; font-size: 0.8rem; font-weight: 800;">
                        لا توجد دروس مطابقة لفلتر البحث المحدد في التوزيع السنوي.
                    </div>
                `;
            } else {
                const renderLessonCardItem = (ls) => {
                    const isDone = ls.pct >= 100;
                    const isStarted = ls.pct > 0 && ls.pct < 100;
                    const borderColor = isDone ? '#86efac' : (isStarted ? '#93c5fd' : '#e2e8f0');
                    const headerColor = isDone ? '#047857' : (isStarted ? '#1d4ed8' : '#334155');
                    const statusBadgeBg = isDone ? '#ecfdf5' : (isStarted ? '#eff6ff' : '#f8fafc');
                    const doneAxesInLesson = (ls.axes || []).filter(a => a.doneItems > 0).length;
                    const fullyDoneAxesInLesson = (ls.axes || []).filter(a => a.isFullyDone).length;
                    const totalParasInLesson = (ls.axes || []).reduce((acc, a) => acc + ((a.paragraphs || []).length), 0);
                    const doneParasInLesson = (ls.axes || []).reduce((acc, a) => acc + (a.doneParagraphs || 0), 0);
                    const isDrawerOpen = state.progressCardExpandedLessons && state.progressCardExpandedLessons.has(ls.lessonId);

                    const axesPillsHtml = (ls.axes || []).map(ax => {
                        const axBg = ax.isFullyDone ? '#ecfdf5' : (ax.isInProgress ? '#eff6ff' : '#f8fafc');
                        const axBorder = ax.isFullyDone ? '#059669' : (ax.isInProgress ? '#2563eb' : '#cbd5e1');
                        const axColor = ax.isFullyDone ? '#065f46' : (ax.isInProgress ? '#1e40af' : '#475569');
                        const axStateIcon = ax.isFullyDone
                            ? '✓ مكتمل'
                            : (ax.isInProgress ? `⏳ جارٍ (${ax.pct}%)` : `○ أ${ax.axisProposedStartWeek}`);
                        return `
                            <label class="sc-prog-axis-pill"
                                   data-annual-axis-key="${esc(ls.lessonId)}::${esc(ax.axisId)}"
                                   data-annual-axis-status="${esc(ax.status)}"
                                   style="display:inline-flex; align-items:center; gap:6px; padding:5px 10px; border-radius:8px; border:1.5px solid ${axBorder}; background:${axBg}; color:${axColor}; font-size:0.75rem; font-weight:800; cursor:pointer; user-select:none; transition:all 0.15s ease;"
                                   title="${esc(ax.statusLabel)} — الفقرات المنجزة: ${ax.doneParagraphs}/${ax.totalParagraphs}">
                                <input type="checkbox" ${ax.isFullyDone ? 'checked' : ''} onchange="window.StructuredCahier.toggleMatrixAxisForClass('${escJsAttr(cls)}', '${escJsAttr(ls.lessonId)}', '${escJsAttr(ax.axisId)}', this.checked)" style="width:14px; height:14px; accent-color:#059669; margin:0; cursor:pointer;" />
                                <span dir="${isFr ? 'ltr' : 'rtl'}">${ax.axisOrder}. ${esc(ax.title)}</span>
                                <span style="font-size:0.68rem; font-weight:900; padding:1px 6px; border-radius:4px; background:rgba(255,255,255,0.9); border:1px solid ${axBorder}; font-variant-numeric:tabular-nums;">
                                    ${axStateIcon} · ${ax.doneParagraphs}/${ax.totalParagraphs} ف
                                </span>
                            </label>
                        `;
                    }).join('');

                    const drawerParagraphsHtml = isDrawerOpen ? `
                        <div style="margin-top: 9px; padding-top: 9px; border-top: 1px dashed #cbd5e1; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 7px;">
                            ${(ls.axes || []).map(ax => `
                                <div class="sc-prog-drawer-axis" style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 7px 9px;">
                                    <div style="font-size: 0.74rem; font-weight: 900; color: #1e293b; margin-bottom: 5px; display: flex; justify-content: space-between; align-items: center;">
                                        <span dir="${isFr ? 'ltr' : 'rtl'}">محور ${ax.axisOrder}: ${esc(ax.title)}</span>
                                        <span style="font-size: 0.68rem; color: #047857; font-variant-numeric: tabular-nums;">${ax.pct}%</span>
                                    </div>
                                    <div style="display: flex; flex-direction: column; gap: 4px;">
                                        ${(ax.paragraphs || []).map(p => {
                                            const pBg = p.isFullyDone ? '#ecfdf5' : (p.doneCount > 0 ? '#eff6ff' : '#ffffff');
                                            const pBorder = p.isFullyDone ? '#6ee7b7' : (p.doneCount > 0 ? '#93c5fd' : '#e2e8f0');
                                            const pColor = p.isFullyDone ? '#065f46' : (p.doneCount > 0 ? '#1e40af' : '#475569');
                                            return `
                                                <label class="sc-prog-para-pill" style="display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 4px 7px; border-radius: 6px; border: 1px solid ${pBorder}; background: ${pBg}; color: ${pColor}; font-size: 0.72rem; font-weight: 700; cursor: pointer;">
                                                    <span style="display: inline-flex; align-items: center; gap: 5px;">
                                                        <input type="checkbox" ${p.isFullyDone ? 'checked' : ''} onchange="window.StructuredCahier.toggleMatrixParagraphForClass('${escJsAttr(cls)}', '${escJsAttr(ls.lessonId)}', '${escJsAttr(ax.axisId)}', '${escJsAttr(p.paraId)}', this.checked)" style="width: 13px; height: 13px; accent-color: #059669; margin: 0; cursor: pointer;" />
                                                        <span dir="${isFr ? 'ltr' : 'rtl'}">${esc(p.title)}</span>
                                                    </span>
                                                    <span style="font-size: 0.67rem; font-weight: 800; white-space: nowrap; font-variant-numeric: tabular-nums;">
                                                        ${p.lastDate ? formatShortDate(p.lastDate) : `${p.doneCount}/${p.totalCount}`}
                                                    </span>
                                                </label>
                                            `;
                                        }).join('')}
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    ` : '';

                    return `
                        <div class="sc-annual-lesson-card" data-annual-lesson-id="${esc(ls.lessonId)}" style="background: #ffffff; border: 1.5px solid ${borderColor}; border-right: 4px solid ${isDone ? '#059669' : (isStarted ? '#2563eb' : '#94a3b8')}; border-radius: 10px; padding: 10px 13px; box-shadow: 0 1px 4px rgba(15, 23, 42, 0.02);">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 7px; flex-wrap: wrap; gap: 6px;">
                                <div style="display: flex; align-items: center; gap: 7px; flex-wrap: wrap;">
                                    <span style="font-size: 0.69rem; font-weight: 900; color: #1e3a8a; background: #dbeafe; padding: 1px 7px; border-radius: 5px;">
                                        ${ls.semester === 's2' ? 'د2' : 'د1'}
                                    </span>
                                    <span style="font-size: 0.7rem; font-weight: 800; color: #475569; background: #f1f5f9; border: 1px solid #e2e8f0; padding: 1px 7px; border-radius: 5px; font-variant-numeric: tabular-nums;">
                                        أ${ls.proposedStartWeek}–أ${ls.proposedEndWeek} · ${ls.loggedHours}/${ls.plannedHours}س
                                    </span>
                                    <span dir="${isFr ? 'ltr' : 'rtl'}" style="color: ${headerColor}; font-weight: 900; font-size: 0.88rem;">
                                        ${ls.order}. ${esc(ls.title)}
                                    </span>
                                    <span style="background: ${statusBadgeBg}; color: ${headerColor}; font-size: 0.71rem; font-weight: 800; padding: 1px 8px; border-radius: 5px; border: 1px solid ${borderColor};">
                                        ${esc(ls.pacingLabel)}
                                    </span>
                                    ${ls.examTarget ? `
                                        <span style="background: #fffbeb; color: #b45309; border: 1px solid #fde68a; font-size: 0.69rem; font-weight: 800; padding: 1px 7px; border-radius: 5px;">
                                            🎯 ${esc(ls.examTarget)}
                                        </span>
                                    ` : ''}
                                </div>
                                <div style="display: flex; align-items: center; gap: 7px; font-size: 0.74rem; font-variant-numeric: tabular-nums; flex-wrap: wrap;">
                                    <span style="color: #475569; font-weight: 800;">المحاور: <b>${doneAxesInLesson}/${(ls.axes || []).length}</b> (${fullyDoneAxesInLesson} مكتمل)</span>
                                    <span style="color: #64748b; font-weight: 700;">الفقرات: <b>${doneParasInLesson}/${totalParasInLesson}</b></span>
                                    <span style="font-weight: 900; color: ${headerColor}; background: ${statusBadgeBg}; border: 1px solid ${borderColor}; padding: 1px 7px; border-radius: 5px; font-size: 0.8rem;">${ls.pct}%</span>
                                    <button type="button" class="sc-prog-drawer-btn" onclick="window.StructuredCahier.toggleProgressCardLessonDrawer('${escJsAttr(ls.lessonId)}')" style="background: #f8fafc; border: 1px solid #cbd5e1; color: #334155; padding: 3px 8px; border-radius: 6px; font-family:'Cairo',sans-serif; font-size: 0.71rem; font-weight: 800; cursor: pointer;">
                                        ${isDrawerOpen ? 'إخفاء الفقرات ▴' : `الفقرات (${totalParasInLesson}) ▾`}
                                    </button>
                                    <button type="button" class="sc-prog-jump-btn" onclick="window.StructuredCahier.jumpToTimelineLesson('${escJsAttr(ls.lessonId)}', '${escJsAttr(ls.semester)}')" style="background: #eff6ff; border: 1px solid #93c5fd; color: #1d4ed8; padding: 3px 9px; border-radius: 6px; font-family:'Cairo',sans-serif; font-size: 0.71rem; font-weight: 800; cursor: pointer;">
                                        تدوين في الدفتر ←
                                    </button>
                                </div>
                            </div>
                            <div style="width: 100%; height: 6px; background: #f1f5f9; border-radius: 9999px; overflow: hidden; margin-bottom: 8px;">
                                <div style="width: ${ls.pct}%; height: 100%; background: ${isDone ? 'linear-gradient(90deg, #10b981, #059669)' : 'linear-gradient(90deg, #3b82f6, #1d4ed8)'}; border-radius: 9999px; transition: width 0.35s ease;"></div>
                            </div>
                            <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                                ${axesPillsHtml}
                            </div>
                            ${drawerParagraphsHtml}
                        </div>
                    `;
                };

                if (expandedFlag && semFilter === 'all' && !searchQ && statusFilter === 'all') {
                    const s1List = displayLessons.filter(l => l.semester !== 's2');
                    const s2List = displayLessons.filter(l => l.semester === 's2');
                    const calcWeightedSemPct = (arr) => {
                        const tot = arr.reduce((acc, l) => acc + (Number(l.totalItems) || 0), 0);
                        const dn = arr.reduce((acc, l) => acc + (Number(l.doneItems) || 0), 0);
                        if (tot > 0) return Math.round((dn / tot) * 100);
                        return arr.length > 0 ? Math.round(arr.reduce((acc, l) => acc + (Number(l.pct) || 0), 0) / arr.length) : 0;
                    };
                    const s1Pct = calcWeightedSemPct(s1List);
                    const s2Pct = calcWeightedSemPct(s2List);
                    let groupedHtml = '';
                    if (s1List.length > 0) {
                        groupedHtml += `
                            <div style="display: flex; justify-content: space-between; align-items: center; background: linear-gradient(90deg, #1e3a8a, #1d4ed8); color: #ffffff; padding: 6px 12px; border-radius: 8px; font-size: 0.78rem; font-weight: 900; margin-top: 2px;">
                                <span>📘 الأسدس الأول (الدورة الأولى — الأسابيع أ1 إلى أ17 · ${window.arCount ? window.arCount(s1List.length, 'lesson') : s1List.length + ' دروس'})</span>
                                <span style="background: rgba(255,255,255,0.2); padding: 1px 8px; border-radius: 999px; font-variant-numeric: tabular-nums;">نسبة إنجاز الأسدس 1: ${s1Pct}%</span>
                            </div>
                            ${s1List.map(renderLessonCardItem).join('')}
                        `;
                    }
                    if (s2List.length > 0) {
                        groupedHtml += `
                            <div style="display: flex; justify-content: space-between; align-items: center; background: linear-gradient(90deg, #0f172a, #334155); color: #ffffff; padding: 6px 12px; border-radius: 8px; font-size: 0.78rem; font-weight: 900; margin-top: 6px;">
                                <span>📗 الأسدس الثاني (الدورة الثانية — الأسابيع أ18 إلى أ34 · ${window.arCount ? window.arCount(s2List.length, 'lesson') : s2List.length + ' دروس'})</span>
                                <span style="background: rgba(255,255,255,0.2); padding: 1px 8px; border-radius: 999px; font-variant-numeric: tabular-nums;">نسبة إنجاز الأسدس 2: ${s2Pct}%</span>
                            </div>
                            ${s2List.map(renderLessonCardItem).join('')}
                        `;
                    }
                    listContainer.innerHTML = groupedHtml;
                } else {
                    listContainer.innerHTML = displayLessons.map(renderLessonCardItem).join('');
                }
            }

            if (!expandedFlag && !hasActiveFilter && filteredLessons.length > displayLessons.length) {
                listContainer.innerHTML += `
                    <div style="text-align: center; margin-top: 4px;">
                        <button type="button" onclick="if(typeof toggleCurriculumProgressCard==='function') toggleCurriculumProgressCard();" style="background: #eff6ff; border: 1px dashed #93c5fd; color: #1d4ed8; padding: 6px 16px; border-radius: 8px; font-family:'Cairo',sans-serif; font-size: 0.77rem; font-weight: 800; cursor: pointer;">
                            + عرض كافة دروس التوزيع السنوي المبرمجة (${filteredLessons.length - displayLessons.length} دروس إضافية)...
                        </button>
                    </div>
                `;
            }
        }

        if (typeof window.renderLucide === 'function') {
            try { window.renderLucide(card); } catch (e) {}
        }

        return syncState;
    }

    // تنفيذ المزامنة التلقائية الفورية للمحاور والفقرات مع التوزيع السنوي الوزاري وتحديث الواجهات المرتبطة
    function syncWithOfficialAnnualDistribution(className, triggerContext = {}) {
        const cls = className || document.getElementById('lessonLogClassSelect')?.value || '';
        const syncState = getOfficialAnnualDistributionSyncState(cls, {
            includePendingChecks: triggerContext.includePendingChecks !== false
        });

        if (window.db) {
            if (!window.db.annualDistributionSync || typeof window.db.annualDistributionSync !== 'object') {
                window.db.annualDistributionSync = {};
            }
            const key = cls || '__DEFAULT__';
            window.db.annualDistributionSync[key] = {
                className: cls,
                levelKey: syncState.levelKey,
                trackName: syncState.trackName,
                officialReference: syncState.officialReference,
                lastSyncedAt: syncState.lastSyncedAt,
                trigger: triggerContext.source || 'auto_sync',
                currentSchoolWeek: syncState.currentSchoolWeek,
                expectedAnnualPct: syncState.expectedAnnualPct,
                overallProgressPct: syncState.overallProgressPct,
                totalPlannedLessons: syncState.totalPlannedLessons,
                completedLessonsCount: syncState.completedLessonsCount,
                inProgressLessonsCount: syncState.inProgressLessonsCount,
                totalPlannedAxes: syncState.totalPlannedAxes,
                completedAxesCount: syncState.completedAxesCount,
                fullyCompletedAxesCount: syncState.fullyCompletedAxesCount,
                inProgressAxesCount: syncState.inProgressAxesCount,
                axesCompletionPct: syncState.axesCompletionPct,
                totalPlannedParagraphs: syncState.totalPlannedParagraphs,
                completedParagraphsCount: syncState.completedParagraphsCount,
                fullyCompletedParagraphsCount: syncState.fullyCompletedParagraphsCount,
                paragraphsCompletionPct: syncState.paragraphsCompletionPct,
                axesStatusMap: syncState.axesStatusMap,
                paragraphsStatusMap: syncState.paragraphsStatusMap
            };
            window.db.annualDistributionSync.__lastSync = {
                className: cls,
                lastSyncedAt: syncState.lastSyncedAt,
                trigger: triggerContext.source || 'auto_sync',
                completedAxesCount: syncState.completedAxesCount,
                fullyCompletedAxesCount: syncState.fullyCompletedAxesCount,
                completedParagraphsCount: syncState.completedParagraphsCount,
                overallProgressPct: syncState.overallProgressPct
            };
        }

        // تحديث بطاقة التوزيع السنوي الوزاري في أعلى تبويب دفتر النصوص فوراً
        if (typeof window.renderLessonLogCurriculumProgress === 'function') {
            try { window.renderLessonLogCurriculumProgress(cls); } catch (e) {
                renderOfficialAnnualDistributionProgressCard(cls, false);
            }
        } else {
            renderOfficialAnnualDistributionProgressCard(cls, false);
        }

        // تحديث شريط مواكبة التوزيع السنوي في لوحة القيادة الرئيسية إن كان محملاً
        if (typeof window.renderSchoolYearProgress === 'function') {
            try { window.renderSchoolYearProgress(); } catch (e) {}
        }

        // إطلاق حدث DOM رسمي لإشعار باقي الوحدات بتحديث حالة التوزيع السنوي
        if (typeof window.dispatchEvent === 'function' && typeof window.CustomEvent === 'function') {
            try {
                window.dispatchEvent(new window.CustomEvent('cahierAnnualDistributionSynced', {
                    detail: syncState
                }));
            } catch (e) {}
        }

        return syncState;
    }

    // =========================================================================
    // 5. تصيير الواجهة 1: شريط تبديل الوضع + مُختار القوائم المنسدلة والعلامة
    // =========================================================================
    function buildOfficialNewLessonDropdownHtml(anchor) {
        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const allTrackKeys = Object.keys(cur);
        const orderedTrackKeys = [
            state.levelKey,
            ...allTrackKeys.filter(k => k !== state.levelKey)
        ].filter(Boolean);

        const displayedTrackKeys = state.newLessonDropdownScope === 'track'
            ? [state.levelKey]
            : orderedTrackKeys;

        const searchQ = String(state.newLessonSearchQuery || '').trim().toLowerCase();
        const isFr = state.lang === 'fr';

        // 1. بناء خيارات القائمة المنسدلة الشاملة <select> لجميع الدروس المقررة وفق التوجيهات التربوية
        const optgroupsHtml = orderedTrackKeys.map(tKey => {
            const trkObj = cur[tKey] || {};
            const trkLabel = trkObj.shortName || trkObj.name || tKey;
            const trkLessons = getStructuredLessonsForTrack(tKey, state.lang, 'lessons');
            const s1List = trkLessons.filter(l => l.semester === 's1');
            const s2List = trkLessons.filter(l => l.semester === 's2');

            const buildOpts = (list, semKey) => list.map(ls => {
                const st = countLessonCompletedItems(cls, ls);
                const meta = getLessonOfficialMeta(tKey, ls, cls);
                const statusTag = st.total > 0 && st.done >= st.total
                    ? '✓ مكتمل'
                    : (st.done > 0 ? `قيد الإنجاز ${st.done}/${st.total}` : `${meta.plannedHours}س`);
                const val = `${tKey}::${semKey}::${ls.id}`;
                const isSelected = (tKey === state.levelKey && ls.id === state.selectedLessonId);
                return `<option value="${esc(val)}" ${isSelected ? 'selected' : ''}>${ls.order ? ls.order + '. ' : ''}${esc(ls.title)} (${statusTag})</option>`;
            }).join('');

            return `
                ${s1List.length > 0 ? `<optgroup label="${esc(trkLabel)} — الأسدس الأول (الدورة 1)">${buildOpts(s1List, 's1')}</optgroup>` : ''}
                ${s2List.length > 0 ? `<optgroup label="${esc(trkLabel)} — الأسدس الثاني (الدورة 2)">${buildOpts(s2List, 's2')}</optgroup>` : ''}
            `;
        }).join('');

        // 2. بناء القائمة التفاعلية المفصلة للدروس المقررة مع المحاور والغلاف الزمني
        let totalLessonsCount = 0;
        const interactiveGroupsHtml = displayedTrackKeys.map(tKey => {
            const trkObj = cur[tKey] || {};
            const trkLabel = trkObj.shortName || trkObj.name || tKey;
            const trkLessons = getStructuredLessonsForTrack(tKey, state.lang, 'lessons').filter(ls => {
                if (!searchQ) return true;
                const hay = `${ls.title || ''} ${ls.arabicTitle || ''} ${ls.frenchTitle || ''} ${(ls.axes || []).map(a => a.title).join(' ')}`.toLowerCase();
                return hay.includes(searchQ);
            });
            if (trkLessons.length === 0) return '';
            totalLessonsCount += trkLessons.length;

            const renderSemBlock = (semKey, semTitle) => {
                const semLessons = trkLessons.filter(l => l.semester === semKey);
                if (semLessons.length === 0) return '';
                return `
                    <div style="margin-bottom:8px;">
                        <div style="font-size:0.73rem; font-weight:800; color:#475569; background:#f1f5f9; padding:4px 10px; border-radius:6px; margin-bottom:6px;">
                            ${esc(trkLabel)} — ${esc(semTitle)} (${window.arCount ? window.arCount(semLessons.length, 'lesson') : semLessons.length + ' دروس'})
                        </div>
                        <div style="display:flex; flex-direction:column; gap:5px;">
                            ${semLessons.map(ls => {
                                const st = countLessonCompletedItems(cls, ls);
                                const meta = getLessonOfficialMeta(tKey, ls, cls);
                                const isCurrent = (tKey === state.levelKey && ls.id === state.selectedLessonId);
                                const isDone = st.total > 0 && st.done >= st.total;
                                const statusText = isDone
                                    ? '✓ مكتمل'
                                    : (st.done > 0 ? `منجز ${st.done}/${st.total}` : 'درس جديد');
                                const statusColor = isDone ? '#047857' : (st.done > 0 ? '#1d4ed8' : '#0f172a');
                                const secondaryTitle = isFr ? (ls.arabicTitle || '') : (ls.frenchTitle || '');

                                return `
                                    <button type="button" onclick="window.StructuredCahier.selectAndStartNewOfficialLesson('${escJsAttr(tKey)}', '${escJsAttr(ls.id)}', '${escJsAttr(semKey)}')" style="display:flex; align-items:center; justify-content:space-between; gap:10px; width:100%; text-align:right; padding:8px 11px; border-radius:8px; border:1px solid ${isCurrent ? '#059669' : '#e2e8f0'}; background:${isCurrent ? '#ecfdf5' : '#ffffff'}; cursor:pointer; font-family:'Cairo',sans-serif; transition:background 0.15s, border-color 0.15s;">
                                        <div style="min-width:0; flex:1;">
                                            <div style="font-size:0.82rem; font-weight:800; color:#0f172a; display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                                <span style="color:#991b1b;">${ls.order ? ls.order + '.' : '•'}</span>
                                                <span dir="${isFr ? 'ltr' : 'rtl'}">${esc(ls.title)}</span>
                                                ${secondaryTitle && secondaryTitle !== ls.title ? `<span style="font-size:0.72rem; color:#64748b; font-weight:700;" dir="ltr">(${esc(secondaryTitle)})</span>` : ''}
                                            </div>
                                            <div style="font-size:0.71rem; color:#64748b; font-weight:700; margin-top:2px; font-variant-numeric:tabular-nums;">
                                                <span>${(ls.axes || []).length} محاور</span>
                                                <span aria-hidden="true"> · </span>
                                                <span>الغلاف الزمني: ${meta.plannedHours} س</span>
                                                <span aria-hidden="true"> · </span>
                                                <span>${esc(meta.examTarget)}</span>
                                            </div>
                                        </div>
                                        <div style="flex-shrink:0; font-size:0.72rem; font-weight:800; color:${statusColor}; font-variant-numeric:tabular-nums; white-space:nowrap;">
                                            ${esc(statusText)} ←
                                        </div>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>
                `;
            };

            return `
                <div style="margin-bottom:10px;">
                    ${renderSemBlock('s1', 'الأسدس الأول (الدورة 1)')}
                    ${renderSemBlock('s2', 'الأسدس الثاني (الدورة 2)')}
                </div>
            `;
        }).join('');

        const floatingStyles = anchor === 'top'
            ? 'position:absolute; top:calc(100% + 8px); left:0; width:min(580px, 92vw); z-index:1200; box-shadow:0 14px 34px rgba(15,23,42,0.18);'
            : 'margin:10px 0 12px 0; width:100%; box-shadow:0 6px 18px rgba(15,23,42,0.08);';

        return `
            <div id="officialNewLessonDropdownMenu" class="official-new-lesson-dropdown" onclick="event.stopPropagation()" style="background:#ffffff; border:1.5px solid #059669; border-radius:12px; padding:14px; text-align:right; ${floatingStyles}">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding-bottom:10px; margin-bottom:10px; border-bottom:1px solid #e2e8f0;">
                    <div>
                        <div style="font-size:0.88rem; font-weight:900; color:#0f172a;">
                            إضافة درس جديد — الدروس المقررة وفق التوجيهات التربوية (الثانوي التأهيلي)
                        </div>
                        <div style="font-size:0.73rem; color:#64748b; font-weight:700;">
                            اختر الدرس من القائمة المنسدلة أو انقر عليه مباشرة لإدراجه مع محاوره وفقراته المقررة
                        </div>
                    </div>
                    <button type="button" onclick="window.StructuredCahier.closeNewLessonDropdown()" style="padding:4px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:800; cursor:pointer;">
                        إغلاق ✕
                    </button>
                </div>

                <!-- Direct Native Dropdown Select containing all official lessons -->
                <div style="margin-bottom:10px;">
                    <label for="scOfficialNewLessonSelect_${esc(anchor)}" style="display:block; font-size:0.75rem; font-weight:800; color:#047857; margin-bottom:4px;">
                        القائمة المنسدلة الشاملة لجميع دروس الرياضيات (سلك الثانوي التأهيلي):
                    </label>
                    <select id="scOfficialNewLessonSelect_${esc(anchor)}" onchange="window.StructuredCahier.onNewLessonMasterSelectChange(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1.5px solid #059669; background:#f0fdf4; font-family:'Cairo',sans-serif; font-size:0.82rem; font-weight:800; color:#0f172a; cursor:pointer;">
                        <option value="">— اختر درساً جديداً من التوجيهات التربوية لإدراجه في دفتر النصوص —</option>
                        ${optgroupsHtml}
                    </select>
                </div>

                <!-- Filter Scope & Quick Search Bar -->
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
                    <div style="display:inline-flex; background:#f1f5f9; padding:3px; border-radius:8px; gap:3px;">
                        <button type="button" onclick="window.StructuredCahier.setNewLessonDropdownScope('track')" style="padding:4px 10px; border-radius:6px; border:none; font-family:'Cairo',sans-serif; font-size:0.73rem; font-weight:800; cursor:pointer; background:${state.newLessonDropdownScope === 'track' ? '#0f172a' : 'transparent'}; color:${state.newLessonDropdownScope === 'track' ? '#ffffff' : '#475569'};">
                            مسلك القسم الحالي
                        </button>
                        <button type="button" onclick="window.StructuredCahier.setNewLessonDropdownScope('all_tracks')" style="padding:4px 10px; border-radius:6px; border:none; font-family:'Cairo',sans-serif; font-size:0.73rem; font-weight:800; cursor:pointer; background:${state.newLessonDropdownScope === 'all_tracks' ? '#0f172a' : 'transparent'}; color:${state.newLessonDropdownScope === 'all_tracks' ? '#ffffff' : '#475569'};">
                            جميع المسالك (12 مسلكاً رسمياً)
                        </button>
                    </div>
                    <input type="text" value="${esc(state.newLessonSearchQuery)}" oninput="window.StructuredCahier.setNewLessonSearchQuery(this.value)" placeholder="بحث سريع في عناوين الدروس والمحاور..." style="flex:1; min-width:170px; padding:6px 10px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Cairo',sans-serif; font-size:0.77rem; color:#0f172a;" />
                </div>

                <!-- Scrollable Grouped Lessons Catalog -->
                <div style="max-height:240px; overflow-y:auto; padding-left:4px; border-top:1px solid #f1f5f9; padding-top:8px;">
                    ${totalLessonsCount > 0 ? interactiveGroupsHtml : `<div style="padding:16px; text-align:center; font-size:0.8rem; color:#64748b; font-weight:700;">لا توجد دروس مطابقة لعبارة البحث.</div>`}
                </div>

                <!-- Drag-and-Drop Sequence Customizer inside 'إضافة درس جديد' -->
                ${(() => {
                    const activeLs = getActiveLesson();
                    if (!activeLs) return '';
                    return `
                        <div style="margin-top:10px; padding-top:10px; border-top:1.5px dashed #cbd5e1;">
                            <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
                                <div style="font-size:0.78rem; font-weight:900; color:#0f172a;">
                                    ⠿ تخصيص ترتيب محاور وفقرات «${esc(activeLs.title)}» بالسحب والإفلات (Drag & Drop)
                                </div>
                                <button type="button" onclick="window.StructuredCahier.resetLessonCustomOrder('${escJsAttr(activeLs.id)}')" style="padding:3px 9px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-family:'Cairo',sans-serif; font-size:0.71rem; font-weight:800; cursor:pointer;">
                                    استعادة الترتيب الافتراضي ↺
                                </button>
                            </div>
                            <div style="max-height:190px; overflow-y:auto; display:flex; flex-direction:column; gap:6px; padding-left:4px;">
                                ${(activeLs.axes || []).map((ax, aIdx) => `
                                    <div draggable="true"
                                         data-drag-type="axis"
                                         data-lesson-id="${esc(activeLs.id)}"
                                         data-axis-id="${esc(ax.id)}"
                                         ondragstart="window.StructuredCahier.onAxisDragStart(event, '${escJsAttr(activeLs.id)}', '${escJsAttr(ax.id)}')"
                                         ondragover="window.StructuredCahier.onAxisDragOver(event)"
                                         ondrop="window.StructuredCahier.onAxisDrop(event, '${escJsAttr(activeLs.id)}', '${escJsAttr(ax.id)}')"
                                         style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:7px 10px; cursor:grab;">
                                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:5px;">
                                            <div style="display:inline-flex; align-items:center; gap:6px; font-size:0.79rem; font-weight:900; color:#991b1b;">
                                                <span style="cursor:grab; color:#dc2626; font-size:0.9rem;" title="اسحب المحور لإعادة الترتيب">⠿</span>
                                                <span dir="${isFr ? 'ltr' : 'rtl'}">${aIdx + 1}. ${esc(ax.title)}</span>
                                            </div>
                                            <div style="display:inline-flex; gap:3px;">
                                                <button type="button" onclick="window.StructuredCahier.moveAxisStep('${escJsAttr(activeLs.id)}', '${escJsAttr(ax.id)}', -1)" title="تحريك المحور لأعلى" style="padding:1px 6px; border-radius:4px; border:1px solid #fca5a5; background:#ffffff; color:#991b1b; font-size:0.7rem; font-weight:800; cursor:pointer;">↑</button>
                                                <button type="button" onclick="window.StructuredCahier.moveAxisStep('${escJsAttr(activeLs.id)}', '${escJsAttr(ax.id)}', 1)" title="تحريك المحور لأسفل" style="padding:1px 6px; border-radius:4px; border:1px solid #fca5a5; background:#ffffff; color:#991b1b; font-size:0.7rem; font-weight:800; cursor:pointer;">↓</button>
                                            </div>
                                        </div>
                                        <div style="display:flex; flex-direction:column; gap:4px; padding-right:16px;">
                                            ${(ax.paragraphs || []).map(p => `
                                                <div draggable="true"
                                                     data-drag-type="paragraph"
                                                     data-lesson-id="${esc(activeLs.id)}"
                                                     data-axis-id="${esc(ax.id)}"
                                                     data-para-id="${esc(p.id)}"
                                                     ondragstart="window.StructuredCahier.onParagraphDragStart(event, '${escJsAttr(activeLs.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}')"
                                                     ondragover="window.StructuredCahier.onParagraphDragOver(event)"
                                                     ondrop="window.StructuredCahier.onParagraphDrop(event, '${escJsAttr(activeLs.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}')"
                                                     style="display:flex; align-items:center; justify-content:space-between; gap:8px; background:#ffffff; border:1px solid #bbf7d0; border-radius:6px; padding:4px 8px; cursor:grab;">
                                                    <div style="display:inline-flex; align-items:center; gap:6px; font-size:0.75rem; font-weight:800; color:#047857;">
                                                        <span style="cursor:grab; color:#059669;" title="اسحب الفقرة لإعادة الترتيب">⠿</span>
                                                        <span dir="${isFr ? 'ltr' : 'rtl'}">${esc(p.title)}</span>
                                                    </div>
                                                    <div style="display:inline-flex; gap:3px;">
                                                        <button type="button" onclick="window.StructuredCahier.moveParagraphStep('${escJsAttr(activeLs.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}', -1)" title="تحريك الفقرة لأعلى" style="padding:0 5px; border-radius:4px; border:1px solid #a7f3d0; background:#f0fdf4; color:#047857; font-size:0.68rem; font-weight:800; cursor:pointer;">↑</button>
                                                        <button type="button" onclick="window.StructuredCahier.moveParagraphStep('${escJsAttr(activeLs.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}', 1)" title="تحريك الفقرة لأسفل" style="padding:0 5px; border-radius:4px; border:1px solid #a7f3d0; background:#f0fdf4; color:#047857; font-size:0.68rem; font-weight:800; cursor:pointer;">↓</button>
                                                    </div>
                                                </div>
                                            `).join('')}
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    `;
                })()}
            </div>
        `;
    }

    function renderTopNewLessonDropdownHost() {
        const topHost = document.getElementById('officialNewLessonTopDropdownHost');
        if (!topHost) return;
        if (state.showNewLessonDropdown && state.newLessonDropdownAnchor === 'top') {
            topHost.innerHTML = buildOfficialNewLessonDropdownHtml('top');
        } else {
            topHost.innerHTML = '';
        }
    }

    // =========================================================================
    // 5-B. سجل التأشيرات الرقمية (المذكرة 155) + الجاهزية للتفتيش + مقارنة الأقسام المتوازية
    // =========================================================================
    function ensureVisasStore() {
        if (!window.db || typeof window.db !== 'object') return {};
        if (!window.db.cahierVisas || typeof window.db.cahierVisas !== 'object') {
            window.db.cahierVisas = {};
        }
        return window.db.cahierVisas;
    }

    function getVisas(className) {
        const cls = className || document.getElementById('lessonLogClassSelect')?.value || '';
        if (!cls) return [];
        const store = ensureVisasStore();
        const list = Array.isArray(store[cls]) ? store[cls] : [];
        return [...list].sort((a, b) => new Date(b.date || b.createdAt || 0) - new Date(a.date || a.createdAt || 0));
    }

    function addVisa(className, payload) {
        const cls = className || document.getElementById('lessonLogClassSelect')?.value || '';
        if (!cls) return null;
        const data = payload || {};
        const date = String(data.date || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'))).trim();
        const role = (data.role === 'director' || data.role === 'censor' || data.role === 'inspector') ? data.role : 'inspector';
        const officerName = String(data.officerName || '').trim();
        const notes = String(data.notes || '').trim();
        if (!notes) {
            if (typeof window.showAppToast === 'function') {
                window.showAppToast('يرجى إدخال نص الملاحظة أو التوجيه الإداري/التربوي قبل حفظ التأشيرة', 'warning');
            }
            return null;
        }
        const store = ensureVisasStore();
        if (!Array.isArray(store[cls])) store[cls] = [];
        const visa = {
            id: `visa_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            role,
            officerName,
            date,
            notes,
            createdAt: new Date().toISOString()
        };
        store[cls].push(visa);
        persistDbSafely();
        if (state.mode === 'inspection') renderInspectionView();
        return visa;
    }

    function deleteVisa(className, visaId) {
        const cls = className || document.getElementById('lessonLogClassSelect')?.value || '';
        if (!cls || !visaId) return false;
        const store = ensureVisasStore();
        if (!Array.isArray(store[cls])) return false;
        const before = store[cls].length;
        store[cls] = store[cls].filter(v => v && String(v.id) !== String(visaId));
        if (store[cls].length === before) return false;
        persistDbSafely();
        if (state.mode === 'inspection') renderInspectionView();
        return true;
    }

    function getParallelClassComparison(levelKey, activeClass) {
        const targetLvl = levelKey || state.levelKey;
        const cls = activeClass || document.getElementById('lessonLogClassSelect')?.value || '';
        const parallelClasses = getParallelClassesForLevel(targetLvl, cls);
        const lang = cls ? (detectClassIsBiof(cls) ? 'fr' : 'ar') : state.lang;
        const lessons = getStructuredLessonsForTrack(targetLvl, lang, 'lessons');

        const allKeys = [];
        lessons.forEach(ls => {
            (ls.axes || []).forEach(ax => {
                (ax.paragraphs || []).forEach(p => {
                    (p.items || []).forEach((_, idx) => {
                        allKeys.push({ key: makeItemKey(ls.id, ax.id, p.id, idx), lessonId: ls.id, lessonTitle: ls.title });
                    });
                });
            });
        });
        const totalItems = allKeys.length;

        const summaries = parallelClasses.map(cName => {
            reconstructChecklistFromExistingLogs(cName);
            const doneKeySet = new Set();
            allKeys.forEach(item => {
                if (getClassCheckRecord(cName, item.key)) doneKeySet.add(item.key);
            });
            const logs = (window.db && window.db.lessonLogs && Array.isArray(window.db.lessonLogs[cName]))
                ? window.db.lessonLogs[cName]
                : [];
            let totalHours = 0;
            let lastDate = '';
            logs.forEach(l => {
                if (!l) return;
                totalHours += parseDurationHours(l.duration ?? l.hours, targetLvl);
                if (l.date && (!lastDate || String(l.date) > lastDate)) lastDate = String(l.date);
            });
            return {
                className: cName,
                doneItems: doneKeySet.size,
                totalItems,
                pct: totalItems > 0 ? Math.round((doneKeySet.size / totalItems) * 100) : 0,
                sessionsCount: logs.length,
                totalHours: Math.round(totalHours * 10) / 10,
                lastDate,
                doneKeySet
            };
        });

        let leader = summaries[0] || null;
        summaries.forEach(s => {
            if (!leader || s.doneItems > leader.doneItems) leader = s;
        });

        const enriched = summaries.map(s => {
            const missingKeys = [];
            if (leader && leader.className !== s.className) {
                leader.doneKeySet.forEach(k => {
                    if (!s.doneKeySet.has(k)) missingKeys.push(k);
                });
            }
            return {
                ...s,
                missingKeys,
                gapCount: missingKeys.length
            };
        });

        return {
            leaderClass: leader ? leader.className : '',
            totalItems,
            classes: enriched
        };
    }

    function syncMissingFromLeader(targetClass, sourceClass) {
        const target = targetClass || document.getElementById('lessonLogClassSelect')?.value || '';
        if (!target) return 0;
        const lvl = (typeof window.getCurriculumLevelForClass === 'function')
            ? (window.getCurriculumLevelForClass(target) || state.levelKey)
            : state.levelKey;
        const cmp = getParallelClassComparison(lvl, target);
        const source = sourceClass || cmp.leaderClass;
        const sourceObj = cmp.classes.find(c => c.className === source);
        const targetObj = cmp.classes.find(c => c.className === target);
        if (!sourceObj || !targetObj || sourceObj.className === targetObj.className) {
            if (typeof window.showAppToast === 'function') {
                window.showAppToast('القسم المحدد يتصدر التقدم بالفعل أو لا يوجد قسم موازٍ للمزامنة', 'info');
            }
            return 0;
        }
        const missingKeys = [];
        sourceObj.doneKeySet.forEach(k => {
            if (!targetObj.doneKeySet.has(k)) missingKeys.push(k);
        });
        if (missingKeys.length === 0) {
            if (typeof window.showAppToast === 'function') {
                window.showAppToast('القسمان متطابقان تماماً في التقدم', 'info');
            }
            return 0;
        }
        const firstLessonId = String(missingKeys[0]).split('::')[0];
        const lessonKeys = missingKeys.filter(k => k.startsWith(`${firstLessonId}::`)).slice(0, 8);
        const lessons = getStructuredLessonsForTrack(lvl, detectClassIsBiof(target) ? 'fr' : 'ar', 'lessons');
        const matchedLesson = lessons.find(l => l.id === firstLessonId);

        const clsSel = document.getElementById('lessonLogClassSelect');
        if (clsSel && clsSel.value !== target) {
            clsSel.value = target;
            if (typeof window.onLessonLogClassSelectChanged === 'function') {
                window.onLessonLogClassSelectChanged(target);
            }
        }
        state.mode = 'selector';
        state.part = 'lessons';
        if (matchedLesson && matchedLesson.semester) state.semester = matchedLesson.semester;
        state.selectedLessonId = firstLessonId;
        state.selectedAxisId = 'all';
        state.selectedParagraphId = 'all';
        state.parallelTargets = new Set([target]);
        state.pendingChecks.clear();
        lessonKeys.forEach(k => state.pendingChecks.add(k));
        renderAll();

        if (typeof window.showAppToast === 'function') {
            window.showAppToast(`⚡ تم تجهيز ${lessonKeys.length} عنصراً متأخراً للقسم «${target}» مقارنة بـ «${source}» — راجع ثم اعتمد الحفظ`, 'success');
        }
        return lessonKeys.length;
    }

    // ===== سجل الفروض المحروسة حسب الأسدس (المذكرة 142-08) =====
    // لكل أسدس: الفروض المدونة مقابل المقرر والمفترض إنجازه إلى اليوم، ربط كل فرض بحصة تصحيحه
    // ومدة التصحيح، ومدى تسجيل نقطه في المنظومة (تمهيداً لمسار).
    const NOTE142_CORRECTION_RECOMMENDED_DAYS = 15; // مهلة تربوية مستحسنة لتصحيح الفرض وتسليمه (قابلة للتعديل)

    function getSemesterBoundaries() {
        const sy = (typeof window.getSchoolYearDates === 'function') ? window.getSchoolYearDates() : null;
        const startYear = (sy && sy.startYear) || (() => {
            const now = (typeof window.getAppNow === 'function') ? window.getAppNow() : new Date();
            return now.getMonth() < 7 ? now.getFullYear() - 1 : now.getFullYear();
        })();
        const yearStart = (sy && sy.startStr) || `${startYear}-09-01`;
        const yearEnd = (sy && sy.endStr) || `${startYear + 1}-06-30`;
        // انطلاق الأسدس الثاني: فاتح فبراير (نفس المرجع المعتمد في التقويم السنوي)
        const s2Start = `${startYear + 1}-02-01`;
        const dayBefore = (iso) => {
            const d = new Date(iso + 'T12:00:00');
            d.setDate(d.getDate() - 1);
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        };
        return {
            s1: { key: 's1', label: 'الأسدس الأول', start: yearStart, end: dayBefore(s2Start) },
            s2: { key: 's2', label: 'الأسدس الثاني', start: s2Start, end: yearEnd }
        };
    }

    function daysBetweenIso(a, b) {
        const da = new Date(String(a) + 'T12:00:00').getTime();
        const db_ = new Date(String(b) + 'T12:00:00').getTime();
        if (!Number.isFinite(da) || !Number.isFinite(db_)) return null;
        return Math.round((db_ - da) / 86400000);
    }

    function extractExamNumberFromLog(log) {
        const txt = `${log.number || ''} ${log.title || ''}`;
        const m = txt.match(/(?:فرض|الفرض|devoir|DS|contr[ôo]le)[^0-9\n]{0,14}([1-4])/i);
        if (m) return Number(m[1]);
        const ord = [['الأول', 1], ['الثاني', 2], ['الثالث', 3], ['الرابع', 4]].find(([w]) => txt.includes(w));
        return ord ? ord[1] : null;
    }

    function computeNote142ExamLedger(className, logs, examsPerSem) {
        const bounds = getSemesterBoundaries();
        const now = (typeof window.getAppNow === 'function') ? window.getAppNow() : new Date();
        const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const required = Math.max(1, Number(examsPerSem) || 3);

        const rawCls = (window.db && window.db.classes) ? window.db.classes[className] : null;
        const students = Array.isArray(rawCls) ? rawCls : (rawCls && Array.isArray(rawCls.students) ? rawCls.students : []);

        const valid = (logs || []).filter(l => l && l.date);
        const exams = valid.filter(l => l.sessionType === 'controle').sort((a, b) => String(a.date).localeCompare(String(b.date)));
        const corrections = valid.filter(l => l.sessionType === 'correction').sort((a, b) => String(a.date).localeCompare(String(b.date)));
        const usedCorrections = new Set();

        const semesters = ['s1', 's2'].map(semKey => {
            const b = bounds[semKey];
            const semExams = exams.filter(l => l.date >= b.start && l.date <= b.end);

            // المفترض إنجازه إلى اليوم: توزيع منتظم للفروض على مدة الأسدس
            let expectedByNow = 0;
            let status = 'upcoming';
            if (todayIso > b.end) {
                expectedByNow = required;
                status = 'closed';
            } else if (todayIso >= b.start) {
                const total = Math.max(1, daysBetweenIso(b.start, b.end));
                const elapsed = Math.max(0, daysBetweenIso(b.start, todayIso));
                expectedByNow = Math.min(required, Math.floor((elapsed / total) * required));
                status = 'active';
            }

            const rows = semExams.map((exam, idx) => {
                const nextExam = semExams[idx + 1];
                const correction = corrections.find(c =>
                    !usedCorrections.has(c) &&
                    c.date >= exam.date &&
                    (!nextExam || c.date <= nextExam.date)
                );
                if (correction) usedCorrections.add(correction);
                const examNum = extractExamNumberFromLog(exam) || (idx + 1);
                const delay = correction ? daysBetweenIso(exam.date, correction.date) : null;
                const waitingDays = correction ? null : daysBetweenIso(exam.date, todayIso);

                let gradedCount = 0;
                if (students.length && typeof window.getStudentGradesBySemester === 'function' && examNum >= 1 && examNum <= 4) {
                    students.forEach(std => {
                        const g = window.getStudentGradesBySemester(className, std.id, semKey) || {};
                        const v = g['f' + examNum];
                        if (v !== undefined && v !== null && String(v).trim() !== '') gradedCount++;
                    });
                }

                let correctionState = 'ok';
                if (!correction) correctionState = (waitingDays !== null && waitingDays > NOTE142_CORRECTION_RECOMMENDED_DAYS) ? 'overdue' : 'pending';
                else if (delay > NOTE142_CORRECTION_RECOMMENDED_DAYS) correctionState = 'late';

                return {
                    examNum,
                    date: exam.date,
                    title: exam.title || exam.number || '',
                    correctionDate: correction ? correction.date : '',
                    delayDays: delay,
                    waitingDays,
                    correctionState,
                    gradedCount,
                    studentsCount: students.length
                };
            });

            const correctedCount = rows.filter(r => r.correctionDate).length;
            const closeGaps = rows.slice(1).filter((r, i) => {
                const gap = daysBetweenIso(rows[i].date, r.date);
                return gap !== null && gap < 14;
            }).length;

            return {
                key: semKey,
                label: b.label,
                start: b.start,
                end: b.end,
                status,
                required,
                done: rows.length,
                expectedByNow,
                missingByNow: Math.max(0, expectedByNow - rows.length),
                correctedCount,
                closeGaps,
                rows
            };
        });

        const started = semesters.filter(s => s.status !== 'upcoming');
        const expectedSum = started.reduce((s, x) => s + x.expectedByNow, 0);
        const coveredSum = started.reduce((s, x) => s + Math.min(x.done, x.expectedByNow), 0);
        const doneSum = semesters.reduce((s, x) => s + x.done, 0);
        const correctedSum = semesters.reduce((s, x) => s + x.correctedCount, 0);
        const coverageRatio = expectedSum > 0 ? coveredSum / expectedSum : 1;
        const correctionRatio = doneSum > 0 ? correctedSum / doneSum : (expectedSum > 0 ? 0 : 1);
        const activeSemester = semesters.find(s => s.status === 'active') || semesters.filter(s => s.status === 'closed').pop() || semesters[0];

        return {
            semesters,
            activeSemester,
            coverageRatio,
            correctionRatio,
            correctionRecommendedDays: NOTE142_CORRECTION_RECOMMENDED_DAYS,
            pendingCorrections: semesters.reduce((s, x) => s + x.rows.filter(r => !r.correctionDate).length, 0)
        };
    }

    function computeInspectionReadiness(className) {
        const cls = className || document.getElementById('lessonLogClassSelect')?.value || '';
        const levelKey = (cls && typeof window.getCurriculumLevelForClass === 'function')
            ? (window.getCurriculumLevelForClass(cls) || state.levelKey)
            : state.levelKey;
        const lang = cls ? (detectClassIsBiof(cls) ? 'fr' : 'ar') : state.lang;
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = cur[levelKey] || cur.TCS || {};

        if (cls) reconstructChecklistFromExistingLogs(cls);

        const logs = (cls && window.db && window.db.lessonLogs && Array.isArray(window.db.lessonLogs[cls]))
            ? window.db.lessonLogs[cls]
            : [];
        let totalHours = 0;
        let lastDateStr = '';
        let homeworkCount = 0;
        let homeworkDoneCount = 0;
        let examLogsCount = 0;
        let correctionLogsCount = 0;
        let remedialLogsCount = 0;
        let hasStartupLog = false;
        let hasCorrectionLog = false;

        logs.forEach(l => {
            if (!l) return;
            totalHours += parseDurationHours(l.duration ?? l.hours, levelKey);
            if (l.date && (!lastDateStr || String(l.date) > lastDateStr)) lastDateStr = String(l.date);
            if (String(l.homework || '').trim()) homeworkCount++;
            if (l.homeworkCompleted || l.sessionType === 'homework') homeworkDoneCount++;
            if (l.sessionType === 'controle') examLogsCount++;
            if (l.sessionType === 'correction') {
                hasCorrectionLog = true;
                correctionLogsCount++;
            }
            if (l.isExtraSession || l.isRemedial || l.outOfSchedule || l.sessionType === 'soutien' || l.sessionType === 'rattrapage') {
                remedialLogsCount++;
            }
            const txt = `${l.number || ''} ${l.summary || ''} ${l.cahierPart || ''}`;
            if (/تشخيصي|انطلاق|diagnostique|startup/i.test(txt)) hasStartupLog = true;
        });

        const startupLessons = getStructuredLessonsForTrack(levelKey, lang, 'startup');
        let startupDone = 0;
        startupLessons.forEach(ls => { startupDone += countLessonCompletedItems(cls, ls).done; });

        const examLessons = getStructuredLessonsForTrack(levelKey, lang, 'exams');
        let examsPart3Done = 0;
        examLessons.forEach(ls => { examsPart3Done += countLessonCompletedItems(cls, ls).done; });

        const annexLessons = getStructuredLessonsForTrack(levelKey, lang, 'annex');
        let annexPart4Done = 0;
        annexLessons.forEach(ls => { annexPart4Done += countLessonCompletedItems(cls, ls).done; });

        const examsRequiredPerSem = Number(trackObj.examsPerSemester || trackObj.numberOfExams) || 3;

        const syncState = getOfficialAnnualDistributionSyncState(cls);
        const visas = getVisas(cls);

        const nowMs = Date.now();
        const lastLogMs = lastDateStr ? new Date(lastDateStr).getTime() : NaN;
        const daysSinceLastLog = Number.isFinite(lastLogMs) ? Math.floor((nowMs - lastLogMs) / 86400000) : 999;

        const ptsStartup = (startupDone > 0 || hasStartupLog) ? 15 : 0;
        const ptsRegularity = logs.length === 0 ? 0 : (daysSinceLastLog <= 14 ? 20 : 15);
        // المراقبة المستمرة حسب الأسدس: 15 نقطة لإنجاز الفروض المفترضة إلى اليوم + 10 لربط كل فرض بحصة تصحيحه
        const examLedger = computeNote142ExamLedger(cls, logs, examsRequiredPerSem);
        const ptsExams = logs.length === 0
            ? 0
            : Math.round(15 * examLedger.coverageRatio + 10 * examLedger.correctionRatio);
        const activeSemLedger = examLedger.activeSemester;
        const ptsHomework = homeworkCount === 0
            ? (logs.some(l => l.sessionType === 'homework') ? 10 : 0)
            : (homeworkDoneCount > 0 ? 15 : 10);
        const pacingDiff = (syncState.overallProgressPct || 0) - (syncState.expectedAnnualPct || 0);
        const ptsCurriculum = syncState.doneItemsAll > 0
            ? (pacingDiff >= -25 ? 15 : 11)
            : (logs.length > 0 ? 6 : 0);
        const ptsVisas = visas.length > 0 ? 10 : 0;

        const score = Math.min(100, Math.max(0, ptsStartup + ptsRegularity + ptsExams + ptsHomework + ptsCurriculum + ptsVisas));
        const checks = [
            {
                id: 'startup',
                title: 'الجزء 1: انطلاق السنة والتقويم التشخيصي',
                maxPoints: 15,
                points: ptsStartup,
                passed: ptsStartup === 15,
                detail: ptsStartup === 15 ? 'موثق وفق الضوابط التربوية' : 'لم يُسجل التقويم التشخيصي أو التعاقد الديداكتيكي بعد',
                actionLabel: 'توثيق الجزء 1',
                actionJs: "window.StructuredCahier.setMode('selector'); window.StructuredCahier.setPart('startup');"
            },
            {
                id: 'regularity',
                title: 'انتظام تدوين الحصص (المذكرة 155)',
                maxPoints: 20,
                points: ptsRegularity,
                passed: ptsRegularity === 20,
                detail: logs.length === 0 ? 'لا توجد حصص مدونة للقسم بعد' : `آخر تدوين: ${lastDateStr || '-'} (${window.arCount ? window.arCount(logs.length, 'session') : logs.length + ' حصة'} · ${Math.round(totalHours * 10) / 10} س)`,
                actionLabel: 'إضافة حصة جديدة',
                actionJs: 'if(window.prepareSmartNextSession) window.prepareSmartNextSession();'
            },
            {
                id: 'exams142',
                title: 'توثيق المراقبة المستمرة (المذكرة 142-08)',
                maxPoints: 25,
                points: ptsExams,
                passed: ptsExams === 25,
                detail: `${activeSemLedger.label}: ${activeSemLedger.done}/${window.arCount ? window.arCount(activeSemLedger.required, 'exam') : activeSemLedger.required + ' فروض'} (المفترض إلى اليوم: ${activeSemLedger.expectedByNow})`
                    + ` · مصححة: ${examLedger.semesters.reduce((s, x) => s + x.correctedCount, 0)}/${examLedger.semesters.reduce((s, x) => s + x.done, 0)}`
                    + (examLedger.pendingCorrections > 0 ? ` · ⚠️ ${window.arCount ? window.arCount(examLedger.pendingCorrections, 'exam') : examLedger.pendingCorrections + ' فرض'} بدون حصة تصحيح` : ''),
                actionLabel: 'توثيق المراقبة المستمرة',
                actionJs: "window.StructuredCahier.setMode('selector'); window.StructuredCahier.setPart('exams');"
            },
            {
                id: 'homework',
                title: 'تتبع وتصحيح الواجبات المنزلية',
                maxPoints: 15,
                points: ptsHomework,
                passed: ptsHomework === 15,
                detail: homeworkCount > 0 ? `واجبات مسندة: ${homeworkCount} · مصححة/مؤشرة: ${homeworkDoneCount}` : 'لم تسجل واجبات منزلية في الأرشيف بعد',
                actionLabel: 'تدوين / تصحيح واجب',
                actionJs: "window.StructuredCahier.setMode('selector'); window.StructuredCahier.setManualEditorOpen(true);"
            },
            {
                id: 'curriculumPacing',
                title: 'مواكبة المنهاج والتوزيع السنوي 2007',
                maxPoints: 15,
                points: ptsCurriculum,
                passed: ptsCurriculum === 15,
                detail: `الإنجاز الفعلي: ${syncState.overallProgressPct || 0}% مقابل المفترض: ${syncState.expectedAnnualPct || 0}% (${syncState.completedAxesCount}/${window.arCount ? window.arCount(syncState.totalPlannedAxes, 'axis') : syncState.totalPlannedAxes + ' محور'})`,
                actionLabel: 'عرض الخط الزمني',
                actionJs: "window.StructuredCahier.setMode('timeline');"
            },
            {
                id: 'visas',
                title: 'التأشيرات والمراقبة التربوية والإدارية',
                maxPoints: 10,
                points: ptsVisas,
                passed: ptsVisas === 10,
                detail: visas.length > 0 ? `عدد التأشيرات المسجلة: ${visas.length}` : 'لا توجد تأشيرات مسجلة للسيد المفتش أو المدير/الناظر',
                actionLabel: 'تسجيل تأشيرة',
                actionJs: "document.getElementById('scVisaNotes')?.focus();"
            }
        ];

        const statusLabel = score >= 80 ? 'ملف متكامل وجاهز للتفتيش ✓' : (score >= 50 ? 'مستوى جيد — يحتاج استكمال بعض البنود' : 'غير مكتمل — يستلزم استكمال التوثيق');
        const statusColor = score >= 80 ? '#047857' : (score >= 50 ? '#b45309' : '#dc2626');
        const statusBg = score >= 80 ? '#ecfdf5' : (score >= 50 ? '#fffbeb' : '#fef2f2');

        return {
            className: cls,
            trackName: trackObj.shortName || trackObj.name || levelKey,
            score,
            maxScore: 100,
            statusLabel,
            statusColor,
            statusBg,
            checks,
            examLedger,
            note142Tracker: {
                examsRequiredPerSem,
                activeSemesterLabel: activeSemLedger.label,
                activeSemesterExams: activeSemLedger.done,
                examLogsCount,
                hasCorrectionLog,
                correctionLogsCount,
                homeworkCount,
                homeworkDoneCount,
                remedialLogsCount,
                examsPart3Done,
                annexPart4Done
            },
            stats: {
                totalLogs: logs.length,
                totalHours: Math.round(totalHours * 10) / 10,
                homeworkCount,
                homeworkDoneCount,
                examLogsCount,
                visasCount: visas.length
            }
        };
    }

    function renderNote142ExamLedgerHtml(ledger, cls) {
        if (!ledger || !Array.isArray(ledger.semesters)) return '';
        const stateBadge = (row) => {
            if (row.correctionState === 'ok') return `<span style="color:#047857; font-weight:900;">✓ ${esc(formatShortDate(row.correctionDate))} (${row.delayDays} ي)</span>`;
            if (row.correctionState === 'late') return `<span style="color:#b45309; font-weight:900;" title="تجاوز المهلة التربوية المستحسنة (${ledger.correctionRecommendedDays} يوماً)">⚠ ${esc(formatShortDate(row.correctionDate))} (${row.delayDays} ي)</span>`;
            const btn = `<button type="button" onclick="window.StructuredCahier.prepareCorrectionSessionForExam('${escJsAttr(row.date)}', ${Number(row.examNum) || 1})" style="margin-inline-start:6px; padding:2px 8px; border-radius:6px; border:1px solid #1d4ed8; background:#eff6ff; color:#1d4ed8; font-family:'Cairo',sans-serif; font-size:0.7rem; font-weight:800; cursor:pointer;">+ تدوين حصة التصحيح</button>`;
            const color = row.correctionState === 'overdue' ? '#dc2626' : '#64748b';
            const label = row.correctionState === 'overdue' ? `✗ لم تُدوَّن (${row.waitingDays} يوماً)` : `في الانتظار (${row.waitingDays ?? 0} ي)`;
            return `<span style="color:${color}; font-weight:900;">${label}</span>${btn}`;
        };
        const gradedBadge = (row) => {
            if (!row.studentsCount) return '<span style="color:#94a3b8;">—</span>';
            const full = row.gradedCount >= row.studentsCount;
            const color = full ? '#047857' : (row.gradedCount > 0 ? '#b45309' : '#dc2626');
            return `<span style="color:${color}; font-weight:900;">${row.gradedCount}/${row.studentsCount}</span>`;
        };

        const semBlocks = ledger.semesters.map(sem => {
            const statusTxt = sem.status === 'closed' ? 'منتهٍ' : (sem.status === 'active' ? 'جارٍ' : 'لم يبدأ');
            const warn = [];
            if (sem.missingByNow > 0) warn.push(`<span style="color:#dc2626;">⚠ تأخر: ${window.arCount ? window.arCount(sem.missingByNow, ['فرض مفترض إنجازه', 'فرضان مفترض إنجازهما', 'فروض مفترض إنجازها']) : sem.missingByNow + ' فرض مفترض إنجازه'} إلى اليوم غير مدون</span>`);
            if (sem.closeGaps > 0) warn.push(`<span style="color:#b45309;">⚠ ${window.arCount ? window.arCount(sem.closeGaps, 'exam') : sem.closeGaps + ' فرض'} بفاصل أقل من أسبوعين عن سابقه (يستحسن توزيعها بانتظام)</span>`);
            const rowsHtml = sem.rows.length
                ? sem.rows.map(row => `
                    <tr>
                        <td style="padding:5px 8px; border-bottom:1px solid #e2e8f0; font-weight:900; text-align:center;">${row.examNum}</td>
                        <td style="padding:5px 8px; border-bottom:1px solid #e2e8f0; white-space:nowrap;">${esc(formatShortDate(row.date))}</td>
                        <td style="padding:5px 8px; border-bottom:1px solid #e2e8f0;">${stateBadge(row)}</td>
                        <td style="padding:5px 8px; border-bottom:1px solid #e2e8f0; text-align:center;">${gradedBadge(row)}</td>
                    </tr>`).join('')
                : `<tr><td colspan="4" style="padding:8px; text-align:center; color:#64748b;">${sem.status === 'upcoming' ? 'لم ينطلق هذا الأسدس بعد' : 'لا توجد حصص "فرض محروس" مدونة في هذا الأسدس'}</td></tr>`;
            return `
                <div style="flex:1 1 300px; min-width:0; background:#ffffff; border:1px solid #e2e8f0; border-radius:9px; padding:8px 10px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
                        <strong style="font-size:0.8rem; color:#1e3a8a;">${esc(sem.label)} <span style="font-weight:700; color:#64748b;">(${statusTxt})</span></strong>
                        <span style="font-size:0.74rem; font-weight:900; color:#6d28d9;">${sem.done}/${window.arCount ? window.arCount(sem.required, 'exam') : sem.required + ' فروض'} · المفترض إلى اليوم: ${sem.expectedByNow}</span>
                    </div>
                    <div style="overflow-x:auto;">
                        <table style="width:100%; border-collapse:collapse; font-size:0.74rem;">
                            <thead><tr style="background:#f1f5f9; color:#334155;">
                                <th style="padding:5px 8px; text-align:center;">الفرض</th>
                                <th style="padding:5px 8px; text-align:right;">التاريخ</th>
                                <th style="padding:5px 8px; text-align:right;">حصة التصحيح</th>
                                <th style="padding:5px 8px; text-align:center;" title="عدد التلاميذ الذين سُجلت نقطتهم في هذا الفرض">النقط المسجلة</th>
                            </tr></thead>
                            <tbody>${rowsHtml}</tbody>
                        </table>
                    </div>
                    ${warn.length ? `<div style="margin-top:6px; font-size:0.72rem; font-weight:800; display:flex; flex-direction:column; gap:2px;">${warn.join('')}</div>` : ''}
                </div>`;
        }).join('');

        return `
            <div class="sc-note142-ledger" style="margin-top:10px;">
                <div style="font-size:0.78rem; font-weight:900; color:#0f172a; margin-bottom:6px;">
                    📑 سجل الفروض المحروسة حسب الأسدس — ${esc(cls || '')}
                    <span style="font-weight:700; color:#64748b;">(يُربط كل فرض بأول حصة "تصحيح" تليه؛ المهلة المستحسنة للتصحيح ${ledger.correctionRecommendedDays} يوماً)</span>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">${semBlocks}</div>
            </div>`;
    }

    function renderInspectionView() {
        let host = document.getElementById('structuredCahierInspectionHost');
        if (!host) {
            const modeBar = document.getElementById('structuredCahierModeBarHost');
            if (modeBar && modeBar.parentNode) {
                host = document.createElement('div');
                host.id = 'structuredCahierInspectionHost';
                host.style.marginTop = '12px';
                modeBar.parentNode.insertBefore(host, modeBar.nextSibling);
            }
        }
        if (!host) return;

        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const r = computeInspectionReadiness(cls);
        const visas = getVisas(cls);
        const cmp = getParallelClassComparison(state.levelKey, cls);
        const todayStr = (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
        const roleLabels = {
            inspector: 'السيد المفتش التربوي',
            director: 'السيد مدير المؤسسة',
            censor: 'السيد الناظر / الحارس العام'
        };

        const checksHtml = r.checks.map(c => `
            <div class="sc-check-item" style="border-right:4px solid ${c.passed ? '#059669' : '#f59e0b'};">
                <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:4px;">
                        <strong style="font-size:0.83rem; color:#0f172a;">${c.passed ? '✓' : '○'} ${esc(c.title)}</strong>
                        <span style="font-size:0.74rem; font-weight:900; padding:1px 7px; border-radius:6px; background:${c.passed ? '#dcfce7' : '#fef3c7'}; color:${c.passed ? '#166534' : '#92400e'}; font-variant-numeric:tabular-nums;">${c.points}/${c.maxPoints}</span>
                    </div>
                    <div style="font-size:0.75rem; color:#475569; line-height:1.45;">${esc(c.detail)}</div>
                </div>
                <div>
                    <button type="button" onclick="${c.actionJs}" style="padding:4px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#1e3a8a; font-family:'Cairo',sans-serif; font-size:0.73rem; font-weight:800; cursor:pointer;">
                        ${esc(c.actionLabel)} ←
                    </button>
                </div>
            </div>
        `).join('');

        const parallelGapHtml = cmp.classes.length > 1 ? `
            <div class="sc-parallel-gap-card">
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
                    <strong style="font-size:0.88rem; color:#1e3a8a;">⚖️ مقارنة وتنسيق الإنجاز بين الأقسام المتوازية (${esc(cmp.leaderClass || '-')})</strong>
                    <span style="font-size:0.75rem; color:#475569; font-weight:700;">رصد الفوارق واستدراك الفقرات غير المنجزة بضغطة زر</span>
                </div>
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:8px;">
                    ${cmp.classes.map(c => `
                        <div style="background:#ffffff; border:1px solid ${c.className === cls ? '#2563eb' : '#cbd5e1'}; border-radius:8px; padding:9px 11px;">
                            <div style="display:flex; justify-content:space-between; align-items:center; font-size:0.8rem; font-weight:900; margin-bottom:4px;">
                                <span>${esc(c.className)}</span>
                                <span style="color:#047857;">${c.pct}% (${c.doneItems}/${c.totalItems})</span>
                            </div>
                            <div style="height:6px; background:#e2e8f0; border-radius:99px; overflow:hidden; margin-bottom:6px;">
                                <div style="width:${c.pct}%; height:100%; background:${c.gapCount > 0 ? '#f59e0b' : '#059669'};"></div>
                            </div>
                            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:0.72rem; color:#475569;">
                                <span>${window.arCount ? window.arCount(c.sessionsCount, 'session') : c.sessionsCount + ' حصة'} · ${c.totalHours} س</span>
                                ${c.gapCount > 0 ? `
                                    <button type="button" onclick="window.StructuredCahier.syncMissingFromLeader('${escJsAttr(c.className)}', '${escJsAttr(cmp.leaderClass)}')" style="padding:2px 8px; border-radius:5px; border:1px solid #d97706; background:#fffbeb; color:#92400e; font-family:'Cairo',sans-serif; font-size:0.71rem; font-weight:800; cursor:pointer;">
                                        ⚡ استدراك الفارق (${c.gapCount})
                                    </button>
                                ` : '<span style="color:#047857; font-weight:800;">✓ متزامن</span>'}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        ` : '';

        const visasListHtml = visas.length === 0
            ? `<div style="padding:16px; text-align:center; color:#64748b; font-size:0.82rem; border:1px dashed #cbd5e1; border-radius:8px;">لا توجد تأشيرات مسجلة لهذا القسم بعد — يمكنك تسجيل تأشيرة المفتش أو الإدارة التربوية أعلاه لتوثيقها في الطباعة الرسمية.</div>`
            : visas.map(v => `
                <div class="sc-visa-item">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <span style="background:#eff6ff; color:#1e3a8a; border:1px solid #bfdbfe; padding:2px 8px; border-radius:5px; font-size:0.74rem; font-weight:800;">${esc(roleLabels[v.role] || roleLabels.inspector)}</span>
                            ${v.officerName ? `<strong style="font-size:0.82rem; color:#0f172a;">${esc(v.officerName)}</strong>` : ''}
                            <span style="font-size:0.75rem; color:#64748b; font-weight:700; font-variant-numeric:tabular-nums;">📅 ${esc(v.date || '')}</span>
                        </div>
                        <button type="button" onclick="window.StructuredCahier.deleteVisa('${escJsAttr(cls)}', '${escJsAttr(v.id)}')" style="padding:2px 8px; border-radius:5px; border:1px solid #fecaca; background:#fef2f2; color:#dc2626; font-family:'Cairo',sans-serif; font-size:0.72rem; font-weight:800; cursor:pointer;">حذف</button>
                    </div>
                    <div style="font-size:0.81rem; color:#334155; line-height:1.5; white-space:pre-wrap;">${esc(v.notes || '')}</div>
                </div>
            `).join('');

        const levelKeyForInsp = (cls && typeof window.getCurriculumLevelForClass === 'function')
            ? (window.getCurriculumLevelForClass(cls) || state.levelKey)
            : state.levelKey;
        const curAll = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const activeTrackSpec = curAll[levelKeyForInsp] || curAll.TCS || {};
        const isLitTrack = isLiteraryOrArtsTrack(levelKeyForInsp);
        const skillBreakdownLabel = isLitTrack
            ? '60% المستوى المهاري I (تطبيق مباشر) · 40% المستوى المهاري II (استحضار وتوليف)'
            : '40% المستوى المهاري I · 45% المستوى المهاري II · 15% المستوى المهاري III (توليف واستدلال)';
        const nt = r.note142Tracker || {
            examsRequiredPerSem: activeTrackSpec.examsPerSemester || 3,
            examLogsCount: r.stats.examLogsCount || 0,
            correctionLogsCount: 0,
            homeworkCount: r.stats.homeworkCount || 0,
            homeworkDoneCount: r.stats.homeworkDoneCount || 0,
            remedialLogsCount: 0,
            examsPart3Done: 0,
            annexPart4Done: 0
        };

        host.innerHTML = `
            <div class="sc-inspection-card">
                <div class="sc-readiness-hero">
                    <div>
                        <h3 style="margin:0; font-size:1.03rem; font-weight:900; color:#0f172a;">
                            🛡️ لوحة الجاهزية للتفتيش وسجل التأشيرات الرسمية — ${esc(cls || 'اختر قسماً')}
                        </h3>
                        <p style="margin:3px 0 0 0; font-size:0.78rem; color:#475569; font-weight:700;">
                            تقييم فوري لمدى استيفاء دفتر النصوص لمعايير المذكرة 155 والمذكرة 142-08 والتوجيهات التربوية 2007 (${esc(r.trackName)})
                        </p>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <button type="button" onclick="window.StructuredCahier.printStructuredMatrix(true)" style="padding:7px 12px; border-radius:8px; border:1px solid #1e3a8a; background:#eff6ff; color:#1e3a8a; font-family:'Cairo',sans-serif; font-size:0.76rem; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">
                            🖨️ طباعة الدفتر الرسمي الشامل (4 أجزاء — مذكرة 155)
                        </button>
                        <button type="button" onclick="if(window.generateOfficialInspectionDossierPrint) window.generateOfficialInspectionDossierPrint();" style="padding:7px 12px; border-radius:8px; border:1px solid #047857; background:#ecfdf5; color:#065f46; font-family:'Cairo',sans-serif; font-size:0.76rem; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; gap:5px;">
                            📋 ملف التفتيش وحصيلة مجالس الأقسام PDF
                        </button>
                        <div class="sc-readiness-badge" style="background:${r.statusBg}; color:${r.statusColor}; border:1.5px solid ${r.statusColor};">
                            <div style="font-size:1.35rem; line-height:1.1;">${r.score}%</div>
                            <div style="font-size:0.7rem; margin-top:2px;">${esc(r.statusLabel)}</div>
                        </div>
                    </div>
                </div>

                <div class="sc-ref-spec-card" style="background:linear-gradient(135deg,#f8fafc 0%,#eff6ff 100%); border:1px solid #bfdbfe; border-radius:10px; padding:10px 14px; margin-bottom:12px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                        <strong style="font-size:0.82rem; color:#1e3a8a;">📐 البطاقة المرجعية الرسمية للمسلك (${esc(activeTrackSpec.name || r.trackName)}) — التوجيهات التربوية (نونبر 2007) والمذكرة 142-08</strong>
                        <span style="font-size:0.71rem; font-weight:800; color:#1d4ed8; background:#dbeafe; padding:2px 8px; border-radius:99px;">تغطية ≥ 75% من فقرات الفترة البينية في كل فرض</span>
                    </div>
                    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(155px, 1fr)); gap:8px; font-size:0.75rem;">
                        <div class="sc-ref-spec-tile" style="background:#ffffff; border:1px solid #dbeafe; border-radius:7px; padding:6px 10px;">
                            <div style="color:#64748b; font-weight:700;">الحصيص الأسبوعي والسنوي</div>
                            <div style="color:#0f172a; font-weight:900; margin-top:2px;">${activeTrackSpec.weeklyHours || 5} س/أسبوع (${activeTrackSpec.annualHours || ((activeTrackSpec.weeklyHours || 5) * 34)} س/سنة)</div>
                        </div>
                        <div class="sc-ref-spec-tile" style="background:#ffffff; border:1px solid #dbeafe; border-radius:7px; padding:6px 10px;">
                            <div style="color:#64748b; font-weight:700;">المعامل الرسمي للمادة</div>
                            <div style="color:#1e3a8a; font-weight:900; margin-top:2px;">المعامل ${activeTrackSpec.coefficient || 4}</div>
                        </div>
                        <div class="sc-ref-spec-tile" style="background:#ffffff; border:1px solid #dbeafe; border-radius:7px; padding:6px 10px;">
                            <div style="color:#64748b; font-weight:700;">الفروض المحروسة في الأسدس</div>
                            <div style="color:#6d28d9; font-weight:900; margin-top:2px;">${activeTrackSpec.examsPerSemester || 3} فروض (${Number(activeTrackSpec.examDuration) || 2} س لكل فرض)</div>
                        </div>
                        <div class="sc-ref-spec-tile" style="background:#ffffff; border:1px solid #dbeafe; border-radius:7px; padding:6px 10px;">
                            <div style="color:#64748b; font-weight:700;">الفروض المنزلية في الأسدس</div>
                            <div style="color:#047857; font-weight:900; margin-top:2px;">${activeTrackSpec.homeworksPerSemester || activeTrackSpec.examsPerSemester || 3} فروض منزلية + حصة تصحيح</div>
                        </div>
                    </div>
                    <div style="margin-top:7px; font-size:0.73rem; color:#334155; font-weight:700;">
                        🎯 <strong>توزيع المستويات المهارية في الفروض المحروسة (ص 9 من المذكرة 142-08):</strong> ${esc(skillBreakdownLabel)}
                    </div>
                </div>

                <div class="sc-note142-tracker">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                        <strong style="font-size:0.82rem;">🧭 مؤشرات التتبع العملي للمراقبة المستمرة والدعم (المذكرة 142-08 والمذكرة 155)</strong>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button type="button" onclick="window.StructuredCahier.setMode('selector'); window.StructuredCahier.setPart('exams');" style="padding:3px 9px; border-radius:6px; border:1px solid #d97706; background:#fffbeb; color:#92400e; font-family:'Cairo',sans-serif; font-size:0.72rem; font-weight:800; cursor:pointer;">توثيق الجزء 3 (الفروض) ←</button>
                            <button type="button" onclick="window.StructuredCahier.setMode('selector'); window.StructuredCahier.setPart('annex');" style="padding:3px 9px; border-radius:6px; border:1px solid #047857; background:#ecfdf5; color:#065f46; font-family:'Cairo',sans-serif; font-size:0.72rem; font-weight:800; cursor:pointer;">توثيق الجزء 4 (الملحق) ←</button>
                        </div>
                    </div>
                    <div class="sc-note142-pills">
                        <div class="sc-note142-pill">
                            <span>الفروض المحروسة — ${esc(nt.activeSemesterLabel || 'الأسدس الحالي')}</span>
                            <strong>${nt.activeSemesterExams !== undefined ? nt.activeSemesterExams : nt.examLogsCount} / ${nt.examsRequiredPerSem}</strong>
                        </div>
                        <div class="sc-note142-pill">
                            <span>حصص التصحيح وتحليل الأخطاء</span>
                            <strong>${window.arCount ? window.arCount(nt.correctionLogsCount, 'session') : nt.correctionLogsCount + ' حصة'}</strong>
                        </div>
                        <div class="sc-note142-pill">
                            <span>الواجبات المنزلية المصححة</span>
                            <strong>${nt.homeworkDoneCount} / ${nt.homeworkCount}</strong>
                        </div>
                        <div class="sc-note142-pill">
                            <span>الدعم التربوي والملحق</span>
                            <strong>${window.arCount ? window.arCount(nt.remedialLogsCount, 'session') : nt.remedialLogsCount + ' حصة'} · ${nt.annexPart4Done} بند</strong>
                        </div>
                    </div>
                    ${renderNote142ExamLedgerHtml(r.examLedger, cls)}
                </div>

                <div class="sc-check-grid">${checksHtml}</div>

                ${parallelGapHtml}

                <div style="border-top:1px solid #e2e8f0; padding-top:14px;">
                    <h4 style="margin:0 0 8px 0; font-size:0.92rem; font-weight:900; color:#1e3a8a;">
                        ✍️ سجل التأشيرات والملاحظات التربوية والإدارية (المذكرة 155)
                    </h4>
                    <div class="sc-visa-form">
                        <div>
                            <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:3px;">الصفة:</label>
                            <select id="scVisaRole" style="width:100%; padding:6px 8px; border-radius:6px; border:1px solid #cbd5e1; font-family:'Cairo',sans-serif; font-size:0.79rem; font-weight:700;">
                                <option value="inspector">السيد المفتش التربوي</option>
                                <option value="director">السيد مدير المؤسسة</option>
                                <option value="censor">السيد الناظر / الحارس العام</option>
                            </select>
                        </div>
                        <div>
                            <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:3px;">اسم المؤشّر (اختياري):</label>
                            <input type="text" id="scVisaOfficer" placeholder="الاسم الكامل..." style="width:100%; padding:6px 8px; border-radius:6px; border:1px solid #cbd5e1; font-family:'Cairo',sans-serif; font-size:0.79rem;" />
                        </div>
                        <div>
                            <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:3px;">تاريخ التأشيرة:</label>
                            <input type="date" id="scVisaDate" value="${esc(todayStr)}" style="width:100%; padding:6px 8px; border-radius:6px; border:1px solid #cbd5e1; font-family:'Cairo',sans-serif; font-size:0.79rem;" />
                        </div>
                        <div style="grid-column: 1 / -1; display:flex; gap:8px; flex-wrap:wrap; align-items:flex-end;">
                            <div style="flex:1; min-width:220px;">
                                <label style="display:block; font-size:0.74rem; font-weight:800; margin-bottom:3px;">الملاحظات والتوجيهات المسجلة:</label>
                                <input type="text" id="scVisaNotes" placeholder="مثال: دفتر نصوص منتظم، احترام التوزيع السنوي وتنويع التمارين..." style="width:100%; padding:7px 10px; border-radius:6px; border:1px solid #cbd5e1; font-family:'Cairo',sans-serif; font-size:0.8rem;" />
                            </div>
                            <button type="button" id="btnAddCahierVisa" onclick="window.StructuredCahier.submitVisaForm()" style="padding:8px 16px; border-radius:7px; border:none; background:#1e3a8a; color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                ✓ حفظ التأشيرة الرسمية
                            </button>
                        </div>
                    </div>
                    <div>${visasListHtml}</div>
                </div>
            </div>
        `;
    }

    let _isRenderingAll = false;

    function populateManualFormFieldsFromCurrentSelection(showToastIfUpdated) {
        const lesson = getActiveLesson();
        if (!lesson) return false;
        if (state.pendingChecks.size > 0) {
            const structuredAxes = buildStructuredAxesFromSelection(lesson, state.pendingChecks);
            const summary = buildSummaryFromStructuredAxes(lesson, structuredAxes, state.lang);

            const numInput = document.getElementById('lessonLogNumber');
            if (numInput) {
                numInput.value = lesson.title;
                if (typeof window.onLessonLogNumberChanged === 'function') {
                    window.onLessonLogNumberChanged(lesson.title);
                }
            }
            const titleHidden = document.getElementById('lessonLogTitle');
            if (titleHidden) titleHidden.value = structuredAxes.map(a => a.title).join(' | ');

            if (typeof window.setLessonLogAxesFields === 'function') {
                window.setLessonLogAxesFields(structuredAxes);
            }
            const summaryEl = document.getElementById('lessonLogSummary');
            if (summaryEl) summaryEl.value = summary;

            if (showToastIfUpdated && typeof window.showAppToast === 'function') {
                window.showAppToast(`✓ تم تعبئة النموذج بـ ${window.arCount ? window.arCount(state.pendingChecks.size, 'item') : state.pendingChecks.size + ' عنصر'} من «${lesson.title}» للمراجعة أو التعديل`, 'success');
            }
            return true;
        }
        // If no items checked yet and lessonLogNumber is empty, prefill lesson title
        const numInput = document.getElementById('lessonLogNumber');
        if (numInput && !String(numInput.value || '').trim()) {
            numInput.value = lesson.title;
            if (typeof window.onLessonLogNumberChanged === 'function') {
                window.onLessonLogNumberChanged(lesson.title);
            }
        }
        return false;
    }

    function renderModeSwitcher() {
        const host = document.getElementById('structuredCahierModeBarHost');
        if (!host) return;

        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const lessons = getStructuredLessonsForTrack(state.levelKey, state.lang, 'lessons');
        let totalItems = 0;
        let doneItems = 0;
        lessons.forEach(l => {
            const c = countLessonCompletedItems(cls, l);
            totalItems += c.total;
            doneItems += c.done;
        });
        const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;
        const massarStats = getMassarSyncStatsForClass(cls);
        const annualSyncState = getOfficialAnnualDistributionSyncState(cls);
        const readiness = computeInspectionReadiness(cls);
        const cahierSummaryForAdmin = getCompletedCahierReportForClass(cls, { includeGuidanceNotes: state.includeGuidanceNotesInAdminReport });
        const pendingCount = state.pendingChecks.size;
        const isManualMode = state.mode === 'manual';

        host.innerHTML = `
            <div class="sc-mode-bar" style="display:flex; flex-direction:column; gap:10px; background:linear-gradient(135deg,#ffffff 0%,#f8fafc 100%); border:1.5px solid #cbd5e1; border-radius:12px; padding:12px 14px; margin-bottom:14px; box-shadow:0 2px 8px rgba(15,23,42,0.04);">
                <!-- Row 1: Unified Direct-Activation Mode Switcher (5 Modes) + Primary Immediate Save Action -->
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding-bottom:10px; border-bottom:1px solid #e2e8f0;">
                    <div class="sc-mode-tabs" role="tablist" aria-label="أنماط العمل في دفتر النصوص" style="display:inline-flex; background:#f1f5f9; padding:4px; border-radius:10px; gap:5px; flex-wrap:wrap; border:1px solid #e2e8f0;">
                        <span class="sc-mode-group-label" style="align-self:center; font-size:0.7rem; font-weight:900; color:#64748b; padding:0 4px 0 2px;">التدوين:</span>
                        <button type="button" id="btnModeSelectorView" onclick="window.StructuredCahier.setMode('selector')" class="sc-mode-tab ${state.mode === 'selector' ? 'is-active is-selector' : ''}" style="display:inline-flex; align-items:center; gap:6px; padding:7px 13px; border-radius:8px; border:none; cursor:pointer; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:800; white-space:nowrap; transition:all 0.15s; background:${state.mode === 'selector' ? '#1e3a8a' : 'transparent'}; color:${state.mode === 'selector' ? '#ffffff' : '#334155'};">
                            <span>⚡ التدوين الهيكلي السريع</span>
                            <span style="padding:1px 7px; border-radius:99px; font-size:0.7rem; font-variant-numeric:tabular-nums; background:${state.mode === 'selector' ? 'rgba(255,255,255,0.22)' : '#e2e8f0'}; color:${state.mode === 'selector' ? '#ffffff' : '#1e3a8a'};">${pendingCount > 0 ? pendingCount + ' محدد' : doneItems + '/' + totalItems}</span>
                        </button>
                        <button type="button" id="btnModeManualView" onclick="window.StructuredCahier.setMode('manual')" class="sc-mode-tab ${isManualMode ? 'is-active is-manual' : ''}" style="display:inline-flex; align-items:center; gap:6px; padding:7px 13px; border-radius:8px; border:none; cursor:pointer; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:800; white-space:nowrap; transition:all 0.15s; background:${isManualMode ? '#4338ca' : 'transparent'}; color:${isManualMode ? '#ffffff' : '#334155'};" title="تفعيل نمط التحرير اليدوي المتقدم و LaTeX بشكل مباشر مع نقل العناصر المحددة آلياً للنموذج">
                            <span>✍️ التحرير اليدوي و LaTeX</span>
                            <span style="padding:1px 7px; border-radius:99px; font-size:0.7rem; font-variant-numeric:tabular-nums; background:${isManualMode ? 'rgba(255,255,255,0.22)' : '#e0e7ff'}; color:${isManualMode ? '#ffffff' : '#4338ca'};">${pendingCount > 0 ? 'تعبئة ' + pendingCount : 'LaTeX'}</span>
                        </button>
                        <span aria-hidden="true" style="width:1px; align-self:stretch; background:#cbd5e1; margin:2px 4px;"></span>
                        <span class="sc-mode-group-label" style="align-self:center; font-size:0.7rem; font-weight:900; color:#64748b; padding:0 4px 0 2px;">التتبع والتفتيش:</span>
                        <button type="button" id="btnModeMatrixView" onclick="window.StructuredCahier.setMode('matrix')" class="sc-mode-tab ${state.mode === 'matrix' ? 'is-active is-matrix' : ''}" style="display:inline-flex; align-items:center; gap:6px; padding:7px 13px; border-radius:8px; border:none; cursor:pointer; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:800; white-space:nowrap; transition:all 0.15s; background:${state.mode === 'matrix' ? '#047857' : 'transparent'}; color:${state.mode === 'matrix' ? '#ffffff' : '#334155'};">
                            <span>📊 الشبكي التفاعلي</span>
                            <span style="padding:1px 7px; border-radius:99px; font-size:0.7rem; font-variant-numeric:tabular-nums; background:${state.mode === 'matrix' ? 'rgba(255,255,255,0.22)' : '#dcfce7'}; color:${state.mode === 'matrix' ? '#ffffff' : '#047857'};">${pct}%</span>
                        </button>
                        <button type="button" id="btnModeBookView" onclick="window.StructuredCahier.setMode('book')" class="sc-mode-tab ${state.mode === 'book' ? 'is-active is-book' : ''}" style="display:inline-flex; align-items:center; gap:6px; padding:7px 13px; border-radius:8px; border:none; cursor:pointer; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:800; white-space:nowrap; transition:all 0.15s; background:${state.mode === 'book' ? '#0f172a' : 'transparent'}; color:${state.mode === 'book' ? '#ffffff' : '#334155'};">
                            <span>📚 الدفتر والبرنامج</span>
                        </button>
                        <button type="button" id="btnModeTimelineView" onclick="window.StructuredCahier.setMode('timeline')" class="sc-mode-tab ${state.mode === 'timeline' ? 'is-active is-timeline' : ''}" style="display:inline-flex; align-items:center; gap:6px; padding:7px 13px; border-radius:8px; border:none; cursor:pointer; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:800; white-space:nowrap; transition:all 0.15s; background:${state.mode === 'timeline' ? '#0f172a' : 'transparent'}; color:${state.mode === 'timeline' ? '#ffffff' : '#334155'};">
                            <span>🗓️ العرض الزمني للمقرر</span>
                            <span style="padding:1px 7px; border-radius:99px; font-size:0.7rem; font-variant-numeric:tabular-nums; background:${state.mode === 'timeline' ? 'rgba(255,255,255,0.22)' : '#dbeafe'}; color:${state.mode === 'timeline' ? '#ffffff' : '#1d4ed8'};">${annualSyncState.completedAxesCount || 0}/${annualSyncState.totalPlannedAxes || 0} محور</span>
                        </button>
                        <button type="button" id="btnModeInspectionView" onclick="window.StructuredCahier.setMode('inspection')" class="sc-mode-tab ${state.mode === 'inspection' ? 'is-active is-inspection' : ''}" style="display:inline-flex; align-items:center; gap:6px; padding:7px 13px; border-radius:8px; border:none; cursor:pointer; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:800; white-space:nowrap; transition:all 0.15s; background:${state.mode === 'inspection' ? '#7c2d12' : 'transparent'}; color:${state.mode === 'inspection' ? '#ffffff' : '#334155'};">
                            <span>🛡️ الجاهزية للتفتيش والتأشيرات</span>
                            <span style="padding:1px 7px; border-radius:99px; font-size:0.7rem; font-variant-numeric:tabular-nums; background:${state.mode === 'inspection' ? 'rgba(255,255,255,0.22)' : readiness.statusBg}; color:${state.mode === 'inspection' ? '#ffffff' : readiness.statusColor};">${readiness.score}%</span>
                        </button>
                    </div>

                    <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                        <button type="button" id="btnDirectSaveCheckedSessionModeBar" onclick="window.StructuredCahier.saveCheckedSessionDirectly()" style="padding:8px 15px; border-radius:8px; border:none; background:linear-gradient(135deg,#059669,#047857); color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.81rem; font-weight:900; cursor:pointer; white-space:nowrap; box-shadow:0 2px 6px rgba(5,150,105,0.22);">
                            ✓ اعتماد وحفظ الحصة فوراً (${isManualMode && pendingCount === 0 ? 'حفظ النموذج' : (pendingCount > 0 ? pendingCount + ' عنصر' : 'حدد العناصر')})
                        </button>
                    </div>
                </div>

                <!-- Row 2: Class Progress, Massar Auto-Sync, Administrative Comprehensive Report Export & Official PDF Print -->
                <div class="sc-mode-meta" style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; font-size:0.75rem; color:#475569; font-weight:700; font-variant-numeric:tabular-nums;">
                    <span style="background:#f8fafc; border:1px solid #e2e8f0; padding:4px 10px; border-radius:7px;">
                            القسم: <strong style="color:#0f172a;">${esc(cls || 'غير محدد')}</strong> · الإنجاز: <strong style="color:#047857;">${doneItems}/${totalItems} (${pct}%)</strong>
                        </span>
                    <details class="sc-export-drawer" ${state.exportDrawerOpen ? 'open' : ''} ontoggle="window.StructuredCahier.setExportDrawerOpen(this.open)" style="flex:1 1 auto; min-width:220px;">
                        <summary style="cursor:pointer; list-style:none; display:inline-flex; align-items:center; gap:6px; background:#f8fafc; border:1px solid #e2e8f0; padding:4px 10px; border-radius:7px; color:#334155; font-weight:800;">📤 تصدير وطباعة (التقرير الإداري · ملف مسار · طباعة الشبكة) <span aria-hidden="true">▾</span></summary>
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-top:8px;">
                            <label style="display:inline-flex; align-items:center; gap:5px; background:#f0f9ff; border:1px solid #bae6fd; padding:4px 9px; border-radius:7px; color:#0369a1; font-weight:800; cursor:pointer;">
                                <input type="checkbox" ${state.massarAutoSync ? 'checked' : ''} onchange="window.StructuredCahier.toggleMassarAutoSync(this.checked)" style="width:14px; height:14px; accent-color:#0284c7; margin:0; cursor:pointer;" />
                                <span title="تجهيز محلي فقط: لا يُرسل أي شيء إلى منصة مسار. استعمل زر «تصدير مسار (CSV)» ثم ارفع الملف يدوياً.">تجهيز تلقائي لملف مسار (${massarStats.syncedLogs}/${window.arCount ? window.arCount(massarStats.totalLogs, 'session') : massarStats.totalLogs} · ${window.arCount ? window.arCount(massarStats.syncedAxes, 'axis') : massarStats.syncedAxes})</span>
                            </label>
                            <label style="display:inline-flex; align-items:center; gap:5px; background:#eff6ff; border:1px solid #bfdbfe; padding:4px 9px; border-radius:7px; color:#1d4ed8; font-weight:800; cursor:pointer;">
                                <input type="checkbox" id="scIncludeGuidanceNotesInAdminReportCheck" ${state.includeGuidanceNotesInAdminReport ? 'checked' : ''} onchange="window.StructuredCahier.toggleIncludeGuidanceNotesInAdminReport(this.checked)" style="width:14px; height:14px; accent-color:#1d4ed8; margin:0; cursor:pointer;" />
                                <span>تضمين الملاحظات التوجيهية بالتقرير الإداري (${cahierSummaryForAdmin.completedAxesCount}/${window.arCount ? window.arCount(cahierSummaryForAdmin.totalPlannedAxes, 'axis') : cahierSummaryForAdmin.totalPlannedAxes + ' محور'} · ${cahierSummaryForAdmin.completedParagraphsCount}/${cahierSummaryForAdmin.totalPlannedParagraphs} فقرة)</span>
                            </label>
                            <button type="button" id="btnExportCahierToAdminReportModeBar" onclick="window.StructuredCahier.exportToAdminComprehensiveReport()" style="padding:5px 11px; border-radius:7px; border:1px solid #1e3a8a; background:#eff6ff; color:#1e3a8a; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:800; cursor:pointer; white-space:nowrap;" title="تصدير قائمة المحاور والفقرات المنجزة في دفتر النصوص مباشرة إلى التقرير الإداري الشامل">
                                📋 تصدير للتقرير الإداري
                            </button>
                            <button type="button" id="btnMassarQuickSyncModeBar" onclick="window.StructuredCahier.syncAndExportToMassar()" style="padding:5px 11px; border-radius:7px; border:1px solid #0284c7; background:#0284c7; color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:800; cursor:pointer; white-space:nowrap;" title="تزامن وتصدير الحصص والمحاور والأنشطة المنجزة في دفتر النصوص إلى منظومة مسار بضغطة زر">
                                📤 تصدير مسار (CSV)
                            </button>
                            <button type="button" onclick="window.StructuredCahier.printStructuredMatrix(false)" style="padding:5px 10px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; color:#0f172a; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                🖨️ طباعة الشبكة: الجزء الحالي
                            </button>
                            <button type="button" onclick="window.StructuredCahier.printStructuredMatrix(true)" style="padding:5px 10px; border-radius:7px; border:1px solid #1e3a8a; background:#1e3a8a; color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                📘 طباعة الشبكة: كل الأجزاء
                            </button>
                        </div>
                    </details>
                </div>
                ${state.part === 'lessons' ? buildDetailedContentNoticeHtml() : ''}
            </div>
        `;
    }

    function applyModeVisibility() {
        const mainLayout = document.querySelector('#lessonLogView .lesson-log-layout');
        const selectorHost = document.getElementById('structuredCahierSelectorHost');
        const matrixHost = document.getElementById('structuredCahierMatrixHost');
        const timelineHost = document.getElementById('structuredCahierTimelineHost');
        const inspectionHost = document.getElementById('structuredCahierInspectionHost');
        if (mainLayout) {
            mainLayout.style.display = (state.mode === 'matrix' || state.mode === 'book' || state.mode === 'timeline' || state.mode === 'inspection') ? 'none' : '';
        }
        if (selectorHost) {
            selectorHost.style.display = state.mode === 'manual' ? 'none' : '';
        }
        if (matrixHost) {
            matrixHost.style.display = state.mode === 'matrix' ? 'block' : 'none';
        }
        if (timelineHost) {
            timelineHost.style.display = state.mode === 'timeline' ? 'block' : 'none';
        }
        if (inspectionHost) {
            inspectionHost.style.display = state.mode === 'inspection' ? 'block' : 'none';
        }
        const bookHost = document.getElementById('structuredCahierBookHost');
        if (bookHost) {
            bookHost.style.display = state.mode === 'book' ? 'block' : 'none';
        }
        applyManualEditorVisibility();
    }

    function applyManualEditorVisibility() {
        const manualWrap = document.getElementById('lessonLogManualAdvancedWrapper');
        if (manualWrap) {
            const shouldShow = state.mode === 'manual' || Boolean(state.showManualEditor);
            manualWrap.style.display = shouldShow ? 'block' : 'none';
        }
    }

    // =========================================================================
    // لوحة «حصة اليوم»: الواجب المطلوب، العناصر الموالية في البرنامج، وما أُنجز في تاريخ الحصة
    // =========================================================================
    function describeCahierItem(p, itemLabel) {
        if (p.detailed) return `${itemLabel}: ${p.title}`;
        if ((p.items || []).length > 1) return `${p.title} — ${itemLabel}`;
        return p.title || itemLabel;
    }

    function buildTodayPanelHtml(cls) {
        if (!cls || state.part !== 'lessons') return '';
        const todayIso = window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA');
        const dateIso = document.getElementById('lessonLogDate')?.value || todayIso;
        const logs = ((window.db && window.db.lessonLogs && window.db.lessonLogs[cls]) || []).filter(Boolean);

        // 1) الواجب المنزلي المطلوب لهذه الحصة (آخر حصة سابقة فيها واجب)
        const prevHw = logs
            .filter(l => l.date && l.date < dateIso && String(l.homework || '').trim())
            .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
        const hwToggleBtn = prevHw ? `<button type="button" class="sc-today-hw-btn${prevHw.homeworkCompleted ? ' is-done' : ''}" onclick="window.StructuredCahier.toggleTodayHomeworkStatus('${escJsAttr(cls)}', '${escJsAttr(prevHw.id)}')">${prevHw.homeworkCompleted ? '✓ صُحّح' : 'تأشير التصحيح'}</button>` : '';
        const hwHtml = prevHw ? `
            <div style="white-space:pre-wrap;">${esc(prevHw.homework)}</div>
            <div class="sc-today-hw-meta">
                <span class="sc-today-muted">من حصة ${esc(prevHw.date)}${prevHw.homeworkDueDate ? ` · للتسليم ${esc(prevHw.homeworkDueDate)}` : ''}</span>
                ${hwToggleBtn}
            </div>
        ` : '<div class="sc-today-muted">لا يوجد واجب مسجل في الحصص السابقة.</div>';

        // 2) العناصر الموالية في الدرس الحالي (قابلة للتحديد مباشرة)
        const lesson = getActiveLesson();
        const nextItems = [];
        if (lesson) {
            (lesson.axes || []).some(ax => (ax.paragraphs || []).some(p => (p.items || []).some((it, idx) => {
                const key = makeItemKey(lesson.id, ax.id, p.id, idx);
                if (!getClassCheckRecord(cls, key)) nextItems.push({ key, label: describeCahierItem(p, it) });
                return nextItems.length >= 4;
            })));
        }
        const allLessonsForNext = getStructuredLessonsForTrack(state.levelKey, state.lang, 'lessons');
        const nextOpenLesson = (!nextItems.length && lesson)
            ? allLessonsForNext.find(l => l.id !== lesson.id && (l.axes || []).some(ax => (ax.paragraphs || []).some(p => (p.items || []).some((_, idx) => !getClassCheckRecord(cls, makeItemKey(l.id, ax.id, p.id, idx))))))
            : null;
        const nextHtml = nextItems.length
            ? nextItems.map(n => {
                const on = state.pendingChecks.has(n.key);
                return `<button type="button" class="sc-today-chip${on ? ' is-on' : ''}" onclick="window.StructuredCahier.togglePendingItem('${escJsAttr(n.key)}')" aria-pressed="${on}"><b>${on ? '✓' : '+'}</b><span>${esc(n.label)}</span></button>`;
            }).join('')
            : `<div class="sc-today-muted">${lesson ? 'اكتملت عناصر هذا الدرس.' : 'لا توجد دروس لهذا المستوى.'}</div>${nextOpenLesson ? `<button type="button" class="sc-today-next-btn" onclick="window.StructuredCahier.selectNextIncompleteLesson()">الانتقال للدرس الموالي: ${esc(nextOpenLesson.title)}</button>` : ''}`;

        // 3) ما أُنجز في تاريخ هذه الحصة + مؤشر الوتيرة السنوية
        const allLessons = getStructuredLessonsForTrack(state.levelKey, state.lang, 'lessons');
        const doneToday = [];
        let total = 0;
        let done = 0;
        allLessons.forEach(l => (l.axes || []).forEach(ax => (ax.paragraphs || []).forEach(p => (p.items || []).forEach((it, idx) => {
            total++;
            const rec = getClassCheckRecord(cls, makeItemKey(l.id, ax.id, p.id, idx));
            if (!rec) return;
            done++;
            if (rec.date === dateIso) doneToday.push(describeCahierItem(p, it));
        }))));
        const doneHtml = doneToday.length
            ? `<ul style="margin:0; padding-inline-start:16px;">${doneToday.slice(0, 5).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${doneToday.length > 5 ? `<div class="sc-today-muted">و${doneToday.length - 5} عناصر أخرى</div>` : ''}`
            : '<div class="sc-today-muted">لم يُسجَّل شيء بعد في هذا التاريخ.</div>';
        let paceHtml = '';
        if (total > 0) {
            try {
                const pace = getAnnualPacing(Math.round((done / total) * 100), dateIso);
                paceHtml = `<div class="sc-today-pace sc-today-pace--${pace.status}">${esc(pace.label)} · إنجاز ${pace.actualPct}% من عناصر البرنامج مقابل ${pace.expectedPct}% متوقعة في الأسبوع ${pace.week}</div>`;
            } catch (e) { paceHtml = ''; }
        }
        const isToday = dateIso === todayIso;
        return `
            <div class="sc-today" aria-label="حصة اليوم">
                <div class="sc-today-box sc-today-box--hw"><h4><span>📌 الواجب المطلوب لهذه الحصة</span></h4>${hwHtml}</div>
                <div class="sc-today-box sc-today-box--next"><h4><span>➡️ التالي في البرنامج</span>${lesson ? `<small>${esc(lesson.title)}</small>` : ''}</h4>${nextHtml}</div>
                <div class="sc-today-box sc-today-box--done"><h4><span>✅ أُنجز ${isToday ? 'اليوم' : `في ${esc(dateIso)}`}</span><small>${doneToday.length}${state.pendingChecks.size ? ` · محدد الآن ${state.pendingChecks.size}` : ''}</small></h4>${doneHtml}</div>
                ${paceHtml}
            </div>`;
    }

    function renderCascadingSelectorPanel() {
        if (!_isRenderingAll) {
            renderModeSwitcher();
        }
        const host = document.getElementById('structuredCahierSelectorHost');
        if (!host) return;

        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackKeys = Object.keys(cur);
        const lessons = getFilteredLessons();
        const activeLesson = getActiveLesson();
        const isFr = state.lang === 'fr';
        const parallelClasses = getParallelClassesForLevel(state.levelKey, cls);
        if (cls && state.parallelTargets.size === 0) state.parallelTargets.add(cls);

        const axesList = activeLesson ? (activeLesson.axes || []) : [];
        const visibleAxes = state.selectedAxisId === 'all'
            ? axesList
            : axesList.filter(a => a.id === state.selectedAxisId);

        // إحصاء الفقرات المحددة حالياً في الجلسة
        const checkedCount = state.pendingChecks.size;

        // حالة المزامنة الفورية مع التوزيع السنوي الوزاري للقسم والدرس الحالي
        const annualSyncState = getOfficialAnnualDistributionSyncState(cls, { includePendingChecks: true });

        // بناء خيارات المسالك
        const trackOptions = trackKeys.map(k => {
            const label = (cur[k] && (cur[k].shortName || cur[k].name)) || k;
            return `<option value="${esc(k)}" ${k === state.levelKey ? 'selected' : ''}>${esc(label)}</option>`;
        }).join('');

        // تحويل صيغ LaTeX داخل نصوص قوائم <select> فقط إلى رموز Unicode مقروءة للمستخدم
        function latexToOptionText(raw) {
            const s = String(raw == null ? '' : raw);
            if (!s.includes('$') && !s.includes('\\')) return s;
            const symMap = {
                '\\forall': '∀', '\\exists': '∃', '\\notin': '∉', '\\infty': '∞',
                '\\int': '∫', '\\sum': '∑', '\\prod': '∏', '\\setminus': '∖',
                '\\cdot': '·', '\\in': '∈', '\\subset': '⊂', '\\subseteq': '⊆',
                '\\cup': '∪', '\\cap': '∩', '\\emptyset': '∅', '\\Rightarrow': '⇒',
                '\\Leftrightarrow': '⇔', '\\to': '→', '\\mapsto': '↦',
                '\\leq': '≤', '\\le': '≤', '\\geq': '≥', '\\ge': '≥',
                '\\neq': '≠', '\\approx': '≈', '\\pm': '±', '\\times': '×', '\\div': '÷',
                '\\circ': '∘', '\\perp': '⊥', '\\parallel': '∥', '\\pi': 'π', '\\Delta': 'Δ',
                '\\alpha': 'α', '\\beta': 'β', '\\theta': 'θ', '\\lambda': 'λ', '\\Omega': 'Ω',
                '\\lim': 'lim', '\\sin': 'sin', '\\cos': 'cos', '\\tan': 'tan', '\\ln': 'ln', '\\exp': 'exp'
            };
            const orderedSymKeys = Object.keys(symMap).sort((a, b) => b.length - a.length);
            const subMap = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
            const supMap = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
            return s.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (_, d1, d2) => {
                let expr = (d1 !== undefined ? d1 : d2)
                    .replace(/\\(?:dfrac|frac)\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '($1)/($2)')
                    .replace(/\\sqrt\s*\[([^\]]+)\]\s*\{([^{}]+)\}/g, '($2)^(1/$1)')
                    .replace(/\\sqrt\s*\{([^{}]+)\}/g, '√($1)')
                    .replace(/\\mathbb\s*\{([A-Z])\}/g, (_, l) => ({ N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', C: 'ℂ', D: '𝔻' }[l] || l))
                    .replace(/\\mathcal\s*\{([^{}]+)\}/g, '$1')
                    .replace(/\\vec\s*\{([^{}]+)\}/g, '$1⃗')
                    .replace(/\\(?:left|right|displaystyle)\b/g, '')
                    .replace(/\\[,;! ]/g, ' ')
                    .replace(/_\{?(\d)\}?/g, (__, d) => subMap[d] || '_' + d)
                    .replace(/\^\{?(\d)\}?/g, (__, d) => supMap[d] || '^' + d);
                orderedSymKeys.forEach(cmd => {
                    expr = expr.split(cmd).join(symMap[cmd]);
                });
                return expr.replace(/\\[a-zA-Z]+/g, m => m.slice(1)).replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
            });
        }

        // بناء خيارات الدروس
        const lessonOptions = lessons.map(ls => {
            const st = countLessonCompletedItems(cls, ls);
            const marker = st.total > 0 && st.done >= st.total
                ? '✓ مكتمل'
                : (st.done > 0 ? `${st.done}/${st.total}` : `0/${st.total}`);
            const adoptedPrefix = ls.isAdoptedCustom ? '✨ ' : '';
            return `<option value="${esc(ls.id)}" ${activeLesson && ls.id === activeLesson.id ? 'selected' : ''}>${adoptedPrefix}${ls.order ? ls.order + '. ' : ''}${esc(latexToOptionText(ls.title))} (${marker})</option>`;
        }).join('');

        // بناء خيارات المحاور
        const axisOptions = [
            `<option value="all" ${state.selectedAxisId === 'all' ? 'selected' : ''}>جميع المحاور (${window.arCount ? window.arCount(axesList.length, 'axis') : axesList.length})</option>`,
            ...axesList.map((ax, idx) => `<option value="${esc(ax.id)}" ${state.selectedAxisId === ax.id ? 'selected' : ''}>${idx + 1}. ${esc(latexToOptionText(ax.title))}</option>`)
        ].join('');

        // بناء خيارات الفقرات (القائمة المنسدلة الخامسة)
        const availableParagraphs = [];
        visibleAxes.forEach(ax => {
            (ax.paragraphs || []).forEach(p => {
                availableParagraphs.push({ axisId: ax.id, axisTitle: ax.title, id: p.id, title: p.title });
            });
        });
        if (state.selectedParagraphId !== 'all' && !availableParagraphs.some(p => p.id === state.selectedParagraphId)) {
            state.selectedParagraphId = 'all';
        }
        const paragraphOptions = [
            `<option value="all" ${state.selectedParagraphId === 'all' ? 'selected' : ''}>جميع الفقرات (${availableParagraphs.length} فقرة)</option>`,
            ...availableParagraphs.map(p => `<option value="${esc(p.id)}" ${state.selectedParagraphId === p.id ? 'selected' : ''}>${esc(latexToOptionText(p.title))}</option>`)
        ].join('');

        // المعطيات البيداغوجية الرسمية للدرس (التوجيهات التربوية 2007 + المذكرة 142-08)
        const officialMeta = getLessonOfficialMeta(state.levelKey, activeLesson, cls);
        const lessonCompletion = activeLesson ? countLessonCompletedItems(cls, activeLesson) : { total: 0, done: 0 };
        const lessonPct = lessonCompletion.total > 0 ? Math.round((lessonCompletion.done / lessonCompletion.total) * 100) : 0;

        // بناء شجرة المحاور والفقرات وعناصر الإنجاز بوضع العلامة + السحب والإفلات (Drag & Drop) + شارة المزامنة التلقائية مع التوزيع السنوي
        const selectorSearchQ = String(state.selectorSearch || '').trim().toLowerCase();
        let treeHtml = '';
        if (!activeLesson) {
            treeHtml = `<div style="padding:24px; text-align:center; color:#64748b; font-size:0.84rem; font-weight:700;">لا توجد دروس مبرمجة في هذا القسم حالياً.</div>`;
        } else {
            treeHtml = visibleAxes.map((ax, axIdx) => {
                const baseParas = state.selectedParagraphId === 'all'
                    ? (ax.paragraphs || [])
                    : (ax.paragraphs || []).filter(p => p.id === state.selectedParagraphId);
                const filteredParas = selectorSearchQ
                    ? baseParas.filter(p => {
                        const hay = `${ax.title || ''} ${p.title || ''} ${(p.items || []).join(' ')}`.toLowerCase();
                        return hay.includes(selectorSearchQ);
                    })
                    : baseParas;
                if (filteredParas.length === 0) return '';

                // حساب حالة التحديد للمحور وحالته المباشرة في التوزيع السنوي الوزاري
                const axItemKeys = [];
                (ax.paragraphs || []).forEach(p => {
                    (p.items || []).forEach((_, iIdx) => axItemKeys.push(makeItemKey(activeLesson.id, ax.id, p.id, iIdx)));
                });
                const axSelectedCount = axItemKeys.filter(k => state.pendingChecks.has(k)).length;
                const axDoneCount = axItemKeys.filter(k => cls && getClassCheckRecord(cls, k)).length;
                const axLiveCombinedCount = axItemKeys.filter(k => state.pendingChecks.has(k) || (cls && getClassCheckRecord(cls, k))).length;
                const allAxSelected = axItemKeys.length > 0 && axSelectedCount === axItemKeys.length;
                const axAnnualSyncInfo = annualSyncState.axesStatusMap[`${activeLesson.id}::${ax.id}`] || null;
                const axLivePct = axItemKeys.length > 0 ? Math.round((axLiveCombinedCount / axItemKeys.length) * 100) : 0;
                const axIsAnnualDone = axItemKeys.length > 0 && axLiveCombinedCount >= axItemKeys.length;
                const axIsAnnualInProgress = axLiveCombinedCount > 0 && !axIsAnnualDone;
                const axAnnualBadgeText = axIsAnnualDone
                    ? '✓ مكتمل في التوزيع السنوي الوزاري'
                    : (axIsAnnualInProgress
                        ? `⏳ قيد الإنجاز في التوزيع السنوي (${axLivePct}%)`
                        : `📅 مبرمج في التوزيع السنوي${axAnnualSyncInfo && axAnnualSyncInfo.proposedStartWeek ? ` (أ${axAnnualSyncInfo.proposedStartWeek}–أ${axAnnualSyncInfo.proposedEndWeek})` : ''}`);
                const axAnnualBadgeBg = axIsAnnualDone ? '#dcfce7' : (axIsAnnualInProgress ? '#dbeafe' : '#ffffff');
                const axAnnualBadgeColor = axIsAnnualDone ? '#166534' : (axIsAnnualInProgress ? '#1e40af' : '#475569');
                const axAnnualBadgeBorder = axIsAnnualDone ? '#86efac' : (axIsAnnualInProgress ? '#93c5fd' : '#cbd5e1');

                const parasHtml = filteredParas.map(p => {
                    const pKeys = (p.items || []).map((_, iIdx) => makeItemKey(activeLesson.id, ax.id, p.id, iIdx));
                    const pSelectedCount = pKeys.filter(k => state.pendingChecks.has(k)).length;
                    const pDoneCount = pKeys.filter(k => cls && getClassCheckRecord(cls, k)).length;
                    const pLiveCombinedCount = pKeys.filter(k => state.pendingChecks.has(k) || (cls && getClassCheckRecord(cls, k))).length;
                    const allPSelected = pKeys.length > 0 && pSelectedCount === pKeys.length;
                    const pIsAnnualDone = pKeys.length > 0 && pLiveCombinedCount >= pKeys.length;
                    const pIsAnnualInProgress = pLiveCombinedCount > 0 && !pIsAnnualDone;
                    const pAnnualBadgeText = pIsAnnualDone
                        ? '✓ فقرة منجزة في التوزيع السنوي'
                        : (pIsAnnualInProgress ? `⏳ قيد الإنجاز (${pLiveCombinedCount}/${pKeys.length})` : '○ مبرمجة في التوزيع السنوي');
                    const customInputId = `scCustomItem_${activeLesson.id}_${ax.id}_${p.id}`.replace(/[^a-zA-Z0-9_-]/g, '_');

                    const itemsHtml = (p.items || []).map((itemLabel, iIdx) => {
                        const key = makeItemKey(activeLesson.id, ax.id, p.id, iIdx);
                        const isChecked = state.pendingChecks.has(key);
                        const prevRec = cls ? getClassCheckRecord(cls, key) : null;

                        const bg = isChecked
                            ? '#ecfdf5'
                            : (prevRec ? '#f8fafc' : '#ffffff');
                        const border = isChecked
                            ? '#059669'
                            : (prevRec ? '#cbd5e1' : '#e2e8f0');
                        const textColor = isChecked
                            ? '#065f46'
                            : (prevRec ? '#64748b' : '#0f172a');

                        return `
                            <label class="sc-item-chip ${isChecked ? 'sc-item-chip--checked' : (prevRec ? 'sc-item-chip--done' : '')}" style="display:inline-flex; align-items:center; gap:7px; padding:7px 11px; min-height:36px; border-radius:8px; border:1.5px solid ${border}; background:${bg}; color:${textColor}; cursor:pointer; font-size:0.81rem; font-weight:700; transition:background 0.15s, border-color 0.15s; user-select:none;">
                                <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="window.StructuredCahier.togglePendingItem('${escJsAttr(key)}')" style="width:16px; height:16px; accent-color:#059669; cursor:pointer; margin:0; flex-shrink:0;" />
                                <span dir="${isFr ? 'ltr' : 'rtl'}" style="${prevRec && !isChecked ? 'text-decoration:line-through; opacity:0.85;' : ''}">${esc(itemLabel)}</span>
                                ${prevRec ? `<span class="sc-item-date-badge" style="font-size:0.69rem; color:#047857; font-weight:800; font-variant-numeric:tabular-nums;">✓ ${esc(formatShortDate(prevRec.date))}</span>` : ''}
                            </label>
                        `;
                    }).join('');

                    const guidanceNoteText = getParagraphGuidanceNote(state.levelKey, activeLesson, ax, p);

                    return `
                        <div class="sc-para-block" draggable="true"
                             data-drag-type="paragraph"
                             data-lesson-id="${esc(activeLesson.id)}"
                             data-axis-id="${esc(ax.id)}"
                             data-para-id="${esc(p.id)}"
                             data-annual-para-status="${pIsAnnualDone ? 'completed' : (pIsAnnualInProgress ? 'in_progress' : 'pending')}"
                             ondragstart="window.StructuredCahier.onParagraphDragStart(event, '${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}')"
                             ondragover="window.StructuredCahier.onParagraphDragOver(event)"
                             ondrop="window.StructuredCahier.onParagraphDrop(event, '${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}')"
                             style="padding:10px 12px; border-top:1px solid #f1f5f9;">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                                <div style="display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                    <span style="cursor:grab; color:#059669; font-size:0.9rem; user-select:none;" title="اسحب الفقرة لإعادة ترتيبها داخل المحور">⠿</span>
                                    <label class="sc-para-label" style="display:inline-flex; align-items:center; gap:8px; cursor:pointer; font-size:0.85rem; font-weight:800; color:#047857;">
                                        <input type="checkbox" ${allPSelected ? 'checked' : ''} onchange="window.StructuredCahier.toggleParagraphItems('${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}', this.checked)" style="width:16px; height:16px; accent-color:#047857; cursor:pointer; margin:0;" />
                                        <span dir="${isFr ? 'ltr' : 'rtl'}" style="text-decoration:underline; text-underline-offset:4px;">${esc(p.title)}</span>
                                    </label>
                                    <span style="font-size:0.69rem; font-weight:800; padding:2px 7px; border-radius:5px; background:${pIsAnnualDone ? '#dcfce7' : (pIsAnnualInProgress ? '#dbeafe' : '#f1f5f9')}; color:${pIsAnnualDone ? '#166534' : (pIsAnnualInProgress ? '#1e40af' : '#64748b')}; border:1px solid ${pIsAnnualDone ? '#86efac' : (pIsAnnualInProgress ? '#93c5fd' : '#e2e8f0')};">
                                        ${esc(pAnnualBadgeText)}
                                    </span>
                                    <div style="display:inline-flex; gap:2px;">
                                        <button type="button" onclick="window.StructuredCahier.moveParagraphStep('${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}', -1)" title="تحريك الفقرة لأعلى" style="padding:1px 5px; border-radius:4px; border:1px solid #a7f3d0; background:#f0fdf4; color:#047857; font-size:0.68rem; font-weight:800; cursor:pointer;">↑</button>
                                        <button type="button" onclick="window.StructuredCahier.moveParagraphStep('${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}', 1)" title="تحريك الفقرة لأسفل" style="padding:1px 5px; border-radius:4px; border:1px solid #a7f3d0; background:#f0fdf4; color:#047857; font-size:0.68rem; font-weight:800; cursor:pointer;">↓</button>
                                    </div>
                                </div>
                                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                    <span style="font-size:0.72rem; color:#64748b; font-weight:700; font-variant-numeric:tabular-nums;">
                                        ${pSelectedCount > 0 ? `مختار: ${pSelectedCount}/${pKeys.length}` : ''}
                                        ${pSelectedCount > 0 && pDoneCount > 0 ? ' · ' : ''}
                                        ${pDoneCount > 0 ? `منجز سابقاً: ${pDoneCount}/${pKeys.length}` : ''}
                                    </span>
                                    <div style="display:inline-flex; align-items:center; gap:4px;">
                                        <input type="text" id="${esc(customInputId)}" placeholder="${isFr ? '+ Ex. 4 p.38...' : '+ تمرين 4 ص 38...'}" onkeydown="if(event.key==='Enter'){event.preventDefault();window.StructuredCahier.addCustomItemFromInput('${escJsAttr(activeLesson.id)}','${escJsAttr(ax.id)}','${escJsAttr(p.id)}','${escJsAttr(customInputId)}');}" class="sc-custom-input" style="width:128px; padding:3px 7px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.72rem; color:#0f172a;" />
                                        <button type="button" onclick="window.StructuredCahier.addCustomItemFromInput('${escJsAttr(activeLesson.id)}','${escJsAttr(ax.id)}','${escJsAttr(p.id)}','${escJsAttr(customInputId)}')" title="إضافة عنصر أو تمرين مخصص لهذه الفقرة وتحديده فوراً" class="sc-custom-add-btn" style="padding:3px 8px; border-radius:6px; border:1px solid #a7f3d0; background:#ecfdf5; color:#047857; font-family:'Cairo',sans-serif; font-size:0.72rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                            + إضافة
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div style="display:flex; flex-wrap:wrap; gap:7px; padding-right:22px;">
                                ${itemsHtml}
                            </div>
                            <div style="display:flex; align-items:center; gap:6px; margin-top:7px; padding-right:22px; flex-wrap:wrap;">
                                <span style="font-size:0.71rem; font-weight:800; color:#475569; white-space:nowrap;">الملاحظة التوجيهية للفقرة:</span>
                                <input type="text" value="${esc(guidanceNoteText)}" onchange="window.StructuredCahier.updateParagraphGuidanceNote('${escJsAttr(activeLesson.id)}','${escJsAttr(ax.id)}','${escJsAttr(p.id)}',this.value)" placeholder="ملاحظة توجيهية بيداغوجية لهذه الفقرة..." class="sc-guidance-input" style="flex:1; min-width:210px; padding:3px 8px; border-radius:6px; border:1px dashed #cbd5e1; background:#f8fafc; font-family:'Cairo',sans-serif; font-size:0.72rem; color:#334155;" />
                            </div>
                        </div>
                    `;
                }).join('');

                return `
                    <div class="sc-axis-card" draggable="true"
                         data-drag-type="axis"
                         data-lesson-id="${esc(activeLesson.id)}"
                         data-axis-id="${esc(ax.id)}"
                         data-annual-axis-status="${axIsAnnualDone ? 'completed' : (axIsAnnualInProgress ? 'in_progress' : 'pending')}"
                         ondragstart="window.StructuredCahier.onAxisDragStart(event, '${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}')"
                         ondragover="window.StructuredCahier.onAxisDragOver(event)"
                         ondrop="window.StructuredCahier.onAxisDrop(event, '${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}')"
                         style="background:#ffffff; border:1px solid #e2e8f0; border-radius:10px; overflow:hidden; margin-bottom:10px;">
                        <div class="sc-axis-header" style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; padding:10px 14px; background:#fef2f2; border-bottom:1px solid #fecaca;">
                            <div style="display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                <span style="cursor:grab; color:#991b1b; font-size:1rem; user-select:none;" title="اسحب المحور لإعادة ترتيب تسلسل الدرس">⠿</span>
                                <label style="display:inline-flex; align-items:center; gap:8px; cursor:pointer; font-size:0.9rem; font-weight:900; color:#991b1b;">
                                    <input type="checkbox" ${allAxSelected ? 'checked' : ''} onchange="window.StructuredCahier.toggleAxisItems('${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}', this.checked)" style="width:17px; height:17px; accent-color:#991b1b; cursor:pointer; margin:0;" />
                                    <span dir="${isFr ? 'ltr' : 'rtl'}">${axIdx + 1}. ${esc(ax.title)}</span>
                                </label>
                                <span class="axis-annual-sync-badge" style="font-size:0.71rem; font-weight:900; padding:2px 8px; border-radius:6px; background:${axAnnualBadgeBg}; color:${axAnnualBadgeColor}; border:1px solid ${axAnnualBadgeBorder}; font-variant-numeric:tabular-nums;">
                                    ${esc(axAnnualBadgeText)}
                                </span>
                                <div style="display:inline-flex; gap:3px;">
                                    <button type="button" onclick="window.StructuredCahier.moveAxisStep('${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}', -1)" title="تحريك المحور لأعلى" style="padding:1px 6px; border-radius:4px; border:1px solid #fca5a5; background:#ffffff; color:#991b1b; font-size:0.7rem; font-weight:800; cursor:pointer;">↑</button>
                                    <button type="button" onclick="window.StructuredCahier.moveAxisStep('${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}', 1)" title="تحريك المحور لأسفل" style="padding:1px 6px; border-radius:4px; border:1px solid #fca5a5; background:#ffffff; color:#991b1b; font-size:0.7rem; font-weight:800; cursor:pointer;">↓</button>
                                </div>
                            </div>
                            <div style="display:flex; align-items:center; gap:10px; font-size:0.73rem; font-weight:800; color:#7f1d1d; font-variant-numeric:tabular-nums;">
                                <span>منجز: ${axLiveCombinedCount}/${axItemKeys.length}</span>
                                <button type="button" onclick="window.StructuredCahier.selectRemainingInAxis('${escJsAttr(activeLesson.id)}', '${escJsAttr(ax.id)}')" class="sc-remaining-btn" style="padding:3px 9px; border-radius:6px; border:1px solid #fca5a5; background:#ffffff; color:#991b1b; font-family:'Cairo',sans-serif; font-size:0.72rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                    تحديد المتبقي غير المنجز
                                </button>
                            </div>
                        </div>
                        <div>${parasHtml}</div>
                    </div>
                `;
            }).join('');
        }

        // شريط التأطير البيداغوجي الرسمي والمزامنة التلقائية مع التوزيع السنوي الوزاري (التوجيهات التربوية 2007 + المذكرة 142-08 + المذكرة 155)
        const hoursPct = officialMeta.plannedHours > 0 ? Math.min(100, Math.round((officialMeta.loggedHours / officialMeta.plannedHours) * 100)) : 0;
        const hoursBadgeColor = officialMeta.loggedHours > officialMeta.plannedHours ? '#b45309' : (hoursPct >= 80 ? '#047857' : '#1e40af');
        const pedagogicalReferenceStripHtml = (state.part === 'lessons' && activeLesson) ? `
            <div class="sc-ref-strip" style="background:#ffffff; border:1px solid #cbd5e1; border-right:4px solid #1e3a8a; border-radius:9px; padding:10px 13px; margin-bottom:12px;">
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; font-size:0.76rem; color:#334155; font-weight:700; font-variant-numeric:tabular-nums; margin-bottom:6px;">
                    <span>الغلاف الزمني الرسمي للدرس: <strong style="color:${hoursBadgeColor};">${officialMeta.loggedHours} س منجزة / ${officialMeta.plannedHours} س مقررة (${hoursPct}%)</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>تقدم فقرات الدرس: <strong style="color:#047857;">${lessonCompletion.done}/${lessonCompletion.total} (${lessonPct}%)</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>المعامل والحصص: <strong style="color:#1e3a8a;">معامل ${officialMeta.coefficient} (${officialMeta.weeklyHours} س/أسبوع)</strong></span>
                    <span aria-hidden="true">·</span>
                    <span>المذكرة 142-08: <strong style="color:#b45309;">${esc(officialMeta.examTarget)}</strong></span>
                    <span aria-hidden="true">·</span>
                    <span style="color:#047857; font-weight:800;">🔄 متزامن تلقائياً مع التوزيع السنوي الوزاري (${annualSyncState.completedAxesCount}/${window.arCount ? window.arCount(annualSyncState.totalPlannedAxes, 'axis') : annualSyncState.totalPlannedAxes + ' محور'} منجز)</span>
                </div>
                <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:6px;">
                    <div style="height:5px; background:#e2e8f0; border-radius:99px; overflow:hidden;" title="تقدم فقرات الدرس (${lessonPct}%)"><div style="width:${lessonPct}%; height:100%; background:#059669;"></div></div>
                    <div style="height:5px; background:#e2e8f0; border-radius:99px; overflow:hidden;" title="استهلاك الغلاف الزمني (${hoursPct}%)"><div style="width:${hoursPct}%; height:100%; background:${hoursBadgeColor};"></div></div>
                </div>
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:0.74rem; color:#475569; line-height:1.45;">
                    <div>
                        ${(activeLesson.detailed && Array.isArray(activeLesson.capacities) && activeLesson.capacities.length) ? `
                            <strong style="color:#0f172a;">القدرات المنتظرة${activeLesson.weeksLabel ? ` (الأسابيع ${esc(activeLesson.weeksLabel)})` : ''}:</strong>
                            <ul class="sc-detailed-capacities" style="margin:3px 0 0 0; padding-inline-start:18px;">${activeLesson.capacities.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
                        ` : `<strong style="color:#0f172a;">الكفاية التربوية المستهدفة (التوجيهات التربوية 2007):</strong> ${esc(officialMeta.competency)}`}
                    </div>
                    <div style="display:inline-flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <span style="background:#f8fafc; border:1px solid #cbd5e1; color:#1e3a8a; padding:2px 8px; border-radius:6px; font-size:0.71rem; font-weight:800; font-variant-numeric:tabular-nums;" title="توزيع المستويات المهارية وفق المذكرة 142-08">
                            🎯 ${esc(officialMeta.taxonomySummary)}
                        </span>
                        ${activeLesson.isAdoptedCustom ? `
                            <span style="background:#f0fdf4; border:1px solid #86efac; color:#166534; padding:2px 8px; border-radius:6px; font-size:0.71rem; font-weight:900;">
                                ✨ درس مستورد/معتمد آلياً
                            </span>
                            <button type="button" onclick="window.StructuredCahier.removeOrRestoreAdoptedLesson('${escJsAttr(activeLesson.id)}')" style="padding:2px 8px; border-radius:6px; border:1px solid #fca5a5; background:#fef2f2; color:#b91c1c; font-family:'Cairo',sans-serif; font-size:0.71rem; font-weight:800; cursor:pointer;" title="استعادة الهيكلة الرسمية الأصلية للدرس أو حذف الدرس المستورد">
                                استعادة الأصل / حذف المستورد ↺
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        ` : (state.part === 'exams' ? `
            <div class="sc-exam-142-banner" style="background:#fffbeb; border:1px solid #fde68a; border-right:4px solid #d97706; border-radius:9px; padding:9px 13px; margin-bottom:12px; font-size:0.76rem; color:#78350f;">
                <div style="font-weight:900; margin-bottom:3px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px;">
                    <span>📋 ضوابط المراقبة المستمرة — ${esc(officialMeta.trackName)} (المذكرة 142-08)</span>
                    <span style="background:#ffffff; border:1px solid #fcd34d; color:#92400e; padding:1px 8px; border-radius:6px; font-size:0.72rem; font-variant-numeric:tabular-nums;">${window.arCount ? window.arCount(officialMeta.examsPerSemester, 'exam') : officialMeta.examsPerSemester + ' فروض'}/دورة · مدة الفرض: ${officialMeta.examDurationHours} س · وزن الفروض المحروسة: 100% + فروض منزلية تكوينية</span>
                </div>
                <div style="font-weight:700; color:#92400e; line-height:1.45;">
                    إلزامية التوثيق (مذكرة 142-08 ص 1 ومذكرة 155): تدوين مواضيع الفروض المحروسة والمنزلية وسلاليم التنقيط وتواريخ الإجراء والتصحيح وتقارير النتائج في دفتر النصوص · <strong>${esc(officialMeta.taxonomySummary)}</strong>.
                </div>
            </div>
        ` : '');

        // شريط الأقسام المتوازية + تنبيه الفوارق الذكي
        const parallelGapData = parallelClasses.length > 1 ? getParallelClassComparison(state.levelKey, cls) : null;
        const activeGapInfo = parallelGapData && parallelGapData.classes.find(c => c.className === cls);
        const parallelClassesHtml = parallelClasses.length > 1 ? `
            <div class="sc-parallel-bar" style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding:8px 12px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:10px;">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <span style="font-size:0.77rem; font-weight:800; color:#334155;">تطبيق الحصة على الأقسام:</span>
                    ${parallelClasses.map(cName => {
                        const checked = state.parallelTargets.has(cName);
                        return `
                            <label style="display:inline-flex; align-items:center; gap:5px; padding:4px 10px; border-radius:6px; border:1px solid ${checked ? '#2563eb' : '#cbd5e1'}; background:${checked ? '#eff6ff' : '#ffffff'}; color:${checked ? '#1d4ed8' : '#334155'}; font-size:0.76rem; font-weight:800; cursor:pointer;">
                                <input type="checkbox" ${checked ? 'checked' : ''} onchange="window.StructuredCahier.toggleParallelTarget('${escJsAttr(cName)}')" style="accent-color:#2563eb; margin:0; cursor:pointer;" />
                                <span>${esc(cName)}</span>
                            </label>
                        `;
                    }).join('')}
                </div>
                ${activeGapInfo && activeGapInfo.gapCount > 0 ? `
                    <button type="button" onclick="window.StructuredCahier.syncMissingFromLeader('${escJsAttr(cls)}', '${escJsAttr(parallelGapData.leaderClass)}')" style="padding:4px 10px; border-radius:6px; border:1px solid #d97706; background:#fffbeb; color:#92400e; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                        ⚡ استدراك ${activeGapInfo.gapCount} عنصراً متأخراً عن «${esc(parallelGapData.leaderClass)}»
                    </button>
                ` : ''}
            </div>
        ` : '';

        const massarStats = getMassarSyncStatsForClass(cls);
        const cahierSummaryForAdmin = getCompletedCahierReportForClass(cls, { includeGuidanceNotes: state.includeGuidanceNotesInAdminReport });

        host.innerHTML = `
            <div class="sc-panel" style="background:#f8fafc; border:1.5px solid #cbd5e1; border-radius:12px; padding:14px; margin-bottom:14px;">
                ${buildTodayPanelHtml(cls)}
                <!-- Header row: Part selector + Add New Lesson Dropdown Button + Language toggle -->
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding-bottom:10px; margin-bottom:12px; border-bottom:1px solid #e2e8f0;">
                    <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                        <span style="font-size:0.9rem; font-weight:900; color:#0f172a;">الاختيار الهيكلي للدرس والمحاور والفقرات (بدون كتابة)</span>
                        <button type="button" id="btnAddNewOfficialLessonSelector" onclick="window.StructuredCahier.toggleNewLessonDropdown(event, 'selector')" style="padding:5px 12px; border-radius:7px; border:1px solid #047857; background:#059669; color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.78rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            + إضافة درس جديد ▾
                        </button>
                        <button type="button" id="btnImportAndExtractLessonSelector" onclick="window.openHandwrittenCameraScannerModal && window.openHandwrittenCameraScannerModal('lesson_plan', document.getElementById('lessonLogClassSelect') ? document.getElementById('lessonLogClassSelect').value : '')" style="padding:5px 12px; border-radius:7px; border:1px solid #0f766e; background:linear-gradient(135deg,#0d9488,#0f766e); color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.78rem; font-weight:800; cursor:pointer; white-space:nowrap; box-shadow:0 2px 6px rgba(13,148,136,0.22);" title="استيراد درس (ملف نصي/LaTeX/Markdown أو نص ملصق أو صورة بالكاميرا) مع معاينة تفاعلية للمحاور والفقرات والعناصر الديداكتيكية واعتماده في دفتر النصوص">
                            📥 استيراد درس ومعاينة المحاور والفقرات آلياً ✨
                        </button>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <div style="display:inline-flex; background:#e2e8f0; padding:3px; border-radius:8px; gap:2px;">
                            <button type="button" onclick="window.StructuredCahier.setLang('ar')" style="padding:4px 11px; border-radius:6px; border:none; font-family:'Cairo',sans-serif; font-size:0.75rem; font-weight:800; cursor:pointer; background:${state.lang === 'ar' ? '#ffffff' : 'transparent'}; color:${state.lang === 'ar' ? '#0f172a' : '#475569'};">العربية</button>
                            <button type="button" onclick="window.StructuredCahier.setLang('fr')" style="padding:4px 11px; border-radius:6px; border:none; font-family:'Cairo',sans-serif; font-size:0.75rem; font-weight:800; cursor:pointer; background:${state.lang === 'fr' ? '#ffffff' : 'transparent'}; color:${state.lang === 'fr' ? '#0f172a' : '#475569'};">BIOF (Français)</button>
                        </div>
                    </div>
                </div>

                ${(state.showNewLessonDropdown && state.newLessonDropdownAnchor === 'selector') ? buildOfficialNewLessonDropdownHtml('selector') : ''}

                <!-- 4-Part Official Cahier Tabs (Note 155) -->
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:12px;">
                    ${[
                        { id: 'lessons', label: 'الجزء 2: الدروس والمحاور' },
                        { id: 'startup', label: 'الجزء 1: انطلاق السنة والتشخيصي' },
                        { id: 'exams', label: 'الجزء 3: المراقبة المستمرة (مذكرة 142-08)' },
                        { id: 'annex', label: 'الجزء 4: الملحق والدعم والأنشطة' }
                    ].map(tab => {
                        const partLessons = getStructuredLessonsForTrack(state.levelKey, state.lang, tab.id);
                        let pDone = 0, pTot = 0;
                        partLessons.forEach(pl => {
                            const c = countLessonCompletedItems(cls, pl);
                            pDone += c.done;
                            pTot += c.total;
                        });
                        const isActiveTab = state.part === tab.id;
                        return `
                        <button type="button" onclick="window.StructuredCahier.setPart('${tab.id}')" style="display:inline-flex; align-items:center; gap:6px; padding:6px 12px; border-radius:7px; border:1px solid ${isActiveTab ? '#1d4ed8' : '#cbd5e1'}; background:${isActiveTab ? '#eff6ff' : '#ffffff'}; color:${isActiveTab ? '#1d4ed8' : '#475569'}; font-family:'Cairo',sans-serif; font-size:0.77rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            <span>${window.escapeHtml(tab.label)}</span>
                            <span style="padding:1px 6px; border-radius:5px; font-size:0.69rem; font-variant-numeric:tabular-nums; background:${isActiveTab ? '#dbeafe' : '#f1f5f9'}; color:${pDone > 0 ? '#047857' : '#64748b'};">${pDone}/${pTot}</span>
                        </button>
                        `;
                    }).join('')}
                </div>

                <!-- 5 Cascading Dropdowns Row -->
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px; margin-bottom:12px;">
                    ${state.part === 'lessons' ? `
                        <div>
                            <label style="display:block; font-size:0.76rem; font-weight:800; color:#334155; margin-bottom:4px;">1. المسلك والمستوى:</label>
                            <select onchange="window.StructuredCahier.setLevel(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.82rem; font-weight:700; color:#0f172a;">
                                ${trackOptions}
                            </select>
                        </div>
                        <div>
                            <label style="display:block; font-size:0.76rem; font-weight:800; color:#334155; margin-bottom:4px;">2. الأسدس (الدورة):</label>
                            <select onchange="window.StructuredCahier.setSemester(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.82rem; font-weight:700; color:#0f172a;">
                                <option value="s1" ${state.semester === 's1' ? 'selected' : ''}>الأسدس الأول</option>
                                <option value="s2" ${state.semester === 's2' ? 'selected' : ''}>الأسدس الثاني</option>
                                <option value="all" ${state.semester === 'all' ? 'selected' : ''}>جميع دروس السنة</option>
                            </select>
                        </div>
                    ` : ''}
                    <div>
                        <label style="display:block; font-size:0.76rem; font-weight:800; color:#991b1b; margin-bottom:4px;">${state.part === 'lessons' ? '3. اختيار الدرس:' : 'اختيار الموضوع:'}</label>
                        <select onchange="window.StructuredCahier.setLesson(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1.5px solid #fca5a5; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.83rem; font-weight:800; color:#0f172a;">
                            ${lessonOptions}
                        </select>
                    </div>
                    <div>
                        <label style="display:block; font-size:0.76rem; font-weight:800; color:#047857; margin-bottom:4px;">${state.part === 'lessons' ? '4. اختيار المحور:' : 'تصفية المحور:'}</label>
                        <select onchange="window.StructuredCahier.setAxis(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1.5px solid #6ee7b7; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.82rem; font-weight:700; color:#0f172a;">
                            ${axisOptions}
                        </select>
                    </div>
                    <div>
                        <label style="display:block; font-size:0.76rem; font-weight:800; color:#1d4ed8; margin-bottom:4px;">${state.part === 'lessons' ? '5. اختيار الفقرة:' : 'تصفية الفقرة:'}</label>
                        <select onchange="window.StructuredCahier.setParagraph(this.value)" style="width:100%; padding:8px 10px; border-radius:8px; border:1.5px solid #93c5fd; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.82rem; font-weight:700; color:#0f172a;">
                            ${paragraphOptions}
                        </select>
                    </div>
                </div>

                ${pedagogicalReferenceStripHtml}

                <!-- Quick Selection Toolbar -->
                <div class="sc-quick-toolbar" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:10px; padding:7px 10px; background:#ffffff; border:1px solid #e2e8f0; border-radius:8px;">
                    <div style="font-size:0.78rem; font-weight:800; color:#334155; font-variant-numeric:tabular-nums;">
                        ضع علامة (✓) على الفقرات وعناصر الإنجاز المقررة في هذه الحصة (أو اسحب ⠿ لإعادة ترتيب المحاور والفقرات) —
                        <span style="color:${checkedCount > 0 ? '#059669' : '#64748b'};">المحدد حالياً: ${window.arCount ? window.arCount(checkedCount, 'item') : checkedCount + ' عنصر'}</span>
                    </div>
                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                        <input type="search" id="scSelectorTreeSearch" value="${esc(state.selectorSearch || '')}" oninput="window.StructuredCahier.setSelectorSearch(this.value)" placeholder="تصفية سريعة للفقرات والعناصر..." style="padding:4px 9px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; font-family:'Cairo',sans-serif; font-size:0.75rem; min-width:175px;" />
                        <button type="button" onclick="window.StructuredCahier.selectNextPendingBatch()" style="padding:5px 10px; border-radius:6px; border:1px solid #86efac; background:#f0fdf4; color:#15803d; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            اقتراح الفقرة الموالية تلقائياً
                        </button>
                        ${activeLesson ? `
                            <button type="button" onclick="window.StructuredCahier.resetLessonCustomOrder('${escJsAttr(activeLesson.id)}')" style="padding:5px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#ffffff; color:#475569; font-family:'Cairo',sans-serif; font-size:0.73rem; font-weight:700; cursor:pointer; white-space:nowrap;">
                                استعادة ترتيب المحاور ↺
                            </button>
                        ` : ''}
                        <button type="button" onclick="window.StructuredCahier.clearPendingChecks()" style="padding:5px 10px; border-radius:6px; border:1px solid #cbd5e1; background:#f8fafc; color:#475569; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:700; cursor:pointer; white-space:nowrap;">
                            مسح العلامات
                        </button>
                    </div>
                </div>

                <!-- Interactive 3-Level Checklist Tree (Axis -> Paragraph -> Didactic Items) -->
                <div style="max-height:420px; overflow-y:auto; padding-left:4px; margin-bottom:12px;">
                    ${treeHtml || `<div style="padding:20px; text-align:center; color:#64748b; font-size:0.82rem; font-weight:700;">لا توجد فقرات أو عناصر تطابق عبارة البحث «${esc(state.selectorSearch)}».</div>`}
                </div>

                <!-- Zero-Typing Homework & Observation Presets -->
                <div class="sc-quick-presets" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-bottom:12px;">
                    <div>
                        <label style="display:block; font-size:0.75rem; font-weight:800; color:#92400e; margin-bottom:4px;">الواجب المنزلي (اختيار سريع بدون كتابة):</label>
                        <select id="scQuickHomeworkSelect" onchange="window.StructuredCahier.applyQuickHomework(this.value)" style="width:100%; padding:7px 10px; border-radius:8px; border:1px solid #fde68a; background:#fffbeb; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700; color:#78350f;">
                            <option value="">— بدون واجب منزلي محدد —</option>
                            <option value="إنجاز التمارين التطبيقية المقترحة في السلسلة">إنجاز التمارين التطبيقية المقترحة في السلسلة</option>
                            <option value="إنجاز تمارين التثبيت من الكتاب المدرسي">إنجاز تمارين التثبيت من الكتاب المدرسي</option>
                            <option value="تحضير النشاط التمهيدي للفقرة الموالية">تحضير النشاط التمهيدي للفقرة الموالية</option>
                            <option value="إنجاز الفرض المنزلي في الآجال المحددة">إنجاز الفرض المنزلي في الآجال المحددة</option>
                            <option value="مراجعة الدرس استعداداً للفرض المحروس">مراجعة الدرس استعداداً للفرض المحروس</option>
                            <option value="Exercices d'application de la série">Exercices d'application de la série (BIOF)</option>
                            <option value="Préparer le devoir libre à domicile">Préparer le devoir libre à domicile (BIOF)</option>
                        </select>
                        <div style="display:flex; align-items:center; gap:6px; margin-top:6px;">
                            <label for="scQuickHomeworkDueDate" style="font-size:0.72rem; font-weight:800; color:#92400e; white-space:nowrap;">📅 تاريخ التسليم:</label>
                            <input type="date" id="scQuickHomeworkDueDate" value="${esc(document.getElementById('lessonLogHomeworkDueDate')?.value || '')}" onchange="(function(v){var m=document.getElementById('lessonLogHomeworkDueDate'); if(m){m.value=v;}})(this.value)" title="تاريخ تسليم الواجب المنزلي (يظهر في دفتر النصوص وفي تتبع الواجبات)" style="flex:1; padding:5px 8px; border-radius:8px; border:1px solid #fde68a; background:#fffbeb; font-family:'Cairo',sans-serif; font-size:0.78rem; color:#78350f;" />
                        </div>
                    </div>
                    <div>
                        <label style="display:block; font-size:0.75rem; font-weight:800; color:#334155; margin-bottom:4px;">ملاحظة الحصة (اختيار سريع بدون كتابة):</label>
                        <select id="scQuickNotesSelect" onchange="window.StructuredCahier.applyQuickNote(this.value)" style="width:100%; padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700; color:#334155;">
                            <option value="">— بدون ملاحظة —</option>
                            <option value="إنجاز وفق التوزيع السنوي وبوتيرة منتظمة">إنجاز وفق التوزيع السنوي وبوتيرة منتظمة</option>
                            <option value="تفاعل إيجابي واستيعاب جيد للمفاهيم">تفاعل إيجابي واستيعاب جيد للمفاهيم</option>
                            <option value="استكمال التطبيقات في الحصة الموالية">استكمال التطبيقات في الحصة الموالية</option>
                            <option value="يستلزم حصة دعم وتثبيت إضافية">يستلزم حصة دعم وتثبيت إضافية</option>
                            <option value="Séance réalisée conformément à la progression annuelle">Séance réalisée conformément à la progression (BIOF)</option>
                        </select>
                    </div>
                </div>

                ${parallelClassesHtml}

                <!-- Sticky Session Action Footer Bar -->
                <div class="sc-selector-footer-bar">
                    <div class="sc-selector-footer-meta">
                        <span class="sc-footer-count-pill">${window.arCount ? window.arCount(checkedCount, ['عنصر محدد', 'عنصران محددان', 'عناصر محددة']) : checkedCount + ' عنصر محدد'}</span>
                        <span>الأقسام المستهدفة: <strong>${esc(Array.from(state.parallelTargets.size > 0 ? state.parallelTargets : (cls ? [cls] : [])).join(' ، ') || 'اختر قسماً')}</strong></span>
                    </div>
                    <div class="sc-selector-footer-actions">
                        <button type="button" onclick="window.StructuredCahier.fillManualFormFromChecks()" style="padding:7px 13px; border-radius:8px; border:1px solid #4338ca; background:#eef2ff; color:#3730a3; font-family:'Cairo',sans-serif; font-size:0.78rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            ✍️ نقل للتحرير اليدوي و LaTeX
                        </button>
                        <button type="button" id="btnDirectSaveCheckedSessionFooter" onclick="window.StructuredCahier.saveCheckedSessionDirectly()" style="padding:8px 16px; border-radius:8px; border:none; background:linear-gradient(135deg,#059669,#047857); color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.81rem; font-weight:900; cursor:pointer; white-space:nowrap; box-shadow:0 2px 6px rgba(5,150,105,0.22);">
                            ✓ اعتماد وحفظ الحصة فوراً
                        </button>
                    </div>
                </div>
            </div>
        `;
        renderDetailedMathIn(['structuredCahierSelectorHost']);
    }

    // =========================================================================
    // 6. تصيير الواجهة 2: دفتر النصوص الشبكي التفاعلي (مطابق حرفياً للملف المرفق)
    // =========================================================================
    function renderInteractiveMatrixView() {
        const host = document.getElementById('structuredCahierMatrixHost');
        if (!host) return;

        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackKeys = Object.keys(cur);
        const trackObj = cur[state.levelKey] || cur.TCS || {};
        const trackTitle = trackObj.shortName || trackObj.name || state.levelKey;
        const parallelClasses = getParallelClassesForLevel(state.levelKey, cls);
        const lessons = getFilteredLessons();
        const isFr = state.lang === 'fr';
        const activeWeek = computeSchoolWeekNumber(state.matrixDate);
        const searchQ = String(state.matrixSearch || '').trim().toLowerCase();

        const displayedLessons = state.matrixLessonId === 'all'
            ? lessons
            : lessons.filter(l => l.id === state.matrixLessonId);

        // إحصائيات التقدم لكل قسم متوازي
        const classProgressBadges = parallelClasses.map(cName => {
            let tot = 0, dn = 0;
            lessons.forEach(l => {
                const c = countLessonCompletedItems(cName, l);
                tot += c.total;
                dn += c.done;
            });
            const pct = tot > 0 ? Math.round((dn / tot) * 100) : 0;
            return `
                <div class="sc-matrix-class-progress-card" style="background:#ffffff; border:1px solid #e2e8f0; border-radius:8px; padding:8px 12px; min-width:135px;">
                    <div style="font-size:0.78rem; font-weight:800; color:#0f172a; margin-bottom:4px;">${esc(cName)}</div>
                    <div style="display:flex; align-items:center; justify-content:space-between; font-size:0.73rem; font-weight:700; color:#047857; font-variant-numeric:tabular-nums; margin-bottom:4px;">
                        <span>${dn}/${window.arCount ? window.arCount(tot, 'item') : tot + ' عنصر'}</span>
                        <span>${pct}%</span>
                    </div>
                    <div style="height:5px; background:#e2e8f0; border-radius:4px; overflow:hidden;">
                        <div style="width:${pct}%; height:100%; background:#059669;"></div>
                    </div>
                </div>
            `;
        }).join('');

        // بناء صفوف الجدول الشبكي المطابق للملف المرفق
        const rowsHtml = [];
        displayedLessons.forEach(lesson => {
            // صف عنوان الدرس (أحمر عريض متوسط مثل الملف المرفق)
            rowsHtml.push(`
                <tr class="sc-matrix-lesson-row" style="background:#fef2f2; border-top:2px solid #991b1b; border-bottom:1.5px solid #fecaca;">
                    <td colspan="${parallelClasses.length + 3}" style="padding:11px 14px; text-align:center;">
                        <div style="font-size:1.05rem; font-weight:900; color:#b91c1c;" dir="${isFr ? 'ltr' : 'rtl'}">
                            ${lesson.order ? lesson.order + ' — ' : ''}${esc(lesson.title)}
                        </div>
                    </td>
                </tr>
            `);

            (lesson.axes || []).forEach(ax => {
                // صف المحور الرئيسي (أحمر داكن عريض)
                rowsHtml.push(`
                    <tr class="sc-matrix-axis-row" style="background:#fff7ed; border-bottom:1px solid #fed7aa;">
                        <td style="padding:7px 8px; text-align:center; font-size:0.72rem; color:#9a3412; font-weight:800; border-left:1px dashed #cbd5e1;">—</td>
                        <td style="padding:8px 12px; font-size:0.9rem; font-weight:900; color:#991b1b; border-left:1px dashed #cbd5e1;" dir="${isFr ? 'ltr' : 'rtl'}">
                            ${esc(ax.title)}
                        </td>
                        ${parallelClasses.map(cName => {
                            const axKeys = [];
                            (ax.paragraphs || []).forEach(p => (p.items || []).forEach((_, idx) => axKeys.push(makeItemKey(lesson.id, ax.id, p.id, idx))));
                            const doneCnt = axKeys.filter(k => getClassCheckRecord(cName, k)).length;
                            const allDone = axKeys.length > 0 && doneCnt === axKeys.length;
                            return `
                                <td style="padding:6px; text-align:center; border-left:1px dashed #cbd5e1; font-variant-numeric:tabular-nums;">
                                    <button type="button" onclick="window.StructuredCahier.toggleMatrixAxisForClass('${escJsAttr(cName)}', '${escJsAttr(lesson.id)}', '${escJsAttr(ax.id)}', ${!allDone})" title="تحديد / إلغاء كافة عناصر هذا المحور للقسم ${esc(cName)}" style="padding:3px 7px; border-radius:5px; border:1px solid ${allDone ? '#059669' : '#cbd5e1'}; background:${allDone ? '#d1fae5' : '#ffffff'}; color:${allDone ? '#065f46' : '#64748b'}; font-family:'Cairo',sans-serif; font-size:0.7rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                        ${allDone ? '✓ الكل' : `${doneCnt}/${axKeys.length}`}
                                    </button>
                                </td>
                            `;
                        }).join('')}
                        <td style="padding:6px 8px; font-size:0.72rem; color:#9a3412; font-weight:700;">محور رئيسي</td>
                    </tr>
                `);

                (ax.paragraphs || []).forEach(p => {
                    // فلتر البحث إن وجد
                    if (searchQ) {
                        const hay = `${lesson.title} ${ax.title} ${p.title} ${(p.items || []).join(' ')}`.toLowerCase();
                        if (!hay.includes(searchQ)) return;
                    }

                    // صف الفقرة المرقمة (أخضر مسطر مطابق للملف المرفق)
                    rowsHtml.push(`
                        <tr class="sc-matrix-para-row" style="background:#f0fdf4; border-bottom:1px solid #bbf7d0;">
                            <td style="padding:6px 8px; text-align:center; font-size:0.72rem; color:#047857; font-weight:700; border-left:1px dashed #cbd5e1;"></td>
                            <td style="padding:7px 14px; font-size:0.85rem; font-weight:800; color:#047857; text-decoration:underline; text-underline-offset:4px; border-left:1px dashed #cbd5e1;" dir="${isFr ? 'ltr' : 'rtl'}">
                                ${esc(p.title)}
                            </td>
                            ${parallelClasses.map(cName => {
                                const pKeys = (p.items || []).map((_, idx) => makeItemKey(lesson.id, ax.id, p.id, idx));
                                const doneCnt = pKeys.filter(k => getClassCheckRecord(cName, k)).length;
                                const allDone = pKeys.length > 0 && doneCnt === pKeys.length;
                                return `
                                    <td style="padding:5px; text-align:center; border-left:1px dashed #cbd5e1;">
                                        <button type="button" onclick="window.StructuredCahier.toggleMatrixParagraphForClass('${escJsAttr(cName)}', '${escJsAttr(lesson.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}', ${!allDone})" title="تأشير / إلغاء الفقرة كاملة للقسم ${esc(cName)}" style="padding:2px 7px; border-radius:5px; border:1px solid ${allDone ? '#047857' : '#a7f3d0'}; background:${allDone ? '#059669' : '#ffffff'}; color:${allDone ? '#ffffff' : '#047857'}; font-family:'Cairo',sans-serif; font-size:0.7rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                            ${allDone ? '✓ منجز' : '✓ الفقرة'}
                                        </button>
                                    </td>
                                `;
                            }).join('')}
                            <td style="padding:6px 8px; font-size:0.7rem; color:#047857;"></td>
                        </tr>
                    `);

                    // صفوف العناصر الديداكتيكية (نشاط، تعريف، خاصية، مثال، تطبيق، تمارين...)
                    (p.items || []).forEach((itemLabel, iIdx) => {
                        const itemKey = makeItemKey(lesson.id, ax.id, p.id, iIdx);
                        const savedNote = getItemMetaNote(state.levelKey, itemKey);
                        let weekVal = getItemWeekStamp(state.levelKey, itemKey);
                        if (!weekVal) {
                            for (const cName of parallelClasses) {
                                const rec = getClassCheckRecord(cName, itemKey);
                                if (rec && rec.week) { weekVal = String(rec.week); break; }
                            }
                        }

                        rowsHtml.push(`
                            <tr class="sc-matrix-item-row" style="border-bottom:1px solid ${state.matrixNotebookStyle ? '#bae6fd' : '#e2e8f0'}; background:${state.matrixNotebookStyle ? 'rgba(255,255,255,0.82)' : '#ffffff'};">
                                <td style="padding:6px 6px; text-align:center; font-size:0.75rem; font-weight:800; color:#1e40af; border-left:1px dashed #94a3b8; font-variant-numeric:tabular-nums;">
                                    ${weekVal ? `أ ${esc(weekVal)}` : '—'}
                                </td>
                                <td style="padding:7px 22px 7px 10px; font-size:0.83rem; font-weight:700; color:#0f172a; border-left:1px dashed #94a3b8;" dir="${isFr ? 'ltr' : 'rtl'}">
                                    <span style="text-decoration:underline; text-decoration-color:#cbd5e1; text-underline-offset:3px;">${isFr ? '☞ ' : '• '}${esc(itemLabel)}</span>
                                </td>
                                ${parallelClasses.map(cName => {
                                    const rec = getClassCheckRecord(cName, itemKey);
                                    return `
                                        <td style="padding:5px 6px; text-align:center; border-left:1px dashed #94a3b8; vertical-align:middle;">
                                            <div style="display:inline-flex; align-items:center; justify-content:center; gap:5px;">
                                                <input type="checkbox" ${rec ? 'checked' : ''} onchange="window.StructuredCahier.toggleMatrixCell('${escJsAttr(cName)}', '${escJsAttr(lesson.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}', ${iIdx}, this.checked)" aria-label="${esc(itemLabel)} - ${esc(cName)}" style="width:17px; height:17px; accent-color:#059669; cursor:pointer; margin:0;" />
                                                ${rec ? `
                                                    <input type="date" value="${esc(rec.date || '')}" onchange="window.StructuredCahier.updateMatrixCellDate('${escJsAttr(cName)}', '${escJsAttr(lesson.id)}', '${escJsAttr(itemKey)}', this.value)" title="تعديل تاريخ الإنجاز" style="width:106px; padding:2px 4px; border:1px solid #a7f3d0; border-radius:5px; background:#ecfdf5; color:#065f46; font-size:0.71rem; font-weight:800; font-variant-numeric:tabular-nums;" />
                                                ` : `<span style="font-size:0.7rem; color:#cbd5e1;">—</span>`}
                                            </div>
                                        </td>
                                    `;
                                }).join('')}
                                <td style="padding:4px 6px;">
                                    <select onchange="window.StructuredCahier.updateMatrixNote('${escJsAttr(itemKey)}', this.value)" style="width:100%; min-width:105px; padding:4px 6px; border-radius:6px; border:1px solid #e2e8f0; background:#f8fafc; font-family:'Cairo',sans-serif; font-size:0.73rem; font-weight:700; color:#334155;">
                                        <option value="" ${!savedNote ? 'selected' : ''}>—</option>
                                        <option value="تم الإنجاز" ${savedNote === 'تم الإنجاز' ? 'selected' : ''}>تم الإنجاز</option>
                                        <option value="قيد الاستكمال" ${savedNote === 'قيد الاستكمال' ? 'selected' : ''}>قيد الاستكمال</option>
                                        <option value="حصة تمارين" ${savedNote === 'حصة تمارين' ? 'selected' : ''}>حصة تمارين</option>
                                        <option value="دعم ومعالجة" ${savedNote === 'دعم ومعالجة' ? 'selected' : ''}>دعم ومعالجة</option>
                                        <option value="فرض محروس" ${savedNote === 'فرض محروس' ? 'selected' : ''}>فرض محروس</option>
                                    </select>
                                </td>
                            </tr>
                        `);
                    });
                });
            });
        });

        const notebookBgStyle = state.matrixNotebookStyle
            ? 'background-color:#ffffff; background-image: linear-gradient(to right, rgba(56,189,248,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.14) 1px, transparent 1px); background-size: 20px 20px;'
            : 'background-color:#ffffff;';

        host.innerHTML = `
            <div class="card sc-matrix-card" style="border:1.5px solid #cbd5e1; border-radius:14px; padding:16px; background:#ffffff;">
                <!-- Matrix Toolbar -->
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding-bottom:12px; margin-bottom:12px; border-bottom:1px solid #e2e8f0;">
                    <div>
                        <h3 style="margin:0; font-size:1.05rem; font-weight:900; color:#0f172a;">
                            دفتر النصوص الشبكي التفاعلي — ${esc(trackTitle)}
                        </h3>
                        <p style="margin:2px 0 0 0; font-size:0.78rem; color:#64748b;">
                            انقر على أي خانة لوضع علامة (✓) وختم تاريخ الإنجاز مباشرة للأقسام المتوازية مع مزامنة فورية لأرشيف الحصص
                        </p>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <label style="display:inline-flex; align-items:center; gap:6px; font-size:0.78rem; font-weight:800; color:#0f172a; background:#f8fafc; border:1px solid #cbd5e1; padding:6px 10px; border-radius:8px;">
                            <span>تاريخ الختم السريع:</span>
                            <input type="date" value="${esc(state.matrixDate)}" onchange="window.StructuredCahier.setMatrixDate(this.value)" style="border:none; background:transparent; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:800; color:#1d4ed8;" />
                            <span style="color:#047857; font-size:0.73rem;">(أسبوع ${activeWeek})</span>
                        </label>
                        <button type="button" onclick="window.StructuredCahier.toggleMatrixNotebookStyle()" style="padding:7px 11px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; color:#334155; font-family:'Cairo',sans-serif; font-size:0.77rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            ${state.matrixNotebookStyle ? 'خلفية ورق الدفتر ✓' : 'خلفية بيضاء نظيفة'}
                        </button>
                        <button type="button" onclick="window.StructuredCahier.printStructuredMatrix(false)" style="padding:8px 13px; border-radius:8px; border:none; background:#059669; color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.79rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            طباعة الجزء المعروض PDF
                        </button>
                        <button type="button" onclick="window.StructuredCahier.printStructuredMatrix(true)" style="padding:8px 13px; border-radius:8px; border:1px solid #1e3a8a; background:#1e3a8a; color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.79rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            طباعة الدفتر الرسمي الكامل
                        </button>
                    </div>
                </div>

                <!-- Filters Row -->
                <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:8px; margin-bottom:12px;">
                    <select onchange="window.StructuredCahier.setPart(this.value)" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#f8fafc; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700;">
                        <option value="lessons" ${state.part === 'lessons' ? 'selected' : ''}>الجزء 2: الدروس</option>
                        <option value="startup" ${state.part === 'startup' ? 'selected' : ''}>الجزء 1: انطلاق السنة</option>
                        <option value="exams" ${state.part === 'exams' ? 'selected' : ''}>الجزء 3: المراقبة المستمرة</option>
                        <option value="annex" ${state.part === 'annex' ? 'selected' : ''}>الجزء 4: الملحق والدعم</option>
                    </select>
                    <select onchange="window.StructuredCahier.setLevel(this.value)" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700;">
                        ${trackKeys.map(k => `<option value="${esc(k)}" ${k === state.levelKey ? 'selected' : ''}>${esc((cur[k] && (cur[k].shortName || cur[k].name)) || k)}</option>`).join('')}
                    </select>
                    <select onchange="window.StructuredCahier.setLang(this.value)" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700;">
                        <option value="ar" ${state.lang === 'ar' ? 'selected' : ''}>المسار العام (العربية)</option>
                        <option value="fr" ${state.lang === 'fr' ? 'selected' : ''}>مسار دولي خيار فرنسية (BIOF)</option>
                    </select>
                    <select onchange="window.StructuredCahier.setSemester(this.value)" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700;">
                        <option value="s1" ${state.semester === 's1' ? 'selected' : ''}>الأسدس الأول</option>
                        <option value="s2" ${state.semester === 's2' ? 'selected' : ''}>الأسدس الثاني</option>
                        <option value="all" ${state.semester === 'all' ? 'selected' : ''}>جميع الدروس</option>
                    </select>
                    <select onchange="window.StructuredCahier.setMatrixLesson(this.value)" style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.8rem; font-weight:700;">
                        <option value="all" ${state.matrixLessonId === 'all' ? 'selected' : ''}>عرض جميع الدروس (${lessons.length})</option>
                        ${lessons.map(l => `<option value="${esc(l.id)}" ${state.matrixLessonId === l.id ? 'selected' : ''}>${l.order ? l.order + '. ' : ''}${esc(l.title)}</option>`).join('')}
                    </select>
                    <input type="text" value="${esc(state.matrixSearch)}" oninput="window.StructuredCahier.setMatrixSearch(this.value)" placeholder="بحث في المحاور والفقرات..." style="padding:7px 10px; border-radius:8px; border:1px solid #cbd5e1; font-family:'Cairo',sans-serif; font-size:0.8rem;" />
                </div>

                <!-- Parallel Classes Progress Strip -->
                <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:14px;">
                    ${classProgressBadges}
                </div>

                <!-- Authentic Structured Cahier Grid -->
                <div class="sc-matrix-scroll-wrap" style="overflow:auto; max-height:68vh; border:1.5px solid #94a3b8; border-radius:10px; ${notebookBgStyle}">
                    <table class="sc-matrix-table" style="width:100%; border-collapse:collapse; min-width:760px;">
                        <thead>
                            <tr style="background:#e0f2fe; border-bottom:2px solid #64748b;">
                                <th rowspan="2" style="width:72px; padding:10px 6px; font-size:0.78rem; font-weight:900; color:#0f172a; text-align:center; border-left:1.5px solid #64748b;">أسبوع الإنجاز</th>
                                <th rowspan="2" style="padding:10px 14px; font-size:0.9rem; font-weight:900; color:#0f172a; text-align:center; border-left:1.5px solid #64748b;">المحتوى (موضوع الدرس والمحاور والفقرات)</th>
                                <th colspan="${Math.max(1, parallelClasses.length)}" style="padding:7px 10px; font-size:0.84rem; font-weight:900; color:#0f172a; text-align:center; border-left:1.5px solid #64748b; border-bottom:1px dashed #64748b;">تاريخ الإنجاز حسب الأقسام المسندة</th>
                                <th rowspan="2" style="width:130px; padding:8px; font-size:0.8rem; font-weight:900; color:#0f172a; text-align:center;">
                                    <div>${state.semester === 's2' ? 'الأسدس: الثاني' : (state.semester === 's1' ? 'الأسدس: الأول' : 'الموسم الدراسي')}</div>
                                    <div style="font-size:0.76rem; border-top:1px dashed #64748b; margin-top:4px; padding-top:4px;">ملاحظات</div>
                                </th>
                            </tr>
                            <tr style="background:#f0f9ff; border-bottom:2px solid #64748b;">
                                ${parallelClasses.map(cName => `
                                    <th style="padding:7px 8px; font-size:0.8rem; font-weight:900; color:#1e3a8a; text-align:center; border-left:1px dashed #64748b; min-width:132px;">
                                        ${esc(cName)}
                                    </th>
                                `).join('')}
                            </tr>
                        </thead>
                        <tbody>
                            ${rowsHtml.join('')}
                        </tbody>
                    </table>
                </div>

                <!-- Official Visas Footer (مطابق لأسفل صفحات الملف المرفق) -->
                <div class="sc-matrix-visas" style="display:grid; grid-template-columns:1fr 1fr; margin-top:12px; border:1.5px solid #94a3b8; border-radius:8px; overflow:hidden; background:#fff7ed;">
                    <div style="padding:12px 16px; border-left:1.5px solid #94a3b8; min-height:68px;">
                        <div style="font-size:0.82rem; font-weight:900; color:#0f172a; text-align:center; text-decoration:underline; text-underline-offset:4px;">
                            ملاحظات السيد مفتش المادة
                        </div>
                    </div>
                    <div style="padding:12px 16px; min-height:68px;">
                        <div style="font-size:0.82rem; font-weight:900; color:#0f172a; text-align:center; text-decoration:underline; text-underline-offset:4px;">
                            ملاحظات السيد مدير المؤسسة / الناظر
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // 7. طباعة وتصدير PDF دفتر النصوص الشبكي الرسمي (مطابق للملفين المرفقين)
    // =========================================================================
    function buildPrintableRowsForLessonsList(lessonsList, parallelClasses, isFr) {
        const rows = [];
        lessonsList.forEach(lesson => {
            rows.push(`
                <tr class="lesson-row">
                    <td colspan="${parallelClasses.length + 3}" class="lesson-title-cell" dir="${isFr ? 'ltr' : 'rtl'}">${lesson.order ? lesson.order + ' — ' : ''}${esc(lesson.title)}</td>
                </tr>
            `);
            (lesson.axes || []).forEach(ax => {
                rows.push(`
                    <tr class="axis-row">
                        <td class="week-cell"></td>
                        <td class="axis-title-cell" dir="${isFr ? 'ltr' : 'rtl'}">${esc(ax.title)}</td>
                        ${parallelClasses.map(() => '<td class="date-cell"></td>').join('')}
                        <td class="note-cell"></td>
                    </tr>
                `);
                (ax.paragraphs || []).forEach(p => {
                    rows.push(`
                        <tr class="para-row">
                            <td class="week-cell"></td>
                            <td class="para-title-cell" dir="${isFr ? 'ltr' : 'rtl'}">${esc(p.title)}</td>
                            ${parallelClasses.map(() => '<td class="date-cell"></td>').join('')}
                            <td class="note-cell"></td>
                        </tr>
                    `);
                    (p.items || []).forEach((itemLabel, iIdx) => {
                        const itemKey = makeItemKey(lesson.id, ax.id, p.id, iIdx);
                        const savedNote = getItemMetaNote(state.levelKey, itemKey);
                        let weekVal = getItemWeekStamp(state.levelKey, itemKey);
                        if (!weekVal) {
                            for (const cName of parallelClasses) {
                                const rec = getClassCheckRecord(cName, itemKey);
                                if (rec && rec.week) { weekVal = String(rec.week); break; }
                            }
                        }
                        rows.push(`
                            <tr class="item-row">
                                <td class="week-cell">${weekVal ? 'أ ' + esc(weekVal) : ''}</td>
                                <td class="item-title-cell" dir="${isFr ? 'ltr' : 'rtl'}">${isFr ? '☞ ' : '• '}${esc(itemLabel)}</td>
                                ${parallelClasses.map(cName => {
                                    const rec = getClassCheckRecord(cName, itemKey);
                                    return `<td class="date-cell">${rec ? esc(formatShortDate(rec.date)) : ''}</td>`;
                                }).join('')}
                                <td class="note-cell">${esc(savedNote)}</td>
                            </tr>
                        `);
                    });
                });
            });
        });
        return rows.join('');
    }

    function printStructuredMatrix(fullBinderMode) {
        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackObj = cur[state.levelKey] || {};
        const trackTitle = trackObj.shortName || trackObj.name || state.levelKey;
        const parallelClasses = getParallelClassesForLevel(state.levelKey, cls);
        const isFr = state.lang === 'fr';
        const tp = (window.db && window.db.teacherProfile) || {};
        const st = (window.db && window.db.settings) || {};
        const teacherName = tp.name || st.teacherName || 'أستاذ مادة الرياضيات';
        const teacherPpr = tp.ppr ? ` (تأجير: ${tp.ppr})` : '';
        const academyName = tp.academy || st.academy || 'الأكاديمية الجهوية للتربية والتكوين';
        const directorateName = tp.directorate || st.directorate || 'المديرية الإقليمية';
        const schoolName = tp.school || st.schoolName || 'الثانوية التأهيلية';
        const schoolYear = tp.academicYear || st.schoolYear || getCurrentMoroccanSchoolYear();
        const isLandscape = parallelClasses.length >= 4;
        const pageSizeCss = isLandscape ? 'A4 landscape' : 'A4 portrait';

        let bodyTablesHtml = '';
        if (fullBinderMode) {
            const partsOrder = [
                { id: 'startup', title: 'الجزء الأول: انطلاق السنة الدراسية والتقويم التشخيصي والدعم الوقائي' },
                { id: 'lessons', title: 'الجزء الثاني: إنجاز الدروس المقررة والمحاور والفقرات (التوجيهات التربوية 2007)' },
                { id: 'exams', title: 'الجزء الثالث: المراقبة المستمرة — الفروض المنزلية والمحروسة وحصص التصحيح (المذكرة 142-08)' },
                { id: 'annex', title: 'الجزء الرابع: الملحق التربوي، الدعم التربوي والأنشطة المندمجة (المذكرة 155)' }
            ];
            bodyTablesHtml = partsOrder.map((pt, idx) => {
                const ptLessons = getStructuredLessonsForTrack(state.levelKey, state.lang, pt.id);
                let rowsStr = '';
                if (pt.id === 'lessons') {
                    const s1L = ptLessons.filter(l => l.semester === 's1');
                    const s2L = ptLessons.filter(l => l.semester === 's2');
                    if (s1L.length > 0) {
                        rowsStr += `<tr class="sem-subdivider-row"><td colspan="${parallelClasses.length + 3}" class="sem-subdivider-cell">الأسدس الأول (الدورة الأولى)</td></tr>`;
                        rowsStr += buildPrintableRowsForLessonsList(s1L, parallelClasses, isFr);
                    }
                    if (s2L.length > 0) {
                        rowsStr += `<tr class="sem-subdivider-row"><td colspan="${parallelClasses.length + 3}" class="sem-subdivider-cell">الأسدس الثاني (الدورة الثانية)</td></tr>`;
                        rowsStr += buildPrintableRowsForLessonsList(s2L, parallelClasses, isFr);
                    }
                    if (!rowsStr) rowsStr = buildPrintableRowsForLessonsList(ptLessons, parallelClasses, isFr);
                } else {
                    rowsStr = buildPrintableRowsForLessonsList(ptLessons, parallelClasses, isFr);
                }
                return `
                    <div class="part-section" style="${idx > 0 ? 'page-break-before: always;' : ''}">
                        <div class="part-divider">${esc(pt.title)}</div>
                        <table>
                            <thead>
                                <tr>
                                    <th rowspan="2">أسبوع</th>
                                    <th rowspan="2">المحتوى (الموضوع والمحاور والفقرات)</th>
                                    <th colspan="${Math.max(1, parallelClasses.length)}">تاريخ الإنجاز حسب الأقسام</th>
                                    <th rowspan="2">ملاحظات</th>
                                </tr>
                                <tr>
                                    ${parallelClasses.map(c => `<th>${esc(c)}</th>`).join('')}
                                </tr>
                            </thead>
                            <tbody>${rowsStr}</tbody>
                        </table>
                        <div class="visas">
                            <div>ملاحظات وتوقيع السيد مفتش المادة</div>
                            <div>ملاحظات وتوقيع السيد مدير المؤسسة / الناظر</div>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            const lessons = getFilteredLessons();
            const displayedLessons = state.matrixLessonId === 'all'
                ? lessons
                : lessons.filter(l => l.id === state.matrixLessonId);
            const rowsStr = buildPrintableRowsForLessonsList(displayedLessons, parallelClasses, isFr);
            bodyTablesHtml = `
                <table>
                    <thead>
                        <tr>
                            <th rowspan="2">أسبوع</th>
                            <th rowspan="2">المحتوى (موضوع الدرس)</th>
                            <th colspan="${Math.max(1, parallelClasses.length)}">تاريخ الإنجاز</th>
                            <th rowspan="2">ملاحظات</th>
                        </tr>
                        <tr>
                            ${parallelClasses.map(c => `<th>${esc(c)}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>${rowsStr}</tbody>
                </table>
                <div class="visas">
                    <div>ملاحظات وتوقيع السيد مفتش المادة</div>
                    <div>ملاحظات وتوقيع السيد مدير المؤسسة / الناظر</div>
                </div>
            `;
        }

        const recordedVisasList = [];
        const visaSeenIds = new Set();
        [cls, ...parallelClasses].filter(Boolean).forEach(cName => {
            getVisas(cName).forEach(v => {
                if (v && !visaSeenIds.has(v.id)) {
                    visaSeenIds.add(v.id);
                    recordedVisasList.push({ ...v, className: cName });
                }
            });
        });
        const visaRoleMap = { inspector: 'السيد المفتش التربوي', director: 'السيد مدير المؤسسة', censor: 'السيد الناظر / الحارس العام' };
        const printedVisasTableHtml = recordedVisasList.length > 0 ? `
            <div style="margin-top:10px; page-break-inside:avoid;">
                <div style="font-size:11.5px; font-weight:900; color:#92400e; margin-bottom:4px;">سجل التأشيرات والملاحظات التربوية المسجلة (المذكرة 155)</div>
                <table class="visas-log-table">
                    <thead>
                        <tr>
                            <th>القسم</th>
                            <th>الصفة</th>
                            <th>المؤشّر</th>
                            <th>التاريخ</th>
                            <th>الملاحظات والتوجيهات</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${recordedVisasList.map(v => `
                            <tr>
                                <td style="text-align:center; font-weight:800;">${esc(v.className)}</td>
                                <td style="text-align:center; font-weight:800;">${esc(visaRoleMap[v.role] || visaRoleMap.inspector)}</td>
                                <td style="text-align:center;">${esc(v.officerName || '-')}</td>
                                <td style="text-align:center;">${esc(v.date || '')}</td>
                                <td style="padding:4px 8px;">${esc(v.notes || '')}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        ` : '';

        const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<title>دفتر النصوص — ${esc(trackTitle)}</title>
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet">
<style>
  @page { size: ${pageSizeCss}; margin: 9mm; }
  * { box-sizing: border-box; }
  body { font-family: 'Cairo', sans-serif; margin: 0; color: #0f172a; background: #fff; }
  .official-top-bar { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1e3a8a; padding-bottom: 6px; margin-bottom: 8px; font-size: 10px; font-weight: 800; color: #1e293b; line-height: 1.5; }
  .header-banner { border: 2px solid #0284c7; border-radius: 10px; padding: 8px 14px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; background: #f0f9ff; }
  .header-banner h1 { margin: 0; font-size: 15px; color: #0f172a; }
  .header-meta { font-size: 10.5px; font-weight: 700; color: #334155; line-height: 1.5; }
  .part-divider { background: #1e3a8a; color: #ffffff; font-size: 13px; font-weight: 900; padding: 6px 12px; border-radius: 6px; margin: 8px 0; text-align: center; }
  .sem-subdivider-cell { background: #dbeafe; color: #1e3a8a; font-size: 12px; font-weight: 900; padding: 5px; text-align: center; }
  table { width: 100%; border-collapse: collapse; ${state.matrixNotebookStyle ? 'background-image: linear-gradient(to right, rgba(56,189,248,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.16) 1px, transparent 1px); background-size: 18px 18px;' : ''} }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #64748b; }
  thead th { background: #e0f2fe; font-size: 11px; font-weight: 900; padding: 6px; text-align: center; }
  .lesson-title-cell { text-align: center; font-size: 14px; font-weight: 900; color: #b91c1c; background: #fef2f2; padding: 7px; }
  .axis-title-cell { font-size: 12px; font-weight: 900; color: #991b1b; padding: 5px 8px; background: rgba(255,247,237,0.85); }
  .para-title-cell { font-size: 11px; font-weight: 800; color: #047857; text-decoration: underline; padding: 4px 12px; background: rgba(240,253,244,0.85); }
  .item-title-cell { font-size: 10.5px; font-weight: 700; color: #0f172a; padding: 3px 18px; }
  .week-cell { width: 42px; text-align: center; font-size: 10.5px; font-weight: 800; color: #1e40af; font-variant-numeric: tabular-nums; }
  .date-cell { width: 64px; text-align: center; font-size: 10.5px; font-weight: 800; color: #065f46; border-left: 1px dashed #64748b; font-variant-numeric: tabular-nums; }
  .note-cell { width: 88px; font-size: 10px; font-weight: 700; color: #334155; padding: 3px 5px; }
  .visas-log-table th { background: #fef3c7; font-size: 10.5px; padding: 4px 6px; }
  .visas-log-table td { background: #ffffff; font-size: 10.5px; padding: 4px 6px; }
  .visas { display: grid; grid-template-columns: 1fr 1fr; border: 1.5px solid #475569; margin-top: 10px; background: #fff7ed; page-break-inside: avoid; }
  .visas > div { padding: 8px 12px; min-height: 72px; text-align: center; font-size: 11.5px; font-weight: 900; text-decoration: underline; }
  .visas > div:first-child { border-left: 1.5px solid #475569; }
  .footer { margin-top: 6px; display: flex; justify-content: space-between; font-size: 9.5px; font-weight: 800; color: #64748b; border-top: 2px solid #1e3a8a; padding-top: 4px; }
</style>
</head>
<body>
  <div class="official-top-bar">
    <div>
      <div>المملكة المغربية · وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل</div>
      <div>${esc(academyName)} · ${esc(directorateName)}</div>
    </div>
    <div style="text-align:left;">
      <div>المؤسسة: ${esc(schoolName)}</div>
      <div>السنة الدراسية: ${esc(schoolYear)}</div>
    </div>
  </div>
  <div class="header-banner">
    <div>
      <h1>${esc(trackTitle)} — دفتر النصوص الرسمي (Cahier de Textes)</h1>
      <div class="header-meta">الأستاذ(ة): ${esc(teacherName + teacherPpr)} · الأقسام: ${esc(parallelClasses.join(' ، '))}</div>
    </div>
    <div class="header-meta" style="text-align:left;">
      <div>${fullBinderMode ? 'الدفتر الكامل (الأجزاء الأربعة الرسمية)' : (state.semester === 's2' ? 'الأسدس الثاني' : (state.semester === 's1' ? 'الأسدس الأول' : 'السنة الكاملة'))}</div>
      <div>المعامل: ${esc(trackObj.coefficient ?? 5)} · الحصص: ${esc(trackObj.weeklyHours ?? 5)} س/أسبوع</div>
    </div>
  </div>
  ${bodyTablesHtml}
  ${printedVisasTableHtml}
  <div class="footer">
    <span>المذكرة الوزارية رقم 155 (17 نونبر 2011) · المذكرة الوزارية رقم 142-08 (16 نونبر 2007) · التوجيهات التربوية (نونبر 2007)</span>
    <span>Cahier de Textes — Mathématiques</span>
  </div>
</body>
</html>`;

        printMatrixHtmlWithMath(html);
    }

    const PRINT_KATEX_CSS = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css';

    /**
     * يحوّل الصيغ ($...$ و$$...$$) في نصوص صفحة الطباعة إلى KaTeX، ويضيف ورقة أنماطه.
     * النصوص في الصفحة مُهرَّبة مسبقا، فيُعاد فك &amp; و&lt; و&gt; داخل الصيغة قبل تصييرها.
     * بلا KaTeX تبقى الصفحة كما هي.
     */
    function renderTexInPrintHtml(html, katex) {
        if (!katex || typeof katex.renderToString !== 'function' || !String(html).includes('$')) return html;
        const bodyAt = html.indexOf('<body');
        if (bodyAt < 0) return html;
        const unescapeTex = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
        let changed = false;
        const body = html.slice(bodyAt).split(/(<[^>]*>)/).map(part => {
            if (!part || part.charAt(0) === '<' || !part.includes('$')) return part;
            return part.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (m, display, inline) => {
                const tex = unescapeTex(display !== undefined ? display : inline).trim();
                if (!tex) return m;
                try {
                    const out = katex.renderToString(tex, { throwOnError: false, displayMode: display !== undefined });
                    changed = true;
                    return out;
                } catch (e) {
                    return m;
                }
            });
        }).join('');
        if (!changed) return html;
        const head = html.slice(0, bodyAt).replace('</head>', () => `<link rel="stylesheet" data-katex-print href="${PRINT_KATEX_CSS}">${eolForHtml(html)}</head>`);
        return head + body;
    }

    function eolForHtml(html) {
        return String(html).includes('\r\n') ? '\r\n' : '\n';
    }

    /** يكتب صفحة الطباعة في الإطار المخفي بعد تصيير الصيغ (يحمّل KaTeX عند الحاجة)، ثم يطبع */
    function printMatrixHtmlWithMath(html) {
        const write = (finalHtml) => {
            let iframe = document.getElementById('structuredCahierPrintIframe');
            if (!iframe) {
                iframe = document.createElement('iframe');
                iframe.id = 'structuredCahierPrintIframe';
                iframe.style.cssText = 'position:fixed; left:-9999px; top:-9999px; width:210mm; height:297mm; border:0;';
                document.body.appendChild(iframe);
            }
            const doc = iframe.contentWindow.document;
            doc.open();
            doc.write(finalHtml);
            doc.close();
            let printed = false;
            const doPrint = () => {
                if (printed) return;
                printed = true;
                try {
                    iframe.contentWindow.focus();
                    iframe.contentWindow.print();
                } catch (e) {
                    window.print();
                }
            };
            const katexLink = doc.querySelector('link[data-katex-print]');
            if (katexLink && !katexLink.sheet) {
                // انتظار ورقة أنماط KaTeX حتى لا تُطبع الصيغ بلا تنسيق (بحد أقصى ثانيتين ونصف)
                katexLink.addEventListener('load', () => setTimeout(doPrint, 150));
                katexLink.addEventListener('error', () => setTimeout(doPrint, 150));
                setTimeout(doPrint, 2500);
            } else {
                setTimeout(doPrint, 450);
            }
        };
        const hasMath = /\$[^$\n]+\$/.test(String(html).slice(Math.max(0, String(html).indexOf('<body'))));
        if (!hasMath) return write(html);
        if (window.katex && typeof window.katex.renderToString === 'function') return write(renderTexInPrintHtml(html, window.katex));
        if (typeof window.ensureKatexLoaded === 'function') {
            Promise.resolve(window.ensureKatexLoaded())
                .then(kx => write(renderTexInPrintHtml(html, (kx && kx.renderToString) ? kx : window.katex)))
                .catch(() => write(html));
            return undefined;
        }
        return write(html);
    }

    // =========================================================================
    // 7-B. تصيير الواجهة 3: العرض الزمني للمقرر (Timeline View: المنجز مقابل التوزيع السنوي)
    // =========================================================================
    // =========================================================================
    // عرض «الدفتر والبرنامج»: كل درس بطاقة قابلة للطي فيها القدرات والعناصر وحالة كل عنصر وتاريخه،
    // مع مؤشري التقدم: العناصر المنجزة والساعات المنجزة من أصل الغلاف الزمني.
    // =========================================================================
    const BOOK_BADGE_COLORS = {
        'تذكير': '#475569', 'نشاط بنائي': '#0369a1', 'تعريف': '#1d4ed8', 'خاصية': '#047857', 'مبرهنة': '#7c3aed',
        'طريقة': '#b45309', 'تطبيق': '#166534', 'TICE': '#be185d'
    };

    function getBookLessonStats(cls, lesson) {
        let total = 0;
        let done = 0;
        let migrated = 0;
        let lastDate = '';
        (lesson.axes || []).forEach(ax => (ax.paragraphs || []).forEach(p => (p.items || []).forEach((_, idx) => {
            total++;
            const rec = cls ? getClassCheckRecord(cls, makeItemKey(lesson.id, ax.id, p.id, idx)) : null;
            if (!rec) return;
            done++;
            if (rec.migratedFromLegacy) migrated++;
            if (rec.date && rec.date > lastDate) lastDate = rec.date;
        })));
        let meta = { loggedHours: 0, plannedHours: Number(lesson.hours) || 0 };
        try { meta = getLessonOfficialMeta(state.levelKey, lesson, cls); } catch (e) { /* keep defaults */ }
        const planned = Number(meta.plannedHours) || Number(lesson.hours) || 0;
        const logged = Math.round((Number(meta.loggedHours) || 0) * 10) / 10;
        const pct = total ? Math.round((done / total) * 100) : 0;
        const status = total && done === total ? 'done' : (done > 0 ? 'progress' : 'todo');
        return { total, done, pct, migrated, lastDate, planned, logged, hoursPct: planned ? Math.min(100, Math.round((logged / planned) * 100)) : 0, overHours: planned > 0 && logged > planned && status !== 'done', status };
    }

    function renderBookItemRow(cls, lesson, ax, p, it, idx) {
        const key = makeItemKey(lesson.id, ax.id, p.id, idx);
        const rec = cls ? getClassCheckRecord(cls, key) : null;
        const note = getItemMetaNote(state.levelKey, key);
        const badge = p.detailed ? it : (p.badge || '');
        const text = p.detailed ? p.title : ((p.items || []).length > 1 ? it : (p.title || it));
        const color = BOOK_BADGE_COLORS[p.badge] || '#334155';
        const args = `'${escJsAttr(cls)}', '${escJsAttr(lesson.id)}', '${escJsAttr(ax.id)}', '${escJsAttr(p.id)}', ${idx}`;
        return `
            <div class="sc-book-item${rec ? ' is-done' : ''}">
                <input type="checkbox" ${rec ? 'checked' : ''} ${cls ? '' : 'disabled'} aria-label="منجز" onchange="window.StructuredCahier.toggleMatrixCell(${args}, this.checked)">
                ${badge ? `<span class="sc-book-badge" style="color:${color}; border-color:${color}55;">${esc(badge)}</span>` : ''}
                <span class="sc-book-text">${esc(text)}</span>
                ${rec ? `<input type="date" class="sc-book-date" value="${esc(rec.date || '')}" aria-label="تاريخ الإنجاز" onchange="window.StructuredCahier.updateMatrixCellDate('${escJsAttr(cls)}', '${escJsAttr(lesson.id)}', '${escJsAttr(key)}', this.value)">${rec.migratedFromLegacy ? '<span class="sc-book-tag" title="نُقل من المحتوى السابق عند الترقية">منقول</span>' : ''}` : ''}
                <input type="text" class="sc-book-note" value="${esc(note)}" placeholder="ملاحظة" aria-label="ملاحظة على العنصر" onchange="window.StructuredCahier.updateMatrixNote('${escJsAttr(key)}', this.value)">
            </div>`;
    }

    function renderBookLessonBody(cls, lesson) {
        const caps = Array.isArray(lesson.capacities) ? lesson.capacities : [];
        return `
            <div class="sc-book-body-actions">
                <button type="button" class="sc-book-jump-btn" onclick="window.StructuredCahier.openLessonInSelector('${escJsAttr(lesson.id)}')">✍️ تدوين حصة من هذا الدرس</button>
            </div>
            ${caps.length ? `<div class="sc-book-caps"><strong>القدرات المنتظرة:</strong><ul>${caps.map(c => `<li>${esc(c)}</li>`).join('')}</ul></div>` : ''}
            ${(lesson.axes || []).map(ax => {
                let t = 0;
                let d = 0;
                (ax.paragraphs || []).forEach(p => (p.items || []).forEach((_, idx) => { t++; if (cls && getClassCheckRecord(cls, makeItemKey(lesson.id, ax.id, p.id, idx))) d++; }));
                const canCheckAxis = Boolean(cls && t > 0 && d < t);
                return `
                    <div class="sc-book-axis">
                        <div class="sc-book-axis-title">
                            <span>${esc(ax.title)}</span>
                            <span class="sc-book-axis-meta">
                                ${canCheckAxis ? `<button type="button" class="sc-book-axis-btn" onclick="window.StructuredCahier.toggleMatrixAxisForClass('${escJsAttr(cls)}', '${escJsAttr(lesson.id)}', '${escJsAttr(ax.id)}', true)">✓ تأشير المحور</button>` : ''}
                                <small>${d}/${t}</small>
                            </span>
                        </div>
                        ${(ax.paragraphs || []).map(p => `
                            ${!p.detailed && (p.items || []).length > 1 ? `<div class="sc-book-para-title">${esc(p.title)}</div>` : ''}
                            ${(p.items || []).map((it, idx) => renderBookItemRow(cls, lesson, ax, p, it, idx)).join('')}
                        `).join('')}
                    </div>`;
            }).join('')}`;
    }

    function renderBookView() {
        let host = document.getElementById('structuredCahierBookHost');
        if (!host) {
            const anchor = document.getElementById('structuredCahierTimelineHost') || document.getElementById('structuredCahierModeBarHost');
            if (!anchor || !anchor.parentNode) return;
            host = document.createElement('div');
            host.id = 'structuredCahierBookHost';
            host.style.marginTop = '12px';
            anchor.parentNode.insertBefore(host, anchor.nextSibling);
        }
        const activeEl = document.activeElement;
        const preserveSearchFocus = activeEl && activeEl.id === 'scBookSearchInput';
        const caretPos = preserveSearchFocus && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;

        if (!state.bookOpen) state.bookOpen = new Set();
        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const lessons = getStructuredLessonsForTrack(state.levelKey, state.lang, 'lessons');
        const q = normTitle(state.bookSearch || '');
        const rows = lessons.map(l => ({ lesson: l, stats: getBookLessonStats(cls, l) }));
        const counts = { done: 0, progress: 0, todo: 0 };
        let hLogged = 0;
        let hPlanned = 0;
        rows.forEach(r => { counts[r.stats.status]++; hLogged += r.stats.logged; hPlanned += r.stats.planned; });
        const visible = rows.filter(r => (state.bookSemester === 's1' || state.bookSemester === 's2' ? r.lesson.semester === state.bookSemester : true)
            && (state.bookStatus && state.bookStatus !== 'all' ? r.stats.status === state.bookStatus : true)
            && (!q || normTitle([r.lesson.title, r.lesson.frenchTitle, r.lesson.arabicTitle].join(' ')).includes(q)
                || (r.lesson.axes || []).some(ax => normTitle(ax.title).includes(q) || (ax.paragraphs || []).some(p => normTitle(p.title).includes(q)))));
        const statusLabel = { done: 'مكتمل', progress: 'قيد الإنجاز', todo: 'لم يبدأ' };
        const sel = (v, cur) => (v === (cur || 'all') ? 'selected' : '');

        host.innerHTML = `
            <div class="sc-book">
                <div class="sc-book-head">
                    <div class="sc-book-summary">
                        <strong>📚 الدفتر والبرنامج · ${esc(cls || 'اختر قسما')}</strong>
                        <span>${counts.done} مكتمل · ${counts.progress} قيد الإنجاز · ${counts.todo} لم يبدأ</span>
                        <span>الساعات: ${Math.round(hLogged * 10) / 10} من ${hPlanned} س مقررة</span>
                    </div>
                    <div class="sc-book-filters">
                        <input id="scBookSearchInput" type="search" value="${esc(state.bookSearch || '')}" placeholder="بحث في الدروس والعناصر" aria-label="بحث" oninput="window.StructuredCahier.setBookFilter('search', this.value)">
                        <select aria-label="الأسدس" onchange="window.StructuredCahier.setBookFilter('semester', this.value)">
                            <option value="all" ${sel('all', state.bookSemester)}>الأسدسان</option><option value="s1" ${sel('s1', state.bookSemester)}>الأسدس الأول</option><option value="s2" ${sel('s2', state.bookSemester)}>الأسدس الثاني</option>
                        </select>
                        <select aria-label="الحالة" onchange="window.StructuredCahier.setBookFilter('status', this.value)">
                            <option value="all" ${sel('all', state.bookStatus)}>كل الحالات</option><option value="progress" ${sel('progress', state.bookStatus)}>قيد الإنجاز</option><option value="todo" ${sel('todo', state.bookStatus)}>لم يبدأ</option><option value="done" ${sel('done', state.bookStatus)}>مكتمل</option>
                        </select>
                        <label class="sc-book-date-label">تاريخ التأشير <input type="date" value="${esc(state.matrixDate || '')}" onchange="window.StructuredCahier.setMatrixDate(this.value)"></label>
                        <button type="button" onclick="window.StructuredCahier.setBookAllOpen(true)">فتح الكل</button>
                        <button type="button" onclick="window.StructuredCahier.setBookAllOpen(false)">طي الكل</button>
                    </div>
                </div>
                ${visible.length ? visible.map(({ lesson: l, stats: s }) => {
                    const open = state.bookOpen.has(l.id);
                    return `
                    <details class="sc-book-card sc-book-card--${s.status}" data-lesson-id="${esc(l.id)}" ${open ? 'open' : ''} ontoggle="window.StructuredCahier.toggleBookLesson('${escJsAttr(l.id)}', this.open)">
                        <summary>
                            <span class="sc-book-order">${l.order || ''}</span>
                            <span class="sc-book-title">${esc(l.title)}<small>${l.semester === 's2' ? 'الأسدس الثاني' : 'الأسدس الأول'}${l.weeksLabel ? ` · الأسابيع ${esc(l.weeksLabel)}` : ''}${s.lastDate ? ` · آخر إنجاز ${esc(s.lastDate)}` : ''}</small></span>
                            <span class="sc-book-status sc-book-status--${s.status}">${statusLabel[s.status]}</span>
                            <span class="sc-book-meters">
                                <span title="العناصر المنجزة">العناصر ${s.done}/${s.total}<span class="sc-book-bar"><span style="width:${s.pct}%;"></span></span></span>
                                <span title="الساعات المنجزة من أصل الغلاف الزمني" class="${s.overHours ? 'is-over' : ''}">الساعات ${s.logged}/${s.planned}<span class="sc-book-bar sc-book-bar--hours"><span style="width:${s.hoursPct}%;"></span></span></span>
                            </span>
                            ${s.overHours ? '<span class="sc-book-warn" title="الساعات المنجزة تجاوزت الغلاف الزمني والدرس لم يكتمل">⚠ تجاوز الغلاف الزمني</span>' : ''}
                        </summary>
                        <div class="sc-book-body">${open ? renderBookLessonBody(cls, l) : ''}</div>
                    </details>`;
                }).join('') : '<div class="sc-today-muted">لا توجد دروس مطابقة.</div>'}
            </div>`;
        renderDetailedMathIn(['structuredCahierBookHost']);
        if (preserveSearchFocus) {
            const inp = document.getElementById('scBookSearchInput');
            if (inp) {
                inp.focus();
                if (caretPos !== null && typeof inp.setSelectionRange === 'function') {
                    try { inp.setSelectionRange(caretPos, caretPos); } catch (e) {}
                }
            }
        }
    }

    function renderTimelineView() {
        let host = document.getElementById('structuredCahierTimelineHost');
        if (!host) {
            const modeBar = document.getElementById('structuredCahierModeBarHost');
            if (modeBar && modeBar.parentNode) {
                host = document.createElement('div');
                host.id = 'structuredCahierTimelineHost';
                host.style.marginTop = '12px';
                modeBar.parentNode.insertBefore(host, modeBar.nextSibling);
            } else {
                return;
            }
        }

        const cls = document.getElementById('lessonLogClassSelect')?.value || '';
        const td = buildAnnualTimelineDataset(cls);
        const isFr = state.lang === 'fr';
        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const trackKeys = Object.keys(cur);

        const trackOptions = trackKeys.map(k => {
            const label = (cur[k] && (cur[k].shortName || cur[k].name)) || k;
            return `<option value="${esc(k)}" ${k === state.levelKey ? 'selected' : ''}>${esc(label)}</option>`;
        }).join('');

        const filteredTimelineLessons = td.timelineLessons.filter(ls => {
            if (state.timelineSemester !== 'all' && ls.semester !== state.timelineSemester) return false;
            if (state.timelineFilter === 'completed' && ls.status !== 'completed') return false;
            if (state.timelineFilter === 'in_progress' && ls.status !== 'in_progress') return false;
            if (state.timelineFilter === 'planned' && ls.status !== 'planned') return false;
            return true;
        });

        // بناء خريطة الخط الزمني الأفقي لـ 34 أسبوعاً (التوزيع السنوي المقترح مقابل المنجز الفعلي)
        const roadmapBlocksHtml = td.timelineLessons
            .filter(ls => state.timelineSemester === 'all' || ls.semester === state.timelineSemester)
            .map(ls => {
                const spanWeeks = Math.max(1, (ls.proposedEndWeek - ls.proposedStartWeek) + 1);
                const statusBorder = ls.pct >= 100 ? '#059669' : (ls.pct > 0 ? '#0284c7' : '#cbd5e1');
                const statusBg = ls.pct >= 100 ? '#ecfdf5' : (ls.pct > 0 ? '#f0f9ff' : '#ffffff');
                const isCurrentWeekInLesson = td.currentSchoolWeek >= ls.proposedStartWeek && td.currentSchoolWeek <= ls.proposedEndWeek;
                return `
                    <div onclick="window.StructuredCahier.jumpToTimelineLesson('${escJsAttr(ls.lessonId)}', '${escJsAttr(ls.semester)}')" title="انقر للانتقال إلى هذا الدرس في دفتر النصوص" class="sc-timeline-strip-item" style="flex:${spanWeeks} 1 115px; min-width:115px; background:${statusBg}; border:1.5px solid ${isCurrentWeekInLesson ? '#1d4ed8' : statusBorder}; border-radius:8px; padding:7px 9px; cursor:pointer; position:relative;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:4px; font-size:0.69rem; font-weight:800; color:#475569; font-variant-numeric:tabular-nums; margin-bottom:3px;">
                            <span>أ${ls.proposedStartWeek}–أ${ls.proposedEndWeek} (${ls.plannedHours}س)</span>
                            ${isCurrentWeekInLesson ? `<span style="color:#1d4ed8; font-weight:900;">● الأسبوع الحالي</span>` : `<span style="color:${ls.pct >= 100 ? '#047857' : '#334155'};">${ls.pct}%</span>`}
                        </div>
                        <div dir="${isFr ? 'ltr' : 'rtl'}" style="font-size:0.76rem; font-weight:800; color:#0f172a; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:5px;">
                            ${ls.order}. ${esc(ls.title)}
                        </div>
                        <!-- Dual Bar: Proposed vs Actual -->
                        <div style="height:5px; background:#e2e8f0; border-radius:3px; overflow:hidden; margin-bottom:2px;" title="المفترض إنجازه حتى الأسبوع الحالي: ${ls.expectedLessonPct}%">
                            <div style="width:${ls.expectedLessonPct}%; height:100%; background:#94a3b8;"></div>
                        </div>
                        <div style="height:6px; background:#e2e8f0; border-radius:3px; overflow:hidden;" title="الإنجاز الفعلي: ${ls.pct}%">
                            <div style="width:${ls.pct}%; height:100%; background:${ls.pct >= 100 ? '#059669' : '#0284c7'};"></div>
                        </div>
                    </div>
                `;
            }).join('');

        // بناء البطاقات التسلسلية على الخط الزمني العمودي (الدروس -> المحاور -> الفقرات والملاحظات التوجيهية)
        const timelineCardsHtml = filteredTimelineLessons.map((ls) => {
            const nodeColor = ls.pct >= 100 ? '#059669' : (ls.pct > 0 ? '#0284c7' : '#94a3b8');
            const nodeBg = ls.pct >= 100 ? '#ecfdf5' : (ls.pct > 0 ? '#f0f9ff' : '#f8fafc');
            const actualWindowText = ls.firstActualDate
                ? (ls.firstActualDate === ls.lastActualDate
                    ? `أنجز يوم ${formatShortDate(ls.firstActualDate)} (أ${ls.firstActualWeek || '-'})`
                    : `من ${formatShortDate(ls.firstActualDate)} إلى ${formatShortDate(ls.lastActualDate)} (أ${ls.firstActualWeek || '-'}–أ${ls.lastActualWeek || '-'})`)
                : 'لم يبدأ تدوين الحصص بعد';

            const axesTimelineHtml = (ls.axes || []).map((ax) => {
                const axPct = ax.totalItems > 0 ? Math.round((ax.doneItems / ax.totalItems) * 100) : 0;
                const axStatusIcon = ax.isFullyDone ? '✓' : (ax.doneItems > 0 ? '⏳' : '○');
                const axStatusColor = ax.isFullyDone ? '#047857' : (ax.doneItems > 0 ? '#0369a1' : '#64748b');

                const parasTimelineHtml = (ax.paragraphs || []).map((p) => {
                    const pDone = p.isFullyDone;
                    const pPartial = !pDone && p.doneCount > 0;
                    const pColor = pDone ? '#047857' : (pPartial ? '#0369a1' : '#475569');
                    const pBg = pDone ? '#f0fdf4' : (pPartial ? '#f0f9ff' : '#ffffff');
                    const pBorder = pDone ? '#bbf7d0' : (pPartial ? '#bae6fd' : '#e2e8f0');

                    return `
                        <div class="sc-tl-para-box" style="background:${pBg}; border:1px solid ${pBorder}; border-radius:7px; padding:7px 10px;">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                                <label style="display:inline-flex; align-items:center; gap:7px; font-size:0.78rem; font-weight:800; color:${pColor}; cursor:pointer;">
                                    <input type="checkbox" ${pDone ? 'checked' : ''} onchange="window.StructuredCahier.toggleMatrixParagraphForClass('${escJsAttr(cls)}', '${escJsAttr(ls.lessonId)}', '${escJsAttr(ax.axisId)}', '${escJsAttr(p.paraId)}', this.checked)" style="width:15px; height:15px; accent-color:#059669; margin:0; cursor:pointer;" />
                                    <span dir="${isFr ? 'ltr' : 'rtl'}">${esc(p.title)}</span>
                                </label>
                                <div style="display:flex; align-items:center; gap:8px; font-size:0.71rem; font-weight:800; color:#475569; font-variant-numeric:tabular-nums;">
                                    <span>${p.doneCount}/${window.arCount ? window.arCount(p.totalCount, 'item') : p.totalCount + ' عناصر'}</span>
                                    ${p.lastDate ? `<span style="color:#047857;">✓ ${esc(formatShortDate(p.lastDate))} (أ${p.weekNum || '-'})</span>` : ''}
                                </div>
                            </div>
                            ${p.completedItems && p.completedItems.length > 0 ? `
                                <div style="font-size:0.72rem; color:#334155; margin-top:4px; padding-right:22px;">
                                    <strong style="color:#047857;">المنجز:</strong> ${esc(p.completedItems.join(' · '))}
                                </div>
                            ` : ''}
                            ${state.includeGuidanceNotesInAdminReport && p.guidanceNote ? `
                                <div style="font-size:0.71rem; color:#475569; margin-top:4px; padding-right:22px; border-top:1px dashed #e2e8f0; padding-top:3px;">
                                    <strong style="color:#1e3a8a;">الملاحظة التوجيهية:</strong> ${esc(p.guidanceNote)}
                                </div>
                            ` : ''}
                        </div>
                    `;
                }).join('');

                return `
                    <div class="sc-tl-axis-box" style="background:#f8fafc; border:1px solid #e2e8f0; border-right:3.5px solid ${axStatusColor}; border-radius:8px; padding:9px 12px; margin-bottom:8px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:7px;">
                            <div style="display:inline-flex; align-items:center; gap:7px; font-size:0.83rem; font-weight:900; color:#991b1b;">
                                <span style="color:${axStatusColor};">${axStatusIcon}</span>
                                <span dir="${isFr ? 'ltr' : 'rtl'}">المحور ${ax.axisOrder}: ${esc(ax.title)}</span>
                            </div>
                            <div style="font-size:0.73rem; font-weight:800; color:${axStatusColor}; font-variant-numeric:tabular-nums;">
                                منجز: ${ax.doneItems}/${ax.totalItems} (${axPct}%)
                            </div>
                        </div>
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:6px;">
                            ${parasTimelineHtml}
                        </div>
                    </div>
                `;
            }).join('');

            return `
                <div style="display:flex; gap:14px; position:relative; padding-bottom:16px;">
                    <!-- Vertical Timeline Rail & Node -->
                    <div style="display:flex; flex-direction:column; align-items:center; flex-shrink:0; width:36px;">
                        <div style="width:32px; height:32px; border-radius:50%; background:${nodeBg}; border:2.5px solid ${nodeColor}; color:${nodeColor}; display:flex; align-items:center; justify-content:center; font-size:0.82rem; font-weight:900; font-variant-numeric:tabular-nums; z-index:2;">
                            ${ls.order}
                        </div>
                        <div style="flex:1; width:2.5px; background:#cbd5e1; margin-top:4px;"></div>
                    </div>

                    <!-- Lesson Timeline Card -->
                    <div class="sc-tl-lesson-card" style="flex:1; min-width:0; background:#ffffff; border:1.5px solid ${ls.pct >= 100 ? '#86efac' : (ls.pct > 0 ? '#7dd3fc' : '#e2e8f0')}; border-radius:12px; padding:14px;">
                        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:10px; padding-bottom:10px; border-bottom:1px solid #f1f5f9;">
                            <div>
                                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                    <span style="font-size:0.73rem; font-weight:800; color:#1e3a8a; background:#eff6ff; padding:2px 8px; border-radius:5px;">
                                        ${esc(ls.semesterLabel)}
                                    </span>
                                    <h4 dir="${isFr ? 'ltr' : 'rtl'}" style="margin:0; font-size:0.96rem; font-weight:900; color:#0f172a;">
                                        الدرس ${ls.order}: ${esc(ls.title)}
                                    </h4>
                                    <span style="font-size:0.73rem; font-weight:800; color:${ls.pacingColor}; background:${ls.pacingBg}; padding:2px 9px; border-radius:5px;">
                                        ${esc(ls.pacingLabel)}
                                    </span>
                                </div>
                                <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; font-size:0.75rem; color:#475569; font-weight:700; margin-top:5px; font-variant-numeric:tabular-nums;">
                                    <span>📅 <strong>التوزيع السنوي المقترح:</strong> الأسبوع أ${ls.proposedStartWeek} إلى أ${ls.proposedEndWeek} (${window.arCount ? window.arCount(ls.plannedHours, 'hour') : ls.plannedHours + ' ساعات'} مقررة)</span>
                                    <span aria-hidden="true">·</span>
                                    <span>✓ <strong>الإنجاز الفعلي:</strong> ${ls.loggedHours} س مدونة · ${ls.doneItems}/${window.arCount ? window.arCount(ls.totalItems, 'item') : ls.totalItems + ' عنصر'} (${ls.pct}%) · ${esc(actualWindowText)}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>📝 <strong>مذكرة 142-08:</strong> ${esc(ls.examTarget)}</span>
                                </div>
                            </div>
                            <button type="button" class="sc-tl-open-btn" onclick="window.StructuredCahier.jumpToTimelineLesson('${escJsAttr(ls.lessonId)}', '${escJsAttr(ls.semester)}')" style="padding:6px 12px; border-radius:7px; border:1px solid #1e3a8a; background:#eff6ff; color:#1e3a8a; font-family:'Cairo',sans-serif; font-size:0.75rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                                فتح الدرس للتدوين ←
                            </button>
                        </div>

                        <!-- Dual Progress Comparison Bar (Proposed vs Actual) -->
                        <div class="sc-tl-dual-bar" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px; margin-bottom:12px; background:#f8fafc; padding:8px 12px; border-radius:8px; border:1px solid #e2e8f0; font-variant-numeric:tabular-nums;">
                            <div>
                                <div style="display:flex; justify-content:space-between; font-size:0.73rem; font-weight:800; color:#475569; margin-bottom:3px;">
                                    <span>التقدم المفترض وفق التوزيع السنوي (أ${td.currentSchoolWeek}):</span>
                                    <span>${ls.expectedLessonPct}%</span>
                                </div>
                                <div style="height:7px; background:#e2e8f0; border-radius:4px; overflow:hidden;">
                                    <div style="width:${ls.expectedLessonPct}%; height:100%; background:#64748b;"></div>
                                </div>
                            </div>
                            <div>
                                <div style="display:flex; justify-content:space-between; font-size:0.73rem; font-weight:800; color:${ls.pct >= 100 ? '#047857' : '#0369a1'}; margin-bottom:3px;">
                                    <span>نسبة الإنجاز الفعلي للمحاور والفقرات:</span>
                                    <span>${ls.pct}% (${ls.doneItems}/${ls.totalItems})</span>
                                </div>
                                <div style="height:7px; background:#e2e8f0; border-radius:4px; overflow:hidden;">
                                    <div style="width:${ls.pct}%; height:100%; background:${ls.pct >= 100 ? '#059669' : '#0284c7'};"></div>
                                </div>
                            </div>
                        </div>

                        <!-- Lesson Axes & Paragraphs Sequence -->
                        <div>
                            ${axesTimelineHtml}
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        host.innerHTML = `
            <div class="sc-timeline-card" style="background:#ffffff; border:1.5px solid #cbd5e1; border-radius:14px; padding:16px;">
                <!-- Timeline Executive Header -->
                <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; padding-bottom:12px; margin-bottom:12px; border-bottom:1px solid #e2e8f0;">
                    <div>
                        <h3 style="margin:0; font-size:1.02rem; font-weight:900; color:#0f172a;">
                            العرض الزمني للمقرر (Timeline View) — تسلسل الدروس والمحاور مقابل التوزيع السنوي المقترح
                        </h3>
                        <p style="margin:3px 0 0 0; font-size:0.77rem; color:#475569; font-weight:700;">
                            مقارنة مرئية مباشرة بين الإنجاز الفعلي في دفتر النصوص والتوزيع السنوي الرسمي (34 أسبوعاً دراسياً) وفق التوجيهات التربوية 2007
                        </p>
                    </div>
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <label class="sc-tl-guidance-toggle" style="display:inline-flex; align-items:center; gap:6px; font-size:0.76rem; font-weight:800; color:#1e3a8a; background:#eff6ff; padding:6px 10px; border-radius:7px; border:1px solid #bfdbfe; cursor:pointer;">
                            <input type="checkbox" ${state.includeGuidanceNotesInAdminReport ? 'checked' : ''} onchange="window.StructuredCahier.toggleIncludeGuidanceNotesInAdminReport(this.checked)" style="width:15px; height:15px; accent-color:#1e3a8a; margin:0; cursor:pointer;" />
                            <span>تضمين الملاحظات التوجيهية لكل فقرة</span>
                        </label>
                        <button type="button" onclick="window.StructuredCahier.exportToAdminComprehensiveReport()" style="padding:7px 14px; border-radius:8px; border:1px solid #1e3a8a; background:#1e3a8a; color:#ffffff; font-family:'Cairo',sans-serif; font-size:0.78rem; font-weight:800; cursor:pointer; white-space:nowrap;">
                            تصدير المحاور والفقرات المنجزة إلى التقرير الإداري الشامل
                        </button>
                    </div>
                </div>

                <!-- Executive Pacing Comparison KPIs -->
                <div class="sc-tl-kpi-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:10px; margin-bottom:14px; font-variant-numeric:tabular-nums;">
                    <div class="sc-tl-kpi-box" style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
                        <div style="font-size:0.74rem; color:#64748b; font-weight:800;">الأسبوع الدراسي والتقدم المقترح</div>
                        <div style="font-size:1.05rem; font-weight:900; color:#0f172a; margin-top:2px;">الأسبوع أ${td.currentSchoolWeek} / 34 (${td.expectedAnnualPct}%)</div>
                    </div>
                    <div class="sc-tl-kpi-box" style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:10px 12px;">
                        <div style="font-size:0.74rem; color:#15803d; font-weight:800;">نسبة الإنجاز الفعلي للمقرر</div>
                        <div style="font-size:1.05rem; font-weight:900; color:#047857; margin-top:2px;">${td.actualAnnualPct}% (${td.doneItemsAll}/${window.arCount ? window.arCount(td.totalItemsAll, 'item') : td.totalItemsAll + ' عنصر'})</div>
                    </div>
                    <div class="sc-tl-kpi-box" style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:10px; padding:10px 12px;">
                        <div style="font-size:0.74rem; color:#1d4ed8; font-weight:800;">المحاور والفقرات المنجزة</div>
                        <div style="font-size:1.05rem; font-weight:900; color:#1e3a8a; margin-top:2px;">${td.completedAxesCount}/${window.arCount ? window.arCount(td.totalPlannedAxes, 'axis') : td.totalPlannedAxes + ' محور'} · ${td.completedParagraphsCount}/${td.totalPlannedParagraphs} فقرة</div>
                    </div>
                    <div class="sc-tl-kpi-box" style="background:${td.globalPacingBg}; border:1px solid #cbd5e1; border-radius:10px; padding:10px 12px;">
                        <div style="font-size:0.74rem; color:#475569; font-weight:800;">إيقاع الإنجاز مقابل التوزيع السنوي</div>
                        <div style="font-size:0.95rem; font-weight:900; color:${td.globalPacingColor}; margin-top:3px;">${esc(td.globalPacingLabel)}</div>
                    </div>
                </div>

                <!-- Timeline Filter Toolbar -->
                <div class="sc-tl-toolbar" style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; padding:10px 12px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; margin-bottom:14px;">
                    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <label style="font-size:0.76rem; font-weight:800; color:#334155;">المسلك:</label>
                        <select onchange="window.StructuredCahier.setLevel(this.value)" style="padding:6px 10px; border-radius:7px; border:1px solid #cbd5e1; background:#ffffff; font-family:'Cairo',sans-serif; font-size:0.79rem; font-weight:700;">
                            ${trackOptions}
                        </select>
                        <div class="sc-tl-seg-group" style="display:inline-flex; background:#e2e8f0; padding:3px; border-radius:8px; gap:3px;">
                            ${[
                                { id: 'all', label: 'السنة كاملة (د1 + د2)' },
                                { id: 's1', label: 'الأسدس الأول (أ1–أ17)' },
                                { id: 's2', label: 'الأسدس الثاني (أ18–أ34)' }
                            ].map(s => `
                                <button type="button" class="${state.timelineSemester === s.id ? 'is-active' : ''}" onclick="window.StructuredCahier.setTimelineSemester('${s.id}')" style="padding:4px 10px; border-radius:6px; border:none; font-family:'Cairo',sans-serif; font-size:0.75rem; font-weight:800; cursor:pointer; background:${state.timelineSemester === s.id ? '#0f172a' : 'transparent'}; color:${state.timelineSemester === s.id ? '#ffffff' : '#475569'};">
                                    ${s.label}
                                </button>
                            `).join('')}
                        </div>
                    </div>
                    <div class="sc-tl-seg-group" style="display:inline-flex; background:#e2e8f0; padding:3px; border-radius:8px; gap:3px; flex-wrap:wrap;">
                        ${[
                            { id: 'all', label: 'جميع الدروس' },
                            { id: 'completed', label: 'المكتملة ✓' },
                            { id: 'in_progress', label: 'قيد الإنجاز ⏳' },
                            { id: 'planned', label: 'المبرمجة ○' }
                        ].map(f => `
                            <button type="button" class="${state.timelineFilter === f.id ? 'is-active' : ''}" onclick="window.StructuredCahier.setTimelineFilter('${window.escapeJsAttr(f.id)}')" style="padding:4px 10px; border-radius:6px; border:none; font-family:'Cairo',sans-serif; font-size:0.74rem; font-weight:800; cursor:pointer; background:${state.timelineFilter === f.id ? '#1e3a8a' : 'transparent'}; color:${state.timelineFilter === f.id ? '#ffffff' : '#475569'};">
                                ${f.label}
                            </button>
                        `).join('')}
                    </div>
                </div>

                <!-- Horizontal 34-Week Annual Distribution Roadmap Strip -->
                <div class="sc-tl-roadmap" style="margin-bottom:16px; background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:10px 12px;">
                    <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:8px; font-size:0.77rem; font-weight:800; color:#1e293b;">
                        <span>خريطة التوزيع السنوي المقترح على مدار الأسابيع (الشريط الرمادي: التوزيع السنوي المقترح · الشريط الملون: الإنجاز الفعلي)</span>
                        <span style="color:#1d4ed8;">● مؤشر الأسبوع الحالي: أ${td.currentSchoolWeek}</span>
                    </div>
                    <div style="display:flex; gap:6px; overflow-x:auto; padding-bottom:4px;">
                        ${roadmapBlocksHtml}
                    </div>
                </div>

                <!-- Vertical Chronological Timeline of Lessons, Axes, and Paragraphs -->
                <div>
                    ${timelineCardsHtml || `<div style="padding:24px; text-align:center; color:#64748b; font-size:0.85rem; font-weight:800;">لا توجد دروس مطابقة لفلتر العرض الزمني المحدد.</div>`}
                </div>
            </div>
        `;
    }

    // =========================================================================
    // 8. واجهة الأحداث التفاعلية العامة (Public Controller API)
    // =========================================================================
    function renderAll() {
        _isRenderingAll = true;
        try {
            syncStateWithActiveClass();
            renderModeSwitcher();
            renderCascadingSelectorPanel();
            renderTopNewLessonDropdownHost();
            if (state.mode === 'matrix') {
                renderInteractiveMatrixView();
            } else if (state.mode === 'book') {
                renderBookView();
            } else if (state.mode === 'timeline') {
                renderTimelineView();
            } else if (state.mode === 'inspection') {
                renderInspectionView();
            }
            applyModeVisibility();
            renderDetailedMathIn(['structuredCahierSelectorHost', 'structuredCahierMatrixHost', 'structuredCahierTimelineHost']);
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || '';
            syncWithOfficialAnnualDistribution(activeCls, { source: 'render_all' });
        } finally {
            _isRenderingAll = false;
        }
    }

    // مقارنة نسبة الإنجاز الفعلية بالنسبة المتوقعة في الأسبوع الدراسي الحالي (نفس القاعدة في الشاشة والطباعة)
    function getAnnualPacing(actualPct, refDateIso) {
        const todayIso = refDateIso || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
        const week = Math.max(1, Math.min(34, computeSchoolWeekNumber(todayIso) || 1));
        const expectedPct = Math.min(100, Math.round((week / 34) * 100));
        const actual = Math.max(0, Math.min(100, Math.round(Number(actualPct) || 0)));
        const diffPct = actual - expectedPct;
        if (diffPct >= 8) return { week, expectedPct, actualPct: actual, diffPct, status: 'ahead', label: `متقدم عن التوزيع السنوي بـ +${diffPct}%`, color: '#1d4ed8', bg: '#eff6ff', border: '#bfdbfe' };
        if (diffPct <= -12) return { week, expectedPct, actualPct: actual, diffPct, status: 'late', label: `متأخر عن التوزيع السنوي بـ ${Math.abs(diffPct)}%`, color: '#b91c1c', bg: '#fef2f2', border: '#fecaca' };
        return { week, expectedPct, actualPct: actual, diffPct, status: 'on_track', label: 'مساير للتوزيع السنوي الوزاري المعتمد', color: '#047857', bg: '#ecfdf5', border: '#bbf7d0' };
    }

    const StructuredCahier = {
        computeSchoolWeekNumber,
        getAnnualPacing,
        setExportDrawerOpen(open) { state.exportDrawerOpen = Boolean(open); },
        hasDetailedContent,
        buildUpgradePlan,
        applyUpgradePlan,
        setUpgradePanelOpen(open) { upgradeState.open = Boolean(open); renderAll(); },
        setUpgradeTarget(legacyLessonId, detailedLessonId) { upgradeState.targets[legacyLessonId] = detailedLessonId || ''; renderAll(); },
        setUpgradePercent(className, legacyLessonId, pct) {
            const n = Math.max(0, Math.min(100, Math.round(Number(pct))));
            upgradeState.percents[`${className}::${legacyLessonId}`] = Number.isFinite(n) ? n : 0;
            renderAll();
        },
        detectClassIsBiof,
        buildTodayPanelHtml,
        isDetailedContentActive,
        setDetailedContentMode,
        buildDetailedLessonsForLevel,
        getStructuredLessonsForTrack,
        getLessonOfficialMeta,
        getCompletedCahierReportForClass,
        buildAnnualTimelineDataset,
        getOfficialAnnualDistributionSyncState,
        getLessonAnnualDistributionProgress,
        syncWithOfficialAnnualDistribution,
        renderOfficialAnnualDistributionProgressCard,
        computeInspectionReadiness,
        getVisas,
        addVisa,
        deleteVisa,
        getParallelClassComparison,
        syncMissingFromLeader,

        submitVisaForm(targetClass) {
            const cls = targetClass || document.getElementById('lessonLogClassSelect')?.value || '';
            if (!cls) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('⚠️ يرجى اختيار القسم أولاً قبل تسجيل التأشيرة.', 'warning');
                }
                return null;
            }
            const role = document.getElementById('scVisaRole')?.value || 'inspector';
            const officerEl = document.getElementById('scVisaOfficer');
            const notesEl = document.getElementById('scVisaNotes');
            const officerName = (officerEl?.value || '').trim();
            const date = document.getElementById('scVisaDate')?.value || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
            const rawNotes = (notesEl?.value || '').trim();
            if (!rawNotes && !officerName) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('⚠️ يرجى إدخال ملاحظات التأشيرة أو اسم المؤشّر قبل الحفظ.', 'warning');
                }
                notesEl?.focus();
                return null;
            }
            const notes = rawNotes || 'تم الاطلاع والتأشير وفق المذكرة 155';
            const created = addVisa(cls, { role, officerName, date, notes });
            if (created) {
                if (officerEl) officerEl.value = '';
                if (notesEl) notesEl.value = '';
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('✓ تم حفظ التأشيرة الرسمية وتوثيقها في دفتر النصوص', 'success');
                }
                if (state.mode === 'inspection') renderInspectionView();
                renderModeSwitcher();
            }
            return created;
        },

        refresh(forceClass) {
            syncStateWithActiveClass(forceClass);
            renderAll();
        },

        toggleProgressCardExpanded(forceVal) {
            state.progressCardExpanded = typeof forceVal === 'boolean' ? forceVal : !state.progressCardExpanded;
            window._curriculumProgressExpanded = state.progressCardExpanded;
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            renderOfficialAnnualDistributionProgressCard(cls, state.progressCardExpanded);
            return state.progressCardExpanded;
        },

        toggleProgressCardAllParagraphs() {
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            const syncState = getOfficialAnnualDistributionSyncState(cls);
            const allLessons = syncState.timelineLessons || [];
            if (!state.progressCardExpandedLessons) state.progressCardExpandedLessons = new Set();
            if (state.progressCardExpandedLessons.size >= allLessons.length && allLessons.length > 0) {
                state.progressCardExpandedLessons.clear();
            } else {
                state.progressCardExpanded = true;
                window._curriculumProgressExpanded = true;
                allLessons.forEach(l => state.progressCardExpandedLessons.add(l.lessonId));
            }
            renderOfficialAnnualDistributionProgressCard(cls, state.progressCardExpanded);
        },

        setProgressCardSemester(sem) {
            state.progressCardSemester = (sem === 's1' || sem === 's2') ? sem : 'all';
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            renderOfficialAnnualDistributionProgressCard(cls, state.progressCardExpanded);
        },

        setProgressCardStatus(status) {
            state.progressCardStatus = ['all', 'completed', 'in_progress', 'planned'].includes(status) ? status : 'all';
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            renderOfficialAnnualDistributionProgressCard(cls, state.progressCardExpanded);
        },

        setProgressCardSearch(q) {
            state.progressCardSearch = q || '';
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            renderOfficialAnnualDistributionProgressCard(cls, state.progressCardExpanded, { listOnly: true });
        },

        toggleProgressCardLessonDrawer(lessonId) {
            if (!state.progressCardExpandedLessons) state.progressCardExpandedLessons = new Set();
            if (state.progressCardExpandedLessons.has(lessonId)) {
                state.progressCardExpandedLessons.delete(lessonId);
            } else {
                state.progressCardExpandedLessons.add(lessonId);
            }
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            renderOfficialAnnualDistributionProgressCard(cls, state.progressCardExpanded);
        },

        updateParagraphGuidanceNote(lessonId, axisId, paraId, noteText) {
            setParagraphGuidanceNote(state.levelKey, lessonId, axisId, paraId, noteText);
            persistDbSafely();
            if (state.mode === 'timeline') renderTimelineView();
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || '';
            syncWithOfficialAnnualDistribution(activeCls, { source: 'guidance_note_update' });
            if (typeof window.showAppToast === 'function') {
                window.showAppToast('✓ تم حفظ الملاحظة التوجيهية البيداغوجية للفقرة', 'info');
            }
        },

        toggleIncludeGuidanceNotesInAdminReport(enabled) {
            state.includeGuidanceNotesInAdminReport = Boolean(enabled);
            const store = ensureChecklistStore();
            store.__includeGuidanceNotesInAdminReport = state.includeGuidanceNotesInAdminReport;
            persistDbSafely();
            renderCascadingSelectorPanel();
            if (state.mode === 'timeline') renderTimelineView();
        },

        exportToAdminComprehensiveReport(options = {}) {
            const cls = options.className || document.getElementById('lessonLogClassSelect')?.value || '';
            const includeGuidanceNotes = options.includeGuidanceNotes !== undefined
                ? Boolean(options.includeGuidanceNotes)
                : state.includeGuidanceNotesInAdminReport;

            state.includeGuidanceNotesInAdminReport = includeGuidanceNotes;
            const store = ensureChecklistStore();
            store.__includeGuidanceNotesInAdminReport = includeGuidanceNotes;

            // إذا كانت هناك عناصر محددة حالياً في الجلسة ولم تُحفظ بعد، نحفظها أولاً حتى تظهر في التقرير الإداري
            const activeLs = getActiveLesson();
            if (cls && activeLs && state.pendingChecks.size > 0) {
                const selectedKeys = Array.from(state.pendingChecks);
                syncCheckedItemsToLessonLog(cls, activeLs, selectedKeys, {
                    date: document.getElementById('lessonLogDate')?.value || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA')),
                    lang: state.lang,
                    part: state.part
                });
                state.pendingChecks.clear();
            }

            if (window.db) {
                window.db.adminReportCahierConfig = {
                    includeCahierAxes: true,
                    includeCahierGuidanceNotes: includeGuidanceNotes,
                    classFilter: cls || '__ALL__',
                    exportedAt: new Date().toISOString()
                };
            }
            persistDbSafely();
            renderAll();

            const report = getCompletedCahierReportForClass(cls, { includeGuidanceNotes });

            if (typeof window.openAdminComprehensivePdfModal === 'function') {
                window.openAdminComprehensivePdfModal({
                    classFilter: cls || '__ALL__',
                    includeCahierAxes: true,
                    includeCahierGuidanceNotes: includeGuidanceNotes
                });
            }

            if (typeof window.showAppToast === 'function') {
                window.showAppToast(
                    `✓ تم تصدير ${window.arCount ? window.arCount(report.completedAxesCount, 'axis') : report.completedAxesCount + ' محور'} و${report.completedParagraphsCount} فقرة منجزة إلى التقرير الإداري الشامل${includeGuidanceNotes ? ' (مع الملاحظات التوجيهية)' : ''}`,
                    'success'
                );
            }

            return {
                className: cls,
                includeGuidanceNotes,
                report
            };
        },

        setTimelineSemester(sem) {
            state.timelineSemester = (sem === 's1' || sem === 's2') ? sem : 'all';
            renderTimelineView();
        },

        setTimelineFilter(filter) {
            state.timelineFilter = ['all', 'completed', 'in_progress', 'planned'].includes(filter) ? filter : 'all';
            renderTimelineView();
        },

        jumpToTimelineLesson(lessonId, semesterKey) {
            state.mode = 'selector';
            state.part = 'lessons';
            if (semesterKey) state.semester = semesterKey;
            state.selectedLessonId = lessonId;
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            renderAll();
        },

        toggleNewLessonDropdown(ev, anchor) {
            if (ev && typeof ev.stopPropagation === 'function') {
                ev.stopPropagation();
            }
            const targetAnchor = anchor === 'top' ? 'top' : 'selector';
            if (state.showNewLessonDropdown && state.newLessonDropdownAnchor === targetAnchor) {
                state.showNewLessonDropdown = false;
            } else {
                state.showNewLessonDropdown = true;
                state.newLessonDropdownAnchor = targetAnchor;
                if (targetAnchor === 'selector' && (state.mode === 'matrix' || state.mode === 'timeline')) {
                    state.mode = 'selector';
                    applyModeVisibility();
                }
            }
            renderCascadingSelectorPanel();
            renderTopNewLessonDropdownHost();
        },

        closeNewLessonDropdown() {
            state.showNewLessonDropdown = false;
            renderCascadingSelectorPanel();
            renderTopNewLessonDropdownHost();
        },

        setNewLessonDropdownScope(scope) {
            state.newLessonDropdownScope = scope === 'track' ? 'track' : 'all_tracks';
            renderCascadingSelectorPanel();
            renderTopNewLessonDropdownHost();
        },

        setNewLessonSearchQuery(q) {
            state.newLessonSearchQuery = q || '';
            renderCascadingSelectorPanel();
            renderTopNewLessonDropdownHost();
        },

        onNewLessonMasterSelectChange(val) {
            if (!val) return;
            const parts = String(val).split('::');
            if (parts.length >= 3) {
                const [tKey, semKey, lessonId] = parts;
                this.selectAndStartNewOfficialLesson(tKey, lessonId, semKey);
            }
        },

        selectAndStartNewOfficialLesson(trackKey, lessonId, semesterKey) {
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            state.mode = 'selector';
            state.part = 'lessons';
            if (trackKey) state.levelKey = trackKey;
            if (semesterKey) state.semester = semesterKey;
            state.selectedLessonId = lessonId;
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.showNewLessonDropdown = false;
            state.pendingChecks.clear();

            const lesson = getActiveLesson();
            if (lesson) {
                // تحديد أول فقرة غير منجزة (أو الفقرة الأولى عند بدء الدرس لأول مرة) تلقائياً
                let picked = false;
                for (const ax of (lesson.axes || [])) {
                    for (const p of (ax.paragraphs || [])) {
                        const uncompleted = (p.items || [])
                            .map((_, idx) => makeItemKey(lesson.id, ax.id, p.id, idx))
                            .filter(k => !cls || !getClassCheckRecord(cls, k));
                        if (uncompleted.length > 0) {
                            uncompleted.forEach(k => state.pendingChecks.add(k));
                            picked = true;
                            break;
                        }
                    }
                    if (picked) break;
                }
                if (!picked && lesson.axes && lesson.axes[0] && lesson.axes[0].paragraphs && lesson.axes[0].paragraphs[0]) {
                    const ax0 = lesson.axes[0];
                    const p0 = ax0.paragraphs[0];
                    (p0.items || []).forEach((_, idx) => {
                        state.pendingChecks.add(makeItemKey(lesson.id, ax0.id, p0.id, idx));
                    });
                }

                // تعبئة عنوان الدرس في النموذج ومزامنة المحاور
                const numInput = document.getElementById('lessonLogNumber');
                if (numInput) {
                    numInput.value = lesson.title;
                    if (typeof window.onLessonLogNumberChanged === 'function') {
                        window.onLessonLogNumberChanged(lesson.title);
                    }
                }
                if (state.pendingChecks.size > 0) {
                    const structuredAxes = buildStructuredAxesFromSelection(lesson, state.pendingChecks);
                    const summary = buildSummaryFromStructuredAxes(lesson, structuredAxes, state.lang);
                    const titleHidden = document.getElementById('lessonLogTitle');
                    if (titleHidden) titleHidden.value = structuredAxes.map(a => a.title).join(' | ');
                    if (typeof window.setLessonLogAxesFields === 'function') {
                        window.setLessonLogAxesFields(structuredAxes);
                    }
                    const summaryEl = document.getElementById('lessonLogSummary');
                    if (summaryEl) summaryEl.value = summary;
                }
            }

            renderAll();

            const selectorHost = document.getElementById('structuredCahierSelectorHost');
            if (selectorHost && typeof selectorHost.scrollIntoView === 'function') {
                selectorHost.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }

            if (lesson && typeof window.showAppToast === 'function') {
                window.showAppToast(`✓ تم إدراج الدرس الجديد: «${lesson.title}» وتجهيز فقرته الأولى وفق التوجيهات التربوية`, 'success');
            }
        },

        // ---- Drag & Drop Reordering for Axes and Paragraphs ----
        onAxisDragStart(ev, lessonId, axisId) {
            if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
            state.dragContext = { type: 'axis', lessonId, axisId };
            if (ev && ev.dataTransfer) {
                ev.dataTransfer.effectAllowed = 'move';
                try { ev.dataTransfer.setData('text/plain', `axis::${lessonId}::${axisId}`); } catch (e) {}
            }
        },

        onAxisDragOver(ev) {
            if (!state.dragContext || state.dragContext.type !== 'axis') return;
            if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
            if (ev && ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
        },

        onAxisDrop(ev, lessonId, targetAxisId) {
            if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
            if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
            const ctx = state.dragContext;
            state.dragContext = null;
            if (!ctx || ctx.type !== 'axis' || ctx.lessonId !== lessonId || ctx.axisId === targetAxisId) return;
            this.reorderAxes(lessonId, ctx.axisId, targetAxisId);
        },

        onParagraphDragStart(ev, lessonId, axisId, paraId) {
            if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
            state.dragContext = { type: 'paragraph', lessonId, axisId, paraId };
            if (ev && ev.dataTransfer) {
                ev.dataTransfer.effectAllowed = 'move';
                try { ev.dataTransfer.setData('text/plain', `para::${lessonId}::${axisId}::${paraId}`); } catch (e) {}
            }
        },

        onParagraphDragOver(ev) {
            if (!state.dragContext || state.dragContext.type !== 'paragraph') return;
            if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
            if (ev && ev.dataTransfer) ev.dataTransfer.dropEffect = 'move';
        },

        onParagraphDrop(ev, lessonId, axisId, targetParaId) {
            if (ev && typeof ev.preventDefault === 'function') ev.preventDefault();
            if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
            const ctx = state.dragContext;
            state.dragContext = null;
            if (!ctx || ctx.type !== 'paragraph' || ctx.lessonId !== lessonId || ctx.axisId !== axisId || ctx.paraId === targetParaId) return;
            this.reorderParagraphs(lessonId, axisId, ctx.paraId, targetParaId);
        },

        reorderAxes(lessonId, fromAxisId, toAxisId) {
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson || !Array.isArray(lesson.axes)) return;
            const ids = lesson.axes.map(a => a.id);
            const fromIdx = ids.indexOf(fromAxisId);
            const toIdx = ids.indexOf(toAxisId);
            if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

            ids.splice(fromIdx, 1);
            ids.splice(toIdx, 0, fromAxisId);

            const store = ensureChecklistStore();
            if (!store.__customOrder || typeof store.__customOrder !== 'object') store.__customOrder = {};
            if (!store.__customOrder[lessonId] || typeof store.__customOrder[lessonId] !== 'object') {
                store.__customOrder[lessonId] = { axesOrder: [], paragraphsOrder: {} };
            }
            store.__customOrder[lessonId].axesOrder = ids;
            persistDbSafely();
            renderAll();
            if (typeof window.showAppToast === 'function') {
                window.showAppToast('✓ تم تحديث ترتيب محاور الدرس وفق التخصيص الجديد', 'info');
            }
        },

        moveAxisStep(lessonId, axisId, delta) {
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson || !Array.isArray(lesson.axes)) return;
            const ids = lesson.axes.map(a => a.id);
            const idx = ids.indexOf(axisId);
            const targetIdx = idx + (Number(delta) || 0);
            if (idx < 0 || targetIdx < 0 || targetIdx >= ids.length) return;
            this.reorderAxes(lessonId, axisId, ids[targetIdx]);
        },

        reorderParagraphs(lessonId, axisId, fromParaId, toParaId) {
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson || !Array.isArray(lesson.axes)) return;
            const ax = lesson.axes.find(a => a.id === axisId);
            if (!ax || !Array.isArray(ax.paragraphs)) return;
            const ids = ax.paragraphs.map(p => p.id);
            const fromIdx = ids.indexOf(fromParaId);
            const toIdx = ids.indexOf(toParaId);
            if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;

            ids.splice(fromIdx, 1);
            ids.splice(toIdx, 0, fromParaId);

            const store = ensureChecklistStore();
            if (!store.__customOrder || typeof store.__customOrder !== 'object') store.__customOrder = {};
            if (!store.__customOrder[lessonId] || typeof store.__customOrder[lessonId] !== 'object') {
                store.__customOrder[lessonId] = { axesOrder: [], paragraphsOrder: {} };
            }
            if (!store.__customOrder[lessonId].paragraphsOrder || typeof store.__customOrder[lessonId].paragraphsOrder !== 'object') {
                store.__customOrder[lessonId].paragraphsOrder = {};
            }
            store.__customOrder[lessonId].paragraphsOrder[axisId] = ids;
            persistDbSafely();
            renderAll();
            if (typeof window.showAppToast === 'function') {
                window.showAppToast('✓ تم تحديث ترتيب فقرات المحور بنجاح', 'info');
            }
        },

        moveParagraphStep(lessonId, axisId, paraId, delta) {
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson || !Array.isArray(lesson.axes)) return;
            const ax = lesson.axes.find(a => a.id === axisId);
            if (!ax || !Array.isArray(ax.paragraphs)) return;
            const ids = ax.paragraphs.map(p => p.id);
            const idx = ids.indexOf(paraId);
            const targetIdx = idx + (Number(delta) || 0);
            if (idx < 0 || targetIdx < 0 || targetIdx >= ids.length) return;
            this.reorderParagraphs(lessonId, axisId, paraId, ids[targetIdx]);
        },

        resetLessonCustomOrder(lessonId) {
            const store = ensureChecklistStore();
            if (store.__customOrder && store.__customOrder[lessonId]) {
                delete store.__customOrder[lessonId];
                persistDbSafely();
                renderAll();
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('↺ تمت استعادة التسلسل الوزاري الأصلي لمحاور وفقرات الدرس', 'info');
                }
            }
        },

        // ---- Massar Automatic Linking & One-Click Sync/Export ----
        toggleMassarAutoSync(enabled) {
            state.massarAutoSync = Boolean(enabled);
            const store = ensureChecklistStore();
            store.__massarAutoSync = state.massarAutoSync;
            persistDbSafely();
            renderCascadingSelectorPanel();
            if (typeof window.showAppToast === 'function') {
                window.showAppToast(
                    state.massarAutoSync
                        ? '✓ ستُجهَّز الحصص تلقائياً لملف مسار (CSV). لا يُرسل شيء إلى منصة مسار: صدّر الملف وارفعه يدوياً.'
                        : 'تم إيقاف التجهيز التلقائي لملف مسار',
                    'info'
                );
            }
        },

        syncAndExportToMassar(targetClass) {
            const cls = targetClass || document.getElementById('lessonLogClassSelect')?.value || '';
            if (!cls) {
                if (typeof window.notifySafeToast === 'function') window.notifySafeToast('يرجى اختيار القسم أولاً.');
                return null;
            }
            if (!window.db) window.db = {};
            if (!window.db.lessonLogs) window.db.lessonLogs = {};
            if (!Array.isArray(window.db.lessonLogs[cls])) window.db.lessonLogs[cls] = [];

            // 1. إذا كانت هناك عناصر محددة حالياً في الشجرة ولم تُحفظ بعد، نحفظها ونربطها تلقائياً
            const activeLs = getActiveLesson();
            if (activeLs && state.pendingChecks.size > 0) {
                const selectedKeys = Array.from(state.pendingChecks);
                syncCheckedItemsToLessonLog(cls, activeLs, selectedKeys, {
                    date: document.getElementById('lessonLogDate')?.value || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA')),
                    lang: state.lang,
                    part: state.part
                });
                state.pendingChecks.clear();
            }

            // 2. مزامنة كافة الحصص المسجلة للقسم مع سجل منظومة مسار
            const logs = window.db.lessonLogs[cls];
            const nowIso = new Date().toISOString();
            let newlySynced = 0;
            logs.forEach((l, idx) => {
                if (!l) return;
                if (!l.massarSynced) newlySynced++;
                l.massarSynced = true;
                l.massarTrack = l.massarTrack || state.levelKey;
                l.massarSemester = l.massarSemester || state.semester || 's1';
                l.massarSyncCode = l.massarSyncCode || `MSR-${state.levelKey}-${l.weekNum || (idx + 1)}-${l.sessionNum || (idx + 1)}`;
                l.massarSyncedAt = nowIso;
                registerMassarSyncedRecord(cls, l);
            });

            persistDbSafely();
            renderAll();

            // 3. توليد وتصدير ملف CSV المتوافق مع منظومة مسار
            const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
            const trackObj = cur[state.levelKey] || {};
            const tp = (window.db && window.db.teacherProfile) || {};
            const st = (window.db && window.db.settings) || {};

            let csvContent = '';
            if (window.MassarIO && typeof window.MassarIO.buildMassarCahierTextesCsvExport === 'function') {
                csvContent = window.MassarIO.buildMassarCahierTextesCsvExport(logs, cls, {
                    trackCode: state.levelKey,
                    trackName: trackObj.shortName || trackObj.name || state.levelKey,
                    teacherName: tp.name || st.teacherName || '',
                    schoolYear: tp.academicYear || st.schoolYear || getCurrentMoroccanSchoolYear().replace(/\s+/g, '')
                });
            } else {
                const safeCsvCell = (v) => (typeof window.csvSafeCell === 'function')
                    ? window.csvSafeCell(v)
                    : `"${(/^[=+\-@\t\r]/.test(String(v ?? '')) ? "'" + String(v ?? '') : String(v ?? '')).replace(/"/g, '""')}"`;
                const header = 'رقم الحصة;تاريخ الإنجاز;القسم;عنوان الدرس;المحاور المنجزة;معرف مسار';
                const rows = logs.map((l, i) => [l.sessionNum || (i + 1), l.date || '', cls, l.number || '', l.title || '', l.massarSyncCode || ''].map(safeCsvCell).join(';'));
                csvContent = '\uFEFF' + [header, ...rows].join('\r\n');
            }

            try {
                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                const safeCls = String(cls).replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, '_');
                a.href = url;
                a.download = `Massar_Cahier_Textes_${safeCls}.csv`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            } catch (e) {}

            if (typeof window.showAppToast === 'function') {
                window.showAppToast(`✓ تم تجهيز ${window.arCount ? window.arCount(logs.length, 'session') : logs.length + ' حصة'} للقسم «${cls}» وتنزيل ملف مسار (CSV). ارفعه يدوياً إلى منصة مسار.`, 'success');
            }

            return {
                className: cls,
                totalSynced: logs.length,
                newlySynced,
                csvContent
            };
        },

        setMode(mode) {
            const validModes = ['selector', 'manual', 'matrix', 'book', 'timeline', 'inspection'];
            state.mode = validModes.includes(mode) ? mode : 'selector';
            if (state.mode === 'book' && state.part !== 'lessons') {
                state.part = 'lessons';
                state.pendingChecks.clear();
            }
            state.showManualEditor = (state.mode === 'manual');
            if (state.mode === 'manual') {
                populateManualFormFieldsFromCurrentSelection(true);
            }
            renderAll();
        },

        setPart(part) {
            state.part = (part === 'startup' || part === 'exams' || part === 'annex') ? part : 'lessons';
            state.selectedLessonId = '';
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.matrixLessonId = 'all';
            state.pendingChecks.clear();
            renderAll();
        },

        setLevel(levelKey) {
            state.levelKey = levelKey || '2BAC_EXP';
            state.selectedLessonId = '';
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.matrixLessonId = 'all';
            state.pendingChecks.clear();
            renderAll();
        },

        setLang(lang) {
            state.lang = lang === 'fr' ? 'fr' : 'ar';
            state.selectedLessonId = '';
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.matrixLessonId = 'all';
            state.pendingChecks.clear();
            renderAll();
        },

        setSemester(sem) {
            state.semester = sem || 's1';
            state.selectedLessonId = '';
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.matrixLessonId = 'all';
            state.pendingChecks.clear();
            renderAll();
        },

        setLesson(lessonId) {
            state.selectedLessonId = lessonId;
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.selectorSearch = '';
            state.pendingChecks.clear();
            renderCascadingSelectorPanel();
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || '';
            syncWithOfficialAnnualDistribution(activeCls, { source: 'set_lesson', lessonId });
        },

        setAxis(axisId) {
            state.selectedAxisId = axisId || 'all';
            state.selectedParagraphId = 'all';
            renderCascadingSelectorPanel();
        },

        setParagraph(paraId) {
            state.selectedParagraphId = paraId || 'all';
            renderCascadingSelectorPanel();
        },

        setSelectorSearch(q) {
            state.selectorSearch = String(q || '');
            renderCascadingSelectorPanel();
            const inp = document.getElementById('scSelectorTreeSearch');
            if (inp) {
                try {
                    inp.focus();
                    const len = inp.value.length;
                    inp.setSelectionRange(len, len);
                } catch (e) {}
            }
        },

        addCustomItemFromInput(lessonId, axisId, paraId, inputId) {
            const inputEl = document.getElementById(inputId);
            const rawVal = inputEl ? String(inputEl.value || '').trim() : '';
            if (!rawVal) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('أدخل نص التمرين أو العنصر أولاً (مثال: تمرين 4 ص 38)', 'warning');
                }
                return;
            }
            const store = ensureChecklistStore();
            if (!store.__customItems || typeof store.__customItems !== 'object') {
                store.__customItems = {};
            }
            const cKey = `${lessonId}::${axisId}::${paraId}`;
            if (!Array.isArray(store.__customItems[cKey])) {
                store.__customItems[cKey] = [];
            }
            if (!store.__customItems[cKey].includes(rawVal)) {
                store.__customItems[cKey].push(rawVal);
            }
            const updatedLessons = getFilteredLessons();
            const targetLesson = updatedLessons.find(l => l.id === lessonId);
            const targetAxis = targetLesson && (targetLesson.axes || []).find(a => a.id === axisId);
            const targetPara = targetAxis && (targetAxis.paragraphs || []).find(p => p.id === paraId);
            if (targetPara && Array.isArray(targetPara.items)) {
                const newIdx = targetPara.items.indexOf(rawVal);
                if (newIdx >= 0) {
                    state.pendingChecks.add(makeItemKey(lessonId, axisId, paraId, newIdx));
                }
            }
            persistDbSafely();
            renderCascadingSelectorPanel();
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || '';
            syncWithOfficialAnnualDistribution(activeCls, { source: 'add_custom_item', lessonId, axisId, paraId });
            if (typeof window.showAppToast === 'function') {
                window.showAppToast(`✓ تمت إضافة «${rawVal}» وتحديده في الفقرة`, 'success');
            }
        },

        uncheckItemsFromDeletedLog(className, deletedLog) {
            if (!className || !deletedLog) return;
            const remainingLogs = (window.db && window.db.lessonLogs && Array.isArray(window.db.lessonLogs[className]))
                ? window.db.lessonLogs[className].filter(l => l && String(l.id) !== String(deletedLog.id))
                : [];
            const stillReferenced = new Set();
            remainingLogs.forEach(l => {
                if (Array.isArray(l.cahierItemIds)) {
                    l.cahierItemIds.forEach(k => stillReferenced.add(k));
                }
            });
            if (Array.isArray(deletedLog.cahierItemIds)) {
                deletedLog.cahierItemIds.forEach(k => {
                    if (!stillReferenced.has(k)) {
                        setClassCheckRecord(className, k, null);
                    }
                });
            }
            const store = ensureChecklistStore();
            if (store.__massarSyncRegistry && store.__massarSyncRegistry[className] && store.__massarSyncRegistry[className].records) {
                delete store.__massarSyncRegistry[className].records[deletedLog.id];
            }
            persistDbSafely();
            syncWithOfficialAnnualDistribution(className, { source: 'delete_lesson_log' });
            renderAll();
        },

        togglePendingItem(key) {
            if (state.pendingChecks.has(key)) state.pendingChecks.delete(key);
            else state.pendingChecks.add(key);
            renderCascadingSelectorPanel();
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || '';
            syncWithOfficialAnnualDistribution(activeCls, { source: 'toggle_item', itemKey: key });
        },

        toggleParagraphItems(lessonId, axisId, paraId, checked) {
            const allLessons = getStructuredLessonsForTrack(state.levelKey, state.lang, state.part);
            const lesson = allLessons.find(l => l.id === lessonId) || getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            state.selectedLessonId = lesson.id;
            const ax = (lesson.axes || []).find(a => a.id === axisId);
            const p = ax && (ax.paragraphs || []).find(pr => pr.id === paraId);
            if (!p) return;
            const itemKeys = (p.items || []).map((_, idx) => makeItemKey(lessonId, axisId, paraId, idx));
            const shouldCheck = typeof checked === 'boolean'
                ? checked
                : !itemKeys.every(k => state.pendingChecks.has(k));
            itemKeys.forEach(key => {
                if (shouldCheck) state.pendingChecks.add(key);
                else state.pendingChecks.delete(key);
            });
            renderCascadingSelectorPanel();
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || '';
            syncWithOfficialAnnualDistribution(activeCls, { source: 'toggle_paragraph', lessonId, axisId, paraId, checked: shouldCheck });
        },

        toggleAxisItems(lessonId, axisId, checked) {
            const allLessons = getStructuredLessonsForTrack(state.levelKey, state.lang, state.part);
            const lesson = allLessons.find(l => l.id === lessonId) || getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            state.selectedLessonId = lesson.id;
            const ax = (lesson.axes || []).find(a => a.id === axisId);
            if (!ax) return;
            const itemKeys = [];
            (ax.paragraphs || []).forEach(p => {
                (p.items || []).forEach((_, idx) => {
                    itemKeys.push(makeItemKey(lessonId, axisId, p.id, idx));
                });
            });
            const shouldCheck = typeof checked === 'boolean'
                ? checked
                : !itemKeys.every(k => state.pendingChecks.has(k));
            itemKeys.forEach(key => {
                if (shouldCheck) state.pendingChecks.add(key);
                else state.pendingChecks.delete(key);
            });
            renderCascadingSelectorPanel();
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || '';
            syncWithOfficialAnnualDistribution(activeCls, { source: 'toggle_axis', lessonId, axisId, checked: shouldCheck });
        },

        selectRemainingInAxis(lessonId, axisId) {
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            const lesson = getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            const ax = (lesson.axes || []).find(a => a.id === axisId);
            if (!ax) return;
            let added = 0;
            (ax.paragraphs || []).forEach(p => {
                (p.items || []).forEach((_, idx) => {
                    const key = makeItemKey(lessonId, axisId, p.id, idx);
                    if (!cls || !getClassCheckRecord(cls, key)) {
                        state.pendingChecks.add(key);
                        added++;
                    }
                });
            });
            if (added === 0 && typeof window.showAppToast === 'function') {
                window.showAppToast('جميع عناصر هذا المحور منجزة مسبقاً لهذا القسم ✓', 'info');
            }
            renderCascadingSelectorPanel();
            syncWithOfficialAnnualDistribution(cls, { source: 'select_remaining_in_axis', lessonId, axisId });
        },

        selectNextPendingBatch() {
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            const lesson = getActiveLesson();
            if (!lesson) return;
            state.pendingChecks.clear();
            let picked = false;
            for (const ax of (lesson.axes || [])) {
                if (state.selectedAxisId !== 'all' && ax.id !== state.selectedAxisId) continue;
                for (const p of (ax.paragraphs || [])) {
                    const uncompleted = (p.items || [])
                        .map((_, idx) => makeItemKey(lesson.id, ax.id, p.id, idx))
                        .filter(k => !cls || !getClassCheckRecord(cls, k));
                    if (uncompleted.length > 0) {
                        uncompleted.forEach(k => state.pendingChecks.add(k));
                        picked = true;
                        break;
                    }
                }
                if (picked) break;
            }
            if (!picked && typeof window.showAppToast === 'function') {
                window.showAppToast('جميع فقرات هذا الدرس منجزة بالفعل ✓ يمكنك الانتقال للدرس الموالي', 'info');
            }
            renderCascadingSelectorPanel();
            syncWithOfficialAnnualDistribution(cls, { source: 'select_next_pending_batch' });
        },

        clearPendingChecks() {
            state.pendingChecks.clear();
            renderCascadingSelectorPanel();
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || '';
            syncWithOfficialAnnualDistribution(activeCls, { source: 'clear_pending_checks' });
        },

        toggleParallelTarget(className) {
            if (state.parallelTargets.has(className)) {
                if (state.parallelTargets.size > 1) state.parallelTargets.delete(className);
            } else {
                state.parallelTargets.add(className);
            }
            renderCascadingSelectorPanel();
        },

        applyQuickHomework(val) {
            const hwInput = document.getElementById('lessonLogHomework');
            if (hwInput) hwInput.value = val || '';
        },

        applyQuickNote(val) {
            const noteInput = document.getElementById('lessonLogNotes');
            if (noteInput) noteInput.value = val || '';
        },

        toggleManualEditor() {
            const nextMode = (state.mode === 'manual' || state.showManualEditor) ? 'selector' : 'manual';
            this.setMode(nextMode);
        },

        setManualEditorOpen(open) {
            const shouldOpen = Boolean(open);
            this.setMode(shouldOpen ? 'manual' : 'selector');
        },

        // تهيئة حصة "تصحيح الفرض وتحليل الأخطاء" مرتبطة بفرض مدون لم تُسجل حصة تصحيحه بعد
        prepareCorrectionSessionForExam(examDate, examNum) {
            this.setMode('manual');
            setTimeout(() => {
                const typeSelect = document.getElementById('lessonLogSessionType');
                if (typeSelect) {
                    typeSelect.value = 'correction';
                    if (typeof window.onLessonLogSessionTypeChanged === 'function') window.onLessonLogSessionTypeChanged('correction');
                }
                const numberInput = document.getElementById('lessonLogNumber');
                if (numberInput) numberInput.value = `تصحيح الفرض المحروس رقم ${examNum}`;
                const summaryInput = document.getElementById('lessonLogSummary');
                if (summaryInput && !summaryInput.value.trim()) {
                    summaryInput.value = [
                        `تصحيح جماعي للفرض المحروس رقم ${examNum} المنجز بتاريخ ${formatShortDate(examDate)}.`,
                        '- تحليل الأخطاء الشائعة وتصنيفها حسب المستويات المهارية (تطبيق مباشر / استحضار وتوليف / استدلال).',
                        '- تصحيح نموذجي للتمارين ومقارنة الإنجازات بمعايير التنقيط.',
                        '- تحديد التلاميذ المتعثرين واقتراح أنشطة الدعم والمعالجة.'
                    ].join('\n');
                }
                const card = document.getElementById('lessonLogFormCard');
                if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast(`تمت تهيئة حصة تصحيح الفرض رقم ${examNum}: راجع التاريخ والمحتوى ثم احفظ.`, 'info');
                }
            }, 120);
        },

        fillManualFormFromChecks() {
            const lesson = getActiveLesson();
            if (!lesson) return;
            if (state.pendingChecks.size === 0) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('يرجى وضع علامة (✓) على فقرة أو عنصر واحد على الأقل أولاً', 'warning');
                }
                return;
            }
            this.setMode('manual');
        },

        saveCheckedSessionDirectly() {
            const activeClass = document.getElementById('lessonLogClassSelect')?.value || '';
            if (!activeClass) {
                if (typeof window.notifySafeToast === 'function') window.notifySafeToast('يرجى اختيار القسم أولاً.');
                return;
            }
            // تمرين مكتوب في خانة "+ تمرين 4 ص 38" دون الضغط على "إضافة": نضيفه ونحدده قبل الحفظ بدل إهماله بصمت
            // نلتقط كل القيم أولاً لأن كل إضافة تعيد رسم اللوحة وتُفرغ الخانات
            const pendingCustomItems = Array.from(document.querySelectorAll('#lessonLogFormCard .sc-custom-input'))
                .filter(inp => inp.id && String(inp.value || '').trim() !== '')
                .map(inp => ({ id: inp.id, value: String(inp.value).trim() }));
            pendingCustomItems.forEach(({ id, value }) => {
                const freshInput = document.getElementById(id);
                if (!freshInput) return;
                freshInput.value = value;
                freshInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
            });
            if ((state.mode === 'manual' || state.showManualEditor) && state.pendingChecks.size === 0 && typeof window.saveLessonLog === 'function') {
                window.saveLessonLog();
                return;
            }
            const lesson = getActiveLesson();
            if (!lesson) return;
            if (state.pendingChecks.size === 0) {
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('يرجى وضع علامة (✓) على فقرة أو عنصر واحد على الأقل قبل الحفظ', 'warning');
                }
                return;
            }

            // لا نحفظ حصة بتوقيت مفترض: يجب أن يحدده جدول الحصص أو الأستاذ
            if (typeof window.requireLessonLogFormTimeSlot === 'function' && window.requireLessonLogFormTimeSlot() === null) return;

            const targets = state.parallelTargets.size > 0 ? Array.from(state.parallelTargets) : [activeClass];
            const date = document.getElementById('lessonLogDate')?.value || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));

            // تاريخ مستقبلي = غالباً خطأ في الإدخال (الدفتر يوثق حصصاً منجزة): نطلب التأكيد قبل الحفظ
            const todayIso = (typeof window.formatLocalDate === 'function') ? window.formatLocalDate() : (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
            if (!state._futureDateConfirmed && date > todayIso) {
                const toDmy = (iso) => String(iso).split('-').reverse().join('/');
                const msg = `تاريخ الحصة (${toDmy(date)}) لاحق لتاريخ اليوم (${toDmy(todayIso)}).\nدفتر النصوص يوثق الحصص المنجزة فعلاً. هل تريد الحفظ بهذا التاريخ رغم ذلك؟`;
                const ask = (typeof window.showConfirmDialog === 'function') ? window.showConfirmDialog(msg) : Promise.resolve(true);
                Promise.resolve(ask).then(ok => {
                    if (!ok) {
                        document.getElementById('lessonLogDate')?.focus();
                        return;
                    }
                    state._futureDateConfirmed = true;
                    try { this.saveCheckedSessionDirectly(); } finally { state._futureDateConfirmed = false; }
                });
                return;
            }
            const hwSelect = document.getElementById('scQuickHomeworkSelect');
            const noteSelect = document.getElementById('scQuickNotesSelect');
            const quickHw = (hwSelect && hwSelect.value) || document.getElementById('lessonLogHomework')?.value || '';
            const quickNote = (noteSelect && noteSelect.value) || document.getElementById('lessonLogNotes')?.value || '';
            const selectedKeys = Array.from(state.pendingChecks);

            targets.forEach(cls => {
                syncCheckedItemsToLessonLog(cls, lesson, selectedKeys, {
                    date,
                    homework: quickHw,
                    notes: quickNote,
                    lang: state.lang,
                    part: state.part
                });
            });

            state.pendingChecks.clear();
            if (hwSelect) hwSelect.value = '';
            if (noteSelect) noteSelect.value = '';
            targets.forEach(cls => {
                syncWithOfficialAnnualDistribution(cls, { source: 'save_checked_session', lessonId: lesson.id });
            });
            persistDbSafely();

            if (typeof window.renderLessonLogs === 'function') {
                window.renderLessonLogs();
            } else {
                renderAll();
            }
            if (typeof window.renderDashboardWeeklyHomework === 'function') {
                try { window.renderDashboardWeeklyHomework(); } catch (e) {}
            }
            if (typeof window.checkLessonLogReminders === 'function') {
                try { window.checkLessonLogReminders(); } catch (e) {}
            }

            if (typeof window.showAppToast === 'function') {
                const msg = targets.length > 1
                    ? `✓ تم حفظ الحصة (${window.arCount ? window.arCount(selectedKeys.length, 'item') : selectedKeys.length + ' عناصر'}) ومزامنتها تلقائياً مع التوزيع السنوي الوزاري لـ ${window.arCount ? window.arCount(targets.length, 'class') : targets.length + ' أقسام'}`
                    : `✓ تم حفظ الحصة (${window.arCount ? window.arCount(selectedKeys.length, 'item') : selectedKeys.length + ' عناصر'} من «${lesson.title}») وتحديث حالة إنجاز المحور في التوزيع السنوي الوزاري`;
                window.showAppToast(msg, 'success');
            }
        },

        // ---- Matrix handlers ----
        setMatrixDate(dateStr) {
            state.matrixDate = dateStr || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
            if (state.mode !== 'book') renderInteractiveMatrixView();
        },

        renderBookView,
        setBookFilter(kind, value) {
            if (kind === 'search') state.bookSearch = String(value || '');
            else if (kind === 'semester') state.bookSemester = value || 'all';
            else if (kind === 'status') state.bookStatus = value || 'all';
            renderBookView();
        },
        /** فتح بطاقة درس أو طيها؛ يُبنى محتواها عند أول فتح فقط */
        toggleBookLesson(lessonId, open) {
            if (!state.bookOpen) state.bookOpen = new Set();
            if (Boolean(open) === state.bookOpen.has(lessonId)) return;
            if (open) state.bookOpen.add(lessonId); else state.bookOpen.delete(lessonId);
            if (!open) return;
            const card = Array.from(document.querySelectorAll('#structuredCahierBookHost .sc-book-card')).find(c => c.dataset.lessonId === lessonId);
            const body = card && card.querySelector('.sc-book-body');
            const lesson = getStructuredLessonsForTrack(state.levelKey, state.lang, 'lessons').find(l => l.id === lessonId);
            if (body && lesson && !body.innerHTML.trim()) {
                const cls = document.getElementById('lessonLogClassSelect')?.value || '';
                body.innerHTML = renderBookLessonBody(cls, lesson);
                renderDetailedMathIn(['structuredCahierBookHost']);
            }
        },
        setBookAllOpen(open) {
            const lessons = getStructuredLessonsForTrack(state.levelKey, state.lang, 'lessons');
            state.bookOpen = new Set(open ? lessons.map(l => l.id) : []);
            renderBookView();
        },

        toggleTodayHomeworkStatus(cls, logId) {
            if (!cls || !logId) return;
            if (typeof window.toggleLessonLogHomeworkStatus === 'function') {
                window.toggleLessonLogHomeworkStatus(cls, logId);
                renderCascadingSelectorPanel();
                return;
            }
            const logs = (window.db && window.db.lessonLogs && window.db.lessonLogs[cls]) || [];
            const target = logs.find(l => l && String(l.id) === String(logId));
            if (!target) return;
            target.homeworkCompleted = !target.homeworkCompleted;
            persistDbSafely();
            renderCascadingSelectorPanel();
        },

        selectNextIncompleteLesson() {
            const cls = document.getElementById('lessonLogClassSelect')?.value || '';
            const lessons = getStructuredLessonsForTrack(state.levelKey, state.lang, 'lessons');
            const cur = getActiveLesson();
            const next = lessons.find(l => (!cur || l.id !== cur.id) && (l.axes || []).some(ax => (ax.paragraphs || []).some(p => (p.items || []).some((_, idx) => !cls || !getClassCheckRecord(cls, makeItemKey(l.id, ax.id, p.id, idx))))));
            if (!next) return false;
            state.part = 'lessons';
            state.selectedLessonId = next.id;
            state.selectedAxisId = 'all';
            state.pendingChecks.clear();
            renderAll();
            return true;
        },

        openLessonInSelector(lessonId) {
            if (!lessonId) return;
            state.part = 'lessons';
            state.selectedLessonId = lessonId;
            state.selectedAxisId = 'all';
            this.setMode('selector');
            const host = document.getElementById('structuredCahierSelectorHost');
            if (host && typeof host.scrollIntoView === 'function') {
                host.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        },
        getMode() { return state.mode; },
        getSelectedLessonId() { return state.selectedLessonId; },

        setMatrixLesson(lessonId) {
            state.matrixLessonId = lessonId || 'all';
            renderInteractiveMatrixView();
        },

        setMatrixSearch(q) {
            state.matrixSearch = q || '';
            renderInteractiveMatrixView();
        },

        toggleMatrixNotebookStyle() {
            state.matrixNotebookStyle = !state.matrixNotebookStyle;
            renderInteractiveMatrixView();
        },

        toggleMatrixCell(className, lessonId, axisId, paraId, itemIdx, checked) {
            const allLessons = getStructuredLessonsForTrack(state.levelKey, state.lang, state.part);
            const lesson = allLessons.find(l => l.id === lessonId) || getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            const key = makeItemKey(lessonId, axisId, paraId, itemIdx);
            const date = state.matrixDate || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
            const weekNum = computeSchoolWeekNumber(date);

            if (checked) {
                setItemWeekStamp(state.levelKey, key, weekNum);
                syncCheckedItemsToLessonLog(className, lesson, [key], {
                    date,
                    weekNum,
                    lang: state.lang,
                    part: state.part,
                    mergeSameDateLesson: true
                });
            } else {
                const prev = getClassCheckRecord(className, key);
                setClassCheckRecord(className, key, null);
                removeItemFromAutoSyncedLog(className, lesson, key, prev ? prev.date : null);
            }

            syncWithOfficialAnnualDistribution(className, { source: 'matrix_cell_toggle', lessonId, axisId, paraId, itemIdx, checked });
            persistDbSafely();
            renderModeSwitcher();
            renderCascadingSelectorPanel();
            if (state.mode === 'timeline') {
                renderTimelineView();
            } else if (state.mode === 'book') {
                renderBookView();
            } else {
                renderInteractiveMatrixView();
            }
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || className;
            if (activeCls && typeof window.updateLessonLogStats === 'function') {
                window.updateLessonLogStats(activeCls);
            }
            if (typeof window.renderDashboardWeeklyHomework === 'function') {
                try { window.renderDashboardWeeklyHomework(); } catch (e) {}
            }
        },

        toggleMatrixParagraphForClass(className, lessonId, axisId, paraId, checked) {
            const allLessons = getStructuredLessonsForTrack(state.levelKey, state.lang, state.part);
            const lesson = allLessons.find(l => l.id === lessonId) || getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            const ax = (lesson.axes || []).find(a => a.id === axisId);
            const p = ax && (ax.paragraphs || []).find(pr => pr.id === paraId);
            if (!p) return;

            const date = state.matrixDate || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
            const weekNum = computeSchoolWeekNumber(date);
            const keys = (p.items || []).map((_, idx) => makeItemKey(lessonId, axisId, paraId, idx));

            if (checked) {
                keys.forEach(k => setItemWeekStamp(state.levelKey, k, weekNum));
                syncCheckedItemsToLessonLog(className, lesson, keys, {
                    date,
                    weekNum,
                    lang: state.lang,
                    part: state.part,
                    mergeSameDateLesson: true
                });
            } else {
                keys.forEach(k => {
                    const prev = getClassCheckRecord(className, k);
                    setClassCheckRecord(className, k, null);
                    removeItemFromAutoSyncedLog(className, lesson, k, prev ? prev.date : null);
                });
            }

            syncWithOfficialAnnualDistribution(className, { source: 'matrix_paragraph_toggle', lessonId, axisId, paraId, checked });
            persistDbSafely();
            renderModeSwitcher();
            renderCascadingSelectorPanel();
            if (state.mode === 'timeline') {
                renderTimelineView();
            } else if (state.mode === 'book') {
                renderBookView();
            } else {
                renderInteractiveMatrixView();
            }
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || className;
            if (activeCls && typeof window.updateLessonLogStats === 'function') {
                window.updateLessonLogStats(activeCls);
            }
            if (typeof window.renderDashboardWeeklyHomework === 'function') {
                try { window.renderDashboardWeeklyHomework(); } catch (e) {}
            }
        },

        toggleMatrixAxisForClass(className, lessonId, axisId, checked) {
            const allLessons = getStructuredLessonsForTrack(state.levelKey, state.lang, state.part);
            const lesson = allLessons.find(l => l.id === lessonId) || getFilteredLessons().find(l => l.id === lessonId);
            if (!lesson) return;
            const ax = (lesson.axes || []).find(a => a.id === axisId);
            if (!ax) return;

            const date = state.matrixDate || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
            const weekNum = computeSchoolWeekNumber(date);
            const keys = [];
            (ax.paragraphs || []).forEach(p => {
                (p.items || []).forEach((_, idx) => keys.push(makeItemKey(lessonId, axisId, p.id, idx)));
            });

            if (checked) {
                keys.forEach(k => setItemWeekStamp(state.levelKey, k, weekNum));
                syncCheckedItemsToLessonLog(className, lesson, keys, {
                    date,
                    weekNum,
                    lang: state.lang,
                    part: state.part,
                    mergeSameDateLesson: true
                });
            } else {
                keys.forEach(k => {
                    const prev = getClassCheckRecord(className, k);
                    setClassCheckRecord(className, k, null);
                    removeItemFromAutoSyncedLog(className, lesson, k, prev ? prev.date : null);
                });
            }

            syncWithOfficialAnnualDistribution(className, { source: 'matrix_axis_toggle', lessonId, axisId, checked });
            persistDbSafely();
            renderModeSwitcher();
            renderCascadingSelectorPanel();
            if (state.mode === 'timeline') {
                renderTimelineView();
            } else if (state.mode === 'book') {
                renderBookView();
            } else {
                renderInteractiveMatrixView();
            }
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || className;
            if (activeCls && typeof window.updateLessonLogStats === 'function') {
                window.updateLessonLogStats(activeCls);
            }
            if (typeof window.renderDashboardWeeklyHomework === 'function') {
                try { window.renderDashboardWeeklyHomework(); } catch (e) {}
            }
        },

        updateMatrixCellDate(className, lessonId, itemKey, newDate) {
            if (!newDate) return;
            const prev = getClassCheckRecord(className, itemKey);
            const prevDate = prev ? prev.date : null;
            const weekNum = computeSchoolWeekNumber(newDate);
            setClassCheckRecord(className, itemKey, {
                ...(prev || {}),
                date: newDate,
                week: weekNum,
                updatedAt: new Date().toISOString()
            });
            setItemWeekStamp(state.levelKey, itemKey, weekNum);

            // Two-way sync updated date into linked db.lessonLogs entry
            if (window.db && window.db.lessonLogs && Array.isArray(window.db.lessonLogs[className])) {
                const logs = window.db.lessonLogs[className];
                const matchingIdx = logs.findIndex(l =>
                    l &&
                    l.source === 'STRUCTURED_CAHIER_CHECKLIST' &&
                    l.structuredLessonId === lessonId &&
                    (!prevDate || l.date === prevDate) &&
                    Array.isArray(l.cahierItemIds) &&
                    l.cahierItemIds.includes(itemKey)
                );
                if (matchingIdx >= 0) {
                    const oldLog = logs[matchingIdx];
                    if (oldLog.cahierItemIds.length === 1) {
                        oldLog.date = newDate;
                        oldLog.weekNum = weekNum;
                        oldLog.updatedAt = new Date().toISOString();
                        if (oldLog.massarSynced) registerMassarSyncedRecord(className, oldLog);
                    } else if (prevDate && prevDate !== newDate) {
                        const allLessons = getStructuredLessonsForTrack(state.levelKey, state.lang, state.part);
                        const lesson = allLessons.find(l => l.id === lessonId) || getFilteredLessons().find(l => l.id === lessonId);
                        if (lesson) {
                            removeItemFromAutoSyncedLog(className, lesson, itemKey, prevDate);
                            syncCheckedItemsToLessonLog(className, lesson, [itemKey], {
                                date: newDate,
                                weekNum,
                                lang: state.lang,
                                part: state.part,
                                mergeSameDateLesson: true
                            });
                        }
                    }
                }
            }

            syncWithOfficialAnnualDistribution(className, { source: 'matrix_date_update', lessonId, itemKey, newDate });
            persistDbSafely();
            if (state.mode === 'book') renderBookView();
            else renderInteractiveMatrixView();
            const activeCls = document.getElementById('lessonLogClassSelect')?.value || className;
            if (activeCls && typeof window.updateLessonLogStats === 'function') {
                window.updateLessonLogStats(activeCls);
            }
        },

        updateMatrixNote(itemKey, noteText) {
            setItemMetaNote(state.levelKey, itemKey, noteText);
            persistDbSafely();
        },

        autoExtractLessonStructureFromText(rawText, options = {}) {
            const text = String(rawText || '').replace(/\r\n/g, '\n').trim();
            const isFr = (options.lang || state.lang) === 'fr' || (!/[\u0600-\u06FF]/.test(text) && /[a-zA-Z]{4,}/.test(text));
            const effLang = isFr ? 'fr' : 'ar';
            const lvl = options.levelKey || state.levelKey || '2BAC_EXP';

            if (!text) {
                return {
                    title: isFr ? 'Nouveau cours importé' : 'درس مستورد جديد',
                    semester: options.semester || state.semester || 's1',
                    hours: Number(options.hours) || 8,
                    lang: effLang,
                    axes: []
                };
            }

            // 1) Try JSON parse if the user pasted a JSON lesson object
            if (text.startsWith('{') && text.endsWith('}')) {
                try {
                    const parsed = JSON.parse(text);
                    if (parsed && (parsed.title || parsed.lessonTitle) && Array.isArray(parsed.axes)) {
                        return {
                            title: String(parsed.title || parsed.lessonTitle).trim(),
                            semester: parsed.semester || options.semester || state.semester || 's1',
                            hours: Number(parsed.hours) || 8,
                            lang: effLang,
                            axes: parsed.axes.map((ax, aIdx) => ({
                                id: `ax_${aIdx + 1}`,
                                title: String(ax.title || `المحور ${aIdx + 1}`).trim(),
                                paragraphs: (Array.isArray(ax.paragraphs) && ax.paragraphs.length > 0)
                                    ? ax.paragraphs.map((p, pIdx) => ({
                                        id: `p_${pIdx + 1}`,
                                        title: /^\d+\)/.test(String(p.title || '')) ? String(p.title).trim() : `${pIdx + 1}) ${String(p.title || `فقرة ${pIdx + 1}`).trim()}`,
                                        items: (Array.isArray(p.items) && p.items.length > 0)
                                            ? p.items.map(String)
                                            : buildDidacticItemsForParagraph(p.title || ax.title, pIdx, ax.paragraphs.length, aIdx === parsed.axes.length - 1, lvl, effLang)
                                    }))
                                    : decomposeAxisIntoParagraphs({ title: ax.title, desc: ax.content || ax.desc || ax.title }, aIdx, parsed.axes.length, { title: parsed.title }, lvl, effLang)
                            }))
                        };
                    }
                } catch (_e) {}
            }

            const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
            let detectedTitle = String(options.title || '').trim();
            const axes = [];
            let currentAxis = null;
            let currentPara = null;

            const titleLineRe = /^(?:عنوان\s*الدرس|الدرس\s*(?:رقم\s*\d+)?|درس|Chapitre\s*\d*|Cours|Titre\s*du\s*cours|\\chapter|\\title)\s*(?:[:\-–—]|\{)\s*([^}]+)\}?$/i;
            const mdH1Re = /^#\s+(.+)$/;
            const axisLineRe = /^(?:(?:المحور|محور|أولاً|أولا|اولاً|اولا|ثانياً|ثانيا|ثالثاً|ثالثا|رابعاً|رابعا|خامساً|خامسا|سادساً|سادسا|Axe|Partie|Chapitre)\s*(?:الأول|الاول|الثاني|الثالث|الرابع|الخامس|السادس|\d+|[IVX]+)?\s*[:\-–—.]\s*(.+)|([IVX]{1,4})\s*[)\-–—.]\s*(.+)|##\s+(.+)|\\section\*?\{([^}]+)\})$/i;
            const paraLineRe = /^(?:(?:الفقرة|فقرة)\s*(?:\d+)?\s*[:\-–—.]\s*(.+)|(\d{1,2})\s*[)\-–—.]\s*(.+)|([أبجدهـ]|[a-d])\s*[)\-–—.]\s*(.+)|###\s+(.+)|\\subsection\*?\{([^}]+)\})$/i;
            const itemLineRe = /^(?:[\-*•▪▸✓✔]\s+(.+)|\\item\s+(.+)|(نشاط(?:\s+تمهيدي|\s+بنائي)?|تعريف(?:\s+وترميز)?|خاصية|خاصيات|مبرهنة|نتيجة|برهان|مثال(?:\s+توضيحي)?|ملاحظة|تطبيق(?:\s+مباشر)?|تمرين(?:\s+تطبيقي|\s+توليفي)?|تمارين|Activité|Définition|Propriété|Théorème|Démonstration|Exemple|Remarque|Application|Exercice[s]?)\s*[:\-–—]\s*(.+))$/i;

            lines.forEach((rawLine, idx) => {
                const line = rawLine.replace(/\*\*/g, '').trim();
                if (!line) return;

                const tMatch = line.match(titleLineRe) || (idx === 0 && line.match(mdH1Re));
                if (tMatch) {
                    const matchedTitle = String(tMatch[1] || '').trim();
                    if (matchedTitle) detectedTitle = matchedTitle;
                    return;
                }
                if (!detectedTitle) {
                    if (idx === 0 && !axisLineRe.test(line) && !paraLineRe.test(line) && line.length <= 95) {
                        detectedTitle = line.replace(/^#+\s*/, '').trim();
                        return;
                    }
                }

                const axMatch = line.match(axisLineRe);
                if (axMatch) {
                    const axTitle = String(axMatch[1] || axMatch[3] || axMatch[4] || axMatch[5] || '').trim();
                    if (axTitle) {
                        currentAxis = {
                            title: axTitle,
                            rawParagraphs: [],
                            rawContentLines: []
                        };
                        axes.push(currentAxis);
                        currentPara = null;
                        return;
                    }
                }

                const pMatch = line.match(paraLineRe);
                if (pMatch) {
                    const pTitle = String(pMatch[1] || pMatch[3] || pMatch[5] || pMatch[6] || pMatch[7] || '').trim();
                    if (pTitle) {
                        if (!currentAxis) {
                            currentAxis = {
                                title: isFr ? 'Axe 1 : Notions fondamentales et propriétés' : 'المحور الأول: المفاهيم والخاصيات الأساسية',
                                rawParagraphs: [],
                                rawContentLines: []
                            };
                            axes.push(currentAxis);
                        }
                        currentPara = {
                            title: pTitle,
                            items: []
                        };
                        currentAxis.rawParagraphs.push(currentPara);
                        return;
                    }
                }

                const itMatch = line.match(itemLineRe);
                if (itMatch) {
                    const itemTxt = itMatch[3]
                        ? `${itMatch[3]}: ${String(itMatch[4] || '').trim()}`
                        : String(itMatch[1] || itMatch[2] || '').trim();
                    if (itemTxt) {
                        if (!currentAxis) {
                            currentAxis = {
                                title: isFr ? 'Axe 1 : Contenu du cours' : 'المحور الأول: مضامين وأنشطة الدرس',
                                rawParagraphs: [],
                                rawContentLines: []
                            };
                            axes.push(currentAxis);
                        }
                        if (!currentPara) {
                            // If bullet item is long and looks like a paragraph heading without existing paragraphs, treat as paragraph
                            if (!itMatch[3] && currentAxis.rawParagraphs.length < 4 && itemTxt.length >= 10 && itemTxt.length <= 85) {
                                currentPara = { title: itemTxt, items: [] };
                                currentAxis.rawParagraphs.push(currentPara);
                                return;
                            }
                            currentPara = {
                                title: currentAxis.title,
                                items: []
                            };
                            currentAxis.rawParagraphs.push(currentPara);
                        }
                        currentPara.items.push(itemTxt);
                        return;
                    }
                }

                // Fallback line handling
                if (!currentAxis) {
                    currentAxis = {
                        title: line.length <= 80 ? line : (isFr ? 'Axe 1 : Notions fondamentales' : 'المحور الأول: المفاهيم الأساسية'),
                        rawParagraphs: [],
                        rawContentLines: line.length > 80 ? [line] : []
                    };
                    axes.push(currentAxis);
                } else {
                    currentAxis.rawContentLines.push(line);
                }
            });

            if (!detectedTitle) {
                detectedTitle = (axes[0] && axes[0].title) || (isFr ? 'Cours importé' : 'درس مستورد');
            }

            if (axes.length === 0) {
                axes.push({
                    title: detectedTitle,
                    rawParagraphs: [],
                    rawContentLines: [text]
                });
            }

            const structuredAxes = axes.map((ax, aIdx) => {
                const isLastAx = aIdx === axes.length - 1;
                let paragraphs = [];

                if (ax.rawParagraphs.length > 0) {
                    paragraphs = ax.rawParagraphs.map((rp, pIdx) => {
                        const cleanPTitle = String(rp.title || '').replace(/^\d+[\)\-\.]\s*/, '').trim();
                        const builtItems = rp.items.length > 0
                            ? rp.items
                            : buildDidacticItemsForParagraph(cleanPTitle, pIdx, ax.rawParagraphs.length, isLastAx, lvl, effLang);
                        return {
                            id: `p_${pIdx + 1}`,
                            title: `${pIdx + 1}) ${cleanPTitle}`,
                            items: builtItems
                        };
                    });
                } else {
                    const descCombined = ax.rawContentLines.join('، ');
                    paragraphs = decomposeAxisIntoParagraphs(
                        { title: ax.title, desc: descCombined || ax.title },
                        aIdx,
                        axes.length,
                        { title: detectedTitle, frenchTitle: detectedTitle },
                        lvl,
                        effLang
                    );
                }

                return {
                    id: `ax_${aIdx + 1}`,
                    title: ax.title,
                    paragraphs
                };
            });

            return {
                title: detectedTitle,
                semester: options.semester || state.semester || 's1',
                hours: Number(options.hours) || 8,
                lang: effLang,
                axes: structuredAxes
            };
        },

        adoptImportedLessonStructure(lessonPayload, options = {}) {
            if (!lessonPayload || typeof lessonPayload !== 'object') return null;
            const targetClass = options.className || document.getElementById('lessonLogClassSelect')?.value || '';
            const lvl = options.levelKey || (targetClass && typeof window.getCurriculumLevelForClass === 'function' ? window.getCurriculumLevelForClass(targetClass) : state.levelKey) || state.levelKey || '2BAC_EXP';
            const effLang = (options.lang || lessonPayload.lang || state.lang) === 'fr' ? 'fr' : 'ar';
            const semKey = (options.semester || lessonPayload.semester || state.semester) === 's2' ? 's2' : 's1';
            const rawTitle = String(lessonPayload.title || lessonPayload.lessonTitle || '').trim() || (effLang === 'fr' ? 'Cours importé' : 'درس مستورد');

            // Ensure axes & paragraphs are fully normalized
            let rawAxes = Array.isArray(lessonPayload.axes) ? lessonPayload.axes : [];
            if (rawAxes.length === 0 && (lessonPayload.rawText || lessonPayload.summaryContent)) {
                const extracted = StructuredCahier.autoExtractLessonStructureFromText(lessonPayload.rawText || lessonPayload.summaryContent, {
                    title: rawTitle,
                    levelKey: lvl,
                    lang: effLang,
                    semester: semKey
                });
                rawAxes = extracted.axes || [];
            }

            const normalizedAxes = rawAxes.map((ax, aIdx) => {
                const axTitle = String(ax.title || `المحور ${aIdx + 1}`).trim();
                const isLastAx = aIdx === rawAxes.length - 1;
                let paras = [];
                if (Array.isArray(ax.paragraphs) && ax.paragraphs.length > 0) {
                    paras = ax.paragraphs.map((p, pIdx) => {
                        const cleanPTitle = String(p.title || p.content || axTitle).replace(/^\d+[\)\-\.]\s*/, '').trim();
                        const items = (Array.isArray(p.items) && p.items.length > 0)
                            ? p.items.map(it => String(it || '').trim()).filter(Boolean)
                            : buildDidacticItemsForParagraph(cleanPTitle, pIdx, ax.paragraphs.length, isLastAx, lvl, effLang);
                        return {
                            id: `p_${pIdx + 1}`,
                            title: `${pIdx + 1}) ${cleanPTitle}`,
                            items
                        };
                    });
                } else {
                    paras = decomposeAxisIntoParagraphs(
                        { title: axTitle, desc: ax.content || ax.desc || axTitle },
                        aIdx,
                        rawAxes.length,
                        { title: rawTitle, frenchTitle: rawTitle },
                        lvl,
                        effLang
                    );
                }
                return {
                    id: `ax_${aIdx + 1}`,
                    title: axTitle,
                    paragraphs: paras
                };
            });

            const store = ensureChecklistStore();
            if (!store.__customLessons || typeof store.__customLessons !== 'object') {
                store.__customLessons = {};
            }
            if (!store.__customLessonOverrides || typeof store.__customLessonOverrides !== 'object') {
                store.__customLessonOverrides = {};
            }

            // Check if an existing lesson in this track matches the title (or if replaceExistingId is provided)
            const existingLessons = getStructuredLessonsForTrack(lvl, effLang, 'lessons');
            const norm = s => String(s || '').trim().toLowerCase().replace(/[\s\-_،,.:;()[\]«»]+/g, ' ');
            const matchedExisting = options.targetLessonId
                ? existingLessons.find(l => l.id === options.targetLessonId)
                : existingLessons.find(l => norm(l.title) === norm(rawTitle));

            let adoptedLesson = null;
            if (matchedExisting && options.mode !== 'new') {
                adoptedLesson = {
                    ...matchedExisting,
                    title: rawTitle,
                    axes: normalizedAxes,
                    hours: Number(lessonPayload.hours) || matchedExisting.hours || 8,
                    isAdoptedCustom: true
                };
                store.__customLessonOverrides[matchedExisting.id] = {
                    title: adoptedLesson.title,
                    axes: adoptedLesson.axes,
                    hours: adoptedLesson.hours,
                    updatedAt: new Date().toISOString()
                };
            } else {
                const bucketKey = `${lvl}__${effLang}`;
                if (!Array.isArray(store.__customLessons[bucketKey])) {
                    store.__customLessons[bucketKey] = [];
                }
                const customId = `${lvl}_${effLang}_${semKey}_imported_${Date.now()}`;
                const semCount = existingLessons.filter(l => l.semester === semKey).length;
                adoptedLesson = {
                    id: customId,
                    semester: semKey,
                    order: semCount + 1,
                    title: rawTitle,
                    frenchTitle: effLang === 'fr' ? rawTitle : (lessonPayload.frenchTitle || ''),
                    arabicTitle: effLang === 'ar' ? rawTitle : (lessonPayload.arabicTitle || ''),
                    hours: Number(lessonPayload.hours) || 8,
                    competency: lessonPayload.competency || 'استيعاب وتوظيف مفاهيم الدرس المستورد وحل مسائل مرتبطة به',
                    examTarget: lessonPayload.examTarget || 'المراقبة المستمرة والامتحانات الإشهادية (المذكرة 142-08)',
                    axes: normalizedAxes,
                    isAdoptedCustom: true
                };
                store.__customLessons[bucketKey].push(adoptedLesson);
            }

            // Switch state to adopted lesson and select its first paragraph items (or all items if requested)
            state.levelKey = lvl;
            state.lang = effLang;
            state.part = 'lessons';
            state.semester = adoptedLesson.semester || semKey;
            state.selectedLessonId = adoptedLesson.id;
            state.selectedAxisId = 'all';
            state.selectedParagraphId = 'all';
            state.pendingChecks.clear();

            if (options.preselectItems !== false) {
                const selectAll = Boolean(options.selectAllItems);
                const selectedCoordsSet = Array.isArray(options.selectedCoords)
                    ? new Set(options.selectedCoords)
                    : (options.selectedCoords instanceof Set ? options.selectedCoords : null);
                adoptedLesson.axes.forEach((ax, aIdx) => {
                    (ax.paragraphs || []).forEach((p, pIdx) => {
                        (p.items || []).forEach((_, iIdx) => {
                            const coordKey = `${aIdx}:${pIdx}:${iIdx}`;
                            if (selectedCoordsSet) {
                                if (selectedCoordsSet.has(coordKey)) {
                                    state.pendingChecks.add(makeItemKey(adoptedLesson.id, ax.id, p.id, iIdx));
                                }
                            } else if (selectAll || (aIdx === 0 && pIdx === 0)) {
                                state.pendingChecks.add(makeItemKey(adoptedLesson.id, ax.id, p.id, iIdx));
                            }
                        });
                    });
                });
            }

            if (options.saveSessionImmediately && targetClass) {
                const keysToSave = Array.from(state.pendingChecks);
                if (keysToSave.length > 0) {
                    syncCheckedItemsToLessonLog(targetClass, adoptedLesson, keysToSave, {
                        date: options.date || document.getElementById('lessonLogDate')?.value || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA')),
                        sessionType: options.sessionType || '',
                        homework: options.homework || '',
                        notes: options.notes || 'تم استيراد الدرس واستخراج المحاور والفقرات آلياً واعتماده في دفتر النصوص',
                        lang: effLang,
                        part: 'lessons'
                    });
                    state.pendingChecks.clear();
                }
            }

            persistDbSafely();
            syncWithOfficialAnnualDistribution(targetClass, { source: 'adopt_imported_lesson', lessonId: adoptedLesson.id });
            renderAll();

            if (typeof window.showAppToast === 'function') {
                const totalParas = adoptedLesson.axes.reduce((acc, a) => acc + (a.paragraphs ? a.paragraphs.length : 0), 0);
                window.showAppToast(`✓ تم استيراد واعتماد درس «${adoptedLesson.title}» (${window.arCount ? window.arCount(adoptedLesson.axes.length, 'axis') : adoptedLesson.axes.length + ' محاور'} و ${totalParas} فقرات) في دفتر النصوص بنجاح`, 'success');
            }

            return adoptedLesson;
        },

        removeOrRestoreAdoptedLesson(lessonId, options = {}) {
            const targetId = String(lessonId || state.selectedLessonId || '').trim();
            if (!targetId) return false;
            const store = ensureChecklistStore();
            let modified = false;

            if (store.__customLessonOverrides && typeof store.__customLessonOverrides === 'object' && store.__customLessonOverrides[targetId]) {
                delete store.__customLessonOverrides[targetId];
                modified = true;
            }
            if (store.__customLessons && typeof store.__customLessons === 'object') {
                for (const bKey of Object.keys(store.__customLessons)) {
                    if (Array.isArray(store.__customLessons[bKey])) {
                        const prevLen = store.__customLessons[bKey].length;
                        store.__customLessons[bKey] = store.__customLessons[bKey].filter(l => l && l.id !== targetId);
                        if (store.__customLessons[bKey].length !== prevLen) modified = true;
                    }
                }
            }

            if (modified) {
                state.pendingChecks.clear();
                const targetClass = options.className || document.getElementById('lessonLogClassSelect')?.value || '';
                persistDbSafely();
                syncWithOfficialAnnualDistribution(targetClass, { source: 'restore_adopted_lesson', lessonId: targetId });
                renderAll();
                if (typeof window.showAppToast === 'function') {
                    window.showAppToast('✓ تمت استعادة الهيكلة الرسمية الأصلية / حذف الدرس المستورد بنجاح', 'info');
                }
            }
            return modified;
        },

        printStructuredMatrix,
        renderTexInPrintHtml
    };

    window.StructuredCahier = StructuredCahier;
    window.refreshStructuredCahierSelector = function (cls) {
        StructuredCahier.refresh(cls);
    };

    // جسر التوجيهات التربوية الرسمية لبطاقة تقدم المحاور (يربط جميع المسالك الـ 12 الرسمية بالعربية والفرنسية مع بطاقة التقدم في app.js)
    window.getCurriculumPlannedAxes = function (className, lessonTitle) {
        const rawTitle = String(lessonTitle || '').trim();
        if (!rawTitle) return [];
        const lvl = (typeof window.getCurriculumLevelForClass === 'function' && className)
            ? window.getCurriculumLevelForClass(className)
            : state.levelKey;
        const norm = (s) => String(s || '').trim().toLowerCase()
            .replace(/[\s\-_،,.:;()[\]«»]+/g, ' ')
            .replace(/(^|\s)ال/g, '$1')
            .trim();
        const q = norm(rawTitle);

        const isTitleMatch = (candidate) => {
            const c = norm(candidate);
            if (!c || !q) return false;
            if (c === q || c.includes(q) || q.includes(c)) return true;
            const cTokens = c.split(' ').filter(w => w.length >= 3);
            const qTokens = q.split(' ').filter(w => w.length >= 3);
            if (cTokens.length === 0 || qTokens.length === 0) return false;
            const overlap = cTokens.filter(w => qTokens.includes(w)).length;
            return overlap >= Math.min(2, cTokens.length, qTokens.length);
        };

        const catalogAr = getStructuredLessonsForTrack(lvl, 'ar', 'lessons');
        const catalogFr = getStructuredLessonsForTrack(lvl, 'fr', 'lessons');
        const combined = [...catalogAr, ...catalogFr];

        const matched = combined.find(ls =>
            isTitleMatch(ls.title) || isTitleMatch(ls.arabicTitle) || isTitleMatch(ls.frenchTitle)
        );

        if (matched && Array.isArray(matched.axes) && matched.axes.length > 0) {
            return matched.axes.map(a => (typeof a === 'object' && a !== null ? a.title : String(a))).filter(Boolean);
        }

        const cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        const track = cur[lvl] || cur.TCS || {};
        const s1 = (track.semesters && track.semesters.s1 && track.semesters.s1.lessons) || [];
        const s2 = (track.semesters && track.semesters.s2 && track.semesters.s2.lessons) || [];
        const officialLesson = [...s1, ...s2].find(ol =>
            isTitleMatch(ol.title) || isTitleMatch(ol.frenchTitle)
        );
        if (officialLesson && Array.isArray(officialLesson.axes) && officialLesson.axes.length > 0) {
            return officialLesson.axes.map(a => (typeof a === 'object' && a !== null ? a.title : String(a))).filter(Boolean);
        }
        return [];
    };

    // تهيئة تلقائية عند جاهزية DOM
    function bootStructuredCahier() {
        if (document.getElementById('structuredCahierSelectorHost')) {
            StructuredCahier.refresh();
        }
        document.addEventListener('click', (ev) => {
            if (!state.showNewLessonDropdown) return;
            const target = ev.target;
            if (!target || typeof target.closest !== 'function') return;
            if (target.closest('#officialNewLessonDropdownMenu') ||
                target.closest('#btnAddNewOfficialLessonForm') ||
                target.closest('#btnAddNewOfficialLessonSelector')) {
                return;
            }
            StructuredCahier.closeNewLessonDropdown();
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(bootStructuredCahier, 180));
    } else {
        setTimeout(bootStructuredCahier, 180);
    }
})(typeof window !== 'undefined' ? window : globalThis);
