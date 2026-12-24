export {
  closeDatabaseConnection,
  configureDatabaseConnection,
  getDatabaseConnection,
  runInTransaction,
} from './connection';
export {
  getInitializedDatabase,
  initializeDatabase,
  resetDatabaseState,
  verifyDatabaseInitialization,
} from './init';
export {
  MIGRATIONS,
  getAppliedMigrations,
  getCurrentSchemaVersion,
  getLatestMigrationVersion,
  runMigrations,
} from './migrations';
export {
  CREATE_SCHEMA_MIGRATIONS_TABLE_SQL,
  CREATE_V1_INDEXES_SQL,
  CREATE_V1_TABLES_SQL,
  MIGRATE_V2_COURSES_SQL,
  MIGRATE_V3_LESSONS_SQL,
  MIGRATE_V4_VOCABULARY_SQL,
  MIGRATE_V5_VOCABULARY_PROGRESS_SQL,
  MIGRATE_V6_USER_PREFERENCES_SQL,
} from './schema';
export {
  seedDefaultData,
  seedDevelopmentCourses,
  seedDevelopmentLessons,
  seedDevelopmentVocabulary,
  seedProductionDefaults,
} from './seed';
export type { SeedOptions } from './seed';
export type {
  DatabaseClient,
  DatabaseHealthReport,
  DatabaseMigration,
  InitializeDatabaseOptions,
  MigrationRecord,
  SQLBindValue,
  SQLRunResult,
} from './types';
