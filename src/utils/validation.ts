import { ValidationError } from './errors';

const LANGUAGE_CODE_PATTERN = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/;
const ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;

export function normalizeString(value: string): string {
  return value.trim();
}

export function normalizeLanguageCode(code: string): string {
  return code.trim().toLowerCase();
}

export function assertNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string') {
    throw new ValidationError(`${fieldName} must be a string.`, { fieldName });
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new ValidationError(`${fieldName} cannot be empty.`, { fieldName });
  }
  return trimmed;
}

export function assertValidId(value: unknown, fieldName = 'id'): string {
  const trimmed = assertNonEmptyString(value, fieldName);
  if (!ID_PATTERN.test(trimmed)) {
    throw new ValidationError(
      `${fieldName} must contain only letters, numbers, hyphens, or underscores (max 64 characters).`,
      { fieldName, value: trimmed },
    );
  }
  return trimmed;
}

export function assertValidLanguageCode(value: unknown): string {
  const raw = assertNonEmptyString(value, 'code');
  const normalized = normalizeLanguageCode(raw);
  if (!LANGUAGE_CODE_PATTERN.test(normalized)) {
    throw new ValidationError(
      `Invalid language code "${raw}". Expected an ISO/BCP-47 code such as "en", "es", or "pt-br".`,
      { fieldName: 'code', value: raw },
    );
  }
  return normalized;
}

export function assertNonNegativeInteger(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${fieldName} must be a non-negative integer.`, {
      fieldName,
      value,
    });
  }
  return value;
}

export function assertPositiveInteger(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new ValidationError(`${fieldName} must be a positive integer.`, {
      fieldName,
      value,
    });
  }
  return value;
}

export function isIsoDateString(value: unknown): value is string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return false;
  }
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp);
}
