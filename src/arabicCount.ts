/**
 * Arabic number agreement (العدد والمعدود) for a numeral followed by its noun.
 *   0, 3–10 → plural (3 تلاميذ) · 1 → singular · 2 → dual without the numeral (تلميذان) · 11+ → singular (15 تلميذ)
 * Non-integers keep the singular (4.5 ساعة).
 */
export const ARABIC_NOUNS = {
  student: ['تلميذ', 'تلميذان', 'تلاميذ'],
  hour: ['ساعة', 'ساعتان', 'ساعات'],
  session: ['حصة', 'حصتان', 'حصص'],
  lesson: ['درس', 'درسان', 'دروس'],
  axis: ['محور', 'محوران', 'محاور'],
  class: ['قسم', 'قسمان', 'أقسام'],
  exam: ['فرض', 'فرضان', 'فروض'],
  note: ['ملاحظة', 'ملاحظتان', 'ملاحظات'],
  day: ['يوم', 'يومان', 'أيام'],
  month: ['شهر', 'شهران', 'أشهر'],
  homework: ['واجب', 'واجبان', 'واجبات'],
  late: ['تأخر', 'تأخران', 'تأخرات'],
  minute: ['دقيقة', 'دقيقتان', 'دقائق'],
  time: ['مرة', 'مرتان', 'مرات'],
  case: ['حالة', 'حالتان', 'حالات'],
  milestone: ['محطة', 'محطتان', 'محطات'],
  resource: ['مورد', 'موردان', 'موارد'],
  record: ['سجل', 'سجلان', 'سجلات'],
  item: ['عنصر', 'عنصران', 'عناصر'],
  appointment: ['موعد', 'موعدان', 'مواعيد'],
  event: ['حدث', 'حدثان', 'أحداث'],
  learner: ['متعلم', 'متعلمان', 'متعلمين'],
  file: ['ملف', 'ملفان', 'ملفات'],
  alert: ['تنبيه', 'تنبيهان', 'تنبيهات'],
  certificate: ['شهادة', 'شهادتان', 'شواهد'],
  course: ['دورة', 'دورتان', 'دورات'],
  group: ['مجموعة', 'مجموعتان', 'مجموعات'],
} as const;

export type ArabicNounForms = readonly [string, string, string];

export function arabicNounFor(n: number | string, forms: ArabicNounForms): string {
  const v = Number(n);
  if (!Number.isFinite(v) || !Number.isInteger(v)) return forms[0];
  const a = Math.abs(v);
  if (a === 1) return forms[0];
  if (a === 2) return forms[1];
  if (a === 0 || (a >= 3 && a <= 10)) return forms[2];
  return forms[0];
}

export function arCount(n: number | string, forms: ArabicNounForms): string {
  const word = arabicNounFor(n, forms);
  return Math.abs(Number(n)) === 2 ? word : `${n} ${word}`;
}
