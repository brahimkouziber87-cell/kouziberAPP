import { useSyncExternalStore } from 'react';
import { appendAuditLog } from './indexedDbEngine.ts';

export interface PedagogicalStudentGrades {
  f1?: number | string;
  f2?: number | string;
  f3?: number | string;
  f4?: number | string;
  act?: number | string;
  [key: string]: unknown;
}

export interface PedagogicalStudent {
  id: string;
  name: string;
  massarCode?: string;
  cne?: string;
  group?: string;
  birthDate?: string;
  phone?: string;
  behaviorStatus?: string;
  behaviorNote?: string;
  grades?: {
    s1?: PedagogicalStudentGrades;
    s2?: PedagogicalStudentGrades;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface PedagogicalClassData {
  students: PedagogicalStudent[];
  absences?: Record<string, unknown>;
  homeworks?: unknown[];
  lessonLog?: unknown[];
  stream?: string;
  coefficient?: number;
  [key: string]: unknown;
}

export interface PedagogicalTeacherProfile {
  name?: string;
  username?: string;
  academy?: string;
  directorate?: string;
  school?: string;
  academicYear?: string;
  city?: string;
  phone?: string;
  [key: string]: unknown;
}

export interface PedagogicalSettings {
  schoolYearStart?: string;
  schoolYearEnd?: string;
  presentationMode?: boolean;
  studentPrintMode?: boolean;
  whatsappAutoReminder?: boolean;
  autoLockTimeout?: number;
  [key: string]: unknown;
}

export interface PedagogicalDatabase {
  classes: Record<string, PedagogicalClassData | PedagogicalStudent[]>;
  grades?: Record<string, Record<string, Record<string, any>>>;
  gradesS1?: Record<string, Record<string, PedagogicalStudentGrades>>;
  gradesS2?: Record<string, Record<string, PedagogicalStudentGrades>>;
  currentClass?: string;
  currentSemester?: 's1' | 's2' | string;
  teacherProfile?: PedagogicalTeacherProfile;
  settings?: PedagogicalSettings;
  officialHolidays?: Array<{ name?: string; start: string; end: string }>;
  teacherLeaves?: Array<{ type?: string; startDate: string; endDate: string }>;
  [key: string]: unknown;
}

export interface PedagogicalStoreSnapshot {
  version: number;
  updatedAt: number;
  currentClass: string;
  currentSemester: string;
  classNames: string[];
  totalStudents: number;
  teacherName: string;
  academicYear: string;
  db: PedagogicalDatabase;
}

const listeners = new Set<() => void>();
let storeVersion = 1;
let cachedSnapshot: PedagogicalStoreSnapshot | null = null;
let bridgeInitialized = false;

function readWindowDb(): PedagogicalDatabase {
  if (typeof window === 'undefined') {
    return { classes: {} };
  }
  const win = window as unknown as { db?: PedagogicalDatabase };
  if (win.db && typeof win.db === 'object') {
    if (!win.db.classes || typeof win.db.classes !== 'object') {
      win.db.classes = {};
    }
    return win.db;
  }
  return { classes: {} };
}

export function extractClassStudents(
  clsData: PedagogicalClassData | PedagogicalStudent[] | undefined | null,
): PedagogicalStudent[] {
  if (!clsData) return [];
  if (Array.isArray(clsData)) return clsData;
  if (Array.isArray(clsData.students)) return clsData.students;
  return [];
}

function computeSnapshot(): PedagogicalStoreSnapshot {
  const db = readWindowDb();
  const classesObj = db.classes && typeof db.classes === 'object' ? db.classes : {};
  const classNames = Object.keys(classesObj);
  let totalStudents = 0;

  for (let i = 0; i < classNames.length; i++) {
    const cls = classesObj[classNames[i]];
    totalStudents += extractClassStudents(cls).length;
  }

  return {
    version: storeVersion,
    updatedAt: Date.now(),
    currentClass: String(db.currentClass || classNames[0] || ''),
    currentSemester: String(db.currentSemester || 's1'),
    classNames,
    totalStudents,
    teacherName: String(db.teacherProfile?.name || 'الأستاذ(ة)'),
    academicYear: String(
      db.teacherProfile?.academicYear ||
      ((new Date().getMonth() + 1) >= 9
        ? `${new Date().getFullYear()}/${new Date().getFullYear() + 1}`
        : `${new Date().getFullYear() - 1}/${new Date().getFullYear()}`)
    ),
    db,
  };
}

export function getPedagogicalSnapshot(): PedagogicalStoreSnapshot {
  if (!cachedSnapshot) {
    cachedSnapshot = computeSnapshot();
  }
  return cachedSnapshot;
}

export function subscribePedagogicalStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifyPedagogicalStateChange(): void {
  storeVersion += 1;
  cachedSnapshot = computeSnapshot();
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.warn('PedagogicalStore listener error:', err);
    }
  });
}

export function updatePedagogicalState(
  mutator: (db: PedagogicalDatabase) => void,
  actionLabel = 'تحديث حالة المنظومة البيداغوجية',
): PedagogicalDatabase {
  const db = readWindowDb();
  mutator(db);

  if (typeof window !== 'undefined') {
    const win = window as unknown as {
      db?: PedagogicalDatabase;
      saveDB?: () => void;
    };
    win.db = db;
    if (typeof win.saveDB === 'function') {
      win.saveDB();
    } else {
      notifyPedagogicalStateChange();
      window.dispatchEvent(new CustomEvent('dbUpdated'));
    }
  } else {
    notifyPedagogicalStateChange();
  }

  appendAuditLog({
    category: 'system_audit',
    actionTitle: actionLabel,
    newValue: `v${storeVersion}`,
  }).catch(() => {});
  return db;
}

export function usePedagogicalStore<T = PedagogicalStoreSnapshot>(
  selector?: (snapshot: PedagogicalStoreSnapshot) => T,
): T {
  const snapshot = useSyncExternalStore(
    subscribePedagogicalStore,
    getPedagogicalSnapshot,
    getPedagogicalSnapshot,
  );
  return selector ? selector(snapshot) : (snapshot as unknown as T);
}

export function getClientAuthHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const win = window as unknown as {
    __clientSessionToken?: string;
    __currentFirebaseIdToken?: string;
  };
  const headers: Record<string, string> = {};
  if (win.__clientSessionToken) {
    headers['X-Client-Session'] = win.__clientSessionToken;
  }
  if (win.__currentFirebaseIdToken) {
    headers['Authorization'] = `Bearer ${win.__currentFirebaseIdToken}`;
  }
  return headers;
}

export function authenticatedApiFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const headers = new Headers(init?.headers || {});
  const authHeaders = getClientAuthHeaders();
  Object.entries(authHeaders).forEach(([k, v]) => {
    if (!headers.has(k)) headers.set(k, v);
  });
  return window.fetch(input, { ...(init || {}), headers });
}

export interface PrecomputedStudentMetrics {
  id: string;
  name: string;
  massarCode: string;
  group: string;
  s1Average: number | null;
  s2Average: number | null;
  annualAverage: number | null;
  category: string;
}

export interface PrecomputedClassAnalytics {
  className: string;
  version: number;
  studentCount: number;
  evaluatedCount: number;
  classMean: number;
  passCount: number;
  passRate: number;
  strugglingCount: number;
  excellentCount: number;
  studentsMap: Record<string, PrecomputedStudentMetrics>;
}

const precomputedClassCache = new Map<string, PrecomputedClassAnalytics>();

export function resolveStudentSemesterGrades(
  db: PedagogicalDatabase,
  className: string,
  student: PedagogicalStudent,
  studentId: string,
  sem: 's1' | 's2',
): PedagogicalStudentGrades {
  const altId = student.massarCode || student.cne || '';
  const classGrades = db.grades && db.grades[className];
  const record =
    (classGrades && (classGrades[studentId] || (altId ? classGrades[altId] : undefined))) || {};
  const s1DirectMap = db.gradesS1 && db.gradesS1[className];
  const s2DirectMap = db.gradesS2 && db.gradesS2[className];
  const direct =
    sem === 's2'
      ? (s2DirectMap && (s2DirectMap[studentId] || (altId ? s2DirectMap[altId] : undefined))) || {}
      : (s1DirectMap && (s1DirectMap[studentId] || (altId ? s1DirectMap[altId] : undefined))) || {};
  const sub = (record && typeof record[sem] === 'object' && record[sem]) || {};
  const embedded = (student.grades && typeof student.grades[sem] === 'object' && student.grades[sem]) || {};

  const pick = (k: 'f1' | 'f2' | 'f3' | 'f4') => {
    if (sub[k] !== undefined && sub[k] !== null && sub[k] !== '') return sub[k];
    if (direct[k] !== undefined && direct[k] !== null && direct[k] !== '') return direct[k];
    if (sem === 's1' && record[k] !== undefined && record[k] !== null && record[k] !== '') return record[k];
    if (embedded[k] !== undefined && embedded[k] !== null && embedded[k] !== '') return embedded[k];
    return undefined;
  };

  return {
    f1: pick('f1'),
    f2: pick('f2'),
    f3: pick('f3'),
    f4: pick('f4'),
  };
}

function getExamKeysForClass(className: string): Array<'f1' | 'f2' | 'f3' | 'f4'> {
  if (typeof window !== 'undefined') {
    const fn = (window as unknown as { getExamsCountForClass?: (c: string) => number }).getExamsCountForClass;
    if (typeof fn === 'function') {
      const count = fn(className);
      if (count === 2) return ['f1', 'f2'];
      if (count === 4) return ['f1', 'f2', 'f3', 'f4'];
      if (count === 3) return ['f1', 'f2', 'f3'];
    }
  }
  return ['f1', 'f2', 'f3', 'f4'];
}

function computeAvgFromGradesObj(
  gradesObj: PedagogicalStudentGrades | undefined,
  allowedKeys: Array<'f1' | 'f2' | 'f3' | 'f4'> = ['f1', 'f2', 'f3', 'f4'],
): number | null {
  if (!gradesObj || typeof gradesObj !== 'object') return null;
  const vals: number[] = [];
  for (let i = 0; i < allowedKeys.length; i++) {
    const k = allowedKeys[i];
    const altKey = `exam${i + 1}`;
    const raw = gradesObj[k] !== undefined ? gradesObj[k] : gradesObj[altKey];
    if (raw !== undefined && raw !== null && raw !== '' && typeof raw !== 'boolean') {
      const n = typeof raw === 'number' ? raw : parseFloat(String(raw).replace(',', '.'));
      if (!Number.isNaN(n) && Number.isFinite(n) && n >= 0 && n <= 20) vals.push(n);
    }
  }
  if (vals.length === 0) return null;
  // المذكرة 142-08: المعدل الدوري = 100% من الفروض المحروسة (لا وزن للأنشطة المندمجة)
  return Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
}

/**
 * فهرس حسابي مسبق (Memoized Pre-Index) لمعدلات وإحصائيات القسم لمنع إعادة الحساب المكلف في اللوائح الكبرى
 */
export function getPrecomputedClassIndex(className?: string): PrecomputedClassAnalytics {
  const snap = getPedagogicalSnapshot();
  const targetClass = className || snap.currentClass || snap.classNames[0] || '';
  const cached = precomputedClassCache.get(targetClass);
  if (cached && cached.version === snap.version) {
    return cached;
  }

  const clsData = snap.db.classes?.[targetClass];
  const rawStudents = extractClassStudents(clsData);
  const examKeys = getExamKeysForClass(targetClass);

  const studentsMap: Record<string, PrecomputedStudentMetrics> = {};
  const activeAverages: number[] = [];
  const isS2 = snap.currentSemester === 's2';

  for (let i = 0; i < rawStudents.length; i++) {
    const st = rawStudents[i];
    if (!st) continue;
    const sid = String(st.id || st.massarCode || `idx_${i}`);
    const s1Grades = resolveStudentSemesterGrades(snap.db, targetClass, st, sid, 's1');
    const s2Grades = resolveStudentSemesterGrades(snap.db, targetClass, st, sid, 's2');
    const s1Avg = computeAvgFromGradesObj(s1Grades, examKeys);
    const s2Avg = computeAvgFromGradesObj(s2Grades, examKeys);
    const annualAvg =
      s1Avg !== null && s2Avg !== null
        ? Number(((s1Avg + s2Avg) / 2).toFixed(2))
        : (s1Avg ?? s2Avg);
    const activeAvg = isS2 ? (s2Avg ?? s1Avg) : (s1Avg ?? s2Avg);
    if (activeAvg !== null) activeAverages.push(activeAvg);

    const category =
      activeAvg === null
        ? 'empty'
        : activeAvg >= 14
          ? 'excellent'
          : activeAvg >= 12
            ? 'good'
            : activeAvg >= 10
              ? 'medium'
              : activeAvg >= 8
                ? 'warning'
                : 'struggling';

    studentsMap[sid] = {
      id: sid,
      name: String(st.name || ''),
      massarCode: String(st.massarCode || st.cne || ''),
      group: String(st.group || ''),
      s1Average: s1Avg,
      s2Average: s2Avg,
      annualAverage: annualAvg,
      category,
    };
  }

  const evaluatedCount = activeAverages.length;
  const sum = activeAverages.reduce((a, b) => a + b, 0);
  const classMean = evaluatedCount > 0 ? Number((sum / evaluatedCount).toFixed(2)) : 0;
  const passCount = activeAverages.filter((v) => v >= 10).length;
  const passRate = evaluatedCount > 0 ? Number(((passCount / evaluatedCount) * 100).toFixed(1)) : 0;
  const strugglingCount = activeAverages.filter((v) => v < 8).length;
  const excellentCount = activeAverages.filter((v) => v >= 14).length;

  const computed: PrecomputedClassAnalytics = {
    className: targetClass,
    version: snap.version,
    studentCount: rawStudents.length,
    evaluatedCount,
    classMean,
    passCount,
    passRate,
    strugglingCount,
    excellentCount,
    studentsMap,
  };

  precomputedClassCache.set(targetClass, computed);
  return computed;
}

export function getAllPrecomputedClassesIndex(): Record<string, PrecomputedClassAnalytics> {
  const snap = getPedagogicalSnapshot();
  const result: Record<string, PrecomputedClassAnalytics> = {};
  for (let i = 0; i < snap.classNames.length; i++) {
    const cName = snap.classNames[i];
    result[cName] = getPrecomputedClassIndex(cName);
  }
  return result;
}

/**
 * Synchronizes `window.db` / `window.saveDB` with the typed React store
 * and exposes `window.PedagogicalStore` and `window.authenticatedApiFetch`.
 */
export function initPedagogicalStoreBridge(): void {
  if (typeof window === 'undefined' || bridgeInitialized) return;
  bridgeInitialized = true;

  const win = window as unknown as {
    PedagogicalStore?: Record<string, unknown>;
    authenticatedApiFetch?: typeof authenticatedApiFetch;
    getClientAuthHeaders?: typeof getClientAuthHeaders;
    __clientSessionToken?: string;
    __currentFirebaseIdToken?: string;
  };

  if (!win.__clientSessionToken) {
    try {
      const existing = sessionStorage.getItem('prof_digital_client_session_v1');
      if (existing) {
        win.__clientSessionToken = existing;
      } else {
        const generated = `pd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem('prof_digital_client_session_v1', generated);
        win.__clientSessionToken = generated;
      }
    } catch {
      win.__clientSessionToken = `pd_${Date.now().toString(36)}`;
    }
  }

  window.addEventListener('dbUpdated', () => {
    notifyPedagogicalStateChange();
  });

  window.addEventListener('storage', (ev) => {
    if (!ev.key || ev.key.includes('math_') || ev.key.includes('db')) {
      notifyPedagogicalStateChange();
    }
  });

  win.getClientAuthHeaders = getClientAuthHeaders;
  win.authenticatedApiFetch = authenticatedApiFetch;
  win.PedagogicalStore = {
    getSnapshot: getPedagogicalSnapshot,
    subscribe: subscribePedagogicalStore,
    updateState: updatePedagogicalState,
    notifyChange: notifyPedagogicalStateChange,
    getClientAuthHeaders,
    authenticatedApiFetch,
    getPrecomputedClassIndex,
    getAllPrecomputedClassesIndex,
  };
}
