/**
 * قفل بين تبويبات المتصفح (BroadcastChannel): تبويب واحد فقط يكتب في التخزين المحلي.
 * عند فتح المنظومة في تبويب ثانٍ يصبح هذا الأخير «للقراءة فقط» لمنع الكتابة الفوقية الصامتة.
 * في متصفح بلا BroadcastChannel (أو Node) لا يتغير شيء.
 */
(function (root) {
    'use strict';

    const HEARTBEAT_MS = 2000;
    const STALE_MS = 6000;
    const CLAIM_DELAY_MS = 500;
    const READ_ONLY_MSG = 'هذا التبويب للقراءة فقط: الدفتر مفتوح في تبويب آخر. اضغط «العمل في هذا التبويب» أولاً';

    let currentReadOnly = false;

    function isTabReadOnly() {
        return currentReadOnly;
    }

    function blockIfReadOnly(notify) {
        if (!currentReadOnly) return false;
        if (typeof notify === 'function') notify(READ_ONLY_MSG);
        return true;
    }

    function createTabLock(onChange) {
        if (typeof BroadcastChannel === 'undefined') return null;
        const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
        let ch;
        try {
            ch = new BroadcastChannel('kouziber-cahier:tabs');
        } catch (_err) {
            return null;
        }
        let readOnly = false;
        let since = 0;
        let lastActiveSeen = 0;

        function set(ro, fromOther) {
            if (ro === readOnly) return;
            readOnly = ro;
            currentReadOnly = ro;
            if (typeof onChange === 'function') onChange(ro, Boolean(fromOther));
        }

        function post(t) {
            try {
                ch.postMessage({ t: t, id: id, since: since });
            } catch (_err) {}
        }

        function claim(fromOther) {
            since = Date.now();
            set(false, fromOther);
            post('active');
        }

        ch.onmessage = function (e) {
            const m = e && e.data;
            if (!m || m.id === id) return;
            if (m.t === 'hello') {
                if (!readOnly && since > 0) post('active');
            } else if (m.t === 'active') {
                lastActiveSeen = Date.now();
                if (!readOnly && (since === 0 || m.since > since || (m.since === since && m.id > id))) {
                    set(true, false);
                }
            } else if (m.t === 'takeover') {
                lastActiveSeen = Date.now();
                set(true, false);
            } else if (m.t === 'bye' && readOnly) {
                claim(true);
            }
        };

        const claimTimer = setTimeout(function () {
            if (!readOnly && since === 0) claim(false);
        }, CLAIM_DELAY_MS);

        const beat = setInterval(function () {
            if (!readOnly) {
                if (since > 0) post('active');
            } else if (Date.now() - lastActiveSeen > STALE_MS) {
                claim(true);
            }
        }, HEARTBEAT_MS);

        function onHide() {
            if (!readOnly && since > 0) post('bye');
        }

        if (root && typeof root.addEventListener === 'function') {
            root.addEventListener('pagehide', onHide);
        }
        post('hello');

        return {
            takeOver: function () {
                since = Date.now();
                post('takeover');
                set(false, true);
            },
            dispose: function () {
                onHide();
                clearTimeout(claimTimer);
                clearInterval(beat);
                currentReadOnly = false;
                if (root && typeof root.removeEventListener === 'function') {
                    root.removeEventListener('pagehide', onHide);
                }
                ch.close();
            }
        };
    }

    const api = {
        READ_ONLY_MSG: READ_ONLY_MSG,
        isTabReadOnly: isTabReadOnly,
        blockIfReadOnly: blockIfReadOnly,
        createTabLock: createTabLock
    };

    if (root) root.TabLock = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
