import { DATABASE_TABLES } from '../constants';
import { DatabaseError, classifySqliteError, logger } from '../utils';
import { runInTransaction } from './connection';
import {
  CREATE_SCHEMA_MIGRATIONS_TABLE_SQL,
  CREATE_V1_INDEXES_SQL,
  CREATE_V1_TABLES_SQL,
  MIGRATE_V2_COURSES_SQL,
  MIGRATE_V3_LESSONS_SQL,
  MIGRATE_V4_VOCABULARY_SQL,
  MIGRATE_V5_VOCABULARY_PROGRESS_SQL,
  MIGRATE_V6_USER_PREFERENCES_SQL,
} from './schema';
import type { DatabaseClient, DatabaseMigration, MigrationRecord } from './types';

interface RawMigrationRow {
  version: number;
  name: string;
  applied_at: string;
}

export const MIGRATIONS: readonly DatabaseMigration[] = [
  {
    version: 1,
    name: 'initial_learning_schema',
    async up(db: DatabaseClient): Promise<void> {
      await db.execAsync(CREATE_V1_TABLES_SQL);
      await db.execAsync(CREATE_V1_INDEXES_SQL);
    },
  },
  {
    version: 2,
    name: 'add_course_active_status_and_indexes',
    async up(db: DatabaseClient): Promise<void> {
      await db.execAsync(MIGRATE_V2_COURSES_SQL);
    },
  },
  {
    version: 3,
    name: 'add_lesson_metadata_and_indexes',
    async up(db: DatabaseClient): Promise<void> {
      await db.execAsync(MIGRATE_V3_LESSONS_SQL);
    },
  },
  {
    version: 4,
    name: 'add_vocabulary_indexes',
    async up(db: DatabaseClient): Promise<void> {
      await db.execAsync(MIGRATE_V4_VOCABULARY_SQL);
    },
  },
  {
    version: 5,
    name: 'add_vocabulary_progress',
    async up(db: DatabaseClient): Promise<void> {
      await db.execAsync(MIGRATE_V5_VOCABULARY_PROGRESS_SQL);
    },
  },
  {
    version: 6,
    name: 'add_user_preferences_and_accessibility',
    async up(db: DatabaseClient): Promise<void> {
      await db.execAsync(MIGRATE_V6_USER_PREFERENCES_SQL);
    },
  },
];

export function getLatestMigrationVersion(
  migrations: readonly DatabaseMigration[] = MIGRATIONS,
): number {
  return migrations.reduce((max, migration) => Math.max(max, migration.version), 0);
}

export async function getCurrentSchemaVersion(db: DatabaseClient): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version;');
  return row?.user_version ?? 0;
}

export async function getAppliedMigrations(db: DatabaseClient): Promise<MigrationRecord[]> {
  const tableCheck = await db.getFirstAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?;",
    DATABASE_TABLES.schemaMigrations,
  );
  if (!tableCheck) {
    return [];
  }

  const rows = await db.getAllAsync<RawMigrationRow>(
    `SELECT version, name, applied_at FROM ${DATABASE_TABLES.schemaMigrations} ORDER BY version ASC;`,
  );

  return rows.map((row) => ({
    version: row.version,
    name: row.name,
    appliedAt: row.applied_at,
  }));
}

/**
 * Runs pending schema migrations in ascending order.
 * Each migration runs inside a transaction so partial schema updates are rolled back on failure.
 */
export async function runMigrations(
  db: DatabaseClient,
  migrations: readonly DatabaseMigration[] = MIGRATIONS,
): Promise<{ previousVersion: number; currentVersion: number; appliedCount: number }> {
  const sorted = [...migrations].sort((a, b) => a.version - b.version);

  // Guard against duplicate version numbers in migration definitions.
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (prev && curr && prev.version === curr.version) {
      throw new DatabaseError(`Duplicate migration version detected: v${curr.version}.`, {
        code: 'MIGRATION_ERROR',
      });
    }
  }

  const targetVersion = getLatestMigrationVersion(sorted);
  const previousVersion = await getCurrentSchemaVersion(db);

  if (previousVersion > targetVersion) {
    throw new DatabaseError(
      `Database schema version (v${previousVersion}) is newer than supported version (v${targetVersion}).`,
      {
        code: 'MIGRATION_ERROR',
        details: { previousVersion, targetVersion },
      },
    );
  }

  await db.execAsync(CREATE_SCHEMA_MIGRATIONS_TABLE_SQL);

  const appliedVersions = new Set(
    (await getAppliedMigrations(db)).map((record) => record.version),
  );

  let currentVersion = previousVersion;
  let appliedCount = 0;

  for (const migration of sorted) {
    if (migration.version <= previousVersion || appliedVersions.has(migration.version)) {
      continue;
    }

    logger.info('Applying database migration', {
      version: migration.version,
      name: migration.name,
    });

    try {
      await runInTransaction(
        db,
        async () => {
          await migration.up(db);
          await db.runAsync(
            `INSERT INTO ${DATABASE_TABLES.schemaMigrations} (version, name, applied_at) VALUES (?, ?, ?);`,
            migration.version,
            migration.name,
            new Date().toISOString(),
          );
          await db.execAsync(`PRAGMA user_version = ${migration.version};`);
        },
        `Migration v${migration.version} (${migration.name})`,
      );
      currentVersion = migration.version;
      appliedCount += 1;
    } catch (error) {
      const classified = classifySqliteError(error, `Migration v${migration.version}`);
      throw new DatabaseError(
        `Failed to apply migration v${migration.version} (${migration.name}): ${classified.message}`,
        {
          code: 'MIGRATION_ERROR',
          cause: error,
          details: { version: migration.version, name: migration.name },
        },
      );
    }
  }

  return { previousVersion, currentVersion, appliedCount };
}
