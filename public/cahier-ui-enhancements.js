/**
 * طبقة ربط الواجهة الموحّدة لجميع محركات دفتر النصوص المطوّرة (إغلاق فجوة UI Wiring 9/9).
 * مستقل تماماً عن public/app.js ولا يغيّر أي نص تختبره اختبارات cahier-*.test.mjs.
 */
(function (root, doc) {
    'use strict';

    function esc(val) {
        if (root && root.SafeHtml && typeof root.SafeHtml.escapeHtml === 'function') {
            return root.SafeHtml.escapeHtml(val);
        }
        return val === null || val === undefined
            ? ''
            : String(val).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // تحويل صيغ $...$ الخام في التسميات المرئية (مثل خانات الاختيار في 2BAC_EXP) إلى Unicode معزول بـ dir="ltr"
    function formatInlineLatexToUnicode(raw) {
        const s = String(raw == null ? '' : raw);
        if (!s.includes('$')) return s;
        const map = {
            '\\forall': '∀', '\\exists': '∃', '\\notin': '∉', '\\infty': '∞',
            '\\int': '∫', '\\sum': '∑', '\\prod': '∏', '\\setminus': '∖',
            '\\cdot': '·', '\\in': '∈', '\\subset': '⊂', '\\subseteq': '⊆',
            '\\cup': '∪', '\\cap': '∩', '\\emptyset': '∅', '\\Rightarrow': '⇒',
            '\\Leftrightarrow': '⇔', '\\to': '→', '\\mapsto': '↦',
            '\\leq': '≤', '\\le': '≤', '\\geq': '≥', '\\ge': '≥',
            '\\neq': '≠', '\\approx': '≈', '\\pm': '±', '\\times': '×', '\\div': '÷',
            '\\pi': 'π', '\\Delta': 'Δ', '\\alpha': 'α', '\\beta': 'β', '\\theta': 'θ',
            '\\varepsilon': 'ε', '\\epsilon': 'ε', '\\ell': 'ℓ', '\\prime': '′',
            '\\lim': 'lim', '\\sin': 'sin', '\\cos': 'cos', '\\ln': 'ln', '\\exp': 'exp'
        };
        const ordered = Object.keys(map).sort(function (a, b) { return b.length - a.length; });
        const sub = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
        const sup = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
        return s.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, function (_, d1, d2) {
            let expr = (d1 !== undefined ? d1 : d2)
                .replace(/\\(?:dfrac|frac)\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '($1)/($2)')
                .replace(/\\sqrt\s*\[([^\]]+)\]\s*\{([^{}]+)\}/g, '($2)^(1/$1)')
                .replace(/\\sqrt\s*\{([^{}]+)\}/g, '√($1)')
                .replace(/\\mathbb\s*\{([A-Z])\}/g, function (__, l) { return ({ N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', C: 'ℂ' })[l] || l; })
                .replace(/\\mathcal\s*\{([^{}]+)\}/g, '$1')
                .replace(/\\vec\s*\{([^{}]+)\}/g, '$1⃗')
                .replace(/\\[,;! ]/g, ' ')
                .replace(/_\{?(\d)\}?/g, function (__, d) { return sub[d] || '_' + d; })
                .replace(/\^\{?(\d)\}?/g, function (__, d) { return sup[d] || '^' + d; });
            ordered.forEach(function (cmd) { expr = expr.split(cmd).join(map[cmd]); });
            return expr.replace(/\\[a-zA-Z]+/g, function (m) { return m.slice(1); }).replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
        });
    }

    function openInAppPreviewModal(title, htmlContent, downloadName, downloadMime, downloadText) {
        if (!doc || !doc.body) return;
        const old = doc.getElementById('cahierEnhancedPreviewModal');
        if (old) old.remove();

        const modal = doc.createElement('div');
        modal.id = 'cahierEnhancedPreviewModal';
        modal.style.cssText = 'position:fixed;inset:0;z-index:99990;background:rgba(15,23,42,0.72);display:flex;align-items:center;justify-content:center;padding:12px;';

        const card = doc.createElement('div');
        card.style.cssText = 'width:100%;max-width:960px;max-height:92vh;background:#fff;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(15,23,42,0.4);';

        const bar = doc.createElement('div');
        bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:10px 14px;background:#0f172a;color:#fff;';
        bar.innerHTML = '<strong style="font-size:0.92rem;">' + esc(title) + '</strong>' +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<button type="button" data-preview-print style="min-height:40px;padding:0 12px;border:none;border-radius:8px;background:#059669;color:#fff;font-weight:800;cursor:pointer;">🖨️ طباعة A4</button>' +
            (downloadText ? '<button type="button" data-preview-dl style="min-height:40px;padding:0 12px;border:none;border-radius:8px;background:#2563eb;color:#fff;font-weight:800;cursor:pointer;">⬇ تنزيل</button>' : '') +
            '<button type="button" data-preview-close style="min-height:40px;padding:0 12px;border:1px solid #475569;border-radius:8px;background:#1e293b;color:#fff;font-weight:800;cursor:pointer;">✕ إغلاق</button>' +
            '</div>';

        const iframe = doc.createElement('iframe');
        iframe.style.cssText = 'width:100%;height:74vh;border:none;background:#f8fafc;';
        iframe.setAttribute('title', title);
        iframe.setAttribute('sandbox', 'allow-modals allow-same-origin');
        iframe.srcdoc = htmlContent;

        card.appendChild(bar);
        card.appendChild(iframe);
        modal.appendChild(card);
        doc.body.appendChild(modal);

        bar.querySelector('[data-preview-close]').addEventListener('click', function () { modal.remove(); });
        bar.querySelector('[data-preview-print]').addEventListener('click', function () {
            try { iframe.contentWindow && iframe.contentWindow.print(); } catch (_e) {}
        });
        const dlBtn = bar.querySelector('[data-preview-dl]');
        if (dlBtn && downloadText) {
            dlBtn.addEventListener('click', function () {
                downloadBlob(new Blob([downloadText], { type: downloadMime || 'text/plain;charset=utf-8' }), downloadName || 'export.txt');
            });
        }
    }

    function downloadBlob(blob, filename) {
        if (!doc || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return;
        const a = doc.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        doc.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1200);
    }

    function getActiveClassName() {
        const db = (root && root.db) || {};
        if (root && typeof root.getCurrentClassName === 'function') {
            const c = root.getCurrentClassName();
            if (c) return c;
        }
        if (db.currentClass) return db.currentClass;
        const keys = Object.keys(db.classes || {});
        return keys[0] || '';
    }

    function getActiveChapterId() {
        try {
            if (root && root.StructuredCahier && typeof root.StructuredCahier.getState === 'function') {
                const st = root.StructuredCahier.getState();
                const lid = st && (st.selectedLessonId || st.lessonId || st.activeLessonId);
                if (lid) {
                    const m = String(lid).match(/L\d+/i);
                    if (m) return m[0].toUpperCase();
                }
            }
            if (doc) {
                const sel = doc.querySelector('#scLessonSelect, select[id*="Lesson"], select[id*="lesson"]');
                if (sel && sel.value) {
                    const m = String(sel.value).match(/L\d+/i);
                    if (m) return m[0].toUpperCase();
                }
            }
        } catch (_e) {}
        return 'L1';
    }

    function renderDidacticsCard(container, clsName) {
        if (!container || !root.CahierDidactics) return;
        const rec = (root.LessonLogEngine && typeof root.LessonLogEngine.recognizeTrackFromClassName === 'function')
            ? root.LessonLogEngine.recognizeTrackFromClassName(clsName)
            : { trackCode: '2BSE', isBiofHint: false };
        const track = rec.trackCode || '2BSE';
        const lang = rec.isBiofHint ? 'biof' : 'ar';
        const textbooks = root.CahierDidactics.getOfficialTextbooksForTrack(track, lang);
        const levelKey = track + '_S1';
        const chapterId = getActiveChapterId();
        const entry = root.CahierDidactics.getLessonDidactics(levelKey, chapterId)
            || root.CahierDidactics.getLessonDidactics(levelKey, 'L1')
            || root.CahierDidactics.getLessonDidactics('2BSE_S1', 'L1');
        const list = function (arr) {
            return (arr || []).map(function (x) { return '<li>' + esc(formatInlineLatexToUnicode(x)) + '</li>'; }).join('') || '<li>—</li>';
        };
        container.innerHTML =
            '<div style="border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;padding:10px;font-size:0.82rem;line-height:1.6;">' +
            '<div style="font-weight:900;color:#1e3a8a;margin-bottom:4px;">📘 البطاقة الديداكتيكية ومراجع الكتب (' + esc(track) + (rec.isBiofHint ? ' • BIOF' : '') + ')</div>' +
            '<div style="margin-bottom:6px;"><strong>الكتب المدرسية المقترحة:</strong> <span dir="' + (rec.isBiofHint ? 'ltr' : 'rtl') + '">' + esc(textbooks) + '</span></div>' +
            (entry ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;">' +
                '<div><strong>المكتسبات القبلية:</strong><ul style="margin:3px 0;padding-inline-start:18px;">' + list(entry.prerequisites) + '</ul></div>' +
                '<div><strong>التوجيهات التربوية:</strong><ul style="margin:3px 0;padding-inline-start:18px;">' + list(entry.orientations) + '</ul></div>' +
                '<div><strong>الصعوبات المتوقعة:</strong><ul style="margin:3px 0;padding-inline-start:18px;">' + list(entry.difficulties) + '</ul></div>' +
                '<div><strong>المعالجة والدعم:</strong><ul style="margin:3px 0;padding-inline-start:18px;">' + list(entry.remediation) + '</ul></div>' +
                '</div>' : '') +
            '</div>';
    }

    function openLessonPrepPreview() {
        if (!root.CahierLessonPrep) return;
        const cls = getActiveClassName();
        const rec = (root.LessonLogEngine && root.LessonLogEngine.recognizeTrackFromClassName)
            ? root.LessonLogEngine.recognizeTrackFromClassName(cls)
            : { trackCode: '2BSE', isBiofHint: false };
        const track = rec.trackCode || '2BSE';
        const sheet = root.CahierLessonPrep.generateLessonPrepSheet({
            title: cls ? 'جذاذة درس — ' + cls : 'جذاذة درس',
            className: cls,
            levelKey: track + '_S1',
            chapterId: getActiveChapterId(),
            trackCode: track,
            lang: rec.isBiofHint ? 'biof' : 'ar',
            items: [{ badge: 'تذكير', text: 'استحضار المكتسبات القبلية', durationMin: 10 }, { badge: 'نشاط بنائي', text: 'تقديم المفهوم الأساسي', durationMin: 20 }, { badge: 'تعريف', text: 'مأسسة المعرفة', durationMin: 15 }, { badge: 'تطبيق', text: 'تطبيقات وتمارين موجهة', durationMin: 15 }]
        });
        openInAppPreviewModal(
            'جذاذة الدرس (A4 / XeLaTeX)',
            root.CahierLessonPrep.buildLessonPrepHtml(sheet),
            'fiche_pedagogique_' + (cls || 'math').replace(/\s+/g, '_') + '.tex',
            'application/x-tex;charset=utf-8',
            root.CahierLessonPrep.buildLessonPrepTex(sheet)
        );
    }

    function openWeeklyReportPreview() {
        if (!root.WeeklyReportEngine) return;
        const db = (root && root.db) || {};
        const summary = root.WeeklyReportEngine.buildWeeklyReportSummary(db, {});
        openInAppPreviewModal(
            'التقرير الأسبوعي الموحد (A4)',
            root.WeeklyReportEngine.buildWeeklyReportPrintHtml(summary, db.teacherProfile || {}),
            'weekly_report_' + summary.fromDate + '.html',
            'text/html;charset=utf-8',
            root.WeeklyReportEngine.buildWeeklyReportPrintHtml(summary, db.teacherProfile || {})
        );
    }

    function exportSingleSessionTex() {
        if (!root.CahierLatexExport || typeof root.CahierLatexExport.buildSingleSessionLatex !== 'function') return;
        const db = (root && root.db) || {};
        const cls = getActiveClassName();
        const logs = (db.lessonLogs && Array.isArray(db.lessonLogs[cls])) ? db.lessonLogs[cls] : [];
        const latest = logs[logs.length - 1] || { number: 'حصة نموذجية', date: new Date().toISOString().slice(0, 10), content: '' };
        const tex = root.CahierLatexExport.buildSingleSessionLatex(latest, { className: cls });
        downloadBlob(new Blob([tex], { type: 'application/x-tex;charset=utf-8' }), 'session_' + (cls || 'math').replace(/\s+/g, '_') + '.tex');
        if (typeof root.showToast === 'function') root.showToast('✓ تم تنزيل ملف LaTeX للحصة الحالية');
    }

    function exportZipPackage() {
        if (!root.CahierLatexExport || typeof root.CahierLatexExport.buildCahierLatexZipPackage !== 'function') return;
        const db = (root && root.db) || {};
        const cls = getActiveClassName();
        const logs = (db.lessonLogs && Array.isArray(db.lessonLogs[cls])) ? db.lessonLogs[cls] : [];
        const rec = (root.LessonLogEngine && typeof root.LessonLogEngine.recognizeTrackFromClassName === 'function')
            ? root.LessonLogEngine.recognizeTrackFromClassName(cls)
            : { trackCode: '2BSE', isBiofHint: false };
        const track = rec.trackCode || '2BSE';
        const prepTex = root.CahierLessonPrep
            ? root.CahierLessonPrep.buildLessonPrepTex(root.CahierLessonPrep.generateLessonPrepSheet({
                title: 'جذاذة ' + cls,
                className: cls,
                trackCode: track,
                levelKey: track + '_S1',
                lang: rec.isBiofHint ? 'biof' : 'ar',
                chapterId: getActiveChapterId(),
                items: []
            }))
            : '';
        const pkg = root.CahierLatexExport.buildCahierLatexZipPackage(
            [{ className: cls || 'القسم', logs: logs }],
            { lessonPrepTex: prepTex },
            { teacher: db.teacherProfile || {} }
        );
        downloadBlob(new Blob([pkg.bytes], { type: 'application/zip' }), 'cahier_latex_package_' + (cls || 'all').replace(/\s+/g, '_') + '.zip');
        if (typeof root.showToast === 'function') root.showToast('✓ تم تنزيل حزمة LaTeX (ZIP) الجاهزة لـ Overleaf');
    }

    function openAnnualMigrationModal() {
        if (!root.AnnualMigrationEngine) return;
        const db = (root && root.db) || {};
        const curYear = (db.teacherProfile && db.teacherProfile.academicYear) || '2025/2026';
        const archive = root.AnnualMigrationEngine.createSeasonArchiveBundle(db, curYear);
        const body = '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>body{font-family:Cairo,Arial,sans-serif;padding:18px;color:#0f172a;line-height:1.7;}.box{background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px;}</style></head><body>' +
            '<h2>الترحيل السنوي الآمن وأرشفة الموسم الدراسي</h2>' +
            '<div class="box"><strong>الموسم الحالي:</strong> ' + esc(archive.academicYear) + '<br>' +
            '<strong>عدد الأقسام:</strong> ' + archive.classesCount + ' | <strong>التلاميذ:</strong> ' + archive.studentsCount + ' | <strong>السجلات:</strong> ' + archive.recordsCount + '<br>' +
            '<strong>بصمة التحقق:</strong> <code dir="ltr">' + esc(archive.integrityHash) + '</code></div>' +
            '<p>اضغط «تنزيل» أعلاه لحفظ النسخة الأرشيفية الكاملة بصيغة JSON قبل تهيئة موسم دراسي جديد.</p></body></html>';
        openInAppPreviewModal(
            'معالج الترحيل السنوي الآمن',
            body,
            'archive_' + curYear.replace(/[^0-9A-Za-z_-]/g, '_') + '.json',
            'application/json;charset=utf-8',
            JSON.stringify(archive, null, 2)
        );
    }

    function mountRemediationImpactCard() {
        if (!doc || !root.RemediationImpactEngine) return;
        const host = doc.getElementById('annualAutoRemediationPlanContainer') || doc.getElementById('diagnosticRemediationContainer');
        if (!host) return;
        const db = (root && root.db) || {};
        const cls = getActiveClassName();
        const rawCls = (db.classes && db.classes[cls]) || [];
        const clsGrades = (db.grades && db.grades[cls]) || {};
        const transitions = root.RemediationImpactEngine.computeClassRemediationImpact(rawCls, clsGrades, { examCount: 3, semesters: ['s1', 's2'] });
        let card = doc.getElementById('remediationImpactSummaryCard');
        const isNew = !card;
        if (!card) {
            card = doc.createElement('div');
            card.id = 'remediationImpactSummaryCard';
            card.style.cssText = 'border:1px solid #bbf7d0;background:#f0fdf4;border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:0.82rem;color:#14532d;';
        }
        if (transitions.length === 0) {
            card.innerHTML = '<strong>📈 مؤشر قياس أثر الدعم:</strong> أدخل نقط فرضين متتاليين على الأقل لحساب نسبة الاستدراك تلقائياً.';
        } else {
            const t = transitions[transitions.length - 1];
            card.innerHTML = '<strong>📈 مؤشر أثر الدعم (' + esc(cls) + ' • ' + esc(t.fromExam) + '→' + esc(t.toExam) + '):</strong> ' +
                'متعثرون قبل الدعم: <b>' + t.strugglingBefore + '</b> | مستدركون: <b>' + t.recoveredCount + '</b>' +
                (t.recoveryPct !== null ? ' (<b>' + t.recoveryPct + '%</b>)' : '') + ' | تحسن النقطة: <b>' + t.avgDelta + '</b>';
        }
        if (isNew) host.insertBefore(card, host.firstChild);
    }

    function mountCahierEnhancedBar() {
        if (!doc) return;
        const anchor = doc.getElementById('structuredCahierModeBarHost');
        if (!anchor || doc.getElementById('cahierEnhancedToolsHost')) return;

        const host = doc.createElement('div');
        host.id = 'cahierEnhancedToolsHost';
        host.style.cssText = 'margin:10px 0;padding:10px;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc;';
        host.innerHTML =
            '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
            '<button type="button" id="btnToggleTodayView" style="min-height:40px;padding:0 12px;border:1px solid #0f766e;border-radius:8px;background:#f0fdfa;color:#0f766e;font-weight:800;font-size:0.8rem;cursor:pointer;">📅 حصص اليوم</button>' +
            '<button type="button" id="btnToggleDidacticsCard" style="min-height:40px;padding:0 12px;border:1px solid #1d4ed8;border-radius:8px;background:#eff6ff;color:#1d4ed8;font-weight:800;font-size:0.8rem;cursor:pointer;">📘 البطاقة الديداكتيكية</button>' +
            '<button type="button" id="btnOpenLessonPrepA4" style="min-height:40px;padding:0 12px;border:1px solid #4338ca;border-radius:8px;background:#eef2ff;color:#4338ca;font-weight:800;font-size:0.8rem;cursor:pointer;">📝 جذاذة الدرس</button>' +
            '<button type="button" id="btnOpenWeeklyReportA4" style="min-height:40px;padding:0 12px;border:1px solid #0369a1;border-radius:8px;background:#f0f9ff;color:#0369a1;font-weight:800;font-size:0.8rem;cursor:pointer;">📊 التقرير الأسبوعي A4</button>' +
            '<button type="button" id="btnExportSingleSessionTex" style="min-height:40px;padding:0 12px;border:1px solid #475569;border-radius:8px;background:#fff;color:#0f172a;font-weight:800;font-size:0.8rem;cursor:pointer;">⬇ حصة .tex</button>' +
            '<button type="button" id="btnExportCahierZip" style="min-height:40px;padding:0 12px;border:1px solid #0f172a;border-radius:8px;background:#0f172a;color:#fff;font-weight:800;font-size:0.8rem;cursor:pointer;">📦 حزمة ZIP</button>' +
            '<button type="button" id="btnOpenAnnualMigration" style="min-height:40px;padding:0 12px;border:1px solid #b45309;border-radius:8px;background:#fffbeb;color:#b45309;font-weight:800;font-size:0.8rem;cursor:pointer;">🗂️ أرشفة وترحيل سنوي</button>' +
            '</div>' +
            '<div id="cahierTodayViewPanel" style="display:none;margin-top:8px;"></div>' +
            '<div id="cahierDidacticsPanel" style="display:none;margin-top:8px;"></div>';

        anchor.parentNode.insertBefore(host, anchor);

        host.querySelector('#btnToggleTodayView').addEventListener('click', function () {
            const panel = host.querySelector('#cahierTodayViewPanel');
            const show = panel.style.display === 'none';
            panel.style.display = show ? 'block' : 'none';
            if (show && root.CahierTodayView) root.CahierTodayView.renderInto(panel);
        });
        host.querySelector('#btnToggleDidacticsCard').addEventListener('click', function () {
            const panel = host.querySelector('#cahierDidacticsPanel');
            const show = panel.style.display === 'none';
            panel.style.display = show ? 'block' : 'none';
            if (show) renderDidacticsCard(panel, getActiveClassName());
        });
        host.querySelector('#btnOpenLessonPrepA4').addEventListener('click', openLessonPrepPreview);
        host.querySelector('#btnOpenWeeklyReportA4').addEventListener('click', openWeeklyReportPreview);
        host.querySelector('#btnExportSingleSessionTex').addEventListener('click', exportSingleSessionTex);
        host.querySelector('#btnExportCahierZip').addEventListener('click', exportZipPackage);
        host.querySelector('#btnOpenAnnualMigration').addEventListener('click', openAnnualMigrationModal);
    }

    function initTabLockBanner() {
        if (!doc || !root.TabLock || typeof root.TabLock.createTabLock !== 'function') return;
        let lock = null;
        lock = root.TabLock.createTabLock(function (readOnly) {
            let banner = doc.getElementById('tabLockReadOnlyBanner');
            if (readOnly) {
                if (!banner) {
                    banner = doc.createElement('div');
                    banner.id = 'tabLockReadOnlyBanner';
                    banner.style.cssText = 'position:fixed;bottom:14px;left:14px;right:14px;z-index:99999;background:#78350f;color:#fff;padding:10px 14px;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;box-shadow:0 8px 24px rgba(0,0,0,0.3);font-size:0.84rem;';
                    banner.innerHTML = '<span>⚠️ هذا التبويب للقراءة فقط لأن الدفتر مفتوح في تبويب آخر.</span>' +
                        '<button type="button" id="btnTabLockTakeOver" style="min-height:40px;padding:0 12px;border:none;border-radius:8px;background:#fbbf24;color:#0f172a;font-weight:900;cursor:pointer;">العمل في هذا التبويب</button>';
                    doc.body.appendChild(banner);
                    banner.querySelector('#btnTabLockTakeOver').addEventListener('click', function () {
                        if (lock && typeof lock.takeOver === 'function') lock.takeOver();
                    });
                }
            } else if (banner) {
                banner.remove();
            }
        });
    }

    function sanitizeVisibleRawLatexCheckboxes() {
        if (!doc) return;
        doc.querySelectorAll('label').forEach(function (label) {
            if (!label.querySelector || !label.querySelector('input[type="checkbox"]')) return;
            const walker = doc.createTreeWalker(label, 4 /* TEXT_NODE */);
            let node;
            const toUpdate = [];
            while ((node = walker.nextNode())) {
                if (node.nodeValue && node.nodeValue.includes('$')) {
                    toUpdate.push(node);
                }
            }
            toUpdate.forEach(function (tNode) {
                const raw = tNode.nodeValue || '';
                const parts = raw.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g);
                if (parts.length <= 1) return;
                const frag = doc.createDocumentFragment();
                parts.forEach(function (part) {
                    if (part.length > 2 && part.startsWith('$') && part.endsWith('$')) {
                        const span = doc.createElement('span');
                        span.setAttribute('dir', 'ltr');
                        span.style.unicodeBidi = 'isolate';
                        span.textContent = formatInlineLatexToUnicode(part);
                        frag.appendChild(span);
                    } else if (part) {
                        frag.appendChild(doc.createTextNode(part));
                    }
                });
                if (tNode.parentNode) tNode.parentNode.replaceChild(frag, tNode);
            });
        });
    }

    function observeCheckboxLatexUpdates() {
        if (!doc || typeof MutationObserver === 'undefined') return;
        let timer = null;
        const schedule = function () {
            if (timer) clearTimeout(timer);
            timer = setTimeout(sanitizeVisibleRawLatexCheckboxes, 120);
        };
        const target = doc.getElementById('structuredCahierSelectorHost');
        if (target) {
            new MutationObserver(schedule).observe(target, { childList: true, subtree: true });
        }
        if (root && typeof root.addEventListener === 'function') {
            root.addEventListener('dbUpdated', function () {
                schedule();
                mountRemediationImpactCard();
            });
        }
    }

    function init() {
        mountCahierEnhancedBar();
        mountRemediationImpactCard();
        initTabLockBanner();
        sanitizeVisibleRawLatexCheckboxes();
        observeCheckboxLatexUpdates();
    }

    const api = {
        formatInlineLatexToUnicode: formatInlineLatexToUnicode,
        renderDidacticsCard: renderDidacticsCard,
        openLessonPrepPreview: openLessonPrepPreview,
        openWeeklyReportPreview: openWeeklyReportPreview,
        exportSingleSessionTex: exportSingleSessionTex,
        exportZipPackage: exportZipPackage,
        openAnnualMigrationModal: openAnnualMigrationModal,
        mountCahierEnhancedBar: mountCahierEnhancedBar,
        mountRemediationImpactCard: mountRemediationImpactCard,
        sanitizeVisibleRawLatexCheckboxes: sanitizeVisibleRawLatexCheckboxes,
        init: init
    };

    if (root) root.CahierUiEnhancements = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;

    if (doc && doc.readyState === 'loading') {
        doc.addEventListener('DOMContentLoaded', init, { once: true });
    } else if (doc) {
        setTimeout(init, 0);
    }
})(typeof window !== 'undefined' ? window : globalThis, typeof document !== 'undefined' ? document : null);
