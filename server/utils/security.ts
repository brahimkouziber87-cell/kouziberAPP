import crypto from 'crypto';

/**
 * أدوات الأمان والترميز المشتركة للخادم (مستخرجة من server.ts — Sprint 4B Slice 1).
 */
export const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  // Allow AI Studio preview embedding only; any other site (other google.com pages included) may not frame the app.
  'Content-Security-Policy': "frame-ancestors 'self' https://aistudio.google.com https://*.aistudio.google.com",
  // Required so Google Identity & Firebase Auth cross-origin flows receive the app origin referrer.
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), camera=(self), microphone=(self)',
  // Required so Firebase/Google sign-in popups keep a working opener reference.
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
};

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
