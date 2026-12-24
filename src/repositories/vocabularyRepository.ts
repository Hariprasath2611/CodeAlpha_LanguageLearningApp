import { DATABASE_TABLES } from '../constants';
import { runInTransaction, type DatabaseClient, type SQLBindValue } from '../database';
import type {
  CreateVocabularyInput,
  PartOfSpeech,
  UpdateVocabularyInput,
  Vocabulary,
  VocabularyFilterOptions,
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
  assertDifficultyScore,
  assertPartOfSpeech,
  buildVocabularyId,
  escapeLikePattern,
  nowIso,
} from './baseRepository';
import type { VocabularyRepository } from './contracts';

interface VocabularyRow {
  id: string;
  language_id: string;
  lesson_id: string | null;
  term: string;
  translation: string;
  pronunciation: string | null;
  part_of_speech: PartOfSpeech | null;
  example_sentence: string | null;
  example_translation: string | null;
  difficulty_score: number;
  created_at: string;
  updated_at: string;
}

const VOCABULARY_COLUMNS = `
  v.id, v.language_id, v.lesson_id, v.term, v.translation, v.pronunciation,
  v.part_of_speech, v.example_sentence, v.example_translation,
  v.difficulty_score, v.created_at, v.updated_at
`;

function mapVocabularyRow(row: VocabularyRow): Vocabulary {
  return {
    id: row.id,
    languageId: row.language_id,
    lessonId: row.lesson_id,
    term: row.term,
    translation: row.translation,
    pronunciation: row.pronunciation,
    partOfSpeech: row.part_of_speech,
    exampleSentence: row.example_sentence,
    exampleTranslation: row.example_translation,
    difficultyScore: row.difficulty_score,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function buildFilterQueryParts(options: VocabularyFilterOptions): {
  joinClause: string;
  whereClause: string;
  params: SQLBindValue[];
} {
  const clauses: string[] = [];
  const params: SQLBindValue[] = [];
  let joinClause = '';

  if (options.courseId !== undefined) {
    joinClause = `INNER JOIN ${DATABASE_TABLES.lessons} l ON l.id = v.lesson_id`;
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

  if (options.maxDifficulty !== undefined) {
    clauses.push('v.difficulty_score <= ?');
    params.push(assertDifficultyScore(options.maxDifficulty));
  }

  const trimmedQuery =
    typeof options.searchQuery === 'string' ? options.searchQuery.trim() : '';
  if (trimmedQuery.length > 0) {
    const pattern = `%${escapeLikePattern(trimmedQuery)}%`;
    clauses.push(
      "(v.term LIKE ? ESCAPE '\\' OR v.translation LIKE ? ESCAPE '\\' OR COALESCE(v.example_sentence, '') LIKE ? ESCAPE '\\')",
    );
    params.push(pattern, pattern, pattern);
  }

  return {
    joinClause,
    whereClause: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  const trimmed = normalizeString(value);
  return trimmed.length > 0 ? trimmed : null;
}

export class SqliteVocabularyRepository implements VocabularyRepository {
  constructor(private readonly db: DatabaseClient) {}

  async createVocabulary(input: CreateVocabularyInput): Promise<Vocabulary> {
    const languageId = assertValidId(input.languageId, 'languageId');
    const lessonId =
      input.lessonId !== undefined && input.lessonId !== null
        ? assertValidId(input.lessonId, 'lessonId')
        : null;
    const term = assertNonEmptyString(input.term, 'term');
    const translation = assertNonEmptyString(input.translation, 'translation');
    const pronunciation = normalizeOptionalText(input.pronunciation);
    const partOfSpeech =
      input.partOfSpeech !== undefined && input.partOfSpeech !== null
        ? assertPartOfSpeech(input.partOfSpeech)
        : null;
    const exampleSentence = normalizeOptionalText(input.exampleSentence);
    const exampleTranslation = normalizeOptionalText(input.exampleTranslation);
    const difficultyScore =
      input.difficultyScore !== undefined ? assertDifficultyScore(input.difficultyScore) : 1;
    const id =
      input.id !== undefined ? assertValidId(input.id, 'id') : buildVocabularyId(languageId, term);
    const timestamp = nowIso();

    try {
      await runInTransaction(
        this.db,
        async () => {
          await this.db.runAsync(
            `INSERT INTO ${DATABASE_TABLES.vocabulary} (
              id, language_id, lesson_id, term, translation, pronunciation,
              part_of_speech, example_sentence, example_translation,
              difficulty_score, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
            id,
            languageId,
            lessonId,
            term,
            translation,
            pronunciation,
            partOfSpeech,
            exampleSentence,
            exampleTranslation,
            difficultyScore,
            timestamp,
            timestamp,
          );
        },
        `Create vocabulary "${term}"`,
      );
    } catch (error) {
      const classified = classifySqliteError(error, `Failed to create vocabulary "${term}"`);
      if (classified.code === 'CONFLICT') {
        throw new ConflictError(
          `Vocabulary "${term}" already exists for language "${languageId}".`,
          { id, languageId, term },
          error,
        );
      }
      throw classified;
    }

    const created = await this.getVocabularyById(id);
    if (!created) {
      throw new NotFoundError(`Created vocabulary "${id}" could not be retrieved.`);
    }
    return created;
  }

  async getVocabularyById(id: string): Promise<Vocabulary | null> {
    if (typeof id !== 'string' || id.trim().length === 0) {
      return null;
    }

    try {
      const row = await this.db.getFirstAsync<VocabularyRow>(
        `SELECT ${VOCABULARY_COLUMNS}
         FROM ${DATABASE_TABLES.vocabulary} v
         WHERE v.id = ?;`,
        id.trim(),
      );
      return row ? mapVocabularyRow(row) : null;
    } catch (error) {
      throw classifySqliteError(error, `Failed to load vocabulary "${id}"`);
    }
  }

  async getVocabularyByLesson(lessonId: string): Promise<Vocabulary[]> {
    return this.getAllVocabulary({ lessonId });
  }

  async getVocabularyByCourse(
    courseId: string,
    options: Omit<VocabularyFilterOptions, 'courseId'> = {},
  ): Promise<Vocabulary[]> {
    const validCourseId = assertValidId(courseId, 'courseId');
    return this.getAllVocabulary({ ...options, courseId: validCourseId });
  }

  async getVocabularyByLanguage(
    languageId: string,
    options: Omit<VocabularyFilterOptions, 'languageId'> = {},
  ): Promise<Vocabulary[]> {
    return this.getAllVocabulary({ ...options, languageId });
  }

  async getAllVocabulary(options: VocabularyFilterOptions = {}): Promise<Vocabulary[]> {
    const { joinClause, whereClause, params } = buildFilterQueryParts(options);
    const sql = `
      SELECT ${VOCABULARY_COLUMNS}
      FROM ${DATABASE_TABLES.vocabulary} v
      ${joinClause}
      ${whereClause}
      ORDER BY v.difficulty_score ASC, v.term ASC;
    `;

    try {
      const rows = await this.db.getAllAsync<VocabularyRow>(sql, ...params);
      return rows.map(mapVocabularyRow);
    } catch (error) {
      throw classifySqliteError(error, 'Failed to list vocabulary');
    }
  }

  async updateVocabulary(id: string, input: UpdateVocabularyInput): Promise<Vocabulary> {
    const validId = assertValidId(id, 'id');
    const existing = await this.getVocabularyById(validId);
    if (!existing) {
      throw new NotFoundError(`Vocabulary "${validId}" was not found.`, { id: validId });
    }

    const languageId =
      input.languageId !== undefined
        ? assertValidId(input.languageId, 'languageId')
        : existing.languageId;
    const lessonId =
      input.lessonId !== undefined
        ? input.lessonId === null
          ? null
          : assertValidId(input.lessonId, 'lessonId')
        : existing.lessonId;
    const term =
      input.term !== undefined ? assertNonEmptyString(input.term, 'term') : existing.term;
    const translation =
      input.translation !== undefined
        ? assertNonEmptyString(input.translation, 'translation')
        : existing.translation;
    const pronunciation =
      input.pronunciation !== undefined
        ? normalizeOptionalText(input.pronunciation)
        : existing.pronunciation;
    const partOfSpeech =
      input.partOfSpeech !== undefined
        ? input.partOfSpeech === null
          ? null
          : assertPartOfSpeech(input.partOfSpeech)
        : existing.partOfSpeech;
    const exampleSentence =
      input.exampleSentence !== undefined
        ? normalizeOptionalText(input.exampleSentence)
        : existing.exampleSentence;
    const exampleTranslation =
      input.exampleTranslation !== undefined
        ? normalizeOptionalText(input.exampleTranslation)
        : existing.exampleTranslation;
    const difficultyScore =
      input.difficultyScore !== undefined
        ? assertDifficultyScore(input.difficultyScore)
        : existing.difficultyScore;
    const updatedAt = nowIso();

    try {
      await runInTransaction(
        this.db,
        async () => {
          await this.db.runAsync(
            `UPDATE ${DATABASE_TABLES.vocabulary}
             SET language_id = ?, lesson_id = ?, term = ?, translation = ?,
                 pronunciation = ?, part_of_speech = ?, example_sentence = ?,
                 example_translation = ?, difficulty_score = ?, updated_at = ?
             WHERE id = ?;`,
            languageId,
            lessonId,
            term,
            translation,
            pronunciation,
            partOfSpeech,
            exampleSentence,
            exampleTranslation,
            difficultyScore,
            updatedAt,
            validId,
          );
        },
        `Update vocabulary "${validId}"`,
      );
    } catch (error) {
      const classified = classifySqliteError(error, `Failed to update vocabulary "${validId}"`);
      if (classified.code === 'CONFLICT') {
        throw new ConflictError(
          `Another vocabulary entry already uses term "${term}" for language "${languageId}".`,
          { id: validId, languageId, term },
          error,
        );
      }
      throw classified;
    }

    const updated = await this.getVocabularyById(validId);
    if (!updated) {
      throw new NotFoundError(`Updated vocabulary "${validId}" could not be retrieved.`);
    }
    return updated;
  }

  async deleteVocabulary(id: string): Promise<boolean> {
    const validId = assertValidId(id, 'id');
    try {
      return await runInTransaction(
        this.db,
        async () => {
          const result = await this.db.runAsync(
            `DELETE FROM ${DATABASE_TABLES.vocabulary} WHERE id = ?;`,
            validId,
          );
          return result.changes > 0;
        },
        `Delete vocabulary "${validId}"`,
      );
    } catch (error) {
      throw classifySqliteError(error, `Failed to delete vocabulary "${validId}"`);
    }
  }

  async searchVocabulary(
    query: string,
    options: Omit<VocabularyFilterOptions, 'searchQuery'> = {},
  ): Promise<Vocabulary[]> {
    return this.getAllVocabulary({ ...options, searchQuery: query });
  }

  async getVocabularyCount(options: VocabularyFilterOptions = {}): Promise<number> {
    const { joinClause, whereClause, params } = buildFilterQueryParts(options);
    const sql = `
      SELECT COUNT(*) AS count
      FROM ${DATABASE_TABLES.vocabulary} v
      ${joinClause}
      ${whereClause};
    `;

    try {
      const row = await this.db.getFirstAsync<{ count: number }>(sql, ...params);
      return row?.count ?? 0;
    } catch (error) {
      throw classifySqliteError(error, 'Failed to count vocabulary');
    }
  }

  async vocabularyExists(id: string): Promise<boolean> {
    const entry = await this.getVocabularyById(id);
    return entry !== null;
  }

  async getRandomVocabulary(
    limit: number,
    options: VocabularyFilterOptions = {},
  ): Promise<Vocabulary[]> {
    const validLimit = assertNonNegativeInteger(limit, 'limit');
    if (validLimit === 0) {
      return [];
    }

    const { joinClause, whereClause, params } = buildFilterQueryParts(options);
    const sql = `
      SELECT ${VOCABULARY_COLUMNS}
      FROM ${DATABASE_TABLES.vocabulary} v
      ${joinClause}
      ${whereClause}
      ORDER BY RANDOM()
      LIMIT ?;
    `;

    try {
      const rows = await this.db.getAllAsync<VocabularyRow>(sql, ...params, validLimit);
      return rows.map(mapVocabularyRow);
    } catch (error) {
      throw classifySqliteError(error, 'Failed to select random vocabulary');
    }
  }
}
