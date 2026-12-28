/**
 * تصدير دفتر النصوص بصيغة LaTeX (XeLaTeX)
 * ------------------------------------------------------------
 * يولّد ملفا واحدا مستقلا (.tex) يُترجَم مباشرة في TeXstudio بمترجم XeLaTeX،
 * انطلاقا من حصص المنظومة نفسها ومن اختيارات نافذة «طبع دفتر النصوص»:
 * القسم، الفترة، الدرس، طبيعة الحصص، النموذج، الترويسة، الغلاف، حصيلة الدروس، التأشيرات، عمود الواجبات.
 *
 * - الصيغ الرياضية المكتوبة بين $...$ تُنقل كما هي، وباقي النص تُحمى رموزه الخاصة.
 * - لا تُطبع أي معطيات شخصية غير اسم الأستاذ (لا رقم بطاقة ولا هاتف ولا بريد).
 * - لا جهة ولا مؤسسة مفترضة: الخانات الناقصة تُترك منقطة لتُملأ يدويا.
 */
(function () {
    'use strict';

    const MINISTRY = 'وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل';
    const DOTS = '................................';

    // الرموز التعبيرية لا توجد في خطوط LaTeX العربية: تُحذف من النص المصدَّر
    const EMOJI_RE = /[\p{Extended_Pictographic}\u{FE0F}\u{FE0E}\u{200D}\u{20E3}]/gu;

    // أوامر لا مكان لها في صيغة رياضية (قراءة/كتابة ملفات أو تنفيذ أوامر أو تغيير قواعد الترجمة)
    const FORBIDDEN_MATH = /\\(?:(?:@@)?input|InputIfFileExists|inputIfFileExists|include(?:only)?|verbatiminput|lstinputlisting|write|newwrite|closeout|immediate|openout|openin|read|newread|readline|closein|catcode|def|edef|gdef|xdef|let|futurelet|expandafter|scantokens|makeatletter|newcommand|renewcommand|csname|special|ShellEscape|directlua|luadirect|latelua|usepackage|RequirePackage|documentclass|end|begin\s*\{document\})/;

    // رموز رياضية مكتوبة مباشرة في النص (لا توجد في الخط العربي): تُحوَّل إلى صيغ LaTeX
    const UNICODE_MATH = {
        'π': '\\pi', '≈': '\\approx', '≤': '\\leq', '≥': '\\geq', '≠': '\\neq', '≡': '\\equiv', '∞': '\\infty',
        '∈': '\\in', '∉': '\\notin', '⊂': '\\subset', '⊆': '\\subseteq', '⊇': '\\supseteq', '∪': '\\cup', '∩': '\\cap', '∅': '\\emptyset',
        '∀': '\\forall', '∃': '\\exists', '∧': '\\wedge', '∨': '\\vee', '×': '\\times', '÷': '\\div', '±': '\\pm',
        '→': '\\to', '↔': '\\leftrightarrow', '↦': '\\mapsto', '∘': '\\circ',
        '⇒': '\\Rightarrow', '⇔': '\\Leftrightarrow', '⊥': '\\perp', '∥': '\\parallel',
        '∑': '\\sum', '∫': '\\int', '∆': '\\Delta', 'Δ': '\\Delta',
        'α': '\\alpha', 'β': '\\beta', 'γ': '\\gamma', 'δ': '\\delta', 'ε': '\\varepsilon', 'θ': '\\theta',
        'λ': '\\lambda', 'μ': '\\mu', 'σ': '\\sigma', 'φ': '\\varphi', 'ω': '\\omega', 'Ω': '\\Omega',
        '√': '\\surd', 'ℕ': '\\mathbb{N}', 'ℤ': '\\mathbb{Z}', 'ℚ': '\\mathbb{Q}', 'ℝ': '\\mathbb{R}', 'ℂ': '\\mathbb{C}', '𝔻': '\\mathbb{D}',
        '°': '^{\\circ}'
    };
    const UNICODE_MATH_RE = new RegExp('[' + Object.keys(UNICODE_MATH).join('') + ']', 'gu');

    function stripEmoji(text) {
        return String(text == null ? '' : text)
            .replace(EMOJI_RE, ch => (Object.prototype.hasOwnProperty.call(UNICODE_MATH, ch) ? ch : ''))
            .replace(/[ \t]{2,}/g, ' ');
    }

    /** حماية الرموز الخاصة في نص عادي */
    function escapeTexText(text) {
        return String(text == null ? '' : text)
            .replace(/\r\n?/g, '\n')
            .replace(/\t/g, ' ')
            .replace(/\\/g, '\u0000')
            .replace(/([{}$&%#_])/g, '\\$1')
            .replace(/\^/g, '\\^{}')
            .replace(/~/g, '\\~{}')
            .replace(/\u0000/g, '\\textbackslash{}')
            .replace(UNICODE_MATH_RE, ch => `\\ensuremath{${UNICODE_MATH[ch]}}`);
    }

    /**
     * في فقرة عربية (من اليمين إلى اليسار) يقلب XeTeX ترتيب الكلمات اللاتينية المتتالية
     * («2BAC PC 1» تظهر «1 PC 2BAC»). كل مقطع لاتيني فيه حرف أو فراغ، وكل عدد عشري، يُكتب بـ \textfrench{}
     * (اتجاه وخط لاتينيان)، لأن الخط العربي يقلب الأعداد العشرية أيضا (3.14 تظهر 14.3).
     */
    function escapeTexBidi(text) {
        const src = String(text == null ? '' : text);
        const re = /[A-Za-z0-9\u00C0-\u024F](?:[A-Za-z0-9\u00C0-\u024F.,:;'’\/()+\-–= ]*[A-Za-z0-9\u00C0-\u024F)])?/g;
        let out = '';
        let last = 0;
        let m;
        while ((m = re.exec(src)) !== null) {
            out += escapeTexText(src.slice(last, m.index));
            const run = m[0];
            out += (/[A-Za-z\u00C0-\u024F]/.test(run) || /\s/.test(run) || /\d[.,:]\d/.test(run)) ? `\\textfrench{${escapeTexText(run)}}` : escapeTexText(run);
            last = m.index + run.length;
        }
        return out + escapeTexText(src.slice(last));
    }

    function bracesBalanced(s) {
        let depth = 0;
        for (let i = 0; i < s.length; i++) {
            const ch = s[i];
            if (ch === '\\') { i++; continue; }
            if (ch === '{') depth++;
            else if (ch === '}') { depth--; if (depth < 0) return false; }
        }
        return depth === 0;
    }

    function isSafeMath(body) {
        return body.trim().length > 0 && bracesBalanced(body) && !FORBIDDEN_MATH.test(body) && !/[%#&]/.test(body.replace(/\\[%#&]/g, ''));
    }

    /** نص مع صيغ: ما بين $...$ أو $$...$$ يُنقل كما هو إن كان سليما، والباقي يُحمى */
    function texWithMath(text) {
        const src = stripEmoji(text);
        const re = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
        let out = '';
        let last = 0;
        let m;
        while ((m = re.exec(src)) !== null) {
            out += escapeTexBidi(src.slice(last, m.index));
            const body = m[1] !== undefined ? m[1] : m[2];
            if (isSafeMath(body)) {
                out += m[1] !== undefined ? `$\\displaystyle ${body.trim()}$` : `$${body}$`;
            } else {
                out += `\\textfrench{${escapeTexText(m[0])}}`;
            }
            last = m.index + m[0].length;
        }
        out += escapeTexBidi(src.slice(last));
        return out;
    }

    /** نص متعدد الأسطر داخل خانة جدول */
    function texMultiline(text) {
        return String(text == null ? '' : text)
            .replace(/\r\n?/g, '\n')
            .split('\n')
            .map(l => l.trim())
            .filter(Boolean)
            .map(texWithMath)
            .join(' \\newline ');
    }

    function clean(text, deps) {
        const raw = String(text == null ? '' : text);
        const c = (deps && typeof deps.cleanText === 'function') ? deps.cleanText(raw, true) : raw;
        return stripEmoji(c).trim();
    }

    function formatDate(iso) {
        const p = String(iso || '').split('-');
        return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : String(iso || '');
    }

    function arabicDayName(iso) {
        const d = new Date(String(iso) + 'T00:00:00');
        if (isNaN(d.getTime())) return '';
        return ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getDay()];
    }

    function hoursLabel(h) {
        const n = Math.round(Number(h) * 10) / 10;
        if (!Number.isFinite(n) || n <= 0) return '';
        if (n === 1) return 'ساعة';
        if (n === 2) return 'ساعتان';
        if (n > 2 && n <= 10 && Number.isInteger(n)) return `${n} ساعات`;
        return `${n} س`;
    }

    function sessionTypeLabel(log, deps) {
        const st = log.sessionType || 'cours';
        const types = deps.sessionTypes || {};
        const t = types[st];
        const label = t ? (t.short || t.label || '') : '';
        return stripEmoji(String(label).replace(/\([^)]*\)/g, '')).trim();
    }

    function paragraphTypeLabel(type, deps) {
        const types = deps.paragraphTypes || {};
        const t = types[type];
        return t ? stripEmoji(t.badge || '').trim() : '';
    }

    /** خانة المحتوى: المحاور والفقرات بأرقامها، أو ملخص الحصة */
    function buildContentCell(log, logInfo, deps) {
        const parts = [];
        const title = clean(log.title, deps);
        const axes = Array.isArray(log.axes) ? log.axes : [];
        const structured = axes.some(a => a && typeof a === 'object');

        if (structured) {
            axes.forEach((ax, aIdx) => {
                if (!ax) return;
                const axObj = typeof ax === 'object' ? ax : { title: String(ax) };
                const num = logInfo?.axesInfo?.[aIdx]?.globalAxisNum || axObj.parentAxisNum || (aIdx + 1);
                const axTitle = clean(axObj.title, deps);
                parts.push(`\\textbf{المحور ${num}${axTitle ? ': ' + texWithMath(axTitle) : ''}}`);
                (Array.isArray(axObj.paragraphs) ? axObj.paragraphs : []).forEach((p, pIdx) => {
                    if (!p) return;
                    const pTitle = clean(p.title, deps);
                    const badge = paragraphTypeLabel(p.type, deps);
                    let line = `\\textfrench{${num}.${pIdx + 1}}- ${texWithMath(pTitle)}`;
                    if (badge && !pTitle.includes(badge)) line += ` \\Badge{${escapeTexText(badge)}}`;
                    parts.push(line);
                    const pContent = clean(p.content, deps);
                    if (pContent) parts.push(`{\\small ${texMultiline(pContent)}}`);
                });
            });
        } else if (axes.length) {
            axes.forEach((ax, aIdx) => {
                const t = clean(typeof ax === 'string' ? ax : (ax && ax.title), deps);
                if (t) parts.push(`\\textbf{المحور ${aIdx + 1}:} ${texWithMath(t)}`);
            });
        }

        if (!parts.length) {
            if (title) parts.push(`\\textbf{${texWithMath(title)}}`);
            const summary = clean(log.summary, deps);
            if (summary) parts.push(texMultiline(summary));
        } else if (title && !axes.some(a => clean(typeof a === 'object' ? a && a.title : a, deps) === title)) {
            parts.unshift(`\\textbf{${texWithMath(title)}}`);
        }
        const classEx = clean(log.classExercises, deps);
        if (classEx) parts.push(`{\\small\\textbf{تمارين منجزة في القسم:} ${texMultiline(classEx)}}`);
        const notes = clean(log.notes, deps);
        if (notes) parts.push(`{\\small\\textit{ملاحظة:} ${texMultiline(notes)}}`);
        return parts.join(' \\newline ') || '\\dots';
    }

    function buildHomeworkCell(log, deps) {
        const hw = clean(log.homework, deps);
        if (!hw) return '';
        let s = texMultiline(hw);
        if (log.homeworkDueDate) s += ` \\newline {\\small (لـ ${escapeTexText(formatDate(log.homeworkDueDate))})}`;
        return s;
    }

    function lessonKey(log, deps) {
        const t = clean(log.number || log.title || 'درس', deps);
        return typeof deps.normalizeLessonTitle === 'function' ? deps.normalizeLessonTitle(log.number || log.title || 'درس') : t;
    }

    function preamble(landscape) {
        return [
            '% دفتر النصوص — ملف مولَّد من منظومة التدبير التربوي',
            '% الترجمة: XeLaTeX (مرتين لحساب عدد الصفحات)',
            `\\documentclass[11pt,a4paper${landscape ? ',landscape' : ''}]{article}`,
            `\\usepackage[${landscape ? 'landscape,' : ''}left=1.2cm,right=1.2cm,top=1.6cm,bottom=1.6cm,headheight=14pt]{geometry}`,
            '\\usepackage{amsmath,amssymb}',
            '\\usepackage{fontspec}',
            '\\usepackage[table]{xcolor}',
            '\\usepackage{array,longtable,xltabular,booktabs,multirow}',
            '\\usepackage{fancyhdr,lastpage}',
            '\\usepackage{polyglossia}',
            '% توافق bidi مع إصدارات array الحديثة (TeX Live 2025 فما فوق)',
            '\\makeatletter\\providecommand\\UseMathForPositioningText{}\\providecommand\\@kernel@tabular@init{}\\makeatother',
            '\\setmainlanguage[numerals=maghrib]{arabic}',
            '\\setotherlanguage{french}',
            '\\IfFontExistsTF{Amiri-Regular.ttf}{%',
            '  \\newfontfamily\\arabicfont[Script=Arabic,Scale=1.05,Extension=.ttf,UprightFont=*-Regular,BoldFont=*-Bold,ItalicFont=*-Italic,BoldItalicFont=*-BoldItalic]{Amiri}%',
            '}{\\IfFontExistsTF{Traditional Arabic}{%',
            '  \\newfontfamily\\arabicfont[Script=Arabic,Scale=1.1]{Traditional Arabic}%',
            '}{\\newfontfamily\\arabicfont[Script=Arabic]{Arial}}}',
            '\\definecolor{navy}{HTML}{1E3A8A}',
            '\\definecolor{rowgray}{HTML}{F1F5F9}',
            '\\newcommand{\\Badge}[1]{{\\footnotesize\\color{navy}[#1]}}',
            '\\renewcommand{\\arraystretch}{1.25}',
            '\\setlength{\\parindent}{0pt}',
            '\\pagestyle{fancy}',
            '\\fancyhf{}',
            '\\renewcommand{\\headrulewidth}{0.4pt}',
            ''
        ].join('\n');
    }

    function headerBlock(meta) {
        return [
            '\\begin{center}',
            `{\\bfseries المملكة المغربية}\\\\`,
            `{\\bfseries\\color{navy} ${escapeTexText(MINISTRY)}}\\\\`,
            `الأكاديمية الجهوية للتربية والتكوين: ${meta.academy ? escapeTexBidi(meta.academy) : DOTS}\\\\`,
            `المديرية الإقليمية: ${meta.directorate ? escapeTexBidi(meta.directorate) : DOTS}`,
            '\\end{center}',
            '\\vspace{-2mm}',
            '\\begin{center}\\begin{tabular}{|l|l|l|}\\hline',
            `المؤسسة: ${meta.school ? escapeTexBidi(meta.school) : DOTS} & الأستاذ(ة): ${escapeTexBidi(meta.teacher)} & الموسم الدراسي: ${escapeTexBidi(meta.year)}\\\\ \\hline`,
            `القسم: \\textbf{${escapeTexBidi(meta.className)}} & المادة: ${escapeTexBidi(meta.subject)} & السلك: الثانوي التأهيلي\\\\ \\hline`,
            '\\end{tabular}\\end{center}',
            ''
        ].join('\n');
    }

    function coverBlock(meta, stats, isDossier) {
        return [
            '\\begin{titlepage}',
            '\\centering',
            `{\\large\\bfseries المملكة المغربية}\\\\[2mm]`,
            `{\\large\\bfseries\\color{navy} ${escapeTexText(MINISTRY)}}\\\\[2mm]`,
            `الأكاديمية الجهوية للتربية والتكوين: ${meta.academy ? escapeTexBidi(meta.academy) : DOTS}\\\\`,
            `المديرية الإقليمية: ${meta.directorate ? escapeTexBidi(meta.directorate) : DOTS}\\\\`,
            `المؤسسة: ${meta.school ? escapeTexBidi(meta.school) : DOTS}`,
            '\\vfill',
            `{\\fontsize{30}{40}\\selectfont\\bfseries\\color{navy} ${isDossier ? 'ملف التفتيش التربوي ودفتر النصوص' : 'دفتر النصوص'}}\\\\[6mm]`,
            `{\\LARGE مادة ${escapeTexBidi(meta.subject)}}\\\\[4mm]`,
            `{\\Large القسم: \\textbf{${escapeTexBidi(meta.className)}}}\\\\[4mm]`,
            `{\\Large الموسم الدراسي: ${escapeTexBidi(meta.year)}}`,
            '\\vfill',
            '\\begin{tabular}{|l|l|}\\hline',
            `الأستاذ(ة) & ${escapeTexBidi(meta.teacher)}\\\\ \\hline`,
            `عدد الحصص المدونة & ${stats.count}\\\\ \\hline`,
            `الغلاف الزمني المنجز & ${escapeTexText(hoursLabel(stats.hours) || '0')}\\\\ \\hline`,
            `الفترة & ${stats.count ? `${escapeTexText(formatDate(stats.first))} — ${escapeTexText(formatDate(stats.last))}` : '—'}\\\\ \\hline`,
            '\\end{tabular}',
            '\\vfill',
            '\\end{titlepage}',
            ''
        ].join('\n');
    }

    function lessonsSummaryBlock(logs, deps, className) {
        const groups = [];
        const byKey = {};
        logs.forEach(log => {
            const key = lessonKey(log, deps);
            if (!byKey[key]) {
                byKey[key] = { title: clean(log.number || log.title || 'درس', deps), count: 0, hours: 0, first: log.date, last: log.date };
                groups.push(byKey[key]);
            }
            const g = byKey[key];
            g.count++;
            g.hours += deps.durationHours(log, className);
            if (log.date && (!g.first || log.date < g.first)) g.first = log.date;
            if (log.date && (!g.last || log.date > g.last)) g.last = log.date;
        });
        if (!groups.length) return '';
        const rows = groups.map((g, i) =>
            `${i + 1} & ${texWithMath(g.title)} & ${g.count} & ${escapeTexText(hoursLabel(g.hours))} & ${escapeTexText(formatDate(g.first))} & ${escapeTexText(formatDate(g.last))}\\\\ \\hline`);
        return [
            '\\subsection*{حصيلة الدروس المنجزة والغلاف الزمني}',
            '\\begin{xltabular}{\\linewidth}{|c|X|c|c|c|c|}\\hline',
            '\\rowcolor{rowgray}\\textbf{ر.ت} & \\textbf{الدرس} & \\textbf{الحصص} & \\textbf{الغلاف الزمني} & \\textbf{من} & \\textbf{إلى}\\\\ \\hline',
            '\\endhead',
            ...rows,
            '\\end{xltabular}',
            ''
        ].join('\n');
    }

    function visasBlock(recordedVisas, deps) {
        const visaRoleNames = { inspector: 'السيد المفتش التربوي', director: 'السيد مدير المؤسسة', censor: 'السيد الناظر / الحارس العام' };
        const out = [];
        if (Array.isArray(recordedVisas) && recordedVisas.length > 0) {
            out.push(
                '\\subsection*{سجل التأشيرات والملاحظات التربوية المسجلة}',
                '\\begin{xltabular}{\\linewidth}{|l|l|c|X|}\\hline',
                '\\rowcolor{rowgray}\\textbf{الصفة} & \\textbf{الاسم} & \\textbf{التاريخ} & \\textbf{الملاحظات والتوجيهات}\\\\ \\hline',
                '\\endhead'
            );
            recordedVisas.forEach(v => {
                if (!v) return;
                const roleLabel = visaRoleNames[v.role] || visaRoleNames.inspector;
                const officer = clean(v.officerName || '-', deps) || '-';
                const vDate = v.date ? formatDate(v.date) : '';
                const vNotes = clean(v.notes || '', deps);
                out.push(`${escapeTexText(roleLabel)} & ${escapeTexBidi(officer)} & ${escapeTexText(vDate)} & ${vNotes ? texMultiline(vNotes) : '\\dots'}\\\\ \\hline`);
            });
            out.push('\\end{xltabular}', '');
        }
        const box = (title) => `\\textbf{${title}}\\newline التاريخ: \\dotfill\\newline الملاحظات: \\dotfill\\newline \\dotfill\\newline التوقيع:\\vspace{18mm}`;
        out.push(
            '\\vspace{6mm}',
            '\\noindent\\begin{tabular}{|p{0.44\\linewidth}|p{0.44\\linewidth}|}\\hline',
            `${box('تأشيرة السيد(ة) المفتش(ة) التربوي(ة)')} & ${box('تأشيرة السيد(ة) مدير(ة) المؤسسة')}\\\\ \\hline`,
            '\\end{tabular}',
            ''
        );
        return out.join('\n');
    }

    function sessionsTable(logs, opts, deps, className) {
        const landscape = opts.landscape;
        const withHw = opts.optHomework !== false;
        const grouped = opts.format === 'grouped_lessons';
        const seq = opts.seqInfo || { byLogId: {} };

        const cols = landscape
            ? (withHw ? '|c|p{2.3cm}|p{2.2cm}|p{3.6cm}|X|p{4.2cm}|' : '|c|p{2.3cm}|p{2.2cm}|p{3.8cm}|X|')
            : (withHw ? '|c|p{2.2cm}|p{2.8cm}|X|p{3.2cm}|' : '|c|p{2.2cm}|p{3cm}|X|');
        const head = landscape
            ? ['ر.ت', 'التاريخ واليوم', 'التوقيت والمدة', 'الدرس ونوع الحصة', 'المحتوى (المحاور والفقرات)'].concat(withHw ? ['التمارين والواجب المنزلي'] : [])
            : ['ر.ت', 'التاريخ والتوقيت', 'الدرس ونوع الحصة', 'المحتوى (المحاور والفقرات)'].concat(withHw ? ['الواجب المنزلي'] : []);
        const nCols = head.length;
        const headRow = `\\rowcolor{rowgray}${head.map(h => `\\textbf{${h}}`).join(' & ')}\\\\ \\hline`;

        const lines = [
            `\\begin{xltabular}{\\linewidth}{${cols}}\\hline`,
            headRow,
            '\\endfirsthead',
            '\\hline',
            headRow,
            '\\endhead',
            '\\hline',
            '\\endfoot'
        ];

        let lastLesson = null;
        logs.forEach((log, i) => {
            const lesson = clean(log.number || log.title || '', deps);
            if (grouped) {
                const key = lessonKey(log, deps);
                if (key !== lastLesson) {
                    lastLesson = key;
                    lines.push(`\\multicolumn{${nCols}}{|l|}{\\cellcolor{navy!8}\\textbf{${texWithMath(lesson || 'درس')}}}\\\\ \\hline`);
                }
            }
            const logInfo = (log.id && seq.byLogId) ? seq.byLogId[log.id] : null;
            const dateCell = `${escapeTexText(formatDate(log.date))}\\newline ${escapeTexText(arabicDayName(log.date))}`;
            const time = log.timeSlot ? `\\mbox{\\textfrench{${escapeTexText(stripEmoji(log.timeSlot).trim())}}}` : 'توقيت غير محدد';
            const dur = escapeTexText(hoursLabel(deps.durationHours(log, className)));
            const typeLabel = sessionTypeLabel(log, deps);
            const lessonCell = `${texWithMath(lesson)}${typeLabel ? ` \\newline \\Badge{${escapeTexText(typeLabel)}}` : ''}`;
            const content = buildContentCell(log, logInfo, deps);
            const num = escapeTexText(log.sessionNum || String(i + 1));
            const row = landscape
                ? [num, dateCell, `${time}\\newline ${dur}`, lessonCell, content]
                : [num, `${dateCell}\\newline ${time} (${dur})`, lessonCell, content];
            if (withHw) row.push(buildHomeworkCell(log, deps));
            lines.push(`${row.join(' & ')}\\\\ \\hline`);
        });
        if (!logs.length) lines.push(`\\multicolumn{${nCols}}{|c|}{لا توجد حصص مدونة في الفترة المختارة}\\\\ \\hline`);
        lines.push('\\end{xltabular}', '');
        return lines.join('\n');
    }

    /**
     * يبني وثيقة LaTeX كاملة لقسم أو أكثر.
     * @param {Array<{className:string, logs:Array, seqInfo?:object}>} classes
     * @param {object} opts  اختيارات نافذة الطباعة
     * @param {object} deps  teacher, durationHours(log, cls), cleanText, normalizeLessonTitle, sessionTypes, paragraphTypes
     */
    function buildCahierLatexDocument(classes, opts = {}, deps = {}) {
        const format = opts.format || 'landscape';
        const isDossier = format === 'inspection_dossier';
        const landscape = format === 'landscape' || format === 'grouped_lessons';
        const d = Object.assign({ durationHours: (log) => Number(log.duration) || 0 }, deps);
        const teacher = d.teacher || {};
        const now = opts.now ? new Date(opts.now) : new Date();
        const defaultYear = now.getMonth() >= 8 ? `${now.getFullYear()}/${now.getFullYear() + 1}` : `${now.getFullYear() - 1}/${now.getFullYear()}`;

        const out = [preamble(landscape), '\\begin{document}', ''];
        classes.forEach((entry, idx) => {
            const className = entry.className;
            const logs = entry.logs || [];
            const meta = {
                academy: teacher.academy || '',
                directorate: teacher.directorate || '',
                school: teacher.school || '',
                teacher: teacher.name || 'الأستاذ(ة)',
                subject: teacher.subject || 'الرياضيات',
                year: teacher.academicYear || defaultYear,
                className
            };
            const hours = logs.reduce((acc, l) => acc + d.durationHours(l, className), 0);
            const dates = logs.map(l => l.date).filter(Boolean).sort();
            const stats = { count: logs.length, hours, first: dates[0], last: dates[dates.length - 1] };

            if (idx > 0) out.push('\\clearpage');
            out.push(`\\fancyhead[R]{\\small دفتر النصوص — ${escapeTexBidi(className)}}`);
            out.push(`\\fancyhead[L]{\\small ${escapeTexBidi(meta.year)}}`);
            out.push('\\fancyfoot[C]{\\small الصفحة \\thepage{} من \\pageref{LastPage}}');
            if (opts.optCover || isDossier) out.push(coverBlock(meta, stats, isDossier));
            if (opts.optHeader !== false) out.push(headerBlock(meta));
            if (opts.optLessonsSummary !== false || isDossier) out.push(lessonsSummaryBlock(logs, d, className));
            out.push('\\subsection*{سجل الحصص}');
            out.push(sessionsTable(logs, Object.assign({}, opts, { landscape, seqInfo: entry.seqInfo }), d, className));
            const classVisas = Array.isArray(entry.visas) ? entry.visas : (d.visasByClass && Array.isArray(d.visasByClass[className]) ? d.visasByClass[className] : []);
            if (opts.optVisas !== false) out.push(visasBlock(classVisas, d));
        });
        out.push('\\end{document}', '');
        return out.join('\n');
    }

    function readModalOptions() {
        const val = (id, def) => document.getElementById(id)?.value || def;
        const on = (id, def) => { const el = document.getElementById(id); return el ? el.checked : def; };
        return {
            className: val('cahierPdfClassSelect', '') || document.getElementById('lessonLogClassSelect')?.value || '',
            scope: val('cahierPdfScope', 'all'),
            lessonFilter: val('cahierPdfLessonFilter', 'all'),
            typeFilter: val('cahierPdfTypeFilter', 'all'),
            format: val('cahierPdfFormat', 'landscape'),
            sortOrder: val('cahierPdfSortOrder', 'asc'),
            dateFrom: val('cahierPdfDateFrom', ''),
            dateTo: val('cahierPdfDateTo', ''),
            optHeader: on('cahierPdfOptHeader', true),
            optCover: on('cahierPdfOptCover', false),
            optVisas: on('cahierPdfOptVisas', true),
            optHomework: on('cahierPdfOptHomework', true),
            optLessonsSummary: on('cahierPdfOptLessonsSummary', true)
        };
    }

    function notify(msg, type) {
        if (typeof window.showToast === 'function') window.showToast(msg, type || 'success');
    }

    /** زر «تصدير LaTeX» في نافذة طبع دفتر النصوص */
    function exportCahierDeTextesLatex() {
        const opts = readModalOptions();
        const db = window.db || {};
        if (!opts.className) { notify('يرجى اختيار القسم أولا', 'warning'); return null; }
        if (typeof window.getCahierPdfFilteredLogs !== 'function') { notify('تعذر قراءة حصص الدفتر', 'error'); return null; }

        const all = opts.className === 'all_classes' || opts.className === 'all';
        const classNames = all
            ? (typeof window.getSortedClasses === 'function' ? window.getSortedClasses() : Object.keys(db.classes || {}))
            : [opts.className];
        const classes = classNames.map(cls => ({
            className: cls,
            logs: window.getCahierPdfFilteredLogs(cls, Object.assign({}, opts, { lessonFilter: all ? 'all' : opts.lessonFilter })),
            seqInfo: typeof window.getLessonAxesSequenceInfo === 'function' ? window.getLessonAxesSequenceInfo(cls) : null
        }));

        const tex = buildCahierLatexDocument(classes, opts, {
            teacher: db.teacherProfile || {},
            durationHours: (log, cls) => (typeof window.parseLessonLogDurationHours === 'function' ? window.parseLessonLogDurationHours(log, cls) : (Number(log.duration) || 0)),
            cleanText: window.cleanPedagogicalLogText,
            normalizeLessonTitle: window.normalizeLessonTitle,
            sessionTypes: window.LESSON_LOG_TYPES,
            paragraphTypes: window.LESSON_PARAGRAPH_TYPES,
            visasByClass: db.cahierVisas || {}
        });

        const year = String((db.teacherProfile && db.teacherProfile.academicYear) || '').replace(/[\/\\]/g, '-');
        const label = all ? 'جميع_الأقسام' : opts.className;
        const fileName = `دفتر_النصوص_${label}${year ? '_' + year : ''}.tex`.replace(/[\s:*?"<>|]+/g, '_');
        const blob = new Blob([tex], { type: 'application/x-tex;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        const count = classes.reduce((n, c) => n + c.logs.length, 0);
        notify(`✓ تم تصدير ${window.arCount ? window.arCount(count, 'session') : count + ' حصة'} بصيغة LaTeX. افتح الملف في TeXstudio وترجمه بـ XeLaTeX (مرتين).`);
        return { fileName, tex };
    }

    /**
     * توليد ملف XeLaTeX مستقل لحصة منفردة (مستوحى من sessionLatex.ts)
     * دون المساس بصيغة المستند الموحد buildCahierLatexDocument.
     */
    function buildSingleSessionLatex(session, options) {
        const s = session || {};
        const opts = options || {};
        const isBiof = opts.lang === 'biof' || opts.lang === 'fr';
        const title = escapeTexText(s.title || s.number || (isBiof ? 'Séance' : 'حصة'));
        const dateStr = escapeTexText(s.date || '');
        const className = escapeTexText(opts.className || s.className || '');
        const items = Array.isArray(s.items) ? s.items : [];
        const lines = isBiof
            ? [
                '\\documentclass[12pt,a4paper]{article}',
                '\\usepackage{amsmath,amssymb}',
                '\\usepackage{fontspec}',
                '\\begin{document}',
                `% وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل`,
                `\\section*{${title}${className ? ' — ' + className : ''}}`,
                dateStr ? `\\textbf{Date :} ${dateStr} \\\\` : ''
            ]
            : [
                '\\documentclass[12pt,a4paper]{article}',
                '\\usepackage{amsmath,amssymb}',
                '\\usepackage{fontspec}',
                '\\usepackage{polyglossia}',
                '\\setmainlanguage[numerals=maghrib]{arabic}',
                '\\setotherlanguage{french}',
                '\\IfFontExistsTF{Amiri}{\\newfontfamily\\arabicfont[Script=Arabic,Scale=1.05]{Amiri}}{%',
                '  \\IfFontExistsTF{Traditional Arabic}{\\newfontfamily\\arabicfont[Script=Arabic,Scale=1.1]{Traditional Arabic}}{%',
                '    \\newfontfamily\\arabicfont[Script=Arabic]{Arial}}}',
                '\\begin{document}',
                `% وزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل`,
                `\\section*{${title}${className ? ' — ' + className : ''}}`,
                dateStr ? `\\textbf{التاريخ :} ${dateStr} \\\\` : ''
            ];
        const filteredLines = lines.filter(Boolean);
        items.forEach((it) => {
            const label = escapeTexText(it.badge || it.type || (isBiof ? 'Cours' : 'فقرة'));
            const body = texWithMath(it.text || it.title || '');
            filteredLines.push(`\\paragraph{${label}} ${body}`);
        });
        if (s.content) {
            filteredLines.push('\\medskip');
            filteredLines.push(texWithMath(String(s.content)));
        }
        if (s.homework) {
            filteredLines.push(`\\medskip\\textbf{${isBiof ? 'Devoir' : 'الواجب المنزلي'} :} ${texWithMath(String(s.homework))}`);
        }
        filteredLines.push('\\end{document}');
        return filteredLines.join('\n') + '\n';
    }

    /**
     * بناء حزمة ZIP قابلة للرفع مباشرة إلى Overleaf (تجمع main.tex + README.txt + الجذاذة المرفقة إن وجدت).
     */
    function buildCahierLatexZipPackage(classes, options, helpers) {
        const zip = (typeof window !== 'undefined' && window.ZipBuilder) ? window.ZipBuilder : null;
        if (!zip || typeof zip.buildZipArchive !== 'function') {
            throw new Error('ZipBuilder غير محمّل بعد');
        }
        const opts = options || {};
        const mainTex = buildCahierLatexDocument(classes || [], opts, helpers || {});
        const entries = [
            { path: 'cahier_textes/main.tex', content: mainTex },
            {
                path: 'cahier_textes/README.txt',
                content: 'Compile main.tex twice with XeLaTeX (Overleaf or TeX Live 2026).\nوزارة التربية الوطنية والتعليم الأولي والتكوين المهني والتأهيل\n'
            }
        ];
        if (opts.lessonPrepTex) {
            entries.push({ path: 'cahier_textes/annexes/fiche_pedagogique.tex', content: String(opts.lessonPrepTex) });
        }
        if (Array.isArray(opts.extraFiles)) {
            opts.extraFiles.forEach((ef) => {
                if (ef && ef.path && ef.content !== undefined) entries.push(ef);
            });
        }
        const bytes = zip.buildZipArchive(entries);
        return { bytes, fileCount: entries.length, paths: entries.map((e) => e.path) };
    }

    window.CahierLatexExport = {
        buildCahierLatexDocument,
        buildSingleSessionLatex,
        buildCahierLatexZipPackage,
        texWithMath,
        escapeTexText,
        escapeTexBidi,
        stripEmoji,
        readModalOptions
    };
    window.exportCahierDeTextesLatex = exportCahierDeTextesLatex;
})();
