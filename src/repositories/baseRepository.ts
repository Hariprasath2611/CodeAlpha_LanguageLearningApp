import type {
  DifficultyLevel,
  LanguageDirection,
  LessonType,
  ThemePreference,
} from '../models';
import { ValidationError } from '../utils';

const VALID_DIFFICULTY_LEVELS: readonly DifficultyLevel[] = [
  'beginner',
  'elementary',
  'intermediate',
  'advanced',
];

const VALID_LESSON_TYPES: readonly LessonType[] = [
  'vocabulary',
  'grammar',
  'reading',
  'listening',
  'conversation',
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

export function buildLessonId(courseId: string, title: string): string {
  const slug = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const safeCourse = courseId.replace(/^course-/, '').slice(0, 20);
  return `lesson-${safeCourse}-${slug || 'untitled'}`;
}

export function assertLessonType(value: unknown): LessonType {
  if (typeof value === 'string' && VALID_LESSON_TYPES.includes(value as LessonType)) {
    return value as LessonType;
  }
  throw new ValidationError(
    `Invalid lesson type "${String(value)}". Expected one of: ${VALID_LESSON_TYPES.join(', ')}.`,
    { fieldName: 'lessonType', value },
  );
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
