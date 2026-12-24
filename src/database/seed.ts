import { DATABASE_TABLES, DEFAULT_LANGUAGES, DEFAULT_USER_SETTINGS } from '../constants';
import { runInTransaction } from './connection';
import type { DatabaseClient } from './types';

/**
 * Seeds starter languages and the singleton user_settings row idempotently.
 * Uses INSERT OR IGNORE so existing user changes are never overwritten.
 */
export async function seedDefaultData(db: DatabaseClient): Promise<void> {
  const now = new Date().toISOString();

  await runInTransaction(
    db,
    async () => {
      for (const language of DEFAULT_LANGUAGES) {
        await db.runAsync(
          `INSERT OR IGNORE INTO ${DATABASE_TABLES.languages} (
            id, code, name, native_name, flag_emoji, direction, description,
            is_active, sort_order, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          language.id,
          language.code,
          language.name,
          language.nativeName,
          language.flagEmoji,
          language.direction,
          language.description,
          language.isActive ? 1 : 0,
          language.sortOrder,
          now,
          now,
        );
      }

      await db.runAsync(
        `INSERT OR IGNORE INTO ${DATABASE_TABLES.userSettings} (
          id, selected_language_id, daily_goal_minutes,
          notifications_enabled, sound_effects_enabled, theme_preference, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        DEFAULT_USER_SETTINGS.id,
        DEFAULT_USER_SETTINGS.selectedLanguageId,
        DEFAULT_USER_SETTINGS.dailyGoalMinutes,
        DEFAULT_USER_SETTINGS.notificationsEnabled ? 1 : 0,
        DEFAULT_USER_SETTINGS.soundEffectsEnabled ? 1 : 0,
        DEFAULT_USER_SETTINGS.themePreference,
        now,
      );
    },
    'Seed default data',
  );
}
