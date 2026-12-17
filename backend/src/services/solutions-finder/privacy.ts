const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const URL_PATTERN = /\bhttps?:\/\/[^\s<>"']+/gi;
const AUTH = /\b(?:bearer|basic)\s+[A-Za-z0-9._~+/=-]{6,}/gi;
const SECRET_FIELD = /\b(?:password|passcode|secret|token|api[_-]?key|authorization)\s*[:=]\s*\S+/gi;
const LONG_DIGITS = /(?<![a-z0-9])(\+?\d[\d\s().-]{5,}\d)(?![a-z0-9])/gi;
const LONG_TOKEN = /\b(?=[A-Za-z0-9_-]{16,}\b)(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{16,}\b/g;
const HAS_LETTER = /[a-z]/i;

export function cleanPlainText(value: unknown, limit = 320): string {
  if (typeof value !== 'string') return '';
  const text = value
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text.slice(0, limit).trim();
}

export function redactPrivateText(value: unknown): string {
  if (typeof value !== 'string') return '';
  let text = value
    .replace(/<[^>]*>/g, ' ')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return '';
  text = text
    .replace(EMAIL, '[email]')
    .replace(URL_PATTERN, '[link]')
    .replace(AUTH, '[token]')
    .replace(SECRET_FIELD, '[secret]')
    .replace(LONG_TOKEN, '[token]')
    .replace(LONG_DIGITS, match => {
      const digits = match.replace(/\D/g, '');
      return digits.length >= 7 && !HAS_LETTER.test(match) ? '[number]' : match;
    });
  return text.replace(/\s+/g, ' ').trim();
}

export function safeImageUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const path = value.trim().replace(/^https?:\/\/[a-z0-9.-]+(?::\d+)?(?=\/uploads\/)/i, '');
  if (path.length <= 2048 && /^\/uploads\/[a-z0-9][a-z0-9 _&'(),.~-]*\.(?:jpe?g|png|webp|avif|gif)$/i.test(path)) {
    return '/uploads/' + encodeURIComponent(path.slice('/uploads/'.length));
  }
  const raw = path;
  if (!raw || raw.length > 2048) return null;
  if (/^(?:javascript|vbscript|data):/i.test(raw)) return null;
  if (raw.startsWith('/')) {
    if (raw.startsWith('//') || raw.includes('\\')) return null;
    if (/^\/p(?:\/|$)/i.test(raw)) return null;
    if (!/^\/(?:[a-z0-9][a-z0-9._~-]*)(?:\/[a-z0-9][a-z0-9._~-]*)*$/i.test(raw)) return null;
    return raw;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function safePublicPath(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 512) return false;
  if (!value.startsWith('/') || value.startsWith('//')) return false;
  if (value.includes('\\') || /[\u0000-\u001f\u007f?#]/.test(value)) return false;
  if (/^\/p(?:\/|$)/i.test(value)) return false;
  return /^\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/.test(value);
}

export function validProductSlug(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

export function validPositivePrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}
