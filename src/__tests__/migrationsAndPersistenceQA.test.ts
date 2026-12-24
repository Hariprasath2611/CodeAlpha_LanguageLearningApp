import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { DATABASE_CONFIG, REQUIRED_DATABASE_TABLES } from '../constants';
import {
  MIGRATIONS,
  getAppliedMigrations,
  getCurrentSchemaVersion,
  getLatestMigrationVersion,
  initializeDatabase,
  runMigrations,
  verifyDatabaseInitialization,
  type DatabaseClient,
  type DatabaseMigration,
} from '../database';
import {
  SqliteCourseRepository,
  SqliteLanguageRepository,
  SqliteLearningProgressRepository,
  SqliteLessonRepository,
  SqliteUserSettingsRepository,
  SqliteVocabularyProgressRepository,
  SqliteVocabularyRepository,
} from '../repositories';
import { DatabaseError, classifySqliteError } from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('Database migrations and persistence QA', () => {
  let db: DatabaseClient;

  beforeEach(() => {
    db = createNodeSqliteClient(':memory:');
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('keeps DATABASE_CONFIG.schemaVersion aligned with MIGRATIONS and initializes idempotently', async () => {
    expect(getLatestMigrationVersion(MIGRATIONS)).toBe(DATABASE_CONFIG.schemaVersion);

    const first = await initializeDatabase({ client: db });
    const second = await initializeDatabase({ client: db });

    for (const report of [first.health, second.health]) {
      expect(report.initialized).toBe(true);
      expect(report.schemaVersion).toBe(DATABASE_CONFIG.schemaVersion);
      expect(report.targetSchemaVersion).toBe(DATABASE_CONFIG.schemaVersion);
      expect(report.foreignKeysEnabled).toBe(true);
      expect(report.integrityOk).toBe(true);
      expect(report.missingTables).toEqual([]);
      expect(report.appliedMigrations).toHaveLength(MIGRATIONS.length);
      for (const table of REQUIRED_DATABASE_TABLES) {
        expect(report.tables).toContain(table);
      }
    }

    const migrationResult = await runMigrations(db, MIGRATIONS);
    expect(migrationResult).toEqual({
      previousVersion: DATABASE_CONFIG.schemaVersion,
      currentVersion: DATABASE_CONFIG.schemaVersion,
      appliedCount: 0,
    });
  });

  it('upgrades incrementally v1 -> v2 -> v3 -> v4 -> v5 -> v6 preserving user data at every step', async () => {
    await db.execAsync('PRAGMA foreign_keys = ON;');
    const now = '2026-12-20T10:00:00.000Z';

    // Step 1: v1
    await runMigrations(
      db,
      MIGRATIONS.filter((m) => m.version <= 1),
    );
    expect(await getCurrentSchemaVersion(db)).toBe(1);

    await db.runAsync(
      `INSERT INTO languages (id, code, name, native_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      'lang-es',
      'es',
      'Spanish',
      'Español',
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO courses (id, language_id, title, description, level, estimated_minutes, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      'course-qa-1',
      'lang-es',
      'QA Spanish Foundations',
      'Created at v1',
      'beginner',
      60,
      1,
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO lessons (id, course_id, title, summary, content, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      'lesson-qa-1',
      'course-qa-1',
      'QA Greetings',
      'Summary at v1',
      'Hola means hello',
      0,
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO vocabulary (id, language_id, lesson_id, term, translation, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      'vocab-qa-1',
      'lang-es',
      'lesson-qa-1',
      'Hola',
      'Hello',
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO user_settings (id, selected_language_id, daily_goal_minutes, theme_preference, updated_at)
       VALUES (1, 'lang-es', 20, 'dark', ?);`,
      now,
    );

    // Step 2..6: apply one migration version at a time
    for (let target = 2; target <= DATABASE_CONFIG.schemaVersion; target += 1) {
      const subset = MIGRATIONS.filter((m) => m.version <= target);
      const summary = await runMigrations(db, subset);
      expect(summary.previousVersion).toBe(target - 1);
      expect(summary.currentVersion).toBe(target);
      expect(summary.appliedCount).toBe(1);
      expect(await getCurrentSchemaVersion(db)).toBe(target);
      expect((await getAppliedMigrations(db)).map((m) => m.version)).toEqual(
        Array.from({ length: target }, (_, index) => index + 1),
      );
    }

    // Verify original rows survived every incremental migration
    const course = await new SqliteCourseRepository(db).getCourseById('course-qa-1');
    expect(course?.title).toBe('QA Spanish Foundations');
    expect(course?.isActive).toBe(true);

    const lesson = await new SqliteLessonRepository(db).getLessonById('lesson-qa-1');
    expect(lesson?.title).toBe('QA Greetings');
    expect(lesson?.lessonNumber).toBe(1);
    expect(lesson?.isPublished).toBe(true);

    const vocab = await new SqliteVocabularyRepository(db).getVocabularyById('vocab-qa-1');
    expect(vocab?.term).toBe('Hola');

    const settings = await new SqliteUserSettingsRepository(db).getSettings();
    expect(settings.selectedLanguageId).toBe('lang-es');
    expect(settings.dailyGoalMinutes).toBe(20);
    expect(settings.themePreference).toBe('dark');
    expect(settings.preferredDifficulty).toBe('beginner');
    expect(settings.reminderEnabled).toBe(false);
    expect(settings.textScalePreference).toBe('normal');

    const health = await verifyDatabaseInitialization(db);
    expect(health.initialized).toBe(true);
  });

  it('persists domain data across multiple file-backed database reopens', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'day21-db-reopen-'));
    const dbPath = path.join(tempDir, 'reopen.db');

    try {
      // Session 1: initialize and save language + lesson completion
      const s1 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: s1 });
      await new SqliteUserSettingsRepository(s1).updateSettings({
        selectedLanguageId: 'lang-es',
        dailyGoalMinutes: 30,
        themePreference: 'dark',
        preferredDifficulty: 'intermediate',
        reminderEnabled: true,
        textScalePreference: 'large',
      });
      await new SqliteLearningProgressRepository(s1).upsert({
        languageId: 'lang-es',
        courseId: 'course-es-foundations',
        lessonId: 'lesson-es-1-greetings',
        status: 'completed',
        timeSpentSeconds: 95,
      });
      await s1.closeAsync();

      // Session 2: reopen, verify Session 1 writes, record flashcard review
      const s2 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: s2 });
      const s2Settings = await new SqliteUserSettingsRepository(s2).getSettings();
      expect(s2Settings.selectedLanguageId).toBe('lang-es');
      expect(s2Settings.dailyGoalMinutes).toBe(30);
      expect(s2Settings.preferredDifficulty).toBe('intermediate');
      expect(s2Settings.reminderEnabled).toBe(true);
      expect(s2Settings.textScalePreference).toBe('large');

      await new SqliteVocabularyProgressRepository(s2).recordReview({
        vocabularyId: 'vocab-es-hola',
        status: 'known',
      });
      await s2.closeAsync();

      // Session 3: reopen again and verify everything remains intact
      const s3 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: s3 });
      const lang = await new SqliteLanguageRepository(s3).getById('lang-es');
      expect(lang?.code).toBe('es');

      const lessonProg = await new SqliteLearningProgressRepository(s3).getByLesson(
        'course-es-foundations',
        'lesson-es-1-greetings',
      );
      expect(lessonProg?.status).toBe('completed');
      expect(lessonProg?.timeSpentSeconds).toBe(95);

      const vocabProg = await new SqliteVocabularyProgressRepository(s3).getByVocabularyId(
        'vocab-es-hola',
      );
      expect(vocabProg?.status).toBe('known');
      expect(vocabProg?.reviewCount).toBe(1);

      const health = await verifyDatabaseInitialization(s3);
      expect(health.initialized).toBe(true);
      await s3.closeAsync();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('rolls back both user_version and schema_migrations record when a migration fails', async () => {
    await initializeDatabase({ client: db });

    const failingMigrations: readonly DatabaseMigration[] = [
      ...MIGRATIONS,
      {
        version: 7,
        name: 'qa_failing_migration',
        async up(client) {
          await client.execAsync('CREATE TABLE qa_temp_rollback (id TEXT PRIMARY KEY);');
          await client.execAsync('THIS IS INVALID SQL;');
        },
      },
    ];

    await expect(runMigrations(db, failingMigrations)).rejects.toMatchObject({
      code: 'MIGRATION_ERROR',
    });

    expect(await getCurrentSchemaVersion(db)).toBe(DATABASE_CONFIG.schemaVersion);
    const applied = await getAppliedMigrations(db);
    expect(applied.map((m) => m.version)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(applied.some((m) => m.name === 'qa_failing_migration')).toBe(false);

    const tempTable = await db.getFirstAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'qa_temp_rollback';",
    );
    expect(tempTable).toBeNull();
  });

  it('enforces foreign-key constraints across all child tables', async () => {
    await initializeDatabase({ client: db });
    const now = '2026-12-24T12:00:00.000Z';

    const invalidInserts: { sql: string; params: string[] }[] = [
      {
        sql: `INSERT INTO courses (id, language_id, title, level, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?);`,
        params: ['c-bad', 'no-lang', 'Bad Course', 'beginner', now, now],
      },
      {
        sql: `INSERT INTO lessons (id, course_id, title, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?);`,
        params: ['l-bad', 'no-course', 'Bad Lesson', now, now],
      },
      {
        sql: `INSERT INTO vocabulary (id, language_id, term, translation, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?);`,
        params: ['v-bad', 'no-lang', 'Term', 'Translation', now, now],
      },
      {
        sql: `INSERT INTO quizzes (id, course_id, title, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?);`,
        params: ['q-bad', 'no-course', 'Bad Quiz', now, now],
      },
      {
        sql: `INSERT INTO quiz_questions (id, quiz_id, question_type, prompt, options_json, correct_answer, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        params: [
          'qq-bad',
          'no-quiz',
          'multiple_choice',
          'Prompt',
          '["A","B"]',
          'A',
          now,
          now,
        ],
      },
      {
        sql: `INSERT INTO learning_progress (id, language_id, course_id, lesson_id, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?);`,
        params: [
          'lp-bad',
          'lang-es',
          'course-es-foundations',
          'no-lesson',
          'completed',
          now,
          now,
        ],
      },
      {
        sql: `INSERT INTO vocabulary_progress (vocabulary_id, status, review_count, last_reviewed_at, created_at, updated_at)
              VALUES (?, ?, 1, ?, ?, ?);`,
        params: ['no-vocab', 'known', now, now, now],
      },
      {
        sql: `UPDATE user_settings SET selected_language_id = ? WHERE id = 1;`,
        params: ['no-lang'],
      },
    ];

    for (const testCase of invalidInserts) {
      await expect(db.runAsync(testCase.sql, ...testCase.params)).rejects.toThrow(
        /FOREIGN KEY/i,
      );
    }
  });

  it('detects disabled foreign keys and missing tables during health verification', async () => {
    await initializeDatabase({ client: db });

    await db.execAsync('PRAGMA foreign_keys = OFF;');
    const fkOffReport = await verifyDatabaseInitialization(db);
    expect(fkOffReport.initialized).toBe(false);
    expect(fkOffReport.foreignKeysEnabled).toBe(false);

    await db.execAsync('PRAGMA foreign_keys = ON;');
    await db.execAsync('DROP TABLE vocabulary_progress;');
    const missingTableReport = await verifyDatabaseInitialization(db);
    expect(missingTableReport.initialized).toBe(false);
    expect(missingTableReport.missingTables).toContain('vocabulary_progress');
  });

  it('classifies closed-database operations as DatabaseError', async () => {
    const tempDb = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: tempDb });
    await tempDb.closeAsync();

    try {
      await tempDb.getFirstAsync('SELECT 1;');
      throw new Error('Expected closed database query to fail');
    } catch (error) {
      const classified = classifySqliteError(error, 'Closed DB check');
      expect(classified).toBeInstanceOf(DatabaseError);
      expect(classified.message).toContain('Closed DB check');
    }
  });
});
