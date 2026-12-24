import { DATABASE_CONFIG, REQUIRED_DATABASE_TABLES } from '../constants';
import { DatabaseError, logger } from '../utils';
import {
  closeDatabaseConnection,
  configureDatabaseConnection,
  getDatabaseConnection,
} from './connection';
import {
  MIGRATIONS,
  getAppliedMigrations,
  getCurrentSchemaVersion,
  getLatestMigrationVersion,
  runMigrations,
} from './migrations';
import { seedDefaultData } from './seed';
import type {
  DatabaseClient,
  DatabaseHealthReport,
  InitializeDatabaseOptions,
} from './types';

let initializedDb: DatabaseClient | null = null;
let initPromise: Promise<{ db: DatabaseClient; health: DatabaseHealthReport }> | null = null;

/**
 * Verifies that required tables exist, foreign keys are enabled, schema version matches,
 * and SQLite integrity_check reports "ok".
 */
export async function verifyDatabaseInitialization(
  db: DatabaseClient,
  targetSchemaVersion: number = DATABASE_CONFIG.schemaVersion,
): Promise<DatabaseHealthReport> {
  const fkRow = await db.getFirstAsync<{ foreign_keys: number }>('PRAGMA foreign_keys;');
  const foreignKeysEnabled = fkRow?.foreign_keys === 1;

  const integrityRow = await db.getFirstAsync<{ integrity_check: string }>(
    'PRAGMA integrity_check;',
  );
  const integrityOk = integrityRow?.integrity_check === 'ok';

  const tableRows = await db.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name ASC;",
  );
  const tables = tableRows.map((row) => row.name);
  const tableSet = new Set(tables);
  const missingTables = REQUIRED_DATABASE_TABLES.filter((table) => !tableSet.has(table));

  const schemaVersion = await getCurrentSchemaVersion(db);
  const appliedMigrations = await getAppliedMigrations(db);

  const initialized =
    foreignKeysEnabled &&
    integrityOk &&
    missingTables.length === 0 &&
    schemaVersion >= targetSchemaVersion;

  return {
    initialized,
    schemaVersion,
    targetSchemaVersion,
    foreignKeysEnabled,
    integrityOk,
    tables,
    missingTables,
    appliedMigrations,
  };
}

async function runInitializationFlow(
  options: InitializeDatabaseOptions,
): Promise<{ db: DatabaseClient; health: DatabaseHealthReport }> {
  const migrations = options.migrations ?? MIGRATIONS;
  const targetVersion = getLatestMigrationVersion(migrations);
  const db = options.client ?? (await getDatabaseConnection(options.dbName));

  await configureDatabaseConnection(db);
  await runMigrations(db, migrations);

  if (!options.skipSeed) {
    await seedDefaultData(db, {
      includeSampleData: options.includeSampleData ?? true,
    });
  }

  const health = await verifyDatabaseInitialization(db, targetVersion);
  if (!health.initialized) {
    throw new DatabaseError('Database initialization verification failed.', {
      code: 'DATABASE_INIT_ERROR',
      details: {
        schemaVersion: health.schemaVersion,
        targetSchemaVersion: health.targetSchemaVersion,
        foreignKeysEnabled: health.foreignKeysEnabled,
        integrityOk: health.integrityOk,
        missingTables: health.missingTables,
      },
    });
  }

  logger.info('SQLite database initialized and verified', {
    schemaVersion: health.schemaVersion,
    tableCount: health.tables.length,
  });

  return { db, health };
}

/**
 * Safely initializes, migrates, seeds, and verifies the local SQLite database.
 * When called without a custom client, concurrent invocations share one initialization promise.
 */
export async function initializeDatabase(
  options: InitializeDatabaseOptions = {},
): Promise<{ db: DatabaseClient; health: DatabaseHealthReport }> {
  if (options.client) {
    return runInitializationFlow(options);
  }

  if (initializedDb) {
    const health = await verifyDatabaseInitialization(
      initializedDb,
      getLatestMigrationVersion(options.migrations ?? MIGRATIONS),
    );
    return { db: initializedDb, health };
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = runInitializationFlow(options)
    .then((result) => {
      initializedDb = result.db;
      return result;
    })
    .finally(() => {
      initPromise = null;
    });

  return initPromise;
}

export function getInitializedDatabase(): DatabaseClient {
  if (!initializedDb) {
    throw new DatabaseError('Database has not been initialized yet.', {
      code: 'DATABASE_INIT_ERROR',
    });
  }
  return initializedDb;
}

export async function resetDatabaseState(): Promise<void> {
  initializedDb = null;
  initPromise = null;
  await closeDatabaseConnection();
}
