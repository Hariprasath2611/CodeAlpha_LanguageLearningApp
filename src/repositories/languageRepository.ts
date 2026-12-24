import { DATABASE_TABLES } from '../constants';
import type { DatabaseClient } from '../database';
import type {
  CreateLanguageInput,
  Language,
  LanguageDirection,
  UpdateLanguageInput,
} from '../models';
import {
  ConflictError,
  NotFoundError,
  assertNonEmptyString,
  assertNonNegativeInteger,
  assertValidId,
  assertValidLanguageCode,
  classifySqliteError,
  normalizeLanguageCode,
  normalizeString,
} from '../utils';
import {
  assertLanguageDirection,
  buildLanguageId,
  nowIso,
  toBoolean,
  toSqliteBoolean,
} from './baseRepository';
import type { LanguageRepository } from './contracts';

interface LanguageRow {
  id: string;
  code: string;
  name: string;
  native_name: string;
  flag_emoji: string;
  direction: LanguageDirection;
  description: string;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

const LANGUAGE_COLUMNS = `
  id, code, name, native_name, flag_emoji, direction, description,
  is_active, sort_order, created_at, updated_at
`;

function mapLanguageRow(row: LanguageRow): Language {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    nativeName: row.native_name,
    flagEmoji: row.flag_emoji,
    direction: row.direction,
    description: row.description,
    isActive: toBoolean(row.is_active),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SqliteLanguageRepository implements LanguageRepository {
  constructor(private readonly db: DatabaseClient) {}

  async getAll(): Promise<Language[]> {
    try {
      const rows = await this.db.getAllAsync<LanguageRow>(
        `SELECT ${LANGUAGE_COLUMNS}
         FROM ${DATABASE_TABLES.languages}
         ORDER BY sort_order ASC, name ASC;`,
      );
      return rows.map(mapLanguageRow);
    } catch (error) {
      throw classifySqliteError(error, 'Failed to list languages');
    }
  }

  async getActive(): Promise<Language[]> {
    try {
      const rows = await this.db.getAllAsync<LanguageRow>(
        `SELECT ${LANGUAGE_COLUMNS}
         FROM ${DATABASE_TABLES.languages}
         WHERE is_active = 1
         ORDER BY sort_order ASC, name ASC;`,
      );
      return rows.map(mapLanguageRow);
    } catch (error) {
      throw classifySqliteError(error, 'Failed to list active languages');
    }
  }

  async getById(id: string): Promise<Language | null> {
    if (typeof id !== 'string' || id.trim().length === 0) {
      return null;
    }

    try {
      const row = await this.db.getFirstAsync<LanguageRow>(
        `SELECT ${LANGUAGE_COLUMNS}
         FROM ${DATABASE_TABLES.languages}
         WHERE id = ?;`,
        id.trim(),
      );
      return row ? mapLanguageRow(row) : null;
    } catch (error) {
      throw classifySqliteError(error, `Failed to load language "${id}"`);
    }
  }

  async getByCode(code: string): Promise<Language | null> {
    if (typeof code !== 'string' || code.trim().length === 0) {
      return null;
    }

    try {
      const normalized = normalizeLanguageCode(code);
      const row = await this.db.getFirstAsync<LanguageRow>(
        `SELECT ${LANGUAGE_COLUMNS}
         FROM ${DATABASE_TABLES.languages}
         WHERE code = ?;`,
        normalized,
      );
      return row ? mapLanguageRow(row) : null;
    } catch (error) {
      throw classifySqliteError(error, `Failed to load language by code "${code}"`);
    }
  }

  async exists(id: string): Promise<boolean> {
    const language = await this.getById(id);
    return language !== null;
  }

  async create(input: CreateLanguageInput): Promise<Language> {
    const code = assertValidLanguageCode(input.code);
    const id = input.id !== undefined ? assertValidId(input.id, 'id') : buildLanguageId(code);
    const name = assertNonEmptyString(input.name, 'name');
    const nativeName = assertNonEmptyString(input.nativeName, 'nativeName');
    const flagEmoji = input.flagEmoji !== undefined ? normalizeString(input.flagEmoji) : '';
    const direction =
      input.direction !== undefined ? assertLanguageDirection(input.direction) : 'ltr';
    const description = input.description !== undefined ? normalizeString(input.description) : '';
    const isActive = input.isActive ?? true;
    const sortOrder =
      input.sortOrder !== undefined ? assertNonNegativeInteger(input.sortOrder, 'sortOrder') : 0;
    const timestamp = nowIso();

    try {
      await this.db.runAsync(
        `INSERT INTO ${DATABASE_TABLES.languages} (
          id, code, name, native_name, flag_emoji, direction, description,
          is_active, sort_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        id,
        code,
        name,
        nativeName,
        flagEmoji,
        direction,
        description,
        toSqliteBoolean(isActive),
        sortOrder,
        timestamp,
        timestamp,
      );
    } catch (error) {
      const classified = classifySqliteError(error, `Failed to create language "${code}"`);
      if (classified.code === 'CONFLICT') {
        throw new ConflictError(
          `A language with id "${id}" or code "${code}" already exists.`,
          { id, code },
          error,
        );
      }
      throw classified;
    }

    const created = await this.getById(id);
    if (!created) {
      throw new NotFoundError(`Created language "${id}" could not be retrieved.`);
    }
    return created;
  }

  async update(id: string, input: UpdateLanguageInput): Promise<Language> {
    const validId = assertValidId(id, 'id');
    const existing = await this.getById(validId);
    if (!existing) {
      throw new NotFoundError(`Language "${validId}" was not found.`, { id: validId });
    }

    const code = input.code !== undefined ? assertValidLanguageCode(input.code) : existing.code;
    const name = input.name !== undefined ? assertNonEmptyString(input.name, 'name') : existing.name;
    const nativeName =
      input.nativeName !== undefined
        ? assertNonEmptyString(input.nativeName, 'nativeName')
        : existing.nativeName;
    const flagEmoji =
      input.flagEmoji !== undefined ? normalizeString(input.flagEmoji) : existing.flagEmoji;
    const direction =
      input.direction !== undefined ? assertLanguageDirection(input.direction) : existing.direction;
    const description =
      input.description !== undefined ? normalizeString(input.description) : existing.description;
    const isActive = input.isActive !== undefined ? Boolean(input.isActive) : existing.isActive;
    const sortOrder =
      input.sortOrder !== undefined
        ? assertNonNegativeInteger(input.sortOrder, 'sortOrder')
        : existing.sortOrder;
    const updatedAt = nowIso();

    try {
      await this.db.runAsync(
        `UPDATE ${DATABASE_TABLES.languages}
         SET code = ?, name = ?, native_name = ?, flag_emoji = ?, direction = ?,
             description = ?, is_active = ?, sort_order = ?, updated_at = ?
         WHERE id = ?;`,
        code,
        name,
        nativeName,
        flagEmoji,
        direction,
        description,
        toSqliteBoolean(isActive),
        sortOrder,
        updatedAt,
        validId,
      );
    } catch (error) {
      const classified = classifySqliteError(error, `Failed to update language "${validId}"`);
      if (classified.code === 'CONFLICT') {
        throw new ConflictError(
          `Another language already uses code "${code}".`,
          { id: validId, code },
          error,
        );
      }
      throw classified;
    }

    const updated = await this.getById(validId);
    if (!updated) {
      throw new NotFoundError(`Updated language "${validId}" could not be retrieved.`);
    }
    return updated;
  }

  async upsert(input: CreateLanguageInput): Promise<Language> {
    const code = assertValidLanguageCode(input.code);
    const existingById = input.id ? await this.getById(input.id) : null;
    const existingByCode = existingById ?? (await this.getByCode(code));

    if (existingByCode) {
      return this.update(existingByCode.id, {
        code,
        name: input.name,
        nativeName: input.nativeName,
        flagEmoji: input.flagEmoji,
        direction: input.direction,
        description: input.description,
        isActive: input.isActive,
        sortOrder: input.sortOrder,
      });
    }

    return this.create({ ...input, code });
  }

  async delete(id: string): Promise<boolean> {
    const validId = assertValidId(id, 'id');
    try {
      const result = await this.db.runAsync(
        `DELETE FROM ${DATABASE_TABLES.languages} WHERE id = ?;`,
        validId,
      );
      return result.changes > 0;
    } catch (error) {
      throw classifySqliteError(error, `Failed to delete language "${validId}"`);
    }
  }
}
