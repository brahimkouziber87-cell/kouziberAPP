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
