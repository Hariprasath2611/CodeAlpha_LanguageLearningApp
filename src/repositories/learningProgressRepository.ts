import { DATABASE_TABLES } from '../constants';
import { runInTransaction, type DatabaseClient } from '../database';
import type {
  LanguageProgressSummary,
  LearningProgress,
  ProgressStatus,
  UpsertLearningProgressInput,
} from '../models';
import {
  ValidationError,
  assertNonNegativeInteger,
  assertValidId,
  classifySqliteError,
} from '../utils';
import { nowIso } from './baseRepository';
import type { LearningProgressRepository } from './contracts';

const VALID_PROGRESS_STATUSES: readonly ProgressStatus[] = [
  'not_started',
  'in_progress',
  'completed',
];

interface LearningProgressRow {
  id: string;
  language_id: string;
  course_id: string;
  lesson_id: string | null;
  quiz_id: string | null;
  status: ProgressStatus;
  score: number | null;
  attempts: number;
  time_spent_seconds: number;
  last_studied_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

const PROGRESS_COLUMNS = `
  id, language_id, course_id, lesson_id, quiz_id, status, score,
  attempts, time_spent_seconds, last_studied_at, completed_at,
  created_at, updated_at
`;

function assertProgressStatus(value: unknown): ProgressStatus {
  if (typeof value === 'string' && VALID_PROGRESS_STATUSES.includes(value as ProgressStatus)) {
    return value as ProgressStatus;
  }
  throw new ValidationError(
    `Invalid progress status "${String(value)}". Expected one of: ${VALID_PROGRESS_STATUSES.join(', ')}.`,
    { fieldName: 'status', value },
  );
}

function buildLessonProgressId(courseId: string, lessonId: string): string {
  const safeCourse = courseId.replace(/^course-/, '').slice(0, 20);
  const safeLesson = lessonId.replace(/^lesson-/, '').slice(0, 32);
  return `prog-${safeCourse}-${safeLesson}`.slice(0, 64);
}

function mapProgressRow(row: LearningProgressRow): LearningProgress {
  return {
    id: row.id,
    languageId: row.language_id,
    courseId: row.course_id,
    lessonId: row.lesson_id,
    quizId: row.quiz_id,
    status: row.status,
    score: row.score,
    attempts: row.attempts,
    timeSpentSeconds: row.time_spent_seconds,
    lastStudiedAt: row.last_studied_at,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SqliteLearningProgressRepository implements LearningProgressRepository {
  constructor(private readonly db: DatabaseClient) {}

  async getByLanguageId(languageId: string): Promise<LearningProgress[]> {
    const validLanguageId = assertValidId(languageId, 'languageId');
    try {
      const rows = await this.db.getAllAsync<LearningProgressRow>(
        `SELECT ${PROGRESS_COLUMNS}
         FROM ${DATABASE_TABLES.learningProgress}
         WHERE language_id = ?
         ORDER BY updated_at DESC;`,
        validLanguageId,
      );
      return rows.map(mapProgressRow);
    } catch (error) {
      throw classifySqliteError(error, `Failed to load progress for language "${validLanguageId}"`);
    }
  }

  async getByCourseId(courseId: string): Promise<LearningProgress[]> {
    const validCourseId = assertValidId(courseId, 'courseId');
    try {
      const rows = await this.db.getAllAsync<LearningProgressRow>(
        `SELECT ${PROGRESS_COLUMNS}
         FROM ${DATABASE_TABLES.learningProgress}
         WHERE course_id = ?
         ORDER BY updated_at DESC;`,
        validCourseId,
      );
      return rows.map(mapProgressRow);
    } catch (error) {
      throw classifySqliteError(error, `Failed to load progress for course "${validCourseId}"`);
    }
  }

  async getByLesson(courseId: string, lessonId: string): Promise<LearningProgress | null> {
    const validCourseId = assertValidId(courseId, 'courseId');
    const validLessonId = assertValidId(lessonId, 'lessonId');
    try {
      const row = await this.db.getFirstAsync<LearningProgressRow>(
        `SELECT ${PROGRESS_COLUMNS}
         FROM ${DATABASE_TABLES.learningProgress}
         WHERE course_id = ? AND lesson_id = ? AND quiz_id IS NULL;`,
        validCourseId,
        validLessonId,
      );
      return row ? mapProgressRow(row) : null;
    } catch (error) {
      throw classifySqliteError(
        error,
        `Failed to load progress for lesson "${validLessonId}" in course "${validCourseId}"`,
      );
    }
  }

  async upsert(input: UpsertLearningProgressInput): Promise<LearningProgress> {
    const languageId = assertValidId(input.languageId, 'languageId');
    const courseId = assertValidId(input.courseId, 'courseId');
    const lessonId =
      input.lessonId !== undefined && input.lessonId !== null
        ? assertValidId(input.lessonId, 'lessonId')
        : null;
    const quizId =
      input.quizId !== undefined && input.quizId !== null
        ? assertValidId(input.quizId, 'quizId')
        : null;
    const status = assertProgressStatus(input.status);
    const score = input.score !== undefined ? input.score : null;

    if (score !== null && (typeof score !== 'number' || score < 0 || score > 100)) {
      throw new ValidationError('score must be a number between 0 and 100 or null.', {
        fieldName: 'score',
        value: score,
      });
    }

    const attempts =
      input.attempts !== undefined
        ? assertNonNegativeInteger(input.attempts, 'attempts')
        : 0;
    const timeSpentSeconds =
      input.timeSpentSeconds !== undefined
        ? assertNonNegativeInteger(input.timeSpentSeconds, 'timeSpentSeconds')
        : 0;
    const timestamp = nowIso();
    const lastStudiedAt =
      input.lastStudiedAt !== undefined ? input.lastStudiedAt : timestamp;
    const completedAt =
      input.completedAt !== undefined
        ? input.completedAt
        : status === 'completed'
          ? timestamp
          : null;

    const existing =
      lessonId !== null && quizId === null
        ? await this.getByLesson(courseId, lessonId)
        : quizId !== null
          ? await this.getByQuiz(courseId, quizId)
          : null;

    const id =
      existing?.id ??
      (input.id !== undefined
        ? assertValidId(input.id, 'id')
        : lessonId !== null
          ? buildLessonProgressId(courseId, lessonId)
          : `prog-${courseId.replace(/^course-/, '')}-${Date.now()}`.slice(0, 64));

    try {
      await runInTransaction(
        this.db,
        async () => {
          if (existing) {
            await this.db.runAsync(
              `UPDATE ${DATABASE_TABLES.learningProgress}
               SET language_id = ?,
                   status = ?,
                   score = ?,
                   attempts = ?,
                   time_spent_seconds = ?,
                   last_studied_at = ?,
                   completed_at = ?,
                   updated_at = ?
               WHERE id = ?;`,
              languageId,
              status,
              score,
              attempts,
              timeSpentSeconds,
              lastStudiedAt,
              completedAt,
              timestamp,
              existing.id,
            );
          } else {
            await this.db.runAsync(
              `INSERT INTO ${DATABASE_TABLES.learningProgress} (
                id, language_id, course_id, lesson_id, quiz_id, status, score,
                attempts, time_spent_seconds, last_studied_at, completed_at,
                created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
              id,
              languageId,
              courseId,
              lessonId,
              quizId,
              status,
              score,
              attempts,
              timeSpentSeconds,
              lastStudiedAt,
              completedAt,
              timestamp,
              timestamp,
            );
          }
        },
        'Upsert learning progress',
      );
    } catch (error) {
      throw classifySqliteError(error, 'Failed to save learning progress');
    }

    const row = await this.db.getFirstAsync<LearningProgressRow>(
      `SELECT ${PROGRESS_COLUMNS} FROM ${DATABASE_TABLES.learningProgress} WHERE id = ?;`,
      id,
    );
    if (!row) {
      throw classifySqliteError(
        new Error(`Saved learning progress "${id}" could not be retrieved.`),
        'Upsert learning progress',
      );
    }
    return mapProgressRow(row);
  }

  async getLanguageSummary(languageId: string): Promise<LanguageProgressSummary> {
    const validLanguageId = assertValidId(languageId, 'languageId');

    try {
      const courseTotals = await this.db.getFirstAsync<{ total: number }>(
        `SELECT COUNT(*) AS total
         FROM ${DATABASE_TABLES.courses}
         WHERE language_id = ? AND is_active = 1;`,
        validLanguageId,
      );

      const lessonTotals = await this.db.getFirstAsync<{ total: number }>(
        `SELECT COUNT(*) AS total
         FROM ${DATABASE_TABLES.lessons} l
         INNER JOIN ${DATABASE_TABLES.courses} c ON c.id = l.course_id
         WHERE c.language_id = ? AND c.is_active = 1 AND l.is_published = 1;`,
        validLanguageId,
      );

      const completedLessonsRow = await this.db.getFirstAsync<{ completed: number }>(
        `SELECT COUNT(*) AS completed
         FROM ${DATABASE_TABLES.learningProgress}
         WHERE language_id = ? AND lesson_id IS NOT NULL AND quiz_id IS NULL AND status = 'completed';`,
        validLanguageId,
      );

      const completedCoursesRow = await this.db.getFirstAsync<{ completed: number }>(
        `SELECT COUNT(*) AS completed
         FROM ${DATABASE_TABLES.courses} c
         WHERE c.language_id = ?
           AND c.is_active = 1
           AND EXISTS (
             SELECT 1 FROM ${DATABASE_TABLES.lessons} l
             WHERE l.course_id = c.id AND l.is_published = 1
           )
           AND NOT EXISTS (
             SELECT 1 FROM ${DATABASE_TABLES.lessons} l
             LEFT JOIN ${DATABASE_TABLES.learningProgress} lp
               ON lp.course_id = l.course_id AND lp.lesson_id = l.id AND lp.quiz_id IS NULL
             WHERE l.course_id = c.id AND l.is_published = 1 AND COALESCE(lp.status, 'not_started') != 'completed'
           );`,
        validLanguageId,
      );

      const statsRow = await this.db.getFirstAsync<{
        avg_score: number | null;
        total_time: number | null;
      }>(
        `SELECT
           AVG(CASE WHEN quiz_id IS NOT NULL AND score IS NOT NULL THEN score END) AS avg_score,
           COALESCE(SUM(time_spent_seconds), 0) AS total_time
         FROM ${DATABASE_TABLES.learningProgress}
         WHERE language_id = ?;`,
        validLanguageId,
      );

      return {
        languageId: validLanguageId,
        totalCourses: courseTotals?.total ?? 0,
        completedCourses: completedCoursesRow?.completed ?? 0,
        totalLessons: lessonTotals?.total ?? 0,
        completedLessons: completedLessonsRow?.completed ?? 0,
        averageQuizScore: statsRow?.avg_score ?? null,
        totalTimeSpentSeconds: statsRow?.total_time ?? 0,
      };
    } catch (error) {
      throw classifySqliteError(
        error,
        `Failed to compute progress summary for language "${validLanguageId}"`,
      );
    }
  }

  private async getByQuiz(courseId: string, quizId: string): Promise<LearningProgress | null> {
    const row = await this.db.getFirstAsync<LearningProgressRow>(
      `SELECT ${PROGRESS_COLUMNS}
       FROM ${DATABASE_TABLES.learningProgress}
       WHERE course_id = ? AND quiz_id = ?;`,
      courseId,
      quizId,
    );
    return row ? mapProgressRow(row) : null;
  }
}
