import type { LanguageDirection, ThemePreference } from '../models';
import { ValidationError } from '../utils';

export function toBoolean(value: number | boolean): boolean {
  return value === 1 || value === true;
}

export function toSqliteBoolean(value: boolean): 0 | 1 {
  return value ? 1 : 0;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function buildLanguageId(normalizedCode: string): string {
  return `lang-${normalizedCode}`;
}

export function assertLanguageDirection(value: unknown): LanguageDirection {
  if (value === 'ltr' || value === 'rtl') {
    return value;
  }
  throw new ValidationError(`Invalid language direction "${String(value)}". Expected "ltr" or "rtl".`, {
    fieldName: 'direction',
    value,
  });
}

export function assertThemePreference(value: unknown): ThemePreference {
  if (value === 'system' || value === 'light' || value === 'dark') {
    return value;
  }
  throw new ValidationError(
    `Invalid theme preference "${String(value)}". Expected "system", "light", or "dark".`,
    { fieldName: 'themePreference', value },
  );
}
