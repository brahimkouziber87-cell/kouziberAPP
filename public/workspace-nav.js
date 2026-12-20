/**
 * تنظيم بصري للتنقل في 5 فضاءات عمل واضحة + شريط تنقل سفلي للهاتف (390×844)
 * دون تغيير أو حذف أي معرّف داخلي أو معالج switchTab(...) لضمان توافق جميع الاختبارات.
 */
(function (root, doc) {
    'use strict';

    const WORKSPACES = [
        { id: 'today', label: 'القسم اليوم', shortLabel: 'اليوم', icon: '📌', tabKeys: ['home', 'attendance', 'lessons', 'lessonLog', 'cahier', 'whiteboard'], defaultTab: 'home' },
        { id: 'assessment', label: 'التقويم ومسار', shortLabel: 'مسار', icon: '📝', tabKeys: ['grades', 'massar', 'reports', 'exams'], defaultTab: 'grades' },
        { id: 'planning', label: 'التخطيط والملف التربوي', shortLabel: 'التخطيط', icon: '📅', tabKeys: ['timetable', 'calendar', 'portfolio', 'resources'], defaultTab: 'timetable' },
        { id: 'analytics', label: 'التحليل والدعم', shortLabel: 'الدعم', icon: '📊', tabKeys: ['dashboard', 'analysis', 'tutoring'], defaultTab: 'dashboard' },
        { id: 'admin', label: 'الموسّعات والإدارة', shortLabel: 'الإدارة', icon: '⚙️', tabKeys: ['admin', 'settings', 'archive', 'distance'], defaultTab: 'settings' }
    ];

    function findWorkspaceForTab(tabKey) {
        const k = String(tabKey || '').toLowerCase();
        for (let i = 0; i < WORKSPACES.length; i++) {
            if (WORKSPACES[i].tabKeys.some(function (t) { return t.toLowerCase() === k; })) {
                return WORKSPACES[i];
            }
        }
        return WORKSPACES[0];
    }

    function activateWorkspace(wsId) {
        const ws = WORKSPACES.find(function (w) { return w.id === wsId; }) || WORKSPACES[0];
        if (doc) {
            doc.querySelectorAll('[data-workspace-pill]').forEach(function (btn) {
                const active = btn.getAttribute('data-workspace-pill') === ws.id;
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                btn.style.background = active ? '#1e3a8a' : '#f1f5f9';
                btn.style.color = active ? '#ffffff' : '#334155';
            });
        }
        if (root && typeof root.switchTab === 'function') {
            try { root.switchTab(ws.defaultTab); } catch (_e) {}
        }
        return ws;
    }

    function injectStyles() {
        if (!doc || doc.getElementById('workspaceNavStyles')) return;
        const st = doc.createElement('style');
        st.id = 'workspaceNavStyles';
        st.textContent = [
            '#workspaceGroupBar{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;padding:6px 8px;background:#f8fafc;border-bottom:1px solid #e2e8f0;}',
            '#workspaceGroupBar button{min-height:36px;padding:0 11px;border:1px solid #cbd5e1;border-radius:999px;background:#f1f5f9;color:#334155;font-weight:800;font-size:0.76rem;cursor:pointer;font-family:inherit;white-space:nowrap;}',
            '#mobileWorkspaceBottomNav{display:none;}',
            '@media (max-width:640px){',
            '  #workspaceGroupBar button{min-height:40px;font-size:0.74rem;}',
            '  #mobileWorkspaceBottomNav{position:fixed;bottom:0;left:0;right:0;z-index:9990;display:grid;grid-template-columns:repeat(5,1fr);background:#0f172a;border-top:1px solid #334155;padding:4px 2px env(safe-area-inset-bottom,4px);}',
            '  #mobileWorkspaceBottomNav button{min-height:46px;border:none;background:transparent;color:#cbd5e1;font-family:inherit;font-size:0.65rem;font-weight:700;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;cursor:pointer;}',
            '  #mobileWorkspaceBottomNav button[aria-pressed="true"]{color:#38bdf8;}',
            '  body{padding-bottom:62px !important;}',
            '}',
            '@media print{#workspaceGroupBar,#mobileWorkspaceBottomNav{display:none !important;}}'
        ].join('\n');
        (doc.head || doc.body).appendChild(st);
    }

    function mount() {
        if (!doc) return;
        injectStyles();

        const navTabs = doc.querySelector('.nav-tabs');
        if (navTabs && !doc.getElementById('workspaceGroupBar')) {
            const bar = doc.createElement('div');
            bar.id = 'workspaceGroupBar';
            bar.setAttribute('role', 'navigation');
            bar.setAttribute('aria-label', 'فضاءات العمل الخمسة');
            bar.innerHTML = WORKSPACES.map(function (ws, idx) {
                return '<button type="button" data-workspace-pill="' + ws.id + '" aria-pressed="' + (idx === 0 ? 'true' : 'false') + '">' +
                    ws.icon + ' ' + ws.label + '</button>';
            }).join('');
            navTabs.parentNode.insertBefore(bar, navTabs);
            bar.querySelectorAll('[data-workspace-pill]').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    activateWorkspace(btn.getAttribute('data-workspace-pill'));
                });
            });
        }

        if (doc.body && !doc.getElementById('mobileWorkspaceBottomNav')) {
            const mob = doc.createElement('nav');
            mob.id = 'mobileWorkspaceBottomNav';
            mob.setAttribute('aria-label', 'التنقل السريع على الهاتف');
            mob.innerHTML = WORKSPACES.map(function (ws, idx) {
                return '<button type="button" data-workspace-pill="' + ws.id + '" aria-pressed="' + (idx === 0 ? 'true' : 'false') + '">' +
                    '<span style="font-size:1rem;">' + ws.icon + '</span><span>' + ws.shortLabel + '</span></button>';
            }).join('');
            doc.body.appendChild(mob);
            mob.querySelectorAll('[data-workspace-pill]').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    activateWorkspace(btn.getAttribute('data-workspace-pill'));
                });
            });
        }
    }

    const api = {
        WORKSPACES: WORKSPACES,
        findWorkspaceForTab: findWorkspaceForTab,
        activateWorkspace: activateWorkspace,
        mount: mount
    };

    if (root) root.WorkspaceNav = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;

    if (doc && doc.readyState === 'loading') {
        doc.addEventListener('DOMContentLoaded', mount, { once: true });
    } else if (doc) {
        setTimeout(mount, 0);
    }
})(typeof window !== 'undefined' ? window : globalThis, typeof document !== 'undefined' ? document : null);
