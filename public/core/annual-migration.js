/**
 * معالج الترحيل السنوي الآمن وأرشفة الموسم الدراسي (مستوحى من annualMigration.ts).
 * يفرض إنشاء نسخة أرشيفية موثّقة قبل أي تصفير أو تهيئة لموسم دراسي جديد.
 */
(function (root) {
    'use strict';

    function cloneValue(val) {
        try {
            if (typeof structuredClone === 'function') return structuredClone(val);
        } catch (_e) {}
        return JSON.parse(JSON.stringify(val));
    }

    function fnv1a(payload) {
        let hash = 2166136261;
        for (let i = 0; i < payload.length; i++) {
            hash ^= payload.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return 'FNV1A-' + (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
    }

    function createSeasonArchiveBundle(db, endingAcademicYear) {
        const snapshot = cloneValue(db || {});
        const serialized = JSON.stringify(snapshot);
        const classNames = Object.keys(snapshot.classes || {});
        const studentCount = classNames.reduce(function (sum, k) {
            const c = snapshot.classes[k];
            return sum + (Array.isArray(c) ? c.length : (c && Array.isArray(c.students) ? c.students.length : 0));
        }, 0);
        const yearLabel = String(endingAcademicYear || (snapshot.teacherProfile && snapshot.teacherProfile.academicYear) || 'unknown');
        return {
            archiveId: 'ARC-' + yearLabel.replace(/[^0-9A-Za-z_-]/g, '_') + '-' + Date.now(),
            academicYear: yearLabel,
            createdAt: new Date().toISOString(),
            classesCount: classNames.length,
            studentsCount: studentCount,
            recordsCount: Array.isArray(snapshot.records) ? snapshot.records.length : 0,
            byteSize: serialized.length,
            integrityHash: fnv1a(serialized),
            data: snapshot
        };
    }

    function prepareNextSchoolYearDb(db, options) {
        const opts = options || {};
        if (!opts.nextAcademicYear || !String(opts.nextAcademicYear).trim()) {
            throw new Error('يجب تحديد السنة الدراسية الجديدة (مثل 2026/2027) قبل الترحيل.');
        }
        const archive = createSeasonArchiveBundle(db, opts.endingAcademicYear);
        const nextDb = cloneValue(db || {});

        // تهيئة المعطيات التشغيلية للموسم الجديد مع إبقاء بنية الأقسام وهوية الأستاذ والإعدادات
        nextDb.grades = {};
        nextDb.gradesS1 = {};
        nextDb.gradesS2 = {};
        nextDb.records = [];
        nextDb.lessonLogs = {};
        nextDb.cahierVisas = {};
        nextDb.absences = {};
        nextDb.homeworks = [];
        nextDb.currentSemester = 's1';
        nextDb.activeSemester = 's1';

        if (opts.clearStudents === true && nextDb.classes && typeof nextDb.classes === 'object') {
            Object.keys(nextDb.classes).forEach(function (cls) {
                if (Array.isArray(nextDb.classes[cls])) {
                    nextDb.classes[cls] = [];
                } else if (nextDb.classes[cls] && typeof nextDb.classes[cls] === 'object') {
                    nextDb.classes[cls].students = [];
                }
            });
        }

        nextDb.teacherProfile = Object.assign({}, nextDb.teacherProfile || {}, {
            academicYear: String(opts.nextAcademicYear).trim()
        });

        // الاحتفاظ بسجل مختصر للأرشيفات السابقة فقط لمنع تضخم القاعدة
        const maxArchives = Number(opts.maxArchivesMeta) > 0 ? Number(opts.maxArchivesMeta) : 10;
        const prevMeta = Array.isArray(nextDb.archivedSeasonsMeta) ? nextDb.archivedSeasonsMeta : [];
        nextDb.archivedSeasonsMeta = [
            {
                archiveId: archive.archiveId,
                academicYear: archive.academicYear,
                createdAt: archive.createdAt,
                classesCount: archive.classesCount,
                studentsCount: archive.studentsCount,
                recordsCount: archive.recordsCount,
                integrityHash: archive.integrityHash
            }
        ].concat(prevMeta).slice(0, maxArchives);

        return {
            archive: archive,
            nextDb: nextDb,
            summary: {
                fromYear: archive.academicYear,
                toYear: nextDb.teacherProfile.academicYear,
                archivedClasses: archive.classesCount,
                archivedStudents: archive.studentsCount,
                archivedRecords: archive.recordsCount,
                archiveHash: archive.integrityHash
            }
        };
    }

    const api = {
        createSeasonArchiveBundle: createSeasonArchiveBundle,
        prepareNextSchoolYearDb: prepareNextSchoolYearDb
    };

    if (root) root.AnnualMigrationEngine = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
