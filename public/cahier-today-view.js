/**
 * عرض «حصص اليوم» السريع (مستوحى من TodayView.tsx) — وحدة مستقلة خفيفة مُحسّنة لهاتف 390×844.
 * يعتمد بالكامل على المسار الرسمي للحفظ: window.db + window.saveDB() + dbUpdated.
 */
(function (root) {
    'use strict';

    const DAY_NAMES_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

    function esc(val) {
        if (root && root.SafeHtml && typeof root.SafeHtml.escapeHtml === 'function') {
            return root.SafeHtml.escapeHtml(val);
        }
        return val === null || val === undefined
            ? ''
            : String(val).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function todayIso() {
        const d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function getTodaySessions(db, isoDate) {
        const data = db || (root && root.db) || {};
        const d = isoDate ? new Date(isoDate + 'T12:00:00') : new Date();
        const dayIdx = d.getDay(); // 0=Sun..6=Sat
        const dayNameAr = DAY_NAMES_AR[dayIdx];
        const tt = data.timetable;
        const sessions = [];

        if (Array.isArray(tt)) {
            tt.forEach(function (slot) {
                if (!slot) return;
                const sDay = slot.day !== undefined ? slot.day : slot.dayIndex;
                const matchesDay = Number(sDay) === dayIdx || String(sDay || '').trim() === dayNameAr;
                if (matchesDay && slot.className) {
                    sessions.push({
                        className: String(slot.className),
                        timeSlot: String(slot.time || slot.timeSlot || slot.hour || ''),
                        duration: String(slot.duration || '1h'),
                        room: String(slot.room || '')
                    });
                }
            });
        } else if (tt && typeof tt === 'object') {
            const list = tt[dayIdx] || tt[String(dayIdx)] || tt[dayNameAr] || [];
            if (Array.isArray(list)) {
                list.forEach(function (slot) {
                    if (slot && slot.className) {
                        sessions.push({
                            className: String(slot.className),
                            timeSlot: String(slot.time || slot.timeSlot || slot.hour || ''),
                            duration: String(slot.duration || '1h'),
                            room: String(slot.room || '')
                        });
                    }
                });
            }
        }
        return sessions;
    }

    function recordQuickSession(payload) {
        const p = payload || {};
        if (root && root.TabLock && typeof root.TabLock.blockIfReadOnly === 'function') {
            if (root.TabLock.blockIfReadOnly(function (msg) {
                if (typeof root.showToast === 'function') root.showToast(msg);
            })) {
                return { ok: false, reason: 'read_only' };
            }
        }
        const cls = String(p.className || '').trim();
        if (!cls) return { ok: false, reason: 'missing_class' };

        const data = (root && root.db) || {};
        if (!data.lessonLogs || typeof data.lessonLogs !== 'object') data.lessonLogs = {};
        if (!Array.isArray(data.lessonLogs[cls])) data.lessonLogs[cls] = [];

        const entry = {
            id: 'today_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
            date: String(p.date || todayIso()),
            timeSlot: String(p.timeSlot || ''),
            duration: String(p.duration || '1h'),
            number: String(p.title || 'حصة اليوم'),
            content: String(p.content || ''),
            homework: String(p.homework || ''),
            type: 'درس'
        };
        data.lessonLogs[cls].push(entry);

        if (typeof root.saveDB === 'function') root.saveDB('lessonLogs');
        if ((!root || !root.StateBus) && typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
            root.dispatchEvent(new root.CustomEvent('dbUpdated'));
        }
        if (typeof root.showToast === 'function') {
            root.showToast('✓ تم تسجيل حصة ' + cls + ' في دفتر النصوص بنجاح');
        }
        return { ok: true, entry: entry };
    }

    function renderInto(container, opts) {
        if (!container) return;
        const iso = (opts && opts.date) || todayIso();
        const d = new Date(iso + 'T12:00:00');
        const dayName = DAY_NAMES_AR[d.getDay()] || '';
        const sessions = getTodaySessions(root && root.db, iso);

        const header = '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
            '<div style="font-weight:900;font-size:0.9rem;color:#0f172a;">📅 حصص اليوم — ' + esc(dayName) + ' (' + esc(iso) + ')</div>' +
            '<span style="font-size:0.75rem;color:#475569;font-weight:700;">' + sessions.length + ' حصة مبرمجة</span>' +
            '</div>';

        if (sessions.length === 0) {
            container.innerHTML = header +
                '<div style="padding:10px 12px;border:1px dashed #94a3b8;border-radius:10px;background:#f8fafc;color:#334155;font-size:0.82rem;line-height:1.6;">' +
                'لا توجد حصص مبرمجة لهذا اليوم في جدول الحصص (<code>db.timetable</code>) بعد. يمكنك إضافة جدول حصصك من تبويب «الجدول الزمني» أو تسجيل حصة مباشرة عبر زر «حصة جديدة».' +
                '</div>';
            return;
        }

        const cards = sessions.map(function (s, idx) {
            return '<div style="border:1px solid #cbd5e1;border-radius:10px;padding:10px;background:#ffffff;display:flex;flex-direction:column;gap:6px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                '<strong style="color:#1e3a8a;font-size:0.88rem;">' + esc(s.className) + '</strong>' +
                '<span style="font-size:0.74rem;background:#eff6ff;color:#1d4ed8;padding:2px 8px;border-radius:99px;font-weight:700;">' + esc(s.timeSlot || s.duration) + '</span>' +
                '</div>' +
                '<input type="text" data-today-title="' + idx + '" placeholder="عنوان الدرس أو الفقرة المنجزة..." style="min-height:40px;padding:6px 10px;border:1px solid #cbd5e1;border-radius:8px;font-family:inherit;font-size:0.82rem;">' +
                '<button type="button" data-today-save="' + idx + '" data-today-cls="' + esc(s.className) + '" data-today-slot="' + esc(s.timeSlot) + '" data-today-dur="' + esc(s.duration) + '" ' +
                'style="min-height:40px;border:none;border-radius:8px;background:#0f766e;color:#fff;font-weight:800;font-size:0.82rem;cursor:pointer;">✓ تسجيل الإنجاز بضغطة واحدة</button>' +
                '</div>';
        }).join('');

        container.innerHTML = header +
            '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;">' + cards + '</div>';

        container.querySelectorAll('[data-today-save]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                const idx = btn.getAttribute('data-today-save');
                const input = container.querySelector('[data-today-title="' + idx + '"]');
                const title = (input && input.value.trim()) || 'حصة منجزة';
                const res = recordQuickSession({
                    className: btn.getAttribute('data-today-cls'),
                    timeSlot: btn.getAttribute('data-today-slot'),
                    duration: btn.getAttribute('data-today-dur'),
                    date: iso,
                    title: title
                });
                if (res.ok && input) input.value = '';
            });
        });
    }

    const api = {
        getTodaySessions: getTodaySessions,
        recordQuickSession: recordQuickSession,
        renderInto: renderInto
    };

    if (root) root.CahierTodayView = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
