import type {
  DifficultyLevel,
  LanguageDirection,
  LessonType,
  PartOfSpeech,
  TextScalePreference,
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

const VALID_PARTS_OF_SPEECH: readonly PartOfSpeech[] = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'phrase',
  'pronoun',
  'preposition',
  'conjunction',
  'interjection',
  'number',
  'other',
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

export function buildVocabularyId(languageId: string, term: string): string {
  const slug = term
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const safeLang = languageId.replace(/^lang-/, '').slice(0, 12);
  return `vocab-${safeLang}-${slug || 'entry'}`;
}

export function assertPartOfSpeech(value: unknown): PartOfSpeech {
  if (typeof value === 'string' && VALID_PARTS_OF_SPEECH.includes(value as PartOfSpeech)) {
    return value as PartOfSpeech;
  }
  throw new ValidationError(
    `Invalid part of speech "${String(value)}". Expected one of: ${VALID_PARTS_OF_SPEECH.join(', ')}.`,
    { fieldName: 'partOfSpeech', value },
  );
}

export function assertDifficultyScore(value: unknown): number {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5) {
    return value;
  }
  throw new ValidationError('difficultyScore must be an integer between 1 and 5.', {
    fieldName: 'difficultyScore',
    value,
  });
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

export function assertTextScalePreference(value: unknown): TextScalePreference {
  if (value === 'small' || value === 'normal' || value === 'large') {
    return value;
  }
  throw new ValidationError(
    `Invalid text scale preference "${String(value)}". Expected "small", "normal", or "large".`,
    { fieldName: 'textScalePreference', value },
  );
}
