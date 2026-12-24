import { DATABASE_TABLES } from '../constants';
import { runInTransaction, type DatabaseClient } from '../database';
import type {
  CreateLessonInput,
  DifficultyLevel,
  Lesson,
  LessonFilterOptions,
  LessonType,
  UpdateLessonInput,
} from '../models';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
  assertNonEmptyString,
  assertNonNegativeInteger,
  assertPositiveInteger,
  assertValidId,
  classifySqliteError,
  normalizeString,
} from '../utils';
import {
  assertDifficultyLevel,
  assertLessonType,
  buildLessonId,
  nowIso,
  toBoolean,
  toSqliteBoolean,
} from './baseRepository';
import type { LessonRepository } from './contracts';

interface LessonRow {
  id: string;
  course_id: string;
  title: string;
  summary: string;
  content: string | null;
  lesson_type: LessonType;
  lesson_number: number;
  difficulty_level: DifficultyLevel;
  estimated_minutes: number;
  is_published: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

const LESSON_COLUMNS = `
  id, course_id, title, summary, content, lesson_type, lesson_number,
  difficulty_level, estimated_minutes, is_published, sort_order,
  created_at, updated_at
`;

function mapLessonRow(row: LessonRow): Lesson {
  return {
    id: row.id,
    courseId: row.course_id,
    title: row.title,
    description: row.summary,
    content: row.content,
    lessonNumber: row.lesson_number,
    lessonType: row.lesson_type,
    level: row.difficulty_level,
    estimatedMinutes: row.estimated_minutes,
    isPublished: toBoolean(row.is_published),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SqliteLessonRepository implements LessonRepository {
  constructor(private readonly db: DatabaseClient) {}

  async createLesson(input: CreateLessonInput): Promise<Lesson> {
    const courseId = assertValidId(input.courseId, 'courseId');
    const title = assertNonEmptyString(input.title, 'title');
    const description =
      input.description !== undefined ? normalizeString(input.description) : '';
    const content = input.content !== undefined ? input.content : null;
    const lessonType =
      input.lessonType !== undefined ? assertLessonType(input.lessonType) : 'vocabulary';
    const level =
      input.level !== undefined ? assertDifficultyLevel(input.level) : 'beginner';
    const estimatedMinutes =
      input.estimatedMinutes !== undefined
        ? assertNonNegativeInteger(input.estimatedMinutes, 'estimatedMinutes')
        : 0;
    const isPublished = input.isPublished ?? true;
    const id =
      input.id !== undefined ? assertValidId(input.id, 'id') : buildLessonId(courseId, title);

    const existingCount =
      input.lessonNumber === undefined || input.sortOrder === undefined
        ? await this.getLessonCount(courseId, { includeUnpublished: true })
        : 0;

    const lessonNumber =
      input.lessonNumber !== undefined
        ? assertPositiveInteger(input.lessonNumber, 'lessonNumber')
        : existingCount + 1;
    const sortOrder =
      input.sortOrder !== undefined
        ? assertNonNegativeInteger(input.sortOrder, 'sortOrder')
        : lessonNumber - 1;
    const timestamp = nowIso();

    try {
      await runInTransaction(
        this.db,
        async () => {
          await this.db.runAsync(
            `INSERT INTO ${DATABASE_TABLES.lessons} (
              id, course_id, title, summary, content, lesson_type, lesson_number,
              difficulty_level, estimated_minutes, is_published, sort_order,
              created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
            id,
            courseId,
            title,
            description,
            content,
            lessonType,
            lessonNumber,
            level,
            estimatedMinutes,
            toSqliteBoolean(isPublished),
            sortOrder,
            timestamp,
            timestamp,
          );
        },
        `Create lesson "${title}"`,
      );
    } catch (error) {
      const classified = classifySqliteError(error, `Failed to create lesson "${title}"`);
      if (classified.code === 'CONFLICT') {
        throw new ConflictError(
          `A lesson with id "${id}" or title "${title}" already exists in course "${courseId}".`,
          { id, courseId, title },
          error,
        );
      }
      throw classified;
    }

    const created = await this.getLessonById(id);
    if (!created) {
      throw new NotFoundError(`Created lesson "${id}" could not be retrieved.`);
    }
    return created;
  }

  async getLessonById(id: string): Promise<Lesson | null> {
    if (typeof id !== 'string' || id.trim().length === 0) {
      return null;
    }

    try {
      const row = await this.db.getFirstAsync<LessonRow>(
        `SELECT ${LESSON_COLUMNS}
         FROM ${DATABASE_TABLES.lessons}
         WHERE id = ?;`,
        id.trim(),
      );
      return row ? mapLessonRow(row) : null;
    } catch (error) {
      throw classifySqliteError(error, `Failed to load lesson "${id}"`);
    }
  }

  async getLessonsByCourse(
    courseId: string,
    options: LessonFilterOptions = {},
  ): Promise<Lesson[]> {
    const validCourseId = assertValidId(courseId, 'courseId');
    const includeUnpublished = options.includeUnpublished ?? false;
    const sql = includeUnpublished
      ? `SELECT ${LESSON_COLUMNS}
         FROM ${DATABASE_TABLES.lessons}
         WHERE course_id = ?
         ORDER BY sort_order ASC, lesson_number ASC, title ASC;`
      : `SELECT ${LESSON_COLUMNS}
         FROM ${DATABASE_TABLES.lessons}
         WHERE course_id = ? AND is_published = 1
         ORDER BY sort_order ASC, lesson_number ASC, title ASC;`;

    try {
      const rows = await this.db.getAllAsync<LessonRow>(sql, validCourseId);
      return rows.map(mapLessonRow);
    } catch (error) {
      throw classifySqliteError(error, `Failed to list lessons for course "${validCourseId}"`);
    }
  }

  async getAllLessons(options: LessonFilterOptions = {}): Promise<Lesson[]> {
    const includeUnpublished = options.includeUnpublished ?? true;
    const sql = includeUnpublished
      ? `SELECT ${LESSON_COLUMNS}
         FROM ${DATABASE_TABLES.lessons}
         ORDER BY course_id ASC, sort_order ASC, lesson_number ASC, title ASC;`
      : `SELECT ${LESSON_COLUMNS}
         FROM ${DATABASE_TABLES.lessons}
         WHERE is_published = 1
         ORDER BY course_id ASC, sort_order ASC, lesson_number ASC, title ASC;`;

    try {
      const rows = await this.db.getAllAsync<LessonRow>(sql);
      return rows.map(mapLessonRow);
    } catch (error) {
      throw classifySqliteError(error, 'Failed to list all lessons');
    }
  }

  async updateLesson(id: string, input: UpdateLessonInput): Promise<Lesson> {
    const validId = assertValidId(id, 'id');
    const existing = await this.getLessonById(validId);
    if (!existing) {
      throw new NotFoundError(`Lesson "${validId}" was not found.`, { id: validId });
    }

    const courseId =
      input.courseId !== undefined ? assertValidId(input.courseId, 'courseId') : existing.courseId;
    const title =
      input.title !== undefined ? assertNonEmptyString(input.title, 'title') : existing.title;
    const description =
      input.description !== undefined ? normalizeString(input.description) : existing.description;
    const content = input.content !== undefined ? input.content : existing.content;
    const lessonNumber =
      input.lessonNumber !== undefined
        ? assertPositiveInteger(input.lessonNumber, 'lessonNumber')
        : existing.lessonNumber;
    const lessonType =
      input.lessonType !== undefined ? assertLessonType(input.lessonType) : existing.lessonType;
    const level = input.level !== undefined ? assertDifficultyLevel(input.level) : existing.level;
    const estimatedMinutes =
      input.estimatedMinutes !== undefined
        ? assertNonNegativeInteger(input.estimatedMinutes, 'estimatedMinutes')
        : existing.estimatedMinutes;
    const isPublished =
      input.isPublished !== undefined ? Boolean(input.isPublished) : existing.isPublished;
    const sortOrder =
      input.sortOrder !== undefined
        ? assertNonNegativeInteger(input.sortOrder, 'sortOrder')
        : existing.sortOrder;
    const updatedAt = nowIso();

    try {
      await runInTransaction(
        this.db,
        async () => {
          await this.db.runAsync(
            `UPDATE ${DATABASE_TABLES.lessons}
             SET course_id = ?, title = ?, summary = ?, content = ?, lesson_type = ?,
                 lesson_number = ?, difficulty_level = ?, estimated_minutes = ?,
                 is_published = ?, sort_order = ?, updated_at = ?
             WHERE id = ?;`,
            courseId,
            title,
            description,
            content,
            lessonType,
            lessonNumber,
            level,
            estimatedMinutes,
            toSqliteBoolean(isPublished),
            sortOrder,
            updatedAt,
            validId,
          );
        },
        `Update lesson "${validId}"`,
      );
    } catch (error) {
      const classified = classifySqliteError(error, `Failed to update lesson "${validId}"`);
      if (classified.code === 'CONFLICT') {
        throw new ConflictError(
          `Another lesson already uses title "${title}" in course "${courseId}".`,
          { id: validId, courseId, title },
          error,
        );
      }
      throw classified;
    }

    const updated = await this.getLessonById(validId);
    if (!updated) {
      throw new NotFoundError(`Updated lesson "${validId}" could not be retrieved.`);
    }
    return updated;
  }

  async deleteLesson(id: string): Promise<boolean> {
    const validId = assertValidId(id, 'id');
    try {
      return await runInTransaction(
        this.db,
        async () => {
          const result = await this.db.runAsync(
            `DELETE FROM ${DATABASE_TABLES.lessons} WHERE id = ?;`,
            validId,
          );
          return result.changes > 0;
        },
        `Delete lesson "${validId}"`,
      );
    } catch (error) {
      throw classifySqliteError(error, `Failed to delete lesson "${validId}"`);
    }
  }

  async getLessonCount(courseId: string, options: LessonFilterOptions = {}): Promise<number> {
    const validCourseId = assertValidId(courseId, 'courseId');
    const includeUnpublished = options.includeUnpublished ?? false;
    const sql = includeUnpublished
      ? `SELECT COUNT(*) AS count FROM ${DATABASE_TABLES.lessons} WHERE course_id = ?;`
      : `SELECT COUNT(*) AS count FROM ${DATABASE_TABLES.lessons} WHERE course_id = ? AND is_published = 1;`;

    try {
      const row = await this.db.getFirstAsync<{ count: number }>(sql, validCourseId);
      return row?.count ?? 0;
    } catch (error) {
      throw classifySqliteError(error, `Failed to count lessons for course "${validCourseId}"`);
    }
  }

  async getNextLesson(
    lessonId: string,
    options: LessonFilterOptions = {},
  ): Promise<Lesson | null> {
    const current = await this.getLessonById(lessonId);
    if (!current) {
      return null;
    }

    const lessons = await this.getLessonsByCourse(current.courseId, options);
    const currentIndex = lessons.findIndex((item) => item.id === current.id);
    if (currentIndex === -1 || currentIndex + 1 >= lessons.length) {
      return null;
    }
    return lessons[currentIndex + 1] ?? null;
  }

  async getPreviousLesson(
    lessonId: string,
    options: LessonFilterOptions = {},
  ): Promise<Lesson | null> {
    const current = await this.getLessonById(lessonId);
    if (!current) {
      return null;
    }

    const lessons = await this.getLessonsByCourse(current.courseId, options);
    const currentIndex = lessons.findIndex((item) => item.id === current.id);
    if (currentIndex <= 0) {
      return null;
    }
    return lessons[currentIndex - 1] ?? null;
  }

  async lessonExists(id: string): Promise<boolean> {
    const lesson = await this.getLessonById(id);
    return lesson !== null;
  }

  async reorderLessons(courseId: string, orderedLessonIds: readonly string[]): Promise<Lesson[]> {
    const validCourseId = assertValidId(courseId, 'courseId');
    if (orderedLessonIds.length === 0) {
      throw new ValidationError('orderedLessonIds cannot be empty.', {
        fieldName: 'orderedLessonIds',
      });
    }

    const uniqueIds = new Set(orderedLessonIds);
    if (uniqueIds.size !== orderedLessonIds.length) {
      throw new ValidationError('orderedLessonIds contains duplicate lesson identifiers.', {
        fieldName: 'orderedLessonIds',
      });
    }

    const existingLessons = await this.getLessonsByCourse(validCourseId, {
      includeUnpublished: true,
    });
    const existingIds = new Set(existingLessons.map((lesson) => lesson.id));

    for (const id of orderedLessonIds) {
      assertValidId(id, 'lessonId');
      if (!existingIds.has(id)) {
        throw new NotFoundError(
          `Lesson "${id}" does not belong to course "${validCourseId}".`,
          { courseId: validCourseId, lessonId: id },
        );
      }
    }

    if (orderedLessonIds.length !== existingLessons.length) {
      throw new ValidationError(
        `orderedLessonIds must include all ${existingLessons.length} lessons in course "${validCourseId}".`,
        {
          courseId: validCourseId,
          expectedCount: existingLessons.length,
          receivedCount: orderedLessonIds.length,
        },
      );
    }

    const updatedAt = nowIso();
    await runInTransaction(
      this.db,
      async () => {
        for (let index = 0; index < orderedLessonIds.length; index += 1) {
          const lessonId = orderedLessonIds[index];
          if (!lessonId) {
            continue;
          }
          await this.db.runAsync(
            `UPDATE ${DATABASE_TABLES.lessons}
             SET sort_order = ?, lesson_number = ?, updated_at = ?
             WHERE id = ? AND course_id = ?;`,
            index,
            index + 1,
            updatedAt,
            lessonId,
            validCourseId,
          );
        }
      },
      `Reorder lessons for course "${validCourseId}"`,
    );

    return this.getLessonsByCourse(validCourseId, { includeUnpublished: true });
  }
}
