import crypto from 'crypto';

/**
 * أدوات الأمان والترميز المشتركة للخادم (مستخرجة من server.ts — Sprint 4B Slice 1).
 */
export function escapeHtmlServer(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Constant-time comparison for two hex digests. */
export function safeEqualHex(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/** Validates a Host value so it can be embedded in a generated URL. */
export function sanitizeHost(rawHost: string | undefined, fallback: string): string {
  if (!rawHost) return fallback;
  const value = rawHost.split(',')[0].trim();
  return /^[a-zA-Z0-9.\-]+(:\d{1,5})?$/.test(value) ? value : fallback;
}
