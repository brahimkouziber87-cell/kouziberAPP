import { GoogleGenAI } from '@google/genai';

/**
 * أدوات تهيئة Gemini ومعالجة مخرجات JSON (مستخرجة من server.ts — Sprint 4B Slice 2).
 */
export function getValidGeminiApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || typeof key !== 'string') return null;
  const trimmed = key.trim();
  if (
    trimmed === '' ||
    trimmed === 'MY_GEMINI_API_KEY' ||
    trimmed === 'undefined' ||
    trimmed === 'null' ||
    trimmed.startsWith('AQ.') ||
    trimmed.includes('.')
  ) {
    return null;
  }
  return trimmed;
}

export function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function parseAiJson<T = any>(raw: unknown): T | null {
  if (typeof raw !== 'string' || raw.trim().length === 0) return null;

  let text = raw.trim();
  text = text
    .replace(/^\uFEFF/, '')
    .replace(/^```(?:json|javascript|js)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const candidates: string[] = [text];
  const firstBracket = text.search(/[{\[]/);
  if (firstBracket > 0) candidates.push(text.slice(firstBracket));
  const lastBracket = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
  if (firstBracket >= 0 && lastBracket > firstBracket) {
    candidates.push(text.slice(firstBracket, lastBracket + 1));
  }

  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate) as T;
    } catch {
      // Try next candidate shape.
    }
  }
  return null;
}
