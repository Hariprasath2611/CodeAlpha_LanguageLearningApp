import { DATABASE_CONFIG, DATABASE_TABLES, DEFAULT_USER_SETTINGS } from '../constants';
import { runInTransaction, type DatabaseClient } from '../database';
import type {
  DifficultyLevel,
  TextScalePreference,
  ThemePreference,
  UpdateUserSettingsInput,
  UserSettings,
} from '../models';
import {
  ValidationError,
  assertPositiveInteger,
  classifySqliteError,
} from '../utils';
import {
  assertDifficultyLevel,
  assertTextScalePreference,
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
  preferred_difficulty: DifficultyLevel;
  reminder_enabled: number;
  notifications_enabled: number;
  sound_effects_enabled: number;
  theme_preference: ThemePreference;
  text_scale_preference: TextScalePreference;
  updated_at: string;
}

const SETTINGS_COLUMNS = `
  id, selected_language_id, daily_goal_minutes, preferred_difficulty,
  reminder_enabled, notifications_enabled, sound_effects_enabled,
  theme_preference, text_scale_preference, updated_at
`;

function mapSettingsRow(row: UserSettingsRow): UserSettings {
  return {
    id: row.id,
    selectedLanguageId: row.selected_language_id,
    dailyGoalMinutes: row.daily_goal_minutes,
    preferredDifficulty: row.preferred_difficulty,
    reminderEnabled: toBoolean(row.reminder_enabled),
    notificationsEnabled: toBoolean(row.notifications_enabled),
    soundEffectsEnabled: toBoolean(row.sound_effects_enabled),
    themePreference: row.theme_preference,
    textScalePreference: row.text_scale_preference,
    updatedAt: row.updated_at,
  };
}

export class SqliteUserSettingsRepository implements UserSettingsRepository {
  constructor(private readonly db: DatabaseClient) {}

  async ensureSettings(): Promise<UserSettings> {
    try {
      await this.db.runAsync(
        `INSERT OR IGNORE INTO ${DATABASE_TABLES.userSettings} (
          id, selected_language_id, daily_goal_minutes, preferred_difficulty,
          reminder_enabled, notifications_enabled, sound_effects_enabled,
          theme_preference, text_scale_preference, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        DATABASE_CONFIG.settingsRowId,
        DEFAULT_USER_SETTINGS.selectedLanguageId,
        DEFAULT_USER_SETTINGS.dailyGoalMinutes,
        DEFAULT_USER_SETTINGS.preferredDifficulty,
        toSqliteBoolean(DEFAULT_USER_SETTINGS.reminderEnabled),
        toSqliteBoolean(DEFAULT_USER_SETTINGS.notificationsEnabled),
        toSqliteBoolean(DEFAULT_USER_SETTINGS.soundEffectsEnabled),
        DEFAULT_USER_SETTINGS.themePreference,
        DEFAULT_USER_SETTINGS.textScalePreference,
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

    const preferredDifficulty =
      input.preferredDifficulty !== undefined
        ? assertDifficultyLevel(input.preferredDifficulty)
        : current.preferredDifficulty;

    const reminderEnabled =
      input.reminderEnabled !== undefined
        ? Boolean(input.reminderEnabled)
        : current.reminderEnabled;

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

    const textScalePreference =
      input.textScalePreference !== undefined
        ? assertTextScalePreference(input.textScalePreference)
        : current.textScalePreference;

    const updatedAt = nowIso();

    try {
      await runInTransaction(
        this.db,
        async () => {
          await this.db.runAsync(
            `UPDATE ${DATABASE_TABLES.userSettings}
             SET selected_language_id = ?,
                 daily_goal_minutes = ?,
                 preferred_difficulty = ?,
                 reminder_enabled = ?,
                 notifications_enabled = ?,
                 sound_effects_enabled = ?,
                 theme_preference = ?,
                 text_scale_preference = ?,
                 updated_at = ?
             WHERE id = ?;`,
            selectedLanguageId === null ? null : selectedLanguageId.trim(),
            dailyGoalMinutes,
            preferredDifficulty,
            toSqliteBoolean(reminderEnabled),
            toSqliteBoolean(notificationsEnabled),
            toSqliteBoolean(soundEffectsEnabled),
            themePreference,
            textScalePreference,
            updatedAt,
            DATABASE_CONFIG.settingsRowId,
          );
        },
        'Update user settings',
      );
    } catch (error) {
      throw classifySqliteError(error, 'Failed to update user settings');
    }

    return this.ensureSettings();
  }

  async resetSettings(
    options: { preserveSelectedLanguage?: boolean } = {},
  ): Promise<UserSettings> {
    const current = await this.ensureSettings();
    const preserveSelectedLanguage = options.preserveSelectedLanguage ?? true;

    return this.updateSettings({
      selectedLanguageId: preserveSelectedLanguage ? current.selectedLanguageId : null,
      dailyGoalMinutes: DEFAULT_USER_SETTINGS.dailyGoalMinutes,
      preferredDifficulty: DEFAULT_USER_SETTINGS.preferredDifficulty,
      reminderEnabled: DEFAULT_USER_SETTINGS.reminderEnabled,
      notificationsEnabled: DEFAULT_USER_SETTINGS.notificationsEnabled,
      soundEffectsEnabled: DEFAULT_USER_SETTINGS.soundEffectsEnabled,
      themePreference: DEFAULT_USER_SETTINGS.themePreference,
      textScalePreference: DEFAULT_USER_SETTINGS.textScalePreference,
    });
  }
}
