import { DATABASE_CONFIG, DATABASE_TABLES, DEFAULT_USER_SETTINGS } from '../constants';
import type { DatabaseClient } from '../database';
import type { ThemePreference, UpdateUserSettingsInput, UserSettings } from '../models';
import {
  ValidationError,
  assertPositiveInteger,
  classifySqliteError,
} from '../utils';
import {
  assertThemePreference,
  nowIso,
  toBoolean,
  toSqliteBoolean,
} from './baseRepository';
import type { UserSettingsRepository } from './contracts';

interface UserSettingsRow {
  id: number;
  selected_language_id: string | null;
  daily_goal_minutes: number;
  notifications_enabled: number;
  sound_effects_enabled: number;
  theme_preference: ThemePreference;
  updated_at: string;
}

const SETTINGS_COLUMNS = `
  id, selected_language_id, daily_goal_minutes,
  notifications_enabled, sound_effects_enabled, theme_preference, updated_at
`;

function mapSettingsRow(row: UserSettingsRow): UserSettings {
  return {
    id: row.id,
    selectedLanguageId: row.selected_language_id,
    dailyGoalMinutes: row.daily_goal_minutes,
    notificationsEnabled: toBoolean(row.notifications_enabled),
    soundEffectsEnabled: toBoolean(row.sound_effects_enabled),
    themePreference: row.theme_preference,
    updatedAt: row.updated_at,
  };
}

export class SqliteUserSettingsRepository implements UserSettingsRepository {
  constructor(private readonly db: DatabaseClient) {}

  async ensureSettings(): Promise<UserSettings> {
    try {
      await this.db.runAsync(
        `INSERT OR IGNORE INTO ${DATABASE_TABLES.userSettings} (
          id, selected_language_id, daily_goal_minutes,
          notifications_enabled, sound_effects_enabled, theme_preference, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?);`,
        DATABASE_CONFIG.settingsRowId,
        DEFAULT_USER_SETTINGS.selectedLanguageId,
        DEFAULT_USER_SETTINGS.dailyGoalMinutes,
        toSqliteBoolean(DEFAULT_USER_SETTINGS.notificationsEnabled),
        toSqliteBoolean(DEFAULT_USER_SETTINGS.soundEffectsEnabled),
        DEFAULT_USER_SETTINGS.themePreference,
        nowIso(),
      );

      const row = await this.db.getFirstAsync<UserSettingsRow>(
        `SELECT ${SETTINGS_COLUMNS}
         FROM ${DATABASE_TABLES.userSettings}
         WHERE id = ?;`,
        DATABASE_CONFIG.settingsRowId,
      );
      if (!row) {
        throw new Error('Default user_settings row could not be loaded after insert.');
      }
      return mapSettingsRow(row);
    } catch (error) {
      throw classifySqliteError(error, 'Failed to ensure user settings');
    }
  }

  async getSettings(): Promise<UserSettings> {
    return this.ensureSettings();
  }

  async getSelectedLanguageId(): Promise<string | null> {
    const settings = await this.ensureSettings();
    return settings.selectedLanguageId;
  }

  async setSelectedLanguageId(languageId: string | null): Promise<UserSettings> {
    if (languageId !== null && (typeof languageId !== 'string' || languageId.trim().length === 0)) {
      throw new ValidationError('selectedLanguageId must be a non-empty string or null.', {
        fieldName: 'selectedLanguageId',
        value: languageId,
      });
    }

    return this.updateSettings({
      selectedLanguageId: languageId === null ? null : languageId.trim(),
    });
  }

  async clearSelectedLanguage(): Promise<UserSettings> {
    return this.setSelectedLanguageId(null);
  }

  async updateSettings(input: UpdateUserSettingsInput): Promise<UserSettings> {
    const current = await this.ensureSettings();

    const selectedLanguageId =
      input.selectedLanguageId !== undefined
        ? input.selectedLanguageId
        : current.selectedLanguageId;

    if (
      selectedLanguageId !== null &&
      (typeof selectedLanguageId !== 'string' || selectedLanguageId.trim().length === 0)
    ) {
      throw new ValidationError('selectedLanguageId must be a non-empty string or null.', {
        fieldName: 'selectedLanguageId',
        value: selectedLanguageId,
      });
    }

    const dailyGoalMinutes =
      input.dailyGoalMinutes !== undefined
        ? assertPositiveInteger(input.dailyGoalMinutes, 'dailyGoalMinutes')
        : current.dailyGoalMinutes;

    if (dailyGoalMinutes > 480) {
      throw new ValidationError('dailyGoalMinutes cannot exceed 480 minutes per day.', {
        fieldName: 'dailyGoalMinutes',
        value: dailyGoalMinutes,
      });
    }

    const notificationsEnabled =
      input.notificationsEnabled !== undefined
        ? Boolean(input.notificationsEnabled)
        : current.notificationsEnabled;

    const soundEffectsEnabled =
      input.soundEffectsEnabled !== undefined
        ? Boolean(input.soundEffectsEnabled)
        : current.soundEffectsEnabled;

    const themePreference =
      input.themePreference !== undefined
        ? assertThemePreference(input.themePreference)
        : current.themePreference;

    const updatedAt = nowIso();

    try {
      await this.db.runAsync(
        `UPDATE ${DATABASE_TABLES.userSettings}
         SET selected_language_id = ?,
             daily_goal_minutes = ?,
             notifications_enabled = ?,
             sound_effects_enabled = ?,
             theme_preference = ?,
             updated_at = ?
         WHERE id = ?;`,
        selectedLanguageId === null ? null : selectedLanguageId.trim(),
        dailyGoalMinutes,
        toSqliteBoolean(notificationsEnabled),
        toSqliteBoolean(soundEffectsEnabled),
        themePreference,
        updatedAt,
        DATABASE_CONFIG.settingsRowId,
      );
    } catch (error) {
      throw classifySqliteError(error, 'Failed to update user settings');
    }

    return this.ensureSettings();
  }
}
