export const DATABASE_CONFIG = {
  name: 'codealpha_language_learning.db',
  schemaVersion: 5,
  settingsRowId: 1,
} as const;

export const DATABASE_TABLES = {
  schemaMigrations: 'schema_migrations',
  languages: 'languages',
  courses: 'courses',
  lessons: 'lessons',
  vocabulary: 'vocabulary',
  vocabularyProgress: 'vocabulary_progress',
  quizzes: 'quizzes',
  quizQuestions: 'quiz_questions',
  learningProgress: 'learning_progress',
  userSettings: 'user_settings',
} as const;

export const REQUIRED_DATABASE_TABLES: readonly string[] = [
  DATABASE_TABLES.schemaMigrations,
  DATABASE_TABLES.languages,
  DATABASE_TABLES.courses,
  DATABASE_TABLES.lessons,
  DATABASE_TABLES.vocabulary,
  DATABASE_TABLES.vocabularyProgress,
  DATABASE_TABLES.quizzes,
  DATABASE_TABLES.quizQuestions,
  DATABASE_TABLES.learningProgress,
  DATABASE_TABLES.userSettings,
];

export type DatabaseTableName =
  (typeof DATABASE_TABLES)[keyof typeof DATABASE_TABLES];
