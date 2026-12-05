/**
 * ============================================================================
 * وحدة مسح وتفريغ الملاحظات والجذاذات التربوية المكتوبة بخط اليد عبر الكاميرا و Gemini AI
 * Camera & Handwritten Pedagogical Notes / Lesson Plans Scanner (Gemini Vision AI)
 * ============================================================================
 */
(function () {
    'use strict';

    var _cameraStream = null;
    var _cameraFacingMode = 'environment';
    var _capturedImageBase64 = '';
    var _capturedMimeType = 'image/jpeg';
    var _lastTranscriptionResult = null;
    var _activeScannerTargetMode = 'auto';

    function getNormalizedClassNamesList() {
        var rawClasses = (window.db && window.db.classes && typeof window.db.classes === 'object') ? window.db.classes : {};
        if (Array.isArray(rawClasses)) {
            return rawClasses
                .map(function (c) { return typeof c === 'string' ? c.trim() : ((c && (c.name || c.id)) ? String(c.name || c.id).trim() : ''); })
                .filter(Boolean);
        }
        return Object.keys(rawClasses);
    }

    function getActiveClassNameForScanner() {
        var lessonLogView = document.getElementById('lessonLogView');
        var notesView = document.getElementById('notesView');
        if (lessonLogView && lessonLogView.style.display !== 'none') {
            var llSel = document.getElementById('lessonLogClassSelect');
            if (llSel && llSel.value) return llSel.value;
        }
        if (notesView && notesView.style.display !== 'none') {
            var nSel = document.getElementById('notesClassSelect');
            if (nSel && nSel.value) return nSel.value;
        }
        var nSelFallback = document.getElementById('notesClassSelect') || document.getElementById('lessonLogClassSelect') || document.getElementById('classSelect');
        if (nSelFallback && nSelFallback.value) return nSelFallback.value;
        var keys = getNormalizedClassNamesList();
        if (keys.length > 0) return keys[0];
        return '';
    }

    function extractStudentsArrayFromClass(rawClass) {
        if (!rawClass) return [];
        if (Array.isArray(rawClass)) return rawClass;
        if (Array.isArray(rawClass.students)) return rawClass.students;
        return [];
    }

    function getStudentsForClass(className) {
        if (!className || !window.db) return [];
        var rawClasses = window.db.classes;
        if (Array.isArray(rawClasses)) {
            var foundCls = rawClasses.find(function (c) {
                return c && typeof c === 'object' && (c.name === className || c.id === className);
            });
            if (foundCls && Array.isArray(foundCls.students)) return foundCls.students;
        } else if (rawClasses && typeof rawClasses === 'object' && rawClasses[className]) {
            var arr = extractStudentsArrayFromClass(rawClasses[className]);
            if (arr.length > 0) return arr;
        }
        if (window.db.students && Array.isArray(window.db.students[className])) {
            return window.db.students[className];
        }
        return [];
    }

    function getClassStudentsNamesList(className) {
        if (!className || !window.db) {
            return [];
        }
        var students = getStudentsForClass(className);
        return students
            .map(function (s) { return s && s.name ? String(s.name).trim() : ''; })
            .filter(Boolean);
    }

    var _previewViewMode = 'tree'; // 'tree' | 'card'
    var _previewExpandAllItems = true;
    var _previewSelectedCoords = new Set(); // 'aIdx:pIdx:iIdx'
    var _liveExtractDebounceTimer = null;
    var _loadedOfficialLessonId = '';

    function escapeHtmlSafe(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function detectDidacticItemBadge(itemText, isFr) {
        var t = String(itemText || '').trim();
        if (/^(نشاط|استكشاف|تمهيد|Activité|Exploration)/i.test(t)) {
            return { label: isFr ? 'Activité' : 'نشاط بنائي', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' };
        }
        if (/^(تعريف|ترميز|مفهوم|Définition|Notation)/i.test(t)) {
            return { label: isFr ? 'Définition' : 'تعريف وترميز', bg: '#f0fdf4', color: '#15803d', border: '#bbf7d0' };
        }
        if (/^(خاصية|خاصيات|مبرهنة|نتيجة|قاعدة|برهان|Propriété|Théorème|Corollaire|Démonstration)/i.test(t)) {
            return { label: isFr ? 'Propriété / Th.' : 'خاصية / مبرهنة', bg: '#faf5ff', color: '#6d28d9', border: '#e9d5ff' };
        }
        if (/^(مثال|تطبيق|تطبيق مباشر|Exemple|Application|\(م1\)|\(N1\))/i.test(t) || /\(م1\)|\(N1\)/i.test(t)) {
            return { label: isFr ? 'Application N1' : 'تطبيق (م1)', bg: '#ecfeff', color: '#0f766e', border: '#99f6e4' };
        }
        if (/^(مسألة|توليف|أولمبياد|Problème|Synthèse|\(م3\)|\(N3\))/i.test(t) || /\(م3\)|\(N3\)/i.test(t)) {
            return { label: isFr ? 'Synthèse N3' : 'توليف (م3)', bg: '#fff1f2', color: '#be123c', border: '#fecdd3' };
        }
        if (/^(تمرين|تمارين|سلسلة|Exercice|\(م2\)|\(N2\))/i.test(t) || /\(م2\)|\(N2\)/i.test(t)) {
            return { label: isFr ? 'Exercice N2' : 'تمرين (م2)', bg: '#fffbeb', color: '#b45309', border: '#fde68a' };
        }
        return { label: isFr ? 'Élément' : 'عنصر ديداكتيكي', bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' };
    }

    function ensureCameraScannerModalExists() {
        var existing = document.getElementById('handwrittenCameraScannerModal');
        if (existing) return existing;

        var modal = document.createElement('div');
        modal.id = 'handwrittenCameraScannerModal';
        modal.style.cssText = 'display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.78); z-index: 100050; backdrop-filter: blur(5px); align-items: center; justify-content: center; padding: 14px; direction: rtl; font-family: "Cairo", sans-serif;';

        modal.innerHTML = [
            '<div class="cms-modal-shell" style="background: #ffffff; width: 100%; max-width: 1160px; max-height: 94vh; border-radius: 18px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35); display: flex; flex-direction: column; overflow: hidden; border: 1.5px solid #cbd5e1;">',
            '  <!-- Header -->',
            '  <div class="cms-header-bar" style="padding: 14px 20px; background: linear-gradient(135deg, #0f172a 0%, #0f766e 52%, #1e3a8a 100%); color: #ffffff; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">',
            '    <div style="display: flex; align-items: center; gap: 10px;">',
            '      <span style="display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; background: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.28); font-size: 1.2rem;">📥</span>',
            '      <div>',
            '        <h3 style="margin: 0; font-size: 1.05rem; font-weight: 900; color: #ffffff; display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">',
            '          <span>استوديو استيراد الدرس ومعاينة المحاور والفقرات والعناصر آلياً</span>',
            '          <span style="background: rgba(16, 185, 129, 0.25); color: #a7f3d0; border: 1px solid rgba(167, 243, 208, 0.4); font-size: 0.7rem; padding: 2px 8px; border-radius: 999px; font-weight: 800;">معاينة شجرية تفاعلية + Gemini Vision AI</span>',
            '        </h3>',
            '        <p style="margin: 2px 0 0 0; font-size: 0.76rem; color: #cbd5e1;">استورد ملف درس (TXT / LaTeX / Markdown / JSON) أو اختر درساً رسمياً أو التقط صورة جذاذة بالكاميرا مع معاينة فورية وتحكم كامل بالمحاور والفقرات والعناصر</p>',
            '      </div>',
            '    </div>',
            '    <button type="button" onclick="window.closeHandwrittenCameraScannerModal()" style="background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.22); color: #ffffff; width: 34px; height: 34px; border-radius: 9px; cursor: pointer; font-weight: 900; font-size: 1rem; display: flex; align-items: center; justify-content: center;" title="إغلاق">✕</button>',
            '  </div>',
            '',
            '  <!-- Top Config Strip -->',
            '  <div class="cms-top-strip" style="padding: 9px 20px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between;">',
            '    <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">',
            '      <label style="font-size: 0.77rem; font-weight: 800; color: #334155;">القسم المستهدف:</label>',
            '      <select id="cameraScannerClassSelect" onchange="window.onScannerClassOrSemesterChanged()" style="padding: 5px 10px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-weight: 800; font-size: 0.81rem; color: #0f172a; background: #ffffff; font-family: inherit;"></select>',
            '      <label style="font-size: 0.77rem; font-weight: 800; color: #334155; margin-right: 4px;">الأسدس:</label>',
            '      <select id="cameraScannerSemesterSelect" onchange="window.onScannerClassOrSemesterChanged()" style="padding: 5px 9px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-weight: 800; font-size: 0.79rem; color: #0f172a; background: #ffffff; font-family: inherit;">',
            '        <option value="s1">الأسدس الأول (S1)</option>',
            '        <option value="s2">الأسدس الثاني (S2)</option>',
            '      </select>',
            '      <label style="font-size: 0.77rem; font-weight: 800; color: #334155; margin-right: 4px;">نوع الاستيراد:</label>',
            '      <select id="cameraScannerTargetModeSelect" style="padding: 5px 10px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-weight: 800; font-size: 0.8rem; color: #1e3a8a; background: #eff6ff; font-family: inherit;">',
            '        <option value="lesson_plan">📘 درس كامل / جذاذة تخطيط لدفتر النصوص (محاور وفقرات)</option>',
            '        <option value="auto">✨ تلقائي شامل (درس + ملاحظات + واجبات)</option>',
            '        <option value="notes">📝 ملاحظات تربوية وتوجيهات للتلاميذ أو القسم</option>',
            '        <option value="homework">📚 واجب منزلي / سلسلة تمارين رياضية</option>',
            '      </select>',
            '    </div>',
            '    <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">',
            '      <input type="file" id="cameraScannerDocFileInput" accept=".txt,.md,.tex,.json,.csv" style="display: none;" onchange="window.handleLessonDocFileUpload(event)">',
            '      <button type="button" id="btnImportLessonTextFile" onclick="document.getElementById(\'cameraScannerDocFileInput\').click()" style="background: #ecfdf5; color: #047857; border: 1.5px solid #6ee7b7; padding: 6px 12px; border-radius: 8px; font-size: 0.77rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">',
            '        <span>📄 استيراد ملف درس (TXT / LaTeX / MD / JSON)</span>',
            '      </button>',
            '      <input type="file" id="cameraScannerFileInput" accept="image/*" capture="environment" style="display: none;" onchange="window.handleCameraScannerFileUpload(event)">',
            '      <button type="button" onclick="document.getElementById(\'cameraScannerFileInput\').click()" style="background: #ffffff; color: #1e40af; border: 1.5px solid #93c5fd; padding: 6px 12px; border-radius: 8px; font-size: 0.77rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px;">',
            '        <span>🖼️ رفع صورة جذاذة</span>',
            '      </button>',
            '      <button type="button" id="btnToggleLiveCameraStream" onclick="window.startHandwrittenCameraStream()" style="background: linear-gradient(135deg, #2563eb, #1d4ed8); color: #ffffff; border: none; padding: 6px 12px; border-radius: 8px; font-size: 0.77rem; font-weight: 800; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; box-shadow: 0 2px 6px rgba(37,99,235,0.25);">',
            '        <span>📷 الكاميرا المباشرة</span>',
            '      </button>',
            '    </div>',
            '  </div>',
            '',
            '  <!-- Body: 2 Columns on Desktop (Source Left + Rich Interactive Preview Right) -->',
            '  <div class="cms-body-grid" style="padding: 14px 20px; overflow-y: auto; flex: 1; display: grid; grid-template-columns: minmax(330px, 0.92fr) minmax(420px, 1.35fr); gap: 16px; align-items: start;">',
            '    <!-- Column 1: Lesson Text/File Importer, Official Preset Loader & Camera Viewport -->',
            '    <div class="cms-source-col" style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 14px; padding: 13px; display: flex; flex-direction: column; gap: 10px;">',
            '      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">',
            '        <span style="font-size: 0.83rem; font-weight: 900; color: #0f172a;">1️⃣ مصدر الدرس (نص مهيكل / مقرر رسمي / ملف / كاميرا)</span>',
            '        <span id="cameraScannerStatusBadge" style="font-size: 0.71rem; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: #e2e8f0; color: #475569;">جاهز للاستيراد</span>',
            '      </div>',
            '',
            '      <!-- Quick Official Curriculum Lesson Loader for Instant Preview & Customization -->',
            '      <div class="cms-official-box" style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 9px; padding: 8px 10px; display: flex; flex-direction: column; gap: 5px;">',
            '        <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap;">',
            '          <label for="cameraScannerOfficialLessonPresetSelect" style="font-size: 0.74rem; font-weight: 900; color: #1e3a8a;">📚 تحميل درس رسمي من المقرر لمعاينته أو تخصيصه:</label>',
            '          <span id="cameraScannerTrackBadge" style="font-size: 0.68rem; font-weight: 800; color: #1d4ed8; background: #dbeafe; padding: 1px 7px; border-radius: 99px;">التوجيهات التربوية 2007</span>',
            '        </div>',
            '        <select id="cameraScannerOfficialLessonPresetSelect" onchange="window.onScannerOfficialLessonPresetChange(this.value)" style="width: 100%; padding: 5px 8px; border-radius: 7px; border: 1px solid #93c5fd; font-size: 0.76rem; font-weight: 800; color: #0f172a; background: #ffffff; font-family: inherit;">',
            '          <option value="">-- اختر درساً من المقرر الرسمي لتحميل هيكله في المعاينة --</option>',
            '        </select>',
            '      </div>',
            '',
            '      <!-- Direct Text / Syllabus Paste & File Import Area -->',
            '      <div class="cms-paste-box" style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 10px;">',
            '        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 6px;">',
            '          <label for="cameraScannerCustomHintInput" style="font-size: 0.77rem; font-weight: 900; color: #0f766e;">📥 الصق نص الدرس أو محاوره وفقراته (معاينة فورية أثناء الكتابة):</label>',
            '          <div style="display: inline-flex; gap: 5px; flex-wrap: wrap;">',
            '            <button type="button" onclick="window.loadSampleImportedLessonTemplate(\'ar\')" style="background: #f0fdf4; color: #047857; border: 1px solid #86efac; padding: 2px 8px; border-radius: 6px; font-size: 0.69rem; font-weight: 800; cursor: pointer;" title="تحميل نموذج درس مهيكل بالعربية للمعاينة الفورية">نموذج عربي</button>',
            '            <button type="button" onclick="window.loadSampleImportedLessonTemplate(\'fr\')" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #93c5fd; padding: 2px 8px; border-radius: 6px; font-size: 0.69rem; font-weight: 800; cursor: pointer;" title="Charger un modèle de cours BIOF en français">Modèle BIOF (FR)</button>',
            '          </div>',
            '        </div>',
            '        <textarea id="cameraScannerCustomHintInput" rows="6" oninput="window.onScannerLiveTextInput()" placeholder="مثال:\nعنوان الدرس: الاتصال والنهايات\nالمحور 1: الاتصال في نقطة وعلى مجال\n1) تعريف الاتصال في نقطة\n- نشاط بنائي: استكشاف الاتصال مبيانياً\n- تعريف وترميز: lim_{x->x_0} f(x) = f(x_0)\n2) الاتصال على اليمين وعلى اليسار\nالمحور 2: صورة مجال ومبرهنة القيم الوسيطية\n1) صورة قطعة ومجال بدالة متصلة\n2) مبرهنة القيم الوسيطية والتفرع الثنائي" style="width: 100%; padding: 8px 10px; border-radius: 8px; border: 1.5px solid #cbd5e1; font-size: 0.78rem; font-family: inherit; line-height: 1.5; resize: vertical; background: #f8fafc;"></textarea>',
            '        <div style="display: flex; gap: 6px; margin-top: 8px; flex-wrap: wrap;">',
            '          <button type="button" id="btnAutoExtractLessonFromText" onclick="window.extractLessonStructureAutomaticallyFromInput()" style="flex: 1; background: linear-gradient(135deg, #0d9488 0%, #0f766e 100%); color: #ffffff; border: none; padding: 8px 12px; border-radius: 8px; font-size: 0.8rem; font-weight: 900; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; box-shadow: 0 3px 10px rgba(13, 148, 136, 0.28);">',
            '            <span>⚡ استخراج ومعاينة المحاور والفقرات والعناصر آلياً</span>',
            '          </button>',
            '        </div>',
            '      </div>',
            '',
            '      <!-- Live Video Container -->',
            '      <div id="cameraLiveVideoWrapper" style="display: none; position: relative; background: #0f172a; border-radius: 12px; overflow: hidden; min-height: 190px; border: 2px solid #3b82f6;">',
            '        <video id="cameraScannerVideoEl" autoplay playsinline muted style="width: 100%; max-height: 240px; object-fit: cover; display: block;"></video>',
            '        <div style="position: absolute; bottom: 10px; left: 0; right: 0; display: flex; justify-content: center; gap: 8px; padding: 0 10px;">',
            '          <button type="button" onclick="window.captureSnapshotFromCameraVideo()" style="background: linear-gradient(135deg, #10b981, #059669); color: #ffffff; border: 2px solid #ffffff; padding: 7px 18px; border-radius: 999px; font-weight: 900; font-size: 0.81rem; cursor: pointer; box-shadow: 0 4px 12px rgba(0,0,0,0.35);">📸 التقاط الصورة الآن</button>',
            '          <button type="button" onclick="window.switchHandwrittenCameraFacingMode()" style="background: rgba(15, 23, 42, 0.75); color: #ffffff; border: 1px solid rgba(255,255,255,0.4); padding: 7px 12px; border-radius: 999px; font-weight: 800; font-size: 0.75rem; cursor: pointer;" title="تبديل الكاميرا الأمامية/الخلفية">🔄 تبديل العدسة</button>',
            '          <button type="button" onclick="window.stopHandwrittenCameraStream()" style="background: rgba(239, 68, 68, 0.85); color: #ffffff; border: none; padding: 7px 12px; border-radius: 999px; font-weight: 800; font-size: 0.75rem; cursor: pointer;">إيقاف</button>',
            '        </div>',
            '      </div>',
            '',
            '      <!-- Captured Image Preview Container -->',
            '      <div id="cameraCapturedPreviewWrapper" style="background: #ffffff; border: 2px dashed #cbd5e1; border-radius: 12px; min-height: 125px; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 10px; position: relative; text-align: center;">',
            '        <img id="cameraCapturedImageEl" alt="معاينة الوثيقة الممسوحة" style="display: none; max-width: 100%; max-height: 200px; border-radius: 8px; object-fit: contain; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">',
            '        <div id="cameraEmptyPlaceholderBox" style="padding: 6px;">',
            '          <div style="font-size: 1.4rem; margin-bottom: 3px;">📸📄</div>',
            '          <div style="font-size: 0.78rem; font-weight: 800; color: #334155; margin-bottom: 2px;">أو التقط / ارفع صورة جذاذة الدرس المكتوبة بخط اليد أو المطبوعة</div>',
            '          <div style="font-size: 0.71rem; color: #64748b; margin-bottom: 7px;">يدعم قراءة الخط اليدوي بالعربية والفرنسية والرموز الرياضية ($f(x)$, $\\int$, $\\lim$)</div>',
            '          <div style="display: flex; gap: 6px; justify-content: center; flex-wrap: wrap;">',
            '            <button type="button" onclick="window.startHandwrittenCameraStream()" style="background: #2563eb; color: #ffffff; border: none; padding: 5px 11px; border-radius: 7px; font-size: 0.74rem; font-weight: 800; cursor: pointer;">📷 فتح الكاميرا</button>',
            '            <button type="button" onclick="document.getElementById(\'cameraScannerFileInput\').click()" style="background: #f1f5f9; color: #0f172a; border: 1px solid #cbd5e1; padding: 5px 11px; border-radius: 7px; font-size: 0.74rem; font-weight: 800; cursor: pointer;">🖼️ اختيار صورة</button>',
            '          </div>',
            '        </div>',
            '        <button type="button" id="btnClearCapturedPhoto" onclick="window.clearHandwrittenCapturedPhoto()" style="display: none; position: absolute; top: 8px; left: 8px; background: rgba(239, 68, 68, 0.9); color: #fff; border: none; padding: 4px 10px; border-radius: 6px; font-size: 0.71rem; font-weight: 800; cursor: pointer;">🗑️ مسح الصورة</button>',
            '      </div>',
            '',
            '      <!-- Hidden Canvas for Snapshot Compression -->',
            '      <canvas id="cameraScannerSnapshotCanvas" style="display: none;"></canvas>',
            '',
            '      <!-- Analyze with Gemini Button -->',
            '      <button type="button" id="btnAnalyzeHandwrittenWithGemini" onclick="window.analyzeHandwrittenImageWithGemini()" style="width: 100%; background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff; border: none; padding: 9px 14px; border-radius: 10px; font-size: 0.83rem; font-weight: 900; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 14px rgba(79, 70, 229, 0.32);">',
            '        <span>✨ تحليل الصورة أو النص وتفريغ الهيكل عبر Gemini AI</span>',
            '      </button>',
            '    </div>',
            '',
            '    <!-- Column 2: Upgraded Interactive Import Preview Studio (Tree View + Official Cahier Card Preview) -->',
            '    <div class="cms-preview-col" style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 14px; padding: 14px; display: flex; flex-direction: column; gap: 10px; min-height: 430px; box-shadow: 0 4px 14px rgba(15,23,42,0.03);">',
            '      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">',
            '        <div style="display: flex; align-items: center; gap: 7px; flex-wrap: wrap;">',
            '          <span style="font-size: 0.85rem; font-weight: 900; color: #0f172a;">2️⃣ معاينة الاستيراد التفاعلية وهيكلة الدرس (قبل الاعتماد)</span>',
            '          <span id="cameraScannerAiSourceBadge" style="display: none; font-size: 0.69rem; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: #ede9fe; color: #6d28d9; border: 1px solid #ddd6fe;">استخراج آلي ذكي</span>',
            '        </div>',
            '        <!-- Preview View Switcher: Interactive Tree vs Official Cahier Card -->',
            '        <div class="cms-preview-switcher" style="display: inline-flex; background: #f1f5f9; padding: 3px; border-radius: 8px; gap: 3px; border: 1px solid #cbd5e1;">',
            '          <button type="button" id="btnScannerPreviewModeTree" onclick="window.setScannerImportPreviewViewMode(\'tree\')" style="padding: 4px 10px; border-radius: 6px; border: none; font-family: inherit; font-size: 0.72rem; font-weight: 800; cursor: pointer; background: #0f766e; color: #ffffff;">🌳 الشجرة التفاعلية (محاور/فقرات/عناصر)</button>',
            '          <button type="button" id="btnScannerPreviewModeCard" onclick="window.setScannerImportPreviewViewMode(\'card\')" style="padding: 4px 10px; border-radius: 6px; border: none; font-family: inherit; font-size: 0.72rem; font-weight: 800; cursor: pointer; background: transparent; color: #334155;">📘 معاينة بطاقة الدفتر الرسمية</button>',
            '        </div>',
            '      </div>',
            '',
            '      <!-- Empty Waiting State (With Quick Starters) -->',
            '      <div id="cameraScannerResultsEmptyState" class="cms-preview-empty" style="flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 26px 14px; color: #64748b; background: #f8fafc; border: 1.5px dashed #cbd5e1; border-radius: 12px;">',
            '        <div style="font-size: 2.1rem; margin-bottom: 6px;">🧩📘</div>',
            '        <div style="font-size: 0.86rem; font-weight: 900; color: #0f172a; margin-bottom: 4px;">معاينة الاستيراد التفاعلية جاهزة</div>',
            '        <div style="font-size: 0.76rem; color: #475569; max-width: 410px; line-height: 1.55; margin-bottom: 12px;">الصق نص الدرس أو اختر درساً من المقرر الرسمي أو ارفع ملفاً لتظهر لك <strong>المعاينة الشجرية التفاعلية</strong> لكافة المحاور والفقرات والعناصر الديداكتيكية مع إمكانية تحديد العناصر وتعديلها وترتيبها ومعاينة بطاقة دفتر النصوص قبل الاعتماد.</div>',
            '        <div style="display: flex; gap: 7px; flex-wrap: wrap; justify-content: center;">',
            '          <button type="button" onclick="window.loadActiveStructuredCahierLessonIntoPreview()" style="background: #0f766e; color: #ffffff; border: none; padding: 6px 12px; border-radius: 7px; font-size: 0.75rem; font-weight: 800; cursor: pointer;">👁️ معاينة الدرس الحالي في دفتر النصوص</button>',
            '          <button type="button" onclick="window.loadSampleImportedLessonTemplate(\'ar\')" style="background: #ffffff; color: #047857; border: 1px solid #6ee7b7; padding: 6px 12px; border-radius: 7px; font-size: 0.75rem; font-weight: 800; cursor: pointer;">⚡ تجربة معاينة نموذج عربي</button>',
            '          <button type="button" onclick="window.loadSampleImportedLessonTemplate(\'fr\')" style="background: #ffffff; color: #1d4ed8; border: 1px solid #93c5fd; padding: 6px 12px; border-radius: 7px; font-size: 0.75rem; font-weight: 800; cursor: pointer;">⚡ Modèle BIOF (FR)</button>',
            '        </div>',
            '      </div>',
            '',
            '      <!-- Active Results Container -->',
            '      <div id="cameraScannerResultsContainer" style="display: none; flex-direction: column; gap: 10px;">',
            '        <!-- Live KPI Summary & Curriculum Match Strip -->',
            '        <div id="cameraScannerPreviewKpiStrip" style="background: linear-gradient(135deg, #f0fdfa 0%, #eff6ff 100%); border: 1px solid #99f6e4; border-radius: 10px; padding: 8px 11px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;"></div>',
            '',
            '        <!-- Structured Lesson Plan / Cahier de Textes Adoption Card (Primary) -->',
            '        <div class="cms-adoption-card" style="background: #f0fdf4; border: 1.5px solid #6ee7b7; border-radius: 10px; padding: 11px;">',
            '          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; flex-wrap: wrap; gap: 6px;">',
            '            <span style="font-size: 0.81rem; font-weight: 900; color: #065f46;">📘 إعدادات الدرس المستخرج واعتماده في الدفتر:</span>',
            '            <div style="display: flex; gap: 5px; flex-wrap: wrap;">',
            '              <button type="button" id="btnAdoptExtractedLessonToCahier" onclick="window.adoptExtractedLessonIntoStructuredCahier(false)" style="background: linear-gradient(135deg, #059669, #047857); color: #ffffff; border: none; padding: 6px 12px; border-radius: 7px; font-size: 0.75rem; font-weight: 900; cursor: pointer; box-shadow: 0 2px 6px rgba(5,150,105,0.28);" title="اعتماد الدرس بمحاوره وفقراته والعناصر المحددة في القائمة الهيكلية لدفتر النصوص">✅ اعتماد الدرس في هيكل دفتر النصوص</button>',
            '              <button type="button" id="btnAdoptAndSaveExtractedLesson" onclick="window.adoptExtractedLessonIntoStructuredCahier(true)" style="background: linear-gradient(135deg, #1e3a8a, #1d4ed8); color: #ffffff; border: none; padding: 6px 12px; border-radius: 7px; font-size: 0.75rem; font-weight: 900; cursor: pointer; box-shadow: 0 2px 6px rgba(30,58,138,0.25);" title="اعتماد الدرس في هيكل دفتر النصوص وحفظ الحصة بالعناصر المحددة فوراً في سجل القسم">⚡ اعتماد الدرس وحفظ الحصة فوراً</button>',
            '            </div>',
            '          </div>',
            '',
            '          <!-- Title, Session Type, Hours & Adoption Mode Row -->',
            '          <div class="cms-meta-grid" style="display: grid; grid-template-columns: 2fr 1.1fr 0.7fr 1.2fr; gap: 6px; margin-bottom: 8px; align-items: center;">',
            '            <input type="text" id="cameraScannerLessonTitleInput" oninput="window.onScannerPreviewMetaEdited()" placeholder="عنوان الدرس المستخرج..." style="padding: 6px 9px; border-radius: 6px; border: 1.5px solid #6ee7b7; font-size: 0.81rem; font-weight: 900; color: #0f172a; background: #ffffff;">',
            '            <select id="cameraScannerSessionTypeSelect" onchange="window.onScannerPreviewMetaEdited()" style="padding: 6px 7px; border-radius: 6px; border: 1px solid #6ee7b7; font-size: 0.76rem; font-weight: 800; background: #ffffff;">',
            '              <option value="cours">📐 درس وبناء مفاهيم</option>',
            '              <option value="exercices">✏️ تمارين تطبيقية</option>',
            '              <option value="problemes">🎯 مسائل توليفية</option>',
            '              <option value="soutien">💡 دعم واستدراك</option>',
            '              <option value="homework">📝 تصحيح واجب</option>',
            '              <option value="controle">🚨 فرض محروس</option>',
            '              <option value="correction">✅ تصحيح فرض</option>',
            '            </select>',
            '            <div class="cms-hours-wrap" style="display: flex; align-items: center; background: #ffffff; border: 1px solid #6ee7b7; border-radius: 6px; padding: 0 6px;" title="الغلاف الزمني التقديري للدرس بالساعات وفق التوجيهات التربوية">',
            '              <input type="number" id="cameraScannerLessonHoursInput" min="1" max="30" value="8" onchange="window.onScannerPreviewMetaEdited()" style="width: 100%; border: none; outline: none; padding: 5px 2px; font-size: 0.77rem; font-weight: 900; color: #0f766e; text-align: center; background: transparent;">',
            '              <span style="font-size: 0.69rem; font-weight: 800; color: #64748b;">س</span>',
            '            </div>',
            '            <select id="cameraScannerAdoptionModeSelect" onchange="window.onScannerPreviewMetaEdited()" style="padding: 6px 7px; border-radius: 6px; border: 1px solid #6ee7b7; font-size: 0.74rem; font-weight: 800; color: #065f46; background: #ffffff;" title="كيفية إدراج الدرس المستورد في هيكل دفتر النصوص">',
            '              <option value="auto">🔄 تلقائي (تحديث مطابق أو جديد)</option>',
            '              <option value="new">➕ إضافة كدرس جديد مستقل</option>',
            '              <option value="override">📌 دمج في الدرس المقرر الحالي</option>',
            '            </select>',
            '          </div>',
            '',
            '          <!-- Bulk Selection & Tree Controls Toolbar -->',
            '          <div id="cameraScannerTreeToolbar" class="cms-tree-toolbar" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 7px; padding: 5px 8px; margin-bottom: 8px;">',
            '            <div style="display: flex; align-items: center; gap: 5px; flex-wrap: wrap;">',
            '              <span style="font-size: 0.72rem; font-weight: 900; color: #065f46;">تحديد عناصر الحصة:</span>',
            '              <button type="button" onclick="window.toggleScannerPreviewAllItems(\'all\')" style="background: #ffffff; color: #047857; border: 1px solid #6ee7b7; padding: 2px 8px; border-radius: 5px; font-size: 0.69rem; font-weight: 800; cursor: pointer;">☑ تحديد كل العناصر</button>',
            '              <button type="button" onclick="window.toggleScannerPreviewAllItems(\'first_para\')" style="background: #ffffff; color: #0f766e; border: 1px solid #99f6e4; padding: 2px 8px; border-radius: 5px; font-size: 0.69rem; font-weight: 800; cursor: pointer;">🎯 تحديد الفقرة الأولى</button>',
            '              <button type="button" onclick="window.toggleScannerPreviewAllItems(\'none\')" style="background: #ffffff; color: #64748b; border: 1px solid #cbd5e1; padding: 2px 7px; border-radius: 5px; font-size: 0.69rem; font-weight: 800; cursor: pointer;">☐ إلغاء التحديد</button>',
            '            </div>',
            '            <div style="display: flex; align-items: center; gap: 5px;">',
            '              <button type="button" id="btnTogglePreviewExpandItems" onclick="window.toggleScannerPreviewItemsExpand()" style="background: #ffffff; color: #1e3a8a; border: 1px solid #bfdbfe; padding: 2px 8px; border-radius: 5px; font-size: 0.69rem; font-weight: 800; cursor: pointer;">↕ طي/فتح العناصر الديداكتيكية</button>',
            '              <button type="button" onclick="window.addCustomAxisToExtractedPreview()" style="background: #059669; color: #ffffff; border: none; padding: 2px 8px; border-radius: 5px; font-size: 0.69rem; font-weight: 800; cursor: pointer;">+ محور جديد</button>',
            '            </div>',
            '          </div>',
            '',
            '          <!-- View 1: Interactive 3-Level Axes -> Paragraphs -> Items Tree Preview -->',
            '          <div id="cameraScannerAxesPreviewBox" style="font-size: 0.76rem; color: #1e40af; margin-bottom: 8px; display: flex; flex-direction: column; gap: 7px; max-height: 290px; overflow-y: auto; padding-left: 3px;"></div>',
            '',
            '          <!-- View 2: Official Moroccan Cahier de Textes Live Card Preview -->',
            '          <div id="cameraScannerCahierCardPreviewBox" style="display: none; margin-bottom: 8px; max-height: 290px; overflow-y: auto;"></div>',
            '',
            '          <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 6px;">',
            '            <span style="font-size: 0.71rem; font-weight: 800; color: #047857;">📝 ملخص الحصة المتولد آلياً من المحاور والعناصر المحددة:</span>',
            '            <div style="display: flex; gap: 5px; flex-wrap: wrap;">',
            '              <button type="button" onclick="window.fillLessonLogFormFromScanner()" style="background: #ffffff; color: #1d4ed8; border: 1px solid #60a5fa; padding: 3px 9px; border-radius: 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer;">✍️ نقل للمحرر اليدوي و LaTeX</button>',
            '              <button type="button" onclick="window.saveExtractedLessonPlanDirectly()" style="background: #eff6ff; color: #1e3a8a; border: 1px solid #93c5fd; padding: 3px 9px; border-radius: 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer;">💾 حفظ كحصة منفردة</button>',
            '            </div>',
            '          </div>',
            '          <textarea id="cameraScannerLessonSummaryInput" rows="2" placeholder="ملخص أنشطة ومحتوى الحصة..." style="width: 100%; padding: 6px 9px; border-radius: 6px; border: 1px solid #93c5fd; font-size: 0.77rem; font-family: inherit; background: #ffffff; resize: vertical; margin-bottom: 6px;"></textarea>',
            '          <div style="display: flex; gap: 6px; align-items: center; flex-wrap: wrap;">',
            '            <input type="text" id="cameraScannerHomeworkInput" oninput="window.onScannerPreviewMetaEdited()" placeholder="الواجب المنزلي / التمارين المطلوبة..." style="flex: 1; min-width: 180px; padding: 5px 9px; border-radius: 6px; border: 1px solid #fde68a; background: #fffbeb; font-size: 0.76rem;">',
            '            <button type="button" onclick="window.saveExtractedHomeworkToAgenda()" style="background: #d97706; color: #ffffff; border: none; padding: 5px 10px; border-radius: 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer;">📌 إضافة لأجندة الواجبات</button>',
            '          </div>',
            '        </div>',
            '',
            '        <!-- Raw & Cleaned Transcription (Collapsible / Compact) -->',
            '        <div class="cms-raw-card" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 9px 10px;">',
            '          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; flex-wrap: wrap; gap: 6px;">',
            '            <label style="font-size: 0.75rem; font-weight: 900; color: #0f172a;">📄 النص المصدري المفرغ / المستورد (قابل للتعديل وإعادة الاستخراج):</label>',
            '            <div style="display: flex; gap: 5px; flex-wrap: wrap;">',
            '              <button type="button" onclick="window.reExtractStructureFromRawText()" style="background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 800; cursor: pointer;">🔄 إعادة استخراج الهيكل</button>',
            '              <button type="button" onclick="window.insertTranscribedTextIntoActiveNoteEditor()" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #93c5fd; padding: 2px 8px; border-radius: 6px; font-size: 0.7rem; font-weight: 800; cursor: pointer;">↗ إدراج كملاحظة</button>',
            '            </div>',
            '          </div>',
            '          <textarea id="cameraScannerRawTranscriptionText" rows="2" style="width: 100%; padding: 5px 8px; border-radius: 7px; border: 1px solid #cbd5e1; font-size: 0.76rem; font-family: inherit; line-height: 1.45; background: #ffffff; resize: vertical;"></textarea>',
            '        </div>',
            '',
            '        <!-- Structured Pedagogical Notes Card -->',
            '        <div class="cms-notes-card" style="background: #f8fafc; border: 1px solid #bbf7d0; border-radius: 10px; padding: 8px 10px;">',
            '          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; flex-wrap: wrap; gap: 6px;">',
            '            <span style="font-size: 0.75rem; font-weight: 900; color: #166534;">📝 الملاحظات التربوية المستخرجة:</span>',
            '            <button type="button" id="btnSaveExtractedNotesBatch" onclick="window.saveAllExtractedNotesFromScanner()" style="background: #16a34a; color: #ffffff; border: none; padding: 3px 10px; border-radius: 6px; font-size: 0.71rem; font-weight: 800; cursor: pointer;">💾 حفظ الملاحظات في سجل القسم</button>',
            '          </div>',
            '          <div id="cameraScannerExtractedNotesList" style="display: flex; flex-direction: column; gap: 5px; max-height: 100px; overflow-y: auto;"></div>',
            '        </div>',
            '      </div>',
            '    </div>',
            '  </div>',
            '',
            '  <!-- Footer -->',
            '  <div class="cms-footer-bar" style="padding: 9px 20px; background: #f8fafc; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 0.75rem; color: #64748b;">',
            '    <span>💡 تحكم في تحديد/تعديل كل محور وفقرة وعنصر ديداكتيكي أو عاين بطاقة دفتر النصوص الرسمية قبل الاعتماد.</span>',
            '    <button type="button" onclick="window.closeHandwrittenCameraScannerModal()" style="padding: 6px 18px; background: #e2e8f0; border: none; border-radius: 7px; color: #1e293b; font-weight: 800; cursor: pointer;">إغلاق النافذة</button>',
            '  </div>',
            '</div>'
        ].join('\n');

        document.body.appendChild(modal);
        return modal;
    }

    function populateScannerOfficialLessonsSelect(className, semKey) {
        var presetSelect = document.getElementById('cameraScannerOfficialLessonPresetSelect');
        var trackBadge = document.getElementById('cameraScannerTrackBadge');
        if (!presetSelect) return;

        var lvl = (className && typeof window.getCurriculumLevelForClass === 'function')
            ? window.getCurriculumLevelForClass(className)
            : '2BAC_EXP';
        var cur = window.MOROCCAN_SECONDARY_MATH_CURRICULUM || {};
        var trackObj = cur[lvl] || cur['2BAC_EXP'] || {};
        if (trackBadge) {
            trackBadge.textContent = (trackObj.shortName || trackObj.name || lvl) + ' · ' + (semKey === 's2' ? 'الأسدس 2' : 'الأسدس 1');
        }

        presetSelect.innerHTML = '<option value="">-- اختر درساً من المقرر الرسمي لتحميل هيكله في المعاينة --</option>';
        if (!window.StructuredCahier || typeof window.StructuredCahier.getStructuredLessonsForTrack !== 'function') return;

        var arLessons = window.StructuredCahier.getStructuredLessonsForTrack(lvl, 'ar', 'lessons')
            .filter(function (l) { return !semKey || l.semester === semKey; });
        var frLessons = window.StructuredCahier.getStructuredLessonsForTrack(lvl, 'fr', 'lessons')
            .filter(function (l) { return !semKey || l.semester === semKey; });

        if (arLessons.length > 0) {
            var grpAr = document.createElement('optgroup');
            grpAr.label = '🇲🇦 المقرر الرسمي (مسلك عام - العربية)';
            arLessons.forEach(function (ls, idx) {
                var opt = document.createElement('option');
                opt.value = 'ar::' + ls.id;
                opt.textContent = (idx + 1) + '. ' + ls.title + ' (' + (ls.hours || 8) + 'س · ' + ((ls.axes && ls.axes.length) || 0) + ' محاور)';
                grpAr.appendChild(opt);
            });
            presetSelect.appendChild(grpAr);
        }

        if (frLessons.length > 0) {
            var grpFr = document.createElement('optgroup');
            grpFr.label = '🇫🇷 المسلك الدولي BIOF (Français)';
            frLessons.forEach(function (ls, idx) {
                var opt = document.createElement('option');
                opt.value = 'fr::' + ls.id;
                opt.textContent = (idx + 1) + '. ' + ls.title + ' (' + (ls.hours || 8) + 'h · ' + ((ls.axes && ls.axes.length) || 0) + ' axes)';
                grpFr.appendChild(opt);
            });
            presetSelect.appendChild(grpFr);
        }
    }

    function formatStructuredLessonToEditableText(lesson, lang) {
        if (!lesson) return '';
        var isFr = lang === 'fr';
        var lines = [];
        lines.push((isFr ? 'Chapitre : ' : 'عنوان الدرس: ') + (lesson.title || ''));
        (lesson.axes || []).forEach(function (ax, aIdx) {
            var cleanAx = String(ax.title || '').replace(/^(?:المحور\s+[^:]+:|Axe\s+\d+\s*:)\s*/i, '').trim() || ax.title;
            lines.push((isFr ? ('Axe ' + (aIdx + 1) + ' : ') : ('المحور ' + (aIdx + 1) + ': ')) + cleanAx);
            (ax.paragraphs || []).forEach(function (p, pIdx) {
                var cleanP = String(p.title || '').replace(/^\d+[\)\-\.]\s*/, '').trim();
                lines.push((pIdx + 1) + ') ' + cleanP);
                (p.items || []).forEach(function (it) {
                    lines.push('- ' + it);
                });
            });
        });
        return lines.join('\n');
    }

    window.onScannerClassOrSemesterChanged = function () {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var semSel = document.getElementById('cameraScannerSemesterSelect');
        var cls = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var sem = (semSel && semSel.value) ? semSel.value : 's1';
        populateScannerOfficialLessonsSelect(cls, sem);
        if (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan) {
            renderPreviewKpiAndCahierCard();
        }
    };

    window.onScannerOfficialLessonPresetChange = function (val) {
        if (!val) return;
        var parts = String(val).split('::');
        var lang = parts[0] === 'fr' ? 'fr' : 'ar';
        var lessonId = parts.slice(1).join('::');
        var classSel = document.getElementById('cameraScannerClassSelect');
        var cls = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var lvl = (cls && typeof window.getCurriculumLevelForClass === 'function')
            ? window.getCurriculumLevelForClass(cls)
            : '2BAC_EXP';

        if (!window.StructuredCahier || typeof window.StructuredCahier.getStructuredLessonsForTrack !== 'function') return;
        var lessons = window.StructuredCahier.getStructuredLessonsForTrack(lvl, lang, 'lessons');
        var found = lessons.find(function (l) { return l.id === lessonId; });
        if (!found) return;
        _loadedOfficialLessonId = found.id || '';

        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        if (hintEl) {
            hintEl.value = formatStructuredLessonToEditableText(found, lang);
        }
        var hoursInput = document.getElementById('cameraScannerLessonHoursInput');
        if (hoursInput && found.hours) {
            hoursInput.value = String(found.hours);
        }
        window.extractLessonStructureAutomaticallyFromInput(found.title);
    };

    window.loadActiveStructuredCahierLessonIntoPreview = function () {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var cls = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var semSel = document.getElementById('cameraScannerSemesterSelect');
        var sem = (semSel && semSel.value) ? semSel.value : 's1';
        var lvl = (cls && typeof window.getCurriculumLevelForClass === 'function')
            ? window.getCurriculumLevelForClass(cls)
            : '2BAC_EXP';
        if (!window.StructuredCahier || typeof window.StructuredCahier.getStructuredLessonsForTrack !== 'function') return;
        var activeLang = (window.StructuredCahier.getState && window.StructuredCahier.getState().lang === 'fr') ? 'fr' : 'ar';
        var lessons = window.StructuredCahier.getStructuredLessonsForTrack(lvl, activeLang, 'lessons');
        var activeId = (window.StructuredCahier.getState && window.StructuredCahier.getState().selectedLessonId) || '';
        var target = (activeId && lessons.find(function (l) { return l.id === activeId; })) ||
            lessons.find(function (l) { return l.semester === sem; }) ||
            lessons[0];
        if (!target) return;
        _loadedOfficialLessonId = target.id || '';
        var presetSelect = document.getElementById('cameraScannerOfficialLessonPresetSelect');
        if (presetSelect) {
            presetSelect.value = activeLang + '::' + target.id;
        }

        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        if (hintEl) {
            hintEl.value = formatStructuredLessonToEditableText(target, activeLang);
        }
        var hoursInput = document.getElementById('cameraScannerLessonHoursInput');
        if (hoursInput && target.hours) {
            hoursInput.value = String(target.hours);
        }
        window.extractLessonStructureAutomaticallyFromInput(target.title);
    };

    window.onScannerLiveTextInput = function () {
        if (_liveExtractDebounceTimer) clearTimeout(_liveExtractDebounceTimer);
        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        var rawText = hintEl ? String(hintEl.value || '').trim() : '';
        if (!rawText || rawText.length < 6) return;
        _liveExtractDebounceTimer = setTimeout(function () {
            window.extractLessonStructureAutomaticallyFromInput();
        }, 220);
    };

    function populateScannerClassSelect(preferredClass) {
        var select = document.getElementById('cameraScannerClassSelect');
        if (!select) return;
        var classNames = getNormalizedClassNamesList();
        select.innerHTML = '';
        if (classNames.length === 0) {
            var opt = document.createElement('option');
            opt.value = preferredClass || 'TCS-1';
            opt.textContent = preferredClass || 'TCS-1';
            select.appendChild(opt);
            return;
        }
        classNames.forEach(function (cls) {
            var opt = document.createElement('option');
            opt.value = cls;
            opt.textContent = cls;
            if (cls === preferredClass) opt.selected = true;
            select.appendChild(opt);
        });
    }

    function setScannerStatus(text, tone) {
        var badge = document.getElementById('cameraScannerStatusBadge');
        if (!badge) return;
        badge.textContent = text;
        if (tone === 'success') {
            badge.style.background = '#dcfce7';
            badge.style.color = '#166534';
        } else if (tone === 'loading') {
            badge.style.background = '#dbeafe';
            badge.style.color = '#1e40af';
        } else if (tone === 'warning') {
            badge.style.background = '#fef3c7';
            badge.style.color = '#92400e';
        } else {
            badge.style.background = '#e2e8f0';
            badge.style.color = '#475569';
        }
    }

    window.openHandwrittenCameraScannerModal = function (targetMode, preferredClass) {
        var modal = ensureCameraScannerModalExists();
        _activeScannerTargetMode = targetMode || 'auto';
        var activeClass = preferredClass || getActiveClassNameForScanner();
        populateScannerClassSelect(activeClass);

        var semSel = document.getElementById('cameraScannerSemesterSelect');
        var activeSem = (window.db && window.db.currentSemester === 's2') ? 's2' : 's1';
        if (semSel) semSel.value = activeSem;

        populateScannerOfficialLessonsSelect(activeClass, activeSem);

        var modeSelect = document.getElementById('cameraScannerTargetModeSelect');
        if (modeSelect) {
            modeSelect.value = ['auto', 'notes', 'lesson_plan', 'homework'].indexOf(_activeScannerTargetMode) !== -1
                ? _activeScannerTargetMode
                : 'auto';
        }

        modal.style.display = 'flex';
    };

    window.closeHandwrittenCameraScannerModal = function () {
        window.stopHandwrittenCameraStream();
        var modal = document.getElementById('handwrittenCameraScannerModal');
        if (modal) {
            modal.style.display = 'none';
        }
    };

    window.startHandwrittenCameraStream = async function () {
        var videoWrapper = document.getElementById('cameraLiveVideoWrapper');
        var videoEl = document.getElementById('cameraScannerVideoEl');
        if (!videoWrapper || !videoEl) return;

        window.stopHandwrittenCameraStream();

        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
            setScannerStatus('الكاميرا المباشرة غير مدعومة، استعمل زر رفع صورة', 'warning');
            if (window.notifySafeToast) {
                window.notifySafeToast('متصفحك لا يدعم البث المباشر للكاميرا هنا، يرجى الضغط على "رفع صورة أو التقاط من الهاتف".');
            }
            var fileInp = document.getElementById('cameraScannerFileInput');
            if (fileInp) fileInp.click();
            return;
        }

        try {
            setScannerStatus('جاري تشغيل الكاميرا...', 'loading');
            var stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: { ideal: _cameraFacingMode },
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            });
            _cameraStream = stream;
            videoEl.srcObject = stream;
            videoWrapper.style.display = 'block';
            setScannerStatus('الكاميرا المباشرة مفعلة', 'success');
        } catch (err) {
            setScannerStatus('تعذر فتح الكاميرا المباشرة — اختر صورة', 'warning');
            if (window.notifySafeToast) {
                window.notifySafeToast('تعذر الوصول للكاميرا المباشرة. يمكنك اختيار أو التقاط صورة عبر زر "رفع صورة أو التقاط من الهاتف".');
            }
        }
    };

    window.stopHandwrittenCameraStream = function () {
        if (_cameraStream) {
            try {
                _cameraStream.getTracks().forEach(function (t) { t.stop(); });
            } catch (_e) {}
            _cameraStream = null;
        }
        var videoEl = document.getElementById('cameraScannerVideoEl');
        if (videoEl) {
            videoEl.srcObject = null;
        }
        var videoWrapper = document.getElementById('cameraLiveVideoWrapper');
        if (videoWrapper) {
            videoWrapper.style.display = 'none';
        }
    };

    window.switchHandwrittenCameraFacingMode = function () {
        _cameraFacingMode = _cameraFacingMode === 'environment' ? 'user' : 'environment';
        window.startHandwrittenCameraStream();
    };

    function displayCapturedImageDataUrl(dataUrl, mimeType) {
        _capturedImageBase64 = dataUrl || '';
        _capturedMimeType = mimeType || 'image/jpeg';

        var imgEl = document.getElementById('cameraCapturedImageEl');
        var placeholderEl = document.getElementById('cameraEmptyPlaceholderBox');
        var clearBtn = document.getElementById('btnClearCapturedPhoto');

        if (imgEl && _capturedImageBase64) {
            imgEl.src = _capturedImageBase64;
            imgEl.style.display = 'block';
        }
        if (placeholderEl) {
            placeholderEl.style.display = _capturedImageBase64 ? 'none' : 'block';
        }
        if (clearBtn) {
            clearBtn.style.display = _capturedImageBase64 ? 'inline-block' : 'none';
        }
        if (_capturedImageBase64) {
            setScannerStatus('تم التقاط الصورة وجاهزة للتفريغ الذكي', 'success');
        }
    }

    window.clearHandwrittenCapturedPhoto = function () {
        _capturedImageBase64 = '';
        var imgEl = document.getElementById('cameraCapturedImageEl');
        var placeholderEl = document.getElementById('cameraEmptyPlaceholderBox');
        var clearBtn = document.getElementById('btnClearCapturedPhoto');
        var fileInput = document.getElementById('cameraScannerFileInput');
        if (imgEl) {
            imgEl.src = '';
            imgEl.style.display = 'none';
        }
        if (placeholderEl) placeholderEl.style.display = 'block';
        if (clearBtn) clearBtn.style.display = 'none';
        if (fileInput) fileInput.value = '';
        setScannerStatus('جاهز للالتقاط', 'neutral');
    };

    window.captureSnapshotFromCameraVideo = function () {
        var videoEl = document.getElementById('cameraScannerVideoEl');
        var canvas = document.getElementById('cameraScannerSnapshotCanvas');
        if (!videoEl || !canvas) return;

        var vw = videoEl.videoWidth || 960;
        var vh = videoEl.videoHeight || 720;
        var maxDim = 1280;
        var scale = Math.min(1, maxDim / Math.max(vw, vh));
        canvas.width = Math.round(vw * scale);
        canvas.height = Math.round(vh * scale);

        var ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
            var dataUrl = canvas.toDataURL('image/jpeg', 0.84);
            displayCapturedImageDataUrl(dataUrl, 'image/jpeg');
            window.stopHandwrittenCameraStream();
        }
    };

    window.handleCameraScannerFileUpload = function (event) {
        var file = event && event.target && event.target.files ? event.target.files[0] : null;
        if (!file) return;

        var reader = new FileReader();
        reader.onload = function (e) {
            var rawDataUrl = e && e.target ? String(e.target.result || '') : '';
            if (!rawDataUrl) return;

            var img = new Image();
            img.onload = function () {
                var canvas = document.getElementById('cameraScannerSnapshotCanvas');
                if (!canvas) {
                    displayCapturedImageDataUrl(rawDataUrl, file.type || 'image/jpeg');
                    return;
                }
                var maxDim = 1350;
                var scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
                canvas.width = Math.max(1, Math.round(img.width * scale));
                canvas.height = Math.max(1, Math.round(img.height * scale));
                var ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    var compressedUrl = canvas.toDataURL('image/jpeg', 0.85);
                    displayCapturedImageDataUrl(compressedUrl, 'image/jpeg');
                } else {
                    displayCapturedImageDataUrl(rawDataUrl, file.type || 'image/jpeg');
                }
            };
            img.onerror = function () {
                displayCapturedImageDataUrl(rawDataUrl, file.type || 'image/jpeg');
            };
            img.src = rawDataUrl;
        };
        reader.readAsDataURL(file);
    };

    var _extractedLessonStructure = null;

    function normalizeAxesWithParagraphs(rawAxes, lessonTitle, className) {
        var lvl = (className && typeof window.getCurriculumLevelForClass === 'function')
            ? window.getCurriculumLevelForClass(className)
            : '2BAC_EXP';
        var isFr = !/[\u0600-\u06FF]/.test(String(lessonTitle || '')) && /[a-zA-Z]{3,}/.test(String(lessonTitle || ''));

        if (!Array.isArray(rawAxes) || rawAxes.length === 0) return [];

        return rawAxes.map(function (ax, aIdx) {
            var axTitle = String((ax && ax.title) || ('المحور ' + (aIdx + 1))).trim();
            var paras = [];
            if (ax && Array.isArray(ax.paragraphs) && ax.paragraphs.length > 0) {
                paras = ax.paragraphs.map(function (p, pIdx) {
                    var pTitle = String((p && (p.title || p.content)) || ('فقرة ' + (pIdx + 1))).replace(/^\d+[\)\-\.]\s*/, '').trim();
                    var items = (p && Array.isArray(p.items) && p.items.length > 0)
                        ? p.items.map(function (it) { return String(it || '').trim(); }).filter(Boolean)
                        : (isFr
                            ? ['Activité et construction', 'Définition et propriété', 'Exemple et application (N1)', 'Exercice de synthèse (N2)']
                            : ['نشاط بنائي واستكشاف', 'تعريف وخاصية أساسية', 'مثال وتطبيق مباشر (م1)', 'تمرين تطبيقي وتوليفي (م2)']);
                    return {
                        id: 'p_' + (pIdx + 1),
                        title: (pIdx + 1) + ') ' + pTitle,
                        items: items
                    };
                });
            } else {
                var rawContent = String((ax && (ax.content || ax.desc)) || '').trim();
                var parts = rawContent
                    .split(/[،,;؛\n]+/)
                    .map(function (s) { return s.replace(/^\d+[\)\-\.]\s*/, '').trim(); })
                    .filter(function (s) { return s.length >= 4; });

                if (parts.length < 2 && window.StructuredCahier && typeof window.StructuredCahier.autoExtractLessonStructureFromText === 'function') {
                    var auto = window.StructuredCahier.autoExtractLessonStructureFromText(
                        'عنوان الدرس: ' + (lessonTitle || axTitle) + '\nالمحور 1: ' + axTitle + (rawContent ? '\n' + rawContent : ''),
                        { levelKey: lvl, lang: isFr ? 'fr' : 'ar' }
                    );
                    if (auto && Array.isArray(auto.axes) && auto.axes[0] && Array.isArray(auto.axes[0].paragraphs)) {
                        paras = auto.axes[0].paragraphs;
                    }
                }

                if (paras.length === 0) {
                    if (parts.length >= 2) {
                        paras = parts.slice(0, 4).map(function (seg, pIdx) {
                            return {
                                id: 'p_' + (pIdx + 1),
                                title: (pIdx + 1) + ') ' + seg,
                                items: isFr
                                    ? ['Activité et définition', 'Propriété et exemple', 'Application directe (N1)', 'Exercice d\'application (N2)']
                                    : ['نشاط بنائي وتعريف', 'خاصية ومثال توضيحي', 'تطبيق مباشر (م1)', 'تمرين تطبيقي (م2)']
                            };
                        });
                    } else {
                        var baseConcept = rawContent || axTitle;
                        paras = [
                            {
                                id: 'p_1',
                                title: isFr ? ('1) Cadre théorique, définitions et propriétés : ' + baseConcept) : ('1) التأطير النظري، التعاريف والخاصيات: ' + baseConcept),
                                items: isFr
                                    ? ['Activité préparatoire', 'Définition et notations', 'Propriété fondamentale', 'Application directe (N1)']
                                    : ['نشاط بنائي واستكشاف', 'تعريف وترميز رياضي', 'خاصية أساسية / مبرهنة', 'تطبيق مباشر على السبورة (م1)']
                            },
                            {
                                id: 'p_2',
                                title: isFr ? ('2) Techniques de résolution et exercices : ' + axTitle) : ('2) تقنيات الحساب والتأويل وتمارين: ' + axTitle),
                                items: isFr
                                    ? ['Exemple commenté', 'Interprétation et méthode', 'Exercice d\'application (N2)', 'Problème de synthèse (N3)']
                                    : ['مثال توضيحي مشروح', 'تأويل ومنهجية الحل', 'تمرين تطبيقي داعم (م2)', 'مسألة توليفية (م3)']
                            }
                        ];
                    }
                }
            }
            return {
                id: 'ax_' + (aIdx + 1),
                title: axTitle,
                content: (ax && ax.content) || paras.map(function (p) { return p.title; }).join(' — '),
                paragraphs: paras
            };
        });
    }

    function initDefaultPreviewSelection(axesList, mode) {
        _previewSelectedCoords.clear();
        var list = Array.isArray(axesList) ? axesList : [];
        var selMode = mode || 'first_para';
        if (selMode === 'none') return;
        list.forEach(function (ax, aIdx) {
            (ax.paragraphs || []).forEach(function (p, pIdx) {
                (p.items || []).forEach(function (_, iIdx) {
                    if (selMode === 'all' || (aIdx === 0 && pIdx === 0)) {
                        _previewSelectedCoords.add(aIdx + ':' + pIdx + ':' + iIdx);
                    }
                });
            });
        });
    }

    function remapCoordsOnAxisSwap(idxA, idxB) {
        var next = new Set();
        _previewSelectedCoords.forEach(function (k) {
            var parts = String(k).split(':');
            var a = Number(parts[0]), p = parts[1], i = parts[2];
            if (a === idxA) next.add(idxB + ':' + p + ':' + i);
            else if (a === idxB) next.add(idxA + ':' + p + ':' + i);
            else next.add(k);
        });
        _previewSelectedCoords = next;
    }

    function remapCoordsOnAxisDelete(removedAIdx) {
        var next = new Set();
        _previewSelectedCoords.forEach(function (k) {
            var parts = String(k).split(':');
            var a = Number(parts[0]), p = parts[1], i = parts[2];
            if (a === removedAIdx) return;
            next.add((a > removedAIdx ? (a - 1) : a) + ':' + p + ':' + i);
        });
        _previewSelectedCoords = next;
    }

    function remapCoordsOnParaDelete(targetAIdx, removedPIdx) {
        var next = new Set();
        _previewSelectedCoords.forEach(function (k) {
            var parts = String(k).split(':');
            var a = Number(parts[0]), p = Number(parts[1]), i = parts[2];
            if (a !== targetAIdx) {
                next.add(k);
                return;
            }
            if (p === removedPIdx) return;
            next.add(a + ':' + (p > removedPIdx ? (p - 1) : p) + ':' + i);
        });
        _previewSelectedCoords = next;
    }

    function remapCoordsOnItemDelete(targetAIdx, targetPIdx, removedIIdx) {
        var next = new Set();
        _previewSelectedCoords.forEach(function (k) {
            var parts = String(k).split(':');
            var a = Number(parts[0]), p = Number(parts[1]), i = Number(parts[2]);
            if (a !== targetAIdx || p !== targetPIdx) {
                next.add(k);
                return;
            }
            if (i === removedIIdx) return;
            next.add(a + ':' + p + ':' + (i > removedIIdx ? (i - 1) : i));
        });
        _previewSelectedCoords = next;
    }

    function rebuildAutoSummaryFromPreviewSelection() {
        if (!_lastTranscriptionResult || !_lastTranscriptionResult.lessonPlan) return;
        var axes = _lastTranscriptionResult.lessonPlan.axes || [];
        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() ||
            _lastTranscriptionResult.lessonPlan.lessonTitle || '';
        var isFr = !/[\u0600-\u06FF]/.test(String(lessonTitle || '')) && /[a-zA-Z]{3,}/.test(String(lessonTitle || ''));

        var summaryParts = [];
        axes.forEach(function (ax, aIdx) {
            var checkedParas = [];
            (ax.paragraphs || []).forEach(function (p, pIdx) {
                var checkedItems = [];
                (p.items || []).forEach(function (it, iIdx) {
                    if (_previewSelectedCoords.has(aIdx + ':' + pIdx + ':' + iIdx)) {
                        checkedItems.push(it);
                    }
                });
                if (checkedItems.length > 0) {
                    checkedParas.push(p.title + ' [' + checkedItems.join('، ') + ']');
                }
            });
            if (checkedParas.length > 0) {
                summaryParts.push((isFr ? 'Axe ' : 'المحور ') + (aIdx + 1) + ' (' + ax.title + '): ' + checkedParas.join(' | '));
            }
        });

        if (summaryParts.length === 0) {
            summaryParts = axes.map(function (a, i) {
                var pNames = (a.paragraphs || []).map(function (p) { return p.title; }).join(' | ');
                return (isFr ? 'Axe ' : 'المحور ') + (i + 1) + ' (' + a.title + '): ' + pNames;
            });
        }

        var summaryText = summaryParts.join(' — ');
        _lastTranscriptionResult.lessonPlan.summaryContent = summaryText;
        var summaryInput = document.getElementById('cameraScannerLessonSummaryInput');
        if (summaryInput) {
            summaryInput.value = summaryText;
        }
    }

    function renderPreviewKpiAndCahierCard() {
        var kpiStrip = document.getElementById('cameraScannerPreviewKpiStrip');
        var cardBox = document.getElementById('cameraScannerCahierCardPreviewBox');
        var plan = (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan) ? _lastTranscriptionResult.lessonPlan : null;
        if (!plan) return;

        var axes = Array.isArray(plan.axes) ? plan.axes : [];
        var totalAxes = axes.length;
        var totalParas = 0;
        var totalItems = 0;
        var selectedCount = 0;

        axes.forEach(function (ax, aIdx) {
            var paras = Array.isArray(ax.paragraphs) ? ax.paragraphs : [];
            totalParas += paras.length;
            paras.forEach(function (p, pIdx) {
                var items = Array.isArray(p.items) ? p.items : [];
                totalItems += items.length;
                items.forEach(function (_, iIdx) {
                    if (_previewSelectedCoords.has(aIdx + ':' + pIdx + ':' + iIdx)) {
                        selectedCount++;
                    }
                });
            });
        });

        var classSel = document.getElementById('cameraScannerClassSelect');
        var cls = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var semSel = document.getElementById('cameraScannerSemesterSelect');
        var sem = (semSel && semSel.value) ? semSel.value : 's1';
        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() || plan.lessonTitle || 'درس مستورد';
        var hoursVal = Number(document.getElementById('cameraScannerLessonHoursInput')?.value) || Number(plan.hours) || 8;
        var sessionType = document.getElementById('cameraScannerSessionTypeSelect')?.value || plan.sessionType || 'cours';
        var hwVal = document.getElementById('cameraScannerHomeworkInput')?.value?.trim() || plan.homework || '';
        var isFr = !/[\u0600-\u06FF]/.test(String(lessonTitle || '')) && /[a-zA-Z]{3,}/.test(String(lessonTitle || ''));

        var lvl = (cls && typeof window.getCurriculumLevelForClass === 'function')
            ? window.getCurriculumLevelForClass(cls)
            : '2BAC_EXP';
        var matchedOfficial = null;
        if (window.StructuredCahier && typeof window.StructuredCahier.getStructuredLessonsForTrack === 'function') {
            var existing = window.StructuredCahier.getStructuredLessonsForTrack(lvl, isFr ? 'fr' : 'ar', 'lessons');
            var norm = function (s) { return String(s || '').trim().toLowerCase().replace(/[\s\-_،,.:;()[\]«»]+/g, ' '); };
            matchedOfficial = existing.find(function (l) { return norm(l.title) === norm(lessonTitle); });
        }

        if (kpiStrip) {
            var matchHtml = matchedOfficial
                ? '<span style="background:#dcfce7; color:#166534; border:1px solid #86efac; padding:2px 8px; border-radius:99px; font-size:0.7rem; font-weight:900;">✓ مطابق لدرس رسمي في المقرر (تحديث/إثراء)</span>'
                : '<span style="background:#dbeafe; color:#1e40af; border:1px solid #93c5fd; padding:2px 8px; border-radius:99px; font-size:0.7rem; font-weight:900;">✨ درس مخصص جديد في المقرر (' + escapeHtmlSafe(lvl) + ')</span>';

            kpiStrip.innerHTML = [
                '<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:0.73rem; font-weight:800; color:#0f172a;">',
                '  <span style="background:#ffffff; border:1px solid #cbd5e1; padding:2px 8px; border-radius:6px;">المحاور: <strong style="color:#991b1b;">' + totalAxes + '</strong></span>',
                '  <span style="background:#ffffff; border:1px solid #cbd5e1; padding:2px 8px; border-radius:6px;">الفقرات: <strong style="color:#047857;">' + totalParas + '</strong></span>',
                '  <span style="background:#ffffff; border:1px solid #cbd5e1; padding:2px 8px; border-radius:6px;">العناصر: <strong style="color:#1e3a8a;">' + totalItems + '</strong></span>',
                '  <span style="background:#0f766e; color:#ffffff; padding:2px 9px; border-radius:6px;">المحدد للحصة: <strong>' + selectedCount + '/' + totalItems + '</strong></span>',
                '  <span style="background:#ffffff; border:1px solid #cbd5e1; padding:2px 8px; border-radius:6px;">الغلاف الزمني: <strong style="color:#0f766e;">' + hoursVal + ' س</strong></span>',
                '</div>',
                '<div>' + matchHtml + '</div>'
            ].join('');
        }

        var adoptBtn = document.getElementById('btnAdoptExtractedLessonToCahier');
        if (adoptBtn) {
            adoptBtn.textContent = '✅ اعتماد الدرس في الدفتر (' + totalAxes + ' محاور · ' + totalParas + ' فقرات)';
        }
        var adoptSaveBtn = document.getElementById('btnAdoptAndSaveExtractedLesson');
        if (adoptSaveBtn) {
            adoptSaveBtn.textContent = '⚡ اعتماد وحفظ الحصة فوراً (' + (selectedCount > 0 ? selectedCount + ' عنصر محدد' : 'الفقرة 1') + ')';
        }

        if (cardBox) {
            var sessionLabels = {
                cours: '📐 درس وبناء مفاهيم',
                exercices: '✏️ تمارين تطبيقية',
                problemes: '🎯 مسائل توليفية',
                soutien: '💡 دعم واستدراك',
                homework: '📝 تصحيح واجب',
                controle: '🚨 فرض محروس',
                correction: '✅ تصحيح فرض'
            };
            var axesCardHtml = axes.map(function (ax, aIdx) {
                var parasHtml = (ax.paragraphs || []).map(function (p, pIdx) {
                    var itemsHtml = (p.items || []).map(function (it, iIdx) {
                        var isChecked = _previewSelectedCoords.has(aIdx + ':' + pIdx + ':' + iIdx);
                        var b = detectDidacticItemBadge(it, isFr);
                        return '<div style="display:flex; align-items:center; gap:6px; padding:3px 7px; border-radius:5px; background:' + (isChecked ? '#ecfdf5' : '#f8fafc') + '; border:1px solid ' + (isChecked ? '#6ee7b7' : '#e2e8f0') + '; font-size:0.72rem;">' +
                            '<span style="font-weight:900; color:' + (isChecked ? '#059669' : '#94a3b8') + ';">' + (isChecked ? '☑' : '☐') + '</span>' +
                            '<span style="background:' + b.bg + '; color:' + b.color + '; border:1px solid ' + b.border + '; padding:0 5px; border-radius:4px; font-size:0.65rem; font-weight:800; white-space:nowrap;">' + escapeHtmlSafe(b.label) + '</span>' +
                            '<span style="color:' + (isChecked ? '#065f46' : '#64748b') + '; font-weight:' + (isChecked ? '800' : '600') + ';">' + escapeHtmlSafe(it) + '</span>' +
                            '</div>';
                    }).join('');
                    return '<div class="cms-tree-para-card" style="margin-top:5px; padding:6px 8px; background:#ffffff; border:1px solid #e2e8f0; border-radius:7px;">' +
                        '<div style="font-size:0.75rem; font-weight:900; color:#047857; margin-bottom:4px;">▸ ' + escapeHtmlSafe(p.title) + '</div>' +
                        '<div style="display:flex; flex-direction:column; gap:3px;">' + itemsHtml + '</div>' +
                        '</div>';
                }).join('');

                return '<div class="cms-tree-axis-card" style="background:#f8fafc; border:1.5px solid #cbd5e1; border-right:4px solid #991b1b; border-radius:8px; padding:8px 10px; margin-bottom:7px;">' +
                    '<div style="font-size:0.78rem; font-weight:900; color:#991b1b;">المحور ' + (aIdx + 1) + ': ' + escapeHtmlSafe(ax.title) + '</div>' +
                    parasHtml +
                    '</div>';
            }).join('');

            cardBox.innerHTML = [
                '<div class="cms-cahier-card" style="background:#ffffff; border:2px solid #1e3a8a; border-radius:10px; padding:12px; box-shadow:0 4px 12px rgba(30,58,138,0.08);">',
                '  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; border-bottom:1.5px solid #e2e8f0; padding-bottom:8px; margin-bottom:8px;">',
                '    <div>',
                '      <div style="font-size:0.69rem; font-weight:800; color:#475569;">المملكة المغربية · دفتر النصوص الرسمي (المذكرة 155 / التوجيهات التربوية 2007)</div>',
                '      <div style="font-size:0.88rem; font-weight:900; color:#1e3a8a;">📘 ' + escapeHtmlSafe(lessonTitle) + '</div>',
                '    </div>',
                '    <div style="display:flex; gap:5px; flex-wrap:wrap;">',
                '      <span style="background:#eff6ff; color:#1d4ed8; border:1px solid #bfdbfe; padding:2px 8px; border-radius:6px; font-size:0.7rem; font-weight:800;">القسم: ' + escapeHtmlSafe(cls || 'غير محدد') + '</span>',
                '      <span style="background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; padding:2px 8px; border-radius:6px; font-size:0.7rem; font-weight:800;">' + (sem === 's2' ? 'الأسدس الثاني (S2)' : 'الأسدس الأول (S1)') + ' · ' + hoursVal + ' س</span>',
                '      <span style="background:#fef3c7; color:#92400e; border:1px solid #fde68a; padding:2px 8px; border-radius:6px; font-size:0.7rem; font-weight:800;">' + escapeHtmlSafe(sessionLabels[sessionType] || sessionType) + '</span>',
                '    </div>',
                '  </div>',
                '  <div>' + axesCardHtml + '</div>',
                (hwVal ? ('  <div style="margin-top:6px; padding:6px 9px; background:#fffbeb; border:1px solid #fde68a; border-radius:7px; font-size:0.73rem; font-weight:800; color:#92400e;">📚 الواجب المنزلي المقرر: ' + escapeHtmlSafe(hwVal) + '</div>') : ''),
                '</div>'
            ].join('');
        }
    }

    window.setScannerImportPreviewViewMode = function (mode) {
        _previewViewMode = (mode === 'card') ? 'card' : 'tree';
        var treeBox = document.getElementById('cameraScannerAxesPreviewBox');
        var cardBox = document.getElementById('cameraScannerCahierCardPreviewBox');
        var toolbar = document.getElementById('cameraScannerTreeToolbar');
        var btnTree = document.getElementById('btnScannerPreviewModeTree');
        var btnCard = document.getElementById('btnScannerPreviewModeCard');

        if (treeBox) treeBox.style.display = _previewViewMode === 'tree' ? 'flex' : 'none';
        if (toolbar) toolbar.style.display = _previewViewMode === 'tree' ? 'flex' : 'none';
        if (cardBox) cardBox.style.display = _previewViewMode === 'card' ? 'block' : 'none';

        if (btnTree) {
            btnTree.style.background = _previewViewMode === 'tree' ? '#0f766e' : 'transparent';
            btnTree.style.color = _previewViewMode === 'tree' ? '#ffffff' : '#334155';
        }
        if (btnCard) {
            btnCard.style.background = _previewViewMode === 'card' ? '#1e3a8a' : 'transparent';
            btnCard.style.color = _previewViewMode === 'card' ? '#ffffff' : '#334155';
        }
        renderPreviewKpiAndCahierCard();
    };

    window.onScannerPreviewMetaEdited = function () {
        if (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan) {
            var titleInput = document.getElementById('cameraScannerLessonTitleInput');
            var hoursInput = document.getElementById('cameraScannerLessonHoursInput');
            var typeSelect = document.getElementById('cameraScannerSessionTypeSelect');
            var hwInput = document.getElementById('cameraScannerHomeworkInput');
            if (titleInput) _lastTranscriptionResult.lessonPlan.lessonTitle = titleInput.value.trim();
            if (hoursInput) _lastTranscriptionResult.lessonPlan.hours = Number(hoursInput.value) || 8;
            if (typeSelect) _lastTranscriptionResult.lessonPlan.sessionType = typeSelect.value;
            if (hwInput) _lastTranscriptionResult.lessonPlan.homework = hwInput.value.trim();
        }
        renderPreviewKpiAndCahierCard();
    };

    window.toggleScannerPreviewAllItems = function (mode) {
        if (!_lastTranscriptionResult || !_lastTranscriptionResult.lessonPlan) return;
        var axes = _lastTranscriptionResult.lessonPlan.axes || [];
        initDefaultPreviewSelection(axes, mode);
        renderExtractedAxesTreePreview(axes);
        rebuildAutoSummaryFromPreviewSelection();
    };

    window.toggleScannerPreviewItemsExpand = function () {
        _previewExpandAllItems = !_previewExpandAllItems;
        if (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan) {
            renderExtractedAxesTreePreview(_lastTranscriptionResult.lessonPlan.axes || []);
        }
    };

    function renderExtractedAxesTreePreview(axesList) {
        var axesBox = document.getElementById('cameraScannerAxesPreviewBox');
        if (!axesBox) return;
        axesBox.innerHTML = '';

        var list = Array.isArray(axesList) ? axesList : [];
        if (list.length === 0) {
            axesBox.innerHTML = '<div style="padding: 10px; text-align: center; color: #64748b; font-size: 0.76rem;">لم يتم استخراج محاور بعد — الصق نص الدرس أو اختر درساً من المقرر الرسمي.</div>';
            renderPreviewKpiAndCahierCard();
            return;
        }

        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() || '';
        var isFr = !/[\u0600-\u06FF]/.test(String(lessonTitle || '')) && /[a-zA-Z]{3,}/.test(String(lessonTitle || ''));

        list.forEach(function (ax, aIdx) {
            var paras = Array.isArray(ax.paragraphs) ? ax.paragraphs : [];
            var axisTotalItems = 0;
            var axisCheckedItems = 0;
            paras.forEach(function (p, pIdx) {
                (p.items || []).forEach(function (_, iIdx) {
                    axisTotalItems++;
                    if (_previewSelectedCoords.has(aIdx + ':' + pIdx + ':' + iIdx)) axisCheckedItems++;
                });
            });
            var isAxisAllChecked = axisTotalItems > 0 && axisCheckedItems === axisTotalItems;

            var card = document.createElement('div');
            card.className = 'cms-tree-axis-card';
            card.style.cssText = 'background: #ffffff; border: 1.5px solid #6ee7b7; border-right: 4px solid #059669; border-radius: 9px; padding: 8px 10px; display: flex; flex-direction: column; gap: 6px; box-shadow: 0 1px 4px rgba(15,23,42,0.03);';

            var headerRow = document.createElement('div');
            headerRow.style.cssText = 'display: flex; align-items: center; justify-content: space-between; gap: 5px; flex-wrap: wrap;';

            var axCheck = document.createElement('input');
            axCheck.type = 'checkbox';
            axCheck.checked = isAxisAllChecked;
            axCheck.title = 'تحديد أو إلغاء تحديد جميع فقرات وعناصر هذا المحور للحصة';
            axCheck.style.cssText = 'width: 15px; height: 15px; accent-color: #059669; cursor: pointer; margin: 0;';
            axCheck.onchange = function () {
                paras.forEach(function (p, pIdx) {
                    (p.items || []).forEach(function (_, iIdx) {
                        var k = aIdx + ':' + pIdx + ':' + iIdx;
                        if (axCheck.checked) _previewSelectedCoords.add(k);
                        else _previewSelectedCoords.delete(k);
                    });
                });
                renderExtractedAxesTreePreview(list);
                rebuildAutoSummaryFromPreviewSelection();
            };

            var badge = document.createElement('span');
            badge.style.cssText = 'background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; font-size: 0.7rem; font-weight: 900; padding: 2px 7px; border-radius: 5px; white-space: nowrap;';
            badge.textContent = (isFr ? 'Axe ' : 'المحور ') + (aIdx + 1) + ' (' + axisCheckedItems + '/' + axisTotalItems + ')';

            var axInput = document.createElement('input');
            axInput.type = 'text';
            axInput.value = ax.title || '';
            axInput.style.cssText = 'flex: 1; min-width: 140px; padding: 4px 8px; border-radius: 5px; border: 1px solid #cbd5e1; font-size: 0.78rem; font-weight: 900; color: #991b1b; font-family: inherit;';
            axInput.oninput = function () {
                ax.title = axInput.value.trim();
                renderPreviewKpiAndCahierCard();
            };

            var moveUpAxBtn = document.createElement('button');
            moveUpAxBtn.type = 'button';
            moveUpAxBtn.textContent = '▲';
            moveUpAxBtn.title = 'تحريك المحور لأعلى';
            moveUpAxBtn.disabled = aIdx === 0;
            moveUpAxBtn.style.cssText = 'background:#f8fafc; color:#475569; border:1px solid #cbd5e1; padding:2px 5px; border-radius:4px; font-size:0.65rem; cursor:pointer; opacity:' + (aIdx === 0 ? '0.4' : '1') + ';';
            moveUpAxBtn.onclick = function () {
                if (aIdx <= 0) return;
                var tmp = list[aIdx - 1];
                list[aIdx - 1] = list[aIdx];
                list[aIdx] = tmp;
                remapCoordsOnAxisSwap(aIdx - 1, aIdx);
                renderExtractedAxesTreePreview(list);
                rebuildAutoSummaryFromPreviewSelection();
            };

            var moveDownAxBtn = document.createElement('button');
            moveDownAxBtn.type = 'button';
            moveDownAxBtn.textContent = '▼';
            moveDownAxBtn.title = 'تحريك المحور لأسفل';
            moveDownAxBtn.disabled = aIdx === list.length - 1;
            moveDownAxBtn.style.cssText = 'background:#f8fafc; color:#475569; border:1px solid #cbd5e1; padding:2px 5px; border-radius:4px; font-size:0.65rem; cursor:pointer; opacity:' + (aIdx === list.length - 1 ? '0.4' : '1') + ';';
            moveDownAxBtn.onclick = function () {
                if (aIdx >= list.length - 1) return;
                var tmp = list[aIdx + 1];
                list[aIdx + 1] = list[aIdx];
                list[aIdx] = tmp;
                remapCoordsOnAxisSwap(aIdx, aIdx + 1);
                renderExtractedAxesTreePreview(list);
                rebuildAutoSummaryFromPreviewSelection();
            };

            var addParaBtn = document.createElement('button');
            addParaBtn.type = 'button';
            addParaBtn.textContent = '+ فقرة';
            addParaBtn.style.cssText = 'background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7; padding: 2px 7px; border-radius: 5px; font-size: 0.69rem; font-weight: 800; cursor: pointer; white-space: nowrap;';
            addParaBtn.onclick = function () {
                if (!Array.isArray(ax.paragraphs)) ax.paragraphs = [];
                var nextNum = ax.paragraphs.length + 1;
                var newItems = isFr
                    ? ['Activité et définition', 'Propriété et exemple', 'Application directe (N1)', 'Exercice d\'application (N2)']
                    : ['نشاط بنائي وتعريف', 'خاصية ومثال', 'تطبيق مباشر (م1)', 'تمرين تطبيقي (م2)'];
                ax.paragraphs.push({
                    id: 'p_' + nextNum,
                    title: nextNum + ') ' + (isFr ? 'Nouveau paragraphe : ' : 'فقرة جديدة في ') + (ax.title || ('المحور ' + (aIdx + 1))),
                    items: newItems
                });
                newItems.forEach(function (_, iIdx) {
                    _previewSelectedCoords.add(aIdx + ':' + (nextNum - 1) + ':' + iIdx);
                });
                renderExtractedAxesTreePreview(list);
                rebuildAutoSummaryFromPreviewSelection();
            };

            var delAxBtn = document.createElement('button');
            delAxBtn.type = 'button';
            delAxBtn.textContent = '✕';
            delAxBtn.title = 'حذف المحور';
            delAxBtn.style.cssText = 'background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; padding: 2px 6px; border-radius: 5px; font-size: 0.69rem; font-weight: 800; cursor: pointer;';
            delAxBtn.onclick = function () {
                if (list.length <= 1) return;
                list.splice(aIdx, 1);
                remapCoordsOnAxisDelete(aIdx);
                renderExtractedAxesTreePreview(list);
                rebuildAutoSummaryFromPreviewSelection();
            };

            headerRow.appendChild(axCheck);
            headerRow.appendChild(badge);
            headerRow.appendChild(axInput);
            headerRow.appendChild(moveUpAxBtn);
            headerRow.appendChild(moveDownAxBtn);
            headerRow.appendChild(addParaBtn);
            if (list.length > 1) headerRow.appendChild(delAxBtn);
            card.appendChild(headerRow);

            var parasContainer = document.createElement('div');
            parasContainer.style.cssText = 'display: flex; flex-direction: column; gap: 5px; padding-right: 12px;';

            paras.forEach(function (p, pIdx) {
                var pItems = Array.isArray(p.items) ? p.items : [];
                var pCheckedCount = pItems.filter(function (_, iIdx) {
                    return _previewSelectedCoords.has(aIdx + ':' + pIdx + ':' + iIdx);
                }).length;
                var isParaAllChecked = pItems.length > 0 && pCheckedCount === pItems.length;

                var pBlock = document.createElement('div');
                pBlock.className = 'cms-tree-para-card';
                pBlock.style.cssText = 'background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 7px; padding: 5px 7px; display: flex; flex-direction: column; gap: 4px;';

                var pRow = document.createElement('div');
                pRow.style.cssText = 'display: flex; align-items: center; gap: 5px; flex-wrap: wrap;';

                var pCheck = document.createElement('input');
                pCheck.type = 'checkbox';
                pCheck.checked = isParaAllChecked;
                pCheck.title = 'تحديد أو إلغاء تحديد عناصر هذه الفقرة للحصة';
                pCheck.style.cssText = 'width: 14px; height: 14px; accent-color: #047857; cursor: pointer; margin: 0;';
                pCheck.onchange = function () {
                    pItems.forEach(function (_, iIdx) {
                        var k = aIdx + ':' + pIdx + ':' + iIdx;
                        if (pCheck.checked) _previewSelectedCoords.add(k);
                        else _previewSelectedCoords.delete(k);
                    });
                    renderExtractedAxesTreePreview(list);
                    rebuildAutoSummaryFromPreviewSelection();
                };

                var pLabel = document.createElement('span');
                pLabel.style.cssText = 'font-size: 0.7rem; font-weight: 900; color: #047857; white-space: nowrap;';
                pLabel.textContent = (isFr ? 'Par. ' : 'فقرة ') + (pIdx + 1) + ':';

                var pInput = document.createElement('input');
                pInput.type = 'text';
                pInput.value = p.title || '';
                pInput.style.cssText = 'flex: 1; min-width: 130px; padding: 3px 6px; border-radius: 4px; border: 1px solid #cbd5e1; font-size: 0.74rem; font-weight: 800; color: #065f46; background: #ffffff; font-family: inherit;';
                pInput.oninput = function () {
                    p.title = pInput.value.trim();
                    renderPreviewKpiAndCahierCard();
                };

                var pCountBadge = document.createElement('span');
                pCountBadge.style.cssText = 'font-size: 0.67rem; font-weight: 800; color: ' + (pCheckedCount > 0 ? '#065f46' : '#475569') + '; background: ' + (pCheckedCount > 0 ? '#d1fae5' : '#e2e8f0') + '; padding: 1px 6px; border-radius: 99px; white-space: nowrap;';
                pCountBadge.textContent = pCheckedCount + '/' + pItems.length + ' عناصر';

                var addItemBtn = document.createElement('button');
                addItemBtn.type = 'button';
                addItemBtn.textContent = '+ عنصر';
                addItemBtn.title = 'إضافة عنصر ديداكتيكي أو تمرين لهذه الفقرة';
                addItemBtn.style.cssText = 'background: #eff6ff; color: #1d4ed8; border: 1px solid #93c5fd; padding: 1px 6px; border-radius: 4px; font-size: 0.66rem; font-weight: 800; cursor: pointer; white-space: nowrap;';
                addItemBtn.onclick = function () {
                    if (!Array.isArray(p.items)) p.items = [];
                    var newIdx = p.items.length;
                    p.items.push(isFr ? 'Exercice d\'application (N2)' : 'تمرين تطبيقي (م2)');
                    _previewSelectedCoords.add(aIdx + ':' + pIdx + ':' + newIdx);
                    _previewExpandAllItems = true;
                    renderExtractedAxesTreePreview(list);
                    rebuildAutoSummaryFromPreviewSelection();
                };

                var delParaBtn = document.createElement('button');
                delParaBtn.type = 'button';
                delParaBtn.textContent = '✕';
                delParaBtn.title = 'حذف الفقرة';
                delParaBtn.style.cssText = 'background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; padding: 1px 5px; border-radius: 4px; font-size: 0.66rem; font-weight: 800; cursor: pointer;';
                delParaBtn.onclick = function () {
                    if (paras.length <= 1) return;
                    paras.splice(pIdx, 1);
                    remapCoordsOnParaDelete(aIdx, pIdx);
                    renderExtractedAxesTreePreview(list);
                    rebuildAutoSummaryFromPreviewSelection();
                };

                pRow.appendChild(pCheck);
                pRow.appendChild(pLabel);
                pRow.appendChild(pInput);
                pRow.appendChild(pCountBadge);
                pRow.appendChild(addItemBtn);
                if (paras.length > 1) pRow.appendChild(delParaBtn);
                pBlock.appendChild(pRow);

                // Level 3: Didactic Items inside this paragraph
                if (_previewExpandAllItems && pItems.length > 0) {
                    var itemsGrid = document.createElement('div');
                    itemsGrid.style.cssText = 'display: flex; flex-direction: column; gap: 3px; padding-right: 16px; margin-top: 2px;';

                    pItems.forEach(function (itText, iIdx) {
                        var coordKey = aIdx + ':' + pIdx + ':' + iIdx;
                        var isItemChecked = _previewSelectedCoords.has(coordKey);
                        var bInfo = detectDidacticItemBadge(itText, isFr);

                        var itRow = document.createElement('div');
                        itRow.className = 'cms-tree-item-row' + (isItemChecked ? ' is-checked' : '');
                        itRow.style.cssText = 'display: flex; align-items: center; gap: 5px; background: ' + (isItemChecked ? '#ecfdf5' : '#ffffff') + '; border: 1px solid ' + (isItemChecked ? '#6ee7b7' : '#e2e8f0') + '; border-radius: 5px; padding: 2px 6px;';

                        var itCheck = document.createElement('input');
                        itCheck.type = 'checkbox';
                        itCheck.checked = isItemChecked;
                        itCheck.style.cssText = 'width: 13px; height: 13px; accent-color: #059669; cursor: pointer; margin: 0;';
                        itCheck.onchange = function () {
                            if (itCheck.checked) _previewSelectedCoords.add(coordKey);
                            else _previewSelectedCoords.delete(coordKey);
                            renderExtractedAxesTreePreview(list);
                            rebuildAutoSummaryFromPreviewSelection();
                        };

                        var itTypeBadge = document.createElement('span');
                        itTypeBadge.style.cssText = 'background: ' + bInfo.bg + '; color: ' + bInfo.color + '; border: 1px solid ' + bInfo.border + '; font-size: 0.63rem; font-weight: 800; padding: 0 5px; border-radius: 4px; white-space: nowrap;';
                        itTypeBadge.textContent = bInfo.label;

                        var itInput = document.createElement('input');
                        itInput.type = 'text';
                        itInput.value = itText || '';
                        itInput.style.cssText = 'flex: 1; border: 1px solid transparent; background: transparent; font-size: 0.71rem; font-weight: ' + (isItemChecked ? '800' : '600') + '; color: ' + (isItemChecked ? '#065f46' : '#334155') + '; padding: 1px 4px; border-radius: 3px; font-family: inherit;';
                        itInput.onfocus = function () { itInput.style.borderColor = '#93c5fd'; itInput.style.background = '#ffffff'; };
                        itInput.onblur = function () { itInput.style.borderColor = 'transparent'; itInput.style.background = 'transparent'; };
                        itInput.oninput = function () {
                            p.items[iIdx] = itInput.value.trim();
                            renderPreviewKpiAndCahierCard();
                        };

                        var delItBtn = document.createElement('button');
                        delItBtn.type = 'button';
                        delItBtn.textContent = '✕';
                        delItBtn.title = 'حذف العنصر';
                        delItBtn.style.cssText = 'background: transparent; color: #94a3b8; border: none; font-size: 0.65rem; font-weight: 800; cursor: pointer; padding: 0 3px;';
                        delItBtn.onclick = function () {
                            if (p.items.length <= 1) return;
                            p.items.splice(iIdx, 1);
                            remapCoordsOnItemDelete(aIdx, pIdx, iIdx);
                            renderExtractedAxesTreePreview(list);
                            rebuildAutoSummaryFromPreviewSelection();
                        };

                        itRow.appendChild(itCheck);
                        itRow.appendChild(itTypeBadge);
                        itRow.appendChild(itInput);
                        if (pItems.length > 1) itRow.appendChild(delItBtn);
                        itemsGrid.appendChild(itRow);
                    });

                    pBlock.appendChild(itemsGrid);
                }

                parasContainer.appendChild(pBlock);
            });

            card.appendChild(parasContainer);
            axesBox.appendChild(card);
        });

        renderPreviewKpiAndCahierCard();
    }

    window.addCustomAxisToExtractedPreview = function () {
        if (!_lastTranscriptionResult) {
            window.extractLessonStructureAutomaticallyFromInput();
            return;
        }
        if (!_lastTranscriptionResult.lessonPlan) _lastTranscriptionResult.lessonPlan = { axes: [] };
        if (!Array.isArray(_lastTranscriptionResult.lessonPlan.axes)) _lastTranscriptionResult.lessonPlan.axes = [];
        var nextIdx = _lastTranscriptionResult.lessonPlan.axes.length + 1;
        _lastTranscriptionResult.lessonPlan.axes.push({
            id: 'ax_' + nextIdx,
            title: 'المحور ' + nextIdx + ': عنوان المحور الجديد',
            paragraphs: [
                {
                    id: 'p_1',
                    title: '1) التأطير النظري والتعاريف والخاصيات',
                    items: ['نشاط بنائي واستكشاف', 'تعريف وخاصية أساسية', 'مثال توضيحي', 'تطبيق مباشر (م1)']
                },
                {
                    id: 'p_2',
                    title: '2) تقنيات الحساب والتأويل وتمارين تطبيقية',
                    items: ['خاصية ومبرهنة', 'مثال مشروح', 'تطبيق مباشر (م1)', 'تمرين توليفي (م2)']
                }
            ]
        });
        renderExtractedAxesTreePreview(_lastTranscriptionResult.lessonPlan.axes);
        rebuildAutoSummaryFromPreviewSelection();
    };

    window.handleLessonDocFileUpload = function (event) {
        var file = event && event.target && event.target.files ? event.target.files[0] : null;
        if (!file) return;
        _loadedOfficialLessonId = '';
        var presetSelect = document.getElementById('cameraScannerOfficialLessonPresetSelect');
        if (presetSelect) presetSelect.value = '';

        var reader = new FileReader();
        reader.onload = function (e) {
            var content = e && e.target ? String(e.target.result || '').trim() : '';
            if (!content) return;
            var hintEl = document.getElementById('cameraScannerCustomHintInput');
            if (hintEl) hintEl.value = content;
            var fileNameWithoutExt = String(file.name || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
            window.extractLessonStructureAutomaticallyFromInput(fileNameWithoutExt);
            if (window.notifySafeToast) {
                window.notifySafeToast('تم استيراد ملف الدرس «' + file.name + '» وعرض معاينته الشجرية التفاعلية!');
            }
        };
        reader.readAsText(file, 'utf-8');
    };

    window.loadSampleImportedLessonTemplate = function (lang) {
        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        if (!hintEl) return;
        _loadedOfficialLessonId = '';
        var presetSelect = document.getElementById('cameraScannerOfficialLessonPresetSelect');
        if (presetSelect) presetSelect.value = '';
        if (lang === 'fr') {
            hintEl.value = [
                'Chapitre : Étude des fonctions et branches infinies',
                'Axe 1 : Concavité, convexité et points d\'inflexion',
                '1) Définition de la concavité et signe de la dérivée seconde f\'\'(x)',
                '2) Détermination des points d\'inflexion et interprétation géométrique',
                '- Activité : Exploration graphique de la concavité',
                '- Propriété : Signe de f\'\'(x) sur un intervalle I',
                '- Application : Étude de la concavité d\'un polynôme de degré 3',
                'Axe 2 : Branches infinies et éléments de symétrie',
                '1) Asymptotes parallèles aux axes et asymptote oblique y = ax + b',
                '2) Branches paraboliques et axe ou centre de symétrie',
                '- Propriété : Condition d\'axe de symétrie x = a et centre Ω(a,b)',
                '- Exercice : Étude complète et représentation graphique de (Cf)'
            ].join('\n');
        } else {
            hintEl.value = [
                'عنوان الدرس: الاتصال ومبرهنة القيم الوسيطية والدالة العكسية',
                'المحور الأول: الاتصال في نقطة والاتصال على مجال',
                '1) اتصال دالة عددية في نقطة والاتصال على اليمين واليسار',
                '2) الاتصال على مجال وعمليات على الدوال المتصلة',
                '- نشاط بنائي: استكشاف مفهوم الاتصال مبيانياً وتحليلياً',
                '- تعريف وترميز: lim_{x->x_0} f(x) = f(x_0)',
                '- تطبيق مباشر: دراسة اتصال دالة معرفة بأجزاء في نقطة',
                'المحور الثاني: صورة مجال ومبرهنة القيم الوسيطية (TVI)',
                '1) صورة قطعة ومجال بدالة متصلة ورتيبة قطعاً',
                '2) مبرهنة القيم الوسيطية وطريقة التفرع الثنائي (Dichotomie)',
                '- مبرهنة: وجود ووحدانية حل المعادلة f(x) = k على مجال [a,b]',
                '- تمرين تطبيقي: تأطير الحل الوحيد بتقريب 0.25',
                'المحور الثالث: الدالة العكسية ودالة الجذر من الرتبة n',
                '1) مبرهنة الدالة العكسية لدالة متصلة ورتيبة قطعاً وخاصيات f^{-1}',
                '2) دالة الجذر من الرتبة n والقوى الجذرية والعمليات عليها'
            ].join('\n');
        }
        window.extractLessonStructureAutomaticallyFromInput();
    };

    window.extractLessonStructureAutomaticallyFromInput = function (fallbackTitle) {
        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        var rawText = hintEl ? String(hintEl.value || '').trim() : '';
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var semSel = document.getElementById('cameraScannerSemesterSelect');
        var semKey = (semSel && semSel.value) ? semSel.value : 's1';
        var hoursVal = Number(document.getElementById('cameraScannerLessonHoursInput')?.value) || 8;

        if (!rawText) {
            setScannerStatus('الصق نص الدرس أو اختر ملفاً أولاً', 'warning');
            if (window.notifySafeToast) {
                window.notifySafeToast('يرجى لصق نص الدرس أو محاوره، أو اختيار درس رسمي من القائمة، أو الضغط على «استيراد ملف درس».');
            }
            return null;
        }

        var lvl = (className && typeof window.getCurriculumLevelForClass === 'function')
            ? window.getCurriculumLevelForClass(className)
            : '2BAC_EXP';

        var extracted = null;
        if (window.StructuredCahier && typeof window.StructuredCahier.autoExtractLessonStructureFromText === 'function') {
            extracted = window.StructuredCahier.autoExtractLessonStructureFromText(rawText, {
                title: fallbackTitle || '',
                levelKey: lvl,
                semester: semKey,
                hours: hoursVal
            });
        } else {
            extracted = {
                title: fallbackTitle || 'درس مستورد',
                semester: semKey,
                hours: hoursVal,
                axes: normalizeAxesWithParagraphs([{ title: 'المحور الأول', content: rawText }], fallbackTitle, className)
            };
        }

        _extractedLessonStructure = extracted;

        var totalParas = (extracted.axes || []).reduce(function (acc, a) {
            return acc + (Array.isArray(a.paragraphs) ? a.paragraphs.length : 0);
        }, 0);

        var summaryLines = (extracted.axes || []).map(function (a, i) {
            var pNames = (a.paragraphs || []).map(function (p) { return p.title; }).join(' | ');
            return 'المحور ' + (i + 1) + ' (' + a.title + '): ' + pNames;
        });

        var resultPayload = {
            source: 'auto_structure_extractor',
            detectedType: 'lesson_plan',
            documentTitle: extracted.title,
            rawTranscription: rawText,
            organizedSummary: summaryLines.join('\n'),
            notes: [
                {
                    text: 'تم استيراد وهيكلة درس «' + extracted.title + '» (' + (extracted.axes || []).length + ' محاور و ' + totalParas + ' فقرات).',
                    category: 'pedagogical',
                    sentiment: 'positive',
                    studentName: ''
                }
            ],
            lessonPlan: {
                lessonTitle: extracted.title,
                sessionType: 'cours',
                duration: '2',
                hours: extracted.hours || hoursVal,
                semester: semKey,
                lang: extracted.lang || 'ar',
                axes: extracted.axes || [],
                summaryContent: summaryLines.join(' — '),
                homework: 'سلسلة تمارين تطبيقية حول محاور درس «' + extracted.title + '»'
            },
            homeworkItem: {
                title: 'سلسلة تمارين تطبيقية حول محاور درس «' + extracted.title + '»',
                type: 'homework',
                topic: extracted.title,
                dueDate: (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'))
            }
        };

        renderScannerResultsInModal(resultPayload);
        setScannerStatus('تم استخراج ومعاينة ' + (extracted.axes || []).length + ' محاور و ' + totalParas + ' فقرات آلياً ✓', 'success');
        return resultPayload;
    };

    window.reExtractStructureFromRawText = function () {
        var rawTextEl = document.getElementById('cameraScannerRawTranscriptionText');
        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        if (rawTextEl && rawTextEl.value.trim()) {
            if (hintEl) hintEl.value = rawTextEl.value.trim();
            window.extractLessonStructureAutomaticallyFromInput();
        }
    };

    window.adoptExtractedLessonIntoStructuredCahier = function (saveSessionImmediately) {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var semSel = document.getElementById('cameraScannerSemesterSelect');
        var semKey = (semSel && semSel.value) ? semSel.value : 's1';
        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() ||
            (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan && _lastTranscriptionResult.lessonPlan.lessonTitle) ||
            'درس مستورد';
        var hwText = document.getElementById('cameraScannerHomeworkInput')?.value?.trim() || '';
        var hoursVal = Number(document.getElementById('cameraScannerLessonHoursInput')?.value) || 8;
        var adoptionMode = document.getElementById('cameraScannerAdoptionModeSelect')?.value || 'auto';

        if (!_lastTranscriptionResult || !_lastTranscriptionResult.lessonPlan) {
            var autoRes = window.extractLessonStructureAutomaticallyFromInput(lessonTitle);
            if (!autoRes) return null;
        }

        var plan = (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan) || {};
        var normalizedAxes = normalizeAxesWithParagraphs(plan.axes || [], lessonTitle, className);

        var llClassSelect = document.getElementById('lessonLogClassSelect');
        if (llClassSelect && className && llClassSelect.value !== className) {
            llClassSelect.value = className;
            if (typeof window.onLessonLogClassSelectChanged === 'function') {
                window.onLessonLogClassSelectChanged(className);
            }
        }

        var presetVal = document.getElementById('cameraScannerOfficialLessonPresetSelect')?.value || '';
        var presetId = presetVal.indexOf('::') !== -1 ? presetVal.split('::').slice(1).join('::') : '';
        var targetLessonId = (adoptionMode === 'override') ? (presetId || _loadedOfficialLessonId || '') : '';
        var sessionTypeVal = document.getElementById('cameraScannerSessionTypeSelect')?.value || plan.sessionType || '';
        var hasArabicTitle = /[\u0600-\u06FF]/.test(lessonTitle);
        var detectedLang = (!hasArabicTitle && /[a-zA-Z]{3,}/.test(lessonTitle))
            ? 'fr'
            : (hasArabicTitle ? 'ar' : (plan.lang || 'ar'));

        var adopted = null;
        if (window.StructuredCahier && typeof window.StructuredCahier.adoptImportedLessonStructure === 'function') {
            adopted = window.StructuredCahier.adoptImportedLessonStructure(
                {
                    title: lessonTitle,
                    semester: semKey,
                    hours: hoursVal,
                    lang: detectedLang,
                    axes: normalizedAxes
                },
                {
                    className: className,
                    semester: semKey,
                    mode: adoptionMode === 'new' ? 'new' : 'auto',
                    targetLessonId: targetLessonId,
                    preselectItems: true,
                    selectedCoords: _previewSelectedCoords.size > 0 ? Array.from(_previewSelectedCoords) : null,
                    saveSessionImmediately: Boolean(saveSessionImmediately),
                    sessionType: sessionTypeVal,
                    homework: hwText
                }
            );
        }

        if (Boolean(saveSessionImmediately) && typeof window.renderLessonLogs === 'function') {
            window.renderLessonLogs();
        }

        window.closeHandwrittenCameraScannerModal();
        if (typeof window.switchTab === 'function') {
            var llView = document.getElementById('lessonLogView');
            if (llView && llView.style.display === 'none') {
                window.switchTab('lessonLog');
            }
        }

        return adopted;
    };

    function renderScannerResultsInModal(data) {
        _lastTranscriptionResult = data || null;
        var emptyState = document.getElementById('cameraScannerResultsEmptyState');
        var container = document.getElementById('cameraScannerResultsContainer');
        var sourceBadge = document.getElementById('cameraScannerAiSourceBadge');

        if (!data) {
            if (emptyState) emptyState.style.display = 'flex';
            if (container) container.style.display = 'none';
            return;
        }

        if (emptyState) emptyState.style.display = 'none';
        if (container) container.style.display = 'flex';
        if (sourceBadge) {
            sourceBadge.style.display = 'inline-block';
            sourceBadge.textContent = data.source === 'gemini_vision_ai'
                ? '✨ Gemini Vision AI'
                : (data.source === 'auto_structure_extractor' ? '⚡ استخراج هيكلي آلي' : '⚡ تفريغ بيداغوجي ذكي');
        }

        var rawTextEl = document.getElementById('cameraScannerRawTranscriptionText');
        if (rawTextEl) {
            rawTextEl.value = data.rawTranscription || data.organizedSummary || '';
        }

        // Render extracted notes list
        var notesListEl = document.getElementById('cameraScannerExtractedNotesList');
        if (notesListEl) {
            notesListEl.innerHTML = '';
            var notesArr = Array.isArray(data.notes) && data.notes.length > 0
                ? data.notes
                : [{ text: data.organizedSummary || data.rawTranscription || '', category: 'pedagogical', sentiment: 'guidance', studentName: '' }];

            var catLabels = {
                pedagogical: '🎓 بيداغوجية',
                behavioral: '⚖️ سلوكية',
                administrative: '🏛️ إدارية'
            };

            notesArr.forEach(function (noteItem, idx) {
                var row = document.createElement('div');
                row.className = 'cms-note-row';
                row.style.cssText = 'background: #ffffff; border: 1px solid #bbf7d0; border-radius: 8px; padding: 7px 10px; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;';
                var catBadge = catLabels[noteItem.category] || '🎓 بيداغوجية';
                var studentTag = noteItem.studentName ? ' — 👤 ' + noteItem.studentName : ' — 👥 ملاحظة للقسم';

                var leftDiv = document.createElement('div');
                leftDiv.style.cssText = 'flex: 1; min-width: 180px; font-size: 0.78rem; color: #14532d; font-weight: 700; line-height: 1.45;';
                var metaSpan = document.createElement('div');
                metaSpan.style.cssText = 'font-size: 0.69rem; color: #15803d; font-weight: 800; margin-bottom: 2px;';
                metaSpan.textContent = catBadge + studentTag;
                var textSpan = document.createElement('div');
                textSpan.textContent = noteItem.text || '';
                leftDiv.appendChild(metaSpan);
                leftDiv.appendChild(textSpan);

                var useBtn = document.createElement('button');
                useBtn.type = 'button';
                useBtn.textContent = 'إدراج';
                useBtn.style.cssText = 'background: #dcfce7; color: #166534; border: 1px solid #86efac; padding: 3px 9px; border-radius: 6px; font-size: 0.72rem; font-weight: 800; cursor: pointer; white-space: nowrap;';
                useBtn.onclick = function () {
                    window.applySingleExtractedNoteToEditor(idx);
                };

                row.appendChild(leftDiv);
                row.appendChild(useBtn);
                notesListEl.appendChild(row);
            });
        }

        // Render extracted lesson plan with full Axes, Paragraphs & Didactic Items hierarchy
        var plan = data.lessonPlan || {};
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var lessonTitleVal = plan.lessonTitle || data.documentTitle || '';

        var titleInput = document.getElementById('cameraScannerLessonTitleInput');
        if (titleInput) titleInput.value = lessonTitleVal;

        var hoursInput = document.getElementById('cameraScannerLessonHoursInput');
        if (hoursInput && plan.hours) hoursInput.value = String(plan.hours);

        var typeSelect = document.getElementById('cameraScannerSessionTypeSelect');
        if (typeSelect && plan.sessionType) {
            typeSelect.value = plan.sessionType;
        }

        plan.axes = normalizeAxesWithParagraphs(plan.axes || [], lessonTitleVal, className);
        data.lessonPlan = plan;
        initDefaultPreviewSelection(plan.axes, 'first_para');
        renderExtractedAxesTreePreview(plan.axes);

        var summaryInput = document.getElementById('cameraScannerLessonSummaryInput');
        if (summaryInput) {
            summaryInput.value = plan.summaryContent || data.organizedSummary || data.rawTranscription || '';
        }

        var hwInput = document.getElementById('cameraScannerHomeworkInput');
        if (hwInput) {
            var hwText = plan.homework || (data.homeworkItem && data.homeworkItem.title) || '';
            hwInput.value = hwText;
        }

        renderPreviewKpiAndCahierCard();
    }

    window.analyzeHandwrittenImageWithGemini = async function () {
        var hintEl = document.getElementById('cameraScannerCustomHintInput');
        var customHint = hintEl ? String(hintEl.value || '').trim() : '';
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        var modeSel = document.getElementById('cameraScannerTargetModeSelect');
        var targetMode = (modeSel && modeSel.value) ? modeSel.value : _activeScannerTargetMode;

        if (!_capturedImageBase64 && !customHint) {
            if (window.notifySafeToast) {
                window.notifySafeToast('يرجى لصق نص الدرس أو رفع ملف درس أو التقاط صورة بالكاميرا أولاً.');
            }
            setScannerStatus('يرجى إدخال نص الدرس أو اختيار صورة أولاً', 'warning');
            return;
        }

        // If user provided structured text without an image, run local automatic hierarchy extraction first
        if (!_capturedImageBase64 && customHint && customHint.split('\n').length >= 2) {
            window.extractLessonStructureAutomaticallyFromInput();
        }

        var analyzeBtn = document.getElementById('btnAnalyzeHandwrittenWithGemini');
        var origBtnText = analyzeBtn ? analyzeBtn.innerHTML : '';
        if (analyzeBtn) {
            analyzeBtn.disabled = true;
            analyzeBtn.innerHTML = '<span>⏳ جاري التحليل واستخراج المحاور والفقرات عبر Gemini AI...</span>';
        }
        setScannerStatus('جاري التحليل البصري والهيكلي عبر Gemini AI...', 'loading');

        try {
            var studentsList = getClassStudentsNamesList(className);
            var response = await fetch('/api/ai/transcribe-handwritten-notes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageBase64: _capturedImageBase64,
                    mimeType: _capturedMimeType,
                    className: className,
                    targetMode: targetMode,
                    customHint: customHint,
                    studentsList: studentsList
                })
            });

            var result = await response.json();
            if (!response.ok || result.error) {
                throw new Error(result.error || 'تعذر تفريغ الصورة');
            }

            renderScannerResultsInModal(result);
            setScannerStatus('تم التفريغ والتنظيم البيداغوجي بنجاح ✓', 'success');
            if (window.notifySafeToast) {
                window.notifySafeToast('تم تفريغ وتنظيم الملاحظات والجذاذة بنجاح بواسطة Gemini AI!');
            }
        } catch (err) {
            setScannerStatus('تعذر الاتصال، تم تفعيل التفريغ المساند', 'warning');
            if (window.notifySafeToast) {
                window.notifySafeToast(err && err.message ? err.message : 'حدث خطأ أثناء معالجة الصورة.');
            }
        } finally {
            if (analyzeBtn) {
                analyzeBtn.disabled = false;
                analyzeBtn.innerHTML = origBtnText;
            }
        }
    };

    window.insertTranscribedTextIntoActiveNoteEditor = function () {
        var rawTextEl = document.getElementById('cameraScannerRawTranscriptionText');
        var text = rawTextEl ? String(rawTextEl.value || '').trim() : '';
        if (!text && _lastTranscriptionResult) {
            text = _lastTranscriptionResult.rawTranscription || _lastTranscriptionResult.organizedSummary || '';
        }
        if (!text) return;

        var noteTextarea = document.getElementById('newNoteText');
        if (noteTextarea) {
            noteTextarea.value = text;
            if (typeof window.onNewNoteCategoryOrTextChange === 'function') {
                window.onNewNoteCategoryOrTextChange();
            }
        }
        window.closeHandwrittenCameraScannerModal();
        if (typeof window.switchTab === 'function') {
            var notesView = document.getElementById('notesView');
            if (notesView && notesView.style.display === 'none') {
                window.switchTab('notes');
            }
        }
        if (window.notifySafeToast) {
            window.notifySafeToast('تم إدراج النص المفرغ في حقل الملاحظة التربوية.');
        }
    };

    window.applySingleExtractedNoteToEditor = function (noteIndex) {
        if (!_lastTranscriptionResult) return;
        var notesArr = Array.isArray(_lastTranscriptionResult.notes) ? _lastTranscriptionResult.notes : [];
        var item = notesArr[noteIndex];
        if (!item || !item.text) return;

        var noteTextarea = document.getElementById('newNoteText');
        if (noteTextarea) noteTextarea.value = item.text;

        var catSel = document.getElementById('newNoteCategorySelect');
        if (catSel && item.category) catSel.value = item.category;

        var sentSel = document.getElementById('newNoteSentimentSelect');
        if (sentSel && item.sentiment) sentSel.value = item.sentiment;

        if (typeof window.onNewNoteCategoryOrTextChange === 'function') {
            window.onNewNoteCategoryOrTextChange();
        }
        window.closeHandwrittenCameraScannerModal();
        if (window.notifySafeToast) {
            window.notifySafeToast('تم إدراج الملاحظة المصنفة في محرر الملاحظات.');
        }
    };

    window.saveAllExtractedNotesFromScanner = function () {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        if (!className) {
            if (window.notifySafeToast) window.notifySafeToast('يرجى اختيار القسم أولاً.');
            return 0;
        }

        var rawTextEl = document.getElementById('cameraScannerRawTranscriptionText');
        var rawText = rawTextEl ? String(rawTextEl.value || '').trim() : '';

        var notesToSave = [];
        if (_lastTranscriptionResult && Array.isArray(_lastTranscriptionResult.notes) && _lastTranscriptionResult.notes.length > 0) {
            notesToSave = _lastTranscriptionResult.notes.filter(function (n) { return n && n.text && String(n.text).trim(); });
        } else if (rawText) {
            notesToSave = [{ text: rawText, category: 'pedagogical', sentiment: 'guidance', studentName: '' }];
        }

        if (notesToSave.length === 0) {
            if (window.notifySafeToast) window.notifySafeToast('لا توجد ملاحظات مستخرجة للحفظ.');
            return 0;
        }

        if (!window.db) window.db = { classes: {}, notes: {}, lessonLogs: {}, homeworkAgenda: {} };
        if (!window.db.notes) window.db.notes = {};
        if (!Array.isArray(window.db.notes[className])) window.db.notes[className] = [];

        var students = getStudentsForClass(className);
        var nowDate = new Date().toLocaleDateString('ar-MA');
        var baseId = Date.now();

        notesToSave.forEach(function (n, idx) {
            var matchedStudentId = 'all';
            if (n.studentName) {
                var targetName = String(n.studentName).trim();
                var found = students.find(function (s) {
                    return s && s.name && (s.name.indexOf(targetName) !== -1 || targetName.indexOf(s.name) !== -1);
                });
                if (found && found.id !== undefined) {
                    matchedStudentId = String(found.id);
                }
            }
            window.db.notes[className].push({
                id: baseId + idx,
                date: nowDate,
                text: String(n.text).trim(),
                studentId: matchedStudentId,
                category: n.category || 'pedagogical',
                sentiment: n.sentiment || 'guidance',
                followUpStatus: 'done',
                source: 'camera_gemini_ai'
            });
        });

        if (typeof window.saveDB === 'function') window.saveDB();
        var notesClassSel = document.getElementById('notesClassSelect');
        if (notesClassSel && notesClassSel.value !== className) {
            notesClassSel.value = className;
        }
        if (typeof window.renderNotes === 'function') window.renderNotes();

        if (window.notifySafeToast) {
            window.notifySafeToast('تم حفظ ' + notesToSave.length + ' ملاحظة تربوية مفرغة في سجل القسم (' + className + ') بنجاح!');
        }
        return notesToSave.length;
    };

    window.fillLessonLogFormFromScanner = function () {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();

        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() || '';
        var sessionType = document.getElementById('cameraScannerSessionTypeSelect')?.value || 'cours';
        var summaryContent = document.getElementById('cameraScannerLessonSummaryInput')?.value?.trim() || '';
        var homeworkText = document.getElementById('cameraScannerHomeworkInput')?.value?.trim() || '';

        var llClassSelect = document.getElementById('lessonLogClassSelect');
        if (llClassSelect && className) {
            llClassSelect.value = className;
            if (typeof window.onLessonLogClassSelectChanged === 'function') {
                window.onLessonLogClassSelectChanged(className);
            }
        }

        var llDate = document.getElementById('lessonLogDate');
        if (llDate && !llDate.value) {
            llDate.value = (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));
        }

        var llNumber = document.getElementById('lessonLogNumber');
        if (llNumber && lessonTitle) {
            llNumber.value = lessonTitle;
            if (typeof window.onLessonLogNumberChanged === 'function') {
                window.onLessonLogNumberChanged(lessonTitle);
            }
        }

        var llType = document.getElementById('lessonLogSessionType');
        if (llType && sessionType) {
            llType.value = sessionType;
            if (typeof window.onLessonLogSessionTypeChanged === 'function') {
                window.onLessonLogSessionTypeChanged(sessionType);
            }
        }

        var planAxes = (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan && Array.isArray(_lastTranscriptionResult.lessonPlan.axes))
            ? _lastTranscriptionResult.lessonPlan.axes
            : [];

        if (planAxes.length > 0 && typeof window.setLessonLogAxesFields === 'function') {
            var formattedAxes = planAxes.map(function (ax) {
                var paras = Array.isArray(ax.paragraphs) && ax.paragraphs.length > 0
                    ? ax.paragraphs.map(function (p) {
                        return {
                            title: p.title || ax.title || 'فقرة الدرس',
                            type: p.type || 'construct',
                            content: p.content || ax.content || ''
                        };
                    })
                    : [
                        {
                            title: ax.title || 'فقرة الدرس',
                            type: 'construct',
                            content: ax.content || ''
                        }
                    ];
                return {
                    title: ax.title || 'محور الحصة',
                    paragraphs: paras
                };
            });
            window.setLessonLogAxesFields(formattedAxes);
        }

        var llSummary = document.getElementById('lessonLogSummary');
        if (llSummary && summaryContent) {
            llSummary.value = summaryContent;
        }

        var llHomework = document.getElementById('lessonLogHomework');
        if (llHomework && homeworkText) {
            llHomework.value = homeworkText;
        }

        if (window.StructuredCahier && typeof window.StructuredCahier.setManualEditorOpen === 'function') {
            window.StructuredCahier.setManualEditorOpen(true);
        }

        window.closeHandwrittenCameraScannerModal();
        if (typeof window.switchTab === 'function') {
            var llView = document.getElementById('lessonLogView');
            if (llView && llView.style.display === 'none') {
                window.switchTab('lessonLog');
            }
        }
        if (window.notifySafeToast) {
            window.notifySafeToast('تم تعبئة جذاذة الحصة في استمارة دفتر النصوص بنجاح!');
        }
    };

    window.saveExtractedLessonPlanDirectly = function () {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        if (!className) {
            if (window.notifySafeToast) window.notifySafeToast('يرجى اختيار القسم أولاً.');
            return null;
        }

        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() ||
            (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan && _lastTranscriptionResult.lessonPlan.lessonTitle) ||
            'درس مفرغ بالذكاء الاصطناعي';
        var sessionType = document.getElementById('cameraScannerSessionTypeSelect')?.value || 'cours';
        var summaryContent = document.getElementById('cameraScannerLessonSummaryInput')?.value?.trim() ||
            (_lastTranscriptionResult && (_lastTranscriptionResult.rawTranscription || _lastTranscriptionResult.organizedSummary)) ||
            lessonTitle;
        var homeworkText = document.getElementById('cameraScannerHomeworkInput')?.value?.trim() || '';

        if (!window.db) window.db = { classes: {}, notes: {}, lessonLogs: {}, homeworkAgenda: {} };
        if (!window.db.lessonLogs) window.db.lessonLogs = {};
        if (!Array.isArray(window.db.lessonLogs[className])) window.db.lessonLogs[className] = [];

        var planAxes = (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan && Array.isArray(_lastTranscriptionResult.lessonPlan.axes))
            ? _lastTranscriptionResult.lessonPlan.axes
            : [];

        var axesTitles = planAxes.map(function (a) { return a && a.title ? a.title : ''; }).filter(Boolean);
        var todayIso = (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA'));

        var newSessionRecord = {
            id: Date.now(),
            date: todayIso,
            sessionNum: String(window.db.lessonLogs[className].length + 1),
            timeSlot: '08:00 - 10:00',
            duration: (_lastTranscriptionResult && _lastTranscriptionResult.lessonPlan && _lastTranscriptionResult.lessonPlan.duration) || '2',
            sessionType: sessionType,
            number: lessonTitle,
            title: axesTitles.join(' | ') || lessonTitle,
            axes: planAxes.length > 0 ? planAxes.map(function (ax) {
                var paras = Array.isArray(ax.paragraphs) && ax.paragraphs.length > 0
                    ? ax.paragraphs.map(function (p) {
                        return {
                            title: p.title || ax.title || '',
                            type: p.type || 'construct',
                            content: p.content || ax.content || ''
                        };
                    })
                    : [{ title: ax.title || '', type: 'construct', content: ax.content || '' }];
                return {
                    title: ax.title || 'محور الحصة',
                    paragraphs: paras
                };
            }) : [],
            summary: summaryContent,
            homework: homeworkText,
            homeworkDueDate: '',
            homeworkCompleted: false,
            notes: 'تم مسح وتفريغ الجذاذة عبر الكاميرا و Gemini Vision AI',
            source: 'camera_gemini_ai'
        };

        window.db.lessonLogs[className].push(newSessionRecord);
        if (typeof window.saveDB === 'function') window.saveDB();
        if (typeof window.renderLessonLogs === 'function') window.renderLessonLogs();

        if (window.notifySafeToast) {
            window.notifySafeToast('تم حفظ الجذاذة والحصة مباشرة في دفتر النصوص للقسم (' + className + ')!');
        }
        return newSessionRecord;
    };

    window.saveExtractedHomeworkToAgenda = function () {
        var classSel = document.getElementById('cameraScannerClassSelect');
        var className = (classSel && classSel.value) ? classSel.value : getActiveClassNameForScanner();
        if (!className) return null;

        var hwText = document.getElementById('cameraScannerHomeworkInput')?.value?.trim() ||
            (_lastTranscriptionResult && _lastTranscriptionResult.homeworkItem && _lastTranscriptionResult.homeworkItem.title) || '';
        if (!hwText) {
            if (window.notifySafeToast) window.notifySafeToast('يرجى إدخال نص الواجب المنزلي أولاً.');
            return null;
        }

        if (!window.db) window.db = { classes: {}, notes: {}, lessonLogs: {}, homeworkAgenda: {} };
        if (!window.db.homeworkAgenda) window.db.homeworkAgenda = {};
        if (!Array.isArray(window.db.homeworkAgenda[className])) window.db.homeworkAgenda[className] = [];

        var lessonTitle = document.getElementById('cameraScannerLessonTitleInput')?.value?.trim() || '';
        var hwItem = {
            id: 'hw_cam_' + Date.now(),
            title: hwText,
            type: (_lastTranscriptionResult && _lastTranscriptionResult.homeworkItem && _lastTranscriptionResult.homeworkItem.type) || 'homework',
            dueDate: (_lastTranscriptionResult && _lastTranscriptionResult.homeworkItem && _lastTranscriptionResult.homeworkItem.dueDate) || (window.formatLocalDate ? window.formatLocalDate() : new Date().toLocaleDateString('en-CA')),
            topic: lessonTitle,
            createdAt: new Date().toISOString(),
            studentChecks: {}
        };

        window.db.homeworkAgenda[className].unshift(hwItem);
        if (typeof window.saveDB === 'function') window.saveDB();
        if (typeof window.renderHomeworkAgenda === 'function') window.renderHomeworkAgenda();

        if (window.notifySafeToast) {
            window.notifySafeToast('تمت إضافة الواجب المنزلي المستخرج إلى أجندة القسم (' + className + ') بنجاح!');
        }
        return hwItem;
    };
})();
