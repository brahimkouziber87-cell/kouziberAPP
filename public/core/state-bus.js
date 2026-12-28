/**
 * ناقل أحداث خفيف ومجالي (Domain State Bus) + سجل مصدر الحقيقة الموحّد (CoreRegistry).
 * يربط saveDB(domain) مع pedagogicalStore.ts وواجهة React ودفتر النصوص دون تعارض حالة.
 */
(function (root) {
    'use strict';

    const listeners = new Map();
    let wrapped = false;

    function on(domain, fn) {
        const key = String(domain || 'all');
        if (typeof fn !== 'function') return function () {};
        if (!listeners.has(key)) listeners.set(key, new Set());
        listeners.get(key).add(fn);
        return function () { off(key, fn); };
    }

    function off(domain, fn) {
        const key = String(domain || 'all');
        const set = listeners.get(key);
        if (set) set.delete(fn);
    }

    function emit(domain, payload) {
        const key = String(domain || 'all');
        const detail = { domain: key, payload: payload, timestamp: Date.now() };
        const notify = function (k) {
            const set = listeners.get(k);
            if (!set) return;
            set.forEach(function (fn) {
                try { fn(detail); } catch (err) { console.warn('[StateBus] listener error:', err); }
            });
        };
        notify(key);
        if (key !== 'all') notify('all');
        if (root && typeof root.dispatchEvent === 'function' && typeof root.CustomEvent === 'function') {
            try {
                root.dispatchEvent(new root.CustomEvent('state:' + key, { detail: detail }));
                if (key !== 'dbUpdated') {
                    root.dispatchEvent(new root.CustomEvent('dbUpdated', { detail: detail }));
                }
            } catch (_e) {}
        }
        if (root && root.PedagogicalStore && typeof root.PedagogicalStore.notifyChange === 'function') {
            try { root.PedagogicalStore.notifyChange(); } catch (_e) {}
        }
    }

    function wrapSaveDB() {
        if (!root || wrapped || typeof root.saveDB !== 'function') return false;
        const original = root.saveDB;
        wrapped = true;
        root.saveDB = function (domain) {
            const result = original.apply(this, arguments);
            emit(typeof domain === 'string' && domain ? domain : 'all');
            return result;
        };
        return true;
    }

    // مصدر الحقيقة الموحّد لكل مجال وظيفي متداخل
    const CoreRegistry = {
        absence: function () { return (root && root.AbsenceManager) || null; },
        grades: function () { return (root && root.GradesCalculator) || null; },
        massar: function () { return (root && root.MassarIO) || null; },
        cahier: function () { return (root && root.LessonLogEngine) || null; },
        remediation: function () { return (root && root.RemediationImpactEngine) || null; },
        printing: function () { return (root && root.PrintPreviewEngine) || null; },
        weeklyReport: function () { return (root && root.WeeklyReportEngine) || null; },
        migration: function () { return (root && root.AnnualMigrationEngine) || null; },
        safeHtml: function () { return (root && root.SafeHtml) || null; }
    };

    const api = {
        on: on,
        off: off,
        emit: emit,
        wrapSaveDB: wrapSaveDB,
        CoreRegistry: CoreRegistry
    };

    if (root) {
        root.StateBus = api;
        root.CoreRegistry = CoreRegistry;
        if (!wrapSaveDB()) {
            const doc = root.document;
            if (doc && typeof doc.addEventListener === 'function' && doc.readyState === 'loading') {
                doc.addEventListener('DOMContentLoaded', wrapSaveDB, { once: true });
            }
            if (typeof root.addEventListener === 'function') {
                root.addEventListener('load', wrapSaveDB, { once: true });
            }
        }
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
