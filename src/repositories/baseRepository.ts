import type { DifficultyLevel, LanguageDirection, ThemePreference } from '../models';
import { ValidationError } from '../utils';

const VALID_DIFFICULTY_LEVELS: readonly DifficultyLevel[] = [
  'beginner',
  'elementary',
  'intermediate',
  'advanced',
];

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

export function buildCourseId(languageId: string, title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const safeLang = languageId.replace(/^lang-/, '').slice(0, 16);
  return `course-${safeLang}-${slug || 'untitled'}`;
}

export function assertDifficultyLevel(value: unknown): DifficultyLevel {
  if (
    typeof value === 'string' &&
    VALID_DIFFICULTY_LEVELS.includes(value as DifficultyLevel)
  ) {
    return value as DifficultyLevel;
  }
  throw new ValidationError(
    `Invalid difficulty level "${String(value)}". Expected one of: ${VALID_DIFFICULTY_LEVELS.join(', ')}.`,
    { fieldName: 'level', value },
  );
}

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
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
