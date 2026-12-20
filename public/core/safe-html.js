// وحدة الترميز والأمان المشتركة (المصدر الوحيد لدوال تعقيم HTML والسمات)
(function (root) {
    'use strict';

    function escapeHtml(val) {
        if (val === null || val === undefined) return '';
        return String(val)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function escapeJsAttr(val) {
        if (val === null || val === undefined) return '';
        const js = String(val)
            .replace(/\\/g, '\\\\')
            .replace(/'/g, "\\'")
            .replace(/\r/g, '\\r')
            .replace(/\n/g, '\\n')
            .replace(/\u2028/g, '\\u2028')
            .replace(/\u2029/g, '\\u2029');
        return js
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    const SafeHtml = {
        escapeHtml: escapeHtml,
        escapeJsAttr: escapeJsAttr,
        escapeAttr: escapeHtml
    };

    if (root) {
        root.SafeHtml = SafeHtml;
        if (!root.escapeHtml) root.escapeHtml = escapeHtml;
        if (!root.escapeJsAttr) root.escapeJsAttr = escapeJsAttr;
    }

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = SafeHtml;
    }
})(typeof window !== 'undefined' ? window : globalThis);
