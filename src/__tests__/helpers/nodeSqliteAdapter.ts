import { DatabaseSync } from 'node:sqlite';

import type { DatabaseClient, SQLBindValue, SQLRunResult } from '../../database';

/**
 * Real SQLite 3 DatabaseClient backed by Node's built-in node:sqlite module.
 * Supports both in-memory (":memory:") and file-backed databases for restart tests.
 */
export function createNodeSqliteClient(filename = ':memory:'): DatabaseClient {
  const db = new DatabaseSync(filename);
  let transactionDepth = 0;

  return {
    async execAsync(source: string): Promise<void> {
      db.exec(source);
    },

    async runAsync(source: string, ...params: SQLBindValue[]): Promise<SQLRunResult> {
      const statement = db.prepare(source);
      const result = statement.run(...params);
      return {
        changes: Number(result.changes),
        lastInsertRowId: Number(result.lastInsertRowid),
      };
    },

    async getFirstAsync<T>(source: string, ...params: SQLBindValue[]): Promise<T | null> {
      const statement = db.prepare(source);
      const row = statement.get(...params);
      return (row as T | undefined) ?? null;
    },

    async getAllAsync<T>(source: string, ...params: SQLBindValue[]): Promise<T[]> {
      const statement = db.prepare(source);
      const rows = statement.all(...params);
      return rows as T[];
    },

    async withTransactionAsync(task: () => Promise<void>): Promise<void> {
      const isOuter = transactionDepth === 0;
      const savepointName = `sp_${transactionDepth}`;

      if (isOuter) {
        db.exec('BEGIN IMMEDIATE;');
      } else {
        db.exec(`SAVEPOINT ${savepointName};`);
      }

      transactionDepth += 1;

      try {
        await task();
        transactionDepth -= 1;
        if (isOuter) {
          db.exec('COMMIT;');
        } else {
          db.exec(`RELEASE SAVEPOINT ${savepointName};`);
        }
      } catch (error) {
        transactionDepth -= 1;
        if (isOuter) {
          db.exec('ROLLBACK;');
        } else {
          db.exec(`ROLLBACK TO SAVEPOINT ${savepointName};`);
          db.exec(`RELEASE SAVEPOINT ${savepointName};`);
        }
        throw error;
      }
    },

    async closeAsync(): Promise<void> {
      db.close();
    },
  };
}
