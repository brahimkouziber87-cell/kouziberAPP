/**
 * مؤشر قياس أثر حصص الدعم والمعالجة على نتائج المتعثرين (مستوحى من remediationImpact.ts).
 */
(function (root) {
    'use strict';

    function parseMark(v) {
        if (v === undefined || v === null || v === '' || typeof v === 'boolean') return null;
        const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
        return (!isNaN(n) && isFinite(n) && n >= 0 && n <= 20) ? n : null;
    }

    function computeClassRemediationImpact(students, classGrades, options) {
        const list = Array.isArray(students)
            ? students
            : (students && Array.isArray(students.students) ? students.students : []);
        if (!list.length) return [];

        const opts = options || {};
        const examCount = Number(opts.examCount) >= 2 && Number(opts.examCount) <= 4 ? Number(opts.examCount) : 3;
        const examKeys = examCount === 2 ? ['f1', 'f2'] : (examCount === 4 ? ['f1', 'f2', 'f3', 'f4'] : ['f1', 'f2', 'f3']);
        const semesters = Array.isArray(opts.semesters) ? opts.semesters : ['s1', 's2'];
        const gradesMap = (classGrades && typeof classGrades === 'object') ? classGrades : {};
        const transitions = [];

        semesters.forEach(function (sem) {
            for (let i = 0; i < examKeys.length - 1; i++) {
                const fromKey = examKeys[i];
                const toKey = examKeys[i + 1];
                const paired = [];

                list.forEach(function (st) {
                    if (!st) return;
                    const sid = String(st.id || st.massarCode || '');
                    const rec = gradesMap[sid] || (st.massarCode ? gradesMap[st.massarCode] : null) || {};
                    const semRec = (rec && rec[sem]) ? rec[sem] : (sem === 's1' ? rec : {});
                    const embedded = (st.grades && st.grades[sem]) ? st.grades[sem] : {};
                    const g1 = parseMark(semRec[fromKey] !== undefined ? semRec[fromKey] : embedded[fromKey]);
                    const g2 = parseMark(semRec[toKey] !== undefined ? semRec[toKey] : embedded[toKey]);
                    if (g1 !== null && g2 !== null) {
                        paired.push({
                            studentId: sid,
                            fullName: String(st.name || st.fullName || ''),
                            fromGrade: g1,
                            toGrade: g2,
                            delta: Number((g2 - g1).toFixed(2))
                        });
                    }
                });

                if (paired.length === 0) continue;

                const avgDelta = Number((paired.reduce(function (a, p) { return a + p.delta; }, 0) / paired.length).toFixed(2));
                const struggling = paired.filter(function (p) { return p.fromGrade < 10; });
                const criticalBefore = paired.filter(function (p) { return p.fromGrade < 8; }).length;
                const recoveredCount = struggling.filter(function (p) { return p.toGrade >= 10; }).length;
                const improvedStrugglingCount = struggling.filter(function (p) { return p.toGrade > p.fromGrade; }).length;
                const strugglingAvgDelta = struggling.length > 0
                    ? Number((struggling.reduce(function (a, p) { return a + p.delta; }, 0) / struggling.length).toFixed(2))
                    : null;
                const recoveryPct = struggling.length > 0
                    ? Math.round((100 * recoveredCount) / struggling.length)
                    : null;

                transitions.push({
                    semester: sem,
                    fromExam: fromKey,
                    toExam: toKey,
                    pairedCount: paired.length,
                    avgDelta: avgDelta,
                    strugglingBefore: struggling.length,
                    criticalBefore: criticalBefore,
                    recoveredCount: recoveredCount,
                    recoveryPct: recoveryPct,
                    improvedStrugglingCount: improvedStrugglingCount,
                    strugglingAvgDelta: strugglingAvgDelta,
                    improvedStudents: paired.filter(function (p) { return p.delta > 0; }).sort(function (a, b) { return b.delta - a.delta; }).slice(0, 8),
                    persistentStruggling: paired.filter(function (p) { return p.fromGrade < 10 && p.toGrade < 10; }).sort(function (a, b) { return a.toGrade - b.toGrade; })
                });
            }
        });

        return transitions;
    }

    const api = {
        computeClassRemediationImpact: computeClassRemediationImpact
    };

    if (root) root.RemediationImpactEngine = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
