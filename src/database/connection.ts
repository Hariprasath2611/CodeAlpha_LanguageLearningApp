import * as SQLite from 'expo-sqlite';

import { DATABASE_CONFIG } from '../constants';
import { DatabaseError, classifySqliteError, logger } from '../utils';
import type { DatabaseClient } from './types';

let activeConnection: DatabaseClient | null = null;
let openingPromise: Promise<DatabaseClient> | null = null;

/**
 * Wraps an Expo SQLiteDatabase so it strictly satisfies DatabaseClient.
 */
function adaptExpoDatabase(rawDb: SQLite.SQLiteDatabase): DatabaseClient {
  return {
    execAsync: (source) => rawDb.execAsync(source),
    runAsync: (source, ...params) => rawDb.runAsync(source, ...params),
    getFirstAsync: (source, ...params) => rawDb.getFirstAsync(source, ...params),
    getAllAsync: (source, ...params) => rawDb.getAllAsync(source, ...params),
    withTransactionAsync: (task) => rawDb.withTransactionAsync(task),
    closeAsync: () => rawDb.closeAsync(),
  };
}

/**
 * Applies required per-connection SQLite PRAGMAs.
 * Foreign keys are mandatory on the active connection.
 */
export async function configureDatabaseConnection(db: DatabaseClient): Promise<void> {
  try {
    await db.execAsync('PRAGMA foreign_keys = ON;');
    await db.execAsync('PRAGMA journal_mode = WAL;');
  } catch (error) {
    throw new DatabaseError('Failed to configure SQLite connection PRAGMAs.', {
      code: 'DATABASE_INIT_ERROR',
      cause: error,
    });
  }

  const fkRow = await db.getFirstAsync<{ foreign_keys: number }>('PRAGMA foreign_keys;');
  if (fkRow?.foreign_keys !== 1) {
    throw new DatabaseError('SQLite foreign key enforcement could not be enabled.', {
      code: 'DATABASE_INIT_ERROR',
    });
  }
}

/**
 * Executes an operation safely inside a SQLite transaction on the shared connection
 * so PRAGMA foreign_keys = ON remains active.
 */
export async function runInTransaction<T>(
  db: DatabaseClient,
  operation: () => Promise<T>,
  context = 'Database transaction',
): Promise<T> {
  let result!: T;
  let capturedError: unknown;
  let failed = false;

  try {
    await db.withTransactionAsync(async () => {
      try {
        result = await operation();
      } catch (error) {
        failed = true;
        capturedError = error;
        throw error;
      }
    });
  } catch (error) {
    if (failed) {
      throw classifySqliteError(capturedError, context);
    }
    throw classifySqliteError(error, context);
  }

  return result;
}

/**
 * Opens (or returns the active singleton) Expo SQLite database connection.
 */
export async function getDatabaseConnection(
  dbName: string = DATABASE_CONFIG.name,
): Promise<DatabaseClient> {
  if (activeConnection) {
    return activeConnection;
  }

  if (openingPromise) {
    return openingPromise;
  }

  openingPromise = (async () => {
    try {
      logger.info('Opening SQLite database connection', { dbName });
      const rawDb = await SQLite.openDatabaseAsync(dbName);
      const client = adaptExpoDatabase(rawDb);
      await configureDatabaseConnection(client);
      activeConnection = client;
      return client;
    } catch (error) {
      throw error instanceof DatabaseError
        ? error
        : new DatabaseError(`Failed to open SQLite database "${dbName}".`, {
            code: 'DATABASE_INIT_ERROR',
            cause: error,
          });
    } finally {
      openingPromise = null;
    }
  })();

  return openingPromise;
}

/**
 * Closes the singleton database connection if one is active.
 */
export async function closeDatabaseConnection(): Promise<void> {
  if (!activeConnection) {
    return;
  }
  const dbToClose = activeConnection;
  activeConnection = null;
  await dbToClose.closeAsync();
}
