import {
  DATABASE_TABLES,
  DEFAULT_LANGUAGES,
  DEFAULT_USER_SETTINGS,
  DEVELOPMENT_SAMPLE_COURSES,
  DEVELOPMENT_SAMPLE_LESSONS,
  DEVELOPMENT_SAMPLE_VOCABULARY,
} from '../constants';
import { runInTransaction } from './connection';
import type { DatabaseClient } from './types';

export interface SeedOptions {
  readonly includeSampleData?: boolean;
}

/**
 * Seeds essential production defaults (languages and singleton user_settings row) idempotently.
 * Uses INSERT OR IGNORE so existing user changes are never overwritten.
 */
export async function seedProductionDefaults(db: DatabaseClient): Promise<void> {
  const now = new Date().toISOString();

  await runInTransaction(
    db,
    async () => {
      for (const language of DEFAULT_LANGUAGES) {
        await db.runAsync(
          `INSERT OR IGNORE INTO ${DATABASE_TABLES.languages} (
            id, code, name, native_name, flag_emoji, direction, description,
            is_active, sort_order, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          language.id,
          language.code,
          language.name,
          language.nativeName,
          language.flagEmoji,
          language.direction,
          language.description,
          language.isActive ? 1 : 0,
          language.sortOrder,
          now,
          now,
        );
      }

      await db.runAsync(
        `INSERT OR IGNORE INTO ${DATABASE_TABLES.userSettings} (
          id, selected_language_id, daily_goal_minutes, preferred_difficulty,
          reminder_enabled, notifications_enabled, sound_effects_enabled,
          theme_preference, text_scale_preference, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        DEFAULT_USER_SETTINGS.id,
        DEFAULT_USER_SETTINGS.selectedLanguageId,
        DEFAULT_USER_SETTINGS.dailyGoalMinutes,
        DEFAULT_USER_SETTINGS.preferredDifficulty,
        DEFAULT_USER_SETTINGS.reminderEnabled ? 1 : 0,
        DEFAULT_USER_SETTINGS.notificationsEnabled ? 1 : 0,
        DEFAULT_USER_SETTINGS.soundEffectsEnabled ? 1 : 0,
        DEFAULT_USER_SETTINGS.themePreference,
        DEFAULT_USER_SETTINGS.textScalePreference,
        now,
      );
    },
    'Seed production defaults',
  );
}

/**
 * Seeds realistic development sample courses across languages and difficulty levels.
 * Kept separate from production defaults; idempotent via INSERT OR IGNORE.
 */
export async function seedDevelopmentCourses(db: DatabaseClient): Promise<void> {
  const now = new Date().toISOString();

  await runInTransaction(
    db,
    async () => {
      for (const course of DEVELOPMENT_SAMPLE_COURSES) {
        await db.runAsync(
          `INSERT OR IGNORE INTO ${DATABASE_TABLES.courses} (
            id, language_id, title, description, level, estimated_minutes,
            is_published, is_active, sort_order, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          course.id,
          course.languageId,
          course.title,
          course.description,
          course.level,
          course.estimatedMinutes,
          course.isPublished ? 1 : 0,
          course.isActive ? 1 : 0,
          course.sortOrder,
          now,
          now,
        );
      }
    },
    'Seed development courses',
  );
}

/**
 * Seeds realistic development sample lessons linked to starter courses.
 * Idempotent via INSERT OR IGNORE so user modifications are preserved.
 */
export async function seedDevelopmentLessons(db: DatabaseClient): Promise<void> {
  const now = new Date().toISOString();

  await runInTransaction(
    db,
    async () => {
      for (const lesson of DEVELOPMENT_SAMPLE_LESSONS) {
        await db.runAsync(
          `INSERT OR IGNORE INTO ${DATABASE_TABLES.lessons} (
            id, course_id, title, summary, content, lesson_type, lesson_number,
            difficulty_level, estimated_minutes, is_published, sort_order,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          lesson.id,
          lesson.courseId,
          lesson.title,
          lesson.description,
          lesson.content,
          lesson.lessonType,
          lesson.lessonNumber,
          lesson.level,
          lesson.estimatedMinutes,
          lesson.isPublished ? 1 : 0,
          lesson.sortOrder,
          now,
          now,
        );
      }
    },
    'Seed development lessons',
  );
}

/**
 * Seeds realistic development vocabulary entries linked to starter languages and lessons.
 * Idempotent via INSERT OR IGNORE so user edits are preserved.
 */
export async function seedDevelopmentVocabulary(db: DatabaseClient): Promise<void> {
  const now = new Date().toISOString();

  await runInTransaction(
    db,
    async () => {
      for (const item of DEVELOPMENT_SAMPLE_VOCABULARY) {
        await db.runAsync(
          `INSERT OR IGNORE INTO ${DATABASE_TABLES.vocabulary} (
            id, language_id, lesson_id, term, translation, pronunciation,
            part_of_speech, example_sentence, example_translation,
            difficulty_score, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          item.id,
          item.languageId,
          item.lessonId,
          item.term,
          item.translation,
          item.pronunciation,
          item.partOfSpeech,
          item.exampleSentence,
          item.exampleTranslation,
          item.difficultyScore,
          now,
          now,
        );
      }
    },
    'Seed development vocabulary',
  );
}

export async function seedDefaultData(
  db: DatabaseClient,
  options: SeedOptions = {},
): Promise<void> {
  await seedProductionDefaults(db);

  if (options.includeSampleData ?? true) {
    await seedDevelopmentCourses(db);
    await seedDevelopmentLessons(db);
    await seedDevelopmentVocabulary(db);
  }
}
