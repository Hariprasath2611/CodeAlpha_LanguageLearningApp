import { DATABASE_TABLES } from '../constants';
import { runInTransaction, type DatabaseClient, type SQLBindValue } from '../database';
import type {
  PartOfSpeech,
  RecordVocabularyReviewInput,
  VocabularyProgress,
  VocabularyProgressStatus,
  VocabularyProgressSummary,
} from '../models';
import {
  ValidationError,
  assertValidId,
  classifySqliteError,
  isIsoDateString,
} from '../utils';
import { assertPartOfSpeech, nowIso } from './baseRepository';
import type { VocabularyProgressRepository } from './contracts';

const VALID_REVIEW_STATUSES: readonly VocabularyProgressStatus[] = [
  'known',
  'practice_again',
];

interface VocabularyProgressRow {
  vocabulary_id: string;
  status: VocabularyProgressStatus;
  review_count: number;
  last_reviewed_at: string;
  created_at: string;
  updated_at: string;
}

const PROGRESS_COLUMNS = `
  vp.vocabulary_id, vp.status, vp.review_count,
  vp.last_reviewed_at, vp.created_at, vp.updated_at
`;

function assertReviewStatus(value: unknown): VocabularyProgressStatus {
  if (typeof value === 'string' && VALID_REVIEW_STATUSES.includes(value as VocabularyProgressStatus)) {
    return value as VocabularyProgressStatus;
  }
  throw new ValidationError(
    `Invalid vocabulary progress status "${String(value)}". Expected "known" or "practice_again".`,
    { fieldName: 'status', value },
  );
}

function mapRow(row: VocabularyProgressRow): VocabularyProgress {
  return {
    vocabularyId: row.vocabulary_id,
    status: row.status,
    reviewCount: row.review_count,
    lastReviewedAt: row.last_reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SqliteVocabularyProgressRepository implements VocabularyProgressRepository {
  constructor(private readonly db: DatabaseClient) {}

  async getByVocabularyId(vocabularyId: string): Promise<VocabularyProgress | null> {
    if (typeof vocabularyId !== 'string' || vocabularyId.trim().length === 0) {
      return null;
    }

    try {
      const row = await this.db.getFirstAsync<VocabularyProgressRow>(
        `SELECT ${PROGRESS_COLUMNS}
         FROM ${DATABASE_TABLES.vocabularyProgress} vp
         WHERE vp.vocabulary_id = ?;`,
        vocabularyId.trim(),
      );
      return row ? mapRow(row) : null;
    } catch (error) {
      throw classifySqliteError(
        error,
        `Failed to load vocabulary progress for "${vocabularyId}"`,
      );
    }
  }

  async getByLanguageId(languageId: string): Promise<VocabularyProgress[]> {
    const validLanguageId = assertValidId(languageId, 'languageId');
    try {
      const rows = await this.db.getAllAsync<VocabularyProgressRow>(
        `SELECT ${PROGRESS_COLUMNS}
         FROM ${DATABASE_TABLES.vocabularyProgress} vp
         INNER JOIN ${DATABASE_TABLES.vocabulary} v ON v.id = vp.vocabulary_id
         WHERE v.language_id = ?
         ORDER BY vp.last_reviewed_at DESC;`,
        validLanguageId,
      );
      return rows.map(mapRow);
    } catch (error) {
      throw classifySqliteError(
        error,
        `Failed to load vocabulary progress for language "${validLanguageId}"`,
      );
    }
  }

  async getByLessonId(lessonId: string): Promise<VocabularyProgress[]> {
    const validLessonId = assertValidId(lessonId, 'lessonId');
    try {
      const rows = await this.db.getAllAsync<VocabularyProgressRow>(
        `SELECT ${PROGRESS_COLUMNS}
         FROM ${DATABASE_TABLES.vocabularyProgress} vp
         INNER JOIN ${DATABASE_TABLES.vocabulary} v ON v.id = vp.vocabulary_id
         WHERE v.lesson_id = ?
         ORDER BY vp.last_reviewed_at DESC;`,
        validLessonId,
      );
      return rows.map(mapRow);
    } catch (error) {
      throw classifySqliteError(
        error,
        `Failed to load vocabulary progress for lesson "${validLessonId}"`,
      );
    }
  }

  async getByCourseId(courseId: string): Promise<VocabularyProgress[]> {
    const validCourseId = assertValidId(courseId, 'courseId');
    try {
      const rows = await this.db.getAllAsync<VocabularyProgressRow>(
        `SELECT ${PROGRESS_COLUMNS}
         FROM ${DATABASE_TABLES.vocabularyProgress} vp
         INNER JOIN ${DATABASE_TABLES.vocabulary} v ON v.id = vp.vocabulary_id
         INNER JOIN ${DATABASE_TABLES.lessons} l ON l.id = v.lesson_id
         WHERE l.course_id = ?
         ORDER BY vp.last_reviewed_at DESC;`,
        validCourseId,
      );
      return rows.map(mapRow);
    } catch (error) {
      throw classifySqliteError(
        error,
        `Failed to load vocabulary progress for course "${validCourseId}"`,
      );
    }
  }

  async getAll(): Promise<VocabularyProgress[]> {
    try {
      const rows = await this.db.getAllAsync<VocabularyProgressRow>(
        `SELECT ${PROGRESS_COLUMNS}
         FROM ${DATABASE_TABLES.vocabularyProgress} vp
         ORDER BY vp.last_reviewed_at DESC;`,
      );
      return rows.map(mapRow);
    } catch (error) {
      throw classifySqliteError(error, 'Failed to list vocabulary progress');
    }
  }

  async recordReview(input: RecordVocabularyReviewInput): Promise<VocabularyProgress> {
    const vocabularyId = assertValidId(input.vocabularyId, 'vocabularyId');
    const status = assertReviewStatus(input.status);
    if (input.reviewedAt !== undefined && !isIsoDateString(input.reviewedAt)) {
      throw new ValidationError('reviewedAt must be a valid ISO-8601 date string.', {
        fieldName: 'reviewedAt',
        value: input.reviewedAt,
      });
    }
    const timestamp = input.reviewedAt ?? nowIso();

    try {
      await runInTransaction(
        this.db,
        async () => {
          const existing = await this.db.getFirstAsync<{ review_count: number }>(
            `SELECT review_count FROM ${DATABASE_TABLES.vocabularyProgress} WHERE vocabulary_id = ?;`,
            vocabularyId,
          );

          if (existing) {
            await this.db.runAsync(
              `UPDATE ${DATABASE_TABLES.vocabularyProgress}
               SET status = ?,
                   review_count = ?,
                   last_reviewed_at = ?,
                   updated_at = ?
               WHERE vocabulary_id = ?;`,
              status,
              existing.review_count + 1,
              timestamp,
              timestamp,
              vocabularyId,
            );
          } else {
            await this.db.runAsync(
              `INSERT INTO ${DATABASE_TABLES.vocabularyProgress} (
                vocabulary_id, status, review_count, last_reviewed_at,
                created_at, updated_at
              ) VALUES (?, ?, ?, ?, ?, ?);`,
              vocabularyId,
              status,
              1,
              timestamp,
              timestamp,
              timestamp,
            );
          }
        },
        `Record vocabulary review for "${vocabularyId}"`,
      );
    } catch (error) {
      throw classifySqliteError(
        error,
        `Failed to record vocabulary review for "${vocabularyId}"`,
      );
    }

    const updated = await this.getByVocabularyId(vocabularyId);
    if (!updated) {
      throw classifySqliteError(
        new Error(`Saved vocabulary progress for "${vocabularyId}" could not be retrieved.`),
        'Record vocabulary review',
      );
    }
    return updated;
  }

  async getSummary(
    options: {
      languageId?: string;
      courseId?: string;
      lessonId?: string;
      partOfSpeech?: PartOfSpeech;
    } = {},
  ): Promise<VocabularyProgressSummary> {
    const clauses: string[] = [];
    const params: SQLBindValue[] = [];
    let joinLesson = '';

    if (options.courseId !== undefined) {
      joinLesson = `INNER JOIN ${DATABASE_TABLES.lessons} l ON l.id = v.lesson_id`;
      clauses.push('l.course_id = ?');
      params.push(assertValidId(options.courseId, 'courseId'));
    }

    if (options.languageId !== undefined) {
      clauses.push('v.language_id = ?');
      params.push(assertValidId(options.languageId, 'languageId'));
    }

    if (options.lessonId !== undefined) {
      clauses.push('v.lesson_id = ?');
      params.push(assertValidId(options.lessonId, 'lessonId'));
    }

    if (options.partOfSpeech !== undefined) {
      clauses.push('v.part_of_speech = ?');
      params.push(assertPartOfSpeech(options.partOfSpeech));
    }

    const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const sql = `
      SELECT
        COUNT(v.id) AS total_vocabulary,
        COUNT(vp.vocabulary_id) AS reviewed_count,
        COALESCE(SUM(CASE WHEN vp.status = 'known' THEN 1 ELSE 0 END), 0) AS known_count,
        COALESCE(SUM(CASE WHEN vp.status = 'practice_again' THEN 1 ELSE 0 END), 0) AS practice_again_count,
        COALESCE(SUM(vp.review_count), 0) AS total_reviews
      FROM ${DATABASE_TABLES.vocabulary} v
      ${joinLesson}
      LEFT JOIN ${DATABASE_TABLES.vocabularyProgress} vp
        ON vp.vocabulary_id = v.id
      ${whereClause};
    `;

    try {
      const row = await this.db.getFirstAsync<{
        total_vocabulary: number;
        reviewed_count: number;
        known_count: number;
        practice_again_count: number;
        total_reviews: number;
      }>(sql, ...params);

      const totalVocabulary = row?.total_vocabulary ?? 0;
      const reviewedCount = row?.reviewed_count ?? 0;

      return {
        totalVocabulary,
        reviewedCount,
        knownCount: row?.known_count ?? 0,
        practiceAgainCount: row?.practice_again_count ?? 0,
        unreviewedCount: Math.max(0, totalVocabulary - reviewedCount),
        totalReviews: row?.total_reviews ?? 0,
      };
    } catch (error) {
      throw classifySqliteError(error, 'Failed to compute vocabulary progress summary');
    }
  }

  async resetProgress(vocabularyId: string): Promise<boolean> {
    const validId = assertValidId(vocabularyId, 'vocabularyId');
    try {
      return await runInTransaction(
        this.db,
        async () => {
          const result = await this.db.runAsync(
            `DELETE FROM ${DATABASE_TABLES.vocabularyProgress} WHERE vocabulary_id = ?;`,
            validId,
          );
          return result.changes > 0;
        },
        `Reset vocabulary progress for "${validId}"`,
      );
    } catch (error) {
      throw classifySqliteError(
        error,
        `Failed to reset vocabulary progress for "${validId}"`,
      );
    }
  }
}
