import {
  DEFAULT_LANGUAGES,
  DEVELOPMENT_SAMPLE_COURSES,
  DEVELOPMENT_SAMPLE_LESSONS,
  DEVELOPMENT_SAMPLE_VOCABULARY,
  REQUIRED_DATABASE_TABLES,
} from '../constants';
import {
  MIGRATIONS,
  getAppliedMigrations,
  getCurrentSchemaVersion,
  initializeDatabase,
  runInTransaction,
  runMigrations,
  verifyDatabaseInitialization,
  type DatabaseClient,
  type DatabaseMigration,
} from '../database';
import { DatabaseError } from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('SQLite Database Architecture', () => {
  let db: DatabaseClient;

  beforeEach(() => {
    db = createNodeSqliteClient(':memory:');
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('initializes all required tables, foreign keys, schema version, and integrity check', async () => {
    const { health } = await initializeDatabase({ client: db });

    expect(health.initialized).toBe(true);
    expect(health.schemaVersion).toBe(6);
    expect(health.targetSchemaVersion).toBe(6);
    expect(health.foreignKeysEnabled).toBe(true);
    expect(health.integrityOk).toBe(true);
    expect(health.missingTables).toEqual([]);
    for (const table of REQUIRED_DATABASE_TABLES) {
      expect(health.tables).toContain(table);
    }
    expect(health.appliedMigrations).toHaveLength(6);
    expect(health.appliedMigrations.map((m) => m.name)).toEqual([
      'initial_learning_schema',
      'add_course_active_status_and_indexes',
      'add_lesson_metadata_and_indexes',
      'add_vocabulary_indexes',
      'add_vocabulary_progress',
      'add_user_preferences_and_accessibility',
    ]);
  });

  it('creates expected indexes including v2 course, v3 lesson, v4 vocabulary, and v5 progress indexes', async () => {
    await initializeDatabase({ client: db });

    const rows = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND name LIKE 'idx_%' ORDER BY name ASC;",
    );
    const indexNames = rows.map((row) => row.name);

    expect(indexNames).toEqual(
      expect.arrayContaining([
        'idx_languages_active_sort',
        'idx_courses_language_sort',
        'idx_courses_active_level_sort',
        'idx_courses_language_title_unique',
        'idx_lessons_course_sort',
        'idx_lessons_course_number',
        'idx_lessons_course_title_unique',
        'idx_vocabulary_language_lesson',
        'idx_vocabulary_term',
        'idx_vocabulary_language_term_unique',
        'idx_vocabulary_pos_difficulty',
        'idx_vocabulary_progress_status',
        'idx_quizzes_course_lesson',
        'idx_quiz_questions_quiz_sort',
        'idx_learning_progress_language_status',
        'idx_learning_progress_course_lesson',
        'idx_learning_progress_quiz',
        'idx_learning_progress_unique_lesson',
        'idx_learning_progress_unique_quiz',
        'idx_user_settings_selected_language',
      ]),
    );
  });

  it('seeds default languages, settings, sample courses, and lessons idempotently', async () => {
    await initializeDatabase({ client: db });
    await initializeDatabase({ client: db });

    const languageCount = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM languages;',
    );
    const courseCount = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM courses;',
    );
    const lessonCount = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM lessons;',
    );
    const vocabularyCount = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM vocabulary;',
    );
    const settingsCount = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM user_settings;',
    );

    expect(languageCount?.count).toBe(DEFAULT_LANGUAGES.length);
    expect(courseCount?.count).toBe(DEVELOPMENT_SAMPLE_COURSES.length);
    expect(lessonCount?.count).toBe(DEVELOPMENT_SAMPLE_LESSONS.length);
    expect(vocabularyCount?.count).toBe(DEVELOPMENT_SAMPLE_VOCABULARY.length);
    expect(settingsCount?.count).toBe(1);
  });

  it('migrates an existing v1 database with course, lesson, vocabulary, and settings rows to v6 without data loss', async () => {
    const v1Only = MIGRATIONS.filter((migration) => migration.version === 1);
    await db.execAsync('PRAGMA foreign_keys = ON;');
    await runMigrations(db, v1Only);

    const now = new Date().toISOString();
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
      `INSERT INTO courses (id, language_id, title, description, level, estimated_minutes, is_published, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      'course-legacy-1',
      'lang-es',
      'Legacy Spanish Course',
      'Created on schema v1',
      'beginner',
      90,
      1,
      1,
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO lessons (id, course_id, title, summary, content, lesson_type, estimated_minutes, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      'lesson-legacy-1',
      'course-legacy-1',
      'Legacy Greetings',
      'Created on schema v1',
      'Hola!',
      'vocabulary',
      15,
      0,
      now,
      now,
    );

    await db.runAsync(
      `INSERT INTO vocabulary (id, language_id, lesson_id, term, translation, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      'vocab-legacy-1',
      'lang-es',
      'lesson-legacy-1',
      'Hola',
      'Hello',
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO user_settings (id, selected_language_id, daily_goal_minutes, theme_preference, updated_at)
       VALUES (1, 'lang-es', 25, 'dark', ?);`,
      now,
    );

    const result = await runMigrations(db, MIGRATIONS);
    expect(result.previousVersion).toBe(1);
    expect(result.currentVersion).toBe(6);
    expect(result.appliedCount).toBe(5);

    const migratedCourse = await db.getFirstAsync<{
      id: string;
      title: string;
      is_active: number;
    }>('SELECT id, title, is_active FROM courses WHERE id = ?;', 'course-legacy-1');
    expect(migratedCourse).toEqual({
      id: 'course-legacy-1',
      title: 'Legacy Spanish Course',
      is_active: 1,
    });

    const migratedLesson = await db.getFirstAsync<{
      id: string;
      title: string;
      lesson_number: number;
      difficulty_level: string;
      is_published: number;
    }>(
      'SELECT id, title, lesson_number, difficulty_level, is_published FROM lessons WHERE id = ?;',
      'lesson-legacy-1',
    );
    expect(migratedLesson).toEqual({
      id: 'lesson-legacy-1',
      title: 'Legacy Greetings',
      lesson_number: 1,
      difficulty_level: 'beginner',
      is_published: 1,
    });
    const migratedVocab = await db.getFirstAsync<{
      id: string;
      term: string;
      translation: string;
    }>('SELECT id, term, translation FROM vocabulary WHERE id = ?;', 'vocab-legacy-1');
    expect(migratedVocab).toEqual({
      id: 'vocab-legacy-1',
      term: 'Hola',
      translation: 'Hello',
    });

    const vpTable = await db.getFirstAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'vocabulary_progress';",
    );
    expect(vpTable?.name).toBe('vocabulary_progress');

    const migratedSettings = await db.getFirstAsync<{
      daily_goal_minutes: number;
      theme_preference: string;
      preferred_difficulty: string;
      reminder_enabled: number;
      text_scale_preference: string;
    }>(
      `SELECT daily_goal_minutes, theme_preference, preferred_difficulty,
              reminder_enabled, text_scale_preference
       FROM user_settings WHERE id = 1;`,
    );
    expect(migratedSettings).toEqual({
      daily_goal_minutes: 25,
      theme_preference: 'dark',
      preferred_difficulty: 'beginner',
      reminder_enabled: 0,
      text_scale_preference: 'normal',
    });
  });

  it('upgrades a v4 database to v6 preserving all existing vocabulary rows', async () => {
    const throughV4 = MIGRATIONS.filter((migration) => migration.version <= 4);
    await db.execAsync('PRAGMA foreign_keys = ON;');
    await runMigrations(db, throughV4);

    const now = new Date().toISOString();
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
      `INSERT INTO vocabulary (id, language_id, term, translation, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      'vocab-v4',
      'lang-es',
      'Gracias',
      'Thank you',
      now,
      now,
    );

    const result = await runMigrations(db, MIGRATIONS);
    expect(result.previousVersion).toBe(4);
    expect(result.currentVersion).toBe(6);
    expect(result.appliedCount).toBe(2);

    const row = await db.getFirstAsync<{ id: string; term: string }>(
      'SELECT id, term FROM vocabulary WHERE id = ?;',
      'vocab-v4',
    );
    expect(row).toEqual({ id: 'vocab-v4', term: 'Gracias' });
  });

  it('applies forward migrations in order and records version history', async () => {
    await initializeDatabase({ client: db });

    const customMigrations: readonly DatabaseMigration[] = [
      ...MIGRATIONS,
      {
        version: 7,
        name: 'add_language_region_note',
        async up(client) {
          await client.execAsync('ALTER TABLE languages ADD COLUMN region_note TEXT;');
        },
      },
    ];

    const summary = await runMigrations(db, customMigrations);
    expect(summary.previousVersion).toBe(6);
    expect(summary.currentVersion).toBe(7);
    expect(summary.appliedCount).toBe(1);

    const applied = await getAppliedMigrations(db);
    expect(applied.map((item) => item.version)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(await getCurrentSchemaVersion(db)).toBe(7);
  });

  it('rolls back a failing migration cleanly without advancing schema version', async () => {
    await initializeDatabase({ client: db });

    const brokenMigrations: readonly DatabaseMigration[] = [
      ...MIGRATIONS,
      {
        version: 7,
        name: 'broken_migration',
        async up(client) {
          await client.execAsync('CREATE TABLE temp_should_rollback (id TEXT PRIMARY KEY);');
          await client.execAsync('INVALID SQL STATEMENT;');
        },
      },
    ];

    await expect(runMigrations(db, brokenMigrations)).rejects.toMatchObject({
      code: 'MIGRATION_ERROR',
    });

    expect(await getCurrentSchemaVersion(db)).toBe(6);
    const table = await db.getFirstAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'temp_should_rollback';",
    );
    expect(table).toBeNull();
  });

  it('rejects unsupported downgrade when database version exceeds known migrations', async () => {
    await initializeDatabase({ client: db });
    await db.execAsync('PRAGMA user_version = 9;');

    await expect(runMigrations(db, MIGRATIONS)).rejects.toBeInstanceOf(DatabaseError);
  });

  it('enforces duplicate migration version guard', async () => {
    const duplicateMigrations: readonly DatabaseMigration[] = [
      ...MIGRATIONS,
      {
        version: 1,
        name: 'duplicate_v1',
        async up() {
          // no-op
        },
      },
    ];

    await expect(runMigrations(db, duplicateMigrations)).rejects.toMatchObject({
      code: 'MIGRATION_ERROR',
    });
  });

  it('enforces foreign-key constraints across domain tables', async () => {
    await initializeDatabase({ client: db });
    const now = new Date().toISOString();

    await expect(
      db.runAsync(
        `INSERT INTO courses (id, language_id, title, level, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?);`,
        'course-bad',
        'lang-missing',
        'Invalid Course',
        'beginner',
        now,
        now,
      ),
    ).rejects.toThrow(/FOREIGN KEY/i);

    await expect(
      db.runAsync(
        `INSERT INTO lessons (id, course_id, title, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?);`,
        'lesson-bad',
        'course-missing',
        'Invalid Lesson',
        now,
        now,
      ),
    ).rejects.toThrow(/FOREIGN KEY/i);

    await expect(
      db.runAsync(
        `UPDATE user_settings SET selected_language_id = ? WHERE id = 1;`,
        'lang-does-not-exist',
      ),
    ).rejects.toThrow(/FOREIGN KEY/i);
  });

  it('cascades deletes from language and nulls optional lesson/settings references', async () => {
    await initializeDatabase({ client: db, includeSampleData: false });
    const now = new Date().toISOString();

    await db.runAsync('UPDATE user_settings SET selected_language_id = ? WHERE id = 1;', 'lang-es');
    await db.runAsync(
      `INSERT INTO courses (id, language_id, title, level, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      'course-es-1',
      'lang-es',
      'Spanish Basics',
      'beginner',
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO lessons (id, course_id, title, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?);`,
      'lesson-es-1',
      'course-es-1',
      'Greetings',
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO vocabulary (id, language_id, lesson_id, term, translation, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      'vocab-1',
      'lang-es',
      'lesson-es-1',
      'Hola',
      'Hello',
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO quizzes (id, course_id, lesson_id, title, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?);`,
      'quiz-1',
      'course-es-1',
      'lesson-es-1',
      'Greetings Quiz',
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO quiz_questions (id, quiz_id, question_type, prompt, options_json, correct_answer, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      'q-1',
      'quiz-1',
      'multiple_choice',
      'Translate Hola',
      JSON.stringify(['Hello', 'Goodbye']),
      'Hello',
      now,
      now,
    );
    await db.runAsync(
      `INSERT INTO learning_progress (id, language_id, course_id, lesson_id, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?);`,
      'prog-1',
      'lang-es',
      'course-es-1',
      'lesson-es-1',
      'completed',
      now,
      now,
    );

    await db.runAsync('DELETE FROM lessons WHERE id = ?;', 'lesson-es-1');
    const vocabAfterLessonDelete = await db.getFirstAsync<{ lesson_id: string | null }>(
      'SELECT lesson_id FROM vocabulary WHERE id = ?;',
      'vocab-1',
    );
    const quizAfterLessonDelete = await db.getFirstAsync<{ lesson_id: string | null }>(
      'SELECT lesson_id FROM quizzes WHERE id = ?;',
      'quiz-1',
    );
    expect(vocabAfterLessonDelete?.lesson_id).toBeNull();
    expect(quizAfterLessonDelete?.lesson_id).toBeNull();

    await db.runAsync('DELETE FROM languages WHERE id = ?;', 'lang-es');
    const remainingCourses = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM courses;',
    );
    const remainingVocab = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM vocabulary;',
    );
    const remainingQuestions = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) AS count FROM quiz_questions;',
    );
    const settingsRow = await db.getFirstAsync<{ selected_language_id: string | null }>(
      'SELECT selected_language_id FROM user_settings WHERE id = 1;',
    );

    expect(remainingCourses?.count).toBe(0);
    expect(remainingVocab?.count).toBe(0);
    expect(remainingQuestions?.count).toBe(0);
    expect(settingsRow?.selected_language_id).toBeNull();
  });

  it('enforces CHECK constraints on domain tables', async () => {
    await initializeDatabase({ client: db });
    const now = new Date().toISOString();

    await expect(
      db.runAsync(
        `INSERT INTO languages (id, code, name, native_name, direction, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?);`,
        'lang-invalid',
        'xx',
        'Invalid',
        'Invalid',
        'diagonal',
        now,
        now,
      ),
    ).rejects.toThrow(/CHECK/i);

    await expect(
      db.runAsync(`INSERT INTO user_settings (id, updated_at) VALUES (2, ?);`, now),
    ).rejects.toThrow(/CHECK/i);
  });

  it('rolls back transactional writes when an error occurs mid-transaction', async () => {
    await initializeDatabase({ client: db });
    const now = new Date().toISOString();

    await expect(
      runInTransaction(
        db,
        async () => {
          await db.runAsync(
            `INSERT INTO languages (id, code, name, native_name, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?);`,
            'lang-it',
            'it',
            'Italian',
            'Italiano',
            now,
            now,
          );
          throw new Error('Simulated mid-transaction failure');
        },
        'Test rollback transaction',
      ),
    ).rejects.toBeInstanceOf(DatabaseError);

    const row = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM languages WHERE id = ?;',
      'lang-it',
    );
    expect(row).toBeNull();
  });

  it('reports missing tables during verification', async () => {
    await initializeDatabase({ client: db });
    await db.execAsync('DROP TABLE quiz_questions;');

    const health = await verifyDatabaseInitialization(db);
    expect(health.initialized).toBe(false);
    expect(health.missingTables).toContain('quiz_questions');
  });
});
