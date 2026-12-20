/**
 * مولّد جذاذة الدرس التربوية (Fiche Pédagogique) — طباعة A4 وتصدير XeLaTeX.
 * يعتمد على الطبقة الديداكتيكية window.CahierDidactics (إن توفرت) وSafeHtml لتعقيم المخرجات.
 */
(function (root) {
    'use strict';

    function esc(val) {
        if (root && root.SafeHtml && typeof root.SafeHtml.escapeHtml === 'function') {
            return root.SafeHtml.escapeHtml(val);
        }
        return val === null || val === undefined
            ? ''
            : String(val).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function didacticRolesForBadge(badge, isBiof) {
        const b = String(badge || '');
        if (isBiof) {
            if (/تذكير|rappel/i.test(b)) return { teacher: 'Mobilise les prérequis par des questions ciblées.', student: 'Rappelle les formules et corrige ses erreurs.', eval: 'Évaluation diagnostique rapide.' };
            if (/نشاط|activit/i.test(b)) return { teacher: 'Propose la situation-problème et oriente sans donner la réponse.', student: 'Explore, conjecture et formule un résultat.', eval: 'Observation des démarches.' };
            if (/tice/i.test(b)) return { teacher: 'Pilote la simulation (GeoGebra / Tableur).', student: 'Observe les invariants et vérifie les conjectures.', eval: 'Validation graphique.' };
            if (/تطبيق|application/i.test(b)) return { teacher: 'Accompagne la recherche individuelle.', student: 'Résout et rédige au tableau.', eval: 'Évaluation formative.' };
            if (/طريقة|méthode|methode/i.test(b)) return { teacher: 'Explicite la démarche et les points de vigilance.', student: 'Applique la méthode sur des exemples gradués.', eval: 'Vérification de la rigueur.' };
            return { teacher: 'Institutionnalise le savoir mathématique.', student: 'Participe à la démonstration et note la synthèse.', eval: 'Exemple d’application directe.' };
        }
        if (/تذكير/.test(b)) return { teacher: 'يستحضر المكتسبات القبلية عبر أسئلة مركزة ويعالج التعثرات الآنية.', student: 'يجيب ويستذكر القواعد الأساسية ويصحح أخطاءه.', eval: 'تقويم تشخيصي شفوي سريع.' };
        if (/نشاط/.test(b)) return { teacher: 'يطرح الوضعية-المشكلة ويوجه المجموعات دون تقديم الجواب الجاهز.', student: 'يستكشف ويفترض ويناقش في ثنائيات ويصوغ النتيجة.', eval: 'ملاحظة المقاربات وتقاسم النتائج.' };
        if (/tice/i.test(b)) return { teacher: 'يعرض المحاكاة التفاعلية (GeoGebra / المجدول) ويطرح أسئلة موجهة.', student: 'يلاحظ الثوابت ويتحقق من التخمينات.', eval: 'تصديق مبياني للنتائج.' };
        if (/تطبيق/.test(b)) return { teacher: 'يؤطر البحث الفردي ويدعم التلاميذ المتعثرين.', student: 'يحل التطبيق بالدفتر ويحرر الحل على السبورة.', eval: 'تقويم تكويني ومعالجة فورية.' };
        if (/طريقة/.test(b)) return { teacher: 'يوضح الخطوات المنهجية ونقط الانتباه والأخطاء الشائعة.', student: 'يطبق الطريقة على أمثلة متدرجة.', eval: 'فحص دقة التحرير والمنهجية.' };
        return { teacher: 'يمأسس المعرفة الرياضية ويبرز الشروط والنتائج الأساسية.', student: 'يشارك في البرهان ويدون الملخص ويطرح استفساراته.', eval: 'تحقق مباشر من الفهم بمثال.' };
    }

    function generateLessonPrepSheet(input) {
        const opts = input || {};
        const isBiof = opts.lang === 'biof' || opts.lang === 'fr';
        const levelKey = opts.levelKey || '';
        const chapterId = opts.chapterId || '';
        const trackCode = opts.trackCode || '';
        const didactics = (root && root.CahierDidactics && typeof root.CahierDidactics.getLessonDidactics === 'function')
            ? root.CahierDidactics.getLessonDidactics(levelKey, chapterId)
            : null;
        const textbooks = (root && root.CahierDidactics && typeof root.CahierDidactics.getOfficialTextbooksForTrack === 'function')
            ? root.CahierDidactics.getOfficialTextbooksForTrack(trackCode, isBiof ? 'biof' : 'ar')
            : (isBiof ? 'Al Moufid / Maxi Maths (Manuel officiel)' : 'الكتاب المدرسي الرسمي المعتمد');

        const rawItems = Array.isArray(opts.items) ? opts.items : [];
        const phases = rawItems.map(function (it, idx) {
            const badge = it.badge || it.type || (isBiof ? 'Cours' : 'درس');
            const roles = didacticRolesForBadge(badge, isBiof);
            return {
                order: idx + 1,
                badge: badge,
                title: String(it.text || it.title || ''),
                durationMin: Number(it.durationMin) > 0 ? Number(it.durationMin) : 15,
                teacherActivity: roles.teacher,
                studentActivity: roles.student,
                evaluation: roles.eval
            };
        });

        return {
            title: String(opts.title || (isBiof ? 'Fiche pédagogique' : 'جذاذة درس')),
            className: String(opts.className || ''),
            levelKey: levelKey,
            trackCode: trackCode,
            chapterId: chapterId,
            date: String(opts.date || ''),
            durationHours: Number(opts.durationHours) > 0 ? Number(opts.durationHours) : null,
            lang: isBiof ? 'biof' : 'ar',
            textbooks: textbooks,
            prerequisites: (didactics && didactics.prerequisites) || [],
            orientations: (didactics && didactics.orientations) || [],
            extensions: (didactics && didactics.extensions) || [],
            difficulties: (didactics && didactics.difficulties) || [],
            remediation: (didactics && didactics.remediation) || [],
            phases: phases
        };
    }

    function formatDisplayText(x) {
        const s = String(x == null ? '' : x);
        if (s.includes('$') && root && root.CahierUiEnhancements && typeof root.CahierUiEnhancements.formatInlineLatexToUnicode === 'function') {
            return esc(root.CahierUiEnhancements.formatInlineLatexToUnicode(s));
        }
        return esc(s);
    }

    function buildLessonPrepHtml(sheet) {
        const isBiof = sheet.lang === 'biof';
        const dir = isBiof ? 'ltr' : 'rtl';
        const list = function (arr) {
            return arr.length
                ? '<ul>' + arr.map(function (x) { return '<li>' + formatDisplayText(x) + '</li>'; }).join('') + '</ul>'
                : '<em>—</em>';
        };
        const rows = sheet.phases.map(function (p) {
            return '<tr>' +
                '<td>' + esc(p.order) + '</td>' +
                '<td><strong>' + esc(p.badge) + '</strong></td>' +
                '<td>' + formatDisplayText(p.title) + '</td>' +
                '<td>' + esc(p.durationMin) + ' min</td>' +
                '<td>' + esc(p.teacherActivity) + '</td>' +
                '<td>' + esc(p.studentActivity) + '</td>' +
                '<td>' + esc(p.evaluation) + '</td>' +
                '</tr>';
        }).join('');

        return '<!DOCTYPE html><html lang="' + (isBiof ? 'fr' : 'ar') + '" dir="' + dir + '"><head><meta charset="utf-8">' +
            '<title>' + esc(sheet.title) + '</title>' +
            '<style>@page{size:A4 landscape;margin:12mm;}body{font-family:Cairo,Arial,sans-serif;color:#0f172a;font-size:12px;line-height:1.5;}h1{font-size:17px;margin:0 0 6px;color:#0f172a;}table{width:100%;border-collapse:collapse;margin-top:8px;}th,td{border:1px solid #cbd5e1;padding:6px;vertical-align:top;}th{background:#f1f5f9;font-weight:800;}.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;}.box{border:1px solid #cbd5e1;border-radius:6px;padding:7px;background:#f8fafc;}.box h3{margin:0 0 4px;font-size:12px;color:#1e3a8a;}ul{margin:0;padding-inline-start:18px;}</style></head><body>' +
            '<h1>' + esc(sheet.title) + (sheet.className ? ' — ' + esc(sheet.className) : '') + '</h1>' +
            '<div><strong>' + (isBiof ? 'Références :' : 'المراجع والوسائط :') + '</strong> ' + esc(sheet.textbooks) + '</div>' +
            '<div class="grid">' +
            '<div class="box"><h3>' + (isBiof ? 'Prérequis' : 'المكتسبات القبلية') + '</h3>' + list(sheet.prerequisites) + '</div>' +
            '<div class="box"><h3>' + (isBiof ? 'Orientations pédagogiques' : 'التوجيهات التربوية') + '</h3>' + list(sheet.orientations) + '</div>' +
            '<div class="box"><h3>' + (isBiof ? 'Difficultés attendues' : 'الصعوبات والأخطاء المتوقعة') + '</h3>' + list(sheet.difficulties) + '</div>' +
            '<div class="box"><h3>' + (isBiof ? 'Remédiation & Extensions' : 'سبل المعالجة والامتدادات') + '</h3>' + list(sheet.remediation.concat(sheet.extensions)) + '</div>' +
            '</div>' +
            '<table><thead><tr><th>#</th><th>' + (isBiof ? 'Type' : 'النوع') + '</th><th>' + (isBiof ? 'Contenu' : 'المحتوى') + '</th><th>' + (isBiof ? 'Durée' : 'المدة') + '</th><th>' + (isBiof ? 'Rôle du professeur' : 'دور الأستاذ') + '</th><th>' + (isBiof ? 'Rôle de l’élève' : 'دور التلميذ') + '</th><th>' + (isBiof ? 'Évaluation' : 'التقويم') + '</th></tr></thead><tbody>' +
            (rows || '<tr><td colspan="7">—</td></tr>') +
            '</tbody></table></body></html>';
    }

    function escapeTexText(s) {
        return String(s == null ? '' : s)
            .replace(/\\/g, '\\textbackslash{}')
            .replace(/([&%$#_{}])/g, '\\$1');
    }

    function buildLessonPrepTex(sheet) {
        const lines = [
            '% Fiche pédagogique / جذاذة درس — وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل',
            '\\section*{' + escapeTexText(sheet.title) + '}',
            '\\textbf{Références :} ' + escapeTexText(sheet.textbooks) + ' \\\\'
        ];
        if (sheet.prerequisites.length) {
            lines.push('\\textbf{Prérequis / المكتسبات القبلية :}');
            lines.push('\\begin{itemize}');
            sheet.prerequisites.forEach(function (x) { lines.push('  \\item ' + escapeTexText(x)); });
            lines.push('\\end{itemize}');
        }
        if (sheet.orientations.length) {
            lines.push('\\textbf{Orientations / التوجيهات التربوية :}');
            lines.push('\\begin{itemize}');
            sheet.orientations.forEach(function (x) { lines.push('  \\item ' + escapeTexText(x)); });
            lines.push('\\end{itemize}');
        }
        return lines.join('\n') + '\n';
    }

    const api = {
        generateLessonPrepSheet: generateLessonPrepSheet,
        buildLessonPrepHtml: buildLessonPrepHtml,
        buildLessonPrepTex: buildLessonPrepTex
    };

    if (root) root.CahierLessonPrep = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
