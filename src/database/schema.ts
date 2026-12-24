import { DATABASE_CONFIG, DATABASE_TABLES } from '../constants';

export const CREATE_SCHEMA_MIGRATIONS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.schemaMigrations} (
  version INTEGER PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);
`;

export const CREATE_V1_TABLES_SQL = `
CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.languages} (
  id TEXT PRIMARY KEY NOT NULL,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  native_name TEXT NOT NULL,
  flag_emoji TEXT NOT NULL DEFAULT '',
  direction TEXT NOT NULL DEFAULT 'ltr' CHECK (direction IN ('ltr', 'rtl')),
  description TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.courses} (
  id TEXT PRIMARY KEY NOT NULL,
  language_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL CHECK (level IN ('beginner', 'elementary', 'intermediate', 'advanced')),
  estimated_minutes INTEGER NOT NULL DEFAULT 0 CHECK (estimated_minutes >= 0),
  is_published INTEGER NOT NULL DEFAULT 0 CHECK (is_published IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (language_id) REFERENCES ${DATABASE_TABLES.languages}(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.lessons} (
  id TEXT PRIMARY KEY NOT NULL,
  course_id TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  content TEXT,
  lesson_type TEXT NOT NULL DEFAULT 'vocabulary'
    CHECK (lesson_type IN ('vocabulary', 'grammar', 'reading', 'listening', 'conversation')),
  estimated_minutes INTEGER NOT NULL DEFAULT 0 CHECK (estimated_minutes >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (course_id) REFERENCES ${DATABASE_TABLES.courses}(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.vocabulary} (
  id TEXT PRIMARY KEY NOT NULL,
  language_id TEXT NOT NULL,
  lesson_id TEXT,
  term TEXT NOT NULL,
  translation TEXT NOT NULL,
  pronunciation TEXT,
  part_of_speech TEXT CHECK (
    part_of_speech IS NULL OR part_of_speech IN (
      'noun', 'verb', 'adjective', 'adverb', 'phrase',
      'pronoun', 'preposition', 'conjunction', 'interjection', 'number', 'other'
    )
  ),
  example_sentence TEXT,
  example_translation TEXT,
  difficulty_score INTEGER NOT NULL DEFAULT 1 CHECK (difficulty_score BETWEEN 1 AND 5),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (language_id) REFERENCES ${DATABASE_TABLES.languages}(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES ${DATABASE_TABLES.lessons}(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.quizzes} (
  id TEXT PRIMARY KEY NOT NULL,
  course_id TEXT NOT NULL,
  lesson_id TEXT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  passing_score INTEGER NOT NULL DEFAULT 70 CHECK (passing_score BETWEEN 0 AND 100),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (course_id) REFERENCES ${DATABASE_TABLES.courses}(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES ${DATABASE_TABLES.lessons}(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.quizQuestions} (
  id TEXT PRIMARY KEY NOT NULL,
  quiz_id TEXT NOT NULL,
  question_type TEXT NOT NULL
    CHECK (question_type IN ('multiple_choice', 'translation', 'fill_blank', 'matching')),
  prompt TEXT NOT NULL,
  options_json TEXT NOT NULL DEFAULT '[]',
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  points INTEGER NOT NULL DEFAULT 1 CHECK (points > 0),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (quiz_id) REFERENCES ${DATABASE_TABLES.quizzes}(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.learningProgress} (
  id TEXT PRIMARY KEY NOT NULL,
  language_id TEXT NOT NULL,
  course_id TEXT NOT NULL,
  lesson_id TEXT,
  quiz_id TEXT,
  status TEXT NOT NULL DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'in_progress', 'completed')),
  score INTEGER CHECK (score IS NULL OR (score BETWEEN 0 AND 100)),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  time_spent_seconds INTEGER NOT NULL DEFAULT 0 CHECK (time_spent_seconds >= 0),
  last_studied_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (language_id) REFERENCES ${DATABASE_TABLES.languages}(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES ${DATABASE_TABLES.courses}(id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES ${DATABASE_TABLES.lessons}(id) ON DELETE CASCADE,
  FOREIGN KEY (quiz_id) REFERENCES ${DATABASE_TABLES.quizzes}(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.userSettings} (
  id INTEGER PRIMARY KEY NOT NULL CHECK (id = ${DATABASE_CONFIG.settingsRowId}),
  selected_language_id TEXT,
  daily_goal_minutes INTEGER NOT NULL DEFAULT 15 CHECK (daily_goal_minutes BETWEEN 1 AND 480),
  notifications_enabled INTEGER NOT NULL DEFAULT 1 CHECK (notifications_enabled IN (0, 1)),
  sound_effects_enabled INTEGER NOT NULL DEFAULT 1 CHECK (sound_effects_enabled IN (0, 1)),
  theme_preference TEXT NOT NULL DEFAULT 'system'
    CHECK (theme_preference IN ('system', 'light', 'dark')),
  updated_at TEXT NOT NULL,
  FOREIGN KEY (selected_language_id) REFERENCES ${DATABASE_TABLES.languages}(id) ON DELETE SET NULL
);
`;

export const CREATE_V1_INDEXES_SQL = `
CREATE INDEX IF NOT EXISTS idx_languages_active_sort
  ON ${DATABASE_TABLES.languages} (is_active, sort_order);

CREATE INDEX IF NOT EXISTS idx_courses_language_sort
  ON ${DATABASE_TABLES.courses} (language_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_lessons_course_sort
  ON ${DATABASE_TABLES.lessons} (course_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_vocabulary_language_lesson
  ON ${DATABASE_TABLES.vocabulary} (language_id, lesson_id);

CREATE INDEX IF NOT EXISTS idx_vocabulary_term
  ON ${DATABASE_TABLES.vocabulary} (language_id, term);

CREATE INDEX IF NOT EXISTS idx_quizzes_course_lesson
  ON ${DATABASE_TABLES.quizzes} (course_id, lesson_id);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz_sort
  ON ${DATABASE_TABLES.quizQuestions} (quiz_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_learning_progress_language_status
  ON ${DATABASE_TABLES.learningProgress} (language_id, status);

CREATE INDEX IF NOT EXISTS idx_learning_progress_course_lesson
  ON ${DATABASE_TABLES.learningProgress} (course_id, lesson_id);

CREATE INDEX IF NOT EXISTS idx_learning_progress_quiz
  ON ${DATABASE_TABLES.learningProgress} (quiz_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_progress_unique_lesson
  ON ${DATABASE_TABLES.learningProgress} (course_id, lesson_id)
  WHERE lesson_id IS NOT NULL AND quiz_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_learning_progress_unique_quiz
  ON ${DATABASE_TABLES.learningProgress} (course_id, quiz_id)
  WHERE quiz_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_user_settings_selected_language
  ON ${DATABASE_TABLES.userSettings} (selected_language_id);
`;

export const MIGRATE_V2_COURSES_SQL = `
ALTER TABLE ${DATABASE_TABLES.courses}
  ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1));

CREATE INDEX IF NOT EXISTS idx_courses_active_level_sort
  ON ${DATABASE_TABLES.courses} (is_active, level, sort_order);

CREATE UNIQUE INDEX IF NOT EXISTS idx_courses_language_title_unique
  ON ${DATABASE_TABLES.courses} (language_id, title COLLATE NOCASE);
`;

export const MIGRATE_V3_LESSONS_SQL = `
ALTER TABLE ${DATABASE_TABLES.lessons}
  ADD COLUMN lesson_number INTEGER NOT NULL DEFAULT 1 CHECK (lesson_number >= 1);

ALTER TABLE ${DATABASE_TABLES.lessons}
  ADD COLUMN difficulty_level TEXT NOT NULL DEFAULT 'beginner'
  CHECK (difficulty_level IN ('beginner', 'elementary', 'intermediate', 'advanced'));

ALTER TABLE ${DATABASE_TABLES.lessons}
  ADD COLUMN is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1));

CREATE INDEX IF NOT EXISTS idx_lessons_course_number
  ON ${DATABASE_TABLES.lessons} (course_id, lesson_number, sort_order);

CREATE UNIQUE INDEX IF NOT EXISTS idx_lessons_course_title_unique
  ON ${DATABASE_TABLES.lessons} (course_id, title COLLATE NOCASE);
`;

export const MIGRATE_V4_VOCABULARY_SQL = `
CREATE UNIQUE INDEX IF NOT EXISTS idx_vocabulary_language_term_unique
  ON ${DATABASE_TABLES.vocabulary} (language_id, term COLLATE NOCASE);

CREATE INDEX IF NOT EXISTS idx_vocabulary_pos_difficulty
  ON ${DATABASE_TABLES.vocabulary} (language_id, part_of_speech, difficulty_score);
`;

export const MIGRATE_V5_VOCABULARY_PROGRESS_SQL = `
CREATE TABLE IF NOT EXISTS ${DATABASE_TABLES.vocabularyProgress} (
  vocabulary_id TEXT PRIMARY KEY NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('known', 'practice_again')),
  review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  last_reviewed_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (vocabulary_id) REFERENCES ${DATABASE_TABLES.vocabulary}(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_vocabulary_progress_status
  ON ${DATABASE_TABLES.vocabularyProgress} (status, last_reviewed_at);
`;

export const MIGRATE_V6_USER_PREFERENCES_SQL = `
ALTER TABLE ${DATABASE_TABLES.userSettings}
  ADD COLUMN preferred_difficulty TEXT NOT NULL DEFAULT 'beginner'
  CHECK (preferred_difficulty IN ('beginner', 'elementary', 'intermediate', 'advanced'));

ALTER TABLE ${DATABASE_TABLES.userSettings}
  ADD COLUMN reminder_enabled INTEGER NOT NULL DEFAULT 0 CHECK (reminder_enabled IN (0, 1));

ALTER TABLE ${DATABASE_TABLES.userSettings}
  ADD COLUMN text_scale_preference TEXT NOT NULL DEFAULT 'normal'
  CHECK (text_scale_preference IN ('small', 'normal', 'large'));
`;
