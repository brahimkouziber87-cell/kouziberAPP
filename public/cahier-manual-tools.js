/**
 * أدوات التحرير اليدوي لدفتر النصوص:
 *  1) إدراج عناصر البرنامج المفصل (تعريف، خاصية، مبرهنة…) بنصها وصيغها في المحاور والفقرات بدل كتابتها.
 *  2) معاينة حية للحصة كما ستُطبع في دفتر النصوص الرسمي.
 *  3) تلوين بطاقة كل فقرة حسب نوعها (بناء، تطبيق، توليف، تقويم، خلاصة).
 */
(function () {
    'use strict';

    const BADGE_STYLE = {
        'تذكير': ['#475569', '#f1f5f9'], 'نشاط بنائي': ['#0369a1', '#e0f2fe'], 'تعريف': ['#1d4ed8', '#eff6ff'],
        'خاصية': ['#047857', '#ecfdf5'], 'مبرهنة': ['#7c3aed', '#f5f3ff'], 'طريقة': ['#b45309', '#fffbeb'],
        'تطبيق': ['#166534', '#f0fdf4'], 'TICE': ['#be185d', '#fdf2f8']
    };
    const pickerState = { lessonId: '', checked: new Set(), query: '', badgeFilter: 'all' };

    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const norm = (s) => String(s || '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim().toLowerCase();
    const $ = (id) => document.getElementById(id);

    function renderMath(el) {
        if (!el || !el.textContent.includes('$') || typeof window.renderMathInContainer !== 'function') return;
        const run = () => { try { window.renderMathInContainer(el); } catch (e) { /* KaTeX unavailable */ } };
        if (typeof window.renderMathInElement === 'function') run();
        else if (typeof window.ensureKatexLoaded === 'function') window.ensureKatexLoaded().then(run).catch(() => {});
    }

    function currentClass() { return ($('lessonLogClassSelect') && $('lessonLogClassSelect').value) || ''; }

    /** دروس البرنامج المفصل لمستوى القسم الحالي (أو [] إن لم يتوفر) */
    function getDetailedLessonsForClass(cls) {
        const SC = window.StructuredCahier;
        if (!SC || typeof SC.buildDetailedLessonsForLevel !== 'function' || typeof window.getCurriculumLevelForClass !== 'function') return [];
        const level = window.getCurriculumLevelForClass(cls);
        if (!level || !SC.hasDetailedContent(level)) return [];
        const lang = (typeof SC.detectClassIsBiof === 'function' && SC.detectClassIsBiof(cls)) ? 'fr' : 'ar';
        return SC.buildDetailedLessonsForLevel(level, lang) || [];
    }

    function elementLabel(p) {
        return `${(p.items && p.items[0]) || p.badge}: ${p.title}`;
    }

    /** عناوين الفقرات المدونة سابقا لهذا القسم (لتمييز العناصر التي سبق تدوينها) */
    function getLoggedParagraphTitles(cls) {
        const set = new Set();
        const logs = (window.db && window.db.lessonLogs && window.db.lessonLogs[cls]) || [];
        logs.forEach((l) => (Array.isArray(l && l.axes) ? l.axes : []).forEach((ax) => {
            (ax && Array.isArray(ax.paragraphs) ? ax.paragraphs : []).forEach((p) => { if (p && p.title) set.add(norm(p.title)); });
        }));
        return set;
    }

    function guessLessonId(lessons) {
        const typed = norm($('lessonLogNumber') && $('lessonLogNumber').value);
        if (typed) {
            const hit = lessons.find((l) => [l.title, l.arabicTitle, l.frenchTitle].some((t) => t && (norm(t) === typed || norm(t).includes(typed) || typed.includes(norm(t)))));
            if (hit) return hit.id;
        }
        const cls = currentClass();
        const logged = getLoggedParagraphTitles(cls);
        const firstOpen = lessons.find((l) => l.axes.some((ax) => ax.paragraphs.some((p) => !logged.has(norm(elementLabel(p))))));
        return (firstOpen || lessons[0] || {}).id || '';
    }

    function matchesBadgeFilter(p, filter) {
        if (!filter || filter === 'all') return true;
        const b = p.badge || '';
        const lbl = (p.items && p.items[0]) || b;
        if (filter === 'concepts') return /تذكير|نشاط|تعريف|خاصية|مبرهنة|Rappel|Activit|Définition|Propriété|Théorème/i.test(b + ' ' + lbl);
        if (filter === 'practice') return /تطبيق|طريقة|TICE|Application|Méthode/i.test(b + ' ' + lbl);
        return true;
    }

    function mapDetailedTypeToParagraphType(p) {
        const lbl = String((p && p.items && p.items[0]) || (p && p.badge) || '');
        if (/^(تطبيق|Application)$/i.test(lbl)) return 'application';
        if (/^(تذكير|Rappel)$/i.test(lbl)) return 'summary';
        if (/توليف|تقويم|Synt/i.test(lbl)) return 'synthesis';
        return 'construct';
    }

    function renderPicker() {
        const host = $('lessonLogDetailedPickerHost');
        if (!host) return;
        const activeEl = document.activeElement;
        const preserveSearchFocus = activeEl && activeEl.id === 'lessonLogDetailedSearchInput';
        const caretPos = preserveSearchFocus && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;

        const cls = currentClass();
        const lessons = getDetailedLessonsForClass(cls);
        if (!lessons.length) {
            host.innerHTML = `<div class="ll-detailed-picker ll-detailed-picker--empty">لا يتوفر برنامج مفصل لمستوى هذا القسم. يمكنك الاستمرار في الكتابة اليدوية أو استعمال القوالب الجاهزة.
                <button type="button" onclick="window.CahierManualTools.closeDetailedPicker()">إغلاق</button></div>`;
            return;
        }
        if (!lessons.some((l) => l.id === pickerState.lessonId)) {
            pickerState.lessonId = guessLessonId(lessons);
            pickerState.checked.clear();
        }
        const lesson = lessons.find((l) => l.id === pickerState.lessonId) || lessons[0];
        const logged = getLoggedParagraphTitles(cls);
        const q = norm(pickerState.query);
        const options = lessons.map((l) => `<option value="${esc(l.id)}" ${l.id === lesson.id ? 'selected' : ''}>${l.semester === 's2' ? 'أ2' : 'أ1'} · ${esc(l.title)}</option>`).join('');

        let visibleItemsCount = 0;
        const sections = lesson.axes.map((ax, ai) => {
            const matchedItems = ax.paragraphs
                .map((p, pi) => ({ p, pi, key: `${ai}:${pi}` }))
                .filter(({ p }) => matchesBadgeFilter(p, pickerState.badgeFilter))
                .filter(({ p }) => !q || norm(ax.title).includes(q) || norm(p.title).includes(q) || norm((p.items && p.items[0]) || p.badge).includes(q));
            if (!matchedItems.length) return '';
            visibleItemsCount += matchedItems.length;
            const openCount = matchedItems.filter(({ p }) => !logged.has(norm(elementLabel(p)))).length;
            return `
            <fieldset class="ll-dp-section">
                <legend>
                    <span>${esc(ax.title)}</span>
                    ${openCount > 0 ? `<button type="button" class="ll-dp-axis-btn" onclick="window.CahierManualTools.selectAxisOpenItems(${ai})">+ تحديد المتبقي (${openCount})</button>` : ''}
                </legend>
                ${matchedItems.map(({ p, key }) => {
                    const done = logged.has(norm(elementLabel(p)));
                    const [fg, bg] = BADGE_STYLE[p.badge] || ['#334155', '#f8fafc'];
                    return `<label class="ll-dp-item${done ? ' is-logged' : ''}">
                        <input type="checkbox" data-dp-key="${key}" ${pickerState.checked.has(key) ? 'checked' : ''} onchange="window.CahierManualTools.toggleDetailedItem('${key}', this.checked)">
                        <span class="ll-dp-badge" style="color:${fg}; background:${bg}; border-color:${fg}33;">${esc(p.items[0])}</span>
                        <span class="ll-dp-text">${esc(p.title)}</span>
                        ${done ? '<span class="ll-dp-done" title="سبق تدوين هذا العنصر في حصة سابقة لهذا القسم">✓ مدوَّن</span>' : ''}
                    </label>`;
                }).join('')}
            </fieldset>`;
        }).filter(Boolean).join('');

        const filterBtn = (id, label) => `<button type="button" class="ll-dp-filter${pickerState.badgeFilter === id ? ' is-active' : ''}" onclick="window.CahierManualTools.setDetailedBadgeFilter('${id}')">${label}</button>`;
        host.innerHTML = `
            <div class="ll-detailed-picker" role="dialog" aria-label="إدراج من البرنامج المفصل">
                <div class="ll-dp-head">
                    <strong>📚 إدراج من البرنامج المفصل</strong>
                    <select id="lessonLogDetailedLessonSelect" onchange="window.CahierManualTools.selectDetailedLesson(this.value)">${options}</select>
                    <button type="button" class="ll-dp-link" onclick="window.CahierManualTools.selectNextOpenItems()">تحديد العناصر غير المدونة</button>
                </div>
                <div class="ll-dp-tools">
                    <input type="search" id="lessonLogDetailedSearchInput" value="${esc(pickerState.query)}" placeholder="بحث داخل الدرس..." aria-label="بحث في عناصر الدرس" oninput="window.CahierManualTools.setDetailedSearch(this.value)">
                    <div class="ll-dp-filters" role="group" aria-label="تصفية حسب النوع">
                        ${filterBtn('all', 'الكل')}
                        ${filterBtn('concepts', 'مفاهيم ومبرهنات')}
                        ${filterBtn('practice', 'تطبيقات وطرق')}
                    </div>
                </div>
                ${lesson.capacities && lesson.capacities.length ? `<div class="ll-dp-capacities"><strong>القدرات المنتظرة:</strong> ${lesson.capacities.map(esc).join(' · ')}</div>` : ''}
                <div class="ll-dp-body">${visibleItemsCount ? sections : '<div class="ll-live-empty">لا توجد عناصر مطابقة للبحث أو التصفية الحالية.</div>'}</div>
                <div class="ll-dp-foot">
                    <button type="button" class="ll-dp-insert" onclick="window.CahierManualTools.insertSelectedDetailedItems()" ${pickerState.checked.size ? '' : 'disabled'}>إدراج العناصر المحددة (${pickerState.checked.size})</button>
                    <button type="button" onclick="window.CahierManualTools.closeDetailedPicker()">إغلاق</button>
                </div>
            </div>`;
        renderMath(host);
        if (preserveSearchFocus) {
            const searchInp = $('lessonLogDetailedSearchInput');
            if (searchInp) {
                searchInp.focus();
                if (caretPos !== null && typeof searchInp.setSelectionRange === 'function') {
                    try { searchInp.setSelectionRange(caretPos, caretPos); } catch (e) {}
                }
            }
        }
    }

    function openDetailedPicker() {
        pickerState.lessonId = '';
        pickerState.checked.clear();
        pickerState.query = '';
        pickerState.badgeFilter = 'all';
        renderPicker();
        const host = $('lessonLogDetailedPickerHost');
        if (host && host.scrollIntoView) host.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function closeDetailedPicker() {
        const host = $('lessonLogDetailedPickerHost');
        if (host) host.innerHTML = '';
    }

    function selectDetailedLesson(id) { pickerState.lessonId = id; pickerState.checked.clear(); pickerState.query = ''; renderPicker(); }

    function setDetailedSearch(query) { pickerState.query = String(query || ''); renderPicker(); }

    function setDetailedBadgeFilter(filter) { pickerState.badgeFilter = filter || 'all'; renderPicker(); }

    function toggleDetailedItem(key, on) {
        if (on) pickerState.checked.add(key); else pickerState.checked.delete(key);
        const btn = document.querySelector('#lessonLogDetailedPickerHost .ll-dp-insert');
        if (btn) { btn.disabled = !pickerState.checked.size; btn.textContent = `إدراج العناصر المحددة (${pickerState.checked.size})`; }
    }

    function selectNextOpenItems() {
        const cls = currentClass();
        const lesson = getDetailedLessonsForClass(cls).find((l) => l.id === pickerState.lessonId);
        if (!lesson) return;
        const logged = getLoggedParagraphTitles(cls);
        pickerState.checked.clear();
        lesson.axes.forEach((ax, ai) => ax.paragraphs.forEach((p, pi) => { if (!logged.has(norm(elementLabel(p)))) pickerState.checked.add(`${ai}:${pi}`); }));
        renderPicker();
    }

    function selectAxisOpenItems(axisIndex) {
        const cls = currentClass();
        const lesson = getDetailedLessonsForClass(cls).find((l) => l.id === pickerState.lessonId);
        if (!lesson || !lesson.axes[axisIndex]) return;
        const logged = getLoggedParagraphTitles(cls);
        lesson.axes[axisIndex].paragraphs.forEach((p, pi) => {
            if (!logged.has(norm(elementLabel(p)))) pickerState.checked.add(`${axisIndex}:${pi}`);
        });
        renderPicker();
    }

    function isBlankAxisCard(card) {
        const t = card.querySelector('.lesson-log-axis-title-input');
        if (t && t.value.trim()) return false;
        return Array.from(card.querySelectorAll('.paragraph-title-input, .paragraph-content-textarea')).every((i) => !i.value.trim());
    }

    function setValue(el, v) {
        if (!el) return;
        el.value = v;
        el.dispatchEvent(new Event('input', { bubbles: true }));
    }

    /** يضيف العناصر المحددة إلى نموذج الحصة: كل قسم محور، وكل عنصر فقرة «النوع: النص» */
    function insertSelectedDetailedItems() {
        const cls = currentClass();
        const lesson = getDetailedLessonsForClass(cls).find((l) => l.id === pickerState.lessonId);
        const container = $('lessonLogAxesContainer');
        if (!lesson || !container || !pickerState.checked.size || typeof window.addLessonLogAxisField !== 'function') return 0;

        const numberInput = $('lessonLogNumber');
        if (numberInput && !numberInput.value.trim()) setValue(numberInput, lesson.title);

        Array.from(container.querySelectorAll('.lesson-log-axis-card')).forEach((c) => { if (isBlankAxisCard(c)) c.remove(); });

        let added = 0;
        lesson.axes.forEach((ax, ai) => {
            const paras = ax.paragraphs
                .map((p, pi) => (pickerState.checked.has(`${ai}:${pi}`) ? p : null))
                .filter(Boolean)
                .map((p) => ({ title: elementLabel(p), type: mapDetailedTypeToParagraphType(p), content: '', techContent: '' }));
            if (!paras.length) return;
            added += paras.length;
            const existing = Array.from(container.querySelectorAll('.lesson-log-axis-card'))
                .find((c) => norm(c.querySelector('.lesson-log-axis-title-input') && c.querySelector('.lesson-log-axis-title-input').value) === norm(ax.title));
            if (existing && typeof window.addLessonLogParagraphField === 'function') {
                const have = new Set(Array.from(existing.querySelectorAll('.paragraph-title-input')).map((i) => norm(i.value)));
                paras.filter((p) => !have.has(norm(p.title))).forEach((p) => window.addLessonLogParagraphField(existing, p));
            } else {
                window.addLessonLogAxisField({ title: ax.title, paragraphs: paras });
            }
        });
        if (typeof window.updateLessonLogTitleHidden === 'function') { try { window.updateLessonLogTitleHidden(); } catch (e) { /* optional */ } }
        if (typeof window.renderLucide === 'function') { try { window.renderLucide(container); } catch (e) { /* icons */ } }
        else if (typeof window.lucide !== 'undefined' && window.lucide.createIcons) { try { window.lucide.createIcons(); } catch (e) { /* icons */ } }
        closeDetailedPicker();
        scheduleRefresh();
        if (typeof window.showToast === 'function') window.showToast(`✓ أُدرج ${added} عنصرا من البرنامج المفصل في محاور الحصة.`, 'success');
        return added;
    }

    // ------------------------------------------------------------------ المعاينة الحية
    function buildDraftLog() {
        const axes = typeof window.getLessonLogAxesStructured === 'function' ? window.getLessonLogAxesStructured() : [];
        const val = (id) => (($(id) && $(id).value) || '').trim();
        const timeSlot = typeof window.readLessonLogFormTimeSlot === 'function' ? String(window.readLessonLogFormTimeSlot() || '').trim() : val('lessonLogTimeSlot');
        return {
            date: val('lessonLogDate'),
            sessionNum: val('lessonLogSessionNum'),
            sessionType: val('lessonLogSessionType') || 'cours',
            timeSlot,
            duration: val('lessonLogDuration'),
            number: val('lessonLogNumber'),
            axes: axes.filter((a) => a && (a.title || (a.paragraphs || []).some((p) => p.title || p.content))),
            summary: val('lessonLogSummary'),
            classExercises: val('lessonLogClassExercises'),
            homework: val('lessonLogHomework'),
            homeworkDueDate: val('lessonLogHomeworkDueDate'),
            notes: val('lessonLogNotes')
        };
    }

    function isElementHiddenByDisplay(el) {
        let cur = el;
        while (cur && cur.nodeType === 1) {
            if (cur.hidden || (cur.style && cur.style.display === 'none')) return true;
            cur = cur.parentElement;
        }
        return false;
    }

    function updateLivePreview() {
        const host = $('lessonLogLivePreview');
        if (!host || isElementHiddenByDisplay(host)) return;
        const log = buildDraftLog();
        const empty = !log.number && !log.axes.length && !log.summary && !log.classExercises && !log.homework;
        if (empty) { host.innerHTML = '<div class="ll-live-empty">ابدأ بكتابة عنوان الدرس أو المحاور لتظهر الحصة هنا كما ستُطبع.</div>'; return; }
        const types = window.LESSON_LOG_TYPES || {};
        const t = types[log.sessionType] || types.cours || { label: log.sessionType };
        const content = typeof window.formatPedagogicalSessionContentForPrint === 'function'
            ? window.formatPedagogicalSessionContentForPrint(log, null, { officialClean: true, showAxisHeader: log.axes.length > 1 })
            : esc(log.summary);
        const day = typeof window.getArabicDayName === 'function' && log.date ? window.getArabicDayName(log.date) : '';
        const metaParts = [log.timeSlot, log.duration ? `${log.duration} س` : ''].filter(Boolean);
        host.innerHTML = `
            <table class="ll-live-table">
                <thead><tr><th>التاريخ والحصة</th><th>طبيعة الحصة</th><th>عنوان الدرس</th><th>المضامين والأنشطة المنجزة</th><th>الأعمال المنزلية</th></tr></thead>
                <tbody><tr>
                    <td>${esc(day)} ${esc(log.date || '…')}${metaParts.length ? `<div class="ll-live-sub">${esc(metaParts.join(' · '))}</div>` : ''}</td>
                    <td>${esc(t.short || t.label || '')}</td>
                    <td><strong>${esc(log.number || '…')}</strong></td>
                    <td>${content || '<span class="ll-live-sub">…</span>'}${log.notes ? `<div class="ll-live-sub">📝 ${esc(log.notes)}</div>` : ''}</td>
                    <td>${esc(log.homework || '-')}${log.homeworkDueDate ? `<div class="ll-live-sub">📅 تسليم: ${esc(log.homeworkDueDate)}</div>` : ''}</td>
                </tr></tbody>
            </table>`;
        renderMath(host);
    }

    function paintParagraphTypes() {
        document.querySelectorAll('#lessonLogAxesContainer .axis-paragraph-card').forEach((card) => {
            const sel = card.querySelector('.paragraph-type-select');
            if (sel) card.dataset.ptype = sel.value || 'construct';
        });
    }

    let timer = 0;
    function scheduleRefresh() {
        clearTimeout(timer);
        timer = setTimeout(() => { paintParagraphTypes(); updateLivePreview(); }, 250);
    }

    function init() {
        const wrap = $('lessonLogManualAdvancedWrapper');
        if (!wrap || wrap.dataset.manualToolsBound) return;
        wrap.dataset.manualToolsBound = '1';
        wrap.addEventListener('input', scheduleRefresh);
        wrap.addEventListener('change', scheduleRefresh);
        const axes = $('lessonLogAxesContainer');
        if (axes && typeof MutationObserver !== 'undefined') new MutationObserver(scheduleRefresh).observe(axes, { childList: true, subtree: true });
        const cls = $('lessonLogClassSelect');
        if (cls) cls.addEventListener('change', () => { closeDetailedPicker(); scheduleRefresh(); });
        // لوحة «حصة اليوم» في التدوين السريع تتبع تاريخ الحصة
        const date = $('lessonLogDate');
        if (date) date.addEventListener('change', () => {
            const SC = window.StructuredCahier;
            if (SC && typeof SC.refresh === 'function') { try { SC.refresh(); } catch (e) { /* selector not ready */ } }
        });
        scheduleRefresh();
    }

    window.CahierManualTools = {
        openDetailedPicker, closeDetailedPicker, selectDetailedLesson, setDetailedSearch, setDetailedBadgeFilter,
        toggleDetailedItem, selectNextOpenItems, selectAxisOpenItems,
        insertSelectedDetailedItems, updateLivePreview, buildDraftLog, getDetailedLessonsForClass, init
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
