export type SQLBindValue = string | number | null | Uint8Array;

export interface SQLRunResult {
  readonly changes: number;
  readonly lastInsertRowId: number;
}

/**
 * Minimal async SQLite client interface compatible with expo-sqlite's SQLiteDatabase
 * and Node SQLite test adapters.
 */
export interface DatabaseClient {
  execAsync(source: string): Promise<void>;
  runAsync(source: string, ...params: SQLBindValue[]): Promise<SQLRunResult>;
  getFirstAsync<T>(source: string, ...params: SQLBindValue[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: SQLBindValue[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
  closeAsync(): Promise<void>;
}

export interface DatabaseMigration {
  readonly version: number;
  readonly name: string;
  up(db: DatabaseClient): Promise<void>;
}

export interface MigrationRecord {
  readonly version: number;
  readonly name: string;
  readonly appliedAt: string;
}

export interface DatabaseHealthReport {
  readonly initialized: boolean;
  readonly schemaVersion: number;
  readonly targetSchemaVersion: number;
  readonly foreignKeysEnabled: boolean;
  readonly integrityOk: boolean;
  readonly tables: readonly string[];
  readonly missingTables: readonly string[];
  readonly appliedMigrations: readonly MigrationRecord[];
}

export interface InitializeDatabaseOptions {
  readonly client?: DatabaseClient;
  readonly dbName?: string;
  readonly skipSeed?: boolean;
  readonly includeSampleData?: boolean;
  readonly migrations?: readonly DatabaseMigration[];
}
