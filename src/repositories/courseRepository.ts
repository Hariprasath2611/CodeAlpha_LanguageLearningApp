import { DATABASE_TABLES } from '../constants';
import { runInTransaction, type DatabaseClient, type SQLBindValue } from '../database';
import type {
  Course,
  CourseFilterOptions,
  CreateCourseInput,
  DifficultyLevel,
  UpdateCourseInput,
} from '../models';
import {
  ConflictError,
  NotFoundError,
  assertNonEmptyString,
  assertNonNegativeInteger,
  assertValidId,
  classifySqliteError,
  normalizeString,
} from '../utils';
import {
  assertDifficultyLevel,
  buildCourseId,
  escapeLikePattern,
  nowIso,
  toBoolean,
  toSqliteBoolean,
} from './baseRepository';
import type { CourseRepository } from './contracts';

interface CourseRow {
  id: string;
  language_id: string;
  title: string;
  description: string;
  level: DifficultyLevel;
  estimated_minutes: number;
  is_published: number;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

const COURSE_COLUMNS = `
  id, language_id, title, description, level, estimated_minutes,
  is_published, is_active, sort_order, created_at, updated_at
`;

function mapCourseRow(row: CourseRow): Course {
  return {
    id: row.id,
    languageId: row.language_id,
    title: row.title,
    description: row.description,
    level: row.level,
    estimatedMinutes: row.estimated_minutes,
    isPublished: toBoolean(row.is_published),
    isActive: toBoolean(row.is_active),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SqliteCourseRepository implements CourseRepository {
  constructor(private readonly db: DatabaseClient) {}

  async createCourse(input: CreateCourseInput): Promise<Course> {
    const languageId = assertValidId(input.languageId, 'languageId');
    const title = assertNonEmptyString(input.title, 'title');
    const description =
      input.description !== undefined ? normalizeString(input.description) : '';
    const level = assertDifficultyLevel(input.level);
    const estimatedMinutes =
      input.estimatedMinutes !== undefined
        ? assertNonNegativeInteger(input.estimatedMinutes, 'estimatedMinutes')
        : 0;
    const isPublished = input.isPublished ?? true;
    const isActive = input.isActive ?? true;
    const sortOrder =
      input.sortOrder !== undefined
        ? assertNonNegativeInteger(input.sortOrder, 'sortOrder')
        : 0;
    const id =
      input.id !== undefined
        ? assertValidId(input.id, 'id')
        : buildCourseId(languageId, title);
    const timestamp = nowIso();

    try {
      await runInTransaction(
        this.db,
        async () => {
          await this.db.runAsync(
            `INSERT INTO ${DATABASE_TABLES.courses} (
              id, language_id, title, description, level, estimated_minutes,
              is_published, is_active, sort_order, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
            id,
            languageId,
            title,
            description,
            level,
            estimatedMinutes,
            toSqliteBoolean(isPublished),
            toSqliteBoolean(isActive),
            sortOrder,
            timestamp,
            timestamp,
          );
        },
        `Create course "${title}"`,
      );
    } catch (error) {
      const classified = classifySqliteError(error, `Failed to create course "${title}"`);
      if (classified.code === 'CONFLICT') {
        throw new ConflictError(
          `A course with id "${id}" or title "${title}" already exists for language "${languageId}".`,
          { id, languageId, title },
          error,
        );
      }
      throw classified;
    }

    const created = await this.getCourseById(id);
    if (!created) {
      throw new NotFoundError(`Created course "${id}" could not be retrieved.`);
    }
    return created;
  }

  async getCourseById(id: string): Promise<Course | null> {
    if (typeof id !== 'string' || id.trim().length === 0) {
      return null;
    }

    try {
      const row = await this.db.getFirstAsync<CourseRow>(
        `SELECT ${COURSE_COLUMNS}
         FROM ${DATABASE_TABLES.courses}
         WHERE id = ?;`,
        id.trim(),
      );
      return row ? mapCourseRow(row) : null;
    } catch (error) {
      throw classifySqliteError(error, `Failed to load course "${id}"`);
    }
  }

  async getCoursesByLanguage(
    languageId: string,
    options: Pick<CourseFilterOptions, 'includeInactive'> = {},
  ): Promise<Course[]> {
    const validLanguageId = assertValidId(languageId, 'languageId');
    const includeInactive = options.includeInactive ?? false;
    const sql = includeInactive
      ? `SELECT ${COURSE_COLUMNS}
         FROM ${DATABASE_TABLES.courses}
         WHERE language_id = ?
         ORDER BY sort_order ASC, title ASC;`
      : `SELECT ${COURSE_COLUMNS}
         FROM ${DATABASE_TABLES.courses}
         WHERE language_id = ? AND is_active = 1
         ORDER BY sort_order ASC, title ASC;`;

    try {
      const rows = await this.db.getAllAsync<CourseRow>(sql, validLanguageId);
      return rows.map(mapCourseRow);
    } catch (error) {
      throw classifySqliteError(error, `Failed to list courses for language "${validLanguageId}"`);
    }
  }

  async getAllCourses(
    options: Pick<CourseFilterOptions, 'includeInactive'> = {},
  ): Promise<Course[]> {
    const includeInactive = options.includeInactive ?? true;
    const sql = includeInactive
      ? `SELECT ${COURSE_COLUMNS}
         FROM ${DATABASE_TABLES.courses}
         ORDER BY language_id ASC, sort_order ASC, title ASC;`
      : `SELECT ${COURSE_COLUMNS}
         FROM ${DATABASE_TABLES.courses}
         WHERE is_active = 1
         ORDER BY language_id ASC, sort_order ASC, title ASC;`;

    try {
      const rows = await this.db.getAllAsync<CourseRow>(sql);
      return rows.map(mapCourseRow);
    } catch (error) {
      throw classifySqliteError(error, 'Failed to list all courses');
    }
  }

  async updateCourse(id: string, input: UpdateCourseInput): Promise<Course> {
    const validId = assertValidId(id, 'id');
    const existing = await this.getCourseById(validId);
    if (!existing) {
      throw new NotFoundError(`Course "${validId}" was not found.`, { id: validId });
    }

    const languageId =
      input.languageId !== undefined
        ? assertValidId(input.languageId, 'languageId')
        : existing.languageId;
    const title =
      input.title !== undefined ? assertNonEmptyString(input.title, 'title') : existing.title;
    const description =
      input.description !== undefined
        ? normalizeString(input.description)
        : existing.description;
    const level =
      input.level !== undefined ? assertDifficultyLevel(input.level) : existing.level;
    const estimatedMinutes =
      input.estimatedMinutes !== undefined
        ? assertNonNegativeInteger(input.estimatedMinutes, 'estimatedMinutes')
        : existing.estimatedMinutes;
    const isPublished =
      input.isPublished !== undefined ? Boolean(input.isPublished) : existing.isPublished;
    const isActive =
      input.isActive !== undefined ? Boolean(input.isActive) : existing.isActive;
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
            `UPDATE ${DATABASE_TABLES.courses}
             SET language_id = ?, title = ?, description = ?, level = ?,
                 estimated_minutes = ?, is_published = ?, is_active = ?,
                 sort_order = ?, updated_at = ?
             WHERE id = ?;`,
            languageId,
            title,
            description,
            level,
            estimatedMinutes,
            toSqliteBoolean(isPublished),
            toSqliteBoolean(isActive),
            sortOrder,
            updatedAt,
            validId,
          );
        },
        `Update course "${validId}"`,
      );
    } catch (error) {
      const classified = classifySqliteError(error, `Failed to update course "${validId}"`);
      if (classified.code === 'CONFLICT') {
        throw new ConflictError(
          `Another course already uses title "${title}" for language "${languageId}".`,
          { id: validId, languageId, title },
          error,
        );
      }
      throw classified;
    }

    const updated = await this.getCourseById(validId);
    if (!updated) {
      throw new NotFoundError(`Updated course "${validId}" could not be retrieved.`);
    }
    return updated;
  }

  async deleteCourse(id: string): Promise<boolean> {
    const validId = assertValidId(id, 'id');
    try {
      return await runInTransaction(
        this.db,
        async () => {
          const result = await this.db.runAsync(
            `DELETE FROM ${DATABASE_TABLES.courses} WHERE id = ?;`,
            validId,
          );
          return result.changes > 0;
        },
        `Delete course "${validId}"`,
      );
    } catch (error) {
      throw classifySqliteError(error, `Failed to delete course "${validId}"`);
    }
  }

  async getCoursesByLevel(
    level: DifficultyLevel,
    options: Omit<CourseFilterOptions, 'level'> = {},
  ): Promise<Course[]> {
    const validLevel = assertDifficultyLevel(level);
    const clauses: string[] = ['level = ?'];
    const params: SQLBindValue[] = [validLevel];

    if (options.languageId !== undefined) {
      clauses.push('language_id = ?');
      params.push(assertValidId(options.languageId, 'languageId'));
    }

    if (!options.includeInactive) {
      clauses.push('is_active = 1');
    }

    const sql = `
      SELECT ${COURSE_COLUMNS}
      FROM ${DATABASE_TABLES.courses}
      WHERE ${clauses.join(' AND ')}
      ORDER BY sort_order ASC, title ASC;
    `;

    try {
      const rows = await this.db.getAllAsync<CourseRow>(sql, ...params);
      return rows.map(mapCourseRow);
    } catch (error) {
      throw classifySqliteError(error, `Failed to list courses for level "${validLevel}"`);
    }
  }

  async getActiveCourses(languageId?: string): Promise<Course[]> {
    if (languageId !== undefined) {
      return this.getCoursesByLanguage(languageId, { includeInactive: false });
    }
    return this.getAllCourses({ includeInactive: false });
  }

  async searchCourses(
    query: string,
    options: Omit<CourseFilterOptions, 'searchQuery'> = {},
  ): Promise<Course[]> {
    const normalizedQuery = typeof query === 'string' ? query.trim() : '';
    const clauses: string[] = [];
    const params: SQLBindValue[] = [];

    if (options.languageId !== undefined) {
      clauses.push('language_id = ?');
      params.push(assertValidId(options.languageId, 'languageId'));
    }

    if (options.level !== undefined) {
      clauses.push('level = ?');
      params.push(assertDifficultyLevel(options.level));
    }

    if (!options.includeInactive) {
      clauses.push('is_active = 1');
    }

    if (normalizedQuery.length > 0) {
      const pattern = `%${escapeLikePattern(normalizedQuery)}%`;
      clauses.push("(title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')");
      params.push(pattern, pattern);
    }

    const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const sql = `
      SELECT ${COURSE_COLUMNS}
      FROM ${DATABASE_TABLES.courses}
      ${whereClause}
      ORDER BY sort_order ASC, title ASC;
    `;

    try {
      const rows = await this.db.getAllAsync<CourseRow>(sql, ...params);
      return rows.map(mapCourseRow);
    } catch (error) {
      throw classifySqliteError(error, `Failed to search courses for "${normalizedQuery}"`);
    }
  }

  async courseExists(id: string): Promise<boolean> {
    const course = await this.getCourseById(id);
    return course !== null;
  }
}
